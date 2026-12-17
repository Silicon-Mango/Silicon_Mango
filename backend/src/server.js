/* Starts the API: config, database pool, calendar client, HTTP server, graceful shutdown. */
import pg from "pg";
import { buildApp } from "./app.js";
import { ConfigError, loadConfig } from "./config.js";
import { createFakeCalendar, createGoogleCalendar } from "./services/googleCalendar.js";
import { createFakeMailer, createSmtpMailer } from "./services/mailer.js";

let config;
try {
  config = loadConfig();
} catch (err) {
  if (!(err instanceof ConfigError)) throw err;
  console.error(`Configuration error: ${err.message}`);
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });
pool.on("error", (err) => console.error("PostgreSQL pool error:", err.message));

// No Google credentials: production switches discovery call booking off (null); development stores
// bookings without creating calendar events.
let calendar = null;
if (config.google) calendar = createGoogleCalendar(config.google);
else if (!config.production) calendar = createFakeCalendar;

// Email: over SMTP when configured; without it, development writes the emails to the log (so the
// code can be read there) and production sends none (and asks visitors for no code).
let mailer = null;
if (config.mail.smtp) mailer = createSmtpMailer(config.mail.smtp);
else if (!config.production) mailer = createFakeMailer;

const app = await buildApp({
  pool,
  calendar,
  mailer,
  emailVerification: config.mail.verification,
  admin: config.admin,
  minNoticeHours: config.bookingMinNoticeHours,
  logger: { level: config.logLevel },
  trustProxy: config.trustProxy,
});

if (!config.google) {
  app.log.warn(
    config.production
      ? "Google Calendar not configured: discovery call booking is off (503)"
      : "Google Calendar not configured: bookings will not send invites",
  );
}
if (!config.mail.smtp && config.production) {
  app.log.warn("SMTP not configured (SMTP_HOST): visitors' emails are not verified");
}
if (config.mail.smtp) {
  // Check the SMTP login now so a wrong password shows up in the deploy logs, not at the first
  // visitor. Never blocks or stops the server.
  mailer.verify().then(
    () => app.log.info(`SMTP ready (${config.mail.smtp.host}:${config.mail.smtp.port})`),
    (err) =>
      app.log.error({ err: err.message }, "SMTP check failed: verification emails will fail"),
  );
}
if (!config.admin)
  app.log.warn(
    "Admin panel not configured: set ADMIN_USERNAME, ADMIN_PASSWORD_HASH and ADMIN_JWT_SECRET",
  );

let closing = false;
async function shutdown(signal) {
  if (closing) return;
  closing = true;
  app.log.info(`${signal} received, shutting down`);
  try {
    await app.close();
    await pool.end();
    process.exit(0);
  } catch (err) {
    app.log.error({ err }, "error during shutdown");
    process.exit(1);
  }
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

try {
  await app.listen({ port: config.port, host: config.host });
} catch (err) {
  app.log.error({ err }, "failed to start");
  await pool.end();
  process.exit(1);
}
