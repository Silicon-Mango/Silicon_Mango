import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateBooking } from "../src/schemas/discoveryCalls.js";
import {
  addDays,
  bookableDays,
  checkBookable,
  isValidDate,
  isWeekday,
  slotTimes,
  getSlot,
  todayInIst,
} from "../src/services/slots.js";

// Monday 4 January 2027, 10:00 IST
const MONDAY_10AM = new Date("2027-01-04T10:00:00+05:30");

describe("slots", () => {
  it("validates calendar dates", () => {
    assert.equal(isValidDate("2027-01-04"), true);
    assert.equal(isValidDate("2027-02-30"), false);
    assert.equal(isValidDate("2027-1-4"), false);
    assert.equal(isValidDate(undefined), false);
  });

  it("uses the IST date, not the UTC date", () => {
    // 23:00 UTC on 3 Jan is already 4 Jan 04:30 in India
    assert.equal(todayInIst(new Date("2027-01-03T23:00:00Z")), "2027-01-04");
  });

  it("knows weekdays", () => {
    assert.equal(isWeekday("2027-01-04"), true); // Monday
    assert.equal(isWeekday("2027-01-08"), true); // Friday
    assert.equal(isWeekday("2027-01-09"), false); // Saturday
    assert.equal(isWeekday("2027-01-10"), false); // Sunday
  });

  it("adds days across month and year ends", () => {
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2027-02-28", 1), "2027-03-01");
  });

  it("builds slot times in IST", () => {
    const times = slotTimes("2027-01-04", getSlot("slot-4"));
    assert.equal(times.startIso, "2027-01-04T15:45:00+05:30");
    assert.equal(times.endIso, "2027-01-04T16:30:00+05:30");
    assert.equal(times.start.toISOString(), "2027-01-04T10:15:00.000Z");
    assert.equal(times.end - times.start, 45 * 60 * 1000);
  });

  it("checks whether a slot can be booked", () => {
    assert.equal(checkBookable("2027-01-04", "slot-1", MONDAY_10AM).ok, true);
    assert.equal(checkBookable("2027-01-04", "slot-9", MONDAY_10AM).reason, "unknown_slot");
    assert.equal(checkBookable("2027-01-32", "slot-1", MONDAY_10AM).reason, "invalid_date");
    assert.equal(checkBookable("2027-01-09", "slot-1", MONDAY_10AM).reason, "weekend");
    assert.equal(checkBookable("2027-01-01", "slot-1", MONDAY_10AM).reason, "past");
    const afterNoon = new Date("2027-01-04T12:00:00+05:30");
    assert.equal(checkBookable("2027-01-04", "slot-1", afterNoon).reason, "past");
    assert.equal(checkBookable("2027-01-04", "slot-2", afterNoon).ok, true);
    // Monday + 65 days is a Wednesday, beyond the 60-day horizon
    assert.equal(checkBookable(addDays("2027-01-04", 65), "slot-1", MONDAY_10AM).reason, "too_far");
  });

  it("requires the minimum notice before a slot starts", () => {
    const hours = (n) => n * 60 * 60 * 1000;
    const tuesdayNoon = new Date("2027-01-05T12:00:00+05:30");
    // Wednesday 12:00 is exactly 24 h away: allowed. 12:45 the same day is further: allowed.
    assert.equal(checkBookable("2027-01-06", "slot-1", tuesdayNoon, hours(24)).ok, true);
    // One minute short of 24 h: too soon. A slot already started is still just "past".
    const tuesdayNoon1 = new Date("2027-01-05T12:01:00+05:30");
    assert.equal(checkBookable("2027-01-06", "slot-1", tuesdayNoon1, hours(24)).reason, "too_soon");
    assert.equal(checkBookable("2027-01-05", "slot-1", tuesdayNoon1, hours(24)).reason, "past");
    // No notice configured: only "in the past" matters.
    assert.equal(checkBookable("2027-01-05", "slot-3", tuesdayNoon1).ok, true);
  });

  it("lists bookable weekdays, clamped to today and the horizon", () => {
    assert.deepEqual(bookableDays("2027-01-01", "2027-01-11", MONDAY_10AM), [
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
      "2027-01-07",
      "2027-01-08",
      "2027-01-11",
    ]);
    const all = bookableDays("2027-01-04", "2028-01-01", MONDAY_10AM);
    assert.equal(all.at(-1) <= addDays("2027-01-04", 60), true);
  });
});

describe("validateBooking", () => {
  const good = {
    date: "2027-01-04",
    slotId: "slot-1",
    organisation: "Sahyadri Trust",
    name: "Rohan",
    email: "rohan@example.org",
    mobile: "+91 98765 43210",
  };

  it("accepts and trims valid input", () => {
    const { value, errors } = validateBooking({ ...good, name: "  Rohan  " });
    assert.equal(errors, null);
    assert.equal(value.name, "Rohan");
  });

  it("reports every invalid field", () => {
    const { errors } = validateBooking({
      ...good,
      organisation: " A ",
      name: "",
      email: "not-an-email",
      mobile: "12345",
    });
    assert.deepEqual(errors, {
      organisation: "too_short",
      name: "too_short",
      email: "invalid",
      mobile: "invalid",
    });
  });

  it("allows 10 to 15 digit mobiles with formatting, nothing else", () => {
    assert.equal(validateBooking({ ...good, mobile: "9876543210" }).errors, null);
    assert.equal(validateBooking({ ...good, mobile: "(+91) 98765-43210" }).errors, null);
    assert.equal(validateBooking({ ...good, mobile: "1234567890123456" }).errors.mobile, "invalid");
    assert.equal(validateBooking({ ...good, mobile: "98765abc43210" }).errors.mobile, "invalid");
  });
});
