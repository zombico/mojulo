/**
 * The BAR shell (the `dive-bar` kit, style/dive-bar.js): a city bar's room. Floor ≠ walls ≠ ceiling, with wood between:
 *
 *   floor     dark oak floorboards (bar:planks) run the room's long way
 *   walls     a raised-panel wainscot (bar:wainscot) on a skirting, capped by a chair rail; above it oxblood plaster
 *             (bar:plaster), and on the BACK wall (the bar's: the side the card names) old brick (bar:brick); on a tall
 *             wall a picture rail with a darker frieze over it; a crown moulding where the wall meets the ceiling; each
 *             doorway cased in the trim's dark wood
 *   ceiling   pressed tin (bar:tin), dark beams across the short span
 *
 * The room is lit by its dressing (bar-dress.js: the pendants, the neon), not by the shell: it returns no seats. Every
 * piece is placed from the room's box and its openings; nothing is random.
 */
import './bar-tiles.js';
import { P, panel, box, wallBox, onWall, solidSpans, openingU } from './geom.js';
import { wallFrameOf } from './lab.js';

const Z = [0, 0, 1];

/** One room of the bar: its faces into `out`. → { seats: [], bays: [], structure: { back, h } } */
export function barRoom(out, r, ri, kit, surf) {
  const B = kit.bar, h = r.h, W = B.wall, w = r.x1 - r.x0, d = r.y1 - r.y0;
  // ── the floor: boards the long way ──
  const fl = surf('floor', ri), alongX = w >= d;
  const boards = { ...fl, uvOf: (p) => (alongX ? [p[0] / fl.scale, p[1] / fl.scale] : [p[1] / fl.scale, p[0] / fl.scale]) };
  panel(out, [r.x0, r.y0, 0], [1, 0, 0], w, [0, 1, 0], d, Z, boards, fl.cell);
  // ── the ceiling: the tin, and the beams across the short span ──
  const tin = surf('ceiling', ri), beam = surf('beam');
  panel(out, [r.x0, r.y0, h], [1, 0, 0], w, [0, 1, 0], d, [0, 0, -1], { ...tin, uvOf: (p) => [p[0] / tin.scale, p[1] / tin.scale] }, tin.cell);
  const run = alongX ? w : d, n = Math.max(1, Math.round(run / B.beam.every)), bw = B.beam.w / 2, zb = h - B.beam.drop;
  for (let k = 1; k < n; k++) {
    const c = (alongX ? r.x0 : r.y0) + (run * k) / n;
    if (alongX) box(out, [c - bw, r.y0, zb], [c + bw, r.y1, h], beam, beam.cell, ['-y', '+y', '+z']);
    else box(out, [r.x0, c - bw, zb], [r.x1, c + bw, h], beam, beam.cell, ['-x', '+x', '+z']);
  }
  // ── the walls ──
  const sides = ['-y', '+x', '+y', '-x'].filter((s) => !r.open.includes(s));
  const wain = surf('wall', ri), trim = surf('trim'), plaster = surf('upper'), brick = surf('brick');
  const zw = W.wainscot.h, zr = zw + W.rail.h, zc = h - W.crown.h;
  // (a tall room's picture rail and its frieze, the plaster darker over the rail)
  const pic = W.picture && h >= W.picture.from ? W.picture : null, frieze = pic ? { ...plaster, tint: plaster.tint.map((v) => v * pic.frieze), group: 'stage:frieze' } : null;
  for (const s of sides) {
    const F = wallFrameOf(r, s), cuts = r.openings[s].map((op) => [...openingU(F, op), op.top]).sort((p, q) => p[0] - q[0]);
    const upper = s === W.back ? brick : plaster;
    // the solid runs: skirting, wainscot, rail, the upper wall, the crown
    for (const [a, b] of solidSpans(F.len, cuts.map(([c0, c1]) => [c0, c1]))) {
      wallBox(out, F, a, b, 0, W.skirt.h, W.wainscot.out + W.skirt.out, trim, trim.cell);
      wallBox(out, F, a, b, W.skirt.h, zw, W.wainscot.out, { ...wain, uvOf: (p) => [((p[0] + p[1]) * (F.U[0] + F.U[1])) / wain.scale, p[2] / wain.scale] }, wain.cell);
      wallBox(out, F, a, b, zw, zr, W.rail.out, trim, trim.cell);
      if (!pic || s === W.back) panel(out, onWall(F, a, 0, zr), F.U, b - a, Z, zc - zr, F.N, upper, upper.cell);
      else {
        // (a tall wall: the plaster to the picture rail, the rail, the darker frieze over it)
        panel(out, onWall(F, a, 0, zr), F.U, b - a, Z, pic.z - zr, F.N, upper, upper.cell);
        wallBox(out, F, a, b, pic.z, pic.z + pic.h, pic.out, trim, trim.cell);
        panel(out, onWall(F, a, 0, pic.z + pic.h), F.U, b - a, Z, zc - pic.z - pic.h, F.N, frieze, frieze.cell);
      }
    }
    // over each opening the upper wall to the crown, and the opening cased in dark wood
    for (const [a, b, top] of cuts) {
      if (pic && s !== W.back && top < pic.z) {
        panel(out, onWall(F, a, 0, top), F.U, b - a, Z, pic.z - top, F.N, upper, upper.cell);
        wallBox(out, F, a, b, pic.z, pic.z + pic.h, pic.out, trim, trim.cell);
        panel(out, onWall(F, a, 0, pic.z + pic.h), F.U, b - a, Z, zc - pic.z - pic.h, F.N, frieze, frieze.cell);
      } else if (top < zc) panel(out, onWall(F, a, 0, top), F.U, b - a, Z, zc - top, F.N, upper, upper.cell);
      const cw = 0.1, co = 0.035;
      wallBox(out, F, a - cw, a, 0, top + cw, co, trim, trim.cell);
      wallBox(out, F, b, b + cw, 0, top + cw, co, trim, trim.cell);
      wallBox(out, F, a, b, top, top + cw, co, trim, trim.cell);
    }
    // the crown runs the whole wall, doorways or not
    wallBox(out, F, 0, F.len, zc, h, W.crown.out, trim, trim.cell, true);
  }
  return { seats: [], bays: [], structure: { back: W.back, h, ri } };
}

export const barPoint = (r, s, u, off, z) => P(onWall(wallFrameOf(r, s), u, off, z));
