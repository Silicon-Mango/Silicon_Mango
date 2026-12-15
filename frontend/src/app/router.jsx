import { createBrowserRouter, Navigate } from "react-router";
import LegacyRedirect from "./LegacyRedirect";
import RootLayout from "./RootLayout";
import RouteError from "./RouteError";

/*
 * Pages live at clean URLs (/services, /about, ...). The legacy .html URLs (services.html, ...)
 * redirect to them, keeping any ?query and #section, so old links and bookmarks still work. In
 * production nginx answers those with a 301 before the app loads; these routes cover dev and any
 * other host. Each page is code-split (lazy) so a visitor only downloads the page they open.
 */
const page = (load) => async () => ({ Component: (await load()).default });

const legacy = (path, to) => ({ path, element: <LegacyRedirect to={to} /> });

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    // Replaces React Router's developer error screen; reloads after a deploy (see RouteError).
    errorElement: <RouteError />,
    children: [
      { index: true, lazy: page(() => import("@/pages/home/HomePage")) },
      { path: "services", lazy: page(() => import("@/pages/services/ServicesPage")) },
      { path: "about", lazy: page(() => import("@/pages/about/AboutPage")) },
      { path: "blog", lazy: page(() => import("@/pages/blog/BlogPage")) },
      { path: "contact", lazy: page(() => import("@/pages/contact/ContactPage")) },
      // Admin panel for form submissions (sign-in required; see pages/admin/).
      { path: "admin", lazy: page(() => import("@/pages/admin/AdminPage")) },
      legacy("index.html", "/"),
      legacy("services.html", "/services"),
      legacy("about.html", "/about"),
      legacy("blog.html", "/blog"),
      legacy("contact.html", "/contact"),
      // Legacy intro.html redirected to the home page's puzzle gateway.
      { path: "intro.html", element: <Navigate to="/#puzzle" replace /> },
      { path: "*", lazy: page(() => import("@/pages/not-found/NotFoundPage")) },
    ],
  },
]);
