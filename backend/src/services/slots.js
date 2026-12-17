/*
 * Discovery call slots: the one place the schedule is defined.
 *
 * Source: silicon_mango_book_a_discovery_call.html (repo root). Weekdays only, 45-minute calls,
 * times in IST. India has no daylight saving, so IST is always UTC+05:30 and plain string/offset
 * arithmetic is exact (no time zone library needed).
 *
 * Dates travel as "YYYY-MM-DD" strings meaning a calendar day in IST.
 */

export const TIMEZONE = "Asia/Kolkata";
const UTC_OFFSET = "+05:30";
const UTC_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** How far ahead visitors can book, in days from today (IST). */
export const BOOKING_HORIZON_DAYS = 60;

export const SLOTS = [
  { id: "slot-1", start: "12:00", end: "12:45", label: "12:00 PM – 12:45 PM" },
  { id: "slot-2", start: "12:45", end: "13:30", label: "12:45 PM – 01:30 PM" },
  // 01:30 PM – 02:00 PM midday break
  { id: "slot-3", start: "14:00", end: "14:45", label: "02:00 PM – 02:45 PM" },
  { id: "slot-4", start: "15:45", end: "16:30", label: "03:45 PM – 04:30 PM" },
];

const SLOT_BY_ID = new Map(SLOTS.map((slot) => [slot.id, slot]));

export const getSlot = (slotId) => SLOT_BY_ID.get(slotId) ?? null;

/** True for a real calendar date written as YYYY-MM-DD (rejects 2026-02-30). */
export function isValidDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

/** Today's date in IST. */
export const todayInIst = (now) =>
  new Date(now.getTime() + UTC_OFFSET_MS).toISOString().slice(0, 10);

export const addDays = (date, days) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Monday to Friday. */
export function isWeekday(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
}

/** Start/end of a slot on a date: ISO strings with the IST offset, and Date objects. */
export function slotTimes(date, slot) {
  const startIso = `${date}T${slot.start}:00${UTC_OFFSET}`;
  const endIso = `${date}T${slot.end}:00${UTC_OFFSET}`;
  return { startIso, endIso, start: new Date(startIso), end: new Date(endIso) };
}

/**
 * Can this slot be booked right now (ignoring existing bookings)?
 * Returns { ok: true, slot, ...slotTimes } or { ok: false, reason }, reason one of
 * "unknown_slot", "invalid_date", "weekend", "past", "too_soon", "too_far".
 * minNoticeMs: a slot starting sooner than this from now is "too_soon" (default: no notice needed).
 */
export function checkBookable(date, slotId, now, minNoticeMs = 0) {
  const slot = getSlot(slotId);
  if (!slot) return { ok: false, reason: "unknown_slot" };
  if (!isValidDate(date)) return { ok: false, reason: "invalid_date" };
  if (!isWeekday(date)) return { ok: false, reason: "weekend" };
  if (date > addDays(todayInIst(now), BOOKING_HORIZON_DAYS))
    return { ok: false, reason: "too_far" };
  const times = slotTimes(date, slot);
  if (times.start <= now) return { ok: false, reason: "past" };
  if (times.start - now < minNoticeMs) return { ok: false, reason: "too_soon" };
  return { ok: true, slot, ...times };
}

/**
 * Bookable weekdays in [from, to], clamped to today .. today + horizon.
 * Both bounds are inclusive YYYY-MM-DD strings that have already been validated.
 */
export function bookableDays(from, to, now) {
  const today = todayInIst(now);
  const first = from < today ? today : from;
  const lastAllowed = addDays(today, BOOKING_HORIZON_DAYS);
  const last = to > lastAllowed ? lastAllowed : to;
  const days = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    if (isWeekday(date)) days.push(date);
  }
  return days;
}
