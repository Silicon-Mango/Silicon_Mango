import { useLayoutEffect } from "react";
import { getPageMeta } from "@/seo/pageMeta";

/**
 * Keeps <head> in sync with the current page during client-side navigation.
 * The first load already has the right tags (written at build time by plugins/pageMetaPlugin.js);
 * every tag this hook manages carries `data-page-meta`, so tags from the previous page are removed
 * instead of piling up.
 */
export function usePageMeta(pathname) {
  useLayoutEffect(() => {
    const meta = getPageMeta(pathname);
    document.title = meta.title;

    const head = document.head;
    head.querySelectorAll("[data-page-meta]").forEach((el) => el.remove());

    for (const tag of meta.meta || []) {
      const el = document.createElement("meta");
      if (tag.name) el.setAttribute("name", tag.name);
      else el.setAttribute("property", tag.property);
      el.setAttribute("content", tag.content);
      el.setAttribute("data-page-meta", "");
      head.appendChild(el);
    }
    if (meta.canonical) {
      const link = document.createElement("link");
      link.rel = "canonical";
      link.href = meta.canonical;
      link.setAttribute("data-page-meta", "");
      head.appendChild(link);
    }
    if (meta.jsonLd) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(meta.jsonLd);
      script.setAttribute("data-page-meta", "");
      head.appendChild(script);
    }
  }, [pathname]);
}
