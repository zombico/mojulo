/**
 * The BAR's dressing (style/dive-bar.js): what the `dive-bar` kit places in its shell (bar.js). In the bar room (the
 * building's way-in room, else its largest):
 *
 *   the bar       the counter along the back wall, a lane behind it for the bartender, broken in front of a doorway in
 *                 the wall behind it (the pass-through to the back): a panelled front, a polished top
 *                 overhanging it, a brass foot rail on brackets; behind the lane the back-bar: a cabinet, two shelves of
 *                 bottles over it, a smoky mirror behind them, every bottle its own glass
 *   the neon      a devil on the brick over the back-bar: a head with horns, eyes, a grin and a pointed beard, its tail
 *                 curling beside it, in red tube standing off the brick; its light red over the bar
 *   the door      the street door on the front wall, the bar's own where the wall has no opening: a dark frame, a
 *                 panelled leaf, a frosted pane lit faintly from the street
 *   the room      stools down the counter's front (a dive's bar short: `share` of the wall); `n` booths in the front
 *                 wall's corners, a jukebox in the next free corner, a dartboard on the side wall by the door
 *                 (a table against the wall, a high-backed leather bench either side of it); round tables toward the
 *                 corners, clear of the room's middle (where its fights are fought), chairs round them
 *   the signs     neon on the side walls: an amber beer mug, a blue cocktail glass, each its own colour's light
 *   the light     a pendant over each table and booth and down the bar (a cord, a green enamel shade, a warm bulb), and
 *                 a brass sconce at even steps round the side and front walls: the room's light, baked; every other room
 *                 one pendant at its middle
 *
 * Dice are none: every place is measured from the room and its openings.
 */
import './bar-tiles.js';
import { P, r5, hexRgb, box, lathe, openingU } from './geom.js';
import { tubeAB, wallFrameOf } from './lab.js';

const plain = (tint, group) => ({ key: null, scale: 1, tint, group });
const tex = (key, scale, tint, group) => ({ key, scale, tint, group });
const lathed = (out, c, z, prof, sides, surf) => lathe(out, [c[0], c[1]], prof.map(([r, dz]) => [r, r5(z + dz)]), sides, surf, surf.group);
// faces made glowing: their own colour, emissive (the neon, a bulb, the bottles a little)
const glowing = (faces, fill, strength, group) => faces.map(({ texture: _t, textureLit: _l, uv: _u, tint: _c, ...f }) => ({ ...f, fill, emissive: hexRgb(fill), emissiveStrength: strength, group }));

// the free runs of a wall [a, b] (metres along it from its start) between its openings, each kept `pad` clear of them
function runsOf(r, s, pad) {
  const F = wallFrameOf(r, s), cuts = (r.openings[s] ?? []).map((op) => openingU(F, op)).sort((p, q) => p[0] - q[0]);
  const out = []; let at = 0;
  for (const [a, b] of cuts) { if (a - pad > at) out.push([at, a - pad]); at = Math.max(at, b + pad); }
  if (F.len > at) out.push([at, F.len]);
  return { F, runs: out };
}

/** A pendant hung from the ceiling at (x, y): its faces into `out`, its light → { at, n, color, intensity, radius, fixture }.
 *  Over a surface `top` high (the bar, a table) it is a POOL light (`pool`): hung `over` it, tight and strong, so what it
 *  hangs over is lit and the floor round it kept dark; with none, hung `drop` under the ceiling, as a room's one lamp. */
function pendant(out, x, y, h, D, top, pools = null) {
  const Pd = D.pendant, pool = top !== undefined && Pd.pool ? Pd.pool : null;
  // (and its POOL on what it hangs over: a light baked just above that surface, unshadowed, as a nave's shafts lay
  // theirs, so the bar top or the table under the shade is the brightest thing round it)
  if (pool && pools && pool.lay) pools.push({ at: P([x, y, top + pool.lay.lift]), n: [0, 0, 1], color: Pd.color, intensity: pool.lay.intensity, radius: pool.lay.radius, fixture: 'pool' });
  const z = pool ? Math.min(top + pool.over, h - 0.4) : Math.min(h - Pd.drop, Pd.hang ?? Infinity);
  box(out, [x - 0.006, y - 0.006, z + Pd.shade.h], [x + 0.006, y + 0.006, h], plain([0.06, 0.06, 0.06], 'stage:fixture'), 1, ['+z']);
  // (the shade dark enamel, its own colour: kept out of the bake, whose light its own bulb would flood it with)
  const shade = []; lathed(shade, [x, y], z, [[Pd.shade.r, 0], [Pd.shade.r * 0.35, Pd.shade.h * 0.8], [0.03, Pd.shade.h]], 12, plain(hexRgb(Pd.shadeFill), 'stage:fixture'));
  out.push(...glowing(shade, Pd.shadeFill, 0, 'stage:fixture'));
  // (the bulb, hung in the shade's mouth, and the mouth itself burning: what is seen of a lit pendant from under it)
  const bulb = []; lathed(bulb, [x, y], z, [[0.001, 0.02], [0.045, 0.05], [0.04, 0.1], [0.001, 0.12]], 8, plain([1, 1, 1], 'stage:fixture'));
  out.push(...glowing(bulb, Pd.bulb, 4, 'stage:fixture'));
  const mouth = [], m = Pd.shade.r * 0.94, zm = z + 0.012;
  for (let k = 0; k < 12; k++) {
    const a0 = (k * Math.PI) / 6, a1 = ((k + 1) * Math.PI) / 6;
    mouth.push({ corners: [[x, y, zm], [x + m * Math.cos(a1), y + m * Math.sin(a1), zm], [x + m * Math.cos(a0), y + m * Math.sin(a0), zm]].map(P), normal: [0, 0, -1], outNormal: [0, 0, -1] });
  }
  out.push(...glowing(mouth, Pd.bulb, Pd.mouth ?? 1.6, 'stage:fixture'));
  return { at: P([x, y, z - 0.05]), n: [0, 0, -1], color: Pd.color, intensity: pool ? pool.intensity : Pd.intensity, radius: pool ? pool.radius : Pd.radius, fixture: 'pendant' };
}

