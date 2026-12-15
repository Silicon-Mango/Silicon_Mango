/*
 * Settings from environment variables, checked once at startup. See .env.example.
 */
import {
  JWT_SECRET_MIN_LENGTH,
  jwtKey,
  parsePasswordHash,
  passwordVersion,
} from "./services/adminAuth.js";

export class ConfigError extends Error {}

/** Private and local addresses: the Docker network the frontend's Nginx talks to the API on. */
export const PRIVATE_PROXIES = "loopback,linklocal,uniquelocal";

/**
 * Which proxies may tell the API the visitor's IP (X-Forwarded-For), for rate limits and logs.
 *   "false" / unset  none: the IP is the connecting socket's
 *   "true"           proxies on private addresses only (Nginx in Docker)
 *   anything else    a comma-separated list of IPs / CIDR ranges, for a proxy in front of Nginx
 *                    (add its ranges together with the private ones)
 * Never "trust everyone": Nginx forwards whatever X-Forwarded-For the visitor sent, so the first
 * address in the header is the visitor's to choose, and trusting it would let anyone dodge the
 * sign-in rate limit by changing it on each attempt.
 */
function parseTrustProxy(value) {
  const text = (value ?? "").trim();
  if (!text || text === "false") return false;
  if (text === "true") return PRIVATE_PROXIES;
  const entries = text.split(",").map((e) => e.trim());
  const ok = /^(loopback|linklocal|uniquelocal|[0-9a-fA-F.:]+(\/\d{1,3})?)$/;
  if (entries.some((e) => !ok.test(e))) {
    throw new ConfigError(
      `TRUST_PROXY must be true, false or a comma-separated list of IPs / CIDR ranges, got "${text}"`,
    );
  }
  return entries.join(",");
}

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || "development";
  const production = nodeEnv === "production";

  if (!env.DATABASE_URL) throw new ConfigError("DATABASE_URL is required");

  const port = Number(env.PORT || 8000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError(`PORT must be a port number, got "${env.PORT}"`);
  }

  const googleKeys = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN"];
  const missingGoogle = googleKeys.filter((key) => !env[key]);
  if (missingGoogle.length && missingGoogle.length < googleKeys.length) {
    throw new ConfigError(
      `Set all of ${googleKeys.join(", ")} (missing ${missingGoogle.join(", ")})`,
    );
  }
  // Without them, production runs with discovery call booking switched off (the endpoints answer
  // 503) and development books without creating events (see server.js).

  // Admin panel: one account, JWT sessions. All three values or none; required in production.
  const adminKeys = ["ADMIN_USERNAME", "ADMIN_PASSWORD_HASH", "ADMIN_JWT_SECRET"];
  let admin = null;
  if (adminKeys.some((key) => env[key]?.trim())) {
    const missing = adminKeys.filter((key) => !env[key]?.trim());
    if (missing.length) {
      throw new ConfigError(`Set all of ${adminKeys.join(", ")} (missing ${missing.join(", ")})`);
    }
    if (env.ADMIN_JWT_SECRET.length < JWT_SECRET_MIN_LENGTH) {
      throw new ConfigError(
        `ADMIN_JWT_SECRET must be at least ${JWT_SECRET_MIN_LENGTH} characters: create one with \`npm run admin:jwt-secret\``,
      );
    }
    const passwordHash = parsePasswordHash(env.ADMIN_PASSWORD_HASH);
    if (!passwordHash) {
      throw new ConfigError(
        "ADMIN_PASSWORD_HASH is not a valid hash: create one with `npm run admin:hash-password`",
      );
    }
    admin = {
      // Compared case-insensitively (it is usually an email address).
      username: env.ADMIN_USERNAME.trim().toLowerCase(),
      passwordHash,
      passwordVersion: passwordVersion(env.ADMIN_PASSWORD_HASH),
      jwtKey: jwtKey(env.ADMIN_JWT_SECRET),
      // Secure cookies need HTTPS. Default: on in production, off in development.
      cookieSecure: env.ADMIN_COOKIE_SECURE ? env.ADMIN_COOKIE_SECURE === "true" : production,
    };
  } else if (production) {
    throw new ConfigError(`${adminKeys.join(", ")} are required in production`);
  }

  return {
    production,
    admin,
    port,
    host: env.HOST || "0.0.0.0",
    logLevel: env.LOG_LEVEL || "info",
    // Behind a reverse proxy (Nginx in Docker): rate limits then use the visitor's IP.
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
    databaseUrl: env.DATABASE_URL,
    google: missingGoogle.length
      ? null
      : {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          refreshToken: env.GOOGLE_REFRESH_TOKEN,
          calendarId: env.GOOGLE_CALENDAR_ID || "primary",
        },
  };
}
