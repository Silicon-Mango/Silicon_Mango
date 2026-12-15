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
    // Only true behind a reverse proxy (Nginx in Docker): rate limits then use X-Forwarded-For.
    trustProxy: env.TRUST_PROXY === "true",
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