/** A bottle of its kind standing at (x, y, z): its body to its shoulder, the shoulder, a neck, a lip. */
function bottle(out, x, y, z, K, color, glow) {
  const { h: hgt, r, shoulder: sh, neck } = K, rn = r * neck;
  const prof = [[0.001, 0], [r, 0.002], [r, hgt * sh], [r * (0.4 + neck), hgt * (sh + 0.1)], [rn, hgt * (sh + 0.18)], [rn, hgt * 0.95], [rn * 1.25, hgt * 0.96], [rn * 1.25, hgt], [0.001, hgt]];
  const faces = []; lathed(faces, [x, y], z, prof, 8, plain(hexRgb(color), 'stage:bottle'));
  out.push(...glowing(faces, color, glow, 'stage:bottle'));
}

// THE NEON DEVIL, in its own frame (u across, v up, metres per unit `size`): its strokes as polylines
const ell = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + ((a1 - a0) * k) / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const mirrorU = (pts) => pts.map(([u, v]) => [-u, v]);
const HORN = [[-0.2, 0.27], [-0.31, 0.45], [-0.36, 0.68], [-0.24, 0.5], [-0.11, 0.33]];
const EYE = [[-0.17, 0.09], [-0.05, 0.03]];
export const DEVIL_STROKES = Object.freeze([
  ell(0, 0, 0.3, 0.36, Math.PI * 0.62, Math.PI * 2.38, 28),            // the head, open between the horns
  HORN, mirrorU(HORN),
  EYE, mirrorU(EYE),
  [[-0.19, -0.1], ...ell(0, -0.08, 0.17, 0.13, Math.PI * 1.08, Math.PI * 1.92, 10), [0.19, -0.1]],   // the grin, its corners up
  [[-0.12, -0.31], [0, -0.6], [0.12, -0.31]],                            // the beard
  [[0.29, -0.2], [0.42, -0.34], [0.56, -0.3], [0.63, -0.12], [0.6, 0.06], [0.52, 0.18]],   // the tail, curling up
  [[0.45, 0.13], [0.53, 0.24], [0.61, 0.12]],                            // its point
]);

function neonDevil(out, c, D) {
  const N = D.neon, s = N.size, pt = ([u, v], off = 0) => [c[0] + u * s, c[1] - off, c[2] + v * s];
  // (the tubes stand off the brick on small clips, as a sign does: no board behind them)
  const tubes = [];
  for (const st of DEVIL_STROKES) for (let k = 0; k + 1 < st.length; k++) tubeAB(tubes, pt(st[k], 0.05), pt(st[k + 1], 0.05), N.tube, 6, { key: null, scale: 1, tint: [1, 1, 1], group: 'stage:neon' });
  out.push(...glowing(tubes, N.color, N.glow, 'stage:neon'));
  return { at: P([c[0], c[1] - 0.7, c[2]]), n: [0, -1, 0], color: N.light.color, intensity: N.light.intensity, radius: N.light.radius, fixture: 'neon' };
}

/** A stool at (x, y): a base, a chrome post, a footring, a leather seat. */
function stool(out, x, y, D) {
  const S = D.stool, chrome = plain([0.62, 0.62, 0.64], 'stage:chrome'), seat = tex('bar:leather', 0.4, [1, 1, 1], 'stage:leather');
  lathed(out, [x, y], 0, [[0.001, 0.03], [S.base, 0.03], [S.base, 0]], 12, chrome);
  box(out, [x - S.post, y - S.post, 0.03], [x + S.post, y + S.post, S.h - 0.06], chrome, 1, ['-z', '+z']);
  lathed(out, [x, y], 0.3, [[S.ring, -0.012], [S.ring, 0.012], [S.ring - 0.02, 0.012], [S.ring - 0.02, -0.012], [S.ring, -0.012]], 14, chrome);
  lathed(out, [x, y], S.h - 0.08, [[0.001, 0], [S.r, 0], [S.r + 0.01, 0.05], [S.r * 0.9, 0.1], [0.001, 0.11]], 14, seat);
}

/** A round table at (x, y) on a pedestal, with chairs round it facing in: the table's faces its own thing (`id`), each
 *  chair's its own (`<id>-chair-<k>`), so each breaks on its own (playscape/destruct/breakability.js). → the chairs: [{ id,
 *  at }] */
