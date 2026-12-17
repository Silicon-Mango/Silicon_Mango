/*
 * Enquiry form + admin panel API tests, against a real PostgreSQL database (TEST_DATABASE_URL, which
 * these tests wipe). Skipped without it, except the pure CSV / cookie checks at the end.
 */
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, before, beforeEach, describe, it } from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.js";
import { enquiriesCsv } from "../src/routes/v1/admin.js";
import { SignJWT, decodeJwt, decodeProtectedHeader } from "jose";
import {
  hashPassword,
  jwtKey,
  parsePasswordHash,
  passwordVersion,
  readCookie,
} from "../src/services/adminAuth.js";

const DATABASE_URL = process.env.TEST_DATABASE_URL;
const PASSWORD = "correct horse battery staple";
const JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
const COOKIE = "sm_admin_token";
const START = new Date("2027-01-04T10:00:00+05:30");

const enquiry = (overrides = {}) => ({
  name: "Ananya Kulkarni",
  email: "ananya@example.org",
  phone: "+91 98765 43210",
  organization: "Gramin Vikas Foundation",
  organizationType: "Corporate CSR",
  service: "Workflow Automation",
  description: "Automate 80G receipts",
  source: "contact",
  ...overrides,
});

async function migrate(pool) {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    const sql = await readFile(new URL(file, dir), "utf8");
    await pool.query(sql.split("-- Down Migration")[0]);
  }
}

