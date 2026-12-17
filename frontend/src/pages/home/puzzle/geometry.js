/*
 * Puzzle board geometry, ported from the "NGO Ecosystem Puzzle Gateway Controller" script in the
 * legacy index.html (constants, DEFS and piecePath()). All values are in SVG viewBox units.
 */

export const S = 180; // piece size
export const GRID_X = 30;
export const GRID_Y = 10;
export const START_X = 210; // where the Silicon Mango piece starts
export const START_Y = 572;
export const TARGET_X = GRID_X + 2 * S; // 390, the empty bottom-right corner
export const TARGET_Y = GRID_Y + 2 * S; // 370
export const VB_W = 600;
export const VB_H = 760;

/** The 8 fixed department pieces. Edge: 0 = flat, +1 = knob (tab out), -1 = socket (blank). */
export const DEFS = [
  { row: 0, col: 0, name: "HR", edges: { top: 0, right: +1, bottom: +1, left: 0 } },
  { row: 0, col: 1, name: "Fundraising", edges: { top: 0, right: -1, bottom: +1, left: -1 } },
  { row: 0, col: 2, name: "Programs", edges: { top: 0, right: 0, bottom: -1, left: +1 } },
  { row: 1, col: 0, name: "M&E", edges: { top: -1, right: +1, bottom: +1, left: 0 } },
  { row: 1, col: 1, name: "Finance", edges: { top: -1, right: -1, bottom: -1, left: -1 } },
  { row: 1, col: 2, name: "Communications", edges: { top: +1, right: 0, bottom: +1, left: +1 } },
  { row: 2, col: 0, name: "Implementation", edges: { top: -1, right: -1, bottom: 0, left: 0 } },
  { row: 2, col: 1, name: "Admin", edges: { top: +1, right: +1, bottom: 0, left: +1 } },
];

const KNOB_R = 20; // knob/socket radius on the shared edge
const GAP = 3; // each piece is inset this much, so neighbours sit 2 * GAP apart
const CORNER = 0; // tile corner radius (0 = sharp square corners)

/*
 * Edge layout, walked clockwise: start corner, unit direction along the edge, outward normal.
 * The knob/socket circle is centred on the midpoint of the original (un-inset) edge, so a knob of
 * radius R - GAP and the neighbour's socket of radius R + GAP leave the same 2 * GAP seam.
 */
const EDGES = [
  { key: "top", mid: [S / 2, 0], u: [1, 0], n: [0, -1] },
  { key: "right", mid: [S, S / 2], u: [0, 1], n: [1, 0] },
  { key: "bottom", mid: [S / 2, S], u: [-1, 0], n: [0, 1] },
  { key: "left", mid: [0, S / 2], u: [0, -1], n: [-1, 0] },
];

const f = (v) => +v.toFixed(2);
const pt = (x, y) => `${f(x)} ${f(y)}`;

/**
 * SVG path of a jigsaw tile with the given edges: inset by GAP, corners rounded by CORNER.
 * Edge value: 0 = flat, -1 = tab bulging out, +1 = socket cut in (legacy sign convention).
 */
export function piecePath(edges) {
  const lo = GAP;
  const hi = S - GAP;
  // Clockwise corners of the inset square (top-left, top-right, bottom-right, bottom-left)
  const corners = [
    [lo, lo],
    [hi, lo],
    [hi, hi],
    [lo, hi],
  ];
  let d = `M ${pt(lo + CORNER, lo)} `;
  EDGES.forEach((e, i) => {
    const kind = edges[e.key];
    if (kind !== 0) {
      const tab = kind < 0;
      const R = tab ? KNOB_R - GAP : KNOB_R + GAP;
      const dx = Math.sqrt(R * R - GAP * GAP);
      // Edge line sits GAP inside the original edge
      const bx = e.mid[0] - e.n[0] * GAP;
      const by = e.mid[1] - e.n[1] * GAP;
      d += `L ${pt(bx - e.u[0] * dx, by - e.u[1] * dx)} `;
      d += `A ${R} ${R} 0 ${tab ? 1 : 0} ${tab ? 1 : 0} ${pt(bx + e.u[0] * dx, by + e.u[1] * dx)} `;
    }
    // Run to the next corner and round it
    const [cx, cy] = corners[(i + 1) % 4];
    const next = EDGES[(i + 1) % 4].u;
    d += `L ${pt(cx - e.u[0] * CORNER, cy - e.u[1] * CORNER)} `;
    if (CORNER > 0) d += `Q ${pt(cx, cy)} ${pt(cx + next[0] * CORNER, cy + next[1] * CORNER)} `;
  });
  return d + "Z";
}

/** Shape of the Silicon Mango piece, the drop-target silhouette and its plasma trail. */
export const DRAGGER_PATH = piecePath({ top: -1, right: 0, bottom: 0, left: -1 });

/** Department pieces with their position, path and energize stagger (distance from the target). */
export const PIECES = DEFS.map((d) => {
  const dr = d.row - 2;
  const dc = d.col - 2;
  return {
    name: d.name,
    x: GRID_X + d.col * S,
    y: GRID_Y + d.row * S,
    path: piecePath(d.edges),
    delay: Math.round(Math.sqrt(dr * dr + dc * dc) * 170),
  };
});