function roundTable(out, x, y, D, wood, dark, id) {
  const T = D.table, own = (n0, node) => { for (let q = n0; q < out.length; q++) out[q].node = node; };
  const t0 = out.length;
  lathed(out, [x, y], 0, [[0.001, 0.04], [0.28, 0.04], [0.28, 0]], 12, dark);
  box(out, [x - 0.04, y - 0.04, 0.04], [x + 0.04, y + 0.04, T.h - 0.04], dark, 1, ['-z', '+z']);
  lathed(out, [x, y], T.h - 0.04, [[T.r, 0], [T.r, 0.04], [0.001, 0.04]], 20, wood);
  own(t0, id);
  const chairs = [];
  for (let k = 0; k < T.chairs; k++) {
    const a = (2 * Math.PI * (k + 0.25)) / T.chairs, cx = x + Math.cos(a) * T.chairOff, cy = y + Math.sin(a) * T.chairOff, c0 = out.length, cid = `${id}-chair-${k + 1}`;
    chair(out, cx, cy, a + Math.PI, wood, dark);
    own(c0, cid); chairs.push({ id: cid, at: [cx, cy] });
  }
  return chairs;
}
/** A chair at (x, y) facing `yaw` (radians: the way a sitter looks): four legs, a seat, a back of three slats. */
function chair(out, x, y, yaw, wood, dark) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (f, l, z) => [x + c * f - s * l, y + s * f + c * l, z];
  const bx = (f0, f1, l0, l1, z0, z1, surf) => {
    const p = [at(f0, l0, 0), at(f1, l1, 0)], mn = [Math.min(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), z0], mx = [Math.max(p[0][0], p[1][0]), Math.max(p[0][1], p[1][1]), z1];
    box(out, mn, mx, surf, 1);
  };
  // (axis-aligned parts at any yaw: each leg and slat a small box round its turned centre)
  const part = (f, l, hw, hd, z0, z1, surf) => { const q = at(f, l, 0); box(out, [q[0] - hw, q[1] - hd, z0], [q[0] + hw, q[1] + hd, z1], surf, 1); };
  for (const [f, l] of [[0.17, 0.17], [0.17, -0.17], [-0.17, 0.17], [-0.17, -0.17]]) part(f, l, 0.02, 0.02, 0, 0.44, dark);
  part(0, 0, 0.21, 0.21, 0.44, 0.48, wood);
  for (const l of [-0.14, 0, 0.14]) part(-0.19, l, 0.025, 0.025, 0.48, 0.9, dark);
  part(-0.19, 0, 0.2, 0.025, 0.86, 0.92, wood);
  void bx;
}

/** A booth against wall `s` at u (its middle along the wall): a table against the wall, a high-backed bench either side. */
function booth(out, r, s, u, D, wood, dark, leather) {
  const Bt = D.booth, F = wallFrameOf(r, s), half = Bt.table.w / 2, W0 = D.wall.wainscot.out;
  // (in the wall's frame: along U, out along N; each piece a box between two such corners)
  const pt = (a, o, z) => [F.o[0] + F.U[0] * a + F.N[0] * o, F.o[1] + F.U[1] * a + F.N[1] * o, z];
  const bx = (a0, a1, o0, o1, z0, z1, surf) => { const p = pt(a0, o0, z0), q = pt(a1, o1, z1); box(out, [Math.min(p[0], q[0]), Math.min(p[1], q[1]), z0], [Math.max(p[0], q[0]), Math.max(p[1], q[1]), z1], surf, 0.5); };
  // the table: a top on a leg out from the wall
  bx(u - half, u + half, W0, W0 + Bt.len * 0.85, Bt.table.h - 0.04, Bt.table.h, wood);
  bx(u - 0.05, u + 0.05, W0 + Bt.len * 0.5 - 0.05, W0 + Bt.len * 0.5 + 0.05, 0, Bt.table.h - 0.04, dark);
  // the benches either side: a box seat, a leather cushion, a tall back (its leather on the side toward the table)
  for (const sg of [-1, 1]) {
    const a0 = sg < 0 ? u - half - Bt.depth : u + half, a1 = a0 + Bt.depth, back0 = sg < 0 ? a0 : a1 - 0.12, back1 = back0 + 0.12;
    bx(a0, a1, W0, W0 + Bt.len, 0, Bt.seat - 0.08, dark);
    bx(a0, a1, W0, W0 + Bt.len, Bt.seat - 0.08, Bt.seat, leather);
    bx(back0, back1, W0, W0 + Bt.len, Bt.seat, Bt.back, leather);
    bx(back0 - 0.01, back1 + 0.01, W0, W0 + Bt.len, Bt.back, Bt.back + 0.05, wood);
  }
  const lo = pt(u - half - Bt.depth, W0, 0), hi = pt(u + half + Bt.depth, W0 + Bt.len, Bt.back + 0.05);
  return { at: pt(u, W0 + Bt.len * 0.45, 0), box: { min: P([Math.min(lo[0], hi[0]), Math.min(lo[1], hi[1]), 0]), max: P([Math.max(lo[0], hi[0]), Math.max(lo[1], hi[1]), Bt.back + 0.05]) } };
}

