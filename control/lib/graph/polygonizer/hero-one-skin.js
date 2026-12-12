/** hero-one-skin.js — the realistic hero's head as ONE SKIN (realistic laws 2): the relational head's field netted whole,
 * in place of the pieces hero-relational-head.js casts and lets down under one another (the cranium, the jaw, the
 * visage, the nose, the eyes), whose hand-overs read as seams, torn lids and patches on an engine's light.
 *
 *   the skin   the head's field, globes left out (head-relational.js `globes: false`) and ears left out (each its own
 *              part, as before), joined smoothly to the neck's column and cut off at the seam ring; netted along its
 *              surface (skin-net.js netSkin) at `cell`, made sound where the net pinches (a lid's margin, the lips'
 *              meeting), its rim set exactly on the neck's seam ring (each seam point a point of the skin, the rest on
 *              the ring's edges between them: no gap, no shell inside another), then QUADRIC-simplified to `faces`,
 *              the eyes, the nose and the mouth keeping more of them (`feature` × the planes' weight there)
 *   the lips   cut between the corners along the lips' line before the skin is simplified (the points on it set onto
 *              the line and held): the upper lip's points the head's, the lower's the jaw's, so the jaw bone parts them;
 *              each lip turned in `lipDepth` along the cut (the Mouth), and behind them a closed MOUTH bag
 *   the eyes   each globe its own closed part (`globeR`, `globeL`), rings about its gaze set on its field, the pupil's and
 *              the iris's edges on rings of their own (Pupil, Iris, Sclera): crisp at any count, seen through the
 *              opening the skin's lids leave
 *   the bind   the seam's points carry the neck's blend there; up the head they ease to { jaw, head } by the jaw's share
 *              (`jawW`: ahead of the ramus and under the lips' line), as the jaw's rings did
 *   the mouth  (realistic laws 12, `teeth`) behind the lips an open CUP in place of the bag (the bag, its front cut
 *              away), its inside facing in; in it the TEETH, the head's own dentition
 *              (head-relational.js DENTITION: each crown a tube along its vajra), the upper on the head bone and the
 *              lower on the jaw's, and the TONGUE on the jaw's: an open mouth shows teeth, not the bag's front; and
 *              the lips' corners bound half to the jaw (`lens`), so the mouth opens as an almond, not a box
 *
 * Every part is a layer-1 MESH part (station-loft.js meshPart): its points named, bound per point, shaded by the field's
 * own normals. Pure and deterministic: fixed loops, ties by index; no dice, no clock. */
import { netSkin, soundMesh, closeHoles, boundaryLoops, simplifyMesh, fieldNormals, untangle } from './skin-net.js';
import { mixW, four } from './body-relational-resample.js';
import { r6 } from './body-relational-vec.js';
import { smin } from './vajra.js';
import { HEAD_V } from './head-relational.js';
import * as DM from '../../util/dmath.js';

/** the one skin's density: the net's `cell` (m), how near two rim points on the seam ring are welded (`weld` m), the
 * faces it is simplified to, how much more the features keep (`feature` × the planes' weight within `reach` m of an eye,
 * the nose's tip and wings, the mouth), the lips' turn-in (`lipDepth` m back, easing to nothing over `lipEase` m at the
 * corners) and how far either side of their line the cut looks (`lipWindow` m), how far behind the stomion it reaches
 * (`mouthBack` m: a person's mouth is a front's; a muzzle's runs back along its sides to the corners) and whether the lips
 * turn in along the skin's own facing (`lipInward`: a muzzle's side lips face sideways) or straight back, whether the
 * seam's rim is the rim nearest the seam ring (`seamNearest`) rather than the lowest, the turn a
 * collapse may give a face (`turn`, the cosine), the globe's rings and slots and where its edges are found (`globeEdges`:
 * along one meridian, or along each slot's), the mouth bag (its gap behind the turn-in,
 * its depth and height, how far `wide` past the corners, its rings and slots) */
export const ONE_SKIN = Object.freeze({
  cell: 0.001, weld: 0.0002, faces: 30000, feature: 12, reach: { eye: 0.02, nose: 0.016, mouth: 0.02 }, lipDepth: 0.005, lipEase: 0.003, lipWindow: 0.006, mouthBack: 0.012, lipInward: false, seamNearest: false, globeEdges: 'meridian', turn: 0.5,
  globeSlots: 48, globeRings: { pupil: 2, iris: 5, sclera: 14 },
  bag: { gap: 0.001, depth: 0.026, height: 0.024, wide: 0.004, rings: 10, slots: 24 },
  // (realistic laws 12: the corners' lens, from `from` of the corner's reach, within `band` m of the lips' line and `past`
  // m beyond the corner (THE BIND); the cup is the bag with its front cut away ahead of `window` of its half depth; a crown's and the
  // tongue's slots about their axes, how far each end's round cap stands past its bead (× its radius); a front crown's
  // `blade`, ring by ring: widened along the arch (`wide`, so the crowns meet) and flattened lip to tongue (`flat`))
  cup: { window: 0.3 }, tongue: { slots: 14 }, lens: { from: 0.35, band: 0.006, past: 0.004 },
  tooth: { slots: 10, cap: 0.6,
    // (per ring, the gum to the edge: an incisor a blade, widening and thinning to a flat edge; a canine less so)
    blade: { Central: { wide: [1, 1.15, 1.3, 1.45, 1.5], flat: [0.8, 0.7, 0.58, 0.48, 0.42], cap: 0.25 }, Lateral: { wide: [1, 1.12, 1.25, 1.35, 1.4], flat: [0.8, 0.7, 0.6, 0.5, 0.45], cap: 0.25 },
      Canine: { wide: [1, 1.05, 1.1, 1.05, 0.95], flat: [0.9, 0.85, 0.8, 0.75, 0.7], cap: 0.45 } } },
});

