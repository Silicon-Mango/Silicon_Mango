/*
 * After a deploy, a tab opened on the old version asks for page chunks with the old hashed names,
 * which no longer exist. Reloading fetches the new HTML and its new chunks. The reload happens at
 * most once per 10 seconds (sessionStorage), so a chunk that is really missing can't loop.
 */
const KEY = "sm:stale-chunk-reload";
const WINDOW_MS = 10_000;

const CHUNK_ERROR =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/i;

export function isStaleChunkError(error) {
  return CHUNK_ERROR.test(String(error?.message ?? error ?? ""));
}

/** Whether a reload is allowed now (no reload for a stale chunk in the last few seconds). */
export function canReloadForStaleChunk() {
  try {
    return Date.now() - Number(sessionStorage.getItem(KEY) || 0) >= WINDOW_MS;
  } catch {
    return true;
  }
}

/** Reloads the page unless it already did so moments ago. Returns whether it reloaded. */
export function reloadForStaleChunk() {
  if (!canReloadForStaleChunk()) return false;
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Storage blocked: reload anyway; the browser cache can't serve the missing chunk either way.
  }
  window.location.reload();
  return true;
}
