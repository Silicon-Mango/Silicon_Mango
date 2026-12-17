/*
 * Behaviour of the puzzle gateway, ported from the "NGO Ecosystem Puzzle Gateway Controller" script
 * in the legacy index.html (everything after its session bypass check):
 *   - drag the Silicon Mango piece (pointer events, clamped to the board, "near" highlight within
 *     105 units, snap when released within 95) or click the "Drop Here" target to glide it in
 *   - on snap: ease-out glide, lock sound + chord (Web Audio), energized state, and 1.8s later
 *     unlock the website
 *   - unlocking plays the light-sweep reveal: an amber band crosses the board, then the overlay
 *     dissolves top to bottom (hidden after 1750ms) while <body class="puzzle-revealing"> fades the
 *     hero video and text in beneath it
 *   - skip button and overlay logo unlock immediately with the same reveal
 *   - unlocking stores sessionStorage sm_puzzle_solved=true and plays the hero video, which is
 *     paused while the puzzle is shown
 *   - changing the hash to #puzzle clears the flag and reloads the page
 *
 * Per-frame work (the piece's transform while dragging/gliding) stays imperative on the SVG
 * element, as in legacy; everything the markup shows (classes, texts, hidden parts, burst) is React
 * state. State the legacy script changed synchronously is committed with flushSync so it lands in
 * the same task and frame (e.g. <body class="puzzle-active"> goes away exactly when legacy removed
 * it).
 */
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { S, START_X, START_Y, TARGET_X, TARGET_Y, VB_H, VB_W } from "./geometry";

export const SOLVED_KEY = "sm_puzzle_solved";
const REVEAL_CLASS = "puzzle-revealing";

/** Warm "energize" sound: a precision lock click followed by a harmonic chord swell. */
function playEnergizeAudio(audio) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audio.ctx) audio.ctx = new AudioContext();
    const ctx = audio.ctx;
    if (ctx.state === "suspended") ctx.resume();

    const now = ctx.currentTime;

    // Precision lock click
    const lockOsc = ctx.createOscillator();
    const lockGain = ctx.createGain();
    lockOsc.type = "triangle";
    lockOsc.frequency.setValueAtTime(150, now);
    lockOsc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
    lockGain.gain.setValueAtTime(0.35, now);
    lockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    lockOsc.connect(lockGain);
    lockGain.connect(ctx.destination);
    lockOsc.start(now);
    lockOsc.stop(now + 0.1);

    // Warm harmonic chord swell
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + 0.18 + idx * 0.1;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.12, t0 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.0);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 1.05);
    });
  } catch {
    // Audio is decoration only
  }
}

/**
 * @param {boolean} enabled false for returning visitors (overlay bypassed): nothing is set up.
 * @returns refs for the interactive elements (skipRef, logoRef, svgRef, targetRef, draggerRef)
 *   plus the view state PuzzleOverlay renders:
 *   dragger   "idle" | "hold" | "snapped" | "lit" (class of the Silicon Mango piece)
 *   near      piece is close to the target
 *   moved     piece has been picked up at least once (hint arrow hidden for good)
 *   energized puzzle solved (overlay lit, target hidden, board glow, new subhead)
 *   unlocked  website unlocked (overlay fading out, body scroll released)
 *   hidden    overlay fade finished (display: none)
 */
