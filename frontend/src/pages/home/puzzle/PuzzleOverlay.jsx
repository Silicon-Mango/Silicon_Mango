/*
 * Puzzle intro overlay. Classes, styles, texts and SVG content of the interactive elements are
 * driven by usePuzzle() state (see PuzzlePieces.jsx).
 */
import { DRAGGER_PATH } from "./geometry";
import { DepartmentPieces, PlasmaTrails } from "./PuzzlePieces";

const hiddenStyle = { display: "none" };

/**
 * Decorative backdrop: deep navy with glowing blue sweeps (left) and amber sweeps (bottom-right).
 * The portrait variant redraws the same sweeps for tall screens, where cropping the landscape
 * drawing would leave only its empty middle.
 */
function PuzzleBackdrop({ portrait = false }) {
  // Each copy needs its own gradient ids: the hidden copy's defs would not paint in every browser
  const id = (name) => `${portrait ? "pbP" : "pbL"}${name}`;
  const ref = (name) => `url(#${id(name)})`;
  return (
    <svg
      className={portrait ? "puzzle-bg puzzle-bg--portrait" : "puzzle-bg puzzle-bg--landscape"}
      viewBox={portrait ? "0 0 900 1600" : "0 0 1600 900"}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id("BlueSheet")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d4f8f" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0b1a33" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("BlueEdge")} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.1" />
          <stop offset="55%" stopColor="#60a5fa" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={id("BlueLow")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("AmberEdge")} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fdba74" stopOpacity="0" />
          <stop offset="45%" stopColor="#fdba74" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={id("AmberSheet")} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.38" />
          <stop offset="60%" stopColor="#7c2d12" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("AmberGlow")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#ea580c" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("BlueGlow")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <filter id={id("Soft")} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {portrait ? (
        <>
          {/* Top-left blue sheet with a lit edge */}
          <ellipse cx="120" cy="160" rx="520" ry="420" fill={ref("BlueGlow")} />
          <path d="M0 0 H720 C580 270 320 400 0 500 Z" fill={ref("BlueSheet")} />
          <path
            d="M720 0 C580 270 320 400 0 500"
            fill="none"
            stroke={ref("BlueEdge")}
            strokeWidth="6"
            filter={ref("Soft")}
          />
          <path
            d="M720 0 C580 270 320 400 0 500"
            fill="none"
            stroke={ref("BlueEdge")}
            strokeWidth="1.4"
          />

          {/* Bottom-right amber sweeps */}
          <ellipse cx="860" cy="1440" rx="420" ry="320" fill={ref("AmberGlow")} />
          <path d="M900 1180 C780 1330 660 1470 560 1600 H900 Z" fill={ref("AmberSheet")} />
          <path
            d="M900 860 C760 1080 600 1360 360 1600"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="1.2"
          />
          <path
            d="M900 1020 C780 1200 650 1420 460 1600"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="1"
          />
          <path
            d="M900 1180 C780 1330 660 1470 560 1600"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="5"
            filter={ref("Soft")}
          />
          <path
            d="M900 1180 C780 1330 660 1470 560 1600"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="1.4"
          />
        </>
      ) : (
        <>
          {/* Top-left blue sheet with a lit edge */}
          <ellipse cx="160" cy="120" rx="520" ry="320" fill={ref("BlueGlow")} />
          <path d="M0 0 H640 C500 170 270 250 0 330 Z" fill={ref("BlueSheet")} />
          <path
            d="M640 0 C500 170 270 250 0 330"
            fill="none"
            stroke={ref("BlueEdge")}
            strokeWidth="6"
            filter={ref("Soft")}
          />
          <path
            d="M640 0 C500 170 270 250 0 330"
            fill="none"
            stroke={ref("BlueEdge")}
            strokeWidth="1.4"
          />

          {/* Bottom-left blue sweep */}
          <path d="M0 668 C220 640 400 720 520 900 H0 Z" fill="#0f2a52" fillOpacity="0.35" />
          <path
            d="M0 668 C220 640 400 720 520 900"
            fill="none"
            stroke={ref("BlueLow")}
            strokeWidth="1.2"
          />

          {/* Bottom-right amber sweeps */}
          <ellipse cx="1560" cy="800" rx="420" ry="260" fill={ref("AmberGlow")} />
          <path d="M1600 560 C1430 680 1270 800 1080 900 H1600 Z" fill={ref("AmberSheet")} />
          <path
            d="M1600 300 C1440 470 1290 720 960 900"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="1.2"
          />
          <path
            d="M1600 420 C1460 560 1320 760 1060 900"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="1"
          />
          <path
            d="M1600 560 C1430 680 1270 800 1080 900"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="5"
            filter={ref("Soft")}
          />
          <path
            d="M1600 560 C1430 680 1270 800 1080 900"
            fill="none"
            stroke={ref("AmberEdge")}
            strokeWidth="1.4"
          />
        </>
      )}
    </svg>
  );
}