/** the one skin by the head's rung on screen (dermal-hair.js `hairLevel`, from the hero's target: L2 a head 200 px tall
 * and over, L1 80 and over, L0 under): its faces, its net's cell (the lids' fold is thinner than a 1.5 mm cell, and
 * pinches into a ragged crease a close head shows) and its globes', over ONE_SKIN. A hero drawn for no target wears
 * ONE_SKIN as it is (a hero's export: the eyes gate's) */
export const ONE_SKIN_RUNGS = Object.freeze({
  L2: Object.freeze({ faces: 30000 }),
  L1: Object.freeze({ faces: 18000, cell: 0.0012 }),
  L0: Object.freeze({ faces: 8000, cell: 0.0015, globeSlots: 24, globeRings: Object.freeze({ pupil: 1, iris: 3, sclera: 8 }) }),
});

const ramp = (x) => { const y = Math.max(0, Math.min(1, x)); return y * y * (3 - 2 * y); };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rp = (p) => p.map(r6);
const mean = (ps) => [0, 1, 2].map((k) => ps.reduce((s, p) => s + p[k], 0) / ps.length);
const P3 = (q) => ({ x: q[0], y: q[1], z: q[2] });
const wrap = (a) => DM.atan2(DM.sin(a), DM.cos(a));
// Laws 26. Filter only along skin edges, before the lip strips are joined.
// Weight by agreement with the field normal to preserve folds and undercuts.
// Use a separate accumulator so a pass never reads its own updated normals.
function contourNormals(V, F, normals, weight, upper, lower) {
  const amount = V.map((p, i) => upper.has(i) || lower.has(i) ? 0 : ramp((weight(p) - 2) / 5));
  const sum = normals.map((n) => n.slice());
  for (const tri of F) for (let j = 0; j < 3; j++) {
    const a = tri[j], b = tri[(j + 1) % 3];
    if (!amount[a]) continue;
    const u = normals[a], v = normals[b];
    const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const w = amount[a] * ramp((dot - 0.25) / 0.6);
    for (let i = 0; i < 3; i++) sum[a][i] += w * v[i];
  }
  return sum.map((n, i) => {
    const length = Math.hypot(...n);
    return amount[i] && length ? n.map((x) => x / length) : normals[i];
  });
}

const n4 = (v) => v.map((x) => Math.round(x * 1e4) / 1e4);

/** The seam ring read by azimuth about its middle: its height there, a point on its edges, the blend there (lerped
 * between the two seam points about it). `pts` in slot order, `W` their blends. */
function seamRing(pts, W) {
  const c = mean(pts), az = (q) => DM.atan2(q[0] - c[0], q[1] - c[1]);
  const order = pts.map((p, j) => ({ a: az(p), j })).sort((x, y) => x.a - y.a || x.j - y.j), n = order.length;
  // the two seam points about azimuth `a` (cyclic), and how far along from the first
  const about = (a) => {
    let i = order.findIndex((o) => o.a > a); if (i < 0) i = 0;
    const hi = order[i], lo = order[(i - 1 + n) % n], span = wrap(hi.a - lo.a) || 1e-9, t = Math.max(0, Math.min(1, wrap(a - lo.a) / span));
    return { j0: lo.j, j1: hi.j, t };
  };
  const at = (a) => { const { j0, j1, t } = about(a); return lerp3(pts[j0], pts[j1], t); };
  const wAt = (a) => { const { j0, j1, t } = about(a); return mixW(W[j0], W[j1], t); };
  return { c, az, at, z: (a) => at(a)[2], wAt, about };
}

/** a closed GLOBE about its gaze: rings at polar angles from the gaze's pole, the pupil's and the iris's edges each a
 * ring (found along a meridian by the paint), each point cast from the centre onto the globe's field. → mesh part */
