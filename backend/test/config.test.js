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
