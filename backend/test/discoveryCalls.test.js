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
  let calendarBusy; // busy intervals the fake calendar reports, or an Error to throw

  before(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL });
    await migrate(pool);
    const calendar = {
      async busyIntervals() {
        if (calendarBusy instanceof Error) throw calendarBusy;
        return calendarBusy;
      },
      async createDiscoveryCallEvent(b) {
        calendarCalls.push(b);
        if (calendarFails) throw new Error("Google is down");
        return { eventId: `evt-${b.id}`, meetLink: "https://meet.google.com/abc-defg-hij" };
      },
    };
    app = await buildApp({
      pool,
      calendar,
      now: () => NOW,
      busyCacheMs: 0,
      logger: false,
      rateLimit: false,
    });
  });

  after(async () => {
    await app?.close();
    await pool?.end();
  });

  beforeEach(async () => {
    calendarCalls = [];
    calendarFails = false;
    calendarBusy = [];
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

  describe("the calendar owner's own events", () => {
    const busy = (from, to) => ({ start: Date.parse(from), end: Date.parse(to) });

    it("takes slots that clash with a busy interval out of the list and refuses to book them", async () => {
      // 12:30 - 13:00 overlaps slot-1 (12:00-12:45) and slot-2 (12:45-13:30), not slot-3
      calendarBusy = [busy("2027-01-05T12:30:00+05:30", "2027-01-05T13:00:00+05:30")];
      const body = (await availability("?from=2027-01-05&to=2027-01-05")).json();
      assert.equal(slotOn(body, "2027-01-05", "slot-1").available, false);
      assert.equal(slotOn(body, "2027-01-05", "slot-2").available, false);
      assert.equal(slotOn(body, "2027-01-05", "slot-3").available, true);

      const res = await post(booking({ slotId: "slot-2" }));
      assert.equal(res.statusCode, 409);
      assert.deepEqual(res.json(), { error: "slot_unavailable", reason: "busy" });
      assert.equal(calendarCalls.length, 0);
      assert.equal((await pool.query("SELECT 1 FROM discovery_calls")).rowCount, 0);
    });

    it("lets a call start right when another event ends", async () => {
      calendarBusy = [busy("2027-01-05T12:00:00+05:30", "2027-01-05T12:45:00+05:30")];
      assert.equal((await post(booking({ slotId: "slot-2" }))).statusCode, 201);
    });

    it("keeps working from its own records when Google can't be asked", async () => {
      calendarBusy = new Error("Google is down");
      const body = (await availability("?from=2027-01-05&to=2027-01-05")).json();
      assert.equal(slotOn(body, "2027-01-05", "slot-2").available, true);
      assert.equal((await post(booking())).statusCode, 201);
    });
  });

  describe("minimum notice", () => {
    let strict;
    before(async () => {
      // Tuesday 5 January 2027, 13:00 IST, 24 hours' notice
      strict = await buildApp({
        pool,
        calendar: { busyIntervals: async () => [], createDiscoveryCallEvent: async () => ({}) },
        now: () => new Date("2027-01-05T13:00:00+05:30"),
        minNoticeHours: 24,
        logger: false,
        rateLimit: false,
      });
    });
    after(async () => strict?.close());

    it("hides slots that start sooner and refuses to book them", async () => {
      const res = await strict.inject({
        method: "GET",
        url: "/api/v1/discovery-calls/availability?from=2027-01-05&to=2027-01-06",
      });
      const body = res.json();
      // Wednesday 12:00 and 12:45 are under 24 h away; 14:00 is 25 h away
      assert.equal(slotOn(body, "2027-01-05", "slot-4").available, false);
      assert.equal(slotOn(body, "2027-01-06", "slot-1").available, false);
      assert.equal(slotOn(body, "2027-01-06", "slot-2").available, false);
      assert.equal(slotOn(body, "2027-01-06", "slot-3").available, true);

      const refused = await strict.inject({
        method: "POST",
        url: "/api/v1/discovery-calls",
        body: booking({ date: "2027-01-06", slotId: "slot-1" }),
      });
      assert.equal(refused.statusCode, 409);
      assert.deepEqual(refused.json(), { error: "slot_unavailable", reason: "too_soon" });
    });
  });

  describe("spam protection", () => {
    it("quietly drops a booking whose hidden field is filled in", async () => {
      const res = await post(booking({ website: "http://spam.example" }));
      assert.equal(res.statusCode, 201);
      assert.equal(res.json().meetLink, null);
      assert.equal(calendarCalls.length, 0);
      assert.equal((await pool.query("SELECT 1 FROM discovery_calls")).rowCount, 0);
    });

    it("lets one email hold two upcoming bookings, not three", async () => {
      assert.equal((await post(booking({ slotId: "slot-1" }))).statusCode, 201);
      assert.equal((await post(booking({ slotId: "slot-2" }))).statusCode, 201);
      const third = await post(booking({ slotId: "slot-3", email: "ROHAN@example.org" }));
      assert.equal(third.statusCode, 409);
      assert.deepEqual(third.json(), { error: "booking_limit" });
      assert.equal(calendarCalls.length, 2);
      // Someone else is unaffected
      assert.equal(
        (await post(booking({ slotId: "slot-3", email: "other@example.org" }))).statusCode,
        201,
      );
    });

    it("doesn't count bookings that are over, or that failed", async () => {
      await pool.query(
        `INSERT INTO discovery_calls
           (organisation, name, email, mobile, slot_id, slot_start, slot_end, status)
         VALUES ('Org', 'Rohan', 'rohan@example.org', '9876543210', 'slot-1',
                 '2026-12-01T12:00:00+05:30', '2026-12-01T12:45:00+05:30', 'confirmed'),
                ('Org', 'Rohan', 'rohan@example.org', '9876543210', 'slot-1',
                 '2026-12-02T12:00:00+05:30', '2026-12-02T12:45:00+05:30', 'confirmed'),
                ('Org', 'Rohan', 'rohan@example.org', '9876543210', 'slot-3',
                 '2027-01-08T14:00:00+05:30', '2027-01-08T14:45:00+05:30', 'failed')`,
      );
      assert.equal((await post(booking())).statusCode, 201);
    });

    it("can't be got round by sending several bookings at once", async () => {
      const results = await Promise.all(
        ["slot-1", "slot-2", "slot-3", "slot-4"].map((slotId) => post(booking({ slotId }))),
      );
      const codes = results.map((r) => r.statusCode).sort();
      assert.deepEqual(codes, [201, 201, 409, 409]);
    });
  });

  describe("email verification", () => {
    let mailApp;
    let sent;
    let mailFails;
    let clock;

    const build = (options = {}) =>
      buildApp({
        pool,
        calendar: {
          busyIntervals: async () => calendarBusy,
          async createDiscoveryCallEvent(b) {
            calendarCalls.push(b);
            return { eventId: `evt-${b.id}`, meetLink: "https://meet.google.com/abc-defg-hij" };
          },
        },
        mailer: {
          async send(message) {
            if (mailFails === message.to || mailFails === true)
              throw new Error("SMTP server is down");
            sent.push(message);
          },
        },
        emailVerification: true,
        now: () => clock,
        busyCacheMs: 0,
        logger: false,
        rateLimit: false,
        ...options,
      });

    before(async () => {
      mailApp = await build();
    });
    after(async () => mailApp?.close());
    beforeEach(() => {
      sent = [];
      mailFails = false;
      clock = NOW;
    });

    const mailPost = (url, body, target = mailApp) =>
      target.inject({ method: "POST", url: `/api/v1/discovery-calls${url}`, body });
    const sendCode = (email = "rohan@example.org") => mailPost("/email-code", { email });
    /** The last 6-digit code emailed to an address. */
    const codeFor = (email = "rohan@example.org") => {
      const mail = sent.filter((m) => m.to === email).at(-1);
      return mail?.subject.match(/\d{6}/)?.[0];
    };

    it("says that a code is needed", async () => {
      const res = await mailApp.inject({
        method: "GET",
        url: "/api/v1/discovery-calls/availability?from=2027-01-05&to=2027-01-05",
      });
      assert.equal(res.json().emailVerification, true);
      const plain = (await availability("?from=2027-01-05&to=2027-01-05")).json();
      assert.equal(plain.emailVerification, false);
    });

    it("emails a 6-digit code to the address, and books only with it", async () => {
      assert.equal((await sendCode()).statusCode, 204);
      assert.equal(sent.length, 1);
      assert.equal(sent[0].to, "rohan@example.org");
      assert.match(sent[0].subject, /^Your Silicon Mango verification code: \d{6}$/);

      const code = codeFor();
      const res = await mailPost("", booking({ code }));
      assert.equal(res.statusCode, 201);
      assert.equal(calendarCalls.length, 1);
    });

    it("refuses a booking with no code, a malformed one, or the wrong one", async () => {
      await sendCode();
      const code = codeFor();
      const wrong = code === "000000" ? "111111" : "000000";
      const fields = async (extra) => (await mailPost("", booking(extra))).json().fields;
      assert.deepEqual(await fields({}), { code: "required" });
      assert.deepEqual(await fields({ code: "12ab" }), { code: "invalid" });
      assert.deepEqual(await fields({ code: wrong }), { code: "invalid" });
      assert.equal(calendarCalls.length, 0);
      // the right code still works after a wrong guess
      assert.equal((await mailPost("", booking({ code }))).statusCode, 201);
    });

    it("locks a code after 5 tries, even for the right code", async () => {
      await sendCode();
      const code = codeFor();
      const wrong = code === "000000" ? "111111" : "000000";
      for (let i = 0; i < 5; i++) await mailPost("", booking({ code: wrong }));
      const res = await mailPost("", booking({ code }));
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.json().fields, { code: "locked" });
      // a fresh code starts over
      await sendCode();
      assert.equal((await mailPost("", booking({ code: codeFor() }))).statusCode, 201);
    });

    it("expires a code after 10 minutes", async () => {
      await sendCode();
      const code = codeFor();
      clock = new Date(NOW.getTime() + 11 * 60 * 1000);
      const res = await mailPost("", booking({ code }));
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.json().fields, { code: "expired" });
    });

    it("uses a code once, and doesn't use it up when the slot turns out to be taken", async () => {
      await sendCode();
      const code = codeFor();
      calendarBusy = [
        {
          start: Date.parse("2027-01-05T12:45:00+05:30"),
          end: Date.parse("2027-01-05T13:30:00+05:30"),
        },
      ];
      assert.equal((await mailPost("", booking({ code }))).statusCode, 409);
      calendarBusy = [];
      assert.equal((await mailPost("", booking({ code, slotId: "slot-3" }))).statusCode, 201);
      // used now
      const again = await mailPost("", booking({ code, slotId: "slot-4" }));
      assert.equal(again.statusCode, 400);
      assert.deepEqual(again.json().fields, { code: "expired" });
    });

    it("treats the email case-insensitively and won't take a code meant for another address", async () => {
      await sendCode("Rohan@Example.org");
      const code = codeFor("Rohan@Example.org");
      const other = await mailPost("", booking({ code, email: "someone@else.org" }));
      assert.deepEqual(other.json().fields, { code: "expired" });
      assert.equal(
        (await mailPost("", booking({ code, email: "ROHAN@example.ORG" }))).statusCode,
        201,
      );
    });

    it("sends at most 3 codes an address an hour", async () => {
      for (let i = 0; i < 3; i++) assert.equal((await sendCode()).statusCode, 204);
      const res = await sendCode("ROHAN@example.org");
      assert.equal(res.statusCode, 429);
      assert.deepEqual(res.json(), { error: "too_many_codes" });
      assert.equal(sent.length, 3);
      assert.equal((await sendCode("other@example.org")).statusCode, 204);
      clock = new Date(NOW.getTime() + 61 * 60 * 1000);
      assert.equal((await sendCode()).statusCode, 204);
    });

    it("rejects a bad address, drops honeypot requests and reports a mail failure", async () => {
      const bad = await mailPost("/email-code", { email: "not-an-email" });
      assert.equal(bad.statusCode, 400);
      assert.deepEqual(bad.json().fields, { email: "invalid" });
      const bot = await mailPost("/email-code", { email: "rohan@example.org", website: "spam" });
      assert.equal(bot.statusCode, 204);
      assert.equal(sent.length, 0);
      mailFails = true;
      const down = await sendCode();
      assert.equal(down.statusCode, 502);
      assert.deepEqual(down.json(), { error: "email_unavailable" });
    });

    it("books without a code when verification is switched off", async () => {
      const open = await build({ emailVerification: false });
      try {
        const res = await mailPost("", booking(), open);
        assert.equal(res.statusCode, 201);
        assert.equal(sent.length, 0);
        assert.equal(
          (await mailPost("/email-code", { email: "rohan@example.org" }, open)).statusCode,
          404,
        );
      } finally {
        await open.close();
      }
    });
  });
});