function globePart(g, { toHero, inHead, S2, k }, C) {
  const c = toHero(g.centre), d = [g.gaze.x, g.gaze.y, g.gaze.z], dl = Math.hypot(...d), D = d.map((x) => x / dl);
  const e1n = Math.abs(D[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], dot = e1n[0] * D[0] + e1n[1] * D[1] + e1n[2] * D[2];
  let e1 = [e1n[0] - D[0] * dot, e1n[1] - D[1] * dot, e1n[2] - D[2] * dot]; const l1 = Math.hypot(...e1); e1 = e1.map((x) => x / l1);
  const e2 = [D[1] * e1[2] - D[2] * e1[1], D[2] * e1[0] - D[0] * e1[2], D[0] * e1[1] - D[1] * e1[0]];
  const fG = inHead(g.field), R = 0.03 * k;
  const dir = (ph, th) => [0, 1, 2].map((a) => DM.cos(ph) * D[a] + DM.sin(ph) * (DM.cos(th) * e1[a] + DM.sin(th) * e2[a]));
  const cast = (ph, th) => { const u = dir(ph, th); let lo = 0, hi = R; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fG(c.map((x, a) => x + u[a] * m)) <= 0) lo = m; else hi = m; } const t = (lo + hi) / 2; return c.map((x, a) => x + u[a] * t); };
  const paint = (q) => g.paint(S2(q)) ?? 'sclera';
  // the edges along one meridian: where the paint turns from the pupil to the iris, and from the iris to the sclera
  const edge = (from) => { let lo = 0, hi = Math.PI / 2; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (from.includes(paint(cast(m, 0)))) lo = m; else hi = m; } return (lo + hi) / 2; };
  const ringsOf = (phP, phI) => { const Rg = C.globeRings; return [
    ...Array.from({ length: Rg.pupil }, (_, i) => (phP * (i + 1)) / Rg.pupil),
    ...Array.from({ length: Rg.iris }, (_, i) => phP + ((phI - phP) * (i + 1)) / Rg.iris),
    ...Array.from({ length: Rg.sclera }, (_, i) => phI + ((Math.PI * 0.97 - phI) * DM.pow(i + 1, 1.3)) / DM.pow(Rg.sclera, 1.3)),
  ]; };
  const N = C.globeSlots, points = { front: rp(cast(0, 0)), back: rp(cast(Math.PI, 0)) }, faces = {}, groups = {};
  // (the edges found along one meridian and kept round the globe, a round pupil's; or, `globeEdges: 'slot'`, along each
  // slot's own, so a slit's lens is ringed as drawn)
  let phis;
  if (C.globeEdges === 'slot') {
    const edgeAt = (from, th) => { let lo = 0, hi = Math.PI / 2; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (from.includes(paint(cast(m, th)))) lo = m; else hi = m; } return (lo + hi) / 2; };
    const per = Array.from({ length: N }, (_, j) => { const th = (2 * Math.PI * j) / N, phP = Math.max(1e-3, edgeAt(['pupil'], th)); return ringsOf(phP, Math.max(phP + 1e-3, edgeAt(['pupil', 'iris'], th))); });
    phis = per[0];
    phis.forEach((_, i) => { for (let j = 0; j < N; j++) points[`r${i}s${j}`] = rp(cast(per[j][i], (2 * Math.PI * j) / N)); });
  } else {
    phis = ringsOf(edge(['pupil']), edge(['pupil', 'iris']));
    phis.forEach((ph, i) => { for (let j = 0; j < N; j++) points[`r${i}s${j}`] = rp(cast(ph, (2 * Math.PI * j) / N)); });
  }
  const G = (ids) => { const q = mean(ids.map((id) => points[id])), p = paint(q); return p === 'pupil' ? 'Pupil' : p === 'iris' ? 'Iris' : 'Sclera'; };
  let f = 0;
  const face = (a, b, cc) => { const id = `f${f++}`; faces[id] = [a, b, cc]; groups[id] = G([a, b, cc]); };
  const id = (i, j) => `r${i}s${((j % N) + N) % N}`;
  // (wound outward: the pole along the gaze, the rings counter-clockwise about it seen from outside)
  for (let j = 0; j < N; j++) face('front', id(0, j), id(0, j + 1));
  for (let i = 0; i + 1 < phis.length; i++) for (let j = 0; j < N; j++) { face(id(i, j), id(i + 1, j), id(i + 1, j + 1)); face(id(i, j), id(i + 1, j + 1), id(i, j + 1)); }
  for (let j = 0; j < N; j++) face(id(phis.length - 1, j), 'back', id(phis.length - 1, j + 1));
  // (which way round the rings run depends on the frame's hand: turned once if the front fan faces in)
  const P0 = points.front, P1 = points[id(0, 0)], P2 = points[id(0, 1)], nn = [(P1[1] - P0[1]) * (P2[2] - P0[2]) - (P1[2] - P0[2]) * (P2[1] - P0[1]), (P1[2] - P0[2]) * (P2[0] - P0[0]) - (P1[0] - P0[0]) * (P2[2] - P0[2]), (P1[0] - P0[0]) * (P2[1] - P0[1]) - (P1[1] - P0[1]) * (P2[0] - P0[0])];
  if (nn[0] * D[0] + nn[1] * D[1] + nn[2] * D[2] < 0) for (const k2 of Object.keys(faces)) { const t = faces[k2]; faces[k2] = [t[0], t[2], t[1]]; }
  const ids = Object.keys(points), normals = Object.fromEntries(fieldNormals(ids.map((i) => points[i]), (p) => fG([p.x, p.y, p.z]), 1e-5).map((n, i) => [ids[i], n4(n)]));
  return { layer: 1, closure: 'closed', group: 'Sclera', mesh: { points, faces, groups, normals }, bind: 'head' };
}

/**
 * The head as ONE SKIN (see the head of the file). `head` the relational head built with `globes: false` and no ears,
 * `inHead`/`toHero`/`S2` its frame's maps (hero metres ↔ the head's own), `fN` the neck's column as a distance, `join`
 * its smooth union's width, `seamPts`/`seamW` the seam ring (slot order) and its blends, `O` a point inside the head,
 * `lipZ(x)` the lips' line's height across the mouth, `ch` the right mouth corner and `sto` the stomion (hero frame),
 * `jawW(p)` the jaw's share as the visage's bind reads it. → { parts: { headSkin, mouth, globeR, globeL }, stats }.
 */
