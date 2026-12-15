/*
 * SVG content the legacy puzzle script injected with innerHTML (index.html, "NGO Ecosystem Puzzle
 * Gateway Controller"): DEPT_ICONS, initGrid() (#gridGroup and #plasmaTrailsGroup) and
 * triggerPlasmaBurstSVG() (#plasmaWaveLayer). Same elements and attributes, written as JSX.
 */
import { DRAGGER_PATH, PIECES, TARGET_X, TARGET_Y } from "./geometry";

/* 8 Department Icons */
const DEPT_ICONS = {
  HR: (
    <>
      <circle cx="-5" cy="-7" r="4.5" />
      <path d="M -14 10 C -14 3, -10 -1, -5 -1 C 0 -1, 4 3, 4 10" />
      <circle cx="7" cy="-5" r="3.5" />
      <path d="M 3 10 C 3 4.5, 6 1, 10 1 C 13.5 1, 16 4, 16 10" />
    </>
  ),
  Fundraising: (
    <>
      <path d="M 0 -4 C -3 -9, -10 -9, -10 -3 C -10 2, 0 8, 0 11 C 0 8, 10 2, 10 -3 C 10 -9, 3 -9, 0 -4 Z" />
      <path d="M -15 13 L 15 13" />
    </>
  ),
  Programs: (
    <>
      <polygon points="0,-13 15,-5 0,3 -15,-5" />
      <polyline points="-15,2 0,10 15,2" />
      <polyline points="-15,9 0,17 15,9" />
    </>
  ),
  "M&E": (
    <>
      <path d="M -14 12 L 14 12" />
      <path d="M -10 12 L -10 3 M -3 12 L -3 -3 M 4 12 L 4 1 M 11 12 L 11 -8" />
      <polyline points="-11,-2 -3,-9 4,-5 12,-14" />
    </>
  ),
  Finance: (
    <>
      <polygon points="0,-14 14,-8 14,2 0,15 -14,2 -14,-8" />
      <path d="M -4 -5 L 5 -5 M -4 0 L 4 0 M -2 -5 C 2 -5, 2 0, -2 0 L 4 7" />
    </>
  ),
  Communications: (
    <>
      <circle className="icon-fill" cx="0" cy="0" r="2.5" />
      <path d="M -6 -6 A 8.5 8.5 0 0 1 6 -6" />
      <path d="M 6 6 A 8.5 8.5 0 0 1 -6 6" />
      <path d="M -11 -11 A 15.5 15.5 0 0 1 11 -11" />
      <path d="M 11 11 A 15.5 15.5 0 0 1 -11 11" />
    </>
  ),
  Implementation: (
    <>
      <circle cx="0" cy="0" r="6" />
      <path d="M 0 -13 L 0 -9 M 0 9 L 0 13 M -13 0 L -9 0 M 9 0 L 13 0 M -9.2 -9.2 L -6.4 -6.4 M 6.4 6.4 L 9.2 9.2 M 9.2 -9.2 L 6.4 -6.4 M -6.4 6.4 L -9.2 9.2" />
    </>
  ),
  Admin: (
    <>
      <path d="M -13 -8 L -8 -8 M -2 -8 L 13 -8" />
      <path d="M -13 0 L 3 0 M 9 0 L 13 0" />
      <path d="M -13 8 L -5 8 M 1 8 L 13 8" />
      <circle cx="-5" cy="-8" r="2.8" />
      <circle cx="6" cy="0" r="2.8" />
      <circle cx="-2" cy="8" r="2.8" />
    </>
  ),
};

const delayStyle = (delay) => ({ "--delay": `${delay}ms` });

/** Contents of #gridGroup: the 8 fixed NGO department pieces. */
export function DepartmentPieces() {
  return PIECES.map((p) => (
    <g
      key={p.name}
      className="pc"
      transform={`translate(${p.x} ${p.y})`}
      style={delayStyle(p.delay)}
    >
      <path className="fill" d={p.path} />
      <g className="dept-icon" transform="translate(90, 68)">
        {DEPT_ICONS[p.name]}
      </g>
      <text className="label" x="90" y="116">
        {p.name}
      </text>
    </g>
  ));
}

function PlasmaUnit({ x, y, delay, path }) {
  return (
    <g className="plasma-unit" transform={`translate(${x} ${y})`} style={delayStyle(delay)}>
      <path className="plasma-glow" d={path} />
      <path className="trail" d={path} />
      <path className="plasma-sustained" d={path} />
    </g>
  );
}

/** Contents of #plasmaTrailsGroup: one plasma outline per piece, the Silicon Mango corner last. */
export function PlasmaTrails() {
  return (
    <>
      {PIECES.map((p) => (
        <PlasmaUnit key={p.name} x={p.x} y={p.y} delay={p.delay} path={p.path} />
      ))}
      <PlasmaUnit x={TARGET_X} y={TARGET_Y} delay={0} path={DRAGGER_PATH} />
    </>
  );
}

/** Contents of #plasmaWaveLayer once the ecosystem is energized: two expanding plasma waves. */
export function PlasmaBurst() {
  return (
    <>
      <circle cx="480" cy="460" r="40" fill="url(#corePlasma)">
        <animate attributeName="r" from="20" to="350" dur="1.5s" fill="freeze" />
        <animate
          attributeName="opacity"
          values="0;1;0.22"
          keyTimes="0;0.32;1"
          dur="1.5s"
          fill="freeze"
        />
      </circle>
      <circle cx="300" cy="280" r="40" fill="url(#plasma)">
        <animate attributeName="r" from="40" to="440" dur="2.0s" begin="0.18s" fill="freeze" />
        <animate
          attributeName="opacity"
          values="0;0.92;0.18"
          keyTimes="0;0.38;1"
          dur="2.0s"
          begin="0.18s"
          fill="freeze"
        />
      </circle>
    </>
  );
}
