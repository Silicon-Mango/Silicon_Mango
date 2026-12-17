/* Logo strip tests (public list + admin editing), against TEST_DATABASE_URL (wiped by these tests). */
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, before, describe, it } from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.js";
import { decodeImage } from "../src/schemas/orgLogos.js";
import {
  hashPassword,
  jwtKey,
  parsePasswordHash,
  passwordVersion,
} from "../src/services/adminAuth.js";

const DATABASE_URL = process.env.TEST_DATABASE_URL;
const PASSWORD = "correct horse battery staple";
const COST = { N: 1024, r: 8, p: 1 };

// 1x1 PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const png = `data:image/png;base64,${PNG.toString("base64")}`;

describe("decodeImage", () => {
  it("takes the type from the bytes and refuses anything else", () => {
    assert.equal(decodeImage(png).type, "image/png");
    // Claimed as JPEG, really a PNG
    assert.equal(decodeImage(`data:image/jpeg;base64,${PNG.toString("base64")}`).type, "image/png");
    const svg = Buffer.from("<svg onload=alert(1)></svg>").toString("base64");
    assert.equal(decodeImage(`data:image/svg+xml;base64,${svg}`), null);
    assert.equal(decodeImage("data:image/png;base64,!!!"), null);
    assert.equal(decodeImage("data:image/png;base64,"), null);
  });
});

describe("logo strip API", { skip: !DATABASE_URL && "TEST_DATABASE_URL not set" }, () => {
  let pool;
  let app;
  let api;
  let anon;

  before(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL });
    await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    const dir = new URL("../migrations/", import.meta.url);
    for (const file of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
      await pool.query((await readFile(new URL(file, dir), "utf8")).split("-- Down Migration")[0]);
    }
    const stored = await hashPassword(PASSWORD, COST);
    app = await buildApp({
      pool,
      calendar: null,
      admin: {
        username: "admin",
        passwordHash: parsePasswordHash(stored),
        passwordVersion: passwordVersion(stored),
        jwtKey: jwtKey("test-secret-that-is-long-enough-for-hs256-signing"),
        cookieSecure: true,
        passwordCost: COST,
      },
      logger: false,
      rateLimit: false,
    });
    const login = await app.inject({
      method: "POST",
      url: "/api/v1/admin/login",
      body: { username: "admin", password: PASSWORD },
    });
    const cookie = login.headers["set-cookie"].split(";")[0];
    const call = (headers) => (method, url, body) => app.inject({ method, url, body, headers });
    api = call({ cookie });
    anon = call({});
  });

  after(async () => {
    await app?.close();
    await pool?.end();
  });

  it("serves the seeded strip publicly, in order", async () => {
    const res = await anon("GET", "/api/v1/org-logos");
    assert.equal(res.statusCode, 200);
    const { items } = res.json();
    assert.equal(items.length, 11);
    assert.equal(items[0].name, "SOIL Foundation, Sirsi");
    assert.equal(items[3].url, "https://ecobasketconsultancy.org/");
    assert.deepEqual(Object.keys(items[0]).sort(), ["id", "image", "name", "url"]);
  });

  it("keeps the editing routes behind sign-in", async () => {
    for (const [method, url] of [
      ["GET", "/api/v1/admin/logos"],
      ["POST", "/api/v1/admin/logos"],
      ["PUT", "/api/v1/admin/logos/order"],
    ]) {
      assert.equal((await anon(method, url, {})).statusCode, 401, `${method} ${url}`);
    }
  });

  it("adds, edits, hides, reorders and deletes a logo", async () => {
    const created = await api("POST", "/api/v1/admin/logos", {
      name: "  Acme Trust ",
      url: "https://acme.example/",
      image: png,
    });
    assert.equal(created.statusCode, 201);
    const logo = created.json();
    assert.equal(logo.name, "Acme Trust");
    assert.equal(logo.position, 12);
    assert.match(logo.image, /^\/api\/v1\/org-logos\/.+\/image\?v=\d+$/);

    const img = await anon("GET", logo.image.split("?")[0]);
    assert.equal(img.statusCode, 200);
    assert.equal(img.headers["content-type"], "image/png");
    assert.deepEqual(img.rawPayload, PNG);

    const hidden = await api("PATCH", `/api/v1/admin/logos/${logo.id}`, { visible: false });
    assert.equal(hidden.json().visible, false);
    assert.equal((await anon("GET", "/api/v1/org-logos")).json().items.length, 11);
    assert.equal((await api("GET", "/api/v1/admin/logos")).json().items.length, 12);

    const renamed = await api("PATCH", `/api/v1/admin/logos/${logo.id}`, {
      name: "Acme",
      url: "https://acme.example/about",
      visible: true,
    });
    assert.equal(renamed.json().name, "Acme");

    const ids = (await api("GET", "/api/v1/admin/logos")).json().items.map((l) => l.id);
    const reversed = [...ids].reverse();
    const ordered = await api("PUT", "/api/v1/admin/logos/order", { ids: reversed });
    assert.deepEqual(
      ordered.json().items.map((l) => l.id),
      reversed,
    );
    assert.equal(
      (await api("PUT", "/api/v1/admin/logos/order", { ids: ids.slice(1) })).statusCode,
      409,
    );

    assert.equal((await api("DELETE", `/api/v1/admin/logos/${logo.id}`)).statusCode, 204);
    assert.equal((await api("DELETE", `/api/v1/admin/logos/${logo.id}`)).statusCode, 404);
    assert.equal((await anon("GET", logo.image.split("?")[0])).statusCode, 404);
  });

  it("rejects bad input", async () => {
    const post = (body) => api("POST", "/api/v1/admin/logos", body);
    const good = { name: "X", url: "https://x.example/", image: png };
    assert.equal((await post({ ...good, url: "javascript:alert(1)" })).statusCode, 400);
    assert.equal((await post({ ...good, name: "" })).statusCode, 400);
    assert.equal((await post({ ...good, extra: 1 })).statusCode, 400);
    const notImage = Buffer.from("hello world").toString("base64");
    const res = await post({ ...good, image: `data:image/png;base64,${notImage}` });
    assert.equal(res.statusCode, 400);
    assert.equal(res.json().error, "invalid_image");
    const big = Buffer.concat([PNG, Buffer.alloc(1024 * 1024)]).toString("base64");
    assert.equal((await post({ ...good, image: `data:image/png;base64,${big}` })).statusCode, 400);
  });

  it("gives the menu only to admins who were granted it", async () => {
    await pool.query(
      "INSERT INTO admin_users (email, password_hash, permissions, must_change_password) VALUES ($1, $2, $3, false)",
      ["limited@example.org", await hashPassword(PASSWORD, COST), ["enquiries"]],
    );
    const login = await app.inject({
      method: "POST",
      url: "/api/v1/admin/login",
      body: { username: "limited@example.org", password: PASSWORD },
    });
    const limited = (method, url) =>
      app.inject({ method, url, headers: { cookie: login.headers["set-cookie"].split(";")[0] } });
    assert.equal((await limited("GET", "/api/v1/admin/logos")).statusCode, 403);
    await pool.query("UPDATE admin_users SET permissions = '{logo_strip}'");
    assert.equal((await limited("GET", "/api/v1/admin/logos")).statusCode, 200);
  });
});
