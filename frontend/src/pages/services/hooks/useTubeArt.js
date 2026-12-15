/*
 * Tube illustration in the "Our Services" grid ([data-tube-art]). Ports the legacy services.js block
 * "Tube illustration": one continuous tube painted as a brush of shaded dabs along a single path
 * (seamless, consistent light, correct overlap where it folds over itself). It grows with scroll,
 * and is drawn in full for reduced motion.
 *
 * The SVG dabs are generated imperatively into the (empty) groups the markup provides and removed
 * again on unmount. Returns the ref for the <figure data-tube-art>.
 */
import { useEffect, useRef } from "react";

const NS = "http://www.w3.org/2000/svg";
const STEP = 7;
const R = 122;

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function useTubeArt() {
  const ref = useRef(null);

  useEffect(() => {
    const art = ref.current;
    if (!art) return undefined;
    const listeners = new AbortController();
    const { signal } = listeners;
    const created = []; // nodes added to the markup, removed on cleanup
    const tubes = [];
    let lastP = null;
    let frame = 0;

    function dab(parent, x, y, fill) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", x.toFixed(1));
      c.setAttribute("cy", y.toFixed(1));
      c.setAttribute("r", R);
      c.setAttribute("fill", fill);
      parent.appendChild(c);
      return c;
    }

    function show(p) {
      lastP = p;
      tubes.forEach((t) => {
        const n = Math.round(p * t.dabs.length);
        if (n === t.shown) return;
        const lo = Math.min(n, t.shown);
        const hi = Math.max(n, t.shown);
        for (let i = lo; i < hi; i++) {
          const vis = i < n ? "" : "none";
          for (let k = 0; k < t.dabs[i].length; k++) t.dabs[i][k].style.display = vis;
        }
        t.shown = n;
      });
    }

    function build(svg) {
      const path = svg.querySelector(".svc-tube-path");
      const body = svg.querySelector(".svc-tube-body");
      const under = svg.querySelector(".svc-tube-under");
      const total = path.getTotalLength();
      const split = svg.querySelector(".svc-tube-split").getTotalLength();
      const fill = body.getAttribute("data-fill");

      // Layers: first stretch, its shadow from the folding stretch, folding stretch
      const first = document.createElementNS(NS, "g");
      const shade = document.createElementNS(NS, "g");
      const second = document.createElementNS(NS, "g");
      shade.setAttribute("mask", body.getAttribute("data-shadow-mask"));
      const shadeInner = document.createElementNS(NS, "g");
      shadeInner.setAttribute("filter", body.getAttribute("data-shadow-filter"));
      shadeInner.setAttribute("transform", "translate(10 26)");
      shadeInner.setAttribute("opacity", "0.28");
      shade.appendChild(shadeInner);
      body.appendChild(first);
      body.appendChild(shade);
      body.appendChild(second);
      created.push(first, shade, second);

      const dabs = [];
      for (let l = 0; l <= total; l += STEP) {
        const pt = path.getPointAtLength(l);
        const group = [];
        if (l <= split) {
          group.push(dab(first, pt.x, pt.y, fill));
          created.push(dab(under, pt.x, pt.y, "#fff")); // mask: shadow only lands on the first stretch
        } else {
          group.push(dab(second, pt.x, pt.y, fill));
          group.push(dab(shadeInner, pt.x, pt.y, "#b8280a"));
        }
        dabs.push(group);
      }
      tubes.push({ dabs, shown: dabs.length });
      if (lastP !== null) show(lastP);
    }

    // Build a version only once it is displayed (hidden SVG paths can't be measured everywhere)
    let pending = Array.from(art.querySelectorAll(".svc-tube"));
    function buildVisible() {
      pending = pending.filter((svg) => {
        if (!svg.getBoundingClientRect().width) return true;
        try {
          build(svg);
        } catch {
          return false;
        }
        return false;
      });
    }

    buildVisible();
    window.addEventListener("resize", buildVisible, { signal });

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let ticking = false;
      const update = () => {
        ticking = false;
        const r = art.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight;
        // 0 when the tile's top enters at 90% of the viewport, 1 when its bottom reaches 70%
        const start = vh * 0.9;
        show(clamp((start - r.top) / (start - vh * 0.7 + r.height)));
      };
      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          frame = requestAnimationFrame(update);
        }
      };
      window.addEventListener("scroll", onScroll, { passive: true, signal });
      window.addEventListener("resize", onScroll, { signal });
      update();
    }

    return () => {
      listeners.abort();
      cancelAnimationFrame(frame);
      created.forEach((node) => node.remove());
    };
  }, []);

  return ref;
}
