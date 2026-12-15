/*
 * Full-screen motto: draw the hand-drawn marks once the band is in view. Ports the legacy
 * services.js block "Full-screen motto" (adds .is-drawn to .svc-motto at 45 % visibility, once).
 * Returns the section ref and whether it is drawn.
 */
import { useEffect, useRef, useState } from "react";

export function useMottoDraw() {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(() => !("IntersectionObserver" in window));

  useEffect(() => {
    if (drawn) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [drawn]);

  return { mottoRef: ref, drawn };
}
