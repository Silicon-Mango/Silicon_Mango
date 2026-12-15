/*
 * Discovery call booking.
 *
 *   GET  /api/v1/discovery-calls/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
 *   POST /api/v1/discovery-calls
 *
 * Error responses are { error: <code>, ... } so the frontend can pick its own message:
 *   400 invalid_request   fields: { <field>: "too_short" | "invalid" }
 *   409 slot_unavailable  reason: "booked" | "past" | "weekend" | "too_far"
 *   502 calendar_unavailable  (the booking was not kept; the visitor can try again)
 *   503 discovery_calls_unavailable  (no Google Calendar configured: booking is switched off)
 */
import { SlotTakenError } from "../../db/discoveryCalls.js";
import {
  availabilitySchema,
  createBookingSchema,
  validateBooking,
} from "../../schemas/discoveryCalls.js";
import {
  BOOKING_HORIZON_DAYS,
  SLOTS,
  TIMEZONE,
  addDays,
  bookableDays,
  checkBookable,
  isValidDate,
  slotTimes,
  todayInIst,
} from "../../services/slots.js";

const DEFAULT_RANGE_DAYS = 30;

export default async function discoveryCallRoutes(app, { repo, calendar, now }) {
  // Switched off until Google Calendar is connected: the rest of the API runs normally.
  if (!calendar) {
    const unavailable = async (req, reply) =>
      reply.code(503).send({ error: "discovery_calls_unavailable" });
    app.get("/discovery-calls/availability", unavailable);
    app.post("/discovery-calls", unavailable);
    return;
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

    return {
      timezone: TIMEZONE,
      bookingHorizonDays: BOOKING_HORIZON_DAYS,
      days: days.map((date) => ({
        date,
        slots: SLOTS.map((slot) => {
          const { start, startIso, endIso } = slotTimes(date, slot);
          return {
            id: slot.id,
            label: slot.label,
            start: startIso,
            end: endIso,
            available: start > current && !taken.has(start.getTime()),
          };
        }),
      })),
    };
  });

  app.post(
    "/discovery-calls",
    {
      schema: createBookingSchema,
      config: { rateLimit: { max: 5, timeWindow: "15 minutes" } },
    },
    async (req, reply) => {
      const { value, errors } = validateBooking(req.body);
      if (errors) return reply.code(400).send({ error: "invalid_request", fields: errors });

      const slot = checkBookable(value.date, value.slotId, now());
      if (!slot.ok) {
        if (slot.reason === "unknown_slot" || slot.reason === "invalid_date") {
          const field = slot.reason === "unknown_slot" ? "slotId" : "date";
          return reply.code(400).send({ error: "invalid_request", fields: { [field]: "invalid" } });
        }
        return reply.code(409).send({ error: "slot_unavailable", reason: slot.reason });
      }

      const booking = { ...value, start: slot.start, end: slot.end };
      let id;
      try {
        id = await repo.createPending(booking);
      } catch (err) {
        if (err instanceof SlotTakenError) {
          return reply.code(409).send({ error: "slot_unavailable", reason: "booked" });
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
