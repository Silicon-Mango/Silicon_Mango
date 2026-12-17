/* Admin panel API calls (backend/src/routes/v1/admin.js). */
import { apiRequest, apiUrl } from "@/lib/api";

/** Thrown when the session has ended: the page then shows the sign-in form again. */
export class SessionEnded extends Error {}

/** Thrown on 403: the super admin has taken this menu away from the signed-in admin. */
export class Forbidden extends Error {}

/** The server answered with an error (as opposed to not answering at all). */
export class ServerError extends Error {}

/** Query string without empty values; status "all" is the default, so it is left out. */
function query(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (key === "status" && value === "all") continue;
    qs.set(key, String(value));
  }
  const text = qs.toString();
  return text ? `?${text}` : "";
}

async function call(path, options) {
  const res = await apiRequest(`/v1/admin${path}`, options);
  if (res.status === 401) throw new SessionEnded();
  if (res.status === 403) throw new Forbidden();
  if (!res.ok) throw new ServerError(res.data?.error || `HTTP ${res.status}`);
  return res.data;
}

export const adminApi = {
  /** Raw responses: the sign-in screen reads the status codes itself. */
  me: () => apiRequest("/v1/admin/me"),
  login: (username, password) =>
    apiRequest("/v1/admin/login", { method: "POST", body: { username, password } }),
  logout: () => apiRequest("/v1/admin/logout", { method: "POST" }),
  /** Raw response: the dialog reads wrong_password / same_password / 429 itself. */
  changePassword: (currentPassword, newPassword) =>
    apiRequest("/v1/admin/me/password", {
      method: "POST",
      body: { currentPassword, newPassword },
    }),

  enquiries: (params, signal) => call(`/enquiries${query(params)}`, { signal }),
  updateEnquiry: (id, patch) =>
    call(`/enquiries/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteEnquiry: (id) => call(`/enquiries/${encodeURIComponent(id)}`, { method: "DELETE" }),
  exportUrl: ({ status, q }) => apiUrl(`/v1/admin/enquiries/export.csv${query({ status, q })}`),

  discoveryCalls: (params, signal) => call(`/discovery-calls${query(params)}`, { signal }),

  /** The logo strip: every logo, shown or hidden, in display order. */
  logos: (_params, signal) => call("/logos", { signal }),
  createLogo: (body) => call("/logos", { method: "POST", body }),
  updateLogo: (id, patch) =>
    call(`/logos/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  reorderLogos: (ids) => call("/logos/order", { method: "PUT", body: { ids } }),
  deleteLogo: (id) => call(`/logos/${encodeURIComponent(id)}`, { method: "DELETE" }),

  /** Super admin only: the other admin accounts. */
  adminUsers: (_params, signal) => call("/users", { signal }),
  createAdminUser: (body) => call("/users", { method: "POST", body }),
  updateAdminUser: (id, patch) =>
    call(`/users/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteAdminUser: (id) => call(`/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
