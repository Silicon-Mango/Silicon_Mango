/*
 * API tests against a real PostgreSQL database (the double-booking guard is a database index, so a
 * fake would prove nothing). Set TEST_DATABASE_URL to a database these tests may wipe; without it
 * they are skipped.
 */
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, before, beforeEach, describe, it } from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.js";

const DATABASE_URL = process.env.TEST_DATABASE_URL;
// Monday 4 January 2027, 10:00 IST
const NOW = new Date("2027-01-04T10:00:00+05:30");

const booking = (overrides = {}) => ({
  date: "2027-01-05",
  slotId: "slot-2",
  organisation: "Sahyadri Trust",
  name: "Rohan Deshmukh",
  email: "rohan@example.org",
  mobile: "+91 98765 43210",
  ...overrides,
});

async function migrate(pool) {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    const sql = await readFile(new URL(file, dir), "utf8");
    await pool.query(sql.split("-- Down Migration")[0]);
  }
}

describe("discovery calls API", { skip: !DATABASE_URL && "TEST_DATABASE_URL not set" }, () => {
  let pool;
  let app;
  let calendarCalls;
  let calendarFails;

  before(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL });
    await migrate(pool);
    const calendar = {
      async createDiscoveryCallEvent(b) {
        calendarCalls.push(b);
        if (calendarFails) throw new Error("Google is down");
        return { eventId: `evt-${b.id}`, meetLink: "https://meet.google.com/abc-defg-hij" };
      },
    };
    app = await buildApp({ pool, calendar, now: () => NOW, logger: false, rateLimit: false });
  });

  after(async () => {
    await app?.close();
    await pool?.end();
  });

  beforeEach(async () => {
    calendarCalls = [];
    calendarFails = false;
    await pool.query("TRUNCATE discovery_calls");
  });

  const post = (body) => app.inject({ method: "POST", url: "/api/v1/discovery-calls", body });
  const availability = (query = "") =>
    app.inject({ method: "GET", url: `/api/v1/discovery-calls/availability${query}` });
  const slotOn = (body, date, slotId) =>
    body.days.find((d) => d.date === date)?.slots.find((s) => s.id === slotId);

  it("reports health", async () => {
    const res = await app.inject({ method: "GET", url: "/api/v1/health" });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { status: "ok" });
  });

  it("lists weekday slots in IST", async () => {
    const res = await availability("?from=2027-01-04&to=2027-01-10");
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.timezone, "Asia/Kolkata");
    assert.deepEqual(
      body.days.map((d) => d.date),
      ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08"],
    );
    assert.deepEqual(body.days[0].slots[0], {
      id: "slot-1",
      label: "12:00 PM – 12:45 PM",
      start: "2027-01-04T12:00:00+05:30",
      end: "2027-01-04T12:45:00+05:30",
      available: true,
    });
  });

  it("defaults the range to the next 30 days and rejects bad ranges", async () => {
    const res = await availability();
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().days[0].date, "2027-01-04");
    assert.equal((await availability("?from=2027-01-10&to=2027-01-04")).statusCode, 400);
    assert.equal((await availability("?from=2027-02-30")).statusCode, 400);
    assert.equal((await availability("?from=yesterday")).statusCode, 400);
  });

  it("books a slot, creates the calendar event and marks the slot taken", async () => {
    const res = await post(booking({ name: "  Rohan Deshmukh " }));
    assert.equal(res.statusCode, 201);
    const body = res.json();
    assert.equal(body.status, "confirmed");
    assert.equal(body.start, "2027-01-05T12:45:00+05:30");
    assert.equal(body.end, "2027-01-05T13:30:00+05:30");
    assert.equal(body.meetLink, "https://meet.google.com/abc-defg-hij");

    assert.equal(calendarCalls.length, 1);
    assert.equal(calendarCalls[0].name, "Rohan Deshmukh");
    assert.equal(calendarCalls[0].startIso, "2027-01-05T12:45:00+05:30");
    assert.equal(calendarCalls[0].id, body.id);

    const { rows } = await pool.query("SELECT * FROM discovery_calls");
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "confirmed");
    assert.equal(rows[0].calendar_event_id, `evt-${body.id}`);
    assert.equal(rows[0].slot_start.toISOString(), "2027-01-05T07:15:00.000Z");

    const slot = slotOn(
      (await availability("?from=2027-01-05&to=2027-01-05")).json(),
      "2027-01-05",
      "slot-2",
    );
    assert.equal(slot.available, false);
  });

  it("refuses a slot that is already booked", async () => {
    assert.equal((await post(booking())).statusCode, 201);
    const res = await post(booking({ email: "someone@else.org" }));
    assert.equal(res.statusCode, 409);
    assert.deepEqual(res.json(), { error: "slot_unavailable", reason: "booked" });
    assert.equal(calendarCalls.length, 1);
  });

  it("books a slot only once when requests arrive together", async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) => post(booking({ email: `p${i}@example.org` }))),
    );
    const codes = results.map((r) => r.statusCode).sort();
    assert.deepEqual(codes, [201, 409, 409, 409, 409]);
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM discovery_calls");
    assert.equal(rows[0].n, 1);
  });

  it("rejects invalid fields, listing each one", async () => {
    const res = await post(booking({ organisation: "A", email: "nope", mobile: "123" }));
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.json(), {
      error: "invalid_request",
      fields: { organisation: "too_short", email: "invalid", mobile: "invalid" },
    });
    assert.equal((await post(booking({ slotId: "slot-9" }))).json().fields.slotId, "invalid");
    assert.equal((await post(booking({ date: "2027-13-01" }))).json().fields.date, "invalid");
  });

  it("rejects missing and unknown properties", async () => {
    const { mobile: _mobile, ...withoutMobile } = booking();
    assert.equal((await post(withoutMobile)).statusCode, 400);
    assert.equal((await post({ ...booking(), status: "confirmed" })).statusCode, 400);
  });

  it("refuses weekends, past slots and dates beyond the horizon", async () => {
    const reason = async (b) => (await post(booking(b))).json().reason;
    assert.equal(await reason({ date: "2027-01-09" }), "weekend");
    assert.equal(await reason({ date: "2027-01-01" }), "past");
    assert.equal(await reason({ date: "2027-03-10" }), "too_far");
    assert.equal(calendarCalls.length, 0);
  });

  it("frees the slot again when Google Calendar fails", async () => {
    calendarFails = true;
    const res = await post(booking());
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.json(), { error: "calendar_unavailable" });
    const { rows } = await pool.query("SELECT status, failure_reason FROM discovery_calls");
    assert.deepEqual(rows, [{ status: "failed", failure_reason: "Google is down" }]);

    calendarFails = false;
    assert.equal((await post(booking())).statusCode, 201);
  });

  it("does not let an abandoned pending booking block the slot", async () => {
    await pool.query(
      `INSERT INTO discovery_calls
         (organisation, name, email, mobile, slot_id, slot_start, slot_end, created_at)
       VALUES ('Old Org', 'Old', 'old@example.org', '9876543210', 'slot-2',
               '2027-01-05T12:45:00+05:30', '2027-01-05T13:30:00+05:30', now() - interval '10 minutes')`,
    );
    const slot = slotOn(
      (await availability("?from=2027-01-05&to=2027-01-05")).json(),
      "2027-01-05",
      "slot-2",
    );
    assert.equal(slot.available, true);
    assert.equal((await post(booking())).statusCode, 201);
    const { rows } = await pool.query("SELECT status FROM discovery_calls ORDER BY created_at");
    assert.deepEqual(
      rows.map((r) => r.status),
      ["failed", "confirmed"],
    );
  });
});