// the side walls' signs, in their own frame (u across, v up): a beer mug with its foam, and a cocktail glass with its olive
export const SIGN_STROKES = Object.freeze({
  mug: [[[-0.3, 0.3], [-0.3, -0.45], [0.2, -0.45], [0.2, 0.3]], [[0.2, 0.15], [0.38, 0.15], [0.38, -0.25], [0.2, -0.25]],
    [[-0.34, 0.3], ...ell(-0.2, 0.36, 0.12, 0.1, Math.PI, 0, 6), ...ell(0.04, 0.4, 0.13, 0.12, Math.PI, 0, 6), [0.24, 0.3]], [[-0.15, 0.15], [-0.15, -0.3]], [[0.05, 0.15], [0.05, -0.3]]],
  cocktail: [[[-0.4, 0.4], [0.4, 0.4], [0, -0.05], [-0.4, 0.4]], [[0, -0.05], [0, -0.42]], [[-0.22, -0.45], [0.22, -0.45]], ell(0.12, 0.22, 0.06, 0.06, 0, Math.PI * 2, 8), [[0.12, 0.22], [0.32, 0.5]]],
});
function sideSign(out, r, S, D, h) {
  const { F, runs } = runsOf(r, S.side, 0.8), Sg = D.sign, run = [...runs].sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
  if (!run || run[1] - run[0] < 2) return null;
  const u = (run[0] + run[1]) / 2, z = Math.min(Sg.z + Math.max(0, h - 3) * 0.25, h - 1), s = Sg.size * (1 + Math.max(0, h - 3) * 0.12);
  const at = (q, off) => [F.o[0] + F.U[0] * (u + q[0] * s) + F.N[0] * off, F.o[1] + F.U[1] * (u + q[0] * s) + F.N[1] * off, z + q[1] * s];
  const tubes = [];
  for (const st of SIGN_STROKES[S.draw]) for (let k = 0; k + 1 < st.length; k++) tubeAB(tubes, at(st[k], 0.05), at(st[k + 1], 0.05), Sg.tube, 6, { key: null, scale: 1, tint: [1, 1, 1], group: 'stage:neon' });
  out.push(...glowing(tubes, S.color, Sg.glow, 'stage:neon'));
  return { at: P(at([0, 0], 0.6)), n: F.N, color: S.light, intensity: Sg.intensity, radius: Sg.radius, fixture: 'neon' };
}
/** A sconce on wall F at u: a brass plate and arm, a small shade, a warm bulb. → its light */
function sconce(out, F, u, z, D) {
  const Sc = D.sconce, brass = plain(hexRgb(D.counter.brass), 'stage:fixture'), at = (o, dz) => [F.o[0] + F.U[0] * u + F.N[0] * o, F.o[1] + F.U[1] * u + F.N[1] * o, z + dz];
  const p0 = at(0, -0.08), p1 = at(0.04, 0.08);
  box(out, [Math.min(p0[0], p1[0]) - Math.abs(F.U[0]) * 0.06, Math.min(p0[1], p1[1]) - Math.abs(F.U[1]) * 0.06, z - 0.08], [Math.max(p0[0], p1[0]) + Math.abs(F.U[0]) * 0.06, Math.max(p0[1], p1[1]) + Math.abs(F.U[1]) * 0.06, z + 0.08], brass, 1);
  tubeAB(out, at(0.04, 0), at(Sc.out, 0.08), 0.012, 6, brass);
  const c = at(Sc.out, 0.08);
  lathed(out, c, c[2] - 0.02, [[0.11, 0], [0.05, 0.14], [0.02, 0.15]], 10, plain([0.5, 0.36, 0.2], 'stage:fixture'));
  const bulb = []; lathed(bulb, c, c[2] - 0.06, [[0.001, 0], [0.04, 0.03], [0.035, 0.07], [0.001, 0.08]], 8, plain([1, 1, 1], 'stage:fixture'));
  out.push(...glowing(bulb, D.pendant.bulb, 4, 'stage:fixture'));
  return { at: P([c[0], c[1], c[2] - 0.05]), n: F.N, color: Sc.color, intensity: Sc.intensity, radius: Sc.radius, fixture: 'sconce' };
}
/** A frame hung on wall F at u: a dark wood rim round a picture (a dark field, a lighter figure in it) or an old mirror. */
function frame(out, F, u, D, kind) {
  const Fr = D.frames, rim = plain([0.16, 0.09, 0.05], 'stage:frame'), at = (du, o, z) => [F.o[0] + F.U[0] * (u + du) + F.N[0] * o, F.o[1] + F.U[1] * (u + du) + F.N[1] * o, z];
  const bx = (u0, u1, o0, o1, z0, z1, surf) => { const p = at(u0, o0, z0), q = at(u1, o1, z1); box(out, [Math.min(p[0], q[0]), Math.min(p[1], q[1]), z0], [Math.max(p[0], q[0]), Math.max(p[1], q[1]), z1], surf, 1); };
  const w = Fr.w / 2, z0 = Fr.z - Fr.h / 2, z1 = Fr.z + Fr.h / 2, r = Fr.rim;
  bx(-w, w, 0, Fr.out, z0, z0 + r, rim); bx(-w, w, 0, Fr.out, z1 - r, z1, rim); bx(-w, -w + r, 0, Fr.out, z0 + r, z1 - r, rim); bx(w - r, w, 0, Fr.out, z0 + r, z1 - r, rim);
  // (the face: an old mirror's smoky silver, or a picture: a dark ground and a dim warm figure in it)
  const n = F.N.map((v) => v), face = (du0, du1, dz0, dz1, o, fill) => out.push({ corners: [at(du0, o, dz0), at(du1, o, dz0), at(du1, o, dz1), at(du0, o, dz1)].map(P), normal: n, outNormal: n,
    ...(fill ? { fill } : { texture: 'bar:mirror', textureLit: true, uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tint: [1, 1, 1] }), group: 'stage:frame' });
  if (kind) face(-w + r, w - r, z0 + r, z1 - r, 0.02, null);
  else { face(-w + r, w - r, z0 + r, z1 - r, 0.02, '#1e1612'); face(-0.12, 0.14, z0 + r + 0.08, z1 - r - 0.1, 0.025, '#5a3a24'); face(-w + r + 0.06, w - r - 0.06, z0 + r + 0.04, z0 + r + 0.14, 0.025, '#3a2a1c'); }
}
/** A jukebox standing at (x, y), its back to the front wall: a wood cabinet, an arched front lit amber, a panel of
 *  title cards lit teal, a grille under them. → { box, light } */
