/*
 * Hero carousel. Ports section 2 of the legacy services.js:
 *   - autoplay: the active tab's progress bar fills (CSS, --slide-ms) and the slide advances when it
 *     ends; off for reduced motion and touch-only devices
 *   - holds (focus inside, carousel off screen, finger down + 3 s) pause the bar without ending
 *     autoplay; any deliberate navigation (tab, arrows, keys, swipe, #hash) ends autoplay, the pause
 *     button toggles it
 *   - tabs keyboard: Arrow Left / Right, Home, End
 *   - touch: a clear horizontal swipe over the slide goes to the previous / next slide
 *   - deep links: #mission, #partnership, #full-spectrum select a slide on load (and stop autoplay)
 *     and on `hashchange` (then the hero scrolls into view)
 *   - every visible change dispatches `svc:slidechange` ({ detail: { slide } }) on #svcHeroCarousel,
 *     which the motion layer uses to play the slide entrance
 *
 * Slide / tab / button state is React state; the hook returns the props ServicesHero renders.
 */
import { useCallback, useEffect, useReducer, useRef } from "react";
import { useLocation } from "react-router";

const SLIDE_IDS = ["mission", "partnership", "full-spectrum"];
const COUNT = SLIDE_IDS.length;
const TOUCH_HOLD_MS = 3000;

const wrap = (index) => (index + COUNT) % COUNT;
const slideFromHash = (hash) => (hash ? SLIDE_IDS.indexOf(hash.slice(1)) : -1);

function init(hash) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // No autoplay on touch-only devices, so the slide does not change mid-read.
  const touchOnly = window.matchMedia("(hover: none)").matches;
  const linked = slideFromHash(hash);
  return {
    current: linked > 0 ? linked : 0,
    // A visitor who came for a specific slide gets to read it.
    userPaused: reduceMotion || touchOnly || linked > 0,
    holds: { focus: false, offscreen: false, touch: false }, // hovering does not hold the slideshow
  };
}

function reducer(state, action) {
  switch (action.type) {
    // A slide the visitor picks stays put: any deliberate navigation ends autoplay.
    case "goTo": {
      const current = wrap(action.index);
      if (current === state.current && state.userPaused) return state;
      return { ...state, current, userPaused: true };
    }
    case "advance":
      return state.userPaused ? state : { ...state, current: wrap(state.current + 1) };
    case "togglePause":
      return { ...state, userPaused: !state.userPaused };
    case "hold":
      if (state.holds[action.hold] === action.value) return state;
      return { ...state, holds: { ...state.holds, [action.hold]: action.value } };
    default:
      return state;
  }
}

export function useHeroCarousel() {
  const { hash } = useLocation();
  const [state, dispatch] = useReducer(reducer, hash, init);
  const { current, userPaused, holds } = state;
  const carouselRef = useRef(null);
  const announced = useRef(current);
  const swipe = useRef(null);
  const touchRelease = useRef(0);

  const goTo = useCallback((index) => dispatch({ type: "goTo", index }), []);
  const hold = (name, value) => dispatch({ type: "hold", hold: name, value });

  // Tell the motion layer which slide just became visible.
  useEffect(() => {
    if (announced.current === current) return;
    announced.current = current;
    const carousel = carouselRef.current;
    const slide = carousel.querySelectorAll(".svc-slide")[current];
    carousel.dispatchEvent(new CustomEvent("svc:slidechange", { detail: { slide } }));
  }, [current]);

  // Hold while the carousel is off screen.
  useEffect(() => {
    const carousel = carouselRef.current;
    if (!("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      dispatch({ type: "hold", hold: "offscreen", value: !entries[0].isIntersecting });
    });
    io.observe(carousel);
    return () => io.disconnect();
  }, []);

  // Each slide has its own address (#mission, #partnership, #full-spectrum).
  useEffect(() => {
    const onHashChange = () => {
      const i = slideFromHash(window.location.hash);
      if (i < 0) return;
      goTo(i);
      const carousel = carouselRef.current;
      const hero = carousel.closest(".svc-hero") || carousel;
      if (window.svcLenis) window.svcLenis.scrollTo(hero);
      else {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        hero.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [goTo]);

  useEffect(() => () => window.clearTimeout(touchRelease.current), []);

  // Touch: hold the timer while a finger is down (and a moment after), and treat a clear
  // horizontal swipe over the slide as previous / next.
  const releaseTouch = () => {
    window.clearTimeout(touchRelease.current);
    touchRelease.current = window.setTimeout(() => hold("touch", false), TOUCH_HOLD_MS);
  };

  const carouselProps = {
    ref: carouselRef,
    className: [
      "svc-container svc-carousel",
      !userPaused && "is-autoplay",
      (holds.focus || holds.offscreen || holds.touch) && "is-held",
    ]
      .filter(Boolean)
      .join(" "),
    onFocus: () => hold("focus", true),
    onBlur: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) hold("focus", false);
    },
    onTouchStart: (e) => {
      window.clearTimeout(touchRelease.current);
      hold("touch", true);
      const t = e.touches[0];
      const onSlide =
        e.touches.length === 1 &&
        e.target.closest &&
        e.target.closest(".svc-slide-copy, .svc-visual");
      swipe.current = onSlide ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e) => {
      releaseTouch();
      const start = swipe.current;
      if (!start) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      swipe.current = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(current + (dx < 0 ? 1 : -1));
    },
    onTouchCancel: () => {
      swipe.current = null;
      releaseTouch();
    },
  };

  const slideProps = (i) => {
    const active = i === current;
    return {
      className: active ? "svc-slide is-active" : "svc-slide",
      "aria-hidden": active ? undefined : "true",
      inert: !active,
    };
  };

  const onTabKeyDown = (e) => {
    const target =
      e.key === "ArrowRight"
        ? current + 1
        : e.key === "ArrowLeft"
          ? current - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? COUNT - 1
              : null;
    if (target === null) return;
    e.preventDefault();
    goTo(target);
    e.currentTarget.parentElement.querySelectorAll(".svc-tab")[wrap(target)].focus();
  };

  const tabProps = (i) => {
    const active = i === current;
    return {
      className: active ? "svc-tab is-active" : "svc-tab",
      "aria-selected": active ? "true" : "false",
      "aria-controls": SLIDE_IDS[i],
      tabIndex: active ? 0 : -1,
      onClick: () => goTo(i),
      onKeyDown: onTabKeyDown,
    };
  };

  // Advance when the active tab's progress bar finishes filling.
  const fillProps = (i) => ({
    onAnimationEnd: () => {
      if (i === current) dispatch({ type: "advance" });
    },
  });

  return {
    carouselProps,
    slideProps,
    tabProps,
    fillProps,
    pauseProps: {
      "aria-pressed": userPaused ? "true" : "false",
      "aria-label": userPaused ? "Play slideshow" : "Pause slideshow",
      onClick: () => dispatch({ type: "togglePause" }),
    },
    prevProps: { onClick: () => goTo(current - 1) },
    nextProps: { onClick: () => goTo(current + 1) },
  };
}