describe("enquiries + admin API", { skip: !DATABASE_URL && "TEST_DATABASE_URL not set" }, () => {
  let pool;
  let app;
  let admin;
  let clock;

  before(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL });
    await migrate(pool);
    // Low cost: keeps the tests fast.
    const stored = await hashPassword(PASSWORD, { N: 1024, r: 8, p: 1 });
    admin = {
      username: "admin",
      passwordHash: parsePasswordHash(stored),
      passwordVersion: passwordVersion(stored),
      jwtKey: jwtKey(JWT_SECRET),
      cookieSecure: true,
      passwordCost: { N: 1024, r: 8, p: 1 },
    };
    app = await buildApp({
      pool,
      calendar: { createDiscoveryCallEvent: async () => ({ eventId: "e", meetLink: "m" }) },
      admin,
      now: () => clock,
      logger: false,
      rateLimit: false,
    });
  });

  after(async () => {
    await app?.close();
    await pool?.end();
  });

  beforeEach(async () => {
    clock = START;
    await pool.query("TRUNCATE enquiries, discovery_calls, admin_users");
  });

  const submit = (body) => app.inject({ method: "POST", url: "/api/v1/enquiries", body });

  async function login(username = "admin", password = PASSWORD) {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/admin/login",
      body: { username, password },
    });
    const setCookie = res.headers["set-cookie"];
    const token = setCookie ? readCookie(setCookie.split(";")[0], COOKIE) : null;
    return { res, setCookie, token, cookie: token ? `${COOKIE}=${token}` : null };
  }

  const as = (cookie) => (method, url, body) =>
    app.inject({ method, url, body, headers: cookie ? { cookie } : {} });

  describe("POST /enquiries", () => {
    it("saves a valid enquiry", async () => {
      const res = await submit(enquiry());
      assert.equal(res.statusCode, 201);
      const { rows } = await pool.query("SELECT * FROM enquiries");
      assert.equal(rows.length, 1);
      assert.equal(rows[0].id, res.json().id);
      assert.equal(rows[0].organization_type, "Corporate CSR");
      assert.equal(rows[0].status, "new");
      assert.equal(rows[0].source, "contact");
    });

    it("defaults the optional fields", async () => {
      const {
        organizationType: _t,
        service: _s,
        description: _d,
        source: _src,
        ...required
      } = enquiry();
      assert.equal((await submit(required)).statusCode, 201);
      const { rows } = await pool.query("SELECT * FROM enquiries");
      assert.equal(rows[0].organization_type, "NGO / Non-Profit");
      assert.equal(rows[0].service, "Website Development");
      assert.equal(rows[0].description, "");
      assert.equal(rows[0].source, "services");
    });

    it("reports every invalid field", async () => {
      const res = await submit(
        enquiry({ name: "  ", email: "nope", phone: "+91 ", organization: "", service: "Other" }),
      );
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.json().fields, {
        name: "required",
        email: "invalid",
        phone: "invalid",
        organization: "required",
        service: "invalid",
      });
      assert.equal((await pool.query("SELECT 1 FROM enquiries")).rowCount, 0);
    });

    it("saves the visitor's own text given for Other", async () => {
      const res = await submit(
        enquiry({ organizationType: "Cooperative society", service: "Data migration" }),
      );
      assert.equal(res.statusCode, 201);
      const { rows } = await pool.query("SELECT * FROM enquiries");
      assert.equal(rows[0].organization_type, "Cooperative society");
      assert.equal(rows[0].service, "Data migration");
    });

    it("refuses Other left unspecified", async () => {
      const res = await submit(enquiry({ organizationType: "  ", service: "other" }));
      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.json().fields, { organizationType: "invalid", service: "invalid" });
    });

    it("rejects unknown fields", async () => {
      assert.equal((await submit(enquiry({ isAdmin: true }))).statusCode, 400);
    });

    it("drops honeypot submissions without saving them", async () => {
      const res = await submit(enquiry({ website: "http://spam.example" }));
      assert.equal(res.statusCode, 201);
      assert.equal((await pool.query("SELECT 1 FROM enquiries")).rowCount, 0);
    });
  });

  describe("admin sign-in", () => {
    /** A token like the server's, with any claim, header or key replaced. */
    function craft({ claims = {}, header = { alg: "HS256" }, secret = JWT_SECRET } = {}) {
      const iat = Math.floor(START.getTime() / 1000);
      return new SignJWT({ pwv: admin.passwordVersion, ...claims })
        .setProtectedHeader(header)
        .setSubject(claims.sub ?? "admin")
        .setIssuer("silicon-mango-api")
        .setAudience("silicon-mango-admin")
        .setIssuedAt(iat)
        .setExpirationTime(iat + 3600)
        .sign(jwtKey(secret));
    }
    const meWith = (token) => as(`${COOKIE}=${token}`)("GET", "/api/v1/admin/me");

    it("refuses a wrong password or username", async () => {
      const wrongPassword = await login("admin", "wrong password");
      assert.equal(wrongPassword.res.statusCode, 401);
      assert.equal(wrongPassword.setCookie, undefined);
      assert.equal((await login("someone", PASSWORD)).res.statusCode, 401);
    });

    it("matches the username case-insensitively", async () => {
      const { res, token } = await login("  ADMIN ", PASSWORD);
      assert.equal(res.statusCode, 204);
      assert.equal(decodeJwt(token).sub, "admin");
    });

    it("signs in with an HS256 JWT in an HttpOnly, Strict, Secure cookie", async () => {
      const { res, setCookie, cookie, token } = await login();
      assert.equal(res.statusCode, 204);
      assert.match(setCookie, /HttpOnly/);
      assert.match(setCookie, /SameSite=Strict/);
      assert.match(setCookie, /Secure/);
      assert.match(setCookie, /Path=\/api\/v1\/admin/);
      assert.match(setCookie, /Max-Age=43200/);

      assert.deepEqual(decodeProtectedHeader(token), { alg: "HS256", typ: "JWT" });
      const claims = decodeJwt(token);
      assert.equal(claims.sub, "admin");
      assert.equal(claims.iss, "silicon-mango-api");
      assert.equal(claims.aud, "silicon-mango-admin");
      assert.equal(claims.exp - claims.iat, 12 * 60 * 60);
      assert.equal(claims.iat, Math.floor(START.getTime() / 1000));
      assert.ok(claims.jti);
      assert.equal(JSON.stringify(claims).includes(PASSWORD), false);

      const me = await as(cookie)("GET", "/api/v1/admin/me");
      assert.equal(me.statusCode, 200);
      assert.deepEqual(me.json(), {
        username: "admin",
        superAdmin: true,
        permissions: ["enquiries", "discovery_calls", "logo_strip"],
        mustChangePassword: false,
      });
      assert.equal(me.headers["cache-control"], "no-store");
    });

    it("needs a valid token for every admin route", async () => {
      const anon = as(null);
      for (const [method, url] of [
        ["GET", "/api/v1/admin/me"],
        ["GET", "/api/v1/admin/enquiries"],
        ["GET", "/api/v1/admin/enquiries/export.csv"],
        ["GET", "/api/v1/admin/discovery-calls"],
        ["DELETE", "/api/v1/admin/enquiries/00000000-0000-0000-0000-000000000000"],
      ]) {
        assert.equal((await anon(method, url)).statusCode, 401, `${method} ${url}`);
      }
      assert.equal((await meWith("not-a-jwt")).statusCode, 401);
    });

    it("rejects forged, tampered and unsigned tokens", async () => {
      // A correctly built token is accepted (proves the crafted ones below fail for one reason).
      assert.equal((await meWith(await craft())).statusCode, 200);
      assert.equal(
        (await meWith(await craft({ secret: "another-secret-also-32-characters!!" }))).statusCode,
        401,
      );
      assert.equal((await meWith(await craft({ claims: { sub: "root" } }))).statusCode, 401);
      assert.equal(
        (await meWith(await craft({ claims: { pwv: "old-password" } }))).statusCode,
        401,
      );
      assert.equal((await meWith(await craft({ header: { alg: "HS512" } }))).statusCode, 401);

      // Payload edited after signing
      const [h, p, sig] = (await login()).token.split(".");
      const edited = Buffer.from(
        JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url")), sub: "root" }),
      ).toString("base64url");
      assert.equal((await meWith(`${h}.${edited}.${sig}`)).statusCode, 401);

      // alg "none": no signature at all
      const none = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
      assert.equal((await meWith(`${none}.${p}.`)).statusCode, 401);
    });

    it("expires tokens after 12 hours", async () => {
      const { cookie } = await login();
      clock = new Date(START.getTime() + 12 * 60 * 60 * 1000 - 60 * 1000);
      assert.equal((await as(cookie)("GET", "/api/v1/admin/me")).statusCode, 200);
      clock = new Date(START.getTime() + 12 * 60 * 60 * 1000 + 60 * 1000);
      assert.equal((await as(cookie)("GET", "/api/v1/admin/me")).statusCode, 401);
    });

    it("clears the cookie on logout", async () => {
      const { cookie } = await login();
      const out = await as(cookie)("POST", "/api/v1/admin/logout");
      assert.equal(out.statusCode, 204);
      assert.match(out.headers["set-cookie"], new RegExp(`^${COOKIE}=;`));
      assert.match(out.headers["set-cookie"], /Max-Age=0/);
    });
  });

  describe("admin enquiries", () => {
    it("lists newest first with per-status counts, filters and searches", async () => {
      await submit(enquiry({ name: "First", organization: "Alpha Trust" }));
      await submit(enquiry({ name: "Second", organization: "Beta 100% Org" }));
      await submit(enquiry({ name: "Third", organization: "Gamma Foundation" }));
      const { cookie } = await login();
      const api = as(cookie);

      const first = (await api("GET", "/api/v1/admin/enquiries")).json();
      const thirdId = first.items[0].id;
      await api("PATCH", `/api/v1/admin/enquiries/${thirdId}`, { status: "contacted" });

      const all = (await api("GET", "/api/v1/admin/enquiries")).json();
      assert.deepEqual(
        all.items.map((e) => e.name),
        ["Third", "Second", "First"],
      );
      assert.equal(all.total, 3);
      assert.deepEqual(all.counts, { all: 3, new: 2, contacted: 1, closed: 0 });

      const contacted = (await api("GET", "/api/v1/admin/enquiries?status=contacted")).json();
      assert.deepEqual(
        contacted.items.map((e) => e.name),
        ["Third"],
      );

      // "%" is matched literally, not as a wildcard.
      const search = (await api("GET", "/api/v1/admin/enquiries?q=100%25")).json();
      assert.deepEqual(
        search.items.map((e) => e.name),
        ["Second"],
      );
      assert.deepEqual(search.counts, { all: 1, new: 1, contacted: 0, closed: 0 });

      const paged = (await api("GET", "/api/v1/admin/enquiries?pageSize=2&page=2")).json();
      assert.deepEqual(
        paged.items.map((e) => e.name),
        ["First"],
      );
      assert.equal(paged.total, 3);

      const pastEnd = (await api("GET", "/api/v1/admin/enquiries?pageSize=2&page=9")).json();
      assert.equal(pastEnd.items.length, 0);
      assert.equal(pastEnd.total, 3);
    });

    it("updates status and notes, and validates them", async () => {
      const { id } = (await submit(enquiry())).json();
      const api = as((await login()).cookie);

      const res = await api("PATCH", `/api/v1/admin/enquiries/${id}`, {
        status: "closed",
        notes: "Called on Monday",
      });
      assert.equal(res.statusCode, 200);
      assert.equal(res.json().status, "closed");
      assert.equal(res.json().notes, "Called on Monday");

      const notesOnly = await api("PATCH", `/api/v1/admin/enquiries/${id}`, { notes: "" });
      assert.equal(notesOnly.json().status, "closed");
      assert.equal(notesOnly.json().notes, "");

      assert.equal(
        (await api("PATCH", `/api/v1/admin/enquiries/${id}`, { status: "won" })).statusCode,
        400,
      );
      assert.equal((await api("PATCH", `/api/v1/admin/enquiries/${id}`, {})).statusCode, 400);
      assert.equal(
        (
          await api("PATCH", "/api/v1/admin/enquiries/00000000-0000-0000-0000-000000000000", {
            status: "new",
          })
        ).statusCode,
        404,
      );
    });

    it("deletes an enquiry", async () => {
      const { id } = (await submit(enquiry())).json();
      const api = as((await login()).cookie);
      assert.equal((await api("DELETE", `/api/v1/admin/enquiries/${id}`)).statusCode, 204);
      assert.equal((await api("DELETE", `/api/v1/admin/enquiries/${id}`)).statusCode, 404);
    });

    it("exports CSV", async () => {
      await submit(enquiry({ name: "=HYPERLINK(1)", description: 'Say "hi"' }));
      const api = as((await login()).cookie);
      const res = await api("GET", "/api/v1/admin/enquiries/export.csv?status=new");
      assert.equal(res.statusCode, 200);
      assert.match(res.headers["content-type"], /^text\/csv/);
      assert.match(res.headers["content-disposition"], /enquiries-2027-01-04\.csv/);
      const lines = res.body
        .replace(/^\uFEFF/, "")
        .trim()
        .split("\r\n");
      assert.equal(lines.length, 2);
      assert.match(lines[1], /"'=HYPERLINK\(1\)"/);
      assert.match(lines[1], /"Say ""hi"""/);
      assert.match(lines[1], /"\+91 98765 43210"/);
    });
  });

  describe("managing admins", () => {
    const OTHER_PASSWORD = "another long password";
    const superApi = async () => as((await login()).cookie);

    const OWN_PASSWORD = "priya chose this one";

    /** Signs in with the password the super admin gave, then sets their own (first sign-in). */
    async function firstSignIn(email = "priya@example.org") {
      const given = await login(email, OTHER_PASSWORD);
      const res = await as(given.cookie)("POST", "/api/v1/admin/me/password", {
        currentPassword: OTHER_PASSWORD,
        newPassword: OWN_PASSWORD,
      });
      assert.equal(res.statusCode, 204);
      const token = readCookie(res.headers["set-cookie"].split(";")[0], COOKIE);
      return as(`${COOKIE}=${token}`);
    }

    async function addAdmin(api, body = {}) {
      return api("POST", "/api/v1/admin/users", {
        email: "Priya@Example.org",
        password: OTHER_PASSWORD,
        permissions: ["enquiries"],
        ...body,
      });
    }

    it("adds an admin who sees only the menus given", async () => {
      const api = await superApi();
      const created = await addAdmin(api);
      assert.equal(created.statusCode, 201);
      const user = created.json();
      assert.equal(user.email, "priya@example.org");
      assert.deepEqual(user.permissions, ["enquiries"]);
      assert.equal(user.lastLoginAt, null);
      assert.equal("passwordHash" in user, false);

      const list = (await api("GET", "/api/v1/admin/users")).json();
      assert.deepEqual(list.superAdmin, { email: "admin" });
      assert.deepEqual(
        list.items.map((u) => u.email),
        ["priya@example.org"],
      );

      assert.equal((await login("PRIYA@example.org", OTHER_PASSWORD)).res.statusCode, 204);
      const p = await firstSignIn();
      assert.deepEqual((await p("GET", "/api/v1/admin/me")).json(), {
        username: "priya@example.org",
        superAdmin: false,
        permissions: ["enquiries"],
        mustChangePassword: false,
      });
      assert.equal((await p("GET", "/api/v1/admin/enquiries")).statusCode, 200);
      assert.equal((await p("GET", "/api/v1/admin/enquiries/export.csv")).statusCode, 200);
      assert.equal((await p("GET", "/api/v1/admin/discovery-calls")).statusCode, 403);
      assert.equal((await p("GET", "/api/v1/admin/users")).statusCode, 403);
      // Forbidden before the body is even validated.
      assert.equal((await p("POST", "/api/v1/admin/users", {})).statusCode, 403);
      assert.equal((await addAdmin(p, { email: "x@example.org" })).statusCode, 403);

      const after = (await api("GET", "/api/v1/admin/users")).json();
      assert.ok(after.items[0].lastLoginAt);
    });

    it("refuses a wrong password, bad input and duplicate emails", async () => {
      const api = await superApi();
      await addAdmin(api);
      assert.equal((await login("priya@example.org", "wrong password!!")).res.statusCode, 401);
      assert.equal((await login("nobody@example.org", OTHER_PASSWORD)).res.statusCode, 401);
      // The super admin's password doesn't open an unknown email either.
      assert.equal((await login("nobody@example.org", PASSWORD)).res.statusCode, 401);

      assert.equal((await addAdmin(api)).statusCode, 409);
      assert.equal((await addAdmin(api, { email: " ADMIN " })).statusCode, 409);
      assert.equal((await addAdmin(api, { email: "not-an-email" })).statusCode, 400);
      assert.equal(
        (await addAdmin(api, { email: "a@example.org", password: "short" })).statusCode,
        400,
      );
      assert.equal(
        (await addAdmin(api, { email: "a@example.org", permissions: ["admins"] })).statusCode,
        400,
      );
    });

    it("changes permissions at once, and signs out on a new password", async () => {
      const api = await superApi();
      const { id } = (await addAdmin(api)).json();
      const p = await firstSignIn();

      const patched = await api("PATCH", `/api/v1/admin/users/${id}`, {
        permissions: ["discovery_calls"],
      });
      assert.equal(patched.statusCode, 200);
      assert.deepEqual(patched.json().permissions, ["discovery_calls"]);
      // Same session, new permissions.
      assert.equal((await p("GET", "/api/v1/admin/enquiries")).statusCode, 403);
      assert.equal((await p("GET", "/api/v1/admin/discovery-calls")).statusCode, 200);

      // Saving the same email keeps the session.
      await api("PATCH", `/api/v1/admin/users/${id}`, { email: "priya@example.org" });
      assert.equal((await p("GET", "/api/v1/admin/me")).statusCode, 200);

      await api("PATCH", `/api/v1/admin/users/${id}`, { password: "a brand new password" });
      assert.equal((await p("GET", "/api/v1/admin/me")).statusCode, 401);
      assert.equal((await login("priya@example.org", OTHER_PASSWORD)).res.statusCode, 401);
      assert.equal((await login("priya@example.org", "a brand new password")).res.statusCode, 204);

      assert.equal((await api("PATCH", `/api/v1/admin/users/${id}`, {})).statusCode, 400);
      assert.equal(
        (
          await api("PATCH", "/api/v1/admin/users/00000000-0000-0000-0000-000000000000", {
            permissions: [],
          })
        ).statusCode,
        404,
      );
    });

    it("signs out on a new email and when deleted", async () => {
      const api = await superApi();
      const { id } = (await addAdmin(api)).json();
      let p = as((await login("priya@example.org", OTHER_PASSWORD)).cookie);
      await api("PATCH", `/api/v1/admin/users/${id}`, { email: "priya.k@example.org" });
      assert.equal((await p("GET", "/api/v1/admin/me")).statusCode, 401);

      p = as((await login("priya.k@example.org", OTHER_PASSWORD)).cookie);
      assert.equal((await api("DELETE", `/api/v1/admin/users/${id}`)).statusCode, 204);
      assert.equal((await p("GET", "/api/v1/admin/me")).statusCode, 401);
      assert.equal((await login("priya.k@example.org", OTHER_PASSWORD)).res.statusCode, 401);
      assert.equal((await api("DELETE", `/api/v1/admin/users/${id}`)).statusCode, 404);
    });

    it("lets an admin change their own password", async () => {
      const api = await superApi();
      await addAdmin(api);
      const here = await login("priya@example.org", OTHER_PASSWORD);
      const elsewhere = as((await login("priya@example.org", OTHER_PASSWORD)).cookie);
      const p = as(here.cookie);
      const change = (body) => p("POST", "/api/v1/admin/me/password", body);

      assert.equal(
        (
          await change({ currentPassword: "not it at all", newPassword: "my own new password" })
        ).json().error,
        "wrong_password",
      );
      assert.equal(
        (await change({ currentPassword: OTHER_PASSWORD, newPassword: OTHER_PASSWORD })).json()
          .error,
        "same_password",
      );
      assert.equal(
        (await change({ currentPassword: OTHER_PASSWORD, newPassword: "short" })).statusCode,
        400,
      );
      // Nothing changed yet: both sessions still work.
      assert.equal((await elsewhere("GET", "/api/v1/admin/me")).statusCode, 200);

      const ok = await change({
        currentPassword: OTHER_PASSWORD,
        newPassword: "my own new password",
      });
      assert.equal(ok.statusCode, 204);
      const fresh = readCookie(ok.headers["set-cookie"].split(";")[0], COOKIE);
      assert.ok(fresh);
      assert.match(ok.headers["set-cookie"], /HttpOnly/);

      // The other browser is signed out; this one carries on with the new cookie.
      assert.equal((await elsewhere("GET", "/api/v1/admin/me")).statusCode, 401);
      assert.equal((await p("GET", "/api/v1/admin/me")).statusCode, 401);
      assert.equal((await as(`${COOKIE}=${fresh}`)("GET", "/api/v1/admin/me")).statusCode, 200);

      assert.equal((await login("priya@example.org", OTHER_PASSWORD)).res.statusCode, 401);
      assert.equal((await login("priya@example.org", "my own new password")).res.statusCode, 204);
    });

    it("makes a new admin set their own password before anything else", async () => {
      const api = await superApi();
      const { id } = (
        await addAdmin(api, { permissions: ["enquiries", "discovery_calls"] })
      ).json();
      assert.equal(
        (await api("GET", "/api/v1/admin/users")).json().items[0].mustChangePassword,
        true,
      );

      const given = as((await login("priya@example.org", OTHER_PASSWORD)).cookie);
      const me = (await given("GET", "/api/v1/admin/me")).json();
      assert.equal(me.mustChangePassword, true);
      for (const [method, url] of [
        ["GET", "/api/v1/admin/enquiries"],
        ["GET", "/api/v1/admin/enquiries/export.csv"],
        ["GET", "/api/v1/admin/discovery-calls"],
        ["PATCH", "/api/v1/admin/enquiries/00000000-0000-0000-0000-000000000000"],
      ]) {
        const res = await given(method, url, method === "PATCH" ? { status: "new" } : undefined);
        assert.equal(res.statusCode, 403, `${method} ${url}`);
        assert.equal(res.json().error, "password_change_required");
      }

      const own = await firstSignIn();
      assert.equal((await own("GET", "/api/v1/admin/me")).json().mustChangePassword, false);
      assert.equal((await own("GET", "/api/v1/admin/enquiries")).statusCode, 200);
      assert.equal((await own("GET", "/api/v1/admin/discovery-calls")).statusCode, 200);
      assert.equal(
        (await api("GET", "/api/v1/admin/users")).json().items[0].mustChangePassword,
        false,
      );

      // The password they were given no longer works; their own does.
      assert.equal((await login("priya@example.org", OTHER_PASSWORD)).res.statusCode, 401);
      assert.equal((await login("priya@example.org", OWN_PASSWORD)).res.statusCode, 204);

      // Changing permissions or email doesn't ask again; a password reset by the super admin does.
      await api("PATCH", `/api/v1/admin/users/${id}`, { permissions: ["enquiries"] });
      const after = as((await login("priya@example.org", OWN_PASSWORD)).cookie);
      assert.equal((await after("GET", "/api/v1/admin/enquiries")).statusCode, 200);
      await api("PATCH", `/api/v1/admin/users/${id}`, { password: "reset by the super admin" });
      const reset = as((await login("priya@example.org", "reset by the super admin")).cookie);
      assert.equal((await reset("GET", "/api/v1/admin/me")).json().mustChangePassword, true);
      assert.equal((await reset("GET", "/api/v1/admin/enquiries")).statusCode, 403);
    });

    it("leaves the super admin's password to the server settings", async () => {
      const api = await superApi();
      const res = await api("POST", "/api/v1/admin/me/password", {
        currentPassword: PASSWORD,
        newPassword: "a different password",
      });
      assert.equal(res.statusCode, 409);
      assert.equal(res.json().error, "managed_by_server");
    });

    it("needs a session to change a password", async () => {
      const res = await as(null)("POST", "/api/v1/admin/me/password", {
        currentPassword: "x",
        newPassword: "a long enough password",
      });
      assert.equal(res.statusCode, 401);
    });

    it("an admin with no permissions can sign in but open nothing", async () => {
      const api = await superApi();
      await addAdmin(api, { permissions: [] });
      const p = await firstSignIn();
      assert.deepEqual((await p("GET", "/api/v1/admin/me")).json().permissions, []);
      assert.equal((await p("GET", "/api/v1/admin/enquiries")).statusCode, 403);
    });
  });

  it("lists discovery calls for the admin", async () => {
    await pool.query(
      `INSERT INTO discovery_calls (organisation, name, email, mobile, slot_id, slot_start, slot_end,
                                    status, meet_link)
       VALUES ('Sahyadri Trust', 'Rohan', 'r@example.org', '9876543210', 'slot-1',
               '2027-01-05T12:00:00+05:30', '2027-01-05T12:45:00+05:30', 'confirmed', 'https://m')`,
    );
    const api = as((await login()).cookie);
    const res = (await api("GET", "/api/v1/admin/discovery-calls?q=sahyadri")).json();
    assert.equal(res.total, 1);
    assert.equal(res.items[0].organisation, "Sahyadri Trust");
    assert.equal(res.items[0].meetLink, "https://m");
    assert.equal(res.items[0].start, "2027-01-05T06:30:00.000Z");
  });
});