function jukebox(out, x, y, D) {
  const J = D.jukebox, w = J.w / 2, d = J.d / 2, wood = plain([0.3, 0.14, 0.08], 'stage:jukebox'), yf = y + d, n = [0, 1, 0];
  box(out, [x - w, y - d, 0], [x + w, y + d, J.h * 0.72], wood, 0.5);
  // (the arch: its top a half lathe over the cabinet, lit)
  const arch = []; for (let k = 0; k < 8; k++) {
    const a0 = (Math.PI * k) / 8, a1 = (Math.PI * (k + 1)) / 8, z0 = J.h * 0.72, R = w;
    arch.push({ corners: [[x + R * Math.cos(a0), yf, z0 + R * Math.sin(a0) * 0.75], [x + R * Math.cos(a1), yf, z0 + R * Math.sin(a1) * 0.75], [x + R * Math.cos(a1), y - d, z0 + R * Math.sin(a1) * 0.75], [x + R * Math.cos(a0), y - d, z0 + R * Math.sin(a0) * 0.75]].map(P), normal: [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)].map(r5), outNormal: [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)].map(r5), fill: J.glow, emissive: hexRgb(J.glow), emissiveStrength: 2, group: 'stage:jukebox' });
    arch.push({ corners: [[x, yf + 0.001, J.h * 0.72], [x + R * Math.cos(a1), yf + 0.001, J.h * 0.72 + R * Math.sin(a1) * 0.75], [x + R * Math.cos(a0), yf + 0.001, J.h * 0.72 + R * Math.sin(a0) * 0.75], [x, yf + 0.001, J.h * 0.72]].map(P), normal: n, outNormal: n, fill: J.glow, emissive: hexRgb(J.glow), emissiveStrength: 1.4, group: 'stage:jukebox' });
  }
  out.push(...arch);
  const lit = (x0, x1, z0, z1, fill, k) => out.push({ corners: [[x0, yf + 0.002, z0], [x1, yf + 0.002, z0], [x1, yf + 0.002, z1], [x0, yf + 0.002, z1]].map(P), normal: n, outNormal: n, fill, emissive: hexRgb(fill), emissiveStrength: k, group: 'stage:jukebox' });
  lit(x - w * 0.75, x + w * 0.75, J.h * 0.45, J.h * 0.66, J.panel, 1.6);
  lit(x - w * 0.9, x - w * 0.8, 0.15, J.h * 0.7, J.glow, 2);
  lit(x + w * 0.8, x + w * 0.9, 0.15, J.h * 0.7, J.glow, 2);
  for (let z = 0.18; z < J.h * 0.38; z += 0.05) lit(x - w * 0.6, x + w * 0.6, z, z + 0.015, '#2a1a10', 0.1);
  return { box: { min: P([x - w, y - d, 0]), max: P([x + w, y + d, J.h]) }, light: { at: P([x, yf + 0.4, J.h * 0.6]), n, color: J.light.color, intensity: J.light.intensity, radius: J.light.radius, fixture: 'jukebox' } };
}
/** A dartboard on the side wall by the street door: its rings in the old colours, a dark surround. */
function dartboard(out, r, D) {
  const Db = D.dartboard, { F, runs } = runsOf(r, '+x', 0.6), run = runs[0];
  if (!run) return;
  const u = run[0] + (run[1] - run[0]) * Db.at, c = [F.o[0] + F.U[0] * u + F.N[0] * 0.04, F.o[1] + F.U[1] * u + F.N[1] * 0.04, Db.z];
  // (concentric rings, each a lathe of a flat annulus facing out of the wall: turned to face along F.N)
  const rings = [[Db.r * 1.25, '#1a1410'], [Db.r, '#141210'], [Db.r * 0.95, '#c8302a'], [Db.r * 0.88, '#e6dcc0'], [Db.r * 0.55, '#2f7a3a'], [Db.r * 0.49, '#e6dcc0'], [Db.r * 0.1, '#2f7a3a'], [Db.r * 0.04, '#c8302a']];
  const N = F.N, A = F.U, B = [0, 0, 1];
  rings.forEach(([R, fill], i) => {
    const off = 0.005 * (i + 1);
    for (let k = 0; k < 20; k++) {
      const a0 = (2 * Math.PI * k) / 20, a1 = (2 * Math.PI * (k + 1)) / 20, at = (a, rr) => [c[0] + N[0] * off + A[0] * Math.cos(a) * rr, c[1] + N[1] * off + A[1] * Math.cos(a) * rr, c[2] + Math.sin(a) * rr];
      out.push({ corners: [at(a0, 0), at(a0, R), at(a1, R), at(a1, 0)].map(P), normal: N, outNormal: N, fill: (i === 3 || i === 5) && k % 2 ? '#1a1410' : fill, group: 'stage:dartboard' });
    }
    void B;
  });
}
/** The bar's street door on the front wall at x: a dark frame, a panelled leaf, a frosted pane lit faintly from the street. */
function streetDoor(out, r, x, D, wood, front) {
  const S = D.street, y = r.y0, w = S.w / 2, rim = plain([0.12, 0.07, 0.05], 'stage:trim');
  box(out, [x - w - 0.1, y, 0], [x - w, y + 0.06, S.h + 0.1], rim, 1);
  box(out, [x + w, y, 0], [x + w + 0.1, y + 0.06, S.h + 0.1], rim, 1);
  box(out, [x - w, y, S.h], [x + w, y + 0.06, S.h + 0.1], rim, 1);
  box(out, [x - w, y, 0], [x + w, y + 0.035, S.h * 0.5], front, 0.5);
  box(out, [x - w, y, S.h * 0.5], [x + w, y + 0.035, S.h], wood, 0.5, ['-y']);
  const g = 0.12, z0 = S.h * 0.55, z1 = S.h - 0.12, n = [0, 1, 0];
  out.push({ corners: [[x - w + g, y + 0.04, z0], [x + w - g, y + 0.04, z0], [x + w - g, y + 0.04, z1], [x - w + g, y + 0.04, z1]].map(P), normal: n, outNormal: n, fill: S.pane, emissive: hexRgb(S.pane), emissiveStrength: 0.2, group: 'stage:glass' });
  box(out, [x + w - 0.16, y + 0.035, 1.0], [x + w - 0.1, y + 0.09, 1.12], plain(hexRgb(D.counter.brass), 'stage:brass'), 1);
}
// the sconces round the side and front walls, at even steps along each free run (the booths' and the signs' places kept)
function sconces(out, r, D, h) {
  const Sc = D.sconce, lights = [], z = Math.min(Sc.z + Math.max(0, h - 3) * 0.1, h - 0.5);
  for (const side of ['-x', '+x', '-y']) {
    const { F, runs } = runsOf(r, side, 0.5);
    for (const [a, b] of runs) {
      const n = Math.floor((b - a) / Sc.every);
      for (let k = 0; k < n; k++) {
        const u = a + ((b - a) * (k + 0.5)) / n;
        // (not under a side sign: its middle)
        if (Math.abs(u - F.len / 2) < 1.2) continue;
        lights.push(sconce(out, F, u, z, D));
        // (between this sconce and the next, a picture or an old mirror, turn about)
        if (k + 1 < n) frame(out, F, a + ((b - a) * (k + 1)) / n, D, (k + (side === '+x' ? 1 : 0)) % 2);
      }
    }
  }
  return lights;
}