export function oneSkinHead({ head, k, toHero, inHead, S2, fN, join, seamPts, seamW, O, lipZ, ch, sto, jawW, teeth = false, opts = {} }) {
  const C = { ...ONE_SKIN, ...opts }, cell = C.cell;
  const fH = inHead(head.field), fU = (q) => smin(fH(q), fN(q), join), ring = seamRing(seamPts, seamW);
  const fClip = (q) => Math.max(fU(q), ring.z(ring.az(q)) - q[2]);
  // THE NET over the head's box and the seam ring, a few cells over
  const b0 = toHero(head.bounds.min), b1 = toHero(head.bounds.max), pad = 3 * cell;
  const lo = [0, 1, 2].map((a) => Math.min(b0[a], ...seamPts.map((p) => p[a])) - pad), hi = [0, 1, 2].map((a) => Math.max(b1[a], ...seamPts.map((p) => p[a])) + pad);
  const net = netSkin((p) => fClip([p.x, p.y, p.z]), { min: P3(lo), max: P3(hi) }, { cell });
  let V = net.V, F = net.F;
  // (the cut's own floor let go: every face lying wholly at the seam's level)
  const onSeam = (p) => p[2] - ring.z(ring.az(p)) < 0.4 * cell;
  F = F.filter((t) => !t.every((v) => onSeam(V[v])));
  // SOUND: pinches let go, wound outward from inside the head, the holes they leave closed (the seam's rim kept open)
  F = soundMesh(V, F, { out: (q) => [q[0] - O[0], q[1] - O[1], q[2] - O[2]] });
  const lowest = (loop) => mean(loop.map((v) => V[v]))[2];
  // (the seam's loop: the lowest rim; or, `seamNearest`, the rim lying nearest the seam ring, a slanted ring's low side
  // holding a pinch's hole lower than the rim's middle)
  const offRing = (loop) => loop.reduce((t, v) => t + Math.abs(V[v][2] - ring.z(ring.az(V[v]))), 0) / loop.length;
  const seamLoopOf = (FF) => boundaryLoops(FF).reduce((a, l) => (!a || (C.seamNearest ? offRing(l) < offRing(a) : lowest(l) < lowest(a)) ? l : a), null);
  const seam0 = seamLoopOf(F);
  ({ V, F } = closeHoles(V, F, (p) => fU([p.x, p.y, p.z]), { keep: (loop) => loop.length === seam0.length && loop.every((v, i) => v === seam0[i]) }));
  // THE RIM on the seam ring: each rim point onto the ring's edge at its azimuth, and the seam's own points each taken
  // by the rim point nearest it in azimuth
  V = V.map((p) => p.slice());
  const rim = seamLoopOf(F), rimW = new Map(), claimed = new Set();
  for (const v of rim) { const a = ring.az(V[v]); V[v] = ring.at(a); rimW.set(v, ring.wAt(a)); }
  seamPts.forEach((p, j) => {
    const a = ring.az(p); let best = -1, bd = Infinity;
    for (const v of rim) { const d = Math.abs(wrap(ring.az(V[v]) - a)); if (d < bd) { bd = d; best = v; } }
    V[best] = p.slice(); rimW.set(best, seamW[j]); claimed.add(best);
  });
  // (a rim point set within a hair of its neighbour along the ring, a seam point's and the one beside it, welded into
  // one: the face between them would have no area)
  const into = new Map();
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length], ra = into.get(a) ?? a;
    if (ra === b || Math.hypot(V[ra][0] - V[b][0], V[ra][1] - V[b][1], V[ra][2] - V[b][2]) > C.weld) continue;
    const [keep, drop] = claimed.has(b) && !claimed.has(ra) ? [b, ra] : [ra, b];
    into.set(drop, keep); for (const [k2, v2] of into) if (v2 === drop) into.set(k2, keep);
  }
  if (into.size) {
    F = F.map((t) => t.map((v) => into.get(v) ?? v)).filter((t) => t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]);
    for (let i = rim.length - 1; i >= 0; i--) if (into.has(rim[i])) { rimW.delete(rim[i]); rim.splice(i, 1); }
  }
  // (a rim point moved onto the ring can fold the face beside it: those faces' free points relaxed back)
  const outward = (q) => [q[0] - O[0], q[1] - O[1], q[2] - O[2]], rimSet = new Set(rim);
  untangle(V, F, { out: outward, fixed: (v) => rimSet.has(v), field: (p) => fU([p.x, p.y, p.z]), around: rimSet });
  // THE LIPS' CUT, exactly on the lips' line: each edge across it (between the corners, at the mouth's front, its ends
  // within `lipWindow` of it) split where it crosses (the point set back onto the skin along the look: the groove faces
  // forward), each face across it split on those points; the points on the line then doubled, the lower lip's faces
  // taking the copies
  const chx = Math.abs(ch[0]), lim = chx - 0.001, cOf = V.map((p) => p[2] - lipZ(p[0]) || 1e-12);
  const e = 1e-5, gradH = (p) => [fH([p[0] + e, p[1], p[2]]) - fH([p[0] - e, p[1], p[2]]), fH([p[0], p[1] + e, p[2]]) - fH([p[0], p[1] - e, p[2]]), fH([p[0], p[1], p[2] + e]) - fH([p[0], p[1], p[2] - e])].map((x) => x / (2 * e));
  const onLine = new Map(), cut = [];
  const crossAt = (a, b) => {
    const kk = a < b ? a * 4194304 + b : b * 4194304 + a;
    if (onLine.has(kk)) return onLine.get(kk);
    let r = -1; const ca = cOf[a], cb = cOf[b];
    if ((ca > 0) !== (cb > 0) && Math.abs(ca) < C.lipWindow && Math.abs(cb) < C.lipWindow) {
      let p = lerp3(V[a], V[b], ca / (ca - cb));
      if (Math.abs(p[0]) < lim && p[1] > sto[1] - C.mouthBack) {
        p = [p[0], p[1], lipZ(p[0])];
        // (onto the skin along the look, the groove facing forward; or along the skin's own level facing, a muzzle's side)
        if (C.lipInward) for (let it = 0; it < 4; it++) { const f = fH(p), g = gradH(p), gg = g[0] * g[0] + g[1] * g[1]; if (gg < 1e-12) break; const st = Math.max(-cell, Math.min(cell, f / Math.sqrt(gg))) / Math.sqrt(gg); p = [p[0] - g[0] * st, p[1] - g[1] * st, p[2]]; }
        else for (let it = 0; it < 4; it++) { const f = fH(p), g = gradH(p); if (Math.abs(g[1]) < 1e-6) break; p = [p[0], p[1] - Math.max(-cell, Math.min(cell, f / g[1])), p[2]]; }
        r = V.length; V.push(p); cOf.push(0); cut.push(r);
      }
    }
    onLine.set(kk, r); return r;
  };
  const split = [];
  for (const t of F) {
    const x = [crossAt(t[0], t[1]), crossAt(t[1], t[2]), crossAt(t[2], t[0])], n = x.filter((v) => v >= 0).length;
    if (!n) { split.push(t); continue; }
    if (n === 2) {
      // (the lone corner j between the two crossed edges: a face on its side, two on the other)
      const j = [0, 1, 2].find((i) => x[(i + 2) % 3] >= 0 && x[i] >= 0), m1 = x[(j + 2) % 3], m2 = x[j];
      split.push([t[j], m2, m1], [m1, m2, t[(j + 1) % 3]], [m1, t[(j + 1) % 3], t[(j + 2) % 3]]);
    } else {
      const i = x.findIndex((v) => v >= 0), m = x[i];
      split.push([t[i], m, t[(i + 2) % 3]], [m, t[(i + 1) % 3], t[(i + 2) % 3]]);
    }
  }
  F = split;
  // (two points on the line within `weld` of each other are one: near the corners crossings of neighbouring edges land
  // on one spot, and the faces between them would have no area)
  const same = new Map(), grid = new Map(), gk = (p) => p.map((x) => Math.floor(x / C.weld)).join();
  for (const v of cut) {
    let hit = -1;
    const g = V[v].map((x) => Math.floor(x / C.weld));
    for (let a = -1; a <= 1 && hit < 0; a++) for (let b = -1; b <= 1 && hit < 0; b++) for (let c = -1; c <= 1 && hit < 0; c++) for (const w of grid.get(`${g[0] + a},${g[1] + b},${g[2] + c}`) || []) if (Math.hypot(V[v][0] - V[w][0], V[v][1] - V[w][1], V[v][2] - V[w][2]) < C.weld) { hit = w; break; }
    if (hit >= 0) same.set(v, hit); else { const k = gk(V[v]); (grid.get(k) || grid.set(k, []).get(k)).push(v); }
  }
  if (same.size) {
    F = F.map((t) => t.map((v) => same.get(v) ?? v)).filter((t) => t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]);
    for (let i = cut.length - 1; i >= 0; i--) if (same.has(cut[i])) cut.splice(i, 1);
  }
  const cutSet = new Set(cut), lower = new Map(); for (const v of cut) { lower.set(v, V.length); V.push(V[v].slice()); }
  // (a face touching the line is the lower lip's by its own corners' side of it)
  F = F.map((t) => { if (!t.some((v) => cutSet.has(v))) return t; const c = t.reduce((sum, v) => sum + cOf[v], 0); return c < 0 ? t.map((v) => lower.get(v) ?? v) : t; });
  // SIMPLIFIED, the rim and the cut held, the features keeping more of the faces
  const L = (n) => toHero(head.points[n]), centres = [
    ...['eyeR', 'eyeL'].map((n) => [L(n), C.reach.eye]), ...['prn', 'alR', 'alL'].map((n) => [L(n), C.reach.nose]), [sto, C.reach.mouth], [ch, C.reach.mouth], [[-ch[0], ch[1], ch[2]], C.reach.mouth],
  ];
  const weight = (p) => { let m = 0; for (const [q, r] of centres) m = Math.max(m, DM.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / (r * r))); return 1 + C.feature * m; };
  const locked = new Uint8Array(V.length); for (const v of rim) locked[v] = 1; for (const v of cut) { locked[v] = 1; locked[lower.get(v)] = 1; }
  // (a point near the cut never collapses across the lips' line from its own side: shut, the lips hide it; parted, it
  // stands in the mouth as a spike)
  const sideOf = (v) => (v < cOf.length ? Math.sign(cOf[v]) : -1), nearCut = (p) => Math.abs(p[0]) < chx + 0.002 && p[1] > sto[1] - C.mouthBack && Math.abs(p[2] - lipZ(p[0])) < C.lipWindow;
  const accept = (a, b, p) => { if (!nearCut(p)) return true; const s2 = sideOf(a) || sideOf(b); return !s2 || Math.sign(p[2] - lipZ(p[0])) !== -s2; };
  const S = simplifyMesh(V, F, { target: C.faces, locked, weight, turn: C.turn, accept });
  const of = S.of, isUp = new Set(cut.map((v) => of[v])), isDn = new Set(cut.map((v) => of[lower.get(v)])), rimOf = new Map([...rimW].map(([v, w]) => [of[v], w]));
  // (each kept point's side of the cut, as its points before were: a point a hair over the line is the upper lip's)
  const sideAfter = new Map();
  for (let v = 0; v < of.length; v++) { if (of[v] < 0) continue; const sd = sideOf(v); if (sd && nearCut(V[v])) sideAfter.set(of[v], sd); }
  V = S.V; F = S.F;
  // THE LIPS TURNED IN: along the cut's rim (the loop that is not the seam's), each point carried `lipDepth` back,
  // easing to nothing over `lipEase` m at the rim's ends (the corners); each bound as the point it turns in from
  const loops = boundaryLoops(F), seamL = loops.reduce((a, l) => (!a || (C.seamNearest ? offRing(l) < offRing(a) : lowest(l) < lowest(a)) ? l : a), null);
  const inner = new Map(), upper = new Set(), strip = [];
  for (const loop of loops) {
    if (loop === seamL || !loop.some((v) => isUp.has(v) || isDn.has(v))) continue;
    const xm = Math.max(...loop.map((v) => Math.abs(V[v][0])));
    const back = (v) => {
      if (inner.has(v)) return inner.get(v);
      const s2 = ramp((xm - Math.abs(V[v][0])) / C.lipEase), up = isUp.has(v) || (!isDn.has(v) && V[v][2] >= lipZ(V[v][0]));
      if (s2 < 0.05) { inner.set(v, v); return v; }
      const w = V.length; inner.set(v, w); if (up) upper.add(w);
      if (C.lipInward) { const g = gradH(V[v]), gl = Math.hypot(g[0], g[1]) || 1; V.push([V[v][0] - (g[0] / gl) * C.lipDepth * s2, V[v][1] - (g[1] / gl) * C.lipDepth * s2, V[v][2] + (up ? 0.0005 : -0.0005) * s2]); }
      else V.push([V[v][0], V[v][1] - C.lipDepth * s2, V[v][2] + (up ? 0.0005 : -0.0005) * s2]);
      return w;
    };
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length], a2 = back(a), b2 = back(b);
      if (b2 !== b) strip.push([a, b, b2]);
      if (a2 !== a) strip.push([a, b2, a2]);
    }
  }
  // THE BIND: the seam's blend up the head easing to the jaw's share, the cut's sides each whole
  // (realistic laws 12: THE CORNERS' LENS. Shut, the cut's two sides are one point, either lip's; bound each wholly to its
  // bone right out to the corner, the jaw tore them apart along the whole cut and the mouth opened as a box. Toward each
  // corner (from `lens.from` of the corner's reach) both sides' share of the jaw eases to a half, as do the points about
  // the corner within `lens.band` of the lips' line and `lens.past` beyond it: the corner moves half the jaw's way (down
  // and back along its arc), the lips stay met there, and the mouth opens as an almond)
  const L2 = C.lens, lensOf = (p) => {
    const u = Math.abs(p[0]) / chx, c = u <= 1 ? ramp((u - L2.from) / (1 - L2.from)) : 1 - ramp((Math.abs(p[0]) - chx) / L2.past);
    return c * (1 - ramp(Math.abs(p[2] - lipZ(p[0])) / L2.band));
  };
  const lensed = (w, p) => { const c = lensOf(p); if (c <= 0) return w; const j = (w.jaw ?? 0) + (0.5 - (w.jaw ?? 0)) * c, jr = r6(j); return jr <= 0 ? { head: 1 } : jr >= 1 ? { jaw: 1 } : { head: r6(1 - jr), jaw: jr }; };
  const zM = sto[2], wOf = (p, v) => {
    if (rimOf.has(v)) return four(rimOf.get(v));
    const t0 = isUp.has(v) ? { head: 1 } : isDn.has(v) ? { jaw: 1 } : jawW(p, sideAfter.get(v) ?? 0), target = teeth ? lensed(t0, p) : t0, a = ring.az(p), zs = ring.z(a);
    const t = ramp((p[2] - zs) / (0.45 * Math.max(0.01, zM - zs)));
    return four(t >= 1 ? target : mixW(ring.wAt(a), target, t));
  };
  const rawNormals = fieldNormals(V, (p) => fU([p.x, p.y, p.z]), 1e-5);
  const N0 = head.relations?.facialContours ? contourNormals(V, F, rawNormals, weight, isUp, isDn) : rawNormals;
  const points = {}, normals = {}, blend = {}, faces = {}, groups = {}, innerOf = new Map([...inner].filter(([v, w]) => v !== w).map(([v, w]) => [w, v]));
  V.forEach((p, v) => {
    const id = `v${v}`; points[id] = rp(p);
    const inn = innerOf.get(v);
    if (inn !== undefined) { normals[id] = upper.has(v) ? [0, 0, -1] : [0, 0, 1]; blend[`st0.${id}`] = wOf(V[inn], inn); }
    else { normals[id] = n4(N0[v]); blend[`st0.${id}`] = wOf(p, v); }
  });
  F.forEach((t, fi) => { faces[`f${fi}`] = t.map((v) => `v${v}`); });
  strip.forEach((t, i) => { const id = `m${i}`; faces[id] = t.map((v) => `v${v}`); groups[id] = 'Mouth'; });
  const count = new Map(); for (const t of Object.values(faces)) for (let a = 0; a < 3; a++) { const u = t[a], w = t[(a + 1) % 3], kk = u < w ? `${u}|${w}` : `${w}|${u}`; count.set(kk, (count.get(kk) || 0) + 1); }
  const boundary = [...count].filter(([, c]) => c === 1).map(([kk]) => kk.split('|'));
  const headSkin = { layer: 1, closure: 'open', group: 'Skin', mesh: { points, faces, groups, normals, boundary }, bind: { bone: 'head', blend } };
  // THE MOUTH WITH TEETH (realistic laws 12): the cup, the teeth and the tongue
  if (teeth) {
    const frame = { toHero, inHead, S2, k }, globes = Object.fromEntries(head.globes.map((g) => [`globe${g.side}`, globePart(g, frame, C)]));
    return { parts: { headSkin, ...mouthParts(head, { toHero, k, sto, chx, C }), ...globes }, stats: { net: net.F.length, faces: Object.keys(faces).length, cut: cut.length, rim: rim.length } };
  }
  // THE MOUTH: a closed bag behind the lips, its upper half the head's and its lower the jaw's
  const B = C.bag, cx = chx + B.wide, cy = sto[1] - C.lipDepth - B.gap - B.depth / 2, mp = {}, mf = {}, mb = {}, mn = {};
  const bagAt = (u, th) => { const s = DM.sin(u), c2 = DM.cos(u); return [cx * s * DM.sin(th), cy + (B.depth / 2) * s * DM.cos(th), sto[2] + (B.height / 2) * c2]; };
  mp.top = rp(bagAt(0, 0)); mp.bot = rp(bagAt(Math.PI, 0));
  for (let i = 1; i < B.rings; i++) for (let j = 0; j < B.slots; j++) mp[`r${i}s${j}`] = rp(bagAt((Math.PI * i) / B.rings, (2 * Math.PI * j) / B.slots));
  const mid = (i, j) => `r${i}s${((j % B.slots) + B.slots) % B.slots}`;
  let mi = 0; const mface = (a, b2, c2) => { mf[`f${mi++}`] = [a, b2, c2]; };
  for (let j = 0; j < B.slots; j++) mface('top', mid(1, j + 1), mid(1, j));
  for (let i = 1; i + 1 < B.rings; i++) for (let j = 0; j < B.slots; j++) { mface(mid(i, j), mid(i, j + 1), mid(i + 1, j + 1)); mface(mid(i, j), mid(i + 1, j + 1), mid(i + 1, j)); }
  for (let j = 0; j < B.slots; j++) mface(mid(B.rings - 1, j), mid(B.rings - 1, j + 1), 'bot');
  for (const [id, p] of Object.entries(mp)) {
    const q = [p[0] / cx, (p[1] - cy) / (B.depth / 2), (p[2] - sto[2]) / (B.height / 2)], l = Math.hypot(q[0] / cx, q[1] / (B.depth / 2), q[2] / (B.height / 2)) || 1;
    mn[id] = n4([q[0] / cx / l, q[1] / (B.depth / 2) / l, q[2] / (B.height / 2) / l]);
    const t = ramp((p[2] - sto[2] + 0.003) / 0.006); mb[`st0.${id}`] = t >= 1 ? { head: 1 } : t <= 0 ? { jaw: 1 } : { head: r6(t), jaw: r6(1 - t) };
  }
  // (wound outward: turned once if its volume reads negative)
  let vol = 0; for (const t of Object.values(mf)) { const [a, b2, c2] = t.map((id) => mp[id]); vol += a[0] * (b2[1] * c2[2] - b2[2] * c2[1]) - a[1] * (b2[0] * c2[2] - b2[2] * c2[0]) + a[2] * (b2[0] * c2[1] - b2[1] * c2[0]); }
  if (vol < 0) for (const id of Object.keys(mf)) { const t = mf[id]; mf[id] = [t[0], t[2], t[1]]; }
  const mouth = { layer: 1, closure: 'closed', group: 'Mouth', mesh: { points: mp, faces: mf, normals: mn }, bind: { bone: 'head', blend: mb } };
  // THE GLOBES
  const frame = { toHero, inHead, S2, k }, globes = Object.fromEntries(head.globes.map((g) => [`globe${g.side}`, globePart(g, frame, C)]));
  return { parts: { headSkin, mouth, ...globes }, stats: { net: net.F.length, faces: Object.keys(faces).length, cut: cut.length, rim: rim.length } };
}

