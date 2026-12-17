# Silicon Mango — Website

Marketing website for **Silicon Mango** (purpose-built technology for NGOs, non-profits and CSR teams),
built as a **React** single-page app. Form submissions and discovery-call booking will be handled by a
**Node.js (Fastify)** backend with **PostgreSQL** (phase 2).

| | |
|---|---|
| Frontend | React 19 · Vite 8 · React Router 7 · JavaScript (JSX) |
| Motion | `motion` · `lenis` (smooth scrolling) |
| Quality | ESLint 9 (flat config) · Prettier |
| Deployment | Docker (multi-stage: Node build → Nginx) · Docker Compose |
| Backend (phase 2) | Node.js 22 · Fastify · PostgreSQL (`pg`, `node-pg-migrate`) · Google Calendar API |

---

## Contents

- [Pages](#pages)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Conventions](#conventions)
- [Environment variables](#environment-variables)
- [Deployment (Docker)](#deployment-docker)
- [Backend (phase 2)](#backend-phase-2)
- [Roadmap](#roadmap)

---

## Pages

| URL | Page | Notes |
|---|---|---|
| `/` | Home | Includes the NGO ecosystem puzzle intro (`/#puzzle` reopens it) |
| `/services` | Services | Hero carousel, enquiry form, discovery-call dialog |
| `/about` | About Us | |
| `/blog` | Blog | Minimal layout with the shared header and footer |
| `/contact` | Contact Us | Minimal layout with the shared header and footer; the same enquiry form as the services page |
| `/admin` | Admin panel | Sign-in, then enquiries, discovery-call bookings and (super admin) admins with per-menu access. Not linked, never indexed (see [Admin panel](#admin-panel)) |

The old `.html` addresses redirect permanently (301) to the clean ones, keeping any `#section`:
`/services.html` → `/services`, and so on, and `/index.html` → `/`. `/intro.html` redirects to
`/#puzzle`. Any other URL shows the 404 page.

The six service detail links in the header and footer (`/services/ai-solutions.html`, …) point to
pages that are not built yet. They are planned.

## Getting started

Prerequisites: **Node.js 22 LTS** (the frontend alone needs 20.19+) and npm. The backend also needs
**PostgreSQL** 16 or newer.

### Frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

The pages work on their own. The enquiry form and the admin panel (`/admin`) need the backend;
without it, the form offers its pre-filled Email / WhatsApp links instead.

### Backend (API)

Steps for macOS with Homebrew; on other systems install and start PostgreSQL your usual way and
continue from step 3.

1. **Install and start PostgreSQL** (once):

   ```bash
   brew install postgresql@16
   brew services start postgresql@16      # starts now and at every login
   ```

2. **Create the database** (once):

   ```bash
   createdb silicon_mango
   ```

3. **Install dependencies and create your settings file** (once):

   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```

   The default `DATABASE_URL` in `.env` (`postgresql://localhost:5432/silicon_mango`) fits Homebrew,
   which logs you in as your macOS user without a password. Elsewhere use
   `postgresql://USER:PASSWORD@HOST:5432/silicon_mango`.

4. **Create the tables** (once, and again after pulling new migrations):

   ```bash
   npm run migrate -- up
   ```

5. **Start the API**:

   ```bash
   npm run dev          # http://localhost:8000, restarts when you change a file
   ```

   It logs a warning that Google Calendar is not configured. That is expected: bookings are saved,
   but no calendar event, Meet link or invite is created until you connect Google (see
   [Backend](#backend)).

6. **Check it** (in a second terminal):

   ```bash
   curl http://localhost:8000/api/v1/health
   # {"status":"ok"}

   curl "http://localhost:8000/api/v1/discovery-calls/availability"
   # open slots for the next 30 days

   curl -X POST http://localhost:8000/api/v1/discovery-calls \
     -H "Content-Type: application/json" \
     -d '{"date":"YYYY-MM-DD","slotId":"slot-1","organisation":"Test Org","name":"Test Person","email":"test@example.org","mobile":"9876543210"}'
   # use a weekday from the availability list; answers 201 with the booking
   ```

7. **Use it from the website**: run the frontend (`npm run dev` in `frontend/`) at the same time. Its
   dev server forwards every `/api` request to `localhost:8000`, so the site calls
   `/api/v1/...` with no extra setup.

8. **Admin panel** (optional locally): set `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` and
   `ADMIN_JWT_SECRET` in `backend/.env` (see [Admin panel](#admin-panel)), restart the API and open
   http://localhost:5173/admin.

Troubleshooting:

| Message | Fix |
|---|---|
| `Configuration error: DATABASE_URL is required` | Run from `backend/` and check that `.env` exists (step 3) |
| `ECONNREFUSED ... 5432` | PostgreSQL is not running: `brew services start postgresql@16` |
| `database "silicon_mango" does not exist` | Step 2 |
| `relation "discovery_calls" does not exist` (or `enquiries`) | Step 4 |
| `EADDRINUSE ... 8000` | Something else uses port 8000: set `PORT=8001` in `.env` and `VITE_API_PROXY_TARGET=http://localhost:8001` in `frontend/.env.local` |
| `429 Too Many Requests` | Rate limit (see [Backend](#backend)): wait, or restart the API |
| Admin page says the panel isn't set up | Step 8 |

To run the backend tests, create a separate database they are allowed to wipe:

```bash
createdb silicon_mango_test
TEST_DATABASE_URL=postgresql://localhost:5432/silicon_mango_test npm test
```

## Scripts

Run from `frontend/`:

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `frontend/dist/` (one HTML file per page) |
| `npm run preview` | Serve the production build locally (http://localhost:4173) |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |

## Project structure

```
Silicon_Mango/
├── docker-compose.yml          Production stack: frontend (Nginx), backend (API), db (PostgreSQL)
├── .env.example                Template for the root .env that Docker Compose reads
├── scripts/backup-db.sh        Daily database dump (see "Backups")
├── README.md
├── silicon_mango_book_a_discovery_call.html   Functional reference for discovery call booking
├── backend/                    Node.js API (see "Backend (phase 2)")
└── frontend/                   React app (below)
```

```
frontend/
├── Dockerfile                  Multi-stage image: Node build → Nginx (non-root, port 8080)
├── nginx.conf                  Nginx config used inside the image
├── .dockerignore
├── index.html                  App shell (fonts, Google tag, <!--page-meta--> marker)
├── vite.config.js              Vite + React, "@" alias to src/, /api dev proxy
├── plugins/pageMetaPlugin.js   Writes each page's <head> into its own HTML file at build time
├── public/images/              Static images, referenced as /images/...
└── src/
    ├── main.jsx                Entry point
    ├── app/                    Router and root layout
    ├── components/
    │   ├── layout/             SiteHeader, SiteFooter, IconSprite (shared by every page)
    │   ├── sections/           Sections shared by several pages (OrgLogos)
    │   ├── forms/              EnquiryForm + useEnquirySubmit (services and contact pages)
    │   └── common/             PageStyles, SimplePage (blog/contact/404 layout)
    ├── hooks/                  Shared hooks (header scroll, document classes, page meta)
    ├── lib/                    Small helpers (api, formValidation, analytics, cssText, mutedAutoplay)
    ├── seo/pageMeta.js         Title, meta tags, canonical and JSON-LD for every page
    ├── pages/
    │   ├── home/               HomePage, sections/, hooks/, puzzle/
    │   ├── services/           ServicesPage, sections/, hooks/
    │   ├── about/              AboutPage, sections/, hooks/
    │   ├── admin/              AdminPage (sign-in), dashboard, enquiries, discovery calls
    │   ├── blog/  contact/  not-found/
    └── styles/
        ├── legacy/             Page stylesheets
        ├── pages/              Stylesheets for blog/contact/404 and the admin panel
        └── bundles/            Which stylesheets each page loads, and in what order
```

## Architecture

**Routing.** React Router 7 with a data router and lazy-loaded pages. Pages live at clean URLs
(`/services`, `/about`, …). The legacy `.html` URLs redirect to them: nginx answers with a 301 in
production, and `LegacyRedirect` routes in `src/app/router.jsx` do the same in dev, so old links and
bookmarks keep working and search engines move to the new URLs.

**Per-page styles.** Pages use different stylesheets (Home uses Bootstrap 4 and `style.css`; Services
uses `site.css`; About has its own resets). To stop one page's CSS leaking into the next, each page
renders `<PageStyles css={bundle} />` with its stylesheets in a fixed order (`src/styles/bundles/*.js`),
and the bundle is removed when you navigate away. The CSS ships inside the page's lazy-loaded chunk,
so there's no flash of unstyled content.

**SEO and `<head>`.** `plugins/pageMetaPlugin.js` writes `index.html`, `services.html`, `about.html`,
`blog.html`, `contact.html` and `404.html` into `dist/`. Each is the same app shell with that page's
title, description, Open Graph and Twitter tags, canonical link and JSON-LD from `src/seo/pageMeta.js`,
so crawlers and link previews get the right tags without running JavaScript. During client-side
navigation `usePageMeta()` updates the head.

**Behaviour.** Interactive behaviour lives in hooks next to the component that uses it (for example
`pages/home/hooks/useHardwareShowcase.js`). UI state the user drives (menus, dialogs, carousel) is
React state. Scroll- and animation-driven code runs inside `useEffect` with full cleanup (listeners,
observers, animation frames, Lenis instances), so it survives navigation and React StrictMode.

**Analytics.** The Google tag is loaded in `index.html`; `src/lib/analytics.js` sends a `page_view`
on each client-side route change.

## Conventions

- **Components**: one PascalCase file per component. Page-only components live under that page's
  folder; anything used by two or more pages goes in `src/components/`.
- **Hooks**: `useSomething.js`, next to the code that uses them (`src/hooks/` only when shared).
- **Imports**: use the `@/` alias for anything outside the current page folder.
- **Styles**: don't add global CSS. Add a stylesheet to the page's bundle in `src/styles/bundles/`
  and reuse the existing tokens (`--ink`, `--forest-*`, `--amber`, …).
- **Assets**: put images in `public/images/` and reference them as `/images/...`.
- **Adding a page**: create `src/pages/<name>/<Name>Page.jsx`, add a lazy route in
  `src/app/router.jsx`, and add its metadata (with a `file` name) to `src/seo/pageMeta.js`.
- Run `npm run lint` and `npm run format:check` before pushing.

## Environment variables

`frontend/.env` holds public defaults and is committed. Put local overrides and anything secret in
`.env.local`, which git ignores. Only `VITE_*` variables reach the browser.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_GTAG_ID` | `AW-16647687242` | Google tag ID |
| `VITE_API_BASE_URL` | `/api` | Base URL for backend calls (phase 2) |
| `VITE_API_PROXY_TARGET` | `http://localhost:8000` | Where `npm run dev` proxies `/api` (backend dev server) |

## Deployment (Docker)

Production runs the site in Docker. The image is built in two stages:

1. **Build** (`node:22-alpine`): `npm ci` and `npm run build`.
2. **Runtime** (`nginxinc/nginx-unprivileged:stable-alpine`): Nginx serves `dist/` as a non-root
   user on port **8080**. The final image has no Node, source code or `node_modules`.

Nginx (`frontend/nginx.conf`) serves each page from its own `.html` file at its clean URL (`/services`
from `services.html`), so no SPA rewrite rules are needed. The old `.html` URLs, and a page URL with a
trailing slash, get a 301 to the clean URL. It also serves the admin panel at `/admin` (`admin.html`, never cached or indexed) and
forwards `/api/` to the backend container, so the site, the admin panel and the API all share one
port and one domain. Unknown URLs get `404.html` with a 404 status. Hashed files in `/assets/` are cached for a
year, images for a week, and HTML is always revalidated so a new deploy shows up immediately.
`/healthz` answers `ok` and is used by the image's `HEALTHCHECK`.

### With Docker Compose (recommended)

From the repo root, create the settings file once (see [Configuration](#configuration)):

```bash
cp .env.example .env                # then fill in the database and admin values
```

```bash
docker compose up -d --build        # build and start; site on http://localhost:8080, admin on /admin
docker compose logs -f frontend     # follow logs (or: backend, db)
docker compose down                 # stop
```

### With plain Docker

```bash
docker build -t silicon-mango-frontend ./frontend
docker run -d --name silicon-mango-frontend -p 8080:8080 --restart unless-stopped silicon-mango-frontend
```

### Configuration

Vite bakes `VITE_*` values into the build, so they are **build-time** settings: change them and
rebuild the image. Without overrides, the defaults in `frontend/.env` are used.

Docker Compose reads settings from a `.env` file in the repo root (git-ignored; start from
`.env.example`). Compose stops with "set ... in .env" if a required one is missing.

| Variable | Default | Purpose |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | — (required) | Database account and name. The backend gets the user and password as `PGUSER` / `PGPASSWORD`, so any characters work in the password |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REFRESH_TOKEN` | — (optional) | Calendar access for discovery calls ([Connecting the calendar](#connecting-the-calendar-mayursiliconmangocom)). Empty: booking is switched off |
| `BOOKING_MIN_NOTICE_HOURS` | `24` | Discovery calls can't be booked closer than this to their start (hours, 0 to 168) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `MAIL_FROM` / `MAIL_FROM_NAME` | — / `587` / — / — / — / `Silicon Mango` | SMTP server for the discovery call verification code ([Sending email](#sending-email-smtp)). Empty `SMTP_HOST`: no email, no code |
| `BOOKING_EMAIL_VERIFICATION` | `true` | `false` books without the emailed code even when SMTP is set up |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD_HASH` / `ADMIN_JWT_SECRET` | — (required) | The admin panel account and token signing secret ([Admin panel](#admin-panel)) |
| `ADMIN_COOKIE_SECURE` | `true` | Admin cookie over HTTPS only; see [Admin panel](#admin-panel) |
| `FRONTEND_PORT` | `8080` | Host port the site is published on |
| `FRONTEND_BIND` | `0.0.0.0` | Host address the port is published on. Set `127.0.0.1` when the TLS reverse proxy runs on the same host, so plain HTTP can't be reached around it |
| `TRUST_PROXY` | `true` | Proxies trusted to report the visitor's IP (see [Backend](#backend)). Behind Cloudflare, list its ranges or every visitor shares one rate limit |
| `VITE_GTAG_ID` | value in `frontend/.env` | Override the Google tag ID at build time |
| `VITE_API_BASE_URL` | value in `frontend/.env` | Override the API base URL at build time |

With plain Docker, pass the same overrides as build args:
`docker build --build-arg VITE_GTAG_ID=... -t silicon-mango-frontend ./frontend`.

### HTTPS

The container serves plain HTTP. In production, put it behind the server's reverse proxy or load
balancer (Nginx, Traefik, Caddy, a cloud load balancer), which handles TLS and the domain, and
forwards traffic to the container's port. **This is required, not optional**: the admin sign-in
cookie is HTTPS-only, so over plain `http://` signing in appears to succeed and then every admin
page answers "session has ended".

- With the proxy on the same host, set `FRONTEND_BIND=127.0.0.1` so the site can't be reached on
  port 8080 around it.
- The proxy should pass the visitor's address on (`X-Forwarded-For`), as Nginx, Caddy and Traefik do
  by default.
- With Cloudflare in front, set `TRUST_PROXY` to include Cloudflare's IP ranges (see
  [Backend](#backend)), or every visitor shares one rate limit.

### Backups

Enquiries and bookings live only in the `pgdata` Docker volume (`docker compose down -v` deletes
it). `scripts/backup-db.sh` writes a gzipped `pg_dump` to `backups/` (git-ignored) and deletes dumps
older than 14 days (`KEEP_DAYS`). Run it daily from cron on the server, and copy `backups/` off the
server as well:

```bash
30 2 * * * /path/to/Silicon_Mango/scripts/backup-db.sh >> /path/to/Silicon_Mango/backups/backup.log 2>&1
```

Restore (replaces the tables in the dump):

```bash
gunzip -c backups/silicon_mango-YYYYMMDD-HHMMSS.sql.gz \
  | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

### Logs and source maps

Container logs rotate at 10 MB, keeping 3 files per service (`logging` in `docker-compose.yml`).
Source maps are built (`build.sourcemap: "hidden"`) but deleted in the Docker build, so the site's
readable source isn't published.

## Backend (phase 2)

| Form | Where | Today | Fields (`name` attributes / ids) |
|---|---|---|---|
| Project enquiry | Services and Contact pages, `#svcEnquiryForm` (`components/forms/EnquiryForm.jsx`) | Saved through `POST /api/v1/enquiries`, managed in the admin panel. If the API can't be reached, the visitor gets the pre-filled Email / WhatsApp links instead | `name`, `email`, `phone`, `organization`, `organizationType`, `service`, `description` |
| Discovery call slot | Services dialog, `#discoverySlotForm` | Books a slot through the API (invite + Meet link); falls back to a pre-filled email / WhatsApp when booking is unavailable | `#slotName`, `#slotOrg`, `#slotEmail`, `#slotMobile`, `#slotDay`, `#slotTime` |

The contact page's old four-field form (name, email, subject, message) never sent anything. It was
replaced by the enquiry form, so every lead lands in one place.

API (Fastify, versioned, JSON; every request body is checked by a JSON Schema that mirrors
the fields above):

| Method & path | Purpose | Table |
|---|---|---|
| `POST /api/v1/enquiries` | Enquiry form (services and contact pages) | `enquiries` |
| `GET /api/v1/discovery-calls/availability` | Open discovery-call slots for a date range | `discovery_calls` |
| `POST /api/v1/discovery-calls` | Book a discovery call (creates the Google Meet invite) | `discovery_calls` |
| `GET /api/v1/health` | Liveness check | — |
| `/api/v1/admin/*` | Admin panel (sign-in required), see [Admin panel](#admin-panel) | `enquiries`, `discovery_calls` |

**`POST /api/v1/enquiries`** with `{ name, email, phone, organization, organizationType?, service?,
description?, source? }`: `name` and `organization` required, `email` a valid address, `phone` 8–15
digits, `organizationType` and `service` one of the form's options (defaults: the first), `source`
`services` or `contact`. Answers **201** `{ id }`, or **400** `invalid_request` with
`fields: { <field>: "required" | "invalid" }`. The form has a hidden honeypot field (`website`):
when a bot fills it in, the API answers 201 and stores nothing.

### Admin panel

`/admin` on the same domain and port as the site. Nobody can register: the **super admin** account
is set on the server, and the super admin adds the other admins from the panel.

- **Enquiries**: newest first, a left amber bar on new ones. Filter by status (New / Contacted /
  Closed, with counts), search name, email, phone, organization and description, and export the
  current filter as CSV (opens in Excel; times in IST). Click a row for the full enquiry, quick
  Email / Call / WhatsApp buttons, the status and internal notes, and delete (for spam).
- **Discovery calls**: bookings with slot (IST), contact, status and the Meet link (read-only).
- **Logo strip**: the "Organizations That Trust Us" logos on the home, services and about pages.
  Add a logo (name, website, picture: PNG, JPEG, WebP or GIF up to 1 MB, stored in the database),
  edit or replace it, hide or show it, move it earlier or later, or remove it. Changes are live on
  the next page load; with no visible logos the strip is hidden. Run `npm run migrate` in backend/
  to create the table (it starts with the current logos).
- **Admins** (super admin only): add an admin with an email and password, tick the menus they may
  open (Enquiries, Discovery calls, Logo strip), change their email, password or menus later, or remove them.
  An admin sees only their menus, and the API refuses the rest (403). Menu changes apply on the
  admin's next request; a new email or password, or removal, signs them out at once. Passwords are
  stored as scrypt hashes in the `admin_users` table (at least 12 characters; the panel can
  generate one).
- **First sign-in**: a password the super admin sets (new admin, or a reset) is temporary. Signing
  in with it shows only "Set your password" (the given password, then their own, twice); the API
  answers 403 `password_change_required` to everything else until then. Admins lists who hasn't
  done it yet. Changing an admin's email or menus doesn't ask again.
- **Change password** (added admins, in the sidebar): needs the current password; signs that admin
  out on every other device and keeps this one signed in. Limited to 10 tries per 15 minutes per
  IP. The super admin's password is changed in the server settings instead. The super admin's own email can't be reused, and that account can't be edited or
  removed from the panel.
- Works on phones: the tables turn into cards.

**Setting the super admin account** (in `backend/`):

```bash
npm run admin:hash-password     # asks for the password twice; at least 12 characters
npm run admin:jwt-secret        # prints a random signing secret
```

Put `ADMIN_USERNAME=<email>` (matched case-insensitively; the sign-in form asks for an email) and the
two printed lines in `backend/.env` (development) or the root
`.env` (Docker), then restart the API. The password itself is stored nowhere. Production and local
development share the login but each has its **own** `ADMIN_JWT_SECRET`: anyone holding the secret
can create valid tokens, so the production one stays on the server only.

**How sign-in works**: the password is checked against the scrypt hash in constant time, at most 10
attempts per 15 minutes per IP. A successful sign-in returns a **JWT** (HS256, signed with
`ADMIN_JWT_SECRET`, valid 12 hours; claims `sub`, `iss`, `aud`, `iat`, `exp`, `jti`, plus `pwv`, a
fingerprint of the password hash, for the super admin, or `uid` and `sv`, the account id and its
session version, for an added admin). The token travels in a cookie (`sm_admin_token`: HttpOnly,
SameSite=Strict, Secure in production, sent only to `/api/v1/admin`), not in `localStorage`, so page
scripts can never read it. Every `/api/v1/admin` route verifies the token itself (only HS256 is
accepted; signature, issuer, audience and expiry, then the account: the super admin's username and
password fingerprint, or an added admin's row, which must still exist with the same email and
session version, and whose menus are read fresh on every request);
the page is only a view. SameSite=Strict means the browser never sends the cookie on a request
another site starts, which is the CSRF protection.

If sign-in succeeds but the browser drops the `Secure` cookie (plain `http://` on a host other than
`localhost`), the sign-in form says so instead of failing silently.

Tokens are stateless, so signing out removes the cookie from that browser only. To end every
session at once: change the password (new hash) or set a new `ADMIN_JWT_SECRET`, then restart. To
end one added admin's sessions, give them a new password in Admins (or remove them).
`/admin` and the API answer with `noindex` and the page is not tracked by Google Analytics.

`ADMIN_COOKIE_SECURE` (default `true` in production): the browser then sends the cookie over HTTPS
only, which is what the live site needs. Testing the Docker stack on `http://localhost:8080` works
in Chrome and Firefox anyway; on plain `http://` with any other host name, set it to `false` for that
test.

| Method & path | What it does |
|---|---|
| `POST /api/v1/admin/login` | `{ username, password }` → 204 and the JWT cookie; 401 `invalid_credentials` |
| `POST /api/v1/admin/logout` | Clears the cookie |
| `GET /api/v1/admin/me` | `{ username, superAdmin, permissions, mustChangePassword }`, or 401 |
| `POST /api/v1/admin/me/password` | Added admins: `{ currentPassword, newPassword }` → 204 and a fresh cookie; 400 `wrong_password` / `same_password`; 409 `managed_by_server` for the super admin |
| `GET /api/v1/admin/enquiries?status=&q=&page=&pageSize=` | One page (newest first) with `total` and per-status `counts` |
| `GET /api/v1/admin/enquiries/export.csv?status=&q=` | CSV download (cells that a spreadsheet would run as formulas are escaped) |
| `PATCH /api/v1/admin/enquiries/:id` | `{ status?, notes? }`; status is `new`, `contacted` or `closed` |
| `DELETE /api/v1/admin/enquiries/:id` | Deletes one enquiry |
| `GET /api/v1/admin/discovery-calls?status=&q=&page=&pageSize=` | Bookings, latest slot first |
| `GET /api/v1/org-logos` | Public: `{ items: [{ id, name, url, image }] }`, the visible logos in order (`/org-logos/:id/image` serves an uploaded picture) |
| `GET /api/v1/admin/logos` | Logo strip menu: every logo, shown or hidden |
| `POST /api/v1/admin/logos` | `{ name, url, image (data URL), visible? }` → 201; 400 `invalid_image` |
| `PATCH /api/v1/admin/logos/:id` | `{ name?, url?, image?, visible? }` |
| `PUT /api/v1/admin/logos/order` | `{ ids }` (every logo, in the new order); 409 `list_changed` |
| `DELETE /api/v1/admin/logos/:id` | Removes a logo |
| `GET /api/v1/admin/users` | Super admin: `{ superAdmin: { email }, items }`, the added admins |
| `POST /api/v1/admin/users` | Super admin: `{ email, password, permissions }` → 201; 409 `email_taken` |
| `PATCH /api/v1/admin/users/:id` | Super admin: `{ email?, password?, permissions? }` |
| `DELETE /api/v1/admin/users/:id` | Super admin: removes an admin |

The enquiry routes need the `enquiries` permission and the discovery-call route `discovery_calls`;
without it they answer 403 `forbidden`. The super admin has every permission.

Without the three `ADMIN_*` values (allowed in development only) every admin route
answers 503 `admin_not_configured` and the page says so.

### Discovery call booking

Functional reference: `silicon_mango_book_a_discovery_call.html` (repo root). It is a browser-only
mock: availability, the Meet link and the "invite sent" step are simulated. The backend makes them
real, following the Google Apps Script design in the mock's "Webhook Spec" drawer.

**Slots**: Monday to Friday, 45 minutes, in IST (`Asia/Kolkata`):

| Slot id | Time (IST) |
|---|---|
| `slot-1` | 12:00 PM – 12:45 PM |
| `slot-2` | 12:45 PM – 01:30 PM |
| — | 01:30 PM – 02:00 PM midday break |
| `slot-3` | 02:00 PM – 02:45 PM |
| `slot-4` | 03:45 PM – 04:30 PM |

A slot is unavailable if it is already booked, starts sooner than the minimum notice
(`BOOKING_MIN_NOTICE_HOURS`, default 24 hours), or clashes with something already on the calendar
(see below). Weekends and past dates are never bookable.

**Mayur's own calendar.** Availability and booking read the calendar's events (times only, never
titles or guests; same permission the booking already has) and treat any event that shows as *busy*
as taking that time: a call can start the moment another ends, but not overlap it. Events marked
"Free", cancelled ones and ones Mayur declined don't block. **To block a day** (leave, holiday),
add an all-day event on the calendar set to *Busy*, or an *Out of office* event. The list reuses
one answer for 30 seconds; the booking itself asks again. If Google can't be asked, booking carries
on from our own records.

**Email verification** (needs SMTP, see [Sending email](#sending-email-smtp)). When on, "Confirm"
first emails a 6-digit code to the address typed (`POST /api/v1/discovery-calls/email-code`, 204),
and the booking only goes through with that code (`code` in the booking body; 400 `fields.code`:
`required`, `invalid`, `expired`, `locked`). A code works for 10 minutes and 5 tries, is stored only
as a hash, is deleted once the booking succeeds, and an address can be sent at most 3 codes an hour
(429 `too_many_codes`; 10 requests an hour per IP). The slot is not held while the code is typed, so
it is checked again when the code is sent in; a code isn't used up when the slot turns out to be
taken. Availability says whether a code is needed (`emailVerification`). No email is sent to the
team about bookings: they are on the calendar and in the admin panel.

**Spam protection.** The form has a hidden field only bots fill in: such a booking gets a normal
looking 201 and nothing is saved or sent. One email address (case-insensitive) can hold at most two
upcoming bookings (409 `booking_limit`); a booking is over once its slot has ended, and failed
ones don't count. On top of the 5-bookings-per-15-minutes limit per IP. The slot table lives in one server module (`services/slots.js`); the
frontend reads it from the availability endpoint and never hard-codes it.

**`GET /api/v1/discovery-calls/availability?from=YYYY-MM-DD&to=YYYY-MM-DD`** (both optional: from
defaults to today, to to 30 days later; the range is clamped to today .. today + 60 days) returns
`{ timezone, bookingHorizonDays, days: [{ date, slots: [{ id, label, start, end, available }] }] }`,
weekdays only, with `start` / `end` as ISO timestamps with the IST offset.

**`POST /api/v1/discovery-calls`** with `{ date, slotId, organisation, name, email, mobile }`:

1. Validate: `organisation` and `name` at least 2 characters, `email` a valid address, `mobile`
   10–15 digits; `date` + `slotId` must be an open slot (same rules as above, checked on the server).
2. Insert a `pending` row. A unique index on `slot_start` (for non-cancelled rows) makes double
   booking impossible even when two people submit at once: the second gets **409 Slot taken**.
3. Create the event on Silicon Mango's Google Calendar (`events.insert`, `conferenceDataVersion: 1`,
   `sendUpdates: "all"`) with the visitor as attendee and a `hangoutsMeet` conference request.
   Google creates the real Meet room and emails the calendar invite.
4. Save `meet_link` and `calendar_event_id`, mark the row `confirmed`, return **201**
   `{ id, status, date, slotId, label, timezone, start, end, meetLink }`. If Google fails, mark the
   row `failed` (freeing the slot) and return **502** `calendar_unavailable`.

A `pending` row left behind by a crash stops blocking its slot after 5 minutes.

Errors are `{ error: <code> }` so the frontend chooses the wording: **400** `invalid_request` (with
`fields: { <field>: "too_short" | "invalid" }`), **409** `slot_unavailable` (with `reason`:
`booked`, `busy`, `past`, `too_soon`, `weekend` or `too_far`), **409** `booking_limit`, **429**
too many requests, **502**
`calendar_unavailable`, **503** `discovery_calls_unavailable` (Google Calendar not configured).

The confirmation screen's "Add to Google Calendar" link and `.ics` download can stay client-side,
built from the response.

`discovery_calls` table: `id`, `organisation`, `name`, `email`, `mobile`, `slot_start` /
`slot_end` (`timestamptz`), `status` (`pending` / `confirmed` / `failed` / `cancelled`),
`meet_link`, `calendar_event_id`, `created_at`.

**Google access**: the server calls the Calendar API with the `googleapis` package, as the Google
account that owns the meetings calendar, using an OAuth client ID / secret and a stored refresh
token (scope `calendar.events`). A service account works only on Google Workspace with
domain-wide delegation, because plain service accounts cannot invite attendees.

### Backend

The API is built (`backend/`): discovery calls, enquiries and the admin panel.

```
backend/
├── src/
│   ├── server.js                   Starts the API: config, pg pool, calendar client, shutdown
│   ├── app.js                      Builds the Fastify app (rate limits, error format, /api/v1)
│   ├── config.js                   Environment variables, checked at startup
│   ├── routes/v1/                  health.js, discoveryCalls.js, enquiries.js, admin.js
│   ├── schemas/                    Request schemas and field rules (discoveryCalls.js, enquiries.js)
│   ├── services/adminAuth.js       Admin password hashing, JWT signing / verification, cookie
│   ├── services/slots.js           Slot table and IST date rules (the only place they are defined)
│   ├── services/googleCalendar.js  Calendar event + Meet + invite; dev stand-in without credentials
│   └── db/                         discoveryCalls.js (double-booking guard), enquiries.js
├── migrations/                     node-pg-migrate SQL migrations
├── scripts/google-auth.js          One-time: get the Google refresh token
├── scripts/hash-password.js        Makes ADMIN_PASSWORD_HASH
├── test/                           node:test; API tests run against a real PostgreSQL
├── .env.example
└── Dockerfile                      Runs pending migrations, then starts the API on :8000
```

To run it locally, see [Getting started → Backend (API)](#backend-api).

Without Google credentials, development bookings are stored but no event or invite is created (a
warning is logged). Production starts with discovery call booking **switched off**: both
discovery-call endpoints answer **503** `discovery_calls_unavailable`, and the enquiry form, admin
panel and health check work as usual. The site's booking dialog doesn't call the API yet, so
visitors see no difference. Add the three keys and restart to switch booking on.

#### Connecting the calendar (mayur@siliconmango.com)

Invites are sent from, and calls land on the calendar of, **mayur@siliconmango.com**. The Google Cloud
project belongs to that account. `siliconmango.com` is on Google Workspace, so the app is
**Internal**: only company accounts can sign in, tokens don't expire after 7 days, and Google
doesn't need to review it.

Done once by the account owner, signed in as mayur@siliconmango.com at
[console.cloud.google.com](https://console.cloud.google.com):

1. **Create a project**: project picker → New project → name `Silicon Mango Website`, organisation
   `siliconmango.com` → Create.
2. **Turn on the API**: APIs & Services → Library → *Google Calendar API* → Enable.
3. **Consent screen**: Google Auth Platform → Get started → app name `Silicon Mango Website`, support
   email mayur@siliconmango.com → Audience **Internal** → contact email → Create. (If "Internal" is
   greyed out, the project is not under the `siliconmango.com` organisation: recreate it there.)
4. **Login keys**: Google Auth Platform → Clients → Create client → type **Desktop app** → name
   `Website backend` → Create. Share the **Client ID** and **Client secret** with the developer
   through a password manager, never on chat or email.

Then the developer, from `backend/`:

5. Put the two values in `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
6. Run `npm run google:auth`. It prints a link; the account owner opens it, signs in as
   mayur@siliconmango.com and clicks **Allow** (access to calendar events only).
   - On the developer's computer: the script finishes by itself.
   - On another computer: the browser ends on a "This site can't be reached" page at
     `http://127.0.0.1…`. That is expected. Send that page's full address to the developer straight
     away (it works once and expires within minutes), who pastes it into the waiting script.
7. Copy the printed `GOOGLE_REFRESH_TOKEN` into `.env` and restart `npm run dev`. The "Google
   Calendar not configured" warning is gone and bookings now create real invites with Meet links.

#### Sending email (SMTP)

The verification code is emailed over any SMTP server (a Google Workspace account with an app
password, an SMTP relay, or an email service such as Brevo, SendGrid or Amazon SES). Ask whoever
runs the mailbox or service for: host, port, username, password and the sender address, then set
`SMTP_HOST`, `SMTP_PORT` (587 STARTTLS, 465 TLS), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` (the
sender's address, which the server must allow) and optionally `MAIL_FROM_NAME`, and restart.
Availability then reports `emailVerification: true` and the dialog asks for the code.

- With `SMTP_HOST` empty, production sends no email and books without a code (the site works as
  before); the API log warns about it.
- Development without `SMTP_HOST` writes each email to the API log, so the code can be read there.
- `BOOKING_EMAIL_VERIFICATION=false` switches the code step off while keeping SMTP configured.
- Check that the sender domain has SPF / DKIM set up, or codes may land in spam.
- On startup the API tests the SMTP login and logs `SMTP ready (host:port)` or
  `SMTP check failed`. Read the log after each deploy; a failure never stops the server, but codes
  then fail to send and visitors see the Email / WhatsApp fallback.
- Some hosts block outgoing SMTP ports (25, often 465 and 587 on new cloud accounts). If the check
  fails with a timeout, ask the host to open the port or use the provider's alternative port.

The refresh token stays valid until the owner removes the app at
[myaccount.google.com/permissions](https://myaccount.google.com/permissions), a Workspace admin
revokes it, or it goes unused for 6 months. If bookings start failing with
`calendar_unavailable`, check the API log and repeat steps 6–7. Keep the token secret: anyone
holding it with the client secret can create events on that calendar.

| Command | What it does |
|---|---|
| `npm run dev` | API with auto-restart, reads `.env` |
| `npm start` | API (production) |
| `npm run migrate -- up` / `down` | Apply / roll back migrations (`-- create <name>` adds one) |
| `npm run google:auth` | Get the Google refresh token |
| `npm run admin:hash-password` | Make `ADMIN_PASSWORD_HASH` for the admin panel |
| `npm run admin:jwt-secret` | Make `ADMIN_JWT_SECRET` (admin panel token signing) |
| `npm test` | Tests; set `TEST_DATABASE_URL` to a database they may wipe, or the API tests are skipped |
| `npm run lint` / `format:check` | ESLint / Prettier |

Backend environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | — (required) | PostgreSQL connection string |
| `PORT` | `8000` | Listen port |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REFRESH_TOKEN` | — (optional) | Calendar API access. Without them, production switches booking off (503) and development books without invites |
| `BOOKING_MIN_NOTICE_HOURS` | `24` | Discovery calls can't be booked closer than this to their start (0 to 168) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `MAIL_FROM` / `MAIL_FROM_NAME` | — / `587` / — / — / — / `Silicon Mango` | SMTP server for the discovery call verification code ([Sending email](#sending-email-smtp)). Empty `SMTP_HOST`: no email, no code |
| `BOOKING_EMAIL_VERIFICATION` | `true` | `false` books without the emailed code even when SMTP is set up |
| `GOOGLE_CALENDAR_ID` | `primary` | Calendar that receives bookings |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD_HASH` / `ADMIN_JWT_SECRET` | — (required in production) | Admin panel account (`npm run admin:hash-password`) and JWT signing secret (`npm run admin:jwt-secret`, at least 32 characters) |
| `ADMIN_COOKIE_SECURE` | `true` in production, else `false` | Admin cookie over HTTPS only |
| `TRUST_PROXY` | `false` (`true` in Docker Compose) | `true` behind Nginx (trusts proxies on private addresses only), so rate limits use the visitor's IP. With another proxy in front (e.g. Cloudflare), list its ranges too: `uniquelocal,loopback,<CIDR>,…` (in Docker, set it in the root `.env`) |
| `LOG_LEVEL` | `info` | Pino log level |

Limits per IP: 120 requests a minute overall, 5 booking attempts per 15 minutes, 10 enquiries an
hour, 10 admin sign-in attempts per 15 minutes. Bookings open up to 60 days ahead.

Frontend side:

- Done: `src/lib/api.js` (a small `fetch` wrapper that reads `VITE_API_BASE_URL`), the enquiry form
  and the admin panel use it.
- Done: the discovery dialog loads open slots from the availability endpoint and books through
  `POST /api/v1/discovery-calls` (name, organization, email, mobile, day, slot; confirmation with the
  Meet link). If booking is off (503), full, or the API can't be reached, it offers the Email /
  WhatsApp hand-off links instead.
- Run the backend on `:8000` locally. The dev server already proxies `/api`.

Docker side: `docker-compose.yml` runs `frontend`, `backend` and `db` (PostgreSQL 17, with a named
volume and health check); `frontend/nginx.conf` proxies `/api/` to `backend:8000`. Set the variables
in [Configuration](#configuration) in the root `.env`. The browser calls the API on the same
domain, so no CORS setup is needed.

## Roadmap

- **Service detail pages** (`/services/*.html`): linked from the header and footer, to be designed.
- **Discovery calls**: wire the booking dialog to the backend (the API is built).
- **Blog**: no posts yet.
- **CSS consolidation**: merge the page stylesheets into one token-based system and remove
  Bootstrap 4.
- **Images**: convert to WebP/AVIF and add `srcset` to cut page weight.
