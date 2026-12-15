/*
 * Google Calendar: creates the discovery call event on Silicon Mango's calendar with a Google Meet
 * room and has Google email the invite to the visitor. Same request as the Apps Script design in
 * the reference booking page (conferenceDataVersion 1, hangoutsMeet, sendUpdates "all").
 *
 * Auth: OAuth client + refresh token of the Google account that owns the calendar
 * (see `npm run google:auth`). Works for Gmail and Google Workspace accounts alike.
 */
import { auth, calendar } from "@googleapis/calendar";
import { TIMEZONE } from "./slots.js";

const REQUEST_TIMEOUT_MS = 15_000;

const meetLinkOf = (event) =>
  event.hangoutLink ??
  event.conferenceData?.entryPoints?.find((entry) => entry.entryPointType === "video")?.uri ??
  null;

export function createGoogleCalendar({ clientId, clientSecret, refreshToken, calendarId }) {
  const oauth = new auth.OAuth2(clientId, clientSecret);
  oauth.setCredentials({ refresh_token: refreshToken });
  const api = calendar({ version: "v3", auth: oauth });

  return {
    /** Returns { eventId, meetLink }. meetLink may be null if Google is still creating the room. */
    async createDiscoveryCallEvent(booking) {
      const { data: event } = await api.events.insert(
        {
          calendarId,
          conferenceDataVersion: 1,
          sendUpdates: "all",
          requestBody: {
            summary: `Silicon Mango Discovery Call — ${booking.organisation}`,
            description: [
              `Attendee: ${booking.name}`,
              `Organisation: ${booking.organisation}`,
              `Email: ${booking.email}`,
              `Mobile: ${booking.mobile}`,
            ].join("\n"),
            start: { dateTime: booking.startIso, timeZone: TIMEZONE },
            end: { dateTime: booking.endIso, timeZone: TIMEZONE },
            attendees: [{ email: booking.email, displayName: booking.name }],
            conferenceData: {
              // Using the booking id makes the Meet request idempotent if Google retries it.
              createRequest: {
                requestId: booking.id,
                conferenceSolutionKey: { type: "hangoutsMeet" },
              },
            },
            reminders: { useDefault: true },
          },
        },
        { timeout: REQUEST_TIMEOUT_MS },
      );

      let meetLink = meetLinkOf(event);
      if (!meetLink && event.conferenceData?.createRequest?.status?.statusCode === "pending") {
        // Meet rooms are usually ready immediately; if not, look once more.
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const { data: refreshed } = await api.events.get(
          { calendarId, eventId: event.id },
          { timeout: REQUEST_TIMEOUT_MS },
        );
        meetLink = meetLinkOf(refreshed);
      }
      return { eventId: event.id, meetLink };
    },
  };
}

/**
 * Development stand-in when no Google credentials are configured: books normally but creates no
 * event and sends no email. Never used in production (config refuses to start without credentials).
 */
export function createFakeCalendar(log) {
  return {
    async createDiscoveryCallEvent(booking) {
      log.warn(
        { bookingId: booking.id, start: booking.startIso },
        "Google Calendar not configured: no event created, no invite sent",
      );
      return { eventId: `dev-${booking.id}`, meetLink: null };
    },
  };
}