/** a tube along three beads (a → c → b, hero metres) with their radii, each end closed by a round cap: rings across the
 * axis (`slots` about it), flattened to `flat` along `n` (a crown's lip-to-tongue depth). → { pts: [[x, y, z]], nrm,
 * faces: [[i, j, k]] } (outward) */
function tubeAlong([a, c, b], [ra, rc, rb], { slots, cap, flat = 1, wide = 1, n = null }) {
  const W = Array.isArray(wide) ? wide : Array(5).fill(wide), Fl = Array.isArray(flat) ? flat : Array(5).fill(flat);
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], len = (v) => Math.hypot(...v), unit = (v) => { const l = len(v) || 1; return v.map((x) => x / l); };
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], lerp = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t);
  const along = [[a, ra, sub(c, a)], [lerp(a, c, 0.5), (ra + rc) / 2, sub(c, a)], [c, rc, sub(b, a)], [lerp(c, b, 0.5), (rc + rb) / 2, sub(b, c)], [b, rb, sub(b, c)]];
  const pts = [], nrm = [], faces = [];
  const d0 = unit(sub(b, a)), side = unit(n ? cross(d0, n) : Math.abs(d0[0]) < 0.9 ? cross(d0, [1, 0, 0]) : cross(d0, [0, 1, 0])), deep = unit(cross(side, d0));
  // (the tips: the caps' poles)
  pts.push(a.map((x, i) => x - d0[i] * ra * cap)); nrm.push(d0.map((x) => -x));
  along.forEach(([p, r], k) => { for (let j = 0; j < slots; j++) {
    const th = (2 * Math.PI * j) / slots, cs = DM.cos(th), sn = DM.sin(th), wd = W[k], fl = Fl[k];
    pts.push([0, 1, 2].map((i) => p[i] + r * (wd * cs * side[i] + fl * sn * deep[i]))); nrm.push(unit([0, 1, 2].map((i) => (cs / wd) * side[i] + (sn / fl) * deep[i])));
  } });
  pts.push(b.map((x, i) => x + d0[i] * rb * cap)); nrm.push(d0);
  const R = (i, j) => 1 + i * slots + (((j % slots) + slots) % slots), last = pts.length - 1;
  for (let j = 0; j < slots; j++) faces.push([0, R(0, j + 1), R(0, j)]);
  for (let i = 0; i + 1 < along.length; i++) for (let j = 0; j < slots; j++) { faces.push([R(i, j), R(i, j + 1), R(i + 1, j + 1)]); faces.push([R(i, j), R(i + 1, j + 1), R(i + 1, j)]); }
  for (let j = 0; j < slots; j++) faces.push([R(along.length - 1, j), R(along.length - 1, j + 1), last]);
  // (wound as built, one way round; turned whole outward when its volume reads negative)
  let vol = 0; for (const f of faces) { const [p, q, r] = f.map((i) => pts[i]); vol += p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
  if (vol < 0) for (const f of faces) [f[1], f[2]] = [f[2], f[1]];
  return { pts, nrm, faces };
}