export default function PuzzleOverlay({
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
}) {
  const overlayClass = [energized && "lit", unlocked && "puzzle-dismissed"]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      id="puzzleOverlay"
      className={overlayClass || undefined}
      style={hidden ? hiddenStyle : undefined}
      data-lenis-prevent=""
      role="dialog"
      aria-modal="true"
      aria-label="NGO Ecosystem Interactive Puzzle Gateway"
    >
      {/* Landscape layout for wide screens, portrait layout for phones; CSS shows one */}
      <PuzzleBackdrop />
      <PuzzleBackdrop portrait />
      {/* Skip to website option for accessibility & returning visitors */}
      <button
        id="skipPuzzleBtn"
        className="puzzle-skip-btn"
        type="button"
        aria-label="Skip to main website"
        ref={skipRef}
      >
        {" "}
        Skip to website →{" "}
      </button>{" "}
      {/* Top Header: Silicon Mango Brand + Puzzle Title */}
      <div className="top-header">
        <div className="brand-bar">
          <a className="navbar-brand" href="#main" id="puzzleLogoLink" ref={logoRef}>
            {" "}
            <img src="/images/logo 1.png" alt="Silicon Mango Logo" className="logo-h" />{" "}
            <div className="brand-text-wrapper">
              <span className="head-text">Silicon Mango</span>{" "}
              <span className="brand-tagline">
                10x Better <span className="tagline-pipe">|</span> 10x Cheaper
              </span>
            </div>
          </a>
        </div>
        <header className="header-wrap">
          <h1 className="headline" id="puzzleHeadline">
            NGO ECOSYSTEM PUZZLE
          </h1>
          <p className="subhead" id="puzzleSubhead">
            {energized
              ? "Every department connected and amplified — powered by Silicon Mango."
              : "Eight departments operating in silos. Place the missing piece to unify and energize the ecosystem."}
          </p>
        </header>
      </div>
      {/* Center Stage: Responsive Single-Screen Jigsaw Puzzle */}
      <div className={energized ? "svg-wrap energized" : "svg-wrap"} id="puzzleSvgWrap">
        <svg
          id="puzzleSvg"
          ref={svgRef}
          className="canvas"
          viewBox="0 0 600 760"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="NGO Ecosystem Puzzle: drag the Silicon Mango piece into the bottom-right corner to energize all departments"
        >
          <defs>
            {/* Glass tile surface: lighter at the top, fading down */}
            <linearGradient id="pcGlass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.23" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.11" />
            </linearGradient>
            {/* Edge highlight: light catches the top-left rim, fades toward bottom-right */}
            <linearGradient id="pcEdge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c7d8ff" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#a9c1f5" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#a9c1f5" stopOpacity="0.24" />
            </linearGradient>
            {/* Soft amber band for the light sweep that plays as the website opens */}
            <linearGradient id="pcSweep" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0" />
              <stop offset="50%" stopColor="#fef3c7" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </linearGradient>
            <clipPath id="pcBoardClip">
              <rect x="30" y="10" width="540" height="540" />
            </clipPath>
            <linearGradient id="pcMango" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3a2708" />
              <stop offset="100%" stopColor="#1a1103" />
            </linearGradient>
          </defs>
          {/* Glow around the board's outer edge, shown once the puzzle is complete */}
          <rect className="board-halo" x="31" y="11" width="538" height="538" />
          <rect className="board-edge" x="32" y="12" width="536" height="536" />
          {/* 8 Fixed NGO Department Jigsaw Pieces */}
          <g className="grid" id="gridGroup">
            <DepartmentPieces />
          </g>
          {/* Target Silhouette in Bottom-Right Corner (Row 2, Col 2) */}
          <g
            className={near ? "pc target near" : "pc target"}
            id="targetGroup"
            transform="translate(390 370)"
            style={energized ? hiddenStyle : undefined}
            ref={targetRef}
          >
            <path className="fill" id="targetPath" d={DRAGGER_PATH} />
            <text className="target-label" x="90" y="90">
              Drop Here
            </text>
          </g>
          {/* Detached 9th Jigsaw Piece: Silicon Mango */}
          {/* transform is updated imperatively while dragging (usePuzzle) */}
          <g
            className={`pc dragger ${dragger}`}
            id="draggerGroup"
            transform="translate(210 572)"
            ref={draggerRef}
          >
            <path className="fill" id="draggerFill" d={DRAGGER_PATH} />
            <circle className="logo-chip" cx="90" cy="64" r="31" />
            {/* Official Silicon Mango Logo inside the Puzzle Piece */}
            <image
              className="sm-logo-img"
              href="/images/logo 1.png"
              x="66"
              y="40"
              width="48"
              height="48"
              preserveAspectRatio="xMidYMid meet"
            />
            <text className="label" x="90" y="116">
              Silicon Mango
            </text>
          </g>
          {/* Hint arrow: curves up from beside the piece to the empty corner */}
          <g className="prompt-arrow" style={moved ? hiddenStyle : undefined} pointerEvents="none">
            <path
              className="arrow-body"
              pathLength="1"
              d="M398 700 C440 700 485 690 478 662 C470 640 440 652 452 674 C462 694 505 700 530 680 C556 660 545 605 500 578"
            />
            <path className="arrow-head" pathLength="1" d="M510 596 L500 578 L520 578" />
          </g>
          {/* Light sweep across the completed board (plays on unlock) */}
          <g className="board-sweep" clipPath="url(#pcBoardClip)" pointerEvents="none">
            <g transform="skewX(-18)">
              <rect
                className="board-sweep-band"
                x="-260"
                y="-40"
                width="220"
                height="640"
                fill="url(#pcSweep)"
              />
            </g>
          </g>
          {/* Top-Level Unobstructed Yellow Energy Plasma Conduits Layer */}
          <g id="plasmaTrailsGroup" pointerEvents="none">
            <PlasmaTrails />
          </g>
        </svg>
      </div>
      {/* Compact Footer */}
      <footer className="footer-wrap">
        <p className="prompt" id="puzzlePromptText">
          <span className="sr-only">
            Drag the Silicon Mango piece into the missing corner to complete the ecosystem.
          </span>
        </p>
        <div className="redirect-status" id="puzzleRedirectStatus">
          <span className="pulse-ring" />{" "}
          <span>Ecosystem Energized — Unlocking Silicon Mango…</span>
        </div>
      </footer>
    </div>
  );
}
