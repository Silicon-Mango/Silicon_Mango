/*
 * Puzzle intro overlay. Classes, styles, texts and SVG content of the interactive elements are
 * driven by usePuzzle() state (see PuzzlePieces.jsx).
 */
import { DRAGGER_PATH } from "./geometry";
import { DepartmentPieces, PlasmaBurst, PlasmaTrails } from "./PuzzlePieces";

const hiddenStyle = { display: "none" };

export default function PuzzleOverlay({
  skipRef,
  logoRef,
  svgRef,
  targetRef,
  draggerRef,
  dragger,
  near,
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
            {/* Expanding Plasma Wavefronts */}
            <radialGradient id="plasma" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.92" />
              <stop offset="35%" stopColor="#fbbf24" stopOpacity="0.52" />
              <stop offset="72%" stopColor="#f59e0b" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="corePlasma" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="40%" stopColor="#fef08a" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Plasma Radial Wave Burst Layer (activated upon completion) */}
          <g id="plasmaWaveLayer" pointerEvents="none">
            {energized && <PlasmaBurst />}
          </g>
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
          {/* Top-Level Unobstructed Yellow Energy Plasma Conduits Layer */}
          <g id="plasmaTrailsGroup" pointerEvents="none">
            <PlasmaTrails />
          </g>
        </svg>
      </div>
      {/* Compact Footer */}
      <footer className="footer-wrap">
        <p className="prompt" id="puzzlePromptText">
          Drag the <span className="k">Silicon Mango</span> piece into the missing corner to
          complete the ecosystem.
        </p>
        <div className="redirect-status" id="puzzleRedirectStatus">
          <span className="pulse-ring" />{" "}
          <span>Ecosystem Energized — Unlocking Silicon Mango…</span>
        </div>
      </footer>
    </div>
  );
}