export function barDress(plan, geom) {
  const D = plan.kit.dress, faces = [], lights = [], pools = [], anchors = [];
  // (what is SOLID, stageColliders: the counter, the back-bar, each booth, each table and the chairs round it; the stools are walked round)
  const solid = (id, kind, room, min, max, form) => anchors.push({ id, kind, room, ...(form ? { form } : {}), at: P([(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, 0]), solid: true, box: { min: P(min), max: P(max) } });
  const wood = tex('bar:top', 1.2, [1, 1, 1], 'stage:wood'), dark = plain([0.12, 0.07, 0.05], 'stage:wood'), front = tex('bar:wainscot', 1.05, [1, 1, 1], 'stage:wood');
  const leather = tex('bar:leather', 0.6, [1, 1, 1], 'stage:leather'), brass = plain(hexRgb(D.counter.brass), 'stage:brass');
  const rooms = plan.rooms, entry = plan._program && plan._program.entry, area = (r) => (r.x1 - r.x0) * (r.y1 - r.y0);
  const bar = rooms.find((r) => r.id === entry) ?? [...rooms].sort((a, b) => area(b) - area(a))[0];
  for (const r of rooms) if (r !== bar) lights.push(pendant(faces, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, r.h, D));
  if (!bar) return dressOf(faces, lights);
  const r = bar, h = r.h, Cn = D.counter, Bb = D.backbar, W0 = D.wall.wainscot.out;
  // ── the bar along the back wall (+y), its length, a flap left at one end; a doorway in the wall behind it is the
  // bartender's way to the back ──
  const back = runsOf(r, '+y', 0.25);
  // (from the wall's left, `share` of it long: a dive's bar is short)
  const x0 = r.x0 + Cn.inset, x1 = Math.min(r.x1 - Cn.inset - Cn.flap, x0 + (r.x1 - r.x0 - 2 * Cn.inset) * (Cn.share ?? 1)), yW = r.y1 - W0;
  const yB = r.y1 - Cn.lane, yF = yB - Cn.depth;
  // the counter: its front panelled, its top overhanging the front and the ends, the brass rail on brackets; broken
  // in front of each doorway in the back wall (the pass-through to the back: the way through kept clear)
  const gaps = (r.openings['+y'] ?? []).map((op) => [op.lo - Cn.pass, op.hi + Cn.pass]).sort((p, q) => p[0] - q[0]);
  const pieces = [];
  { let at = x0; for (const [g0, g1] of gaps) { if (g0 > at + 0.8) pieces.push([at, Math.min(g0, x1)]); at = Math.max(at, g1); } if (x1 > at + 0.8) pieces.push([at, x1]); }
  const yR = yF - Cn.rail.out;
  pieces.forEach(([c0, c1], ci) => {
    // (in cells a pendant's pool has corners to land on: the light is laid at the corners)
    box(faces, [c0, yF, 0], [c1, yB, Cn.h - Cn.top], front, 0.3, ['-z', '+z']);
    box(faces, [c0 - Cn.over, yF - Cn.over, Cn.h - Cn.top], [c1 + Cn.over, yB + 0.03, Cn.h], wood, 0.2);
    solid(ci ? `bar-counter-${ci + 1}` : 'bar-counter', 'set-piece', r.id, [c0 - Cn.over, yF - Cn.over, 0], [c1 + Cn.over, yB, Cn.h]);
    tubeAB(faces, [c0 + 0.1, yR, Cn.rail.z], [c1 - 0.1, yR, Cn.rail.z], Cn.rail.r, 8, brass);
    for (let x = c0 + 0.3; x < c1 - 0.1; x += Cn.rail.every) box(faces, [x - 0.015, yR, Cn.rail.z - 0.015], [x + 0.015, yF, Cn.rail.z + 0.015], brass, 1);
  });
  const onCounter = (x) => pieces.some(([c0, c1]) => x > c0 + 0.15 && x < c1 - 0.15);
  // the back-bar: in each free run of the back wall behind the counter, the cabinet, its top, the shelves of bottles, the
  // mirror over them
  const yC = yW - Bb.depth, mirror = tex('bar:mirror', 1.2, [1, 1, 1], 'stage:mirror');
  const spans = back.runs.map(([a, b]) => [Math.max(x0 - 0.2, r.x1 - b), Math.min(x1 + Cn.flap * 0.5, r.x1 - a)]).filter(([a, b]) => b - a > 1.2);
  spans.forEach(([bx0, bx1], si) => backBar(bx0, bx1, si));
  function backBar(bx0, bx1, si) {
  box(faces, [bx0, yC, 0], [bx1, yW, Bb.h], front, 0.5, ['+y']);
  solid(`back-bar-${si + 1}`, 'prop', r.id, [bx0, yC, 0], [bx1, yW, Bb.mirror.z1]);
  box(faces, [bx0 - 0.03, yC - 0.03, Bb.h], [bx1 + 0.03, yW, Bb.h + 0.04], wood, 0.5, ['+y']);
  faces.push({ corners: [[bx0, yW - 0.012, Bb.mirror.z0], [bx1, yW - 0.012, Bb.mirror.z0], [bx1, yW - 0.012, Bb.mirror.z1], [bx0, yW - 0.012, Bb.mirror.z1]].map(P), normal: [0, -1, 0], outNormal: [0, -1, 0],
    texture: mirror.key, textureLit: true, uv: [[0, 0], [(bx1 - bx0) / 1.2, 0], [(bx1 - bx0) / 1.2, (Bb.mirror.z1 - Bb.mirror.z0) / 1.2], [0, (Bb.mirror.z1 - Bb.mirror.z0) / 1.2]], tint: [1, 1, 1], group: 'stage:mirror' });
  box(faces, [bx0 - 0.05, yW - 0.03, Bb.mirror.z1], [bx1 + 0.05, yW, Bb.mirror.z1 + 0.06], dark, 0.5, ['+y']);
  const B = Bb.bottle, rows = [Bb.h + 0.04, ...Bb.shelves];
  for (const [ri, z] of rows.entries()) {
    if (ri > 0) box(faces, [bx0, yW - Bb.shelfDepth, z - 0.03], [bx1, yW, z], wood, 0.5, ['+y']);
    const yb = yW - (ri ? Bb.shelfDepth / 2 : Bb.depth * 0.7);
    // (each bottle its own: its kind and its glass from its place, stood its width apart, a gap now and then where one
    // was taken down)
    for (let k = 0, x = bx0 + 0.1; ; k++) {
      const K = B.kinds[(k * 5 + ri * 3 + (k >> 2)) % B.kinds.length];
      if (x + 2 * K.r > bx1 - 0.06) break;
      x += K.r;
      if ((k * 7 + ri * 13) % 11 !== 4) bottle(faces, x, yb, z, K, Bb.glass[(k * 3 + ri * 2) % Bb.glass.length], B.glow);
      x += K.r + B.gap;
    }
  }
  }
  // ── the neon devil, on the brick over the longest back-bar's middle, as big as the wall is tall ──
  const big = [...spans].sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0] ?? [x0, x1], tall = Math.max(0, h - 3) * D.neon.grow;
  lights.push(neonDevil(faces, [(big[0] + big[1]) / 2, yW - 0.01, D.neon.z + tall], { ...D, neon: { ...D.neon, size: D.neon.size * (1 + tall) } }));
  // ── the signs on the side walls, the sconces round the walls ──
  for (const S of D.signs) { const L = sideSign(faces, r, S, D, h); if (L) lights.push(L); }
  lights.push(...sconces(faces, r, D, h));
  // ── stools down the counter's front, pendants over the counter ──
  for (let x = x0 + 0.45; x < x1 - 0.2; x += D.stool.every) if (onCounter(x)) stool(faces, x, yF - 0.42, D);
  for (let x = x0 + D.pendant.along / 2; x < x1; x += D.pendant.along) if (onCounter(x)) lights.push(pendant(faces, x, (yF + yB) / 2, h, D, Cn.h, pools));
  // ── booths along the front wall, either side of the way in; tables in the middle, clear of the walk to the bar ──
  // (the street door: the front wall's opening where it has one, else the bar's own drawn at its middle, closed behind
  // whoever came in by it)
  const ops = r.openings['-y'] ?? [], street = ops.length ? null : (r.x0 + r.x1) / 2;
  if (street !== null) streetDoor(faces, r, street, D, wood, front);
  const front0 = street === null ? runsOf(r, '-y', 0.5) : { runs: [[0, street - r.x0 - D.street.w / 2 - 0.6], [street - r.x0 + D.street.w / 2 + 0.6, r.x1 - r.x0]] }, need = 2 * D.booth.depth + D.booth.table.w + 0.2;
  const boothAt = [];
  // (a booth in each free run's corner end: the run against the room's corner, else its far end)
  // (`n` booths, in the corners from the left; the jukebox in the next free corner)
  const corners = front0.runs.filter(([a, b]) => b - a >= need).map(([a, b]) => (a < 0.01 ? a + need / 2 : b - need / 2));
  for (const u of corners.slice(0, D.booth.n ?? corners.length)) boothAt.push(booth(faces, r, '-y', u, D, wood, dark, leather));
  boothAt.forEach((B0, k) => { solid(`booth-${k + 1}`, 'prop', r.id, B0.box.min, B0.box.max); lights.push(pendant(faces, B0.at[0], B0.at[1], h, D, D.booth.table.h, pools)); });
  const jr = front0.runs[front0.runs.length - 1];
  if (D.jukebox && corners.length > boothAt.length && jr) {
    const J = jukebox(faces, r.x0 + jr[1] - D.jukebox.w / 2 - 0.15, r.y0 + W0 + D.jukebox.d / 2 + 0.02, D);
    solid('jukebox', 'prop', r.id, J.box.min, J.box.max); lights.push(J.light);
  }
  if (D.dartboard) dartboard(faces, r, D);
  // (the tables at their shares of the room, each clear of the booths, the stools and the room's middle, where its
  // fights are fought)
  const w = r.x1 - r.x0, d = r.y1 - r.y0, mid = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], keep = D.table.clear * Math.min(w, d) + D.table.chairOff;
  // (and clear of each doorway's way in, `door` metres from its middle: the walk through it into the room)
  const doors = Object.entries(r.openings ?? {}).flatMap(([s, ops]) => (ops ?? []).map((op) => {
    const m = (op.lo + op.hi) / 2;
    return s === '-x' ? [r.x0, m] : s === '+x' ? [r.x1, m] : s === '-y' ? [m, r.y0] : [m, r.y1];
  }));
  let k = 0;
  const ok = (x, y) => !(Math.hypot(x - mid[0], y - mid[1]) < keep || y > yF - 1.5 || y < r.y0 + D.booth.len + 0.9) && !doors.some((q) => Math.hypot(x - q[0], y - q[1]) < D.table.door);
  for (const [fx, fy] of D.table.at) {
    // (where its share falls on a way in, the nearest place along the room's depth that is clear; none, no table)
    const x = r.x0 + w * fx, y = [0, -0.15, 0.15, -0.3, 0.3].map((dy) => r.y0 + d * (fy + dy)).find((v) => ok(x, v));
    if (y === undefined) continue;
    // (each table a thing that breaks, and each chair round it: a game whose destruction takes `cover` breaks them)
    const tid = `table-${++k}`, chairs = roundTable(faces, x, y, D, wood, dark, tid);
    solid(tid, 'prop', r.id, [x - D.table.r, y - D.table.r, 0], [x + D.table.r, y + D.table.r, D.table.h], 'table');
    for (const c of chairs) solid(c.id, 'prop', r.id, [c.at[0] - 0.22, c.at[1] - 0.22, 0], [c.at[0] + 0.22, c.at[1] + 0.22, 0.92], 'chair');
    lights.push(pendant(faces, x, y, h, D, D.table.h, pools));
  }
  // (the light FALLS toward the door: each lamp in the bar room dimmed by how near the front wall it hangs, to `fall.front`
  // of its strength there; the bar and its neon at the back keep theirs)
  const fall = (L) => {
    if (!D.fall || !(L.at[0] > r.x0 && L.at[0] < r.x1 && L.at[1] > r.y0 && L.at[1] < r.y1)) return L;
    const t = Math.min(1, Math.max(0, (L.at[1] - r.y0) / (r.y1 - r.y0)));
    return { ...L, intensity: L.intensity * (D.fall.front + (1 - D.fall.front) * t) };
  };
  return dressOf(faces, lights.map(fall), { anchors, pools: pools.map(fall), bar: { x0, x1, front: yF, back: yB, lane: [yB, yC] } });
}
const dressOf = (faces, lights, extra = {}) => ({ faces, blends: () => [], after: [], pools: [], cut: () => false, shadowSkip: () => false, clouds: null, jets: [], things: [], lights, ...extra });
