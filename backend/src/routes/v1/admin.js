/*
 * Admin panel API (the /admin page). Sessions are JWTs signed with ADMIN_JWT_SECRET
 * (services/adminAuth.js).
 *
 * Accounts: the super admin, from ADMIN_USERNAME / ADMIN_PASSWORD_HASH, sees every menu and manages
 * the other admins (admin_users table). Each added admin sees only the menus in its permissions:
 * "enquiries", "discovery_calls", "logo_strip".
 *
 *                                              needs
 *   POST   /api/v1/admin/login                  -               { username, password } → 204 + cookie
 *   POST   /api/v1/admin/logout                 -               → 204, cookie cleared
 *   GET    /api/v1/admin/me                     signed in       → { username, superAdmin, permissions,
 *                                                                   mustChangePassword }
 *   POST   /api/v1/admin/me/password            added admin     { currentPassword, newPassword } → 204
 *                                                               + new cookie; other sessions end
 *   GET    /api/v1/admin/enquiries              enquiries       ?status=&q=&page=&pageSize= → page + counts
 *   GET    /api/v1/admin/enquiries/export.csv   enquiries       ?status=&q= → CSV download
 *   PATCH  /api/v1/admin/enquiries/:id          enquiries       { status?, notes? } → enquiry
 *   DELETE /api/v1/admin/enquiries/:id          enquiries       → 204
 *   GET    /api/v1/admin/discovery-calls        discovery_calls ?status=&q=&page=&pageSize= → page
 *   GET    /api/v1/admin/logos                  logo_strip      → { items } every logo, shown or hidden
 *   POST   /api/v1/admin/logos                  logo_strip      { name, url, image (data URL), visible? } → 201 logo
 *   PATCH  /api/v1/admin/logos/:id              logo_strip      { name?, url?, image?, visible? } → logo
 *   PUT    /api/v1/admin/logos/order            logo_strip      { ids } (every logo, in order) → { items }
 *   DELETE /api/v1/admin/logos/:id              logo_strip      → 204
 *   GET    /api/v1/admin/users                  super admin     → { superAdmin: { email }, items }
 *   POST   /api/v1/admin/users                  super admin     { email, password, permissions } → 201 user
 *   PATCH  /api/v1/admin/users/:id              super admin     { email?, password?, permissions? } → user
 *   DELETE /api/v1/admin/users/:id              super admin     → 204
 *
 * Every route but login answers 401 { error: "unauthorized" } without a valid session, and 403
 * { error: "forbidden" } without the permission. An added admin still on a password the super
 * admin set (new account, or reset) gets 403 { error: "password_change_required" } from every route
 * but /me and /me/password until they choose their own. Permissions are read from the database on every
 * request, so a change applies at once; deleting an admin or changing its email or password ends
 * its sessions. CSRF: the cookie is SameSite=Strict, so the browser never sends it on requests
 * started by another site. Without configured credentials every route answers 503
 * admin_not_configured.
 */
