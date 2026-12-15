/**
 * Vite plugin: static per-page <head> for a single-page app.
 *
 * The legacy site is served as index.html, services.html, about.html, blog.html and contact.html.
 * To keep those exact URLs (and their SEO / link previews) the build emits one HTML file per page:
 * the same SPA shell, with that page's title, meta tags, canonical link and JSON-LD written into
 * <head> where index.html has the <!--page-meta--> marker. Any static host can serve them as plain
 * files, with no rewrite rules.
 *
 * In dev the marker is filled for the requested URL, so `npm run dev` behaves the same way.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PAGE_META, getPageMeta } from "../src/seo/pageMeta.js";

const MARKER = "<!--page-meta-->";

const escapeAttr = (v) =>
  String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escapeText = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function renderHead(meta) {
  const lines = [`<title>${escapeText(meta.title)}</title>`];
  for (const tag of meta.meta || []) {
    const key = tag.name
      ? `name="${escapeAttr(tag.name)}"`
      : `property="${escapeAttr(tag.property)}"`;
    lines.push(`<meta ${key} content="${escapeAttr(tag.content)}" data-page-meta />`);
  }
  if (meta.canonical) {
    lines.push(`<link rel="canonical" href="${escapeAttr(meta.canonical)}" data-page-meta />`);
  }
  if (meta.jsonLd) {
    // "<" is escaped so the JSON can never close the script element early.
    const json = JSON.stringify(meta.jsonLd, null, 2).replace(/</g, "\\u003c");
    lines.push(`<script type="application/ld+json" data-page-meta>\n${json}\n</script>`);
  }
  return lines.join("\n    ");
}

export default function pageMetaPlugin() {
  let outDir = "dist";

  return {
    name: "silicon-mango:page-meta",

    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },

    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        // Build: keep the marker; writeBundle fills it once per page.
        if (!ctx.server) return html;
        const pathname = (ctx.originalUrl || "/").split(/[?#]/)[0];
        return html.replace(MARKER, renderHead(getPageMeta(pathname)));
      },
    },

    writeBundle() {
      const shellPath = resolve(outDir, "index.html");
      const shell = readFileSync(shellPath, "utf8");
      for (const meta of Object.values(PAGE_META)) {
        writeFileSync(resolve(outDir, meta.file), shell.replace(MARKER, renderHead(meta)));
      }
      // Hosts that serve 404.html for unknown paths get the SPA shell, so the app's 404 page shows.
      writeFileSync(
        resolve(outDir, "404.html"),
        shell.replace(MARKER, renderHead({ title: "Silicon Mango", meta: [] })),
      );
    },
  };
}
