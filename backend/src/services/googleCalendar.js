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

/**
 * One calendar event as a busy interval { start, end } (ms since epoch), or null when it doesn't
 * block anyone's time: cancelled, shown as "free" (transparent), or declined by the calendar owner.
 * All-day events count in IST. Out-of-office always blocks.
 */
export function busyOf(event) {
  if (!event?.start || !event.end || event.status === "cancelled") return null;
  if (event.transparency === "transparent" && event.eventType !== "outOfOffice") return null;
  if (event.attendees?.some((a) => a.self && a.responseStatus === "declined")) return null;
  const at = (point) =>
    point.dateTime ? Date.parse(point.dateTime) : Date.parse(`${point.date}T00:00:00+05:30`);
  const start = at(event.start);
  const end = at(event.end);
  return Number.isNaN(start) || Number.isNaN(end) || end <= start ? null : { start, end };
}

export function createGoogleCalendar({ clientId, clientSecret, refreshToken, calendarId }) {
  const oauth = new auth.OAuth2(clientId, clientSecret);
  oauth.setCredentials({ refresh_token: refreshToken });
  const api = calendar({ version: "v3", auth: oauth });

  return {
    /**
     * Busy intervals on the calendar between two instants, as [{ start, end }] in ms. Reads only the
     * times, status and the owner's own response of each event (never titles or guests), with the
     * calendar.events permission the booking already has.
     */
    async busyIntervals(timeMinIso, timeMaxIso) {
      const busy = [];
      let pageToken;
      for (let page = 0; page < 5; page++) {
        const { data } = await api.events.list(
          {
            calendarId,
            timeMin: timeMinIso,
            timeMax: timeMaxIso,
            singleEvents: true,
            orderBy: "startTime",
            maxResults: 250,
            pageToken,
            fields:
              "nextPageToken,items(start,end,status,transparency,eventType,attendees(self,responseStatus))",
          },
          { timeout: REQUEST_TIMEOUT_MS },
        );
        for (const event of data.items ?? []) {
          const interval = busyOf(event);
          if (interval) busy.push(interval);
        }
        pageToken = data.nextPageToken;
        if (!pageToken) break;
      }
      return busy;
    },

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
    async busyIntervals() {
      return [];
    },

    async createDiscoveryCallEvent(booking) {
      log.warn(
        { bookingId: booking.id, start: booking.startIso },
        "Google Calendar not configured: no event created, no invite sent",
      );
      return { eventId: `dev-${booking.id}`, meetLink: null };
    },
  };
}
