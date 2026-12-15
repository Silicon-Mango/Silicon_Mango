/*
 * Admin panel API (the /admin page). One admin account, from ADMIN_USERNAME / ADMIN_PASSWORD_HASH;
 * sessions are JWTs signed with ADMIN_JWT_SECRET (services/adminAuth.js).
 *
 *   POST   /api/v1/admin/login                  { username, password } → 204 + JWT cookie
 *   POST   /api/v1/admin/logout                 → 204, cookie cleared
 *   GET    /api/v1/admin/me                     → { username }
 *   GET    /api/v1/admin/enquiries              ?status=&q=&page=&pageSize= → page + counts
 *   GET    /api/v1/admin/enquiries/export.csv   ?status=&q= → CSV download
 *   PATCH  /api/v1/admin/enquiries/:id          { status?, notes? } → enquiry
 *   DELETE /api/v1/admin/enquiries/:id          → 204
 *   GET    /api/v1/admin/discovery-calls        ?status=&q=&page=&pageSize= → page
 *
 * Every route but login answers 401 { error: "unauthorized" } without a valid token. CSRF: the
 * cookie is SameSite=Strict, so the browser never sends it on requests started by another site.
 * Without configured credentials every route answers 503 admin_not_configured.
 */
import {
  deleteEnquirySchema,
  exportEnquiriesSchema,
  listEnquiriesSchema,
  updateEnquirySchema,
} from "../../schemas/enquiries.js";
import {
  SESSION_COOKIE,
  readCookie,
  safeEqual,
  sessionCookie,
  signAdminToken,
  verifyAdminToken,
  verifyPassword,
} from "../../services/adminAuth.js";

const loginSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["username", "password"],
    properties: {
      username: { type: "string", maxLength: 200 },
      password: { type: "string", maxLength: 200 },
    },
  },
};

const listDiscoveryCallsSchema = {
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      status: { type: "string", enum: ["all", "pending", "confirmed", "failed", "cancelled"] },
      q: { type: "string", maxLength: 200 },
      page: { type: "integer", minimum: 1, maximum: 100000 },
      pageSize: { type: "integer", minimum: 1, maximum: 100 },
    },
  },
};

const CSV_COLUMNS = [
  ["Received (IST)", (e) => istDateTime(e.createdAt)],
  ["Name", (e) => e.name],
  ["Email", (e) => e.email],
  ["Phone", (e) => e.phone],
  ["Organization", (e) => e.organization],
  ["Organization Type", (e) => e.organizationType],
  ["Service", (e) => e.service],
  ["Project Description", (e) => e.description],
  ["Status", (e) => e.status],
  ["Notes", (e) => e.notes],
  ["Form", (e) => e.source],
];

const IST = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const istDateTime = (iso) => {
  const p = Object.fromEntries(IST.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
};

/**
 * One CSV cell. Text that a spreadsheet would run as a formula (starting with =, +, -, @, tab or
 * CR) gets a leading apostrophe; phone numbers are exempt because the API only accepts digits,
 * spaces and + ( ) - . in them.
 */
function csvCell(value, { formulaSafe = false } = {}) {
  let text = String(value ?? "");
  if (!formulaSafe && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function enquiriesCsv(enquiries) {
  const lines = [CSV_COLUMNS.map(([title]) => csvCell(title)).join(",")];
  for (const e of enquiries) {
    lines.push(
      CSV_COLUMNS.map(([title, get]) => csvCell(get(e), { formulaSafe: title === "Phone" })).join(
        ",",
      ),
    );
  }
  // BOM so Excel opens the file as UTF-8 (names like "Ananya Kulkarni" with non-ASCII letters).
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export default async function adminRoutes(app, { admin, enquiries, discoveryCalls, now }) {
  const notConfigured = (reply) => reply.code(503).send({ error: "admin_not_configured" });

  app.post(
    "/admin/login",
    { schema: loginSchema, config: { rateLimit: { max: 10, timeWindow: "15 minutes" } } },
    async (req, reply) => {
      if (!admin) return notConfigured(reply);
      const { username, password } = req.body;
      // Always run the (slow) password check so a wrong username takes as long as a wrong password.
      const passwordOk = await verifyPassword(password, admin.passwordHash);
      const usernameOk = safeEqual(username.trim().toLowerCase(), admin.username);
      if (!passwordOk || !usernameOk) {
        req.log.warn("admin login failed");
        return reply.code(401).send({ error: "invalid_credentials" });
      }
      const token = await signAdminToken(admin, now());
      req.log.info("admin login");
      return reply
        .header("set-cookie", sessionCookie(token, { secure: admin.cookieSecure }))
        .code(204)
        .send();
    },
  );

  // Tokens are stateless: signing out removes the cookie from this browser.
  app.post("/admin/logout", async (req, reply) => {
    return reply
      .header("set-cookie", sessionCookie("", { secure: admin?.cookieSecure, maxAge: 0 }))
      .code(204)
      .send();
  });

  // Everything below needs a live session.
  await app.register(async (secured) => {
    secured.addHook("onRequest", async (req, reply) => {
      if (!admin) return notConfigured(reply);
      const token = readCookie(req.headers.cookie, SESSION_COOKIE);
      // Checks signature, expiry, and that the token is for the current username and password.
      const username = token ? await verifyAdminToken(token, admin, now()) : null;
      if (!username) {
        return reply.code(401).send({ error: "unauthorized" });
      }
      req.adminUser = username;
      reply.header("cache-control", "no-store");
    });

    secured.get("/admin/me", async (req) => ({ username: req.adminUser }));

    secured.get("/admin/enquiries", { schema: listEnquiriesSchema }, async (req) =>
      enquiries.list(req.query),
    );

    secured.get(
      "/admin/enquiries/export.csv",
      { schema: exportEnquiriesSchema },
      async (req, reply) => {
        const rows = await enquiries.listAll(req.query);
        const day = istDateTime(now().toISOString()).slice(0, 10);
        return reply
          .header("content-type", "text/csv; charset=utf-8")
          .header("content-disposition", `attachment; filename="enquiries-${day}.csv"`)
          .send(enquiriesCsv(rows));
      },
    );

    secured.patch("/admin/enquiries/:id", { schema: updateEnquirySchema }, async (req, reply) => {
      const updated = await enquiries.update(req.params.id, req.body);
      if (!updated) return reply.code(404).send({ error: "not_found" });
      req.log.info({ enquiryId: updated.id, status: updated.status }, "enquiry updated");
      return updated;
    });

    secured.delete("/admin/enquiries/:id", { schema: deleteEnquirySchema }, async (req, reply) => {
      const removed = await enquiries.remove(req.params.id);
      if (!removed) return reply.code(404).send({ error: "not_found" });
      req.log.info({ enquiryId: req.params.id }, "enquiry deleted");
      return reply.code(204).send();
    });

    secured.get("/admin/discovery-calls", { schema: listDiscoveryCallsSchema }, async (req) =>
      discoveryCalls.list(req.query),
    );
  });
}
