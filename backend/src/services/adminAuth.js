/*
 * Admin panel sign-in and JWT sessions.
 *
 * Accounts: the super admin comes from the environment (ADMIN_USERNAME / ADMIN_PASSWORD_HASH) and
 * can add more admins, stored in the admin_users table with the same hash format.
 *
 * Password: stored only as a scrypt hash in ADMIN_PASSWORD_HASH, made with
 * `npm run admin:hash-password`. Format (no "$", so Docker Compose leaves it alone):
 *   scrypt:<N>:<r>:<p>:<salt base64url>:<hash base64url>
 *
 * Session: a JWT (HS256, signed with ADMIN_JWT_SECRET, valid 12 hours) in an HttpOnly,
 * SameSite=Strict cookie scoped to /api/v1/admin, so page scripts can never read it. Claims:
 *   sub  the email / username      iss / aud  this API / the admin panel
 *   iat / exp                      jti        random id
 *   pwv  super admin only: a fingerprint of ADMIN_PASSWORD_HASH, so changing it signs out
 *   uid / sv  added admins only: their id and session_version, so deleting the account or
 *        changing its email or password signs it out
 * Rotating ADMIN_JWT_SECRET also signs everyone out.
 */
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 32;
const DEFAULT_COST = { N: 16384, r: 8, p: 1 };

export const SESSION_COOKIE = "sm_admin_token";
export const SESSION_COOKIE_PATH = "/api/v1/admin";
export const SESSION_TTL_SECONDS = 12 * 60 * 60;
export const JWT_SECRET_MIN_LENGTH = 32;

const JWT_ISSUER = "silicon-mango-api";
const JWT_AUDIENCE = "silicon-mango-admin";

/** Hash for ADMIN_PASSWORD_HASH. */
export async function hashPassword(password, cost = DEFAULT_COST) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LENGTH, { ...cost, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", cost.N, cost.r, cost.p, salt.toString("base64url"), hash.toString("base64url")]
    .map(String)
    .join(":");
}

/** Parses an ADMIN_PASSWORD_HASH value; returns null if it is malformed. */
export function parsePasswordHash(stored) {
  const parts = String(stored).split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (![N, r, p].every(Number.isInteger) || N < 2 || (N & (N - 1)) !== 0) return null;
  const salt = Buffer.from(parts[4], "base64url");
  const hash = Buffer.from(parts[5], "base64url");
  if (salt.length < 8 || hash.length < 16) return null;
  return { N, r, p, salt, hash };
}

/** Constant-time check of a password against a parsed hash. */
export async function verifyPassword(password, parsed) {
  const { N, r, p, salt, hash } = parsed;
  const candidate = await scryptAsync(String(password), salt, hash.length, {
    N,
    r,
    p,
    maxmem: 256 * N * r,
  });
  return timingSafeEqual(candidate, hash);
}

/** Constant-time string comparison (lengths are hidden by hashing first). */
export function safeEqual(a, b) {
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

/** Short fingerprint of the stored password hash (the token's "pwv" claim). */
export const passwordVersion = (storedHash) =>
  createHash("sha256").update(String(storedHash)).digest("base64url").slice(0, 16);

/** Key for HS256 from ADMIN_JWT_SECRET. */
export const jwtKey = (secret) => new TextEncoder().encode(secret);

/** A fresh value for ADMIN_JWT_SECRET. */
export const newJwtSecret = () => randomBytes(48).toString("base64url");

/**
 * Signs a session token.
 *   subject  the email / username shown in the panel
 *   claims   super admin: { pwv }; added admins: { uid, sv } (id and session version)
 */
export function signAdminToken(jwtKey, { subject, claims }, now = new Date()) {
  const iat = Math.floor(now.getTime() / 1000);
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(subject)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt(iat)
    .setExpirationTime(iat + SESSION_TTL_SECONDS)
    .setJti(randomUUID())
    .sign(jwtKey);
}

/**
 * The claims of a valid token, or null. Only HS256 is accepted (no "none", no algorithm
 * switching); signature, issuer, audience and expiry are checked. Whose token it is, and whether
 * that account still exists, is up to the caller (routes/v1/admin.js).
 */
export async function verifyAdminToken(token, jwtKey, now = new Date()) {
  try {
    const { payload } = await jwtVerify(token, jwtKey, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      requiredClaims: ["sub", "iat", "exp"],
      currentDate: now,
    });
    return payload;
  } catch {
    return null;
  }
}

/** Value of one cookie from a Cookie header, or null. */
export function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim() || null;
  }
  return null;
}

/** Set-Cookie value for the session cookie; an empty token with maxAge 0 clears it. */
export function sessionCookie(token, { secure, maxAge = SESSION_TTL_SECONDS }) {
  return [
    `${SESSION_COOKIE}=${token}`,
    `Path=${SESSION_COOKIE_PATH}`,
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Strict",
    secure && "Secure",
  ]
    .filter(Boolean)
    .join("; ");
}
