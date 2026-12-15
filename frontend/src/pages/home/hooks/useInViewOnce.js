import { useEffect } from "react";

/**
 * Adds `armedClass` to the section (so CSS can hide the start state) and `inClass` the first time
 * `targetSelector` inside it scrolls into view. Skipped for reduced motion / no IntersectionObserver,
 * leaving the content visible.
 *
 * Ports the legacy index.html inline scripts for Technology Pillars (banners unfurl:
 * tp-armed/tp-in on .tp-stage) and Partnership Cycle (columns rise: pc-armed/pc-in on .pc-cols).
 */
export function useInViewOnce(sectionRef, { targetSelector, armedClass, inClass, threshold }) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const target = section.querySelector(targetSelector);
    if (!target) return undefined;

    section.classList.add(armedClass);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          section.classList.add(inClass);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(target);

    return () => {
      io.disconnect();
      section.classList.remove(armedClass, inClass);
    };
  }, [sectionRef, targetSelector, armedClass, inClass, threshold]);
}