describe(
  "admin panel without credentials",
  { skip: !DATABASE_URL && "TEST_DATABASE_URL not set" },
  () => {
    it("answers 503 admin_not_configured", async () => {
      const pool = new pg.Pool({ connectionString: DATABASE_URL });
      const app = await buildApp({ pool, calendar: {}, logger: false, rateLimit: false });
      try {
        const res = await app.inject({
          method: "POST",
          url: "/api/v1/admin/login",
          body: { username: "a", password: "b" },
        });
        assert.equal(res.statusCode, 503);
        assert.equal(res.json().error, "admin_not_configured");
        assert.equal(
          (await app.inject({ method: "GET", url: "/api/v1/admin/enquiries" })).statusCode,
          503,
        );
      } finally {
        await app.close();
        await pool.end();
      }
    });
  },
);

describe("admin helpers", () => {
  it("hashes and verifies passwords", async () => {
    const { verifyPassword } = await import("../src/services/adminAuth.js");
    const parsed = parsePasswordHash(
      await hashPassword("s3cret-password", { N: 1024, r: 8, p: 1 }),
    );
    assert.ok(parsed);
    assert.equal(await verifyPassword("s3cret-password", parsed), true);
    assert.equal(await verifyPassword("s3cret-passworD", parsed), false);
    assert.equal(parsePasswordHash("plain-text-password"), null);
    assert.equal(parsePasswordHash("scrypt:1000:8:1:abc:def"), null);
  });

  it("reads one cookie from a header", () => {
    assert.equal(readCookie(`a=1; ${COOKIE}=tok; b=2`, COOKIE), "tok");
    assert.equal(readCookie("a=1", COOKIE), null);
    assert.equal(readCookie(undefined, COOKIE), null);
  });

  it("writes a header row even with no enquiries", () => {
    const csv = enquiriesCsv([]);
    assert.ok(csv.startsWith('\uFEFF"Received (IST)","Name"'));
  });
});

