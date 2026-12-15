# Silicon Mango — Website

Marketing website for **Silicon Mango** (purpose-built technology for NGOs, non-profits and CSR teams),
built as a **React** single-page app. Form submissions will be handled by a **FastAPI** backend with
**PostgreSQL** (phase 2).

| | |
|---|---|
| Frontend | React 19 · Vite 8 · React Router 7 · JavaScript (JSX) |
| Motion | `motion` · `lenis` (smooth scrolling) |
| Quality | ESLint 9 (flat config) · Prettier |
| Deployment | Docker (multi-stage: Node build → Nginx) · Docker Compose |
| Backend (phase 2) | FastAPI · PostgreSQL · SQLAlchemy 2 · Alembic |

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
| `/services.html` | Services | Hero carousel, enquiry form, discovery-call dialog |
| `/about.html` | About Us | |
| `/blog.html` | Blog | Minimal layout with the shared header and footer |
| `/contact.html` | Contact Us | Minimal layout with the shared header and footer |

`/index.html` redirects to `/` and `/intro.html` redirects to `/#puzzle`. Any other URL shows the 404
page.

The six service detail links in the header and footer (`/services/ai-solutions.html`, …) point to
pages that are not built yet. They are planned.

## Getting started

Prerequisites: **Node.js 20.19+** (22 LTS recommended) and npm.

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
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
├── docker-compose.yml          Production stack (frontend now; backend + db in phase 2)
├── README.md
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
    │   └── common/             PageStyles, SimplePage (blog/contact/404 layout)
    ├── hooks/                  Shared hooks (header scroll, document classes, page meta)
    ├── lib/                    Small helpers (analytics, cssText, mutedAutoplay)
    ├── seo/pageMeta.js         Title, meta tags, canonical and JSON-LD for every page
    ├── pages/
    │   ├── home/               HomePage, sections/, hooks/, puzzle/
    │   ├── services/           ServicesPage, sections/, hooks/
    │   ├── about/              AboutPage, sections/, hooks/
    │   ├── blog/  contact/  not-found/
    └── styles/
        ├── legacy/             Page stylesheets
        ├── pages/              Stylesheets for blog/contact/404
        └── bundles/            Which stylesheets each page loads, and in what order
```

## Architecture

**Routing.** React Router 7 with a data router and lazy-loaded pages. URLs keep their `.html` paths
so existing links, bookmarks, search rankings and canonical tags stay valid.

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
| `VITE_API_PROXY_TARGET` | `http://localhost:8000` | Where `npm run dev` proxies `/api` (FastAPI dev server) |

## Deployment (Docker)

Production runs the site in Docker. The image is built in two stages:

1. **Build** (`node:22-alpine`): `npm ci` and `npm run build`.
2. **Runtime** (`nginxinc/nginx-unprivileged:stable-alpine`): Nginx serves `dist/` as a non-root
   user on port **8080**. The final image has no Node, source code or `node_modules`.

Nginx (`frontend/nginx.conf`) serves each page as its own `.html` file, so no SPA rewrite rules are
needed. Unknown URLs get `404.html` with a 404 status. Hashed files in `/assets/` are cached for a
year, images for a week, and HTML is always revalidated so a new deploy shows up immediately.
`/healthz` answers `ok` and is used by the image's `HEALTHCHECK`.

### With Docker Compose (recommended)

From the repo root:

```bash
docker compose up -d --build        # build and start; site on http://localhost:8080
docker compose logs -f frontend     # follow logs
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

Docker Compose reads optional settings from a `.env` file in the repo root (git-ignored):

| Variable | Default | Purpose |
|---|---|---|
| `FRONTEND_PORT` | `8080` | Host port the site is published on |
| `VITE_GTAG_ID` | value in `frontend/.env` | Override the Google tag ID at build time |
| `VITE_API_BASE_URL` | value in `frontend/.env` | Override the API base URL at build time |

With plain Docker, pass the same overrides as build args:
`docker build --build-arg VITE_GTAG_ID=... -t silicon-mango-frontend ./frontend`.

### HTTPS

The container serves plain HTTP. In production, put it behind the server's reverse proxy or load
balancer (Nginx, Traefik, Caddy, a cloud load balancer), which handles TLS and the domain, and
forwards traffic to the container's port.

## Backend (phase 2)

The forms are built and validate on the client, but nothing is stored yet:

| Form | Where | Today | Fields (`name` attributes / ids) |
|---|---|---|---|
| Project enquiry | Services, `#svcEnquiryForm` | Validates, then offers a pre-filled email (mailto) | `name`, `email`, `phone`, `organization`, `organizationType`, `service`, `description` |
| Discovery call slot | Services dialog, `#discoverySlotForm` | Validates, then offers a pre-filled email (mailto) | `#slotName`, `#slotEmail`, `#slotDay`, `#slotTime` |
| Contact | Contact page | No submission yet | `name`, `email`, `subject`, `message` |

Each form's submit step is isolated in one function marked `Phase 2:`. That function is the only
place to change.

Planned API (FastAPI, versioned, JSON, validated with Pydantic models that mirror the fields above):

| Method & path | Purpose | Table |
|---|---|---|
| `POST /api/v1/enquiries` | Services enquiry form | `enquiries` |
| `POST /api/v1/discovery-calls` | Discovery call slot request | `discovery_call_requests` |
| `POST /api/v1/contact-messages` | Contact page form | `contact_messages` |
| `GET /api/v1/health` | Liveness check | — |

Planned backend layout, added as `backend/` next to `frontend/`:

```
backend/
├── app/
│   ├── main.py            FastAPI app, CORS (dev only), routers
│   ├── api/v1/            enquiries.py, discovery_calls.py, contact_messages.py
│   ├── schemas/           Pydantic request/response models
│   ├── models/            SQLAlchemy 2 models
│   ├── services/          Business logic (e.g. notify the team by email)
│   ├── db.py              Engine/session (PostgreSQL via psycopg)
│   └── config.py          Settings from environment (pydantic-settings)
├── alembic/               Migrations
└── tests/
```

Frontend side:

- Add `src/lib/apiClient.js`: a small `fetch` wrapper that reads `import.meta.env.VITE_API_BASE_URL`,
  sends JSON and maps API errors to the forms' existing alert messages.
- Replace each `Phase 2:` function with a call to it.
- Run FastAPI on `:8000` locally. The dev server already proxies `/api`.

Docker side: `docker-compose.yml` already contains commented-out `backend` (FastAPI) and `db`
(PostgreSQL 17, with a named volume and health check) services, and `frontend/nginx.conf` contains a
commented-out `/api/` proxy to `backend:8000`. Uncomment both once `backend/` exists, and set
`POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB` in the root `.env`. The browser then calls the
API on the same domain, so no CORS setup is needed in production.

## Roadmap

- **Service detail pages** (`/services/*.html`): linked from the header and footer, to be designed.
- **Forms**: store submissions through the FastAPI backend (phase 2).
- **Blog**: no posts yet.
- **CSS consolidation**: merge the page stylesheets into one token-based system and remove
  Bootstrap 4.
- **Images**: convert to WebP/AVIF and add `srcset` to cut page weight.
