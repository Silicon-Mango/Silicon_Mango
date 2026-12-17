/*
 * The logo strip ("Organizations That Trust Us") on the site.
 *
 *   GET /api/v1/org-logos             public → { items: [{ id, name, url, image }] }  (visible ones)
 *   GET /api/v1/org-logos/:id/image   public → the uploaded picture
 *
 * The admin routes that edit it are in admin.js (/admin/logos, permission "logo_strip").
 */
import { orgLogoImageSchema } from "../../schemas/orgLogos.js";

export default async function orgLogoRoutes(app, { orgLogos }) {
  app.get("/org-logos", async (req, reply) => {
    const items = (await orgLogos.list({ visibleOnly: true })).map(({ id, name, url, image }) => ({
      id,
      name,
      url,
      image,
    }));
    return reply.header("cache-control", "no-cache").send({ items });
  });

  app.get("/org-logos/:id/image", { schema: orgLogoImageSchema }, async (req, reply) => {
    const image = await orgLogos.image(req.params.id);
    if (!image) return reply.code(404).send({ error: "not_found" });
    return reply
      .header("content-type", image.type)
      .header("content-security-policy", "default-src 'none'; sandbox")
      .header("x-content-type-options", "nosniff")
      .header("cache-control", "public, max-age=31536000, immutable")
      .send(image.data);
  });
}
