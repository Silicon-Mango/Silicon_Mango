/* admin_users queries: the admin panel accounts managed by the super admin. */

const COLUMNS = `id, email, permissions, session_version, must_change_password, last_login_at,
                 created_at, updated_at`;

/** API shape. The password hash never leaves this module except through findByEmail. */
const toAdminUser = (row) => ({
  id: row.id,
  email: row.email,
  permissions: row.permissions,
  // Still on the password the super admin set; must choose their own before using the panel.
  mustChangePassword: row.must_change_password,
  lastLoginAt: row.last_login_at ? row.last_login_at.toISOString() : null,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

/** Postgres unique_violation on the email column. */
const isEmailTaken = (err) => err?.code === "23505";

export class EmailTakenError extends Error {}

export function createAdminUserRepo(pool) {
  return {
    async list() {
      const { rows } = await pool.query(`SELECT ${COLUMNS} FROM admin_users ORDER BY email`);
      return rows.map(toAdminUser);
    },

    /** For sign-in: { id, email, passwordHash, sessionVersion } or null. */
    async findByEmail(email) {
      const { rows } = await pool.query(
        "SELECT id, email, password_hash, session_version FROM admin_users WHERE email = $1",
        [email],
      );
      if (!rows.length) return null;
      const r = rows[0];
      return {
        id: r.id,
        email: r.email,
        passwordHash: r.password_hash,
        sessionVersion: r.session_version,
      };
    },

    /** For each signed-in request: the user plus sessionVersion, or null if deleted. */
    async findById(id) {
      const { rows } = await pool.query(`SELECT ${COLUMNS} FROM admin_users WHERE id = $1`, [id]);
      if (!rows.length) return null;
      return { ...toAdminUser(rows[0]), sessionVersion: rows[0].session_version };
    },

    /** Stored password hash for an id, or null (for "change my password"). */
    async passwordHashById(id) {
      const { rows } = await pool.query("SELECT password_hash FROM admin_users WHERE id = $1", [
        id,
      ]);
      return rows.length ? rows[0].password_hash : null;
    },

    /**
     * The admin's own new password: clears must_change_password. Returns the new session version
     * (null if the user is gone).
     */
    async setPassword(id, passwordHash) {
      const { rows } = await pool.query(
        `UPDATE admin_users
            SET password_hash = $2, session_version = session_version + 1,
                must_change_password = false, updated_at = now()
          WHERE id = $1
          RETURNING session_version`,
        [id, passwordHash],
      );
      return rows.length ? rows[0].session_version : null;
    },

    async create({ email, passwordHash, permissions }) {
      try {
        const { rows } = await pool.query(
          `INSERT INTO admin_users (email, password_hash, permissions)
           VALUES ($1, $2, $3)
           RETURNING ${COLUMNS}`,
          [email, passwordHash, permissions],
        );
        return toAdminUser(rows[0]);
      } catch (err) {
        if (isEmailTaken(err)) throw new EmailTakenError();
        throw err;
      }
    },

    /**
     * Changes any of email, passwordHash, permissions. A new email or password signs that account
     * out everywhere; a password set here (by the super admin) must be replaced at next sign-in.
     * Returns the user, or null if there is none.
     */
    async update(id, { email, passwordHash, permissions }) {
      try {
        const { rows } = await pool.query(
          `UPDATE admin_users
              SET email = COALESCE($2, email),
                  password_hash = COALESCE($3, password_hash),
                  permissions = COALESCE($4, permissions),
                  must_change_password = must_change_password OR $3::text IS NOT NULL,
                  session_version = session_version
                    + CASE WHEN ($2::text IS NOT NULL AND $2 <> email) OR $3::text IS NOT NULL
                           THEN 1 ELSE 0 END,
                  updated_at = now()
            WHERE id = $1
            RETURNING ${COLUMNS}`,
          [id, email ?? null, passwordHash ?? null, permissions ?? null],
        );
        return rows.length ? toAdminUser(rows[0]) : null;
      } catch (err) {
        if (isEmailTaken(err)) throw new EmailTakenError();
        throw err;
      }
    },

    async remove(id) {
      const { rowCount } = await pool.query("DELETE FROM admin_users WHERE id = $1", [id]);
      return rowCount > 0;
    },

    async touchLogin(id) {
      await pool.query("UPDATE admin_users SET last_login_at = now() WHERE id = $1", [id]);
    },
  };
}
