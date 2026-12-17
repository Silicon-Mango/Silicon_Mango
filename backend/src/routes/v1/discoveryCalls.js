/*
 * Discovery call booking.
 *
 *   GET  /api/v1/discovery-calls/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
 *   POST /api/v1/discovery-calls/email-code   (only when email verification is on)
 *   POST /api/v1/discovery-calls
 *
 * Error responses are { error: <code>, ... } so the frontend can pick its own message:
 *   400 invalid_request   fields: { <field>: "too_short" | "invalid" }
 *   409 slot_unavailable  reason: "booked" | "busy" (the calendar owner has something on) | "past" |
 *                         "too_soon" (less than the minimum notice) | "weekend" | "too_far"
 *   409 booking_limit     the email already has the maximum number of upcoming bookings
 *   429 too_many_codes    (email-code) this address was already sent the most codes an hour allows
 *   502 email_unavailable (email-code) the code could not be emailed
 *
 * Email verification (when a mailer is configured and not switched off): the booking needs the
 * 6-digit `code` emailed to `email` by /email-code, else 400 with fields.code "required" | "invalid"
 * | "expired" | "locked".
 *   502 calendar_unavailable  (the booking was not kept; the visitor can try again)
 *   503 discovery_calls_unavailable  (no Google Calendar configured: booking is switched off)
 */
import { randomUUID } from "node:crypto";
import { BookingLimitError, SlotTakenError } from "../../db/discoveryCalls.js";
import { CODE_TTL_MINUTES, TooManyCodesError } from "../../db/emailCodes.js";
import {
  availabilitySchema,
  createBookingSchema,
  emailCodeSchema,
  isEmail,
  validateBooking,
} from "../../schemas/discoveryCalls.js";
import { verificationCodeEmail } from "../../services/emails.js";
import {
  BOOKING_HORIZON_DAYS,
  SLOTS,
  TIMEZONE,
  addDays,
  bookableDays,
  checkBookable,
  getSlot,
  isValidDate,
  slotTimes,
  todayInIst,
} from "../../services/slots.js";

const DEFAULT_RANGE_DAYS = 30;

/** Upcoming (not yet past) bookings one email address may hold at a time. */
export const MAX_ACTIVE_PER_EMAIL = 2;

const overlaps = (busy, start, end) =>
  busy.some((b) => b.start < end.getTime() && b.end > start.getTime());

