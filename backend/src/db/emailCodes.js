/*
 * email_codes: the one-time codes that prove a visitor owns the email address they booked with.
 *
 * One row per address: asking again replaces the code. Only a hash is stored. A code is valid for
 * CODE_TTL_MINUTES and allows MAX_ATTEMPTS tries (every try counts, right or wrong); an address can
 * be sent at most MAX_SENDS_PER_HOUR codes an hour, so the form can't be used to flood someone's
 * inbox. The code is deleted once the booking succeeds.
 */
import { createHash, randomInt, timingSafeEqual } from "node:crypto";

export const CODE_TTL_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
export const MAX_SENDS_PER_HOUR = 3;

const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export class TooManyCodesError extends Error {
  constructor() {
    super("Too many codes requested for this email");
    this.name = "TooManyCodesError";
  }
}

const normalise = (email) => email.trim().toLowerCase();
const hashOf = (email, code) => createHash("sha256").update(`${email}:${code}`).digest("hex");
const sameHash = (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function createEmailCodeRepo(pool) {
  return {
    /** Makes and stores a new code for the address and returns it (to be emailed). */
    async issue(rawEmail, now = new Date()) {
      const email = normalise(rawEmail);
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        // Forget addresses whose code has expired and whose hourly window is over
        await client.query(
          "DELETE FROM email_codes WHERE expires_at < $1 AND window_started < $2",
          [now, new Date(now.getTime() - HOUR_MS)],
        );
        const { rows } = await client.query(
          "SELECT sent_count, window_started FROM email_codes WHERE email = $1 FOR UPDATE",
          [email],
        );
        const windowOpen =
          rows.length && now.getTime() - rows[0].window_started.getTime() < HOUR_MS;
        if (windowOpen && rows[0].sent_count >= MAX_SENDS_PER_HOUR) throw new TooManyCodesError();
        await client.query(
          `INSERT INTO email_codes (email, code_hash, expires_at, attempts, sent_count, window_started)
           VALUES ($1, $2, $3, 0, $4, $5)
           ON CONFLICT (email) DO UPDATE
             SET code_hash = $2, expires_at = $3, attempts = 0,
                 sent_count = $4, window_started = $5`,
          [
            email,
            hashOf(email, code),
            new Date(now.getTime() + CODE_TTL_MINUTES * MINUTE_MS),
            windowOpen ? rows[0].sent_count + 1 : 1,
            windowOpen ? rows[0].window_started : now,
          ],
        );
        await client.query("COMMIT");
        return code;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },

    /**
     * Checks a code. Returns "ok", "invalid" (wrong code), "expired" (none issued, or too old) or
     * "locked" (too many tries). Every try uses up one attempt, so guesses can't be sent in parallel
     * to get round the limit. A correct code stays valid until consume() (or it expires).
     */
    async check(rawEmail, code, now = new Date()) {
      const email = normalise(rawEmail);
      const { rows } = await pool.query(
        `UPDATE email_codes SET attempts = attempts + 1
          WHERE email = $1 AND expires_at > $2 AND attempts < $3
          RETURNING code_hash`,
        [email, now, MAX_ATTEMPTS],
      );
      if (rows.length) return sameHash(rows[0].code_hash, hashOf(email, code)) ? "ok" : "invalid";
      const { rows: existing } = await pool.query(
        "SELECT expires_at FROM email_codes WHERE email = $1",
        [email],
      );
      return existing.length && existing[0].expires_at > now ? "locked" : "expired";
    },

    async consume(rawEmail) {
      await pool.query("DELETE FROM email_codes WHERE email = $1", [normalise(rawEmail)]);
    },
  };
}
