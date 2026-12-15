# Silicon Mango — Website

Marketing website for **Silicon Mango** (purpose-built technology for NGOs, non-profits and CSR teams),
built as a **React** single-page app. Form submissions will be handled by a **FastAPI** backend with
**PostgreSQL** (phase 2).

| | |
|---|---|
| Frontend | React 19 · Vite 8 · React Router 7 · JavaScript (JSX) |
| Motion | `motion` · `lenis` (smooth scrolling) |
| Quality | ESLint 9 (flat config) · Prettier |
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
- [Deployment](#deployment)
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
frontend/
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

## Deployment

`npm run build` produces a fully static `frontend/dist/` that any static host or Nginx can serve.
Each page is a real `.html` file, so no SPA rewrite rules are needed.

Example Nginx config with the API on the same domain (which avoids CORS):

```nginx
server {
    server_name siliconmango.com www.siliconmango.com;
    root /var/www/silicon-mango/dist;

    location / {
        try_files $uri $uri/ =404;
        error_page 404 /404.html;
    }

    # Hashed build assets can be cached forever
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # FastAPI (phase 2)
    location /api/ {
        proxy_pass http://127.0.0.1:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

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

## Roadmap

- **Service detail pages** (`/services/*.html`): linked from the header and footer, to be designed.
- **Forms**: store submissions through the FastAPI backend (phase 2).
- **Blog**: no posts yet.
- **CSS consolidation**: merge the page stylesheets into one token-based system and remove
  Bootstrap 4.
- **Images**: convert to WebP/AVIF and add `srcset` to cut page weight.