/**
 * THE MOUTH WITH TEETH (realistic laws 12): `head` the relational head (its teeth's and tongue's vajras), `toHero` its
 * frame, `sto` the stomion and `chx` the corner's reach (hero metres), `C` ONE_SKIN. → { mouth (the cup), teethUpper
 * (the head bone's), teethLower and tongue (the jaw's) }: the cup the bag with its front cut away, its inside facing in
 * (it is seen from inside), its upper half the head's and its lower the jaw's; each crown a tube along its vajra (the front ones flattened lip to tongue), the incisors and the
 * canines `Teeth`, the cheek teeth behind them `TeethShade` (the light reaches them less); the tongue two tubes, `Tongue`.
 */
function mouthParts(head, { toHero, k, sto, chx, C }) {
  const inH = (q) => toHero({ x: q.x * HEAD_V, y: q.y * HEAD_V, z: q.z * HEAD_V }), rOf = (w) => w.r.map((r) => r * HEAD_V * k), B = C.bag, U = C.cup;
  const cx = chx + B.wide, hz = B.height / 2, yF = sto[1] - C.lipDepth - B.gap, zc = sto[2];
  // THE CUP: the bag (its rings from the top to the bottom, about its axis) with the faces ahead of its window let go, so
  // the teeth behind the lips are seen through it; the rest lies inside the face, as the bag did (a cup rimmed at the
  // bag's front, as wide as it, stood out through the cheeks beside the corners)
  const mp = {}, mf = {}, mb = {}, mn = {}, hd = B.depth / 2, cy = yF - hd;
  const bagAt = (u, th) => { const s2 = DM.sin(u), c2 = DM.cos(u); return [cx * s2 * DM.sin(th), cy + hd * s2 * DM.cos(th), zc + hz * c2]; };
  const all = { top: bagAt(0, 0), bot: bagAt(Math.PI, 0) };
  for (let i = 1; i < B.rings; i++) for (let j = 0; j < B.slots; j++) all[`r${i}s${j}`] = bagAt((Math.PI * i) / B.rings, (2 * Math.PI * j) / B.slots);
  const id = (i, j) => `r${i}s${((j % B.slots) + B.slots) % B.slots}`, faces0 = [];
  for (let j = 0; j < B.slots; j++) faces0.push(['top', id(1, j + 1), id(1, j)]);
  for (let i = 1; i + 1 < B.rings; i++) for (let j = 0; j < B.slots; j++) { faces0.push([id(i, j), id(i, j + 1), id(i + 1, j + 1)]); faces0.push([id(i, j), id(i + 1, j + 1), id(i + 1, j)]); }
  for (let j = 0; j < B.slots; j++) faces0.push([id(B.rings - 1, j), id(B.rings - 1, j + 1), 'bot']);
  let mi = 0;
  for (const t of faces0) { if (t.reduce((acc, q) => acc + (all[q][1] - cy) / hd, 0) / 3 > U.window) continue; mf[`f${mi++}`] = t; for (const q of t) mp[q] = rp(all[q]); }
  const inward = (p) => n4([-p[0] / cx ** 2, -(p[1] - cy) / hd ** 2, -(p[2] - zc) / hz ** 2].map((x, a, v) => x / (Math.hypot(...v) || 1)));
  for (const [k2, p] of Object.entries(mp)) {
    mn[k2] = inward(p);
    const t = ramp((p[2] - sto[2] + 0.003) / 0.006); mb[`st0.${k2}`] = t >= 1 ? { head: 1 } : t <= 0 ? { jaw: 1 } : { head: r6(t), jaw: r6(1 - t) };
  }
  // (wound to face in: each face's normal toward its corners' own)
  for (const key of Object.keys(mf)) {
    const t = mf[key], [a, b2, c2] = t.map((q) => mp[q]), e1 = [b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]], e2 = [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]];
    const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], m = t.reduce((acc, q) => acc.map((x, k2) => x + mn[q][k2]), [0, 0, 0]);
    if (fn[0] * m[0] + fn[1] * m[1] + fn[2] * m[2] < 0) mf[key] = [t[0], t[2], t[1]];
  }
  // (its rim, the window's edge, the open part's boundary)
  const ec = new Map(); for (const t of Object.values(mf)) for (let e = 0; e < 3; e++) { const u = t[e], w = t[(e + 1) % 3], kk = u < w ? `${u}|${w}` : `${w}|${u}`; ec.set(kk, (ec.get(kk) || 0) + 1); }
  const boundary = [...ec].filter(([, c]) => c === 1).map(([kk]) => kk.split('|'));
  const mouth = { layer: 1, closure: 'open', group: 'Mouth', mesh: { points: mp, faces: mf, normals: mn, boundary }, bind: { bone: 'head', blend: mb } };
  // THE TEETH AND THE TONGUE, each a mesh of tubes
  const meshOf = (tubes) => {
    const points = {}, normals = {}, faces = {}, groups = {};
    tubes.forEach(({ name, group, tube }) => {
      tube.pts.forEach((p, i) => { points[`${name}.${i}`] = rp(p); normals[`${name}.${i}`] = n4(tube.nrm[i]); });
      tube.faces.forEach((f, i) => { const fid = `${name}.f${i}`; faces[fid] = f.map((v) => `${name}.${v}`); groups[fid] = group; });
    });
    return { points, normals, faces, groups };
  };
  // (a crown's lip-to-tongue axis: out from the arch's centre, 3 cm behind the incisors)
  const archY = toHero(head.points.inc)[1] - 0.03;
  const crowns = (upper) => head.vajras.filter((w) => w.group === 'teeth' && w.name.startsWith(upper ? 'upper' : 'lower')).map((w) => {
    const kind = w.name.replace(/^(upper|lower)|[LR]$/g, ''), c = inH(w.c), l = Math.hypot(c[0], c[1] - archY) || 1;
    return { name: w.name, group: /Molar|Premolar/.test(kind) ? 'TeethShade' : 'Teeth', tube: tubeAlong([inH(w.a), c, inH(w.b)], rOf(w), { slots: C.tooth.slots, cap: C.tooth.blade[kind]?.cap ?? C.tooth.cap, flat: C.tooth.blade[kind]?.flat ?? 1, wide: C.tooth.blade[kind]?.wide ?? 1, n: [c[0] / l, (c[1] - archY) / l, 0] }) };
  });
  const tongue = head.vajras.filter((w) => w.group === 'tongue').map((w) => ({ name: w.name, group: 'Tongue', tube: tubeAlong([inH(w.a), inH(w.c), inH(w.b)], rOf(w), { slots: C.tongue.slots, cap: 0.8 }) }));
  return {
    mouth,
    teethUpper: { layer: 1, closure: 'closed', group: 'Teeth', mesh: meshOf(crowns(true)), bind: 'head' },
    teethLower: { layer: 1, closure: 'closed', group: 'Teeth', mesh: meshOf(crowns(false)), bind: 'jaw' },
    tongue: { layer: 1, closure: 'closed', group: 'Tongue', mesh: meshOf(tongue), bind: 'jaw' },
  };
}
