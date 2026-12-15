/**
 * Per-page <head> metadata, copied verbatim from the legacy HTML pages.
 *
 * Plain data (no JSX, no Vite-only imports) because it is used in two places:
 *   - vite.config.js (plugins/pageMetaPlugin.js) writes it into the static HTML of each route at
 *     build time, so crawlers and link previews (WhatsApp, LinkedIn, X...) see the right tags
 *     without running JavaScript;
 *   - usePageMeta() keeps <head> in sync during client-side navigation.
 *
 * Keys are route paths; `file` is the HTML file emitted for that route in dist/.
 */

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://siliconmango.com/#organization",
      name: "Silicon Mango",
      url: "https://siliconmango.com",
      logo: "https://siliconmango.com/images/logo%201.png",
      email: "mayur@siliconmango.com",
      telephone: "+919503633029",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Pune",
        addressRegion: "Maharashtra",
        addressCountry: "India",
      },
      description:
        "IT and Data Services Company dedicated to the Non-Profit sector. 80% of our team has direct social-sector experience.",
      slogan: "10x Better. 10x Cheaper. Empowering Social Impact Through Technology.",
    },
    {
      "@type": "WebSite",
      "@id": "https://siliconmango.com/#website",
      url: "https://siliconmango.com",
      name: "Silicon Mango",
      publisher: { "@id": "https://siliconmango.com/#organization" },
    },
  ],
};

const SERVICES_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Service",
  provider: {
    "@type": "Organization",
    name: "Silicon Mango",
    url: "https://www.siliconmango.com",
    areaServed: "India",
    knowsAbout: [
      "Non-profit Technology",
      "CSR Volunteer Management Systems",
      "Open Source Deployment for NGOs",
      "KoboToolbox & Survey Analytics",
      "On-Premise AI & RAG Systems",
      "ERPNext & CiviCRM Implementation",
    ],
  },
  serviceType: "End-to-End IT, Software, AI & Hardware Solutions for Non-Profits and MSMEs",
};

export const PAGE_META = {
  "/": {
    file: "index.html",
    title: "Silicon Mango | Purpose-Built Technology & Data Solutions for Non-Profits",
    canonical: "https://siliconmango.com/",
    meta: [
      {
        name: "description",
        content:
          "Silicon Mango empowers NGOs, Non-Profits, and CSR initiatives with custom offline field apps, open-source platforms (ERPNext, CiviCRM), workflow automation, and applied AI.",
      },
      {
        name: "keywords",
        content:
          "tech for NGOs, NGO software development India, open source NGO, CiviCRM India, ERPNext for nonprofits, offline mobile app for NGOs, 80G receipt automation, AI for social impact",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://siliconmango.com/" },
      {
        property: "og:title",
        content: "Silicon Mango | Empowering Social Impact Through Technology",
      },
      {
        property: "og:description",
        content:
          "10x Better. 10x Cheaper. Purpose-built web apps, open-source platforms, and AI tools for the development sector.",
      },
      { property: "og:image", content: "https://siliconmango.com/images/hero-social-tech.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Silicon Mango | Tech for Non-Profits" },
      {
        name: "twitter:description",
        content:
          "80% of our team has direct social-sector experience. We build custom apps, open source ERP/CRM, and AI for NGOs.",
      },
      { name: "twitter:image", content: "https://siliconmango.com/images/hero-social-tech.jpg" },
    ],
    jsonLd: HOME_JSON_LD,
  },

  "/services": {
    file: "services.html",
    title: "Services | Silicon Mango — Impact Technology Partner for NGOs & CSR",
    canonical: "https://www.siliconmango.com/services",
    meta: [
      {
        name: "description",
        content:
          "From websites and custom CSR portals to workflow automation, local AI, and open-source deployments—Silicon Mango takes the tech burden off NGOs with 100% transparency and zero vendor lock-in.",
      },
      {
        name: "keywords",
        content:
          "NGO technology partner India, CSR volunteer management system, website development for NGOs, workflow automation n8n 80G receipts, private RAG AI for NGOs, ERPNext CiviCRM implementation, on-premise GPU server",
      },
      { name: "theme-color", content: "#0a1713" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.siliconmango.com/services" },
      {
        property: "og:title",
        content: "Services | Silicon Mango — Impact Technology Partner for NGOs & CSR",
      },
      {
        property: "og:description",
        content:
          "From websites and custom CSR portals to workflow automation, local AI, and open-source deployments—Silicon Mango takes the tech burden off NGOs with 100% transparency and zero vendor lock-in.",
      },
      {
        property: "og:image",
        content: "https://www.siliconmango.com/images/hero-social-tech.jpg",
      },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Services | Silicon Mango — Impact Technology Partner for NGOs & CSR",
      },
      {
        name: "twitter:description",
        content:
          "Purpose-built websites, custom software, workflow automation, private AI, hardware, and open-source deployments for NGOs and CSR teams.",
      },
      {
        name: "twitter:image",
        content: "https://www.siliconmango.com/images/hero-social-tech.jpg",
      },
    ],
    jsonLd: SERVICES_JSON_LD,
  },

  "/about": {
    file: "about.html",
    title: "About Us | Silicon Mango",
    canonical: "https://siliconmango.com/about",
    meta: [
      {
        name: "description",
        content:
          "Silicon Mango delivers data, training and web solutions that help NGOs and businesses work more efficiently and create lasting change in India.",
      },
    ],
  },

  "/blog": {
    file: "blog.html",
    title: "Blog-Silicon Mango",
    meta: [],
  },

  "/contact": {
    file: "contact.html",
    title: "Contact Us-Silicon Mango",
    meta: [],
  },

  // Admin panel (not part of the public site): never indexed. Nginx serves admin.html at /admin.
  "/admin": {
    file: "admin.html",
    title: "Admin | Silicon Mango",
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  },
};

/** Metadata for a route path; unknown paths fall back to the site name only. */
export function getPageMeta(pathname) {
  // Legacy .html URLs (and a trailing slash) resolve to the clean route they redirect to.
  const path = pathname === "/index.html" ? "/" : pathname.replace(/(\.html|\/)$/, "") || "/";
  return PAGE_META[path] || { title: "Silicon Mango", meta: [] };
}
