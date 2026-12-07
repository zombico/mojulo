/**
 * A TOWN'S PLACES — where a geotown level walked down its main street (`geotown.route: 'main'`, geotown/route.js) holds
 * its fights (tasks.js: `goal.tasks: [{ fight, at: '<place>' }]`), as a building's rooms hold them. Each place is a box
 * on the town's ground, the way the walk comes in by and the way on, and the lines its fight seals while it stands: a
 * street's two ends across its whole width (its sides are the houses' fronts), a square's every open edge. A doorway is
 * sealed by one seal; a street's end is a row of them.
 *
 *   TOWN_PLACES        id → what it is: head (the main street's head, where the walk comes in), street (the main street
 *                      past its middle), square (the square before its church, where the walk ends)
 *   townPlan(manifest) → { rooms: [{ id, x, y, w, d, h, z0, seals: [{ at, back }] }], doors: Map(id → [{ id, at, into? }]),
 *                      links: [], plot: null, findings: [] }: the places as a building's plan gives its rooms (tasks.js
 *                      layTasks reads either), each in the order walked; a town with no main street walked has none
 *
 * Metres, the town's frame (x east, y north, z up). Pure.
 */
import { designGeotown } from '../geotown/design.js';
import { mainStreet } from '../geotown/route.js';
import { TOWN_PLACES } from './task-read.js';

export { TOWN_PLACES };
/** how far a place reaches along its street past its width (m), the steps walked before the head's, the share of the street
 *  the street's place stands at, the room over a place (m: open sky), a seal's spacing along a line and how far in its
 *  walker is put back (m) */
const PAST = 4, HEAD_IN = 6, STREET_AT = 0.62, OPEN = 40, SEAL_EVERY = 2.4, SEAL_BACK = 1.6;
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;

// a line of seals from p to q, each a SEAL_EVERY apart, its walker put back toward `inward`
function sealLine(p, q, inward, z) {
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / SEAL_EVERY)), out = [];
  for (let i = 0; i <= n; i++) {
    const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n;
    out.push({ at: [r3(x), r3(y), r3(z)], back: [r3(x + inward[0] * SEAL_BACK), r3(y + inward[1] * SEAL_BACK), r3(z)] });
  }
  return out;
}

export function townPlan(manifest) {
  const findings = [], none = { rooms: [], doors: new Map(), links: [], plot: null, findings };
  if (manifest?.route !== 'main') { findings.push('a town holds fights where it is walked down its main street (geotown.route: \'main\')'); return none; }
  const d = designGeotown(manifest.geotown ?? {}, { seed: manifest.seed ?? 1 }), M = mainStreet(d);
  if (!M) { findings.push('the town has no main street to walk'); return none; }
  const { P, at, half } = M, S = d.land.S, W = 2 * half;
  const zAt = (x, y) => r3(S(x, y));
  // a place along the street, centred `c` along it: its box wall to wall, its ends sealed across it
  const along = (id, c) => {
    const L = W + PAST, s0 = c - L / 2, s1 = c + L / 2, [x0, y0] = P(s0, at - half), [x1, y1] = P(s1, at + half), z = zAt(...P(c, at));
    const box = { id, x: r3(Math.min(x0, x1)), y: r3(Math.min(y0, y1)), w: r3(Math.abs(x1 - x0)), d: r3(Math.abs(y1 - y0)), h: OPEN, z0: z };
    const inn = P(1, 0), back = P(-1, 0);
    const seals = [...sealLine(P(s0, at - half), P(s0, at + half), inn, z), ...sealLine(P(s1, at - half), P(s1, at + half), back, z)];
    return { box: { ...box, seals }, ways: [{ id: `${id}<`, at: P(s0, at), into: true }, { id: `${id}>`, at: P(s1, at) }] };
  };
  const Ls = M.s1 - M.a0, Lp = W + PAST;
  const headC = M.a0 + HEAD_IN + Lp / 2, streetC = Math.max(headC + Lp + 6, Math.min(M.a0 + Ls * STREET_AT, M.s1 - Lp / 2 - 2));
  const places = [along('head', headC)];
  if (streetC + Lp / 2 <= M.s1 + 1e-6) places.push(along('street', streetC));
  else findings.push(`the main street is ${Math.round(Ls)} m to its square: no room for the street's place past the head's`);
  // the square: its front piazza (the largest) and the main street before it, wall to wall (a square opens off its main
  // street, and its fight takes both), all its open edges sealed; come into along the street, the church its way on
  if (M.square) {
    const pz = d.surfaces.filter((s) => s.cls === 'piazza' && s.block === M.square.id).sort((a, b) => (b.rect[2] - b.rect[0]) * (b.rect[3] - b.rect[1]) - (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]))[0];
    if (pz) {
      const R0 = pz.rect, [x0, y0, x1, y1] = M.ew ? [R0[0], Math.min(R0[1], at - half), R0[2], Math.max(R0[3], at + half)] : [Math.min(R0[0], at - half), R0[1], Math.max(R0[2], at + half), R0[3]], c = [(x0 + x1) / 2, (y0 + y1) / 2], z = zAt(...c), clampTo = (p) => [Math.min(x1, Math.max(x0, p[0])), Math.min(y1, Math.max(y0, p[1]))];
      if (M.square.site.what?.fountain) findings.push('the square\'s fountain stands in its fight\'s ring');
      const inward = (p, q) => { const dx = c[0] - (p[0] + q[0]) / 2, dy = c[1] - (p[1] + q[1]) / 2, l = Math.hypot(dx, dy) || 1; return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy) || dy / l]; };
      const edges = [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]];
      const seals = edges.flatMap(([p, q]) => sealLine(p, q, inward(p, q), z));
      // (come into where the street crosses the box's near edge)
      const entry = M.ew ? [M.dir > 0 ? x0 : x1, at] : [at, M.dir > 0 ? y0 : y1], out = clampTo(M.door);
      // (the way on put on the box's edge nearest the door; the way in on the street's)
      const edgeOf = (p) => { const k = [p[1] - y0, x1 - p[0], y1 - p[1], p[0] - x0], i = k.indexOf(Math.min(...k)); return i === 0 ? [p[0], y0] : i === 1 ? [x1, p[1]] : i === 2 ? [p[0], y1] : [x0, p[1]]; };
      places.push({ box: { id: 'square', x: r3(x0), y: r3(y0), w: r3(x1 - x0), d: r3(y1 - y0), h: OPEN, z0: z, seals }, ways: [{ id: 'square<', at: edgeOf(entry), into: true }, { id: 'square>', at: edgeOf(out) }] });
    }
  } else findings.push('no square fronts the main street: the town has no square to fight in');
  return { rooms: places.map((p) => p.box), doors: new Map(places.map((p) => [p.box.id, p.ways.map((w) => ({ ...w, at: [r3(w.at[0]), r3(w.at[1])] }))])), links: [], plot: null, findings };
}
