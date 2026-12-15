/* Admin panel API calls (backend/src/routes/v1/admin.js). */
import { apiRequest, apiUrl } from "@/lib/api";

/** Thrown when the session has ended: the page then shows the sign-in form again. */
export class SessionEnded extends Error {}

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
  if (!res.ok) throw new Error(res.data?.error || `HTTP ${res.status}`);
  return res.data;
}

export const adminApi = {
  /** Raw responses: the sign-in screen reads the status codes itself. */
  me: () => apiRequest("/v1/admin/me"),
  login: (username, password) =>
    apiRequest("/v1/admin/login", { method: "POST", body: { username, password } }),
  logout: () => apiRequest("/v1/admin/logout", { method: "POST" }),

  enquiries: (params, signal) => call(`/enquiries${query(params)}`, { signal }),
  updateEnquiry: (id, patch) =>
    call(`/enquiries/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteEnquiry: (id) => call(`/enquiries/${encodeURIComponent(id)}`, { method: "DELETE" }),
  exportUrl: ({ status, q }) => apiUrl(`/v1/admin/enquiries/export.csv${query({ status, q })}`),

  discoveryCalls: (params, signal) => call(`/discovery-calls${query(params)}`, { signal }),
};