export default async function discoveryCallRoutes(
  app,
  {
    repo,
    calendar,
    now,
    minNoticeMs = 0,
    busyCacheMs = 30_000,
    mailer = null, // { send } or null: no email
    emailCodes = null, // the code repo, or null: email verification off
  },
) {
  // Switched off until Google Calendar is connected: the rest of the API runs normally.
  if (!calendar) {
    const unavailable = async (req, reply) =>
      reply.code(503).send({ error: "discovery_calls_unavailable" });
    app.get("/discovery-calls/availability", unavailable);
    app.post("/discovery-calls", unavailable);
    return;
  }

  /**
   * The calendar owner's busy intervals between two instants, so slots clash with nothing they
   * already have on. If Google can't be asked, booking carries on from our own records alone (the
   * calendar call that follows would fail anyway if Google is really down). Availability lists share
   * one short-lived answer so a busy page doesn't call Google on every open.
   */
  const cache = { key: null, at: 0, busy: [] };
  async function busyBetween(from, to, log, { cached = false } = {}) {
    if (!calendar.busyIntervals) return [];
    const key = `${from.getTime()}|${to.getTime()}`;
    if (cached && cache.key === key && Date.now() - cache.at < busyCacheMs) return cache.busy;
    try {
      const busy = await calendar.busyIntervals(from.toISOString(), to.toISOString());
      if (cached) Object.assign(cache, { key, at: Date.now(), busy });
      return busy;
    } catch (err) {
      log.warn(
        { err: { message: err.message, code: err.code } },
        "calendar busy times unavailable",
      );
      return [];
    }
  }

  app.get("/discovery-calls/availability", { schema: availabilitySchema }, async (req, reply) => {
    const current = now();
    const from = req.query.from ?? todayInIst(current);
    const to = req.query.to ?? addDays(from, DEFAULT_RANGE_DAYS);
    if (!isValidDate(from) || !isValidDate(to) || to < from) {
      return reply.code(400).send({ error: "invalid_request", message: "Invalid date range" });
    }

    const days = bookableDays(from, to, current);
    const taken = days.length
      ? await repo.takenSlotStarts(
          slotTimes(days[0], SLOTS[0]).start,
          slotTimes(addDays(days.at(-1), 1), SLOTS[0]).start,
        )
      : new Set();
    const busy = days.length
      ? await busyBetween(
          slotTimes(days[0], SLOTS[0]).start,
          slotTimes(days.at(-1), SLOTS.at(-1)).end,
          req.log,
          { cached: true },
        )
      : [];

    return {
      timezone: TIMEZONE,
      bookingHorizonDays: BOOKING_HORIZON_DAYS,
      emailVerification: !!(mailer && emailCodes),
      days: days.map((date) => ({
        date,
        slots: SLOTS.map((slot) => {
          const { start, end, startIso, endIso } = slotTimes(date, slot);
          return {
            id: slot.id,
            label: slot.label,
            start: startIso,
            end: endIso,
            available:
              start - current >= minNoticeMs &&
              start > current &&
              !taken.has(start.getTime()) &&
              !overlaps(busy, start, end),
          };
        }),
      })),
    };
  });

  const verifying = !!(mailer && emailCodes);

  if (verifying) {
    app.post(
      "/discovery-calls/email-code",
      {
        schema: emailCodeSchema,
        config: { rateLimit: { max: 10, timeWindow: "1 hour" } },
      },
      async (req, reply) => {
        if (req.body.website) {
          req.log.info("email code honeypot filled: dropped");
          return reply.code(204).send();
        }
        const email = req.body.email.trim();
        if (!isEmail(email)) {
          return reply.code(400).send({ error: "invalid_request", fields: { email: "invalid" } });
        }
        let code;
        try {
          code = await emailCodes.issue(email, now());
        } catch (err) {
          if (err instanceof TooManyCodesError) {
            return reply.code(429).send({ error: "too_many_codes" });
          }
          throw err;
        }
        try {
          await mailer.send({
            to: email,
            ...verificationCodeEmail({ code, minutes: CODE_TTL_MINUTES }),
          });
        } catch (err) {
          req.log.error({ err: { message: err.message, code: err.code } }, "verification email");
          return reply.code(502).send({ error: "email_unavailable" });
        }
        return reply.code(204).send();
      },
    );
  }

  app.post(
    "/discovery-calls",
    {
      schema: createBookingSchema,
      config: { rateLimit: { max: 5, timeWindow: "15 minutes" } },
    },
    async (req, reply) => {
      // A filled-in honeypot gets a convincing answer and nothing is saved or sent.
      if (req.body.website) {
        req.log.info("discovery call honeypot filled: dropped");
        return reply.code(201).send({
          id: randomUUID(),
          status: "confirmed",
          date: req.body.date,
          slotId: req.body.slotId,
          label: getSlot(req.body.slotId)?.label ?? "",
          timezone: TIMEZONE,
          meetLink: null,
        });
      }

      const { value, errors } = validateBooking(req.body);
      if (errors) return reply.code(400).send({ error: "invalid_request", fields: errors });

      if (verifying) {
        const code = (req.body.code ?? "").trim();
        const bad = (reason) =>
          reply.code(400).send({ error: "invalid_request", fields: { code: reason } });
        if (!code) return bad("required");
        if (!/^\d{6}$/.test(code)) return bad("invalid");
        const verdict = await emailCodes.check(value.email, code, now());
        if (verdict !== "ok") return bad(verdict);
      }

      const slot = checkBookable(value.date, value.slotId, now(), minNoticeMs);
      if (!slot.ok) {
        if (slot.reason === "unknown_slot" || slot.reason === "invalid_date") {
          const field = slot.reason === "unknown_slot" ? "slotId" : "date";
          return reply.code(400).send({ error: "invalid_request", fields: { [field]: "invalid" } });
        }
        return reply.code(409).send({ error: "slot_unavailable", reason: slot.reason });
      }

      // Asked afresh (no cache): the calendar owner may have added something since the list loaded.
      if (overlaps(await busyBetween(slot.start, slot.end, req.log), slot.start, slot.end)) {
        return reply.code(409).send({ error: "slot_unavailable", reason: "busy" });
      }

      const booking = { ...value, start: slot.start, end: slot.end };
      let id;
      try {
        id = await repo.createPending(booking, { now: now(), maxActive: MAX_ACTIVE_PER_EMAIL });
      } catch (err) {
        if (err instanceof SlotTakenError) {
          return reply.code(409).send({ error: "slot_unavailable", reason: "booked" });
        }
        if (err instanceof BookingLimitError) {
          return reply.code(409).send({ error: "booking_limit" });
        }
        throw err;
      }

      let event;
      try {
        event = await calendar.createDiscoveryCallEvent({
          ...booking,
          id,
          startIso: slot.startIso,
          endIso: slot.endIso,
        });
      } catch (err) {
        req.log.error({ bookingId: id, err: { message: err.message, code: err.code } }, "calendar");
        await repo.markFailed(id, err.message);
        return reply.code(502).send({ error: "calendar_unavailable" });
      }

      await repo.markConfirmed(id, event);
      req.log.info({ bookingId: id, start: slot.startIso }, "discovery call booked");
      if (verifying) await emailCodes.consume(value.email);
      return reply.code(201).send({
        id,
        status: "confirmed",
        date: value.date,
        slotId: slot.slot.id,
        label: slot.slot.label,
        timezone: TIMEZONE,
        start: slot.startIso,
        end: slot.endIso,
        meetLink: event.meetLink,
      });
    },
  );
}
