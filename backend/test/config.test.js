/* Startup settings: what production accepts and refuses. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Fastify from "fastify";
import { ConfigError, PRIVATE_PROXIES, loadConfig } from "../src/config.js";

const HASH = "scrypt:16384:8:1:WEsYhMSVVb1T2tcWuVBhPw:dYQI79hKFiG-W1SfFsK1TLalTFVAMbFS_UfDNGZDPXE";
const production = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://localhost/silicon_mango",
  ADMIN_USERNAME: "Admin@SiliconMango.org",
  ADMIN_PASSWORD_HASH: HASH,
  ADMIN_JWT_SECRET: "x".repeat(40),
};

describe("config", () => {
  it("starts in production without Google Calendar (booking switched off)", () => {
    const config = loadConfig(production);
    assert.equal(config.google, null);
    assert.equal(config.admin.username, "admin@siliconmango.org");
    assert.equal(config.admin.cookieSecure, true);
  });

  it("requires 24 hours' notice for discovery calls unless told otherwise", () => {
    assert.equal(loadConfig(production).bookingMinNoticeHours, 24);
    assert.equal(
      loadConfig({ ...production, BOOKING_MIN_NOTICE_HOURS: "0" }).bookingMinNoticeHours,
      0,
    );
    assert.equal(
      loadConfig({ ...production, BOOKING_MIN_NOTICE_HOURS: "12.5" }).bookingMinNoticeHours,
      12.5,
    );
    assert.equal(
      loadConfig({ ...production, BOOKING_MIN_NOTICE_HOURS: "" }).bookingMinNoticeHours,
      24,
    );
    for (const bad of ["-1", "169", "soon"]) {
      assert.throws(
        () => loadConfig({ ...production, BOOKING_MIN_NOTICE_HOURS: bad }),
        ConfigError,
        `BOOKING_MIN_NOTICE_HOURS=${bad}`,
      );
    }
  });

  it("sends no email, and asks for no code, until SMTP is set up", () => {
    const config = loadConfig(production);
    assert.equal(config.mail.smtp, null);
    assert.equal(config.mail.verification, true);
    assert.equal(
      loadConfig({ ...production, BOOKING_EMAIL_VERIFICATION: "false" }).mail.verification,
      false,
    );
  });

  it("reads the SMTP settings", () => {
    const smtp = {
      ...production,
      SMTP_HOST: " smtp.example.org ",
      SMTP_USER: "mailer",
      SMTP_PASSWORD: "secret",
      MAIL_FROM: "no-reply@siliconmango.com",
    };
    const on = loadConfig(smtp).mail.smtp;
    assert.deepEqual(on, {
      host: "smtp.example.org",
      port: 587,
      secure: false,
      user: "mailer",
      password: "secret",
      from: { name: "Silicon Mango", address: "no-reply@siliconmango.com" },
    });
    assert.equal(loadConfig({ ...smtp, SMTP_PORT: "465" }).mail.smtp.secure, true);
    assert.equal(
      loadConfig({ ...smtp, SMTP_PORT: "465", SMTP_SECURE: "false" }).mail.smtp.secure,
      false,
    );
    assert.equal(loadConfig({ ...smtp, MAIL_FROM_NAME: "Team" }).mail.smtp.from.name, "Team");
    // a relay that needs no login
    const open = loadConfig({ ...smtp, SMTP_USER: "", SMTP_PASSWORD: "" }).mail.smtp;
    assert.equal(open.user, "");
  });

  it("refuses incomplete SMTP settings", () => {
    const base = { ...production, SMTP_HOST: "smtp.example.org", MAIL_FROM: "a@example.org" };
    assert.throws(() => loadConfig({ ...base, MAIL_FROM: "" }), ConfigError);
    assert.throws(() => loadConfig({ ...base, MAIL_FROM: "not-an-address" }), ConfigError);
    assert.throws(() => loadConfig({ ...base, SMTP_USER: "u" }), ConfigError);
    assert.throws(() => loadConfig({ ...base, SMTP_PASSWORD: "p" }), ConfigError);
    assert.throws(() => loadConfig({ ...base, SMTP_PORT: "99999" }), ConfigError);
  });

  it("uses Google Calendar when all three keys are set", () => {
    const config = loadConfig({
      ...production,
      GOOGLE_CLIENT_ID: "id",
      GOOGLE_CLIENT_SECRET: "secret",
      GOOGLE_REFRESH_TOKEN: "token",
    });
    assert.equal(config.google.calendarId, "primary");
  });

  it("refuses half-set Google keys", () => {
    assert.throws(() => loadConfig({ ...production, GOOGLE_CLIENT_ID: "id" }), ConfigError);
  });

  it("requires the admin settings in production, and a long enough JWT secret", () => {
    const { ADMIN_JWT_SECRET: _s, ...noSecret } = production;
    assert.throws(() => loadConfig(noSecret), /ADMIN_JWT_SECRET/);
    assert.throws(() => loadConfig({ ...production, ADMIN_JWT_SECRET: "short" }), /at least 32/);
    assert.throws(() => loadConfig({ ...production, ADMIN_PASSWORD_HASH: "plain" }), ConfigError);
    const {
      ADMIN_USERNAME: _u,
      ADMIN_PASSWORD_HASH: _h,
      ADMIN_JWT_SECRET: _j,
      ...noAdmin
    } = production;
    assert.throws(() => loadConfig(noAdmin), /required in production/);
  });

  it("lets development run without the admin panel or Google", () => {
    const config = loadConfig({ DATABASE_URL: "postgresql://localhost/silicon_mango" });
    assert.equal(config.admin, null);
    assert.equal(config.google, null);
  });

  it("trusts only private proxies for the visitor's IP", async () => {
    assert.equal(loadConfig(production).trustProxy, false);
    assert.equal(loadConfig({ ...production, TRUST_PROXY: "true" }).trustProxy, PRIVATE_PROXIES);
    assert.equal(
      loadConfig({ ...production, TRUST_PROXY: "uniquelocal, 173.245.48.0/20" }).trustProxy,
      "uniquelocal,173.245.48.0/20",
    );
    assert.throws(() => loadConfig({ ...production, TRUST_PROXY: "everyone" }), /TRUST_PROXY/);

    // Nginx (on the Docker network) appends the visitor's address to whatever X-Forwarded-For the
    // visitor sent; the made-up first entry must not become the IP that rate limits count.
    const app = Fastify({
      trustProxy: loadConfig({ ...production, TRUST_PROXY: "true" }).trustProxy,
    });
    app.get("/", (req) => req.ip);
    const ip = async (xff) =>
      (
        await app.inject({
          url: "/",
          remoteAddress: "172.18.0.3",
          headers: { "x-forwarded-for": xff },
        })
      ).body;
    assert.equal(await ip("203.0.113.9"), "203.0.113.9");
    assert.equal(await ip("6.6.6.6, 203.0.113.9"), "203.0.113.9");
    assert.equal(await ip("10.0.0.1, 203.0.113.9"), "203.0.113.9");
    await app.close();
  });
});
