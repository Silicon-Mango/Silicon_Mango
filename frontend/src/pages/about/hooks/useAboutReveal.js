import { useEffect, useLayoutEffect } from "react";

/**
 * About page motion, ported from the inline script at the end of the legacy about.html:
 *   - [data-reveal] tiles fade up as they come into view (html.ab-motion enables the start state)
 *   - the hero artwork ([data-flight]) starts drawing once about a quarter of it is visible; if
 *     the visitor scrolls on before it finishes, it snaps to the end so it is never left half drawn
 * Skipped for reduced motion / no IntersectionObserver, leaving everything visible.
 */
export function useAboutReveal() {
  const enabled =
    typeof window !== "undefined" &&
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Opt in before paint so tiles don't flash visible and then hide.
  useLayoutEffect(() => {
    if (!enabled) return undefined;
    document.documentElement.classList.add("ab-motion");
    return () => document.documentElement.classList.remove("ab-motion");
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;

    const items = document.querySelectorAll("[data-reveal]");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
    );
    items.forEach((el) => io.observe(el));

    const flight = document.querySelector("[data-flight]");
    let fio = null;
    if (flight) {
      const steps = [];
      for (let t = 0; t <= 1; t += 0.05) steps.push(t);
      let playing = false;
      const finishNow = () => {
        if (!flight.getAnimations) return;
        flight.getAnimations({ subtree: true }).forEach((a) => a.finish());
      };
      fio = new IntersectionObserver(
        (entries) => {
          const e = entries[0];
          const vh = window.innerHeight || document.documentElement.clientHeight;
          const visible = e.isIntersecting ? e.intersectionRect.height : 0;
          if (!playing) {
            if (visible >= Math.min(vh, e.boundingClientRect.height) * 0.25) {
              playing = true;
              flight.classList.add("is-play");
            }
            return;
          }
          // Leaving through the top: most of it has scrolled past
          if (e.boundingClientRect.top < 0 && visible < vh * 0.35) {
            finishNow();
            fio.disconnect();
          }
        },
        { threshold: steps },
      );
      fio.observe(flight);
    }

    return () => {
      io.disconnect();
      if (fio) fio.disconnect();
      items.forEach((el) => el.classList.remove("is-in"));
      if (flight) flight.classList.remove("is-play");
    };
  }, [enabled]);
}
