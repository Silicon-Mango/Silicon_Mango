import { useEffect } from "react";

const STEP_COOLDOWN = 750; // ms: let each entry finish animating before the next
const EXIT_HOLD = 1100; // ms: pause on the first/last entry before the page may scroll on
const WHEEL_THRESHOLD = 40; // px of accumulated wheel delta that counts as a step
const EXIT_GLIDE = 1200; // ms: the glide out of the section (1 s) plus a margin; input is ignored meanwhile
const GESTURE_GAP = 180; // ms without wheel events = the next event starts a new gesture

/**
 * Hardware showcase (#hardware-infrastructure). When the section reaches the middle of the screen
 * it holds in place and each scroll step (wheel, trackpad, keys, swipe) reveals the next entry;
 * after the last entry (or before the first, scrolling up) the page scrolls on as normal. The
 * section stays shorter than the viewport, so the neighbouring sections remain in view.
 *
 * Ported from the inline initHardwareShowcase() script in the legacy index.html.
 *
 * Ordering note: the wheel listener must be registered before the page's Lenis instance
 * (useHomeSmoothScroll) so stopImmediatePropagation() keeps Lenis from also moving the page.
 * React runs child effects before parent effects, and this hook lives in the section component
 * while Lenis is started by HomePage, which preserves the legacy order.
 */
