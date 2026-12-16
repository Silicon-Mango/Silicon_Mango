import { Outlet, ScrollRestoration, useLocation } from "react-router";
import DiscoveryProvider from "@/components/discovery/DiscoveryProvider";
import { usePageMeta } from "@/hooks/usePageMeta";
import { usePageViews } from "@/lib/analytics";

/**
 * App shell: per-page <head>, analytics page views, scroll restoration (incl. #hash links) and the
 * discovery call dialog.
 */
export default function RootLayout() {
  const { pathname } = useLocation();
  usePageMeta(pathname);
  usePageViews();

  return (
    <DiscoveryProvider>
      <Outlet />
      <ScrollRestoration />
    </DiscoveryProvider>
  );
}
