import { useEffect } from "react";

/**
 * "Why Silicon Mango": reveal the challenge/solution rows one by one as they scroll in.
 * Ported from the inline initPsReveal() script in the legacy index.html.
 */
export function useStaggeredRowReveal(sectionRef) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const rows = Array.from(section.querySelectorAll(".ps-row"));
    section.classList.add("ps-armed");

    // Rows that enter together still go in order, a beat apart
    let cancelled = false;
    const timers = new Set();
    let queue = Promise.resolve();
    const show = (row) => {
      queue = queue.then(
        () =>
          new Promise((done) => {
            if (cancelled) return done();
            row.classList.add("is-in");
            const t = setTimeout(() => {
              timers.delete(t);
              done();
            }, 260);
            timers.add(t);
          }),
      );
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => rows.indexOf(a.target) - rows.indexOf(b.target))
          .forEach((e) => {
            io.unobserve(e.target);
            show(e.target);
          });
      },
      { threshold: 0.25, rootMargin: "0px 0px -8% 0px" },
    );
    rows.forEach((row) => io.observe(row));

    return () => {
      cancelled = true;
      io.disconnect();
      timers.forEach(clearTimeout);
      section.classList.remove("ps-armed");
      rows.forEach((row) => row.classList.remove("is-in"));
    };
  }, [sectionRef]);
}
