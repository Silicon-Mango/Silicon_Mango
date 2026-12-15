import { Navigate, useLocation } from "react-router";

/** Redirects a legacy .html URL to its clean path, keeping the ?query and #section. */
export default function LegacyRedirect({ to }) {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: to, search, hash }} replace />;
}
