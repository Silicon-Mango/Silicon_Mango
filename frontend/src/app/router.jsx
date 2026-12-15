import { createBrowserRouter, Navigate } from "react-router";
import RootLayout from "./RootLayout";

/*
 * Routes keep the legacy URLs (index.html, services.html, ...) so existing links, bookmarks,
 * search rankings and canonical tags stay valid. Each page is code-split (lazy) so a visitor only
 * downloads the page they open.
 */
const page = (load) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, lazy: page(() => import("@/pages/home/HomePage")) },
      { path: "index.html", element: <Navigate to="/" replace /> },
      { path: "services.html", lazy: page(() => import("@/pages/services/ServicesPage")) },
      { path: "about.html", lazy: page(() => import("@/pages/about/AboutPage")) },
      { path: "blog.html", lazy: page(() => import("@/pages/blog/BlogPage")) },
      { path: "contact.html", lazy: page(() => import("@/pages/contact/ContactPage")) },
      // Admin panel for form submissions (sign-in required; see pages/admin/).
      { path: "admin", lazy: page(() => import("@/pages/admin/AdminPage")) },
      // Legacy intro.html redirected to the home page's puzzle gateway.
      { path: "intro.html", element: <Navigate to="/#puzzle" replace /> },
      { path: "*", lazy: page(() => import("@/pages/not-found/NotFoundPage")) },
    ],
  },
]);
