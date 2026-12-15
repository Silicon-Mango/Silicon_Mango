/*
 * Loads one page of an admin list and reloads it when the filters change. The previous rows stay on
 * screen (dimmed) while the next page loads, so the table doesn't jump.
 *
 *   const list = useAdminList(adminApi.enquiries, { status, q, page }, onSessionEnded);
 *   list.data / list.error / list.loading / list.reload()
 */
import { useCallback, useEffect, useState } from "react";
import { Forbidden, ServerError, SessionEnded } from "./adminApi";

export function useAdminList(fetcher, params, onSessionEnded) {
  const paramsKey = JSON.stringify(params);
  const [tick, setTick] = useState(0);
  const requestKey = `${paramsKey}#${tick}`;
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    fetcher(JSON.parse(paramsKey), controller.signal)
      .then((data) => setResult({ key: requestKey, data, error: null }))
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof SessionEnded) {
          onSessionEnded();
          return;
        }
        setResult((prev) => ({
          key: requestKey,
          data: prev.data,
          error:
            err instanceof Forbidden
              ? "You no longer have access to this section. Reload the page to see your menus."
              : err instanceof ServerError
                ? "The server couldn’t load this list. Try again, or check the API logs."
                : "Couldn’t load the list. Check your connection and try again.",
        }));
      });
    return () => controller.abort();
  }, [fetcher, paramsKey, requestKey, onSessionEnded]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return {
    data: result.data,
    error: result.error,
    loading: result.key !== requestKey,
    reload,
  };
}

/** `value`, updated only after it has stopped changing for `delay` ms (for the search box). */
export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
