/*
 * discovery_calls queries.
 *
 * A booking is inserted as "pending" before the Google Calendar call and becomes "confirmed" or
 * "failed" after it. The partial unique index on slot_start (pending + confirmed rows) is the
 * double-booking guard. If the process dies between the two steps, the row stays "pending"; after
 * PENDING_TTL it no longer blocks the slot (it is marked failed on the next attempt to book it).
 */

const PENDING_TTL = "5 minutes";
const UNIQUE_VIOLATION = "23505";

export class SlotTakenError extends Error {
  constructor() {
    super("Slot already booked");
    this.name = "SlotTakenError";
  }
}

export class BookingLimitError extends Error {
  constructor() {
    super("Too many upcoming bookings for this email");
    this.name = "BookingLimitError";
  }
}

export function createDiscoveryCallRepo(pool) {
  return {
    /** Start times (ms since epoch) of live bookings with slot_start in [from, to). */
    async takenSlotStarts(from, to) {
      const { rows } = await pool.query(
        `SELECT slot_start FROM discovery_calls
          WHERE slot_start >= $1 AND slot_start < $2
            AND (status = 'confirmed'
                 OR (status = 'pending' AND created_at > now() - $3::interval))`,
        [from, to, PENDING_TTL],
      );
      return new Set(rows.map((row) => row.slot_start.getTime()));
    },

    /**
     * Inserts a pending booking. Throws SlotTakenError if the slot already has a live booking, and
     * BookingLimitError if the email already has `maxActive` upcoming ones (as of `now`). The limit
     * check and the insert share one transaction, serialised per email, so two requests sent at
     * once can't both slip under it.
     */
    async createPending(booking, { now = new Date(), maxActive = Infinity } = {}) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(
          `UPDATE discovery_calls
              SET status = 'failed', failure_reason = 'pending timeout', updated_at = now()
            WHERE slot_start = $1 AND status = 'pending'
              AND created_at <= now() - $2::interval`,
          [booking.start, PENDING_TTL],
        );
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
          booking.email.toLowerCase(),
        ]);
        const { rows: active } = await client.query(
          `SELECT count(*)::int AS n FROM discovery_calls
            WHERE lower(email) = lower($1) AND slot_end > $2
              AND (status = 'confirmed'
                   OR (status = 'pending' AND created_at > now() - $3::interval))`,
          [booking.email, now, PENDING_TTL],
        );
        if (active[0].n >= maxActive) throw new BookingLimitError();
        const { rows } = await client.query(
          `INSERT INTO discovery_calls
             (organisation, name, email, mobile, slot_id, slot_start, slot_end)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id`,
          [
            booking.organisation,
            booking.name,
            booking.email,
            booking.mobile,
            booking.slotId,
            booking.start,
            booking.end,
          ],
        );
        await client.query("COMMIT");
        return rows[0].id;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        if (err.code === UNIQUE_VIOLATION) throw new SlotTakenError();
        throw err;
      } finally {
        client.release();
      }
    },

    async markConfirmed(id, { eventId, meetLink }) {
      await pool.query(
        `UPDATE discovery_calls
            SET status = 'confirmed', calendar_event_id = $2, meet_link = $3, updated_at = now()
          WHERE id = $1`,
        [id, eventId, meetLink],
      );
    },

    /**
     * Admin panel: one page of bookings, latest slot first. `status` "all" or undefined means every
     * status; `q` searches organisation, name, email and mobile.
     */
    async list({ status, q, page = 1, pageSize = 25 }) {
      const clauses = [];
      const params = [];
      if (status && status !== "all") {
        params.push(status);
        clauses.push(`status = $${params.length}`);
      }
      const term = q?.trim();
      if (term) {
        params.push(`%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
        const p = `$${params.length}`;
        clauses.push(
          `(organisation ILIKE ${p} OR name ILIKE ${p} OR email ILIKE ${p} OR mobile ILIKE ${p})`,
        );
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const { rows } = await pool.query(
        `SELECT id, organisation, name, email, mobile, slot_id, slot_start, slot_end, status,
                meet_link, failure_reason, created_at, count(*) OVER () AS total
           FROM discovery_calls ${where}
          ORDER BY slot_start DESC, id
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, pageSize, (page - 1) * pageSize],
      );
      let total = rows.length ? Number(rows[0].total) : 0;
      if (!rows.length && page > 1) {
        const { rows: c } = await pool.query(
          `SELECT count(*)::int AS n FROM discovery_calls ${where}`,
          params,
        );
        total = c[0].n;
      }
      return {
        items: rows.map((row) => ({
          id: row.id,
          organisation: row.organisation,
          name: row.name,
          email: row.email,
          mobile: row.mobile,
          slotId: row.slot_id,
          start: row.slot_start.toISOString(),
          end: row.slot_end.toISOString(),
          status: row.status,
          meetLink: row.meet_link,
          failureReason: row.failure_reason,
          createdAt: row.created_at.toISOString(),
        })),
        total,
        page,
        pageSize,
      };
    },

    async markFailed(id, reason) {
      await pool.query(
        `UPDATE discovery_calls
            SET status = 'failed', failure_reason = $2, updated_at = now()
          WHERE id = $1`,
        [id, String(reason).slice(0, 500)],
      );
    },
  };
}
