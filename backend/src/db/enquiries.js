/* enquiries queries. Rows go out in the API's camelCase shape. */

const COLUMNS = `id, name, email, phone, organization, organization_type, service, description,
                 source, status, notes, created_at, updated_at`;

const toEnquiry = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  organization: row.organization,
  organizationType: row.organization_type,
  service: row.service,
  description: row.description,
  source: row.source,
  status: row.status,
  notes: row.notes,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

/** ILIKE pattern that matches `text` literally anywhere (escapes %, _ and \). */
const containsPattern = (text) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * WHERE clause for the admin filters. `status` "all" or undefined means every status; `q` searches
 * name, email, phone, organization and description. Returns { sql, params } with params starting at
 * $1.
 */
function filters({ status, q }, { withStatus = true } = {}) {
  const clauses = [];
  const params = [];
  if (withStatus && status && status !== "all") {
    params.push(status);
    clauses.push(`status = $${params.length}`);
  }
  const term = q?.trim();
  if (term) {
    params.push(containsPattern(term));
    const p = `$${params.length}`;
    clauses.push(
      `(name ILIKE ${p} OR email ILIKE ${p} OR phone ILIKE ${p} OR organization ILIKE ${p}
        OR description ILIKE ${p})`,
    );
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

export function createEnquiryRepo(pool) {
  return {
    async create(e) {
      const { rows } = await pool.query(
        `INSERT INTO enquiries
           (name, email, phone, organization, organization_type, service, description, source)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          e.name,
          e.email,
          e.phone,
          e.organization,
          e.organizationType,
          e.service,
          e.description,
          e.source,
        ],
      );
      return rows[0].id;
    },

    /** One page, newest first, plus the total and per-status counts for the same search. */
    async list({ status, q, page = 1, pageSize = 25 }) {
      const where = filters({ status, q });
      const offset = (page - 1) * pageSize;
      const { rows } = await pool.query(
        `SELECT ${COLUMNS}, count(*) OVER () AS total
           FROM enquiries ${where.sql}
          ORDER BY created_at DESC, id
          LIMIT $${where.params.length + 1} OFFSET $${where.params.length + 2}`,
        [...where.params, pageSize, offset],
      );

      const search = filters({ q }, { withStatus: false });
      const { rows: countRows } = await pool.query(
        `SELECT status, count(*)::int AS n FROM enquiries ${search.sql} GROUP BY status`,
        search.params,
      );
      const counts = { all: 0, new: 0, contacted: 0, closed: 0 };
      for (const { status: s, n } of countRows) {
        counts[s] = n;
        counts.all += n;
      }

      let total = rows.length ? Number(rows[0].total) : 0;
      // Asked past the last page: the window total is missing, so take it from the counts.
      if (!rows.length) total = status && status !== "all" ? counts[status] : counts.all;

      return { items: rows.map(toEnquiry), total, page, pageSize, counts };
    },

    /** Every match (newest first, at most `limit`), for the CSV export. */
    async listAll({ status, q }, limit = 10000) {
      const where = filters({ status, q });
      const { rows } = await pool.query(
        `SELECT ${COLUMNS} FROM enquiries ${where.sql}
          ORDER BY created_at DESC, id
          LIMIT $${where.params.length + 1}`,
        [...where.params, limit],
      );
      return rows.map(toEnquiry);
    },

    /** Sets status and/or notes. Returns the updated enquiry, or null if there is none. */
    async update(id, { status, notes }) {
      const { rows } = await pool.query(
        `UPDATE enquiries
            SET status = COALESCE($2, status),
                notes = COALESCE($3, notes),
                updated_at = now()
          WHERE id = $1
          RETURNING ${COLUMNS}`,
        [id, status ?? null, notes ?? null],
      );
      return rows.length ? toEnquiry(rows[0]) : null;
    },

    /** Returns true if a row was deleted. */
    async remove(id) {
      const { rowCount } = await pool.query("DELETE FROM enquiries WHERE id = $1", [id]);
      return rowCount > 0;
    },
  };
}
