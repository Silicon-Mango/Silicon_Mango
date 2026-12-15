import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Smooth scroll (Lenis) on the home page, same feel as the services page. Paused while the puzzle
 * gateway covers the page (body.puzzle-active). Exposed as window.smLenis for the hardware showcase.
 * Ported from the legacy index.html module script; skipped for reduced motion and touch devices.
 */
export function useHomeSmoothScroll() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduceMotion || !finePointer) return undefined;

    const lenis = new Lenis({ autoRaf: true, lerp: 0.1, anchors: { offset: -90 } });
    window.smLenis = lenis;
    const sync = () =>
      document.body.classList.contains("puzzle-active") ? lenis.stop() : lenis.start();
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    return () => {
      mo.disconnect();
      lenis.destroy();
      if (window.smLenis === lenis) delete window.smLenis;
    };
  }, []);
}
