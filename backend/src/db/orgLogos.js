/* org_logos queries: the logo strip shown on the site, edited in the admin panel. */

const COLUMNS = `id, name, url, image_url, (image_data IS NOT NULL) AS uploaded, position, visible,
                 updated_at`;

/** API shape. `image` is where the browser loads the picture from. */
const toLogo = (row) => ({
  id: row.id,
  name: row.name,
  url: row.url,
  image: row.uploaded
    ? `/api/v1/org-logos/${row.id}/image?v=${row.updated_at.getTime()}`
    : row.image_url,
  position: row.position,
  visible: row.visible,
});

export function createOrgLogoRepo(pool) {
  return {
    /** Every logo in display order (visibleOnly: only those shown on the site). */
    async list({ visibleOnly = false } = {}) {
      const { rows } = await pool.query(
        `SELECT ${COLUMNS} FROM org_logos
          ${visibleOnly ? "WHERE visible" : ""}
          ORDER BY position, created_at`,
      );
      return rows.map(toLogo);
    },

    /** { data, type } of an uploaded picture, or null. */
    async image(id) {
      const { rows } = await pool.query(
        "SELECT image_data, image_type FROM org_logos WHERE id = $1 AND image_data IS NOT NULL",
        [id],
      );
      return rows.length ? { data: rows[0].image_data, type: rows[0].image_type } : null;
    },

    /** New logo at the end of the strip. `image`: { data: Buffer, type }. */
    async create({ name, url, visible = true, image }) {
      const { rows } = await pool.query(
        `INSERT INTO org_logos (name, url, visible, image_data, image_type, position)
         VALUES ($1, $2, $3, $4, $5, COALESCE((SELECT max(position) + 1 FROM org_logos), 1))
         RETURNING ${COLUMNS}`,
        [name, url, visible, image.data, image.type],
      );
      return toLogo(rows[0]);
    },

    /** Changes any of name, url, visible, image. Returns the logo, or null if there is none. */
    async update(id, { name, url, visible, image }) {
      const { rows } = await pool.query(
        `UPDATE org_logos
            SET name = COALESCE($2, name),
                url = COALESCE($3, url),
                visible = COALESCE($4, visible),
                image_data = COALESCE($5, image_data),
                image_type = COALESCE($6, image_type),
                updated_at = now()
          WHERE id = $1
          RETURNING ${COLUMNS}`,
        [id, name ?? null, url ?? null, visible ?? null, image?.data ?? null, image?.type ?? null],
      );
      return rows.length ? toLogo(rows[0]) : null;
    },

    /** Puts the logos in the order of `ids` (all of them). False if the ids aren't exactly the set. */
    async reorder(ids) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query("SELECT id FROM org_logos FOR UPDATE");
        const known = new Set(rows.map((r) => r.id));
        if (ids.length !== known.size || !ids.every((id) => known.has(id))) {
          await client.query("ROLLBACK");
          return false;
        }
        await client.query(
          `UPDATE org_logos o SET position = t.pos
             FROM unnest($1::uuid[]) WITH ORDINALITY AS t(id, pos)
            WHERE o.id = t.id`,
          [ids],
        );
        await client.query("COMMIT");
        return true;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },

    async remove(id) {
      const { rowCount } = await pool.query("DELETE FROM org_logos WHERE id = $1", [id]);
      return rowCount > 0;
    },
  };
}
