import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

/** The admin panel is not part of the public site: no analytics there (index.html skips it too). */
export const isAdminPath = (pathname) => /^\/admin(\/|$)/.test(pathname);

/**
 * Google tag page views for client-side navigation. The first page view is sent by the
 * gtag("config") call in index.html (as on the legacy site); later route changes are reported here.
 */
export function usePageViews() {
  const location = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (typeof window.gtag !== "function") return;
    if (isAdminPath(location.pathname)) return;
    window.gtag("event", "page_view", {
      page_location: window.location.href,
      page_path: location.pathname + location.search,
      page_title: document.title,
    });
  }, [location.pathname, location.search]);
}