describe(
  "discovery call booking switched off",
  { skip: !DATABASE_URL && "TEST_DATABASE_URL not set" },
  () => {
    it("answers 503 for booking while enquiries and the admin panel keep working", async () => {
      const pool = new pg.Pool({ connectionString: DATABASE_URL });
      const stored = await hashPassword(PASSWORD, { N: 1024, r: 8, p: 1 });
      const app = await buildApp({
        pool,
        calendar: null,
        admin: {
          username: "admin",
          passwordHash: parsePasswordHash(stored),
          passwordVersion: passwordVersion(stored),
          jwtKey: jwtKey(JWT_SECRET),
          cookieSecure: true,
        },
        logger: false,
        rateLimit: false,
      });
      try {
        const availability = await app.inject({
          method: "GET",
          url: "/api/v1/discovery-calls/availability",
        });
        assert.equal(availability.statusCode, 503);
        assert.equal(availability.json().error, "discovery_calls_unavailable");
        const book = await app.inject({ method: "POST", url: "/api/v1/discovery-calls", body: {} });
        assert.equal(book.statusCode, 503);

        assert.equal(
          (await app.inject({ method: "POST", url: "/api/v1/enquiries", body: enquiry() }))
            .statusCode,
          201,
        );
        const login = await app.inject({
          method: "POST",
          url: "/api/v1/admin/login",
          body: { username: "admin", password: PASSWORD },
        });
        assert.equal(login.statusCode, 204);
        assert.equal((await app.inject({ method: "GET", url: "/api/v1/health" })).statusCode, 200);
      } finally {
        await app.close();
        await pool.end();
      }
    });
  },
);
