/*
 * Opt in to motion-driven reveals before first paint. Ports the inline <head> script of the legacy
 * services.html:
 *   - <html> gets .svc-motion (the CSS hides [data-reveal], [data-hero-item], ... only while it is
 *     there) unless the visitor prefers reduced motion;
 *   - safety net: if the motion layer has not started 2.5 s later, the class is removed so that
 *     everything is shown (legacy window.__svcMotionReady; here the motion hook calls markReady).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useDocumentClass } from "@/hooks/useDocumentClass";

const SAFETY_NET_MS = 2500;

export function useMotionOptIn() {
  const [enabled, setEnabled] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const ready = useRef(false);
  useDocumentClass(enabled ? "svc-motion" : "", "html");

  useEffect(() => {
    if (!enabled) return undefined;
    const timer = window.setTimeout(() => {
      if (!ready.current) setEnabled(false);
    }, SAFETY_NET_MS);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  const markReady = useCallback(() => {
    ready.current = true;
  }, []);

  return { motionEnabled: enabled, markMotionReady: markReady };
}
