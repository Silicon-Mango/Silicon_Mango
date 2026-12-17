/*
 * Builds the Fastify app. Dependencies are passed in so tests can swap the calendar and the clock:
 *   pool      pg Pool
 *   calendar  { createDiscoveryCallEvent(booking) }, or (log) => that object, for a calendar that
 *             logs through the app's logger, or null: discovery call booking switched off (503)
 *   now       () => Date
 *   mailer    { send({ to, subject, text, html? }) }, or (log) => that, or null: no email (no verification)
 *   emailVerification  visitors must prove they own their email with a code (needs a mailer)
 *   minNoticeHours  discovery calls can't be booked closer to their start than this (default 0)
 *   busyCacheMs     how long the calendar's busy times are reused for availability lists (default
 *                   30 s; tests set 0)
 *   rateLimit false turns rate limiting off (tests send every request from one address)
 *   admin     { username, passwordHash, passwordVersion, jwtKey, cookieSecure, passwordCost? } from
 *             config, or null (admin panel off). username / passwordHash are the super admin;
 *             passwordCost (scrypt N, r, p) is for hashing added admins' passwords (tests lower it)
 */
import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import { createAdminUserRepo } from "./db/adminUsers.js";
import { createDiscoveryCallRepo } from "./db/discoveryCalls.js";
import { createEmailCodeRepo } from "./db/emailCodes.js";
import { createEnquiryRepo } from "./db/enquiries.js";
import { createOrgLogoRepo } from "./db/orgLogos.js";
import adminRoutes from "./routes/v1/admin.js";
import discoveryCallRoutes from "./routes/v1/discoveryCalls.js";
import enquiryRoutes from "./routes/v1/enquiries.js";
import healthRoutes from "./routes/v1/health.js";
import orgLogoRoutes from "./routes/v1/orgLogos.js";

export async function buildApp({
  pool,
  calendar,
  admin = null,
  now = () => new Date(),
  mailer = null,
  emailVerification = false,
  minNoticeHours = 0,
  busyCacheMs,
  logger = true,
  trustProxy = false,
  rateLimit: rateLimitEnabled = true,
}) {
  const app = Fastify({
    logger,
    trustProxy,
    bodyLimit: 16 * 1024,
    // Reject unknown body properties instead of silently dropping them.
    ajv: { customOptions: { removeAdditional: false } },
  });

  if (rateLimitEnabled) {
    await app.register(rateLimit, { global: true, max: 120, timeWindow: "1 minute" });
  }

  app.setErrorHandler((err, req, reply) => {
    if (err.validation) {
      return reply.code(400).send({ error: "invalid_request", message: err.message });
    }
    if (err.statusCode && err.statusCode < 500) {
      return reply
        .code(err.statusCode)
        .send({ error: err.code || "request_error", message: err.message });
    }
    req.log.error({ err }, "unhandled error");
    return reply.code(500).send({ error: "internal_error" });
  });

  app.setNotFoundHandler((req, reply) => reply.code(404).send({ error: "not_found" }));

  const repo = createDiscoveryCallRepo(pool);
  const enquiries = createEnquiryRepo(pool);
  const orgLogos = createOrgLogoRepo(pool);
  if (typeof calendar === "function") calendar = calendar(app.log);
  if (typeof mailer === "function") mailer = mailer(app.log);
  await app.register(
    async (v1) => {
      await v1.register(healthRoutes, { pool });
      await v1.register(discoveryCallRoutes, {
        repo,
        calendar,
        now,
        mailer,
        emailCodes: mailer && emailVerification ? createEmailCodeRepo(pool) : null,
        minNoticeMs: minNoticeHours * 60 * 60 * 1000,
        busyCacheMs,
      });
      await v1.register(enquiryRoutes, { enquiries });
      await v1.register(orgLogoRoutes, { orgLogos });
      await v1.register(adminRoutes, {
        admin,
        enquiries,
        discoveryCalls: repo,
        adminUsers: createAdminUserRepo(pool),
        orgLogos,
        now,
      });
    },
    { prefix: "/api/v1" },
  );

  return app;
}
