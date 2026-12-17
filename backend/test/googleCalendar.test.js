/* Which calendar events block a discovery call slot. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { busyOf } from "../src/services/googleCalendar.js";

const timed = (extra = {}) => ({
  start: { dateTime: "2027-01-05T14:00:00+05:30" },
  end: { dateTime: "2027-01-05T15:00:00+05:30" },
  ...extra,
});

describe("busyOf", () => {
  it("treats an ordinary event as busy for its whole duration", () => {
    assert.deepEqual(busyOf(timed()), {
      start: Date.parse("2027-01-05T14:00:00+05:30"),
      end: Date.parse("2027-01-05T15:00:00+05:30"),
    });
  });

  it("ignores cancelled events and ones shown as free", () => {
    assert.equal(busyOf(timed({ status: "cancelled" })), null);
    assert.equal(busyOf(timed({ transparency: "transparent" })), null);
  });

  it("ignores an event the calendar owner declined, but not other guests' declines", () => {
    const declined = { self: true, responseStatus: "declined" };
    assert.equal(busyOf(timed({ attendees: [declined] })), null);
    assert.notEqual(
      busyOf(
        timed({
          attendees: [{ responseStatus: "declined" }, { self: true, responseStatus: "accepted" }],
        }),
      ),
      null,
    );
  });

  it("blocks the whole IST day for an all-day event, and always for out of office", () => {
    const allDay = { start: { date: "2027-01-06" }, end: { date: "2027-01-07" } };
    assert.deepEqual(busyOf(allDay), {
      start: Date.parse("2027-01-06T00:00:00+05:30"),
      end: Date.parse("2027-01-07T00:00:00+05:30"),
    });
    assert.notEqual(
      busyOf({ ...allDay, transparency: "transparent", eventType: "outOfOffice" }),
      null,
    );
  });

  it("ignores events with missing or empty times", () => {
    assert.equal(busyOf(null), null);
    assert.equal(busyOf({ start: { dateTime: "2027-01-05T14:00:00+05:30" } }), null);
    assert.equal(busyOf(timed({ end: { dateTime: "2027-01-05T14:00:00+05:30" } })), null);
  });
});
