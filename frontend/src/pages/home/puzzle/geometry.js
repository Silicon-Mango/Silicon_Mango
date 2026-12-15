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

/** SVG path of a jigsaw piece with the given edges (legacy piecePath(), same output string). */
export function piecePath(edges) {
  const r = 20;
  const p = (S - 2 * r) / 2; // 70
  const t = 2 * r; // 40
  let d = "M 0 0 ";
  if (edges.top === 0) d += "h " + S + " ";
  else {
    const sw = edges.top > 0 ? 0 : 1;
    d += "h " + p + " a " + r + " " + r + " 0 0 " + sw + " " + t + " 0 h " + p + " ";
  }
  if (edges.right === 0) d += "v " + S + " ";
  else {
    const sw = edges.right > 0 ? 0 : 1;
    d += "v " + p + " a " + r + " " + r + " 0 0 " + sw + " 0 " + t + " v " + p + " ";
  }
  if (edges.bottom === 0) d += "h " + -S + " ";
  else {
    const sw = edges.bottom > 0 ? 0 : 1;
    d += "h " + -p + " a " + r + " " + r + " 0 0 " + sw + " " + -t + " 0 h " + -p + " ";
  }
  if (edges.left === 0) d += "v " + -S + " ";
  else {
    const sw = edges.left > 0 ? 0 : 1;
    d += "v " + -p + " a " + r + " " + r + " 0 0 " + sw + " 0 " + -t + " v " + -p + " ";
  }
  d += "Z";
  return d;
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
