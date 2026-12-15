import { Outlet, ScrollRestoration, useLocation } from "react-router";
import { usePageMeta } from "@/hooks/usePageMeta";
import { usePageViews } from "@/lib/analytics";

/** App shell: per-page <head>, analytics page views and scroll restoration (incl. #hash links). */
export default function RootLayout() {
  const { pathname } = useLocation();
  usePageMeta(pathname);
  usePageViews();

  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
