/*
 * Calls to the Node.js backend. VITE_API_BASE_URL is "/api" by default: the API is served on the
 * same domain (Nginx in production, the Vite proxy in development), so the admin session cookie is
 * sent along without any CORS setup.
 */
const BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

export const apiUrl = (path) => BASE + path;

/**
 * JSON request. Resolves to { ok, status, data } for any HTTP answer (data is the parsed JSON body,
 * or null); rejects only when the server can't be reached.
 */
export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const res = await fetch(apiUrl(path), {
    method,
    signal,
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  if ((res.headers.get("content-type") || "").includes("application/json")) {
    data = await res.json().catch(() => null);
  }
  return { ok: res.ok, status: res.status, data };
}
