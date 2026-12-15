/* Starts the API: config, database pool, calendar client, HTTP server, graceful shutdown. */
import pg from "pg";
import { buildApp } from "./app.js";
import { ConfigError, loadConfig } from "./config.js";
import { createFakeCalendar, createGoogleCalendar } from "./services/googleCalendar.js";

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

const app = await buildApp({
  pool,
  calendar,
  admin: config.admin,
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