export function useHardwareShowcase(frameRef, showcaseRef) {
  useEffect(() => {
    const frame = frameRef.current;
    const showcase = showcaseRef.current;
    if (!frame || !showcase) return undefined;

    const names = Array.from(showcase.querySelectorAll(".hw-name"));
    const panels = Array.from(showcase.querySelectorAll(".hw-panel"));
    const count = panels.length;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktop = window.matchMedia("(min-width: 768px)");
    const controller = new AbortController();
    const { signal } = controller;

    let current = 0;
    let lastStep = 0;
    let wheelAcc = 0;
    let lastWheelAt = 0;
    let exitingUntil = 0; // while gliding out to the next section, ignore further scroll input
    let gestureUsed = false; // this gesture (incl. trackpad momentum) already moved an entry

    function setActive(index) {
      if (index === current) return;
      const forward = index > current;
      const outgoing = panels[current];
      const incoming = panels[index];
      current = index;

      names.forEach((btn, i) => {
        const on = i === index;
        btn.classList.toggle("is-active", on);
        if (on) btn.setAttribute("aria-current", "true");
        else btn.removeAttribute("aria-current");
      });

      // Place the incoming item on the side it should enter from (below when moving forward,
      // above when moving back) without animating, then let it glide in.
      incoming.classList.add("is-prep");
      incoming.style.setProperty("--hw-shift", forward ? "1" : "-1");
      void incoming.offsetWidth;
      incoming.classList.remove("is-prep");

      outgoing.style.setProperty("--hw-shift", forward ? "-1" : "1");
      outgoing.classList.remove("is-active");
      incoming.classList.add("is-active");
    }

    function headerHeight() {
      return (
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 72
      );
    }

    // Distance (px) of the section's centre from the centre of the visible area below the header.
    function offsetFromCentre() {
      const r = frame.getBoundingClientRect();
      const header = headerHeight();
      const viewCentre = header + (window.innerHeight - header) / 2;
      return r.top + r.height / 2 - viewCentre;
    }

    function centreSection(smooth) {
      const y = window.pageYOffset + offsetFromCentre();
      if (window.smLenis)
        window.smLenis.scrollTo(y, { immediate: !smooth || reduceMotion, duration: 0.9 });
      else window.scrollTo({ top: y, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
    }

    // Is the section close enough to the middle to take over this scroll step?
    function inZone(dir) {
      const off = offsetFromCentre();
      const zone = window.innerHeight * 0.22;
      // Scrolling down: engage once the centre has come up to (or just past) the middle.
      // Scrolling up: engage once it has come down to (or just past) the middle.
      return dir > 0 ? off <= zone && off >= -zone : off >= -zone && off <= zone;
    }

    // Handle one scroll intent. `delta` is the wheel delta in px, or null for discrete inputs
    // (keys, swipes). Returns true if the showcase consumed it.
    function handleStep(dir, delta, freshGesture) {
      if (!desktop.matches || !dir) return false;
      const canMove = dir > 0 ? current < count - 1 : current > 0;
      const now = performance.now();

      // Gliding out to the neighbouring section: swallow the rest of the gesture (trackpad
      // momentum, extra wheel ticks). Letting it through would stack a second scroll on the glide,
      // and re-centring the section here would pull the page back against it.
      if (now < exitingUntil) {
        wheelAcc = 0;
        return true;
      }

      if (!canMove && lastStep && inZone(dir)) {
        // Just landed on the first/last entry: hold the page here for a beat, and make the
        // scroll that leaves the section a new gesture, so momentum from the step that
        // revealed this entry does not carry straight on to the next section.
        if (now - lastStep < EXIT_HOLD) {
          wheelAcc = 0;
          // Keep the section settled in the middle while it holds.
          if (Math.abs(offsetFromCentre()) > 6 && now - lastStep > 400) centreSection(true);
          return true;
        }
        if (delta !== null) {
          wheelAcc += delta;
          if (Math.abs(wheelAcc) < WHEEL_THRESHOLD) return true;
        }
        // New scroll after the pause: glide to the neighbouring section in one clean move.
        const next = dir > 0 ? frame.nextElementSibling : frame.previousElementSibling;
        if (next) {
          gestureUsed = true;
          lastStep = now;
          exitingUntil = now + EXIT_GLIDE;
          wheelAcc = 0;
          const y = window.pageYOffset + next.getBoundingClientRect().top - headerHeight();
          if (window.smLenis) window.smLenis.scrollTo(y, { immediate: reduceMotion, duration: 1 });
          else window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
          return true;
        }
        gestureUsed = false;
      }

      if (!canMove || !inZone(dir)) {
        wheelAcc = 0;
        return false;
      }

      if (freshGesture) gestureUsed = false;

      // Hold while the section settles or the previous entry animates.
      if (now - lastStep < STEP_COOLDOWN) {
        wheelAcc = 0;
        return true;
      }

      // First contact: settle the section into the middle of the screen.
      if (Math.abs(offsetFromCentre()) > 6) {
        centreSection(true);
        lastStep = now;
        gestureUsed = true;
        wheelAcc = 0;
        return true;
      }

      if (delta !== null) {
        // A trackpad swipe keeps sending momentum events; it only moves one entry, unless the
        // stream goes on long enough to be a deliberate continued scroll.
        if (gestureUsed && now - lastStep < 1400) return true;
        wheelAcc += delta;
        if (Math.abs(wheelAcc) < WHEEL_THRESHOLD) return true;
      }
      wheelAcc = 0;
      lastStep = now;
      gestureUsed = true;
      setActive(current + dir);
      return true;
    }

    window.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey) return; // pinch-zoom
        const now = performance.now();
        const fresh = now - lastWheelAt > GESTURE_GAP;
        lastWheelAt = now;
        // deltaMode 1 = lines (some mice): convert to px
        const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        if (handleStep(Math.sign(delta), delta, fresh)) {
          e.preventDefault();
          // Keep the smooth-scroll layer (registered later) from also moving the page.
          e.stopImmediatePropagation();
        }
      },
      { passive: false, signal },
    );

    window.addEventListener(
      "keydown",
      (e) => {
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        let dir = 0;
        if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey))
          dir = 1;
        else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey))
          dir = -1;
        if (dir && handleStep(dir, null, true)) e.preventDefault();
      },
      { signal },
    );

    // Touch (tablets in desktop layout): one swipe = one entry.
    let touchY = null;
    window.addEventListener(
      "touchstart",
      (e) => {
        touchY = e.touches[0].clientY;
      },
      { passive: true, signal },
    );
    window.addEventListener(
      "touchmove",
      (e) => {
        if (touchY === null) return;
        const dy = touchY - e.touches[0].clientY;
        if (Math.abs(dy) < 30) {
          if (
            inZone(Math.sign(dy) || 1) &&
            desktop.matches &&
            (dy > 0 ? current < count - 1 : current > 0)
          )
            e.preventDefault();
          return;
        }
        if (handleStep(Math.sign(dy), null, true)) e.preventDefault();
        touchY = e.touches[0].clientY;
      },
      { passive: false, signal },
    );
    window.addEventListener(
      "touchend",
      () => {
        touchY = null;
      },
      { passive: true, signal },
    );

    // If the section is passed by other means (scrollbar drag, anchor link), keep the state
    // sensible: past it -> last entry showing, before it -> first entry.
    window.addEventListener(
      "scroll",
      () => {
        if (!desktop.matches) return;
        const off = offsetFromCentre();
        const far = window.innerHeight * 0.45;
        if (off < -far && current !== count - 1) setActive(count - 1);
        else if (off > far && current !== 0) setActive(0);
      },
      { passive: true, signal },
    );

    // Clicking a name shows that entry and settles the section in the middle.
    names.forEach((btn, i) => {
      btn.addEventListener(
        "click",
        () => {
          if (!desktop.matches) return;
          setActive(i);
          lastStep = performance.now();
          centreSection(true);
        },
        { signal },
      );
    });

    return () => {
      controller.abort();
      // Return to the initial (first entry) state so a StrictMode remount starts clean.
      setActive(0);
    };
  }, [frameRef, showcaseRef]);
}
