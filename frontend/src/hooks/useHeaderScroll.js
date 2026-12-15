import { useLayoutEffect, useState } from "react";

/**
 * Header scroll state (ported from the legacy site.js):
 *   scrolled  page scrolled past 16px -> frosted glass
 *   hidden    scrolling down past 160px hides the header; scrolling up brings it back
 *             (never while someone is using it: open menu or keyboard focus inside)
 *   dark      the page behind the header is dark -> light-on-dark header
 */
export function useHeaderScroll(headerRef) {
  const [state, setState] = useState({ scrolled: false, hidden: false, dark: false });

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;

    let lastY = window.scrollY;
    let ticking = false;
    let frame = 0;
    let hidden = false;

    // Is the page behind the header dark? Sample the page edge (outside the content column,
    // so dark tiles inside light sections don't count).
    const isDarkBehind = (y) => {
      const stack = document.elementsFromPoint ? document.elementsFromPoint(4, y) : [];
      for (let i = 0; i < stack.length; i++) {
        if (header.contains(stack[i])) continue;
        if (stack[i].closest && stack[i].closest("#puzzleOverlay")) continue; // intro overlay sits above the page until dismissed
        for (let n = stack[i]; n && n.nodeType === 1; n = n.parentElement) {
          const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
          if (!m) continue;
          const a = m.length > 3 ? Number(m[3]) : 1;
          if (a < 0.5) continue;
          const lum = (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
          return lum < 0.35;
        }
      }
      return false;
    };

    const busy = () => {
      // Keep the header in place while someone is using it
      if (header.querySelector(".is-open, [aria-expanded='true']")) return true;
      const el = document.activeElement;
      if (!el || !header.contains(el)) return false;
      try {
        return el.matches(":focus-visible"); // keyboard users only
      } catch {
        return true;
      }
    };

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (y < 160 || busy()) {
        hidden = false;
        lastY = y;
      } else if (Math.abs(y - lastY) > 8) {
        hidden = y > lastY;
        lastY = y;
      }
      const nav = header.querySelector(".svc-nav");
      const mid = header.offsetTop + (nav ? nav.offsetTop + nav.offsetHeight / 2 : 36); // layout position, ignores the hide transform
      const dark = (y > 16 || header.hasAttribute("data-dark-top")) && isDarkBehind(mid);
      const next = { scrolled: y > 16, hidden, dark };
      setState((prev) =>
        prev.scrolled === next.scrolled && prev.hidden === next.hidden && prev.dark === next.dark
          ? prev
          : next,
      );
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        frame = requestAnimationFrame(update);
      }
    };
    const onFocusIn = () => {
      if (busy() && hidden) {
        hidden = false;
        setState((prev) => ({ ...prev, hidden: false }));
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    header.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      header.removeEventListener("focusin", onFocusIn);
    };
  }, [headerRef]);

  return state;
}