import {
  deleteEnquirySchema,
  exportEnquiriesSchema,
  listEnquiriesSchema,
  updateEnquirySchema,
} from "../../schemas/enquiries.js";
import {
  EMAIL_PATTERN,
  PERMISSIONS,
  changeOwnPasswordSchema,
  createAdminUserSchema,
  deleteAdminUserSchema,
  updateAdminUserSchema,
} from "../../schemas/adminUsers.js";
import {
  LOGO_BODY_LIMIT,
  createOrgLogoSchema,
  decodeImage,
  deleteOrgLogoSchema,
  reorderOrgLogosSchema,
  updateOrgLogoSchema,
} from "../../schemas/orgLogos.js";
import { EmailTakenError } from "../../db/adminUsers.js";
import {
  SESSION_COOKIE,
  hashPassword,
  parsePasswordHash,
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

export default async function adminRoutes(
  app,
  { admin, enquiries, discoveryCalls, adminUsers, orgLogos, now },
) {
  const notConfigured = (reply) => reply.code(503).send({ error: "admin_not_configured" });

  /**
   * Checks an email and password against the super admin, then the added admins. Returns the JWT
   * subject and claims, or null. Exactly one (slow) password check runs whatever the email, so
   * response times don't tell which emails have accounts.
   */
  async function authenticate(username, password) {
    const email = username.trim().toLowerCase();
    if (safeEqual(email, admin.username)) {
      if (!(await verifyPassword(password, admin.passwordHash))) return null;
      return { subject: admin.username, claims: { pwv: admin.passwordVersion } };
    }
    const user = await adminUsers.findByEmail(email);
    const parsed = user && parsePasswordHash(user.passwordHash);
    const ok = await verifyPassword(password, parsed || admin.passwordHash);
    if (!user || !parsed || !ok) return null;
    await adminUsers.touchLogin(user.id);
    return { subject: user.email, claims: { uid: user.id, sv: user.sessionVersion } };
  }

  /** The signed-in account for a verified token's claims, or null if it no longer holds. */
  async function sessionFor(claims) {
    if (claims.uid !== undefined) {
      if (typeof claims.uid !== "string" || !/^[0-9a-f-]{36}$/i.test(claims.uid)) return null;
      const user = await adminUsers.findById(claims.uid);
      if (!user || user.sessionVersion !== claims.sv || user.email !== claims.sub) return null;
      return {
        id: user.id,
        username: user.email,
        superAdmin: false,
        permissions: user.permissions,
        mustChangePassword: user.mustChangePassword,
      };
    }
    if (claims.sub !== admin.username || claims.pwv !== admin.passwordVersion) return null;
    return {
      username: admin.username,
      superAdmin: true,
      permissions: PERMISSIONS,
      mustChangePassword: false,
    };
  }

  app.post(
    "/admin/login",
    { schema: loginSchema, config: { rateLimit: { max: 10, timeWindow: "15 minutes" } } },
    async (req, reply) => {
      if (!admin) return notConfigured(reply);
      const { username, password } = req.body;
      const session = await authenticate(username, password);
      if (!session) {
        req.log.warn("admin login failed");
        return reply.code(401).send({ error: "invalid_credentials" });
      }
      const token = await signAdminToken(admin.jwtKey, session, now());
      req.log.info({ admin: session.subject }, "admin login");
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
      // Signature and expiry, then that the account still exists with the same email / password.
      const claims = token ? await verifyAdminToken(token, admin.jwtKey, now()) : null;
      const session = claims ? await sessionFor(claims) : null;
      if (!session) {
        return reply.code(401).send({ error: "unauthorized" });
      }
      req.admin = session;
      reply.header("cache-control", "no-store");
      // Still on the password the super admin set: only "who am I" and "set my password" answer.
      if (session.mustChangePassword && !req.routeOptions.config.allowTemporaryPassword) {
        return reply.code(403).send({ error: "password_change_required" });
      }
    });

    const forbidden = (reply) => reply.code(403).send({ error: "forbidden" });
    /** Hook: only admins given `permission` (the super admin has them all). */
    const allow = (permission) => async (req, reply) => {
      if (!req.admin.permissions.includes(permission)) return forbidden(reply);
    };
    const superAdminOnly = async (req, reply) => {
      if (!req.admin.superAdmin) return forbidden(reply);
    };

    secured.get("/admin/me", { config: { allowTemporaryPassword: true } }, async (req) => ({
      username: req.admin.username,
      superAdmin: req.admin.superAdmin,
      permissions: req.admin.permissions,
      mustChangePassword: req.admin.mustChangePassword,
    }));

    // An added admin changes their own password. The super admin's lives in the server settings
    // (ADMIN_PASSWORD_HASH). Rate-limited like sign-in, since it checks a password.
    secured.post(
      "/admin/me/password",
      {
        schema: changeOwnPasswordSchema,
        config: {
          rateLimit: { max: 10, timeWindow: "15 minutes" },
          allowTemporaryPassword: true,
        },
      },
      async (req, reply) => {
        if (req.admin.superAdmin) {
          return reply.code(409).send({ error: "managed_by_server" });
        }
        const { currentPassword, newPassword } = req.body;
        const stored = parsePasswordHash(await adminUsers.passwordHashById(req.admin.id));
        if (!stored || !(await verifyPassword(currentPassword, stored))) {
          req.log.warn({ admin: req.admin.username }, "admin password change: wrong password");
          // Not 401: that would read as "session ended" in the panel.
          return reply.code(400).send({ error: "wrong_password" });
        }
        if (currentPassword === newPassword) {
          return reply.code(400).send({ error: "same_password" });
        }
        const sessionVersion = await adminUsers.setPassword(
          req.admin.id,
          await hashPassword(newPassword, admin.passwordCost),
        );
        if (sessionVersion === null) return reply.code(401).send({ error: "unauthorized" });
        // The new version ends every other session; this browser gets a fresh token.
        const token = await signAdminToken(
          admin.jwtKey,
          { subject: req.admin.username, claims: { uid: req.admin.id, sv: sessionVersion } },
          now(),
        );
        req.log.info({ admin: req.admin.username }, "admin changed own password");
        return reply
          .header("set-cookie", sessionCookie(token, { secure: admin.cookieSecure }))
          .code(204)
          .send();
      },
    );

    await secured.register(async (scope) => {
      scope.addHook("onRequest", allow("enquiries"));
      registerEnquiryRoutes(scope);
    });
    await secured.register(async (scope) => {
      scope.addHook("onRequest", allow("discovery_calls"));
      scope.get("/admin/discovery-calls", { schema: listDiscoveryCallsSchema }, async (req) =>
        discoveryCalls.list(req.query),
      );
    });
    await secured.register(async (scope) => {
      scope.addHook("onRequest", allow("logo_strip"));
      registerLogoRoutes(scope);
    });
    await secured.register(async (scope) => {
      scope.addHook("onRequest", superAdminOnly);
      registerAdminUserRoutes(scope);
    });
  });

  function registerEnquiryRoutes(secured) {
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
  }

  function registerLogoRoutes(scope) {
    const badImage = (reply) =>
      reply
        .code(400)
        .send({ error: "invalid_image", message: "Use a PNG, JPEG, WebP or GIF up to 1 MB." });
    // Pictures travel inside the JSON body, so these routes take a bigger one than the 16 KB default.
    const upload = (schema) => ({ schema, bodyLimit: LOGO_BODY_LIMIT });

    scope.get("/admin/logos", async () => ({ items: await orgLogos.list() }));

    scope.post("/admin/logos", upload(createOrgLogoSchema), async (req, reply) => {
      const image = decodeImage(req.body.image);
      if (!image) return badImage(reply);
      const logo = await orgLogos.create({ ...req.body, name: req.body.name.trim(), image });
      req.log.info({ logoId: logo.id, by: req.admin.username }, "logo added");
      return reply.code(201).send(logo);
    });

    // Registered before /:id so "order" isn't read as an id.
    scope.put("/admin/logos/order", { schema: reorderOrgLogosSchema }, async (req, reply) => {
      if (!(await orgLogos.reorder(req.body.ids))) {
        return reply.code(409).send({ error: "list_changed" });
      }
      req.log.info({ by: req.admin.username }, "logos reordered");
      return { items: await orgLogos.list() };
    });

    scope.patch("/admin/logos/:id", upload(updateOrgLogoSchema), async (req, reply) => {
      const changes = { ...req.body };
      if (changes.name !== undefined) changes.name = changes.name.trim();
      if (changes.image !== undefined) {
        changes.image = decodeImage(changes.image);
        if (!changes.image) return badImage(reply);
      }
      const logo = await orgLogos.update(req.params.id, changes);
      if (!logo) return reply.code(404).send({ error: "not_found" });
      req.log.info({ logoId: logo.id, by: req.admin.username }, "logo updated");
      return logo;
    });

    scope.delete("/admin/logos/:id", { schema: deleteOrgLogoSchema }, async (req, reply) => {
      if (!(await orgLogos.remove(req.params.id)))
        return reply.code(404).send({ error: "not_found" });
      req.log.info({ logoId: req.params.id, by: req.admin.username }, "logo deleted");
      return reply.code(204).send();
    });
  }

  function registerAdminUserRoutes(scope) {
    /** Lower-cased email, or a 400 / 409 reply when it can't be used. */
    const checkEmail = (raw, reply) => {
      const email = raw.trim().toLowerCase();
      if (email === admin.username) {
        reply.code(409).send({ error: "email_taken" });
        return null;
      }
      if (!EMAIL_PATTERN.test(email)) {
        reply.code(400).send({ error: "invalid_request", fields: { email: "invalid" } });
        return null;
      }
      return email;
    };
    const emailTaken = (reply) => reply.code(409).send({ error: "email_taken" });

    scope.get("/admin/users", async () => ({
      superAdmin: { email: admin.username },
      items: await adminUsers.list(),
    }));

    scope.post("/admin/users", { schema: createAdminUserSchema }, async (req, reply) => {
      const email = checkEmail(req.body.email, reply);
      if (!email) return reply;
      try {
        const user = await adminUsers.create({
          email,
          passwordHash: await hashPassword(req.body.password, admin.passwordCost),
          permissions: req.body.permissions,
        });
        req.log.info({ adminUserId: user.id, by: req.admin.username }, "admin user created");
        return reply.code(201).send(user);
      } catch (err) {
        if (err instanceof EmailTakenError) return emailTaken(reply);
        throw err;
      }
    });

    scope.patch("/admin/users/:id", { schema: updateAdminUserSchema }, async (req, reply) => {
      const changes = {};
      if (req.body.email !== undefined) {
        changes.email = checkEmail(req.body.email, reply);
        if (!changes.email) return reply;
      }
      if (req.body.password !== undefined) {
        changes.passwordHash = await hashPassword(req.body.password, admin.passwordCost);
      }
      if (req.body.permissions !== undefined) changes.permissions = req.body.permissions;
      try {
        const user = await adminUsers.update(req.params.id, changes);
        if (!user) return reply.code(404).send({ error: "not_found" });
        req.log.info({ adminUserId: user.id, by: req.admin.username }, "admin user updated");
        return user;
      } catch (err) {
        if (err instanceof EmailTakenError) return emailTaken(reply);
        throw err;
      }
    });

    scope.delete("/admin/users/:id", { schema: deleteAdminUserSchema }, async (req, reply) => {
      const removed = await adminUsers.remove(req.params.id);
      if (!removed) return reply.code(404).send({ error: "not_found" });
      req.log.info({ adminUserId: req.params.id, by: req.admin.username }, "admin user deleted");
      return reply.code(204).send();
    });
  }
}