export function usePuzzle(enabled) {
  const skipRef = useRef(null);
  const logoRef = useRef(null);
  const svgRef = useRef(null);
  const targetRef = useRef(null);
  const draggerRef = useRef(null);
  const [dragger, setDragger] = useState("idle");
  const [near, setNear] = useState(false);
  const [moved, setMoved] = useState(false);
  const [energized, setEnergized] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    const skipBtn = skipRef.current;
    const logoLink = logoRef.current;
    const svgEl = svgRef.current;
    const targetGroupEl = targetRef.current;
    const draggerGroupEl = draggerRef.current;

    const listeners = new AbortController();
    const { signal } = listeners;
    const timers = new Set();
    const audio = { ctx: null };
    let frame = 0;

    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };

    const state = {
      dragging: false,
      dragX: START_X,
      dragY: START_Y,
      offsetX: 0,
      offsetY: 0,
      snapped: false,
      unlocked: false,
    };

    const heroVideo = () => document.querySelector(".hero-bg-video");

    function unlockWebsite() {
      if (state.unlocked) return;
      state.unlocked = true;

      try {
        sessionStorage.setItem(SOLVED_KEY, "true");
      } catch {
        // Storage unavailable (private mode): the puzzle simply shows again next time
      }

      document.body.classList.add(REVEAL_CLASS);
      flushSync(() => setUnlocked(true));
      heroVideo()
        ?.play()
        .catch(() => {});

      later(() => {
        flushSync(() => setHidden(true));
        window.dispatchEvent(new Event("scroll")); // let the header re-check what's behind it
      }, 1750);
      // Page reveal animations finish by ~2.4s; drop the class so they never replay
      later(() => document.body.classList.remove(REVEAL_CLASS), 2700);
    }

    // Pause hero video while puzzle is in progress to conserve resources
    heroVideo()?.pause();

    const onUnlockClick = (e) => {
      e.preventDefault();
      unlockWebsite();
    };
    skipBtn.addEventListener("click", onUnlockClick, { signal });
    logoLink.addEventListener("click", onUnlockClick, { signal });

    window.addEventListener(
      "hashchange",
      () => {
        if (window.location.hash === "#puzzle") {
          try {
            sessionStorage.removeItem(SOLVED_KEY);
          } catch {
            // Storage unavailable: nothing to clear
          }
          window.location.reload();
        }
      },
      { signal },
    );

    // Board rect is measured once per drag (not on every move) to avoid layout thrash on phones
    let rect = null;
    let pending = null;
    let moveFrame = 0;

    function toSvgCoords(clientX, clientY) {
      const r = rect || svgEl.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return { x: 0, y: 0 };
      return {
        x: (clientX - r.left) * (VB_W / r.width),
        y: (clientY - r.top) * (VB_H / r.height),
      };
    }

    function updateDraggerTransform(x, y) {
      draggerGroupEl.setAttribute("transform", `translate(${x} ${y})`);
    }

    function animateGlideToTarget(durationMs, onComplete) {
      const fromX = state.dragX;
      const fromY = state.dragY;
      const startTime = performance.now();

      function step(now) {
        const t = Math.min(1, (now - startTime) / durationMs);
        const ease = 1 - Math.pow(1 - t, 3);
        const cx = fromX + (TARGET_X - fromX) * ease;
        const cy = fromY + (TARGET_Y - fromY) * ease;
        state.dragX = cx;
        state.dragY = cy;
        updateDraggerTransform(cx, cy);
        if (t < 1) {
          frame = requestAnimationFrame(step);
        } else {
          frame = 0;
          onComplete();
        }
      }
      frame = requestAnimationFrame(step);
    }

    function snapAndEnergize(glideMs) {
      if (state.snapped) return;
      state.dragging = false;
      state.snapped = true;

      setNear(false);
      setMoved(true);
      setDragger("snapped");

      animateGlideToTarget(glideMs, () => {
        updateDraggerTransform(TARGET_X, TARGET_Y);
        playEnergizeAudio(audio);
        flushSync(() => {
          setEnergized(true);
          setDragger("lit");
        });

        // Let the energized board glow for a moment, then reveal the landing page
        later(unlockWebsite, 1800);
      });
    }

    function startDrag(e) {
      if (state.snapped) return;
      rect = svgEl.getBoundingClientRect();
      const p = toSvgCoords(e.clientX, e.clientY);
      state.dragging = true;
      state.offsetX = p.x - state.dragX;
      state.offsetY = p.y - state.dragY;

      setDragger("hold");
      setMoved(true);
      try {
        draggerGroupEl.setPointerCapture(e.pointerId);
      } catch {
        // Pointer already gone: window listeners still track the drag
      }
      e.preventDefault();
      e.stopPropagation();
    }

    function onMove(e) {
      if (!state.dragging) return;
      pending = { x: e.clientX, y: e.clientY };
      if (!moveFrame) {
        // Apply at most one transform per display frame, using the latest pointer position
        moveFrame = requestAnimationFrame(applyMove);
      }
      if (e.cancelable) e.preventDefault();
    }

    function applyMove() {
      moveFrame = 0;
      if (!state.dragging || !pending) return;
      const p = toSvgCoords(pending.x, pending.y);
      const nx = Math.max(-20, Math.min(VB_W - S + 20, p.x - state.offsetX));
      const ny = Math.max(-20, Math.min(VB_H - S + 15, p.y - state.offsetY));

      state.dragX = nx;
      state.dragY = ny;
      updateDraggerTransform(nx, ny);
      setNear(Math.hypot(nx - TARGET_X, ny - TARGET_Y) < 105);
    }

    function onUp(e) {
      if (!state.dragging) return;
      if (pending) applyMove();
      pending = null;
      cancelAnimationFrame(moveFrame);
      moveFrame = 0;
      state.dragging = false;
      try {
        draggerGroupEl.releasePointerCapture(e.pointerId);
      } catch {
        // Capture already released
      }

      if (Math.hypot(state.dragX - TARGET_X, state.dragY - TARGET_Y) < 95) {
        snapAndEnergize(120);
      } else {
        setNear(false);
        setDragger("idle");
      }
    }

    draggerGroupEl.addEventListener("pointerdown", startDrag, { signal });
    window.addEventListener("pointermove", onMove, { passive: false, signal });
    window.addEventListener("pointerup", onUp, { signal });
    window.addEventListener("pointercancel", onUp, { signal });
    targetGroupEl.addEventListener("click", () => snapAndEnergize(380), { signal });

    return () => {
      listeners.abort();
      timers.forEach(clearTimeout);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(moveFrame);
      audio.ctx?.close();
      document.body.classList.remove(REVEAL_CLASS);
    };
  }, [enabled]);

  return {
    skipRef,
    logoRef,
    svgRef,
    targetRef,
    draggerRef,
    dragger,
    near,
    moved,
    energized,
    unlocked,
    hidden,
  };
}
