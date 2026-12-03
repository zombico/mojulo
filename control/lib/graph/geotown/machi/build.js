/**
 * THE MACHI'S BUILDINGS — each built in its lot's own frame (u along its frontage, v into the lot from the lane, z up from
 * its pad; its front faces −v), as faces { c: corners, out, role, hex }: the scene turns them into the world and shades
 * them. Pure: a building's dice come in as an rng keyed by its lot.
 *
 *   roofs    gableRoof (kirizuma: its ridge along u), irimoyaRoof (hip-and-gable: hips below, a gable set in above),
 *            pentRoof (hisashi: a pent roof along a wall between the storeys); each a raised tile slope over its soffit,
 *            its fascia and its ridge
 *   fronts   lattice (koshi: slats over a dark recess, its rails), inuyarai (the curved bamboo guard at its foot),
 *            mushiko (a plastered window of thick bars), noren (the split curtain over a shop's door), lantern (chōchin)
 *   builders machiyaOf (a townhouse: its main house, corridor, back wing, storehouse and back wall: dark timber, its
 *            upper front in plaster on the region's share), ieOf (a free-standing house, its veranda, its block wall and
 *            gate), hallOf (a shrine's hall on its platform), toriiOf (in its own frame), toroAt and poleAt (world-placed)
 *
 * A face's `out` is the way it faces (a hint for its winding, the scene's `want`); its `role` its group and its finish.
 */
const F = (c, out, role, hex) => ({ c, out, role, hex });
const roll = (R, [lo, hi]) => lo + (hi - lo) * R();
const pick = (R, xs) => xs[Math.floor(R() * xs.length) % xs.length];
const T = (deg) => Math.tan((deg * Math.PI) / 180);
// a roof covering's thickness over its soffit (m)
const LIFT = 0.14;

/** A box [u0, u1] × [v0, v1] × [z0, z1], its sides (an underside where it stands off the ground); `skip` the sides it leaves out ('-v', '+v', '-u', '+u', 'top', 'bottom'). */
export function box(u0, v0, u1, v1, z0, z1, role, hex, skip = []) {
  const out = [], s = new Set(skip);
  if (!s.has('-v')) out.push(F([[u0, v0, z0], [u1, v0, z0], [u1, v0, z1], [u0, v0, z1]], [0, -1, 0], role, hex));
  if (!s.has('+v')) out.push(F([[u1, v1, z0], [u0, v1, z0], [u0, v1, z1], [u1, v1, z1]], [0, 1, 0], role, hex));
  if (!s.has('-u')) out.push(F([[u0, v1, z0], [u0, v0, z0], [u0, v0, z1], [u0, v1, z1]], [-1, 0, 0], role, hex));
  if (!s.has('+u')) out.push(F([[u1, v0, z0], [u1, v1, z0], [u1, v1, z1], [u1, v0, z1]], [1, 0, 0], role, hex));
  if (!s.has('top')) out.push(F([[u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1]], [0, 0, 1], role, hex));
  // (a box off the ground, a balcony's slab, a sign, a canopy: its underside, so it is never seen through from below)
  if (z0 > FLOAT && !s.has('bottom')) out.push(F([[u0, v1, z0], [u1, v1, z0], [u1, v0, z0], [u0, v0, z0]], [0, 0, -1], role, hex));
  return out;
}
// how far off the ground a box stands before it is given its underside (m)
const FLOAT = 0.25;
/** A flat panel on a front plane v (facing −v): [u0, u1] × [z0, z1]. */
const panel = (u0, u1, z0, z1, v, role, hex) => F([[u0, v, z0], [u1, v, z0], [u1, v, z1], [u0, v, z1]], [0, -1, 0], role, hex);

/** Faces with u and v swapped (a roof whose ridge runs along v); their `out` swapped with them. */
export const swapUV = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [v, u, z]), out: [f.out[1], f.out[0], f.out[2]] }));

/**
 * A gable roof (kirizuma) over [u0, u1] × [v0, v1], its eaves at z0 on the walls, its ridge along u; overhangs `of`
 * (front, −v), `ob` (back) and `os` (each end); `gables` [−u, +u] whether its end walls' triangles are drawn.
 */
export function gableRoof({ u0, u1, v0, v1, z0, pitch, of = 0.6, ob = 0.6, os = 0, gables = [true, true], hex, ridgeHex, gableHex, under }) {
  const t = T(pitch), vm = (v0 + v1) / 2, zr = z0 + (vm - v0) * t, zf = z0 - of * t, zb = z0 - ob * t, a0 = u0 - os, a1 = u1 + os, out = [];
  out.push(F([[a0, v0 - of, zf + LIFT], [a1, v0 - of, zf + LIFT], [a1, vm, zr + LIFT], [a0, vm, zr + LIFT]], [0, -t, 1], 'roof', hex));
  out.push(F([[a1, v1 + ob, zb + LIFT], [a0, v1 + ob, zb + LIFT], [a0, vm, zr + LIFT], [a1, vm, zr + LIFT]], [0, t, 1], 'roof', hex));
  // the soffits under the eaves, the fascias at their edges
  out.push(F([[a0, v0 - of, zf], [a0, v0, z0], [a1, v0, z0], [a1, v0 - of, zf]], [0, 0.2, -1], 'soffit', under));
  out.push(F([[a1, v1 + ob, zb], [a1, v1, z0], [a0, v1, z0], [a0, v1 + ob, zb]], [0, -0.2, -1], 'soffit', under));
  out.push(F([[a0, v0 - of, zf], [a1, v0 - of, zf], [a1, v0 - of, zf + LIFT], [a0, v0 - of, zf + LIFT]], [0, -1, 0], 'fascia', ridgeHex));
  out.push(F([[a1, v1 + ob, zb], [a0, v1 + ob, zb], [a0, v1 + ob, zb + LIFT], [a1, v1 + ob, zb + LIFT]], [0, 1, 0], 'fascia', ridgeHex));
  // the end walls' triangles; beyond them a verge's edge and its underside where the roof overhangs its ends
  if (gables[0]) out.push(F([[u0, v1, z0], [u0, v0, z0], [u0, vm, zr]], [-1, 0, 0], 'gable', gableHex));
  if (gables[1]) out.push(F([[u1, v0, z0], [u1, v1, z0], [u1, vm, zr]], [1, 0, 0], 'gable', gableHex));
  if (os > 0) for (const [a, s] of [[a0, -1], [a1, 1]]) {
    out.push(F([[a, v0 - of, zf], [a, vm, zr], [a, vm, zr + LIFT], [a, v0 - of, zf + LIFT]], [s, 0, 0], 'fascia', ridgeHex));
    out.push(F([[a, vm, zr], [a, v1 + ob, zb], [a, v1 + ob, zb + LIFT], [a, vm, zr + LIFT]], [s, 0, 0], 'fascia', ridgeHex));
    const b = s < 0 ? u0 : u1;
    out.push(F([[a, v0 - of, zf], [b, v0 - of, zf], [b, vm, zr], [a, vm, zr]], [0, 0.3, -1], 'soffit', under));
    out.push(F([[a, vm, zr], [b, vm, zr], [b, v1 + ob, zb], [a, v1 + ob, zb]], [0, -0.3, -1], 'soffit', under));
  }
  out.push(...box(a0 - 0.05, vm - 0.17, a1 + 0.05, vm + 0.17, zr + LIFT - 0.05, zr + LIFT + 0.3, 'ridge', ridgeHex));
  return { faces: out, top: zr + LIFT + 0.3 };
}

/**
 * A hip-and-gable roof (irimoya) over [u0, u1] × [v0, v1], its eaves `o` out all round at one height below z0, its ridge
 * along u: its hips rise `fr` of the way, and above them a gable (its triangle, the tsuma) set in from each end.
 */
export function irimoyaRoof({ u0, u1, v0, v1, z0, pitch, o = 0.6, fr = 0.5, hex, ridgeHex, gableHex, under }) {
  const t = T(pitch), a0 = u0 - o, a1 = u1 + o, b0 = v0 - o, b1 = v1 + o, ze = z0 - o * t, H = (b1 - b0) / 2, vm = (b0 + b1) / 2;
  const h1 = Math.min(fr * H, (a1 - a0) / 2 - 0.3), zr = ze + H * t, zb = ze + h1 * t, g0 = a0 + h1, g1 = a1 - h1, L = LIFT, out = [];
  const up = (p) => [p[0], p[1], p[2] + L];
  out.push(F([[a0, b0, ze], [a1, b0, ze], [g1, b0 + h1, zb], [g1, vm, zr], [g0, vm, zr], [g0, b0 + h1, zb]].map(up), [0, -t, 1], 'roof', hex));
  out.push(F([[a1, b1, ze], [a0, b1, ze], [g0, b1 - h1, zb], [g0, vm, zr], [g1, vm, zr], [g1, b1 - h1, zb]].map(up), [0, t, 1], 'roof', hex));
  out.push(F([[a0, b1, ze], [a0, b0, ze], [g0, b0 + h1, zb], [g0, b1 - h1, zb]].map(up), [-t, 0, 1], 'roof', hex));
  out.push(F([[a1, b0, ze], [a1, b1, ze], [g1, b1 - h1, zb], [g1, b0 + h1, zb]].map(up), [t, 0, 1], 'roof', hex));
  // the gables set in above the hips
  out.push(F([[g0, b1 - h1, zb + L], [g0, b0 + h1, zb + L], [g0, vm, zr + L]], [-1, 0, 0], 'gable', gableHex));
  out.push(F([[g1, b0 + h1, zb + L], [g1, b1 - h1, zb + L], [g1, vm, zr + L]], [1, 0, 0], 'gable', gableHex));
  // the soffit all round, from the walls' top to the eaves; the fascia round the eaves
  const W = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], E = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  for (let k = 0; k < 4; k++) {
    const i = (k + 1) % 4, n = [[0, -1], [1, 0], [0, 1], [-1, 0]][k];
    out.push(F([[...E[k], ze], [...W[k], z0], [...W[i], z0], [...E[i], ze]], [-n[0] * 0.2, -n[1] * 0.2, -1], 'soffit', under));
    out.push(F([[...E[k], ze], [...E[i], ze], [...E[i], ze + L], [...E[k], ze + L]], [n[0], n[1], 0], 'fascia', ridgeHex));
  }
  out.push(...box(g0 - 0.1, vm - 0.18, g1 + 0.1, vm + 0.18, zr + L - 0.05, zr + L + 0.32, 'ridge', ridgeHex));
  return { faces: out, top: zr + L + 0.32 };
}

/** A pent roof (hisashi) along the front plane v from u0 to u1, its top on the wall at z, `p` out, at `pitch`. */
export function pentRoof({ u0, u1, v = 0, z, p = 0.9, pitch = 18, hex, ridgeHex, under, ends = true }) {
  const t = T(pitch), ze = z - p * t, L = LIFT * 0.8, out = [];
  out.push(F([[u0, v - p, ze + L], [u1, v - p, ze + L], [u1, v, z + L], [u0, v, z + L]], [0, -1, 1 / t], 'roof', hex));
  out.push(F([[u0, v - p, ze], [u0, v, z], [u1, v, z], [u1, v - p, ze]], [0, 0.2, -1], 'soffit', under));
  out.push(F([[u0, v - p, ze], [u1, v - p, ze], [u1, v - p, ze + L], [u0, v - p, ze + L]], [0, -1, 0], 'fascia', ridgeHex));
  if (ends) for (const [u, s] of [[u0, -1], [u1, 1]]) out.push(F([[u, v, z], [u, v - p, ze], [u, v - p, ze + L], [u, v, z + L]], [s, 0, 0], 'fascia', ridgeHex));
  out.push(...box(u0, v - 0.14, u1, v, z + L - 0.02, z + L + 0.1, 'ridge', ridgeHex, ['-u', '+u']));
  return out;
}

/** A lattice (koshi) on the front plane v over [u0, u1] × [z0, z1]: its dark recess, its slats `pitch` apart, its rails. */
export function lattice(u0, u1, z0, z1, v, hex, recessHex, pitch = 0.11) {
  const out = [panel(u0, u1, z0, z1, v - 0.005, 'recess', recessHex)], s = 0.045, d = 0.06;
  const n = Math.max(2, Math.round((u1 - u0) / pitch));
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; out.push(panel(Math.max(u0, u - s / 2), Math.min(u1, u + s / 2), z0, z1, v - d, 'lattice', hex)); }
  for (const [a, b] of [[z0, z0 + 0.08], [z1 - 0.08, z1]]) out.push(...box(u0 - 0.03, v - d - 0.03, u1 + 0.03, v, a, b, 'lattice', hex, ['+v']));
  return out;
}

/** The curved bamboo guard (inuyarai) at a lattice's foot: from the wall at `h` out `p` to the lane, in two bends. */
export function inuyarai(u0, u1, v, h, p, hex) {
  const pts = [[v, h], [v - p * 0.55, h * 0.72], [v - p, 0.02]], out = [];
  for (let i = 0; i + 1 < pts.length; i++) { const [va, za] = pts[i], [vb, zb] = pts[i + 1]; out.push(F([[u0, vb, zb], [u1, vb, zb], [u1, va, za], [u0, va, za]], [0, -1, 0.6], 'bamboo', hex)); }
  return out;
}

/** A plastered window of thick bars (mushiko-mado) centred at u, z on the plane v. */
export function mushiko(u, z, w, h, v, plaster, recessHex) {
  const out = [panel(u - w / 2, u + w / 2, z - h / 2, z + h / 2, v - 0.004, 'recess', recessHex)], n = Math.max(3, Math.round(w / 0.17)), b = 0.075;
  for (let i = 0; i < n; i++) { const c = u - w / 2 + (w * (i + 0.5)) / n; out.push(...box(c - b / 2, v - 0.05, c + b / 2, v, z - h / 2, z + h / 2, 'plaster', plaster, ['+v', 'top'])); }
  return out;
}

/** A shop's split curtain (noren) over its door [u0, u1], hanging from z1 down `h`, its rod. */
export function noren(u0, u1, z1, h, v, hex, rodHex) {
  const n = (u1 - u0) > 1.6 ? 3 : 2, gap = 0.04, w = (u1 - u0 - gap * (n - 1)) / n, out = [];
  for (let i = 0; i < n; i++) { const a = u0 + i * (w + gap); out.push(panel(a, a + w, z1 - h, z1, v, 'noren', hex)); }
  out.push(...box(u0 - 0.08, v - 0.03, u1 + 0.08, v + 0.03, z1, z1 + 0.04, 'timber', rodHex, ['+v']));
  return out;
}

/** A paper lantern (chōchin): a six-sided drum at u, v, its bottom at z, and the bracket it hangs from. */
export function lantern(u, v, z, hex, capHex, wall = 0) {
  const r = 0.2, h = 0.55, out = [], ring = (zz) => Array.from({ length: 6 }, (_, k) => [u + r * Math.cos((k * Math.PI) / 3), v + r * Math.sin((k * Math.PI) / 3), zz]);
  const lo = ring(z + 0.06), hi = ring(z + h - 0.06);
  for (let k = 0; k < 6; k++) { const i = (k + 1) % 6, m = (k + 0.5) * Math.PI / 3; out.push(F([lo[k], lo[i], hi[i], hi[k]], [Math.cos(m), Math.sin(m), 0], 'lantern', hex)); }
  out.push(...box(u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8, z, z + 0.06, 'timber', capHex, []), ...box(u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8, z + h - 0.06, z + h, 'timber', capHex));
  // (its bracket back to the wall at v = `wall`)
  out.push(...box(u - 0.025, v, u + 0.025, wall, z + h, z + h + 0.04, 'timber', capHex, ['+v']));
  return out;
}

/** What a building hands the scene: its faces, its boxes (colliders, in its frame), its door (u, v), its height. */
const built = (faces, boxes, door, top) => ({ faces, boxes, door, top });

/**
 * A TOWNHOUSE (machiya) on its lot's plan (design.js machiyaPlan): its main house built to the lane under its tile, its
 * ground storey a shop (its noren and sign) or a lattice-fronted room, a pent roof over it, a low upper storey of dark
 * timber under a lattice window (on the region's share plaster and barred windows), firewall wings (udatsu) on a few;
 * its corridor along the court, its back wing, its whitewashed storehouse, its back wall.
 */
export function machiyaOf(pl, Rg, R) {
  const { w, d, plan: P, shop } = pl, C = Rg.paint, out = [], boxes = [];
  const g = 3.0, uH = roll(R, [2.0, 2.4]), z0 = g + uH, h = P.house[3], timber = pick(R, C.timber), plaster = pick(R, C.plaster), lat = pick(R, C.lattice);
  // (its upper storey's front in plaster on a share of the street (the region's), else dark timber like the rest of it)
  const plastered = R() < Rg.plaster;
  const pitch = Rg.pitch.main, roofArgs = { hex: C.tile, ridgeHex: C.ridge, gableHex: timber, under: timber };
  // the main house: its party walls and its back of dark timber, its front composed
  out.push(...box(0, 0, w, h, 0, z0, 'timber', timber, ['-v', 'top']));
  out.push(panel(0, w, 0, g, 0, 'timber', timber), panel(0, w, g, z0, 0, plastered ? 'plaster' : 'timber', plastered ? plaster : timber));
  const dw = Math.max(1.4, Math.min(2.2, w * 0.32)), du = P.side === 'L' ? 0.35 : w - 0.35 - dw;
  out.push(panel(du, du + dw, 0.02, 2.3, -0.01, 'recess', C.recess));
  // its ground storey's lattice either side of the door (a house's over its door too, a shade lighter)
  const bays = [[0.3, du - 0.15], [du + dw + 0.15, w - 0.3]].filter(([a, b]) => b - a > 0.5);
  for (const [a, b] of bays) out.push(...lattice(a, b, 0.42, 2.45, 0, lat, C.recess));
  if (!shop) out.push(...lattice(du, du + dw, 0.05, 2.3, -0.02, timber, C.recess, 0.16));
  // (a house's foot guarded by its inuyarai; a shop's door under its noren, its sign on its pent roof)
  if (!shop && R() < 0.6) for (const [a, b] of bays) out.push(...inuyarai(a, b, 0, 0.85, 0.42, C.bamboo));
  if (shop) {
    out.push(...noren(du + 0.05, du + dw - 0.05, 2.25, 0.85, -0.16, pick(R, C.noren), timber));
    if (R() < 0.55) { const sw = Math.min(2.2, w * 0.45); out.push(...box(w / 2 - sw / 2, -0.32, w / 2 + sw / 2, -0.22, g + 0.05, g + 0.6, 'sign', timber)); }
  }
  if (R() < 0.35) { const lu = P.side === 'L' ? du + dw + 0.35 : du - 0.35; out.push(...lantern(lu, -0.45, 1.75, pick(R, C.lantern), C.black)); }
  out.push(...pentRoof({ u0: 0, u1: w, z: g - 0.12, p: 0.95, pitch: Rg.pitch.pent, hex: C.tile, ridgeHex: C.ridge, under: timber, ends: false }));
  // its upper storey: a plastered front's barred windows (or a lattice across it); a timber front's lattice window
  if (plastered && R() < 0.65) { const n = w > 5.8 ? 2 : 1, ww = Math.min(1.25, (w - 1.2) / n - 0.3); for (let i = 0; i < n; i++) out.push(...mushiko((w * (i + 0.5)) / n, g + uH * 0.52, ww, uH * 0.36, 0, plaster, C.recess)); }
  else out.push(...lattice(0.5, w - 0.5, g + 0.35, z0 - 0.3, 0, lat, C.recess, 0.1));
  // its firewall wings (udatsu): a plastered wing each side of its upper storey, under its own little tile cap
  if (R() < 0.18) for (const [a, b] of [[0, 0.32], [w - 0.32, w]]) {
    out.push(...box(a, -0.55, b, 2.4, g, z0 + 0.4, 'plaster', plaster, ['top']));
    out.push(...box(a - 0.06, -0.62, b + 0.06, 2.4, z0 + 0.4, z0 + 0.52, 'ridge', C.ridge));
  }
  const R1 = gableRoof({ u0: 0, u1: w, v0: 0, v1: h, z0, pitch, of: 0.75, ob: 0.5, ...roofArgs });
  out.push(...R1.faces);
  boxes.push([0, 0, w, h, R1.top]);
  // its corridor along its court, its back wing
  const [k0, kv0, k1, kv1] = P.corridor;
  out.push(...box(k0, kv0, k1, kv1, 0, 2.5, 'timber', timber, ['-v', '+v']), ...box(k0 - 0.1, kv0, k1 + 0.1, kv1, 2.5, 2.62, 'ridge', C.tile));
  boxes.push([k0, kv0, k1, kv1, 2.62]);
  const [, wv0, , wv1] = P.wing, zw = P.wingStoreys === 2 ? g + uH : g;
  out.push(...box(0, wv0, w, wv1, 0, zw, 'timber', timber, ['top']));
  const R2 = gableRoof({ u0: 0, u1: w, v0: wv0, v1: wv1, z0: zw, pitch, of: 0.45, ob: 0.45, ...roofArgs });
  out.push(...R2.faces);
  boxes.push([0, wv0, w, wv1, R2.top]);
  // its storehouse (kura): whitewashed over a dark skirt, small shuttered windows, a heavy gable
  if (P.kura) {
    const [a0, b0, a1, b1] = P.kura, kh = 5.9, along = a1 - a0 >= b1 - b0;
    out.push(...box(a0, b0, a1, b1, 1.05, kh, 'plaster', C.kura, ['top']), ...box(a0 - 0.03, b0 - 0.03, a1 + 0.03, b1 + 0.03, 0, 1.05, 'skirt', C.skirt, ['top']));
    out.push(panel((a0 + a1) / 2 - 0.35, (a0 + a1) / 2 + 0.35, kh - 2.0, kh - 1.2, b0 - 0.02, 'recess', C.recess), panel((a0 + a1) / 2 - 0.45, (a0 + a1) / 2 - 0.35, kh - 2.05, kh - 1.15, b0 - 0.06, 'skirt', C.skirt));
    const kr = along ? gableRoof({ u0: a0, u1: a1, v0: b0, v1: b1, z0: kh, pitch: Rg.pitch.kura, of: 0.5, ob: 0.5, os: 0.35, hex: C.tile, ridgeHex: C.ridge, gableHex: C.kura, under: C.kura })
      : (() => { const r = gableRoof({ u0: b0, u1: b1, v0: a0, v1: a1, z0: kh, pitch: Rg.pitch.kura, of: 0.5, ob: 0.5, os: 0.35, hex: C.tile, ridgeHex: C.ridge, gableHex: C.kura, under: C.kura }); return { faces: swapUV(r.faces), top: r.top }; })();
    out.push(...kr.faces);
    boxes.push([a0, b0, a1, b1, kr.top]);
  }
  // its back wall: an earthen wall under a little tile cap, or a bamboo fence
  if (R() < 0.6) out.push(...box(0, d - 0.35, w, d, 0, 1.7, 'wall', C.wall, ['-u', '+u']), ...box(0, d - 0.48, w, d + 0.13, 1.7, 1.84, 'ridge', C.tile, ['-u', '+u']));
  else out.push(...box(0, d - 0.06, w, d, 0, 1.6, 'bamboo', C.bamboo, ['-u', '+u']));
  return built(out, boxes, [du + dw / 2, 0], Math.max(R1.top, R2.top));
}

/**
 * A FREE-STANDING HOUSE (ie) on its lot's plan (design.js iePlan): two storeys of siding under a hip-and-gable tile
 * roof, a pent roof and a veranda (engawa) on its garden side, its sliding glass onto the garden, its door under a little
 * canopy, a block wall round its lot with its gate by its car's stall.
 */
export function ieOf(pl, Rg, R) {
  const { w, d, plan: P } = pl, C = Rg.paint, I = { storeyH: 2.8 }, out = [], boxes = [];
  const [u0, v0, u1, v1] = P.body, zt = I.storeyH * P.storeys, siding = pick(R, C.siding), plaster = pick(R, C.plaster);
  // its garden side: the body's side toward its garden (toward the lane, or away)
  const gardenFront = v0 > P.stall[3] + 0.5 ? false : true, gv = gardenFront ? v0 : v1, gs = gardenFront ? -1 : 1;
  out.push(...box(u0, v0, u1, v1, 0.45, zt, 'siding', siding, ['top']), ...box(u0 - 0.04, v0 - 0.04, u1 + 0.04, v1 + 0.04, 0, 0.45, 'skirt', C.block, ['top']));
  // its windows: the garden side's sliding glass and the upper storey's, a small window on each other side
  const pane = (a, b, z0, z1, v, s) => F([[a, v + s * 0.01, z0], [b, v + s * 0.01, z0], [b, v + s * 0.01, z1], [a, v + s * 0.01, z1]], [0, s, 0], 'glass', C.glass);
  const span = u1 - u0;
  for (const z of [[0.6, 2.5], [I.storeyH + 0.8, I.storeyH + 2.0]]) for (const f of [0.18, 0.55]) out.push(pane(u0 + span * f, u0 + span * (f + 0.3), z[0], z[1], gv, gs));
  for (const z of [[1.2, 2.1], [I.storeyH + 1.0, I.storeyH + 1.9]]) out.push(pane(u0 + span * 0.4, u0 + span * 0.6, z[0], z[1], gardenFront ? v1 : v0, -gs));
  // its veranda and the pent roof over it along the garden side
  const ev = gardenFront ? [v0 - 0.9, v0] : [v1, v1 + 0.9];
  out.push(...box(u0 + 0.2, ev[0], u1 - 0.2, ev[1], 0, 0.45, 'timber', pick(R, C.timber)));
  const pent = pentRoof({ u0: u0 + 0.1, u1: u1 - 0.1, z: I.storeyH - 0.05, p: 1.0, pitch: Rg.pitch.pent, hex: C.tile, ridgeHex: C.ridge, under: plaster });
  out.push(...(gardenFront ? pent.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) })) : pent.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v1 - v, z]), out: [f.out[0], -f.out[1], f.out[2]] }))));
  // its door on the side toward its stall, under a little canopy
  const du = P.stall[0] > u0 ? u1 : u0, ds = du === u1 ? 1 : -1, dvc = (v0 + v1) / 2;
  out.push(F([[du + ds * 0.01, dvc - 0.5, 0.45], [du + ds * 0.01, dvc + 0.5, 0.45], [du + ds * 0.01, dvc + 0.5, 2.5], [du + ds * 0.01, dvc - 0.5, 2.5]], [ds, 0, 0], 'recess', C.recess));
  out.push(...box(Math.min(du, du + ds * 0.9), dvc - 0.8, Math.max(du, du + ds * 0.9), dvc + 0.8, 2.7, 2.8, 'ridge', C.ridge));
  // its roof: a hip-and-gable, its ridge along its longer side
  const along = span >= v1 - v0;
  const rA = { z0: zt, pitch: Rg.pitch.ie, o: 0.65, fr: 0.5, hex: C.tile, ridgeHex: C.ridge, gableHex: siding, under: plaster };
  const RF = along ? irimoyaRoof({ u0, u1, v0, v1, ...rA }) : (() => { const r = irimoyaRoof({ u0: v0, u1: v1, v0: u0, v1: u1, ...rA }); return { faces: swapUV(r.faces), top: r.top }; })();
  out.push(...RF.faces);
  boxes.push([u0, v0, u1, v1, RF.top]);
  // its block wall round its lot, open at its gate
  const bw = 0.15, bh = 1.2, [ga, gb] = P.gate;
  for (const [a, b] of [[0, Math.max(0, ga)], [Math.min(w, gb), w]]) if (b - a > 0.2) out.push(...box(a, 0, b, bw, 0, bh, 'block', C.block));
  out.push(...box(0, bw, bw, d - bw, 0, bh, 'block', C.block, ['-v', '+v']), ...box(w - bw, bw, w, d - bw, 0, bh, 'block', C.block, ['-v', '+v']), ...box(0, d - bw, w, d, 0, bh, 'block', C.block));
  return built(out, boxes, [du, dvc], RF.top);
}

/** A SHRINE'S HALL (haiden) in its own frame (front −v): its platform on posts, its body, its steps, its copper roof. */
export function hallOf(W, D, Rg) {
  const C = Rg.paint, out = [], wood = '#7a5236', fl = 0.95;
  out.push(...box(0, 0, W, D, 0, fl, 'timber', C.black));
  out.push(...box(0.7, 0.7, W - 0.7, D - 0.7, fl, fl + 3.4, 'timber', wood, ['top']));
  out.push(...lattice(1.4, W - 1.4, fl + 0.3, fl + 2.7, 0.69, '#5a3a26', C.recess, 0.14));
  for (let i = 0; i < 4; i++) out.push(...box(W / 2 - 1.6, -0.35 * (i + 1), W / 2 + 1.6, -0.35 * i, 0, fl - (fl / 4) * i, 'timber', wood));
  // its posts at the platform's corners, vermilion
  for (const [a, b] of [[0.7, 0.7], [W - 0.95, 0.7], [0.7, D - 0.95], [W - 0.95, D - 0.95]]) out.push(...box(a, b, a + 0.25, b + 0.25, fl, fl + 3.4, 'torii', C.torii, ['top']));
  const RF = irimoyaRoof({ u0: 0.7, u1: W - 0.7, v0: 0.7, v1: D - 0.7, z0: fl + 3.4, pitch: 32, o: 1.4, fr: 0.5, hex: C.copper, ridgeHex: C.black, gableHex: wood, under: wood });
  out.push(...RF.faces.map((f) => (f.role === 'roof' ? { ...f, role: 'copper' } : f)));
  return built(out, [[0, 0, W, D, RF.top]], [W / 2, -1.4], RF.top);
}

/** A torii in its own frame: its way along v through its middle (u = 0), its posts `span` apart across it at v = 0. */
export function toriiOf(Rg, span = 4.2) {
  const C = Rg.paint, out = [], hs = span / 2, P = 0.21;
  for (const s of [-1, 1]) out.push(...box(s * hs - P, -P, s * hs + P, P, 0, 4.7, 'torii', C.torii, ['top']));
  out.push(...box(-hs - 0.55, -0.14, hs + 0.55, 0.14, 3.6, 3.88, 'torii', C.torii));
  out.push(...box(-hs - 0.95, -0.24, hs + 0.95, 0.24, 4.55, 4.82, 'torii', C.torii));
  out.push(...box(-hs - 1.15, -0.3, hs + 1.15, 0.3, 4.82, 5.02, 'ridge', C.black));
  out.push(...box(-0.32, -0.11, 0.32, 0.11, 3.88, 4.55, 'torii', C.black));
  return out;
}

/** A stone lantern (tōrō) at (x, y): its base, its post, its platform, its firebox, its cap and its jewel. */
export function toroAt(x, y, z, hex, recessHex, s = 1) {
  const b = (r, z0, z1, role = 'stone', h = hex) => box(x - r * s, y - r * s, x + r * s, y + r * s, z + z0 * s, z + z1 * s, role, h);
  return [...b(0.38, 0, 0.22), ...b(0.14, 0.22, 1.05), ...b(0.32, 1.05, 1.2), ...b(0.22, 1.2, 1.58), ...b(0.16, 1.28, 1.5, 'recess', recessHex).filter((f) => f.out[2] === 0), ...b(0.44, 1.58, 1.72), ...b(0.2, 1.72, 1.86), ...b(0.07, 1.86, 2.0)];
}

/** A concrete utility pole at (x, y): its crossarm across the wire's run (`axis` the run's), its transformer on some. */
export function poleAt(x, y, z, Rg, { can = false } = {}) {
  const C = Rg.paint, out = [...box(x - 0.15, y - 0.15, x + 0.15, y + 0.15, z, z + 10, 'pole', C.pole)];
  out.push(...box(x - 0.06, y - 0.85, x + 0.06, y + 0.85, z + 9.2, z + 9.34, 'pole', C.pole));
  if (can) out.push(...box(x + 0.15, y - 0.28, x + 0.62, y + 0.28, z + 7.0, z + 7.9, 'pole', '#8d918f'));
  return { faces: out, wires: [-0.75, 0, 0.75].map((o) => [x, y + o, z + 9.36]).concat([[x, y + 0.2, z + 6.6]]) };
}

// ── the contemporary lots ─────────────────────────────────────────────────────────────────────────────────────────────
// a shop building's storeys (m): its ground storey's, each over it; a parapet over its flat roof
const STOREY = Object.freeze({ ground: 3.3, upper: 2.9, parapet: 0.7 });
// the cladding a contemporary building wears (its face group, a tile each): one of these by its dice
export const CLADS = Object.freeze(['clad-a', 'clad-b', 'clad-c']);

/** A vending machine in its lot's frame at u, v (its back to +v), its body's colour, its lit front. */
export function vendingAt(u, v, hex, C) {
  return [...box(u, v, u + 1.0, v + 0.72, 0, 1.83, 'vending', hex, []), panel(u + 0.08, u + 0.92, 0.95, 1.7, v - 0.01, 'lit', '#eef2f4'), panel(u + 0.15, u + 0.85, 1.05, 1.6, v - 0.02, 'recess', C.glass), panel(u + 0.1, u + 0.9, 0.2, 0.45, v - 0.01, 'recess', C.recess)];
}

/** A flat roof's slab and its parapet over [u0, u1] × [v0, v1] at z (its top), in its lot's frame. */
function flatRoof(u0, v0, u1, v1, z, C, front = true) {
  const p = STOREY.parapet, t = 0.18, out = [F([[u0, v0, z + 0.02], [u1, v0, z + 0.02], [u1, v1, z + 0.02], [u0, v1, z + 0.02]], [0, 0, 1], 'flatroof', C.flatroof)];
  out.push(...box(u0, v1 - t, u1, v1, z, z + p, 'concrete', C.concrete), ...box(u0, v0 + t, u0 + t, v1 - t, z, z + p, 'concrete', C.concrete, ['-v', '+v']), ...box(u1 - t, v0 + t, u1, v1 - t, z, z + p, 'concrete', C.concrete, ['-v', '+v']));
  if (front) out.push(...box(u0, v0, u1, v0 + t, z, z + p, 'concrete', C.concrete, ['-v']));
  return out;
}

/** Aluminium windows on a wall plane v over [u0, u1] at a storey's floor z: n panes and their frames, on the wall's
 *  front (s −1, facing −v) or its back (s +1). */
function windows(u0, u1, z, v, n, C, s = -1) {
  const out = [], w = (u1 - u0) / n, pane = (a, b, z0, z1, dv, role, hex) => F([[a, v + s * dv, z0], [b, v + s * dv, z0], [b, v + s * dv, z1], [a, v + s * dv, z1]], [0, s, 0], role, hex);
  for (let i = 0; i < n; i++) { const a = u0 + w * i + w * 0.15, b = u0 + w * (i + 1) - w * 0.15; out.push(pane(a, b, z + 0.8, z + 2.2, 0.02, 'glass', C.glass), pane(a - 0.05, b + 0.05, z + 0.75, z + 0.8, 0.04, 'alu', C.alu), pane(a - 0.05, b + 0.05, z + 2.2, z + 2.25, 0.04, 'alu', C.alu)); }
  return out;
}

/**
 * A SHOP BUILDING (tenpo) built to the lane: its shopfront glazed behind its roller shutter's box under its sign band,
 * a blade sign on some; its upper storeys clad (tile or panel) with aluminium windows, a balcony with its air conditioner
 * on some; bare concrete at its sides and back; a flat roof behind its parapet, a water tank on some.
 */
export function tenpoOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, , , bd] = P.body, n = P.storeys, top = STOREY.ground + (n - 1) * STOREY.upper;
  const k = Math.floor(R() * CLADS.length), clad = CLADS[k], cladHex = C.cladding[k % C.cladding.length], sign = pick(R, C.sign);
  out.push(...box(0, 0, w, bd, 0, top, 'concrete', C.concrete, ['-v', 'top']), panel(0, w, STOREY.ground, top, 0, clad, cladHex));
  out.push(...flatRoof(0, 0, w, bd, top, C));
  // its shopfront: piers at its sides, its glass and its door, the shutter's box and the sign band over them
  out.push(...box(0, -0.12, 0.3, 0, 0, STOREY.ground, clad, cladHex, ['+v']), ...box(w - 0.3, -0.12, w, 0, 0, STOREY.ground, clad, cladHex, ['+v']));
  out.push(panel(0.3, w - 0.3, 0.05, 2.55, -0.02, 'glass', C.glass));
  for (let u = 0.3 + 1.6; u < w - 0.6; u += 1.6) out.push(panel(u - 0.03, u + 0.03, 0.05, 2.55, -0.04, 'alu', C.alu));
  out.push(...box(0.3, -0.32, w - 0.3, 0, 2.6, 2.88, 'shutter', C.shutter, ['+v']), ...box(0.1, -0.38, w - 0.1, -0.12, 2.9, 3.28, 'sign', sign, ['+v']));
  if (R() < 0.45) { const sh = Math.min(3.2, top - STOREY.ground - 0.2); out.push(...box(w - 0.32, -1.05, w - 0.2, -0.3, STOREY.ground + 0.2, STOREY.ground + 0.2 + sh, 'sign', pick(R, C.sign))); }
  // its upper storeys: windows, a balcony and its air conditioner on some
  for (let f = 1; f < n; f++) {
    const z = STOREY.ground + (f - 1) * STOREY.upper, nw = w > 6.5 ? 2 : 1;
    out.push(...windows(0.4, w - 0.4, z, 0, nw, C));
    if (R() < 0.4) {
      out.push(...box(0.25, -0.9, w - 0.25, 0, z - 0.02, z + 0.14, 'concrete', C.concrete, ['+v']), ...box(0.25, -0.92, w - 0.25, -0.86, z + 0.14, z + 1.1, 'rail', C.rail, ['+v']));
      out.push(...box(w - 1.25, -0.75, w - 0.4, -0.45, z + 0.14, z + 0.74, 'alu', '#e4e6e7'));
    } else if (R() < 0.5) out.push(...box(w - 1.1, -0.35, w - 0.3, 0, z + 0.3, z + 0.9, 'alu', '#e4e6e7', ['+v']));
  }
  if (R() < 0.3) out.push(...box(w * 0.5 - 0.6, bd - 2.2, w * 0.5 + 0.6, bd - 1.0, top, top + 1.4, 'alu', '#d9dcde'));
  return built(out, [[0, 0, w, bd, top + STOREY.parapet]], [w / 2, 0], top + STOREY.parapet);
}

/** A COIN CAR PARK: its stall lines and wheel stops, its pay machine, its sign on its pole, a vending machine at its corner. */
export function parkingOf(pl, Rg, R) {
  const { w, d, plan: P } = pl, C = Rg.paint, out = [], ys = P.lines ?? [];
  for (const vc of ys) {
    const v0 = vc - 2.5, v1 = vc + 2.5, us = P.slots.filter((s) => Math.abs(s[1] - vc) < 0.1).map((s) => s[0]);
    for (const u of us) {
      for (const e of [u - 1.25, u + 1.25]) out.push(F([[e - 0.06, v0, 0.03], [e + 0.06, v0, 0.03], [e + 0.06, v1, 0.03], [e - 0.06, v1, 0.03]], [0, 0, 1], 'line', C.line));
      const stop = vc < d / 2 ? v1 - 0.7 : v0 + 0.5;
      out.push(...box(u - 0.7, stop, u + 0.7, stop + 0.2, 0, 0.12, 'stone', '#e4dfd2'));
    }
  }
  // its pay machine and its sign pole at its front; a vending machine at its corner on some
  out.push(...box(0.35, 0.4, 0.95, 0.9, 0, 1.35, 'alu', '#d8d6cf'), panel(0.4, 0.9, 0.85, 1.25, 0.39, 'lit', C.glassLit));
  out.push(...box(w - 0.6, 0.35, w - 0.48, 0.47, 0, 3.2, 'pole', C.pole), ...box(w - 1.05, 0.28, w - 0.03, 0.34, 2.3, 3.3, 'sign', '#f2c230'), panel(w - 0.85, w - 0.23, 2.5, 3.1, 0.27, 'sign', '#1f5fa8'));
  if (R() < 0.5 && w > 6) out.push(...vendingAt(1.2, 0.3, pick(R, C.vending), C));
  return built(out, [], [w / 2, 0], 3.3);
}

/** An APARTMENT BLOCK (apato): two storeys of siding under a low slate roof, its units' doors along an open gallery on its
 *  lane side reached by an outside stair, its windows behind. */
export function apatoOf(pl, Rg, R) {
  const { plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, sh = 2.8, top = sh * P.storeys, siding = pick(R, C.siding);
  out.push(...box(u0, v0, u1, v1, 0, top, 'siding', siding, ['top']));
  const RF = gableRoof({ u0, u1, v0, v1, z0: top, pitch: 14, of: 0.5, ob: 0.5, os: 0.4, hex: C.ridge, ridgeHex: C.ridge, gableHex: siding, under: siding });
  out.push(...RF.faces);
  // its gallery along its front at the upper floor, its rail, the stair up to it at its end
  const gv = v0 - 1.2, units = Math.max(2, Math.floor((u1 - u0 - 2.6) / 3.4));
  out.push(...box(u0, gv, u1 - 2.6, v0, sh - 0.15, sh, 'concrete', C.concrete), ...box(u0, gv, u1 - 2.6, gv + 0.05, sh, sh + 1.05, 'rail', C.rail, ['+v']));
  out.push(F([[u1 - 2.6, gv, sh], [u1 - 2.6, v0, sh], [u1, v0, 0], [u1, gv, 0]], [1, 0, 1], 'concrete', C.concrete), F([[u1 - 2.6, gv, sh - 0.2], [u1, gv, -0.2], [u1, gv, 0], [u1 - 2.6, gv, sh]], [0, -1, 0], 'rail', C.rail));
  for (let f = 0; f < P.storeys; f++) for (let i = 0; i < units; i++) {
    const a = u0 + 0.6 + i * 3.4;
    out.push(panel(a, a + 0.85, f * sh + 0.02, f * sh + 2.0, v0 - 0.01, 'recess', '#5a5550'), panel(a + 1.4, a + 2.4, f * sh + 1.1, f * sh + 1.9, v0 - 0.01, 'glass', C.glass));
  }
  for (let f = 0; f < P.storeys; f++) out.push(...windows(u0 + 0.4, u1 - 0.4, f * sh - 0.3, v1, units, C, 1));
  if (R() < 0.4) out.push(...vendingAt(0.2, 0.35, pick(R, C.vending), C));
  return built(out, [[u0, v0, u1, v1, RF.top]], [u0 + 1, v0], RF.top);
}

/** A MANSION block: four to six storeys clad in tile, its balconies along its lane side behind frosted panels, the walls
 *  between its units', its entrance under a canopy, its flat roof. */
export function mansionOf(pl, Rg, R) {
  const { plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, sh = 2.9, top = sh * P.storeys;
  const k = Math.floor(R() * CLADS.length), clad = CLADS[k], cladHex = C.cladding[k % C.cladding.length];
  out.push(...box(u0, v0, u1, v1, 0, top, clad, cladHex, ['top']), ...flatRoof(u0, v0, u1, v1, top, C));
  const bays = Math.max(2, Math.round((u1 - u0) / 6)), bw = (u1 - u0) / bays;
  for (let f = 1; f < P.storeys; f++) {
    const z = f * sh;
    out.push(...box(u0, v0 - 1.3, u1, v0, z - 0.18, z, 'concrete', C.concrete, ['+v']), ...box(u0, v0 - 1.34, u1, v0 - 1.26, z, z + 1.1, 'frosted', C.frosted, ['+v']));
    for (let b = 1; b < bays; b++) out.push(...box(u0 + b * bw - 0.06, v0 - 1.3, u0 + b * bw + 0.06, v0, z, z + sh - 0.18, 'concrete', C.concrete, ['+v']));
    for (let b = 0; b < bays; b++) out.push(panel(u0 + b * bw + 0.5, u0 + (b + 1) * bw - 0.5, z + 0.1, z + 2.3, v0 - 0.01, 'glass', C.glass));
  }
  const ec = (u0 + u1) / 2;
  out.push(panel(ec - 1.2, ec + 1.2, 0.05, 2.4, v0 - 0.01, 'glass', C.glassLit), ...box(ec - 1.8, v0 - 1.8, ec + 1.8, v0, 2.6, 2.78, 'concrete', C.concrete, ['+v']));
  for (let b = 0; b < bays; b++) if (Math.abs(u0 + (b + 0.5) * bw - ec) > 2.5) out.push(panel(u0 + b * bw + 0.6, u0 + (b + 1) * bw - 0.6, 0.9, 2.2, v0 - 0.01, 'glass', C.glass));
  return built(out, [[u0, v0, u1, v1, top + STOREY.parapet]], [ec, v0], top + STOREY.parapet);
}

/** A CONVENIENCE STORE (konbini): a white box, its glass front under a coloured fascia band, its car park's lines before
 *  it, two vending machines by its door, its pole sign at its lot's corner. No brand: its colours its own. */
export function konbiniOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, h = 3.6, band = pick(R, C.band);
  out.push(...box(u0, v0, u1, v1, 0, h, 'concrete', '#f1efea', ['top']), ...flatRoof(u0, v0, u1, v1, h, C, false));
  out.push(panel(u0 + 0.4, u1 - 0.4, 0.05, 2.5, v0 - 0.01, 'glass', C.glassLit));
  out.push(...box(u0 - 0.1, v0 - 0.25, u1 + 0.1, v0, 2.7, h + STOREY.parapet, 'sign', '#f6f5f1', ['+v']), panel(u0 - 0.1, u1 + 0.1, 3.05, 3.45, v0 - 0.27, 'sign', band));
  for (const vc of P.lines ?? []) for (const [u] of P.slots) for (const e of [u - 1.25, u + 1.25]) out.push(F([[e - 0.06, vc - 2.5, 0.03], [e + 0.06, vc - 2.5, 0.03], [e + 0.06, vc + 2.5, 0.03], [e - 0.06, vc + 2.5, 0.03]], [0, 0, 1], 'line', C.line));
  out.push(...vendingAt(u1 - 2.4, v0 - 0.8, pick(R, C.vending), C), ...vendingAt(u1 - 1.3, v0 - 0.8, pick(R, C.vending), C));
  out.push(...box(w - 0.8, 0.5, w - 0.6, 0.7, 0, 5.2, 'pole', C.pole), ...box(w - 1.5, 0.45, w + 0.1, 0.75, 4.0, 5.6, 'sign', '#f6f5f1'), panel(w - 1.4, w, 4.5, 5.0, 0.44, 'sign', band));
  return built(out, [[u0, v0, u1, v1, h + STOREY.parapet]], [(u0 + u1) / 2, v0], 5.6);
}

/** A curve mirror at (x, y) in the world: its orange pole, its round mirror turned to `dir` (a unit vector in the plane). */
export function mirrorAt(x, y, z, dir, C) {
  const out = [...box(x - 0.04, y - 0.04, x + 0.04, y + 0.04, z, z + 2.9, 'mirror', C.mirror)], [dx, dy] = dir, p = [-dy, dx], r = 0.42, zc = z + 2.95;
  const ring = Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4; return [x + dx * 0.06 + p[0] * r * Math.cos(a), y + dy * 0.06 + p[1] * r * Math.cos(a), zc + r * Math.sin(a)]; });
  out.push(F(ring, [dx, dy, 0], 'glass', '#c9d6df'), F(ring.map(([a, b, c]) => [a - dx * 0.04, b - dy * 0.04, c]).reverse(), [-dx, -dy, 0], 'mirror', C.mirror));
  return out;
}

// ── TAIWAN's buildings ────────────────────────────────────────────────────────────────────────────────────────────────
/** A square beam from a to b (world or frame points), its half-thickness r: its four sides. */
export function beam(a, b, r, role, hex) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, t = d.map((x) => x / L);
  const up = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], p = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], pl = Math.hypot(...p) || 1, P = p.map((x) => (x / pl) * r);
  const q = [t[1] * P[2] - t[2] * P[1], t[2] * P[0] - t[0] * P[2], t[0] * P[1] - t[1] * P[0]], Q = q.map((x) => (x / (Math.hypot(...q) || 1)) * r);
  const at = (o, s1, s2) => [o[0] + P[0] * s1 + Q[0] * s2, o[1] + P[1] * s1 + Q[1] * s2, o[2] + P[2] * s1 + Q[2] * s2];
  return [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]].map(([a1, a2, b1, b2]) => F([at(a, a1, a2), at(b, a1, a2), at(b, b1, b2), at(a, b1, b2)], [P[0] * (a1 + b1) + Q[0] * (a2 + b2), P[1] * (a1 + b1) + Q[1] * (a2 + b2), P[2] * (a1 + b1) + Q[2] * (a2 + b2)], role, hex));
}

/**
 * A CURVED gable roof over [u0, u1] × [v0, v1], its ridge along u, built in strips: its ridge and its eaves lifted toward
 * its ends (`rise` the ridge's lift at an end, `sag` the eaves'), its swallowtails (`tails`) forking up off its ridge's
 * ends, its ridge a band. A Minnan temple's (tails); a hanok's and a Chinese hall's later (a gentler rise, no tails).
 */
export function curvedRoof({ u0, u1, v0, v1, z0, pitch, o = 0.9, os = 0.6, rise = 1.2, sag = 0.5, n = 10, tails = true, hex, ridgeHex, gableHex, under }) {
  const t = T(pitch), vm = (v0 + v1) / 2, zr = z0 + (vm - v0) * t, ze = z0 - o * t, a0 = u0 - os, a1 = u1 + os, out = [], L = LIFT;
  const lift = (u, k) => k * Math.abs((2 * (u - a0)) / (a1 - a0) - 1) ** 3;
  for (let i = 0; i < n; i++) {
    const ua = a0 + ((a1 - a0) * i) / n, ub = a0 + ((a1 - a0) * (i + 1)) / n, ra = zr + lift(ua, rise), rb = zr + lift(ub, rise), ea = ze + lift(ua, sag), eb = ze + lift(ub, sag);
    out.push(F([[ua, v0 - o, ea + L], [ub, v0 - o, eb + L], [ub, vm, rb + L], [ua, vm, ra + L]], [0, -t, 1], 'roof', hex));
    out.push(F([[ub, v1 + o, eb + L], [ua, v1 + o, ea + L], [ua, vm, ra + L], [ub, vm, rb + L]], [0, t, 1], 'roof', hex));
    out.push(F([[ua, v0 - o, ea], [ua, vm, ra], [ub, vm, rb], [ub, v0 - o, eb]], [0, 0.2, -1], 'soffit', under), F([[ub, v1 + o, eb], [ub, vm, rb], [ua, vm, ra], [ua, v1 + o, ea]], [0, -0.2, -1], 'soffit', under));
    out.push(F([[ua, v0 - o, ea], [ub, v0 - o, eb], [ub, v0 - o, eb + L], [ua, v0 - o, ea + L]], [0, -1, 0], 'fascia', ridgeHex), F([[ub, v1 + o, eb], [ua, v1 + o, ea], [ua, v1 + o, ea + L], [ub, v1 + o, eb + L]], [0, 1, 0], 'fascia', ridgeHex));
    // (its ridge: a band riding its line)
    for (const s of [-1, 1]) out.push(F([[ua, vm + s * 0.22, ra + L], [ub, vm + s * 0.22, rb + L], [ub, vm + s * 0.22, rb + L + 0.55], [ua, vm + s * 0.22, ra + L + 0.55]], [0, s, 0], 'ridge', ridgeHex));
    out.push(F([[ua, vm - 0.22, ra + L + 0.55], [ub, vm - 0.22, rb + L + 0.55], [ub, vm + 0.22, rb + L + 0.55], [ua, vm + 0.22, ra + L + 0.55]], [0, 0, 1], 'ridge', ridgeHex));
  }
  // its end walls' triangles under its lifted verges
  const re0 = zr + lift(a0, rise), ee0 = ze + lift(a0, sag);
  for (const [u, s] of [[u0, -1], [u1, 1]]) out.push(F([[u, v0, z0], [u, v1, z0], [u, vm, zr + lift(u, rise)]], [s, 0, 0], 'gable', gableHex));
  // its swallowtails: off each ridge end, a fork sweeping up and out
  if (tails) for (const [u, s] of [[a0, -1], [a1, 1]]) {
    const base = [u, vm, re0 + L + 0.3];
    for (const f of [-1, 1]) out.push(...beam(base, [u + s * 1.4, vm + f * 0.35, re0 + L + 1.9], 0.1, 'ridge', ridgeHex));
  }
  return { faces: out, top: zr + rise + L + 1.9, eave: ee0 };
}

/** A skirt of eaves round a body [u0, u1] × [v0, v1] at z, `p` out at `pitch`: four trapezoids and their fascias. */
export function skirtRoof({ u0, v0, u1, v1, z, p = 1.4, pitch = 24, hex, ridgeHex, under }) {
  const t = T(pitch), ze = z - p * t, I = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], O = [[u0 - p, v0 - p], [u1 + p, v0 - p], [u1 + p, v1 + p], [u0 - p, v1 + p]], out = [];
  for (let k = 0; k < 4; k++) {
    const i = (k + 1) % 4, n = [[0, -1], [1, 0], [0, 1], [-1, 0]][k];
    out.push(F([[...O[k], ze + LIFT], [...O[i], ze + LIFT], [...I[i], z + LIFT], [...I[k], z + LIFT]], [n[0] * t, n[1] * t, 1], 'roof', hex));
    out.push(F([[...O[k], ze], [...I[k], z], [...I[i], z], [...O[i], ze]], [-n[0] * 0.2, -n[1] * 0.2, -1], 'soffit', under));
    out.push(F([[...O[k], ze], [...O[i], ze], [...O[i], ze + LIFT], [...O[k], ze + LIFT]], [n[0], n[1], 0], 'fascia', ridgeHex));
  }
  return out;
}

/** Iron grille cages over a front's windows (Taiwan's tiechuang): a cage `d` out over [u0, u1] × [z0, z1], its bars and rails. */
function grille(u0, u1, z0, z1, d, hex) {
  const out = [...box(u0, -d, u1, -d + 0.04, z0, z0 + 0.06, 'grille', hex, ['+v']), ...box(u0, -d, u1, -d + 0.04, z1 - 0.06, z1, 'grille', hex, ['+v'])];
  const n = Math.max(3, Math.round((u1 - u0) / 0.14));
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; out.push(panel(u - 0.015, u + 0.015, z0, z1, -d, 'grille', hex)); }
  out.push(F([[u0, -d, z1], [u1, -d, z1], [u1, 0, z1], [u0, 0, z1]], [0, 0, 1], 'grille', hex));
  for (const u of [u0, u1]) out.push(F([[u, 0, z0], [u, -d, z0], [u, -d, z1], [u, 0, z1]], [u === u0 ? -1 : 1, 0, 0], 'grille', hex));
  return out;
}

/** A rooftop's sheet-metal room (dingjia) over [u0, u1] × [v0, v1] from z: its corrugated walls, its shallow coloured roof. */
function dingjia(u0, v0, u1, v1, z, sheet, C) {
  const h = 2.5, out = [...box(u0, v0, u1, v1, z, z + h, 'corrugated', '#c9cbcc', ['top'])];
  const R0 = gableRoof({ u0, u1, v0, v1, z0: z + h, pitch: 10, of: 0.35, ob: 0.35, os: 0.3, hex: sheet, ridgeHex: sheet, gableHex: '#c9cbcc', under: '#a9abad' });
  return [...out, ...R0.faces.map((f) => (f.role === 'roof' ? { ...f, role: 'sheet' } : f))];
}

/** A steel water tank on its stand at (u, v) on a roof at z. */
const tankAt = (u, v, z, C) => [...box(u - 0.5, v - 0.5, u + 0.5, v + 0.5, z, z + 0.6, 'pole', C.pole), ...box(u - 0.55, v - 0.55, u + 0.55, v + 0.55, z + 0.6, z + 1.8, 'tank', C.tank)];

/** An arcade's piers and its ceiling: piers at the lot's edges from the lane to `a`, its ceiling at h. */
function arcadeOf(w, a, h, hex, under, role = 'pier') {
  const out = [], p = 0.42;
  for (const [u0, u1] of [[0, p], [w - p, w]]) out.push(...box(u0, 0, u1, 0.55, 0, h, role, hex, ['top']));
  out.push(F([[0, 0, h], [0, a, h], [w, a, h], [w, 0, h]], [0, 0, -1], 'soffit', under));
  return out;
}

/** A shopfront at the arcade's back: its glass or its roller shutter, its door's recess, its sign over the arcade's mouth. */
function arcadeShop(w, a, h, R, C, sign) {
  const out = [], open = R() < 0.55;
  out.push(panel(0.45, w - 0.45, 0.05, h - 0.5, a - 0.01, open ? 'recess' : 'shutter', open ? C.recess : C.shutter));
  if (open) out.push(panel(0.45, w - 0.45, h - 0.5, h - 0.05, a - 0.01, 'shutter', C.shutter));
  out.push(...box(0.1, -0.12, w - 0.1, 0.0, h - 0.95, h - 0.2, 'sign', sign, ['+v']));
  return out;
}

/**
 * An ARCADE SHOPHOUSE of the old street (qilou): two or three tall storeys over its arcade, its front of red brick or of
 * washed stucco, white cornices and pilasters, tall windows under keystones, an ornamented parapet stepping up to a
 * pediment, its shop under the arcade behind its sign, a blade sign on some.
 */
export function qilouOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, , , bd] = P.body, a = P.arcade, g = 4.2, uh = 3.5, top = g + (P.storeys - 1) * uh;
  const brick = R() < 0.5, face = brick ? pick(R, C.brick) : pick(R, C.stucco), role = brick ? 'brick' : 'stucco', sign = pick(R, C.sign);
  out.push(...box(0, a, w, bd, 0, g, 'concrete', C.concrete, ['-v', 'top']), ...box(0, 0, w, bd, g, top, 'concrete', C.concrete, ['-v', 'top']));
  out.push(panel(0, w, g, top, 0, role, face), ...arcadeOf(w, a, g, face, C.cornice), ...arcadeShop(w, a, g, R, C, sign));
  out.push(...flatRoof(0, 0, w, bd, top, C, false));
  // its cornices at each floor and at its top, its pilasters at its edges, its tall windows under their keystones
  for (let f = 1; f < P.storeys + 1; f++) { const z = g + (f - 1) * uh; out.push(...box(-0.05, -0.18, w + 0.05, 0, z - 0.18, z + 0.02, 'cornice', C.cornice, ['+v'])); }
  out.push(...box(-0.05, -0.18, w + 0.05, 0, top - 0.05, top + 0.2, 'cornice', C.cornice, ['+v']));
  for (const [u0, u1] of [[0, 0.32], [w - 0.32, w]]) out.push(...box(u0, -0.12, u1, 0, g, top, 'cornice', C.cornice, ['+v', 'top']));
  for (let f = 1; f < P.storeys; f++) {
    const z = g + (f - 1) * uh, nw = w > 5.2 ? 2 : 1;
    for (let i = 0; i < nw; i++) {
      const c = (w * (i + 0.5)) / nw, ww = Math.min(1.1, w / nw - 0.8);
      out.push(panel(c - ww / 2, c + ww / 2, z + 0.6, z + 2.7, -0.02, 'glass', C.glass), ...box(c - ww / 2 - 0.1, -0.1, c + ww / 2 + 0.1, 0, z + 2.7, z + 2.9, 'cornice', C.cornice, ['+v']), ...box(c - 0.12, -0.14, c + 0.12, 0, z + 2.85, z + 3.1, 'cornice', C.cornice, ['+v']));
    }
  }
  // its parapet: a band across its front stepping up to its pediment
  const ph = 1.1;
  out.push(...box(0, 0, w, 0.3, top, top + ph, role, face, ['top']), ...box(-0.05, -0.05, w + 0.05, 0.35, top + ph, top + ph + 0.12, 'cornice', C.cornice));
  const pw = w * 0.45;
  out.push(...box(w / 2 - pw / 2, 0, w / 2 + pw / 2, 0.3, top + ph + 0.12, top + ph + 0.9, role, face, ['top']), ...box(w / 2 - pw / 2 - 0.05, -0.05, w / 2 + pw / 2 + 0.05, 0.35, top + ph + 0.9, top + ph + 1.0, 'cornice', C.cornice));
  out.push(F([[w / 2 - pw / 4, 0, top + ph + 1.0], [w / 2 + pw / 4, 0, top + ph + 1.0], [w / 2, 0, top + ph + 1.6]], [0, -1, 0], role, face), F([[w / 2 + pw / 4, 0.3, top + ph + 1.0], [w / 2 - pw / 4, 0.3, top + ph + 1.0], [w / 2, 0.3, top + ph + 1.6]], [0, 1, 0], role, face));
  if (R() < 0.4) { const sh = Math.min(4, top - g - 0.4); out.push(...box(w - 0.4, -1.2, w - 0.26, -0.2, g + 0.3, g + 0.3 + sh, 'sign', pick(R, C.sign))); }
  return built(out, [[0, a, w, bd, top + ph + 1.6], [0, 0, w, a, top + ph + 1.6, g], [0, 0, 0.42, 0.55, g], [w - 0.42, 0, w, 0.55, g]], [w / 2, a], top + ph + 1.6);
}

/**
 * A NARROW TILED HOUSE (toutiancuo) of three to five storeys over its arcade: tiled, its windows caged in iron grilles,
 * air conditioners hung on its front, a great signboard across its arcade's mouth, a blade sign down it on some, a
 * sheet-metal room on its roof on most, a water tank on its stand.
 */
export function toutiancuoOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, , , bd] = P.body, a = P.arcade, g = 3.6, uh = 3.1, top = g + (P.storeys - 1) * uh;
  const tile = pick(R, C.tiles), gr = pick(R, C.grille), sign = pick(R, C.sign);
  out.push(...box(0, a, w, bd, 0, g, 'concrete', C.concrete, ['-v', 'top']), ...box(0, 0, w, bd, g, top, 'concrete', C.concrete, ['-v', 'top']));
  out.push(panel(0, w, g, top, 0, 'tiles', tile), ...arcadeOf(w, a, g, tile, '#d9d6cf'), ...arcadeShop(w, a, g, R, C, sign), ...flatRoof(0, 0, w, bd, top, C));
  // its great signboard across its arcade's mouth over its storey band
  out.push(...box(0.05, -0.35, w - 0.05, -0.05, g - 0.1, g + 1.1, 'sign', pick(R, C.sign), ['+v']));
  for (let f = 1; f < P.storeys; f++) {
    const z = g + (f - 1) * uh;
    out.push(panel(0.5, w - 0.5, z + 1.4, z + 2.6, -0.02, 'glass', C.glass), ...grille(0.4, w - 0.4, z + 1.25, z + 2.75, 0.32, gr));
    if (R() < 0.55) out.push(...box(R() < 0.5 ? 0.35 : w - 1.15, -0.45, (R() < 0.5 ? 0.35 : w - 1.15) + 0.8, -0.05, z + 0.4, z + 1.0, 'alu', '#e4e6e7'));
  }
  if (R() < 0.45) { const sh = Math.min(5, top - g - 1.4); out.push(...box(w - 0.38, -1.25, w - 0.24, -0.2, g + 1.3, g + 1.3 + sh, 'sign', pick(R, C.sign))); }
  if (R() < 0.75) out.push(...dingjia(0.2, bd * 0.3, w - 0.2, bd - 0.3, top, pick(R, C.sheet), C));
  out.push(...tankAt(w / 2, Math.max(1.2, bd * 0.15), top, C));
  return built(out, [[0, a, w, bd, top + 2.8], [0, 0, w, a, top + 2.8, g], [0, 0, 0.42, 0.55, g], [w - 0.42, 0, w, 0.55, g]], [w / 2, a], top + 2.8);
}

/** A TOWNHOUSE VILLA (bieshu): three or four tiled storeys behind its paved yard, its steel gate and low wall, its garage
 *  door, its balconies behind grilles, a sheet-metal room on its roof on some. */
export function bieshuOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 3.1, top = uh * P.storeys, tile = pick(R, C.tiles), gr = pick(R, C.grille);
  out.push(...box(u0, v0, u1, v1, 0, top, 'concrete', C.concrete, ['-v', 'top']), panel(u0, u1, 0, top, v0, 'tiles', tile), ...flatRoof(u0, v0, u1, v1, top, C));
  out.push(panel(u0 + 0.4, u1 - 0.4, 0.05, 2.6, v0 - 0.02, 'shutter', C.shutter));
  const pv = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  for (let f = 1; f < P.storeys; f++) { const z = f * uh; out.push(...box(u0, v0 - 1.0, u1, v0, z - 0.15, z, 'concrete', C.concrete, ['+v']), panel(u0 + 0.4, u1 - 0.4, z + 0.1, z + 2.4, v0 - 0.02, 'glass', C.glass), ...pv(grille(u0 + 0.1, u1 - 0.1, z, z + 2.6, 1.0, gr))); }
  if (R() < 0.5) out.push(...dingjia(u0 + 0.3, v0 + (v1 - v0) * 0.35, u1 - 0.3, v1 - 0.3, top, pick(R, C.sheet), C));
  // its low wall and its steel gate along the lane
  out.push(...box(0, 0, w, 0.2, 0, 0.9, 'concrete', tile), ...box(0.3, -0.02, w - 0.3, 0.06, 0.9, 2.0, 'grille', gr, ['top']));
  return built(out, [[u0, v0, u1, v1, top + 2.8]], [w / 2, v0], top + 2.8);
}

/**
 * A FOLK TEMPLE (miao) in its piece's frame (its front, −v, toward its plaza and its lane): its hall on a granite
 * platform, red columns along its front, its carved doors, a skirt of eaves round it, its curved roof of orange tile
 * whose ridge sweeps into swallowtails crowded with painted figures and a pearl at its middle; the bronze incense burner
 * on its plaza, a pair of stone lions at its doors, red lanterns along its eaves.
 */
export function templeOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, red = C.temple, col = 4.6, top = col + 2.4;
  out.push(...box(u0 - 1.2, v0 - 2.2, u1 + 1.2, v1 + 0.8, 0, 0.6, 'stone', '#b9b6ae'));
  for (let i = 0; i < 3; i++) out.push(...box((u0 + u1) / 2 - 3, v0 - 2.2 - 0.4 * (i + 1), (u0 + u1) / 2 + 3, v0 - 2.2 - 0.4 * i, 0, 0.6 - 0.2 * (i + 1) + 0.2, 'stone', '#b9b6ae'));
  out.push(...box(u0, v0, u1, v1, 0.6, top, 'temple', red, ['top']));
  // its doors (dark under their gilded panels) and its front columns before them
  const n = 6, span = u1 - u0;
  for (let i = 0; i < 3; i++) { const c = u0 + span * (0.25 + 0.25 * i); out.push(panel(c - 1.1, c + 1.1, 0.6, 3.6, v0 - 0.01, 'recess', '#3a2418'), panel(c - 1.1, c + 1.1, 3.6, 4.0, v0 - 0.02, 'gold', C.gold)); }
  for (let i = 0; i <= n; i++) { const u = u0 + (span * i) / n; out.push(...box(u - 0.22, v0 - 1.8, u + 0.22, v0 - 1.36, 0.6, col, 'temple', '#9e2a24', ['top'])); }
  out.push(...box(u0 - 0.3, v0 - 1.9, u1 + 0.3, v0, col, col + 0.5, 'gold', C.gold, ['+v']));
  out.push(...skirtRoof({ u0: u0 - 0.2, v0: v0 - 2.0, u1: u1 + 0.2, v1: v1 + 0.2, z: col + 0.5, p: 1.2, pitch: 26, hex: C.templeTile, ridgeHex: '#2f8a4c', under: red }));
  const RF = curvedRoof({ u0: u0 + 0.6, u1: u1 - 0.6, v0: v0 + 0.4, v1: v1 - 0.4, z0: top, pitch: Rg.pitch.temple, o: 1.1, os: 0.8, rise: 1.4, sag: 0.6, hex: C.templeTile, ridgeHex: '#2f8a4c', gableHex: red, under: red });
  out.push(...RF.faces);
  // the figures crowding its ridge, the pearl at its middle
  const vm = (v0 + v1) / 2, zr = top + ((v1 - 0.4) - (v0 + 0.4)) / 2 * T(Rg.pitch.temple) + LIFT + 0.55;
  for (let k = 1; k < 8; k++) { const u = u0 + 0.6 + ((u1 - u0 - 1.2) * k) / 8, lift = 1.4 * Math.abs((2 * (u - (u0 - 0.2))) / (u1 - u0 + 0.4) - 1) ** 3; if (k === 4) continue; out.push(...box(u - 0.18, vm - 0.12, u + 0.18, vm + 0.12, zr + lift, zr + lift + 0.6, 'figure', pick(R, C.figures))); }
  out.push(...box((u0 + u1) / 2 - 0.3, vm - 0.3, (u0 + u1) / 2 + 0.3, vm + 0.3, zr, zr + 0.5, 'gold', C.gold), ...box((u0 + u1) / 2 - 0.16, vm - 0.16, (u0 + u1) / 2 + 0.16, vm + 0.16, zr + 0.5, zr + 1.3, 'gold', C.gold));
  // red lanterns along its front eaves
  for (let i = 0; i < 6; i++) out.push(...lantern(u0 + span * (i + 0.5) / 6, v0 - 2.6, col - 0.4, C.lantern[0], C.black, v0 - 1.9));
  // its incense burner on the plaza, its lions at its doors
  const [bu, bv] = S.burner;
  out.push(...box(bu - 0.9, bv - 0.9, bu + 0.9, bv + 0.9, 0, 0.4, 'stone', '#b9b6ae'), ...box(bu - 0.75, bv - 0.75, bu + 0.75, bv + 0.75, 0.4, 1.3, 'bronze', C.bronze), ...box(bu - 0.9, bv - 0.9, bu + 0.9, bv + 0.9, 1.3, 1.45, 'bronze', C.bronze));
  for (const s of [-1, 1]) out.push(...box(bu + s * 0.55 - 0.08, bv - 0.08, bu + s * 0.55 + 0.08, bv + 0.08, 1.45, 1.8, 'bronze', C.bronze));
  for (const [lu, lv] of S.lions) out.push(...box(lu - 0.55, lv - 0.55, lu + 0.55, lv + 0.55, 0, 0.9, 'stone', '#8f8c85'), ...box(lu - 0.35, lv - 0.45, lu + 0.35, lv + 0.35, 0.9, 1.9, 'stone', '#9a968d'), ...box(lu - 0.32, lv - 0.6, lu + 0.32, lv - 0.05, 1.9, 2.45, 'stone', '#a39f97'));
  return built(out, [[u0 - 1.2, v0 - 2.2, u1 + 1.2, v1 + 0.8, RF.top]], [(u0 + u1) / 2, v0 - 3], RF.top);
}

// ── KOREA's buildings ─────────────────────────────────────────────────────────────────────────────────────────────────
/** A red church cross on a roof at (u, v, z): its post and its arm (lit red). */
const crossAt = (u, v, z, C) => [...box(u - 0.12, v - 0.12, u + 0.12, v + 0.12, z, z + 4.2, 'cross', C.cross), ...box(u - 0.9, v - 0.12, u + 0.9, v + 0.12, z + 2.8, z + 3.1, 'cross', C.cross)];

/** A hanok wing's curved roof over [u0, u1] × [v0, v1] at z0, its ridge along its length (`along` 'u' or 'v'). */
function wingRoof(r, z0, along, Rg) {
  const C = Rg.paint, [u0, v0, u1, v1] = r, args = { z0, pitch: Rg.pitch.main, o: 0.95, os: 0.55, rise: 0.45, sag: 0.32, n: 8, tails: false, hex: C.hanokTile, ridgeHex: C.hanokRidge, gableHex: C.hanji, under: C.post };
  if (along === 'u') return curvedRoof({ u0, u1, v0, v1, ...args });
  const R0 = curvedRoof({ u0: v0, u1: v1, v0: u0, v1: u1, ...args });
  return { ...R0, faces: swapUV(R0.faces) };
}

/**
 * An URBAN HANOK on its lot's plan (design.js modernPlan): its wings round its court on a granite base, their outer walls
 * the alley's (white plaster between timber posts, small high windows), latticed doors onto its court, its timber gate
 * in its front wing, a curved roof of dark tile on every wing.
 */
export function hanokOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], boxes = [], eave = 3.0, base = 0.55;
  let top = 0;
  for (const [u0, v0, u1, v1, along] of P.wings) {
    out.push(...box(u0, v0, u1, v1, 0, base, 'stone', C.granite, ['top']), ...box(u0 + 0.05, v0 + 0.05, u1 - 0.05, v1 - 0.05, base, eave, 'plaster', C.hanji, ['top']));
    // (its posts along its long faces)
    const L = along === 'u' ? u1 - u0 : v1 - v0, n = Math.max(2, Math.round(L / 2.4));
    for (let i = 0; i <= n; i++) {
      const t = (along === 'u' ? u0 : v0) + (L * i) / n;
      if (along === 'u') for (const v of [v0, v1]) out.push(...box(t - 0.1, v - 0.02, t + 0.1, v + 0.02, base, eave, 'timber', C.post, ['top']));
      else for (const u of [u0, u1]) out.push(...box(u - 0.02, t - 0.1, u + 0.02, t + 0.1, base, eave, 'timber', C.post, ['top']));
    }
    const RF = wingRoof([u0, v0, u1, v1], eave, along, Rg);
    out.push(...RF.faces);
    top = Math.max(top, RF.top);
    boxes.push([u0, v0, u1, v1, RF.top]);
  }
  // its small high windows on the alley, its timber gate in its front wing, its latticed doors onto its court
  const [ga, gb] = P.gate;
  for (let u = 1.0; u < w - 1.0; u += 2.4) if (u + 0.9 < ga || u > gb) out.push(panel(u, u + 0.7, 2.0, 2.5, -0.01, 'recess', C.post));
  out.push(panel(ga, gb, 0.02, 2.6, -0.02, 'recess', '#3a2a1e'), panel(ga + 0.08, (ga + gb) / 2 - 0.03, 0.05, 2.5, -0.04, 'gate', C.gate), panel((ga + gb) / 2 + 0.03, gb - 0.08, 0.05, 2.5, -0.04, 'gate', C.gate));
  const [c0, cv0, c1, cv1] = P.court;
  out.push(...lattice(c0 + 0.4, c1 - 0.4, base + 0.1, eave - 0.3, cv1, C.post, C.hanji, 0.22));
  return built(out, boxes, [(ga + gb) / 2, 0], top);
}

/** A BRICK VILLA BLOCK (dasedae): its ground storey open on its columns over its cars, its stair hall behind, its brick
 *  storeys with aluminium windows and glassed balconies, its green-painted flat roof behind its parapet, a water tank, a
 *  red cross on a few. */
export function villaOf(pl, Rg, R) {
  const { plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, pd = P.piloti, g = 2.7, uh = 2.85, top = g + (P.storeys - 1) * uh, brick = pick(R, C.brick);
  // its stair hall behind its parking, its columns at the front
  out.push(...box(u0, v0 + pd, u1, v1, 0, g, 'concrete', C.concrete, ['top']));
  for (const u of [u0, (u0 + u1) / 2 - 0.2, u1 - 0.4]) out.push(...box(u, v0, u + 0.4, v0 + 0.4, 0, g, 'concrete', C.concrete, ['top']));
  out.push(F([[u0, v0, g], [u0, v0 + pd, g], [u1, v0 + pd, g], [u1, v0, g]], [0, 0, -1], 'soffit', C.concrete));
  out.push(...box(u0, v0, u1, v1, g, top, 'brick', brick, ['top']), ...flatRoof(u0, v0, u1, v1, top, C));
  out.push(F([[u0 + 0.2, v0 + 0.2, top + 0.04], [u1 - 0.2, v0 + 0.2, top + 0.04], [u1 - 0.2, v1 - 0.2, top + 0.04], [u0 + 0.2, v1 - 0.2, top + 0.04]], [0, 0, 1], 'greenroof', C.greenroof));
  const span = u1 - u0, nw = Math.max(2, Math.round(span / 3.2));
  for (let f = 1; f < P.storeys; f++) {
    const z = g + (f - 1) * uh, pv = (fs) => fs.map((x) => ({ ...x, c: x.c.map(([u, v, zz]) => [u, v0 + v, zz]) }));
    out.push(...pv(windows(u0 + 0.3, u1 - 0.3, z - 0.2, 0, nw, C)));
    if (R() < 0.45) { const bu = u0 + span * (R() < 0.5 ? 0.12 : 0.55); out.push(...box(bu, v0 - 0.7, bu + span * 0.33, v0, z + 0.05, z + uh - 0.25, 'glass', C.glassLit, ['+v'])); }
    out.push(...windows(u0 + 0.3, u1 - 0.3, z - 0.2, v1, nw, C, 1));
  }
  if (R() < 0.35) out.push(...tankAt(u1 - 1.4, v1 - 1.4, top, C));
  if (R() < 0.06) out.push(...crossAt((u0 + u1) / 2, (v0 + v1) / 2, top, C));
  return built(out, [[u0, v0 + pd, u1, v1, top + STOREY.parapet], [u0, v0, u1, v0 + pd, top + STOREY.parapet, g]], [(u0 + u1) / 2, v0 + pd], top + 4.5);
}

/** A WALLED HOUSE (dandok): two brick storeys behind its concrete yard, its brick wall and its steel gate along the lane, a
 *  skirt of dark tile round its green flat roof. */
export function dandokOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 2.8, top = uh * P.storeys, brick = pick(R, C.brick);
  out.push(...box(u0, v0, u1, v1, 0, top, 'brick', brick, ['top']), ...flatRoof(u0, v0, u1, v1, top, C));
  out.push(F([[u0 + 0.2, v0 + 0.2, top + 0.04], [u1 - 0.2, v0 + 0.2, top + 0.04], [u1 - 0.2, v1 - 0.2, top + 0.04], [u0 + 0.2, v1 - 0.2, top + 0.04]], [0, 0, 1], 'greenroof', C.greenroof));
  out.push(...skirtRoof({ u0, v0, u1, v1, z: top + 0.5, p: 0.7, pitch: 40, hex: C.hanokTile, ridgeHex: C.hanokRidge, under: brick }));
  const pv = (fs) => fs.map((x) => ({ ...x, c: x.c.map(([u, v, zz]) => [u, v0 + v, zz]) }));
  for (let f = 0; f < P.storeys; f++) out.push(...pv(windows(u0 + 0.4, u1 - 0.4, f * uh - 0.3, 0, 2, C)));
  out.push(panel((u0 + u1) / 2 - 0.5, (u0 + u1) / 2 + 0.5, 0.02, 2.2, v0 - 0.02, 'recess', '#4a3a30'));
  // its wall along the lane and its steel gate
  const gw = 3.2, ga = w * (P.slots[0][0] < w / 2 ? 0.3 : 0.7) - gw / 2;
  for (const [a, b] of [[0, ga], [ga + gw, w]]) if (b - a > 0.2) out.push(...box(a, 0, b, 0.25, 0, 1.8, 'brick', brick));
  out.push(panel(ga, ga + gw, 0.05, 1.9, 0.1, 'gate', pick(R, C.gateSteel)));
  return built(out, [[u0, v0, u1, v1, top + 1.2]], [(u0 + u1) / 2, v0], top + 1.2);
}

/** A COMMERCIAL BUILDING (sangga): its glazed ground storey, a signboard across every storey over it and lettering in its
 *  windows, tiled, a water tank and a cross on some roofs. */
export function sanggaOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, , , bd] = P.body, g = 3.6, uh = 3.2, top = g + (P.storeys - 1) * uh;
  const k = Math.floor(R() * CLADS.length), clad = CLADS[k], cladHex = C.cladding[k % C.cladding.length];
  out.push(...box(0, 0, w, bd, 0, top, 'concrete', C.concrete, ['-v', 'top']), panel(0, w, g, top, 0, clad, cladHex), ...flatRoof(0, 0, w, bd, top, C));
  out.push(panel(0.3, w - 0.3, 0.05, 2.9, -0.02, 'glass', C.glassLit), ...box(0.1, -0.4, w - 0.1, -0.1, g - 0.7, g - 0.05, 'sign', pick(R, C.sign), ['+v']));
  for (let f = 1; f < P.storeys; f++) {
    const z = g + (f - 1) * uh;
    out.push(panel(0.4, w - 0.4, z + 0.5, z + 2.5, -0.02, 'glass', C.glass), panel(0.6, w * 0.55, z + 1.0, z + 1.8, -0.03, 'sign', pick(R, C.sign)));
    out.push(...box(0.15, -0.3, w - 0.15, -0.05, z + 2.55, z + 3.1, 'sign', pick(R, C.sign), ['+v']));
  }
  if (R() < 0.5) { const sh = Math.min(6, top - g - 0.5); out.push(...box(w - 0.35, -1.2, w - 0.2, -0.2, g + 0.3, g + 0.3 + sh, 'sign', pick(R, C.sign))); }
  if (R() < 0.4) out.push(...tankAt(w / 2, bd - 1.5, top, C));
  if (R() < 0.1) out.push(...crossAt(w * 0.3, bd * 0.5, top, C));
  return built(out, [[0, 0, w, bd, top + STOREY.parapet]], [w / 2, 0], top + 4.5);
}

/**
 * A BUDDHIST TEMPLE (sachal) in its piece's frame (its front, −v, toward its gate and its lane): its one-pillar gate at its
 * mouth under a curved roof, a three-tier stone pagoda on its path before its hall, its hall on a granite platform, its
 * columns and its bracket band painted in dancheong, latticed doors, a curved hip-and-gable roof (a skirt of eaves under
 * a curved gable) of dark tile.
 */
export function sachalOf(S, Rg, R) {
  const C = Rg.paint, D = C.dancheong, out = [], [u0, v0, u1, v1] = S.hall, col = 4.2, m = (u0 + u1) / 2;
  // its gate: two pillars and a curved roof painted over its beam
  const [gu, gv] = S.gate, hs = 2.2;
  for (const s of [-1, 1]) out.push(...box(gu + s * hs - 0.22, gv - 0.22, gu + s * hs + 0.22, gv + 0.22, 0, 4.0, 'temple', D.red, ['top']));
  out.push(...box(gu - hs - 0.6, gv - 0.35, gu + hs + 0.6, gv + 0.35, 4.0, 4.7, 'dancheong', D.green));
  out.push(...curvedRoof({ u0: gu - hs - 0.6, u1: gu + hs + 0.6, v0: gv - 0.35, v1: gv + 0.35, z0: 4.7, pitch: 34, o: 1.1, os: 0.6, rise: 0.5, sag: 0.35, n: 6, tails: false, hex: C.hanokTile, ridgeHex: C.hanokRidge, gableHex: D.green, under: D.green }).faces);
  // its pagoda: a base, three storeys each under its thin stone roof, its finial
  const [pu, pv] = S.pagoda;
  out.push(...box(pu - 1.6, pv - 1.6, pu + 1.6, pv + 1.6, 0, 0.8, 'stone', C.granite));
  let z = 0.8;
  for (let k = 0; k < 3; k++) { const r = 1.0 - 0.18 * k, h = k === 0 ? 1.4 : 0.8; out.push(...box(pu - r, pv - r, pu + r, pv + r, z, z + h, 'stone', '#a39f97'), ...box(pu - r - 0.45, pv - r - 0.45, pu + r + 0.45, pv + r + 0.45, z + h, z + h + 0.22, 'stone', '#8f8b84')); z += h + 0.22; }
  out.push(...box(pu - 0.12, pv - 0.12, pu + 0.12, pv + 0.12, z, z + 1.4, 'stone', '#6f6c66'));
  // its hall: a granite platform and its steps, its body, its columns and its painted bracket band, its doors
  out.push(...box(u0 - 1.4, v0 - 2.0, u1 + 1.4, v1 + 1.0, 0, 0.9, 'stone', C.granite));
  for (let i = 0; i < 3; i++) out.push(...box(m - 2.5, v0 - 2.0 - 0.4 * (i + 1), m + 2.5, v0 - 2.0 - 0.4 * i, 0, 0.9 - 0.3 * (i + 1) + 0.3, 'stone', C.granite));
  out.push(...box(u0, v0, u1, v1, 0.9, col, 'plaster', C.hanji, ['top']));
  const n = 5, span = u1 - u0;
  for (let i = 0; i <= n; i++) { const u = u0 + (span * i) / n; out.push(...box(u - 0.24, v0 - 0.24, u + 0.24, v0 + 0.24, 0.9, col, 'temple', D.red, ['top'])); }
  for (let i = 0; i < n; i++) { const a = u0 + (span * i) / n + 0.35, b = u0 + (span * (i + 1)) / n - 0.35; out.push(...lattice(a, b, 1.0, col - 0.4, v0, D.red, C.hanji, 0.2)); }
  out.push(...box(u0 - 0.35, v0 - 0.35, u1 + 0.35, v1 + 0.35, col, col + 0.8, 'dancheong', D.green));
  for (let i = 0; i < 12; i++) { const u = u0 + (span * (i + 0.5)) / 12; out.push(panel(u - 0.25, u + 0.25, col + 0.2, col + 0.6, v0 - 0.36, 'dancheong', i % 2 ? D.blue : D.red)); }
  out.push(...skirtRoof({ u0: u0 - 0.35, v0: v0 - 0.35, u1: u1 + 0.35, v1: v1 + 0.35, z: col + 0.8, p: 1.6, pitch: 28, hex: C.hanokTile, ridgeHex: C.hanokRidge, under: D.green }));
  const RF = curvedRoof({ u0: u0 + 1.2, u1: u1 - 1.2, v0: v0 + 0.8, v1: v1 - 0.8, z0: col + 1.5, pitch: Rg.pitch.temple, o: 0.9, os: 0.6, rise: 0.8, sag: 0.4, n: 10, tails: false, hex: C.hanokTile, ridgeHex: C.hanokRidge, gableHex: D.green, under: D.green });
  out.push(...RF.faces);
  return built(out, [[u0 - 1.4, v0 - 2.0, u1 + 1.4, v1 + 1.0, RF.top]], [m, v0 - 3], RF.top);
}

// ── CHINA's buildings ─────────────────────────────────────────────────────────────────────────────────────────────────
/** A hutong wing's grey-tiled roof over [u0, u1] × [v0, v1] at z0 (a gentle curve, its ridge's ends tipped up), its
 *  ridge along its length (`along`). */
function hutongRoof(r, z0, along, Rg) {
  const C = Rg.paint, [u0, v0, u1, v1] = r, args = { z0, pitch: Rg.pitch.main, o: 0.7, os: 0.35, rise: 0.25, sag: 0.12, n: 6, tails: false, hex: C.hutongTile, ridgeHex: C.hutongRidge, gableHex: C.greybrick[1], under: '#4e4038' };
  const R0 = along === 'u' ? curvedRoof({ u0, u1, v0, v1, ...args }) : curvedRoof({ u0: v0, u1: v1, v0: u0, v1: u1, ...args });
  return along === 'u' ? R0 : { ...R0, faces: swapUV(R0.faces) };
}

/** A ridge-end beast (a chiwen) at (u, v, z), facing along ±u (`s`): a block and its upturned tail. */
const chiwenAt = (u, v, z, s, hex) => [...box(u - 0.3, v - 0.2, u + 0.3, v + 0.2, z, z + 0.7, 'ridge', hex), ...beam([u, v, z + 0.6], [u + s * 0.5, v, z + 1.3], 0.12, 'ridge', hex)];

/**
 * A COURTYARD HOUSE (siheyuan) on its lot's plan (design.js modernPlan): four wings of grey brick round its court, its
 * main hall the taller on the court's north side, a blank wall to the lane, its red gate at a corner under its own little
 * roof between its stone drums, red columns and latticed windows onto its court, grey tile on every wing.
 */
export function siheyuanOf(pl, Rg, R) {
  const { plan: P } = pl, C = Rg.paint, out = [], boxes = [], brick = pick(R, C.greybrick), base = 0.4;
  let top = 0;
  P.wings.forEach(([u0, v0, u1, v1, along], i) => {
    const eave = i === P.hall ? 3.6 : 3.0;
    out.push(...box(u0, v0, u1, v1, 0, base, 'stone', '#8a8780', ['top']), ...box(u0 + 0.03, v0 + 0.03, u1 - 0.03, v1 - 0.03, base, eave, 'greybrick', brick, ['top']));
    const RF = hutongRoof([u0, v0, u1, v1], eave, along, Rg);
    out.push(...RF.faces);
    top = Math.max(top, RF.top);
    boxes.push([u0, v0, u1, v1, RF.top]);
  });
  // its windows and its columns onto its court, on the wings facing it
  const [c0, cv0, c1, cv1] = P.court, win = pick(R, C.window), N = (u0, u1, v, s) => {
    const n = Math.max(2, Math.round((u1 - u0) / 3)), o = [];
    for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n + 0.35, b = u0 + ((u1 - u0) * (i + 1)) / n - 0.35; o.push(...lattice(a, b, 0.9, 2.6, 0, win, '#efe6d0', 0.16).map((f) => ({ ...f, c: f.c.map(([u, vv, z]) => [u, v + s * vv, z]), out: [f.out[0], s * f.out[1], f.out[2]] }))); }
    for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; o.push(...box(u - 0.14, v + s * 0.05 - 0.14, u + 0.14, v + s * 0.05 + 0.14, base, 3.0, 'column', C.column, ['top'])); }
    return o;
  };
  out.push(...N(c0, c1, cv1, 1), ...N(c0, c1, cv0, -1));
  // its gate on the lane: its red leaves in their frame, its stone drums, its little roof over them
  const [ga, gb] = P.gate, gm = (ga + gb) / 2;
  out.push(panel(ga, gb, 0.02, 2.8, -0.02, 'recess', '#2a1c16'), panel(ga + 0.1, gm - 0.02, 0.05, 2.6, -0.05, 'gate', C.hutongRed), panel(gm + 0.02, gb - 0.1, 0.05, 2.6, -0.05, 'gate', C.hutongRed));
  for (const u of [ga - 0.25, gb + 0.25]) out.push(...box(u - 0.22, -0.55, u + 0.22, -0.1, 0, 0.75, 'stone', '#a39f97'));
  out.push(...gableRoof({ u0: ga - 0.5, u1: gb + 0.5, v0: -0.9, v1: 0.6, z0: 3.4, pitch: 28, of: 0.3, ob: 0.1, os: 0.15, hex: C.hutongTile, ridgeHex: C.hutongRidge, gableHex: brick, under: C.column }).faces);
  return built(out, boxes, [gm, 0], top);
}

/** A SELF-BUILT HOUSE (zijianfang): white ceramic tile and blue-tinted glass, its shop behind a roller shutter under its
 *  red signboard, its paved apron before it, steel-railed balconies on some storeys, its stair's box on its flat roof. */
export function zijianOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.4, uh = 3.0, top = g + (P.storeys - 1) * uh, tile = pick(R, C.whitetile), at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(0, v0, w, v1, 0, top, 'concrete', C.concrete, ['-v', 'top']), ...at([panel(0, w, 0, top, 0, 'whitetile', tile)]), ...flatRoof(0, v0, w, v1, top, C));
  const open = R() < 0.6;
  out.push(...at([panel(0.35, w - 0.35, 0.05, 2.7, -0.02, open ? 'recess' : 'shutter', open ? C.recess : C.shutter), ...box(0.1, -0.35, w - 0.1, -0.05, 2.75, 3.35, 'sign', pick(R, C.sign), ['+v'])]));
  for (let f = 1; f < P.storeys; f++) {
    const z = g + (f - 1) * uh;
    out.push(...at([panel(0.5, w - 0.5, z + 0.7, z + 2.4, -0.02, 'blueglass', C.blueglass)]));
    if (R() < 0.4) out.push(...at([...box(0.2, -0.9, w - 0.2, 0, z - 0.02, z + 0.12, 'concrete', C.concrete, ['+v']), ...box(0.2, -0.93, w - 0.2, -0.88, z + 0.12, z + 1.1, 'rail', C.rail, ['+v'])]));
    else if (R() < 0.5) out.push(...at([...box(w - 1.1, -0.4, w - 0.3, 0, z + 0.3, z + 0.9, 'alu', '#e4e6e7', ['+v'])]));
  }
  out.push(...box(w * 0.55, v1 - 3.4, w - 0.3, v1 - 0.3, top, top + 2.6, 'whitetile', tile, []));
  return built(out, [[0, v0, w, v1, top + 2.6]], [w / 2, v0], top + 2.6);
}

/** A WALLED RURAL HOUSE (nongfang): two or three storeys of white tile and blue glass behind its yard, its tiled wall and
 *  its grand gate under a curved roof on the lane, a railed balcony across its front. */
export function nongfangOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 3.1, top = uh * P.storeys, tile = pick(R, C.whitetile);
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(u0, v0, u1, v1, 0, top, 'whitetile', tile, ['top']), ...flatRoof(u0, v0, u1, v1, top, C));
  out.push(...at([panel((u0 + u1) / 2 - 0.8, (u0 + u1) / 2 + 0.8, 0.02, 2.5, -0.02, 'recess', '#5a3a2a')]));
  for (let f = 0; f < P.storeys; f++) {
    const z = f * uh;
    out.push(...at([panel(u0 + 0.6, (u0 + u1) / 2 - 1.1, z + 0.8, z + 2.4, -0.02, 'blueglass', C.blueglass), panel((u0 + u1) / 2 + 1.1, u1 - 0.6, z + 0.8, z + 2.4, -0.02, 'blueglass', C.blueglass)]));
    if (f === 1) out.push(...at([...box(u0, -1.1, u1, 0, z - 0.15, z, 'concrete', C.concrete, ['+v']), ...box(u0, -1.13, u1, -1.07, z, z + 1.0, 'rail', C.rail, ['+v'])]));
  }
  // its tiled wall along the lane and its grand gate under its curved roof
  const gs = P.slots[0][0], gw = 3.4, ga = Math.max(0.4, Math.min(w - 0.4 - gw, gs - gw / 2));
  for (const [a, b] of [[0, ga], [ga + gw, w]]) if (b - a > 0.2) out.push(...box(a, 0, b, 0.25, 0, 2.1, 'whitetile', tile));
  for (const u of [ga - 0.25, ga + gw]) out.push(...box(u, -0.1, u + 0.25, 0.35, 0, 3.0, 'whitetile', tile));
  out.push(panel(ga, ga + gw, 0.05, 2.5, 0.12, 'gate', C.hutongRed));
  out.push(...curvedRoof({ u0: ga - 0.2, u1: ga + gw + 0.2, v0: -0.25, v1: 0.5, z0: 3.0, pitch: 30, o: 0.5, os: 0.3, rise: 0.25, sag: 0.15, n: 4, tails: false, hex: C.hutongTile, ridgeHex: C.hutongRidge, gableHex: tile, under: C.hutongRed }).faces);
  return built(out, [[u0, v0, u1, v1, top + STOREY.parapet]], [ga + gw / 2, 0], top + STOREY.parapet);
}

/**
 * A CHINESE TEMPLE (si) in its piece's frame (its front, −v, toward its lane): its gate hall of red walls and an arched
 * doorway at its mouth under grey tile, a bronze incense burner on its path, its main hall on a white stone platform,
 * red columns and walls, latticed doors, a glazed hip-and-gable roof (a skirt of eaves under a curved gable) with
 * beasts at its ridge's ends.
 */
export function siOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, [g0, gv0, g1, gv1] = S.gatehall, col = 4.4, m = (u0 + u1) / 2, glaze = pick(R, C.glazed);
  // its gate hall: its walls either side of its arched doorway, its roof
  const dw = 3.2;
  out.push(...box(g0, gv0, m - dw / 2, gv1, 0, 4.4, 'temple', C.templeWall, ['top']), ...box(m + dw / 2, gv0, g1, gv1, 0, 4.4, 'temple', C.templeWall, ['top']), ...box(m - dw / 2, gv0, m + dw / 2, gv1, 3.4, 4.4, 'temple', C.templeWall, ['top']));
  out.push(panel(m - dw / 2, m + dw / 2, 3.0, 3.4, gv0 - 0.01, 'temple', C.templeWall));
  out.push(...skirtRoof({ u0: g0, v0: gv0, u1: g1, v1: gv1, z: 4.4, p: 0.9, pitch: 26, hex: C.hutongTile, ridgeHex: C.hutongRidge, under: C.templeWall }));
  out.push(...curvedRoof({ u0: g0 + 0.8, u1: g1 - 0.8, v0: gv0 + 0.6, v1: gv1 - 0.6, z0: 4.9, pitch: 30, o: 0.7, os: 0.5, rise: 0.4, sag: 0.2, n: 6, tails: false, hex: C.hutongTile, ridgeHex: C.hutongRidge, gableHex: C.templeWall, under: C.templeWall }).faces);
  // its incense burner on its path
  const [bu, bv] = S.burner;
  out.push(...box(bu - 0.9, bv - 0.9, bu + 0.9, bv + 0.9, 0, 0.45, 'stone', C.marble), ...box(bu - 0.7, bv - 0.7, bu + 0.7, bv + 0.7, 0.45, 1.35, 'bronze', C.bronze), ...box(bu - 0.85, bv - 0.85, bu + 0.85, bv + 0.85, 1.35, 1.5, 'bronze', C.bronze), ...box(bu - 0.5, bv - 0.5, bu + 0.5, bv + 0.5, 1.5, 2.3, 'bronze', C.bronze));
  // its hall: a white stone platform and its steps, its red walls, columns and doors, its painted beam, its glazed roof
  out.push(...box(u0 - 1.6, v0 - 2.4, u1 + 1.6, v1 + 1.0, 0, 1.1, 'marble', C.marble));
  for (let i = 0; i < 3; i++) out.push(...box(m - 2.8, v0 - 2.4 - 0.45 * (i + 1), m + 2.8, v0 - 2.4 - 0.45 * i, 0, 1.1 - 0.36 * (i + 1) + 0.36, 'marble', C.marble));
  out.push(...box(u0, v0, u1, v1, 1.1, col, 'temple', C.templeWall, ['top']));
  const n = 6, span = u1 - u0;
  for (let i = 0; i <= n; i++) { const u = u0 + (span * i) / n; out.push(...box(u - 0.26, v0 - 1.6, u + 0.26, v0 - 1.08, 1.1, col, 'column', C.column, ['top'])); }
  for (let i = 1; i < n - 1; i++) { const a = u0 + (span * i) / n + 0.35, b = u0 + (span * (i + 1)) / n - 0.35; out.push(...lattice(a, b, 1.2, col - 0.5, v0, '#7a2a22', '#e8dcc0', 0.18)); }
  out.push(...box(u0 - 0.3, v0 - 1.7, u1 + 0.3, v1 + 0.3, col, col + 0.7, 'dancheong', '#2f6a5a'));
  out.push(...skirtRoof({ u0: u0 - 0.3, v0: v0 - 1.7, u1: u1 + 0.3, v1: v1 + 0.3, z: col + 0.7, p: 1.5, pitch: 26, hex: glaze, ridgeHex: '#6a5a3a', under: '#2f6a5a' }));
  const RF = curvedRoof({ u0: u0 + 1.4, u1: u1 - 1.4, v0: v0 + 0.4, v1: v1 - 0.4, z0: col + 1.6, pitch: Rg.pitch.temple, o: 0.9, os: 0.6, rise: 0.5, sag: 0.3, n: 10, tails: false, hex: glaze, ridgeHex: '#6a5a3a', gableHex: C.templeWall, under: '#2f6a5a' });
  out.push(...RF.faces);
  const vm = (v0 + v1) / 2, zr = col + 1.6 + ((v1 - 0.4) - (v0 + 0.4)) / 2 * T(Rg.pitch.temple) + LIFT + 0.5 + 0.5;
  for (const [u, s] of [[u0 + 0.8, -1], [u1 - 0.8, 1]]) out.push(...chiwenAt(u, vm, zr, -s, '#6a5a3a'));
  return built(out, [[u0 - 1.6, v0 - 2.4, u1 + 1.6, v1 + 1.0, RF.top], [g0, gv0, m - dw / 2, gv1, 6.5], [m + dw / 2, gv0, g1, gv1, 6.5]], [m, v0 - 3.4], RF.top);
}

// ── THAILAND's and VIETNAM's buildings (the developing towns) ─────────────────────────────────────────────────────────
/** Rebar standing out of an unfinished roof at z over [u0, u1] × [v0, v1]: a cluster at each column. */
function rebarAt(u0, v0, u1, v1, z) {
  const out = [];
  for (const u of [u0 + 0.25, (u0 + u1) / 2, u1 - 0.25]) for (const v of [v0 + 0.25, (v0 + v1) / 2, v1 - 0.25]) {
    out.push(...box(u - 0.17, v - 0.17, u + 0.17, v + 0.17, z, z + 0.25, 'concrete', '#8f8c86'));
    for (const [du, dv] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) out.push(...box(u + du - 0.012, v + dv - 0.012, u + du + 0.012, v + dv + 0.012, z + 0.25, z + 1.3, 'rebar', '#5a3e30', ['top']));
  }
  return out;
}

/** A sloped tarp awning over an apron from the wall at z down to its front edge at `a` out, on two thin poles. */
const awningAt = (u0, u1, a, z, hex) => [F([[u0, 0, z], [u1, 0, z], [u1, -a + 0.15, z - 0.7], [u0, -a + 0.15, z - 0.7]], [0, -0.7, 1], 'tarp', hex), ...box(u0 + 0.1, -a + 0.1, u0 + 0.16, -a + 0.16, 0, z - 0.7, 'pole', '#6a6e72'), ...box(u1 - 0.16, -a + 0.1, u1 - 0.1, -a + 0.16, 0, z - 0.7, 'pole', '#6a6e72')];

/**
 * An OLD ROW HOUSE on its apron (design.js modernPlan): `style` 'thai' a teak shophouse of two storeys (folding plank
 * doors, its upper storey's shutters over a little cantilever, a corrugated roof reaching over its apron, a tarp awning on
 * some); 'viet' an ochre tube house of one or two storeys (wooden shutter doors, a balcony, silk lanterns under curved
 * terracotta tile).
 */
export function oldRowOf(pl, Rg, R, style) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  const thai = style === 'thai', g = thai ? 3.2 : 3.4, uh = 2.8, n = P.storeys, top = g + (n - 1) * uh, wall = thai ? pick(R, C.teak) : pick(R, C.ochre), role = thai ? 'timber' : 'stucco';
  out.push(...box(0, v0, w, v1, 0, top, role, wall, ['-v', 'top']), ...at([panel(0, w, 0, top, 0, role, wall)]));
  // its ground storey: open (dark, its leaves stacked at its sides) or shut behind its leaves
  const open = R() < 0.65, leaf = thai ? '#5a3e2a' : '#5a3a26';
  if (open) out.push(...at([panel(0.6, w - 0.6, 0.05, g - 0.35, -0.01, 'recess', C.recess), panel(0.15, 0.6, 0.05, g - 0.35, -0.03, 'gate', leaf), panel(w - 0.6, w - 0.15, 0.05, g - 0.35, -0.03, 'gate', leaf)]));
  else { const k = Math.max(3, Math.round(w / 0.45)); for (let i = 0; i < k; i++) { const a = 0.15 + ((w - 0.3) * i) / k; out.push(...at([panel(a + 0.02, a + (w - 0.3) / k - 0.02, 0.05, g - 0.35, -0.02, 'gate', leaf)])); } }
  if (n > 1) {
    // its upper storey: a little cantilever, its shutters (a balcony and its rail in Vietnam)
    const cz = g, cant = thai ? 0.5 : 0;
    if (thai) out.push(...at([...box(0, -cant, w, 0, cz - 0.15, cz + uh, role, wall, ['+v', 'top'])]));
    if (!thai) out.push(...at([...box(0.2, -0.8, w - 0.2, 0, cz - 0.12, cz, 'timber', '#5a3a26', ['+v']), ...box(0.2, -0.82, w - 0.2, -0.76, cz, cz + 0.95, 'timber', '#5a3a26', ['+v'])]));
    const nw = w > 4.4 ? 2 : 1;
    for (let i = 0; i < nw; i++) { const c = (w * (i + 0.5)) / nw, ww = Math.min(1.2, w / nw - 0.6); out.push(...at([panel(c - ww / 2, c + ww / 2, cz + 0.5, cz + 2.2, -cant - 0.02, 'recess', C.recess), panel(c - ww / 2 - 0.45, c - ww / 2, cz + 0.5, cz + 2.2, -cant - 0.03, 'gate', thai ? leaf : C.shutterGreen), panel(c + ww / 2, c + ww / 2 + 0.45, cz + 0.5, cz + 2.2, -cant - 0.03, 'gate', thai ? leaf : C.shutterGreen)])); }
  }
  // its roof: a gable along the street (corrugated in Thailand, reaching over the apron; curved terracotta in Vietnam)
  const a = P.apron;
  if (thai) {
    const RF = gableRoof({ u0: 0, u1: w, v0, v1, z0: top, pitch: Rg.pitch.main, of: Math.min(a, 1.2) + 0.5, ob: 0.4, hex: pick(R, C.sheet), ridgeHex: '#6a6e72', gableHex: wall, under: wall });
    out.push(...RF.faces.map((f) => (f.role === 'roof' ? { ...f, role: 'sheet' } : f)));
    if (R() < 0.45) out.push(...at(awningAt(0.1, w - 0.1, a, g - 0.2, pick(R, C.tarp))));
    out.push(...at([...box(0.3, -0.12, w - 0.3, 0, g - 0.35, g - 0.02, 'sign', pick(R, C.sign), ['+v'])]));
    return built(out, [[0, v0, w, v1, RF.top]], [w / 2, v0], RF.top);
  }
  const RF = curvedRoof({ u0: 0, u1: w, v0, v1, z0: top, pitch: Rg.pitch.main, o: 0.8, os: 0, rise: 0.12, sag: 0.08, n: 4, tails: false, hex: C.terracotta, ridgeHex: C.terracottaRidge, gableHex: wall, under: '#5a3a26' });
  out.push(...RF.faces);
  for (let i = 0; i < (w > 4.4 ? 3 : 2); i++) out.push(...at(lantern(w * (i + 0.5) / (w > 4.4 ? 3 : 2), -0.55, g - 0.9, pick(R, C.lantern), C.black)));
  return built(out, [[0, v0, w, v1, RF.top]], [w / 2, v0], RF.top);
}

/**
 * A NARROW CONCRETE HOUSE built up a storey at a time on its apron: `style` 'thai' a shophouse (tuk thaew: a folding
 * steel gate, a tarp awning, its signs, air conditioners, a water tank); 'viet' a tube house (nha ong: a pastel front of
 * balconies with their plants and green shutters, blank unpainted side walls, a roofed pavilion on its roof). On the
 * region's `unfinished` share its top storey bare concrete and its rebar standing out of its roof.
 */
export function tubeOf(pl, Rg, R, style) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, thai = style === 'thai', g = 3.4, uh = 3.0, n = P.storeys, top = g + (n - 1) * uh;
  const face = thai ? pick(R, C.shop) : pick(R, C.pastel), bare = R() < (Rg.unfinished ?? 0), at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  const finished = bare ? top - uh : top;
  out.push(...box(0, v0, w, v1, 0, top, 'concrete', thai ? C.concrete : '#9c9a94', ['-v', 'top']), ...at([panel(0, w, 0, finished, 0, 'paint', face)]));
  if (bare) out.push(...at([panel(0, w, finished, top, 0, 'concrete', '#a3a09a'), panel(0.4, w - 0.4, finished + 0.6, top - 0.4, -0.01, 'recess', '#3a3836')]));
  // (an ad painted on a blank side wall, Vietnam's)
  if (!thai && R() < 0.3) out.push(F([[0, v0 + 2, g], [0, v0 + 2 + Math.min(6, v1 - v0 - 3), g], [0, v0 + 2 + Math.min(6, v1 - v0 - 3), top - 1], [0, v0 + 2, top - 1]].map(([u, v, z]) => [u - 0.02, v, z]), [-1, 0, 0], 'sign', pick(R, C.sign)));
  // its ground storey: its folding steel gate (Thailand's) or its open shop (Vietnam's), its signboard over it
  if (thai) { const k = Math.round(w / 0.12), open = R() < 0.6; out.push(...at([panel(0.2, w - 0.2, 0.05, 2.9, -0.01, 'recess', C.recess)])); for (let i = 0; i <= k; i++) { const u = 0.2 + ((w - 0.4) * i) / k; if (open && u > 0.9 && u < w - 0.9) continue; out.push(...at([panel(u - 0.02, u + 0.02, 0.05, 2.9, -0.03, 'gate', pick(R, C.gateSteel))])); } }
  else out.push(...at([panel(0.2, w - 0.2, 0.05, 2.9, -0.01, 'recess', C.recess)]));
  out.push(...at([...box(0.05, -0.25, w - 0.05, -0.02, 2.95, 3.35, 'sign', pick(R, C.sign), ['+v'])]));
  if (thai && R() < 0.55) out.push(...at(awningAt(0.1, w - 0.1, P.apron, 2.9, pick(R, C.tarp))));
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh;
    if (bare && f === n - 1) break;
    if (thai) {
      out.push(...at([panel(0.4, w - 0.4, z + 0.7, z + 2.3, -0.02, 'glass', C.glass)]));
      if (R() < 0.6) out.push(...at([...box(w * 0.55, -0.45, w * 0.55 + 0.8, -0.05, z + 0.3, z + 0.9, 'alu', '#e4e6e7')]));
    } else {
      // a balcony: its slab, its rail, its plants, its door between its green shutters
      out.push(...at([...box(0.15, -0.9, w - 0.15, 0, z - 0.12, z + 0.02, 'concrete', '#c9c6be', ['+v']), ...box(0.15, -0.92, w - 0.15, -0.86, z + 0.02, z + 1.0, 'rail', '#3a3d42', ['+v'])]));
      out.push(...at([panel(w / 2 - 0.6, w / 2 + 0.6, z + 0.1, z + 2.3, -0.02, 'glass', C.glass), panel(w / 2 - 1.1, w / 2 - 0.6, z + 0.1, z + 2.3, -0.03, 'gate', C.shutterGreen), panel(w / 2 + 0.6, w / 2 + 1.1, z + 0.1, z + 2.3, -0.03, 'gate', C.shutterGreen)]));
      if (R() < 0.7) for (const u of [0.35, w - 0.75]) out.push(...at([...box(u, -0.8, u + 0.4, -0.4, z + 0.02, z + 0.5, 'plant', C.plant ?? '#4f7a3a')]));
    }
  }
  if (bare) out.push(...rebarAt(0, v0, w, v1, top));
  else {
    out.push(...flatRoof(0, v0, w, v1, top, C));
    if (thai) out.push(...tankAt(w / 2, v1 - 1.5, top, C));
    else if (R() < 0.5) { const pz = top + STOREY.parapet; for (const [u, v] of [[0.4, v0 + 0.8], [w - 0.4, v0 + 0.8], [0.4, v0 + 3.4], [w - 0.4, v0 + 3.4]]) out.push(...box(u - 0.1, v - 0.1, u + 0.1, v + 0.1, top, pz + 2.0, 'column', '#a8322a')); out.push(...curvedRoof({ u0: 0.3, u1: w - 0.3, v0: v0 + 0.7, v1: v0 + 3.5, z0: pz + 2.0, pitch: 30, o: 0.4, os: 0.3, rise: 0.3, sag: 0.2, n: 4, tails: false, hex: C.terracotta ?? '#9a5a42', ridgeHex: C.terracottaRidge ?? '#7a4434', gableHex: face, under: '#5a3a26' }).faces); }
  }
  return built(out, [[0, v0, w, v1, top + 2.6]], [w / 2, v0], top + 2.6);
}

/** A HOUSE ON STILTS (ruan yok sung): its timber room over its posts, its floor's stair from its yard, a steep corrugated
 *  roof, a low fence along the lane with its gap. */
export function ruanyokOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, L = LOTS_LIFT, wall = pick(R, C.teak);
  for (const u of [u0, (u0 + u1) / 2 - 0.12, u1 - 0.25]) for (const v of [v0, (v0 + v1) / 2 - 0.12, v1 - 0.25]) out.push(...box(u, v, u + 0.25, v + 0.25, 0, L, 'concrete', '#a8a49c', ['top']));
  out.push(...box(u0 - 0.2, v0 - 0.2, u1 + 0.2, v1 + 0.2, L, L + 0.22, 'timber', '#5a3e2a'), ...box(u0, v0, u1, v1, L + 0.22, L + 2.8, 'timber', wall, ['top']));
  for (const v of [v0, v1]) for (const f of [0.3, 0.65]) { const u = u0 + (u1 - u0) * f; out.push(F([[u - 0.5, v - 0.01 * (v === v0 ? 1 : -1), L + 0.9], [u + 0.5, v - 0.01 * (v === v0 ? 1 : -1), L + 0.9], [u + 0.5, v - 0.01 * (v === v0 ? 1 : -1), L + 2.1], [u - 0.5, v - 0.01 * (v === v0 ? 1 : -1), L + 2.1]], [0, v === v0 ? -1 : 1, 0], 'recess', C.recess)); }
  out.push(F([[u1 - 1.4, v0 - 2.6, 0], [u1 - 0.4, v0 - 2.6, 0], [u1 - 0.4, v0, L], [u1 - 1.4, v0, L]], [0, -0.7, 1], 'timber', '#5a3e2a'));
  const along = u1 - u0 >= v1 - v0, rA = { pitch: Rg.pitch.stilt, of: 0.9, ob: 0.9, os: 0.6, hex: pick(R, C.sheet), ridgeHex: '#6a6e72', gableHex: wall, under: wall };
  const RF = along ? gableRoof({ u0, u1, v0, v1, z0: L + 2.8, ...rA }) : (() => { const r = gableRoof({ u0: v0, u1: v1, v0: u0, v1: u1, z0: L + 2.8, ...rA }); return { faces: swapUV(r.faces), top: r.top }; })();
  out.push(...RF.faces.map((f) => (f.role === 'roof' ? { ...f, role: 'sheet' } : f)));
  const ga = w / 2 - 1.5;
  for (const [a, b] of [[0, ga], [ga + 3, w]]) if (b - a > 0.2) out.push(...box(a, 0, b, 0.08, 0, 0.9, 'bamboo', C.bamboo, ['-u', '+u']));
  return built(out, [[u0, v0, u1, v1, RF.top, L]], [(u0 + u1) / 2, v0], RF.top);
}
const LOTS_LIFT = 2.4;

/** A GARDEN HOUSE (nha vuon): one storey of washed walls, its porch of red columns under its curved terracotta roof, its
 *  low wall along the lane and its gate between its piers. */
export function nhavuonOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, h = 3.2, wall = pick(R, C.ochre), pv = v0 - 1.8;
  out.push(...box(u0 - 0.3, pv - 0.3, u1 + 0.3, v1 + 0.3, 0, 0.45, 'stone', '#a39f97'), ...box(u0, v0, u1, v1, 0.45, h, 'stucco', wall, ['top']));
  for (let i = 0; i <= 4; i++) { const u = u0 + ((u1 - u0) * i) / 4; out.push(...box(u - 0.14, pv, u + 0.14, pv + 0.28, 0.45, h, 'column', '#a8322a', ['top'])); }
  for (let i = 0; i < 3; i++) { const c = u0 + (u1 - u0) * (i + 0.5) / 3; out.push(panel(c - 0.6, c + 0.6, 0.5, 2.5, v0 - 0.01, 'gate', '#5a3a26')); }
  out.push(...curvedRoof({ u0, u1, v0: pv, v1, z0: h, pitch: Rg.pitch.main, o: 0.7, os: 0.5, rise: 0.35, sag: 0.2, n: 6, tails: false, hex: C.terracotta, ridgeHex: C.terracottaRidge, gableHex: wall, under: '#5a3a26' }).faces);
  const ga = w / 2 - 1.6;
  for (const [a, b] of [[0, ga], [ga + 3.2, w]]) if (b - a > 0.2) out.push(...box(a, 0, b, 0.22, 0, 1.2, 'stucco', '#e8e2d2'));
  for (const u of [ga - 0.3, ga + 3.2]) out.push(...box(u, -0.05, u + 0.3, 0.3, 0, 2.2, 'stucco', wall));
  return built(out, [[u0 - 0.3, pv - 0.3, u1 + 0.3, v1 + 0.3, h + 2.5]], [(u0 + u1) / 2, pv], h + 2.5);
}

/** A VACANT LOT: its rubble, its weeds, a shack of corrugated sheet on some. */
export function vacantOf(pl, Rg, R) {
  const { w, d, plan: P } = pl, C = Rg.paint, out = [], boxes = [];
  for (let i = 0; i < 6; i++) { const u = 0.8 + (w - 1.6) * R(), v = 1 + (d - 2) * R(), s = 0.25 + 0.45 * R(); out.push(...box(u - s, v - s, u + s, v + s, 0, s * (R() < 0.5 ? 0.6 : 1.2), R() < 0.5 ? 'leaf' : 'stone', R() < 0.5 ? '#5f7a3e' : '#9a958c')); }
  if (P.shack) {
    const [su, sv] = P.shack, sh = pick(R, C.sheet);
    out.push(...box(su - 1.5, sv - 1.2, su + 1.5, sv + 1.2, 0, 2.2, 'corrugated', sh, ['top']), F([[su - 1.7, sv - 1.4, 2.5], [su + 1.7, sv - 1.4, 2.5], [su + 1.7, sv + 1.4, 2.1], [su - 1.7, sv + 1.4, 2.1]], [0, 0.15, 1], 'sheet', sh));
    out.push(panel(su - 0.4, su + 0.4, 0.02, 1.9, sv - 1.21, 'recess', C.recess));
    boxes.push([su - 1.5, sv - 1.2, su + 1.5, sv + 1.2, 2.5]);
  }
  return built(out, boxes, [w / 2, 0], 2.5);
}

/** A street stall at (u, v) in its lot's frame: its cart, its parasol on its pole, its plastic stools. */
export function stallAt(u, v, R, C) {
  const out = [...box(u - 0.7, v - 0.35, u + 0.7, v + 0.35, 0, 0.9, 'alu', '#c9ccce'), ...box(u - 0.75, v - 0.4, u + 0.75, v + 0.4, 0.9, 0.95, 'alu', '#9ea2a5'), ...box(u - 0.03, v - 0.03, u + 0.03, v + 0.03, 0.95, 2.3, 'pole', '#6a6e72')];
  const r = 1.2, hex = pick(R, C.umbrella), apex = [u, v, 2.55], ring = Array.from({ length: 8 }, (_, k) => [u + r * Math.cos((k * Math.PI) / 4), v + r * Math.sin((k * Math.PI) / 4), 2.2]);
  for (let k = 0; k < 8; k++) out.push(F([ring[k], ring[(k + 1) % 8], apex], [0, 0, 1], 'tarp', k % 2 ? hex : '#f2efe6'));
  for (const [du, dv] of [[-1.0, -0.7], [0.9, -0.8], [0.1, -1.1]]) out.push(...box(u + du - 0.15, v + dv - 0.15, u + du + 0.15, v + dv + 0.15, 0, 0.45, 'stool', pick(R, C.stool)));
  return out;
}

/** The corners of a roof hooked up (Vietnam's dao, a dragon's tail at each eave's corner): beams up and out off them. */
const hooksAt = ([u0, v0, u1, v1], z, len, hex) => [[u0, v0, -1, -1], [u1, v0, 1, -1], [u1, v1, 1, 1], [u0, v1, -1, 1]].flatMap(([u, v, su, sv]) => beam([u, v, z], [u + su * len * 0.5, v + sv * len * 0.5, z + len], 0.09, 'ridge', hex));

/**
 * A THAI WAT in its piece's frame (its front, −v, toward its gate): its gate in its white wall, its ordination hall on its
 * platform (white walls, its columns, its gable to the path), its roofs tiered and telescoped (red over green, a skirt
 * of eaves), gold finials hooked up off its gables (chofa), gilded barge boards, its golden chedi beside it.
 */
export function watOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2, [gu, gv] = S.gate;
  // its gate: two white piers and their red-roofed lintel
  for (const s of [-1, 1]) out.push(...box(gu + s * 2.2 - 0.3, gv - 0.3, gu + s * 2.2 + 0.3, gv + 0.3, 0, 3.6, 'plaster', C.watWhite, ['top']));
  out.push(...box(gu - 2.6, gv - 0.35, gu + 2.6, gv + 0.35, 3.6, 4.0, 'gold', C.gold), ...gableRoof({ u0: gu - 2.9, u1: gu + 2.9, v0: gv - 0.5, v1: gv + 0.5, z0: 4.0, pitch: 40, of: 0.3, ob: 0.3, os: 0.2, hex: C.watRed, ridgeHex: C.gold, gableHex: C.gold, under: C.watWhite }).faces);
  // its hall: its platform, its white walls and columns, its doors
  out.push(...box(u0 - 1.4, v0 - 2.0, u1 + 1.4, v1 + 1.4, 0, 1.0, 'plaster', C.watWhite));
  for (let i = 0; i < 3; i++) out.push(...box(m - 2.4, v0 - 2.0 - 0.4 * (i + 1), m + 2.4, v0 - 2.0 - 0.4 * i, 0, 1.0 - 0.33 * (i + 1) + 0.33, 'plaster', C.watWhite));
  out.push(...box(u0, v0, u1, v1, 1.0, 5.0, 'plaster', C.watWhite, ['top']));
  for (let i = 0; i <= 6; i++) { const v = v0 + ((v1 - v0) * i) / 6; for (const u of [u0 - 0.9, u1 + 0.6]) out.push(...box(u, v - 0.15, u + 0.3, v + 0.15, 1.0, 4.6, 'plaster', C.watWhite, ['top'])); }
  out.push(panel(m - 1.0, m + 1.0, 1.0, 3.8, v0 - 0.01, 'gold', C.gold), panel(m - 0.8, m + 0.8, 1.05, 3.6, v0 - 0.02, 'recess', '#3a2418'));
  // its roofs: a skirt of green eaves, its main roof (red, its ridge along the path) and a lower tier telescoped before it
  out.push(...skirtRoof({ u0: u0 - 1.1, v0: v0 - 0.4, u1: u1 + 1.1, v1: v1 + 0.4, z: 4.6, p: 1.2, pitch: 34, hex: C.watGreen, ridgeHex: C.gold, under: C.watWhite }));
  const tier = (a0, b0, a1, b1, z0, hex) => { const r = gableRoof({ u0: b0, u1: b1, v0: a0, v1: a1, z0, pitch: Rg.pitch.temple, of: 0.6, ob: 0.6, os: 0.5, hex, ridgeHex: C.gold, gableHex: C.gold, under: C.watWhite }); return { faces: swapUV(r.faces), top: r.top }; };
  const A = tier(u0, v0 + 3.5, u1, v1, 5.4, C.watRed), B = tier(u0 - 0.5, v0 - 0.2, u1 + 0.5, v0 + 4.0, 4.9, C.watGreen);
  out.push(...A.faces, ...B.faces);
  // its chofa (gold finials hooked up off its gables' apexes) and its gilded barge boards
  const t = T(Rg.pitch.temple);
  for (const [v, z0, half] of [[v0 + 3.0, 5.4, (u1 - u0) / 2], [v1 + 0.5, 5.4, (u1 - u0) / 2], [v0 - 0.7, 4.9, (u1 - u0) / 2 + 0.5]]) {
    const apex = [m, v, z0 + half * t + 0.2], s = v > (v0 + v1) / 2 ? 1 : -1;
    out.push(...beam(apex, [m, v + s * 0.4, apex[2] + 1.0], 0.1, 'gold', C.gold), ...beam([m, v + s * 0.4, apex[2] + 1.0], [m, v + s * 1.0, apex[2] + 1.3], 0.08, 'gold', C.gold));
    for (const su of [-1, 1]) out.push(...beam([m + su * (half + 0.4), v, z0 - 0.2], apex, 0.09, 'gold', C.gold));
  }
  // its chedi: its square terraces, its bell, its rings and its spire, golden
  const [cu, cv] = S.chedi;
  let z = 0;
  for (const [r, h, hex] of [[3.2, 1.2, C.watWhite], [2.6, 1.0, C.watWhite], [2.1, 0.8, C.gold], [1.8, 1.4, C.gold], [1.5, 1.2, C.gold], [1.0, 0.8, C.gold], [0.6, 1.4, C.gold], [0.3, 2.0, C.gold]]) { out.push(...box(cu - r, cv - r, cu + r, cv + r, z, z + h, 'gold', hex)); z += h; }
  out.push(...beam([cu, cv, z], [cu, cv, z + 3.2], 0.08, 'gold', C.gold));
  return built(out, [[u0 - 1.4, v0 - 2.0, u1 + 1.4, v1 + 1.4, Math.max(A.top, B.top) + 1.4], [cu - 3.2, cv - 3.2, cu + 3.2, cv + 3.2, z + 3.2]], [m, v0 - 3.2], Math.max(A.top, z + 3.2));
}

/**
 * A VIETNAMESE PAGODA in its piece's frame (its front, −v, toward its gate): its three-door gate (the tam quan, its middle
 * bay's roof over its sides'), a tiered tower on its court, its hall of ochre walls and red columns on its platform, its
 * curved tile over a skirt of eaves, the corners of both hooked up.
 */
export function chuaOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2, [g0, gv0, g1, gv1] = S.gatehall, wall = C.chuaWall, red = C.chuaRed;
  // its gate: four piers, three bays, the middle under the higher roof
  const bw = (g1 - g0) / 3;
  for (let i = 0; i <= 3; i++) { const u = g0 + i * bw; out.push(...box(u - 0.4, gv0, u + 0.4, gv1, 0, i === 1 || i === 2 ? 5.0 : 3.8, 'stucco', wall, ['top'])); }
  for (const [a, b, z, high] of [[g0, g0 + bw, 3.8, false], [g0 + bw, g0 + 2 * bw, 5.0, true], [g0 + 2 * bw, g1, 3.8, false]]) {
    out.push(...box(a, gv0, b, gv1, z - 0.6, z, 'stucco', wall));
    const r = curvedRoof({ u0: a - 0.2, u1: b + 0.2, v0: gv0 + 0.4, v1: gv1 - 0.4, z0: z, pitch: 30, o: 0.7, os: 0.4, rise: high ? 0.6 : 0.4, sag: 0.3, n: 5, tails: false, hex: C.terracotta, ridgeHex: C.terracottaRidge, gableHex: wall, under: red });
    out.push(...r.faces, ...hooksAt([a - 0.6, gv0 - 0.3, b + 0.6, gv1 + 0.3], z - 0.15, 0.9, C.terracottaRidge));
  }
  // its tower: square tiers, each under its own little skirt, its finial
  const [tu, tv] = S.tower;
  let z = 0;
  out.push(...box(tu - 2.2, tv - 2.2, tu + 2.2, tv + 2.2, 0, 0.6, 'stone', '#a39f97')); z = 0.6;
  for (let k = 0; k < 6; k++) { const r = 1.6 - 0.16 * k, h = k === 0 ? 2.6 : 1.9; out.push(...box(tu - r, tv - r, tu + r, tv + r, z, z + h, 'stucco', k % 2 ? wall : '#e8e0c8', ['top']), ...skirtRoof({ u0: tu - r, v0: tv - r, u1: tu + r, v1: tv + r, z: z + h, p: 0.55, pitch: 28, hex: C.terracotta, ridgeHex: C.terracottaRidge, under: red })); z += h + 0.15; }
  out.push(...beam([tu, tv, z], [tu, tv, z + 1.8], 0.12, 'gold', C.gold));
  // its hall: its platform, its walls, its red columns and doors, a skirt of eaves and its curved roof, their corners hooked
  out.push(...box(u0 - 1.4, v0 - 2.4, u1 + 1.4, v1 + 1.0, 0, 0.8, 'stone', '#a39f97'));
  out.push(...box(u0, v0, u1, v1, 0.8, 4.2, 'stucco', wall, ['top']));
  for (let i = 0; i <= 5; i++) { const u = u0 + ((u1 - u0) * i) / 5; out.push(...box(u - 0.24, v0 - 1.8, u + 0.24, v0 - 1.32, 0.8, 4.2, 'column', red, ['top'])); }
  for (let i = 1; i < 4; i++) { const c = u0 + ((u1 - u0) * (i + 0.5)) / 5; out.push(panel(c - 0.8, c + 0.8, 0.85, 3.3, v0 - 0.01, 'gate', '#5a3a26')); }
  out.push(...skirtRoof({ u0: u0 - 0.3, v0: v0 - 1.9, u1: u1 + 0.3, v1: v1 + 0.3, z: 4.2, p: 1.4, pitch: 26, hex: C.terracotta, ridgeHex: C.terracottaRidge, under: red }), ...hooksAt([u0 - 1.7, v0 - 3.3, u1 + 1.7, v1 + 1.7], 4.2 - 1.4 * T(26), 1.1, C.terracottaRidge));
  const RF = curvedRoof({ u0: u0 + 1.0, u1: u1 - 1.0, v0: v0 + 0.3, v1: v1 - 0.3, z0: 5.0, pitch: Rg.pitch.temple, o: 0.9, os: 0.6, rise: 0.9, sag: 0.45, n: 10, tails: false, hex: C.terracotta, ridgeHex: C.terracottaRidge, gableHex: wall, under: red });
  out.push(...RF.faces);
  return built(out, [[u0 - 1.4, v0 - 2.4, u1 + 1.4, v1 + 1.0, RF.top], [g0 - 0.4, gv0, g0 + bw - 0.6, gv1, 5.5], [g0 + 2 * bw + 0.6, gv0, g1 + 0.4, gv1, 5.5], [tu - 2.2, tv - 2.2, tu + 2.2, tv + 2.2, z + 1.8]], [m, v0 - 3.4], RF.top);
}

// ── MALAYSIA's and the PHILIPPINES' buildings ──────────────────────────────────────────────────────────────────────────
/**
 * A hip roof over [u0, u1] × [v0, v1] at z0, `o` out at `pitch`: its ridge along its longer side, its hips down to each
 * corner; its slopes (`role`: 'roof' a tile, 'sheet' corrugated), its soffit, its fascia, its ridge and its hips.
 */
export function hipRoof({ u0, u1, v0, v1, z0, pitch, o = 0.6, hex, ridgeHex, under, role = 'roof' }) {
  const t = T(pitch), a0 = u0 - o, a1 = u1 + o, b0 = v0 - o, b1 = v1 + o, ze = z0 - o * t, L = LIFT, W = a1 - a0, D = b1 - b0, h = Math.min(W, D) / 2, zr = ze + h * t + L;
  const E = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([u, v]) => [u, v, ze + L]), along = W >= D;
  const r0 = along ? [a0 + h, (b0 + b1) / 2, zr] : [(a0 + a1) / 2, b0 + h, zr], r1 = along ? [a1 - h, (b0 + b1) / 2, zr] : [(a0 + a1) / 2, b1 - h, zr];
  const out = along
    ? [F([E[0], E[1], r1, r0], [0, -t, 1], role, hex), F([E[1], E[2], r1], [t, 0, 1], role, hex), F([E[2], E[3], r0, r1], [0, t, 1], role, hex), F([E[3], E[0], r0], [-t, 0, 1], role, hex)]
    : [F([E[0], E[1], r0], [0, -t, 1], role, hex), F([E[1], E[2], r1, r0], [t, 0, 1], role, hex), F([E[2], E[3], r1], [0, t, 1], role, hex), F([E[3], E[0], r0, r1], [-t, 0, 1], role, hex)];
  out.push(F([[a0, b1, ze], [a1, b1, ze], [a1, b0, ze], [a0, b0, ze]], [0, 0, -1], 'soffit', under));
  for (let k = 0; k < 4; k++) { const A = E[k], B = E[(k + 1) % 4], n = [[0, -1], [1, 0], [0, 1], [-1, 0]][k]; out.push(F([[A[0], A[1], ze], [B[0], B[1], ze], [B[0], B[1], ze + L], [A[0], A[1], ze + L]], [n[0], n[1], 0], 'fascia', ridgeHex)); }
  if (along ? r1[0] - r0[0] > 0.05 : r1[1] - r0[1] > 0.05) out.push(...beam(r0, r1, 0.12, 'ridge', ridgeHex));
  for (let k = 0; k < 4; k++) out.push(...beam(E[k], (along ? E[k][0] < (a0 + a1) / 2 : E[k][1] < (b0 + b1) / 2) ? r0 : r1, 0.08, 'ridge', ridgeHex));
  return { faces: out, top: zr + 0.15 };
}

/** A round thing's wall: an n-sided prism of radius r at (u, v) from z0 to z1, its faces facing out. */
function drumAt(u, v, z0, z1, r, n, role, hex, top = false) {
  const out = [], P = (k, z) => [u + r * Math.cos((2 * Math.PI * k) / n), v + r * Math.sin((2 * Math.PI * k) / n), z];
  for (let k = 0; k < n; k++) { const a = (2 * Math.PI * (k + 0.5)) / n; out.push(F([P(k, z0), P(k + 1, z0), P(k + 1, z1), P(k, z1)], [Math.cos(a), Math.sin(a), 0], role, hex)); }
  if (top) out.push(F(Array.from({ length: n }, (_, k) => P(k, z1)), [0, 0, 1], role, hex));
  return out;
}

/** A dome of radius r at (u, v) from z (n ribs round, `bands` up it; `swell` over 1 an onion's bulge), its finial and
 *  its crescent at its crown. */
export function domeAt(u, v, z, r, hex, { n = 12, bands = 5, swell = 1.1, role = 'dome', finial = '#d8a63c' } = {}) {
  const out = [], ring = (j) => { const p = (j / bands) * (Math.PI / 2), rr = r * Math.cos(p) * (j < bands ? 1 + (swell - 1) * Math.sin(2 * p) : 1); return Array.from({ length: n }, (_, k) => [u + rr * Math.cos((2 * Math.PI * k) / n), v + rr * Math.sin((2 * Math.PI * k) / n), z + r * 1.15 * Math.sin(p)]); };
  for (let j = 0; j < bands; j++) {
    const A = ring(j), B = ring(j + 1), p = ((j + 0.5) / bands) * (Math.PI / 2);
    for (let k = 0; k < n; k++) { const a = (2 * Math.PI * (k + 0.5)) / n, o = [Math.cos(a) * Math.cos(p), Math.sin(a) * Math.cos(p), Math.sin(p)]; out.push(j === bands - 1 ? F([A[k], A[(k + 1) % n], B[0]], o, role, hex) : F([A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]], o, role, hex)); }
  }
  const zt = z + r * 1.15;
  out.push(...beam([u, v, zt], [u, v, zt + Math.max(0.6, r * 0.35)], Math.max(0.04, r * 0.03), 'gold', finial), ...box(u - r * 0.05, v - 0.03, u + r * 0.05, v + 0.03, zt + r * 0.35, zt + r * 0.5, 'gold', finial));
  return out;
}

/** A pointed arch's dark opening on a front plane v (facing −v): its jambs to z1, its point `p` over them. */
const archAt = (u0, u1, z0, z1, v, p, hex) => [panel(u0, u1, z0, z1, v, 'recess', hex), F([[u0, v, z1], [u1, v, z1], [(u0 + u1) / 2, v, z1 + p]], [0, -1, 0], 'recess', hex)];

/**
 * A STRAITS SHOPHOUSE (a Penang, a Melaka house) over its five-foot way: two storeys, its pastel front between its white
 * pilasters, its tall windows each between its louvred timber shutters, the vents of its frieze under its cornice, its
 * shop behind its half-doors under its signboard, its clay-tile roof along the street.
 */
export function straitsOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, , , bd] = P.body, a = P.arcade, g = 4.0, uh = 3.6, top = g + (P.storeys - 1) * uh;
  const face = pick(R, C.straits), lv = pick(R, C.louvre), pil = C.pilaster;
  out.push(...box(0, a, w, bd, 0, g, 'concrete', C.concrete, ['-v', 'top']), ...box(0, 0, w, bd, g, top, 'stucco', face, ['-v', 'top']));
  out.push(panel(0, w, g, top, 0, 'stucco', face), ...arcadeOf(w, a, g, pil, pil, 'stucco'), ...arcadeShop(w, a, g, R, C, pick(R, ['#1e1a18', '#5a1e1a', '#1f3a2a'])));
  // its pilasters, its cornice over the five-foot way and at its eaves, the frieze's vents
  for (const [u0, u1] of [[0, 0.3], [w - 0.3, w]]) out.push(...box(u0, -0.1, u1, 0, g, top, 'stucco', pil, ['+v', 'top']));
  out.push(...box(-0.04, -0.2, w + 0.04, 0, g - 0.2, g + 0.1, 'stucco', pil, ['+v']), ...box(-0.04, -0.22, w + 0.04, 0, top - 0.25, top, 'stucco', pil, ['+v']));
  for (let i = 0; i < Math.max(2, Math.round(w / 1.2)); i++) { const c = (w * (i + 0.5)) / Math.max(2, Math.round(w / 1.2)); out.push(panel(c - 0.25, c + 0.25, top - 0.6, top - 0.35, -0.02, 'recess', C.recess)); }
  for (let f = 1; f < P.storeys; f++) {
    const z = g + (f - 1) * uh, nw = w > 5.6 ? 3 : 2, ww = Math.min(0.9, w / nw - 0.95);
    for (let i = 0; i < nw; i++) {
      const c = (w * (i + 0.5)) / nw;
      out.push(panel(c - ww / 2, c + ww / 2, z + 0.55, z + 2.75, -0.02, 'recess', C.recess), panel(c - ww / 2 - 0.42, c - ww / 2 - 0.02, z + 0.55, z + 2.75, -0.04, 'gate', lv), panel(c + ww / 2 + 0.02, c + ww / 2 + 0.42, z + 0.55, z + 2.75, -0.04, 'gate', lv));
      out.push(...box(c - ww / 2 - 0.1, -0.12, c + ww / 2 + 0.1, 0, z + 2.75, z + 2.95, 'stucco', pil, ['+v']));
    }
  }
  const RF = gableRoof({ u0: 0, u1: w, v0: 0, v1: bd, z0: top, pitch: Rg.pitch.main, of: 0.5, ob: 0.4, os: 0, hex: C.clay, ridgeHex: C.clayRidge, gableHex: face, under: '#5a3e2a' });
  out.push(...RF.faces);
  return built(out, [[0, a, w, bd, RF.top], [0, 0, w, a, RF.top, g], [0, 0, 0.42, 0.55, g], [w - 0.42, 0, w, 0.55, g]], [w / 2, a], RF.top);
}

/** A CONCRETE SHOPLOT over its covered walk: two to four storeys, rendered and painted, a great signboard across its
 *  first storey, its windows in bands, air conditioners on its front, a flat roof behind its parapet, a tank on some. */
export function shoplotOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, , , bd] = P.body, a = P.arcade, g = 3.6, uh = 3.3, top = g + (P.storeys - 1) * uh, face = pick(R, C.shoplot);
  out.push(...box(0, a, w, bd, 0, g, 'concrete', C.concrete, ['-v', 'top']), ...box(0, 0, w, bd, g, top, 'concrete', C.concrete, ['-v', 'top']));
  out.push(panel(0, w, g, top, 0, 'paint', face), ...arcadeOf(w, a, g, face, '#d9d6cf', 'paint'), ...arcadeShop(w, a, g, R, C, pick(R, C.sign)), ...flatRoof(0, 0, w, bd, top, C));
  out.push(...box(0.05, -0.3, w - 0.05, -0.05, g + 0.1, g + 1.3, 'sign', pick(R, C.sign), ['+v']));
  for (let f = 1; f < P.storeys; f++) {
    const z = g + (f - 1) * uh;
    out.push(...windows(0.4, w - 0.4, z + (f === 1 ? 0.6 : 0), 0, Math.max(2, Math.round(w / 1.6)), C), ...box(-0.03, -0.15, w + 0.03, 0, z + 2.6, z + 2.8, 'concrete', C.concrete, ['+v']));
    if (R() < 0.5) { const u = R() < 0.5 ? 0.3 : w - 1.1; out.push(...box(u, -0.45, u + 0.8, -0.05, z + 0.3, z + 0.9, 'alu', '#e4e6e7')); }
  }
  if (R() < 0.4) out.push(...tankAt(w / 2, bd - 1.5, top, C));
  return built(out, [[0, a, w, bd, top + STOREY.parapet], [0, 0, w, a, top + STOREY.parapet, g], [0, 0, 0.42, 0.55, g], [w - 0.42, 0, w, 0.55, g]], [w / 2, a], top + STOREY.parapet);
}

/** A TERRACE LINK HOUSE (rumah teres): two storeys behind its porch, its car under the porch's slab, its grilled door and
 *  windows, its low wall and steel gate on the lane, its clay-tile roof running along the row. */
export function teresOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 3.0, top = uh * P.storeys, face = pick(R, C.teres), gr = '#2a2c2e';
  out.push(...box(u0, v0, u1, v1, 0, top, 'paint', face, ['top']));
  const pv = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(panel(u0 + 0.6, u0 + 1.6, 0.02, 2.3, v0 - 0.02, 'recess', '#5a3e2a'), ...pv(grille(u0 + 0.55, u0 + 1.65, 0.02, 2.35, 0.08, gr)), panel(u0 + 2.2, u1 - 0.6, 0.9, 2.2, v0 - 0.02, 'glass', C.glass), ...pv(grille(u0 + 2.15, u1 - 0.55, 0.85, 2.25, 0.08, gr)));
  for (let f = 1; f < P.storeys; f++) out.push(...pv(windows(u0 + 0.5, u1 - 0.5, f * uh - 0.2, 0, 2, C)));
  // its porch: a slab on two columns over its car
  out.push(...box(u0 + 0.1, 1.0, u1 - 0.1, v0, 2.7, 2.9, 'concrete', face, []));
  for (const u of [u0 + 0.15, u1 - 0.45]) out.push(...box(u, 1.0, u + 0.3, 1.3, 0, 2.7, 'concrete', face, ['top']));
  out.push(...gableRoof({ u0, u1, v0, v1, z0: top, pitch: Rg.pitch.main, of: 0.6, ob: 0.6, os: 0, hex: C.clay, ridgeHex: C.clayRidge, gableHex: face, under: '#e8e2d6' }).faces);
  out.push(...box(0, 0, w, 0.2, 0, 0.8, 'paint', face), ...box(0.3, -0.02, w - 0.3, 0.06, 0.8, 1.7, 'grille', gr, ['top']));
  const RT = top + ((v1 - v0) / 2 + 0.6) * T(Rg.pitch.main);
  return built(out, [[u0, v0, u1, v1, RT]], [w / 2, v0], RT);
}

/**
 * A STONE-AND-TIMBER HOUSE (bahay na bato): its lower storey of weathered stone (its great door, its grilled windows),
 * its timber upper storey overhanging the lane on brackets, sliding windows of capiz shell over little ventanillas
 * behind their balusters, a hipped roof of clay tile.
 */
export function bahaynabatoOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, , , bd] = P.body, g = 3.4, uh = 3.2, top = g + uh, o = 0.8, stone = pick(R, C.adobe), wood = pick(R, C.hardwood);
  out.push(...box(0, 0, w, bd, 0, g, 'stone', stone, ['top']), ...box(0, -o, w, bd, g, top, 'timber', wood, ['top']));
  // its great door (the zaguan's) and its grilled windows in the stone
  out.push(panel(w / 2 - 1.2, w / 2 + 1.2, 0.02, 2.9, -0.02, 'gate', '#4a3424'));
  for (const c of [w * 0.15, w * 0.85]) if (w > 7) out.push(panel(c - 0.45, c + 0.45, 1.0, 2.3, -0.02, 'recess', C.recess), ...grille(c - 0.5, c + 0.5, 0.95, 2.35, 0.1, '#2a2c2e'));
  // its brackets under its overhang, its capiz windows' band and its ventanillas below them
  for (let i = 0; i <= Math.round(w / 1.6); i++) { const u = Math.min(w - 0.1, Math.max(0.1, (w * i) / Math.round(w / 1.6))); out.push(...beam([u, 0, g - 0.9], [u, -o + 0.05, g - 0.02], 0.07, 'timber', wood)); }
  const k = Math.max(3, Math.round(w / 0.9));
  for (let i = 0; i < k; i++) {
    const a = 0.35 + ((w - 0.7) * i) / k, b = 0.35 + ((w - 0.7) * (i + 1)) / k;
    out.push(panel(a + 0.04, b - 0.04, g + 1.05, g + 2.65, -o - 0.02, 'capiz', C.capiz), panel(a + 0.04, b - 0.04, g + 0.25, g + 0.85, -o - 0.02, 'recess', C.recess));
    for (let j = 1; j < 4; j++) out.push(panel(a + 0.04, b - 0.04, g + 1.05 + j * 0.4 - 0.02, g + 1.05 + j * 0.4 + 0.02, -o - 0.03, 'timber', wood));
    out.push(panel((a + b) / 2 - 0.03, (a + b) / 2 + 0.03, g + 0.25, g + 0.85, -o - 0.03, 'timber', wood));
  }
  const RF = hipRoof({ u0: 0, u1: w, v0: -o, v1: bd, z0: top, pitch: 30, o: 0.7, hex: C.clay, ridgeHex: C.clayRidge, under: wood });
  out.push(...RF.faces);
  return built(out, [[0, 0, w, bd, RF.top], [0, -o, w, 0, RF.top, g]], [w / 2, 0], RF.top);
}

/**
 * A HOLLOW-BLOCK ROW HOUSE on its apron: two or three storeys painted bright, bare block at its sides, its windows behind
 * grilles, a sari-sari store's grilled window and its counter on some, a tarpaulin banner on some, a corrugated roof in
 * red or green or blue; on the region's `unfinished` share its top storey bare and its rebar standing out of its roof.
 */
export function pinoyOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.0, uh = 2.8, n = P.storeys, top = g + (n - 1) * uh, at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  const face = pick(R, C.pinoy), bare = R() < (Rg.unfinished ?? 0), gr = pick(R, C.grille), finished = bare ? top - uh : top;
  out.push(...box(0, v0, w, v1, 0, top, 'block', '#a29f98', ['-v', 'top']), ...at([panel(0, w, 0, finished, 0, 'paint', face)]));
  if (bare) out.push(...at([panel(0, w, finished, top, 0, 'block', '#a8a59e'), panel(0.4, w - 0.4, finished + 0.6, top - 0.4, -0.01, 'recess', '#3a3836')]));
  // its ground storey: a sari-sari store's window and counter (its grille, its sign) or its door and its grilled window
  if (R() < 0.4) {
    const s0 = 0.3, s1 = Math.min(w - 1.4, 2.6);
    out.push(...at([panel(s0, s1, 0.9, 2.3, -0.01, 'recess', C.recess), ...grille(s0, s1, 0.9, 2.3, 0.12, gr), ...box(s0 - 0.05, -0.4, s1 + 0.05, 0, 0.85, 0.95, 'timber', '#6a4a32', ['+v']), ...box(s0, -0.2, s1, -0.02, 2.45, 2.85, 'sign', pick(R, C.sign), ['+v']), panel(w - 1.2, w - 0.3, 0.02, 2.2, -0.01, 'gate', '#5a3e2a')]));
  } else out.push(...at([panel(0.4, 1.3, 0.02, 2.2, -0.01, 'gate', '#5a3e2a'), panel(1.8, w - 0.4, 0.9, 2.2, -0.01, 'glass', C.glass), ...grille(1.75, w - 0.35, 0.85, 2.25, 0.1, gr)]));
  if (R() < 0.4) out.push(...at(awningAt(0.1, w - 0.1, P.apron, 2.7, pick(R, C.tarp))));
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh;
    if (bare && f === n - 1) break;
    out.push(...at([panel(0.5, w - 0.5, z + 0.7, z + 2.1, -0.02, 'glass', C.glass), ...grille(0.45, w - 0.45, z + 0.65, z + 2.15, 0.15, gr)]));
    if (f === 1 && R() < 0.35) out.push(...at([F([[0.3, -0.04, z + 0.05], [w - 0.3, -0.04, z + 0.05], [w - 0.3, -0.04, z + 0.6], [0.3, -0.04, z + 0.6]], [0, -1, 0], 'tarp', pick(R, C.tarp))]));
  }
  if (bare) out.push(...rebarAt(0, v0, w, v1, top));
  else out.push(...gableRoof({ u0: 0, u1: w, v0, v1, z0: top, pitch: 14, of: 0.5, ob: 0.3, os: 0, hex: pick(R, C.roofGI), ridgeHex: '#6a6e72', gableHex: '#a29f98', under: '#8a8780' }).faces.map((f) => (f.role === 'roof' ? { ...f, role: 'sheet' } : f)));
  const RT = top + ((v1 - v0) / 2 + 0.5) * T(14) + 0.4;
  return built(out, [[0, v0, w, v1, bare ? top + 1.3 : RT]], [w / 2, v0], bare ? top + 1.3 : RT);
}

/** A CONCRETE BUNGALOW behind its wall: painted, its windows behind grilles, a hipped corrugated roof in red or green or
 *  blue, its painted wall and its steel gate on the lane. */
export function bungalowOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 3.0, top = uh * P.storeys, face = pick(R, C.pinoy), gr = pick(R, C.grille);
  const pv = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(u0, v0, u1, v1, 0, top, 'paint', face, ['top']));
  out.push(panel((u0 + u1) / 2 - 0.5, (u0 + u1) / 2 + 0.5, 0.02, 2.2, v0 - 0.02, 'gate', '#5a3e2a'));
  for (let f = 0; f < P.storeys; f++) for (const [a, b] of [[u0 + 0.6, (u0 + u1) / 2 - 1.0], [(u0 + u1) / 2 + 1.0, u1 - 0.6]]) if (b - a > 0.6) out.push(...pv([panel(a, b, f * uh + 0.9, f * uh + 2.2, -0.02, 'glass', C.glass), ...grille(a - 0.05, b + 0.05, f * uh + 0.85, f * uh + 2.25, 0.1, gr)]));
  const RF = hipRoof({ u0, u1, v0, v1, z0: top, pitch: 24, o: 0.7, hex: pick(R, C.roofGI), ridgeHex: '#6a6e72', under: '#e8e2d6', role: 'sheet' });
  out.push(...RF.faces);
  const gw = 3.2, ga = Math.max(0.3, Math.min(w - 0.3 - gw, P.slots[0][0] - gw / 2));
  for (const [a, b] of [[0, ga], [ga + gw, w]]) if (b - a > 0.2) out.push(...box(a, 0, b, 0.2, 0, 1.8, 'paint', face));
  out.push(...box(ga, 0.04, ga + gw, 0.12, 0.05, 1.9, 'grille', gr, ['top']));
  return built(out, [[u0, v0, u1, v1, RF.top]], [(u0 + u1) / 2, v0], RF.top);
}

/**
 * A MOSQUE (masjid) in its piece's frame (its front, −v, toward its forecourt): its prayer hall of white walls on its
 * plinth, a portico of pointed arches along its front, its flat roof's parapet, its great dome over its drum (the
 * region's green or gold), little domes at its corners, its minaret at its corner (its shaft, its balcony, its cap), the
 * ablution fountain on its forecourt.
 */
export function masjidOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2, vm = (v0 + v1) / 2, white = C.mosque, dome = C.dome[0], h = 7.5, pd = 3.6, trim = '#d8d2c0';
  out.push(...box(u0 - 0.8, v0 - pd - 0.8, u1 + 0.8, v1 + 0.8, 0, 0.6, 'marble', '#d8d4cb'));
  out.push(...box(u0, v0, u1, v1, 0.6, h, 'stucco', white, ['top']), ...flatRoof(u0, v0, u1, v1, h, { ...C, concrete: white }));
  // its portico: its roof slab on its piers, the pointed arches between them, the doors in the hall's wall behind
  const nb = 7, bw = (u1 - u0) / nb;
  out.push(...box(u0, v0 - pd, u1, v0, h - 2.0, h - 1.4, 'stucco', white, []), ...box(u0, v0 - pd, u1, v0 - pd + 0.3, h - 1.4, h - 0.6, 'stucco', white, ['top']));
  for (let i = 0; i <= nb; i++) out.push(...box(u0 + bw * i - 0.3, v0 - pd, u0 + bw * i + 0.3, v0 - pd + 0.6, 0.6, h - 2.0, 'stucco', white, ['top']));
  // (each bay's pointed arch: the spandrels either side of its point, down to where it springs off its piers)
  for (let i = 0; i < nb; i++) { const a = u0 + bw * i + 0.3, b = u0 + bw * (i + 1) - 0.3, c = (a + b) / 2, y = v0 - pd - 0.01, zs = h - 3.4, zt = h - 2.0; out.push(F([[a, y, zs], [c, y, zt], [a, y, zt]], [0, -1, 0], 'stucco', white), F([[b, y, zs], [b, y, zt], [c, y, zt]], [0, -1, 0], 'stucco', white)); }
  for (let i = 0; i < 3; i++) { const c = u0 + (u1 - u0) * (0.25 + 0.25 * i); out.push(...archAt(c - 0.9, c + 0.9, 0.6, 3.6, v0 - 0.01, 1.0, '#3a3430')); }
  for (const v of [v0 + 4, vm, v1 - 4]) for (const [u, s] of [[u0, -1], [u1, 1]]) out.push(F([[u + s * 0.01, v - 0.6, 2.2], [u + s * 0.01, v + 0.6, 2.2], [u + s * 0.01, v + 0.6, 4.6], [u + s * 0.01, v - 0.6, 4.6]], [s, 0, 0], 'recess', '#3a3430'));
  // its drum and its great dome, its little domes at its corners
  const rd = Math.min(u1 - u0, v1 - v0) * 0.24;
  out.push(...drumAt(m, vm, h, h + 2.4, rd, 16, 'stucco', white), ...box(m - rd - 0.2, vm - rd - 0.2, m + rd + 0.2, vm + rd + 0.2, h + 2.4, h + 2.7, 'stucco', trim));
  out.push(...domeAt(m, vm, h + 2.7, rd, dome, { n: 16, bands: 6, swell: 1.12, finial: C.gold ?? '#d8a63c' }));
  for (const [cu, cv] of [[u0 + 1.4, v0 + 1.4], [u1 - 1.4, v0 + 1.4], [u0 + 1.4, v1 - 1.4], [u1 - 1.4, v1 - 1.4]]) out.push(...drumAt(cu, cv, h, h + 1.6, 0.9, 8, 'stucco', white), ...domeAt(cu, cv, h + 1.6, 0.95, dome, { n: 8, bands: 3, finial: C.gold ?? '#d8a63c' }));
  // its minaret
  const [mu, mv] = S.minaret, mh = 22;
  out.push(...box(mu - 1.4, mv - 1.4, mu + 1.4, mv + 1.4, 0, 4, 'stucco', white), ...drumAt(mu, mv, 4, mh, 1.0, 8, 'stucco', white));
  for (const z of [10, 16]) out.push(...drumAt(mu, mv, z, z + 0.25, 1.06, 8, 'stucco', trim));
  out.push(...drumAt(mu, mv, mh - 4, mh - 3.6, 1.7, 8, 'stucco', trim, true), ...drumAt(mu, mv, mh - 3.6, mh - 2.8, 1.65, 8, 'rail', '#e8e4da'), ...drumAt(mu, mv, mh, mh + 0.4, 1.2, 8, 'stucco', trim));
  out.push(...domeAt(mu, mv, mh + 0.4, 1.1, dome, { n: 8, bands: 3, swell: 1.25, finial: C.gold ?? '#d8a63c' }));
  // the ablution fountain on its forecourt
  const [fu, fv] = S.fountain;
  out.push(...drumAt(fu, fv, 0, 0.6, 2.4, 12, 'marble', '#d8d4cb', true), F(Array.from({ length: 12 }, (_, k) => [fu + 2.1 * Math.cos((2 * Math.PI * k) / 12), fv + 2.1 * Math.sin((2 * Math.PI * k) / 12), 0.62]), [0, 0, 1], 'water', '#5a8aa0'));
  const top = h + 2.7 + rd * 1.15 + rd * 0.5;
  return built(out, [[u0 - 0.8, v0 - pd - 0.8, u1 + 0.8, v1 + 0.8, top], [mu - 1.4, mv - 1.4, mu + 1.4, mv + 1.4, mh + 2.4]], [m, v0 - pd - 1.5], Math.max(top, mh + 2.4));
}

/**
 * A SPANISH-COLONIAL CHURCH (iglesia) in its piece's frame (its front, −v, toward its plaza): its front of weathered stone
 * stepping up between its pilasters to a pediment and its cross, its arched door and its choir window, its long nave
 * behind on its buttresses under a corrugated roof, its bell tower of tiers beside it (its arched openings, its cap, its
 * cross); the monument on the plaza.
 */
export function iglesiaOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2, st = C.church, dk = C.churchDark, h = 9;
  // its nave on its buttresses, its roof (its ridge along the nave)
  out.push(...box(u0, v0, u1, v1, 0, h, 'stone', st, ['top', '-v']));
  for (let v = v0 + 4; v < v1 - 1; v += 5) for (const [a, b] of [[u0 - 1.5, u0], [u1, u1 + 1.5]]) { const inner = a < m ? [b - 0.75, b] : [a, a + 0.75]; out.push(...box(a, v - 0.6, b, v + 0.6, 0, h - 3.6, 'stone', dk, [a < m ? '+u' : '-u']), ...box(inner[0], v - 0.5, inner[1], v + 0.5, h - 3.6, h - 1.2, 'stone', dk, [a < m ? '+u' : '-u'])); }
  for (let v = v0 + 6.5; v < v1 - 2; v += 5) for (const [u, s] of [[u0, -1], [u1, 1]]) out.push(F([[u + s * 0.01, v - 0.5, 4.2], [u + s * 0.01, v + 0.5, 4.2], [u + s * 0.01, v + 0.5, 6.6], [u + s * 0.01, v - 0.5, 6.6]], [s, 0, 0], 'recess', '#2e2822'));
  const RF = gableRoof({ u0: v0, u1: v1, v0: u0, v1: u1, z0: h, pitch: Rg.pitch.church, of: 0.6, ob: 0.6, os: 0.3, gables: [false, true], hex: pick(R, C.roofGI), ridgeHex: '#6a6e72', gableHex: st, under: dk });
  out.push(...swapUV(RF.faces).map((f) => (f.role === 'roof' ? { ...f, role: 'sheet' } : f)));
  // its front: its wall rising over the nave in tiers to its pediment, its pilasters, its door, its window, its niches
  const fv = v0 - 0.9, hf = h + 3.2;
  out.push(...box(u0 - 0.6, fv, u1 + 0.6, v0, 0, hf, 'stone', st, []));
  out.push(...box(u0 + 1.6, fv, u1 - 1.6, v0, hf, hf + 2.2, 'stone', st, []), ...box(m - 2.6, fv, m + 2.6, v0, hf + 2.2, hf + 3.6, 'stone', st, ['top']));
  out.push(F([[m - 2.6, fv, hf + 3.6], [m + 2.6, fv, hf + 3.6], [m, fv, hf + 4.8]], [0, -1, 0], 'stone', st), F([[m + 2.6, v0, hf + 3.6], [m - 2.6, v0, hf + 3.6], [m, v0, hf + 4.8]], [0, 1, 0], 'stone', st), F([[m - 2.6, fv, hf + 3.6], [m, fv, hf + 4.8], [m, v0, hf + 4.8], [m - 2.6, v0, hf + 3.6]], [-1, 0, 1], 'stone', dk), F([[m + 2.6, v0, hf + 3.6], [m, v0, hf + 4.8], [m, fv, hf + 4.8], [m + 2.6, fv, hf + 3.6]], [1, 0, 1], 'stone', dk));
  for (const [z, e] of [[4.6, -0.7], [hf, -0.7], [hf + 2.2, 1.5]]) out.push(...box(u0 + e, fv - 0.25, u1 - e, fv, z - 0.25, z, 'stone', dk, ['+v']));
  for (const u of [u0 - 0.6, m - 3.0, m + 2.4, u1 - 0.0]) out.push(...box(u, fv - 0.3, u + 0.6, fv, 0, hf, 'stone', dk, ['+v', 'top']));
  // (its arched door: its jambs and its round head as a fan, its choir window, two niches)
  const dw = 1.5, dz = 4.0, arc = (cu, z0, r, n = 6) => Array.from({ length: n }, (_, k) => F([[cu, fv - 0.02, z0], [cu + r * Math.cos((Math.PI * k) / n), fv - 0.02, z0 + r * Math.sin((Math.PI * k) / n)], [cu + r * Math.cos((Math.PI * (k + 1)) / n), fv - 0.02, z0 + r * Math.sin((Math.PI * (k + 1)) / n)]], [0, -1, 0], 'recess', '#2e2218'));
  out.push(panel(m - dw, m + dw, 0, dz, fv - 0.02, 'recess', '#2e2218'), ...arc(m, dz, dw), panel(m - 0.7, m + 0.7, 6.6, 8.4, fv - 0.02, 'recess', '#2e2218'), ...arc(m, 8.4, 0.7, 4));
  for (const c of [m - 4.6, m + 4.6]) out.push(panel(c - 0.45, c + 0.45, 5.6, 7.2, fv - 0.02, 'recess', '#3a3028'), ...arc(c, 7.2, 0.45, 4));
  out.push(...box(m - 2.4, fv - 1.6, m + 2.4, fv, 0, 0.3, 'stone', dk), ...box(m - 2.0, fv - 0.8, m + 2.0, fv, 0.3, 0.6, 'stone', dk));
  out.push(...box(m - 0.08, fv + 0.3, m + 0.08, fv + 0.46, hf + 4.8, hf + 6.4, 'cross', '#3a3430'), ...box(m - 0.5, fv + 0.3, m + 0.5, fv + 0.46, hf + 5.6, hf + 5.8, 'cross', '#3a3430'));
  // its bell tower: its tiers narrowing, an arched opening in each face of its belfry, its cap and its cross
  const [bu, bv] = S.belfry;
  let z = 0;
  for (const [r, hh, open] of [[2.6, 10, false], [2.2, 5, true], [1.8, 4, true]]) {
    out.push(...box(bu - r, bv - r, bu + r, bv + r, z, z + hh, 'stone', st, []), ...box(bu - r - 0.15, bv - r - 0.15, bu + r + 0.15, bv + r + 0.15, z + hh - 0.3, z + hh, 'stone', dk, []));
    if (open) for (const [o, A, B] of [[[0, -1, 0], [bu - r * 0.5, bv - r - 0.02], [bu + r * 0.5, bv - r - 0.02]], [[0, 1, 0], [bu + r * 0.5, bv + r + 0.02], [bu - r * 0.5, bv + r + 0.02]], [[-1, 0, 0], [bu - r - 0.02, bv + r * 0.5], [bu - r - 0.02, bv - r * 0.5]], [[1, 0, 0], [bu + r + 0.02, bv - r * 0.5], [bu + r + 0.02, bv + r * 0.5]]]) out.push(F([[...A, z + 0.8], [...B, z + 0.8], [...B, z + hh - 1.2], [...A, z + hh - 1.2]], o, 'recess', '#241e18'));
    z += hh;
  }
  out.push(...domeAt(bu, bv, z, 1.7, dk, { n: 8, bands: 3, swell: 1.0, role: 'stone', finial: '#3a3430' }));
  const ct = z + 1.7 * 1.15 + 0.6;
  out.push(...box(bu - 0.07, bv - 0.07, bu + 0.07, bv + 0.07, ct, ct + 1.6, 'cross', '#3a3430'), ...box(bu - 0.45, bv - 0.07, bu + 0.45, bv + 0.07, ct + 1.0, ct + 1.2, 'cross', '#3a3430'));
  // the monument on the plaza: its pedestal, its figure
  const [mu, mv] = S.monument;
  out.push(...box(mu - 1.4, mv - 1.4, mu + 1.4, mv + 1.4, 0, 0.5, 'stone', '#b9b6ae'), ...box(mu - 0.8, mv - 0.8, mu + 0.8, mv + 0.8, 0.5, 2.6, 'marble', '#d8d4cb'), ...box(mu - 0.3, mv - 0.25, mu + 0.3, mv + 0.25, 2.6, 4.4, 'bronze', C.bronze ?? '#5a4a32'), ...box(mu - 0.16, mv - 0.16, mu + 0.16, mv + 0.16, 4.4, 4.75, 'bronze', C.bronze ?? '#5a4a32'));
  const top = Math.max(RF.top, hf + 6.4);
  return built(out, [[u0 - 1.3, fv - 1.6, u1 + 1.3, v1, top], [bu - 2.75, bv - 2.75, bu + 2.75, bv + 2.75, ct + 1.6], [mu - 1.4, mv - 1.4, mu + 1.4, mv + 1.4, 4.75]], [m, fv - 2], Math.max(top, ct + 1.6));
}


// ── INDONESIA's buildings ──────────────────────────────────────────────────────────────────────────────────────────
/**
 * A KAMPUNG HOUSE in its gang (rumah kampung) on its apron: one or two storeys of painted plaster, its door and its
 * grilled window at its teras under a lean-to of genteng on two posts, its upper storey's window behind its grille, a
 * low wall along the gang with its potted plants on it; a roof of terracotta genteng, its ridge along the gang or its
 * gable to it.
 */
export function kampungOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, a = P.apron, g = 3.0, uh = 2.8, n = P.storeys, top = g + (n - 1) * uh;
  const face = pick(R, C.kampung), gr = pick(R, C.grille), tile = pick(R, C.genteng), at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(0, v0, w, v1, 0, top, 'paint', face, ['top']));
  // its door and its grilled window; its upper storey's window
  const du = R() < 0.5 ? 0.5 : w - 1.4, [wa, wb] = du < w / 2 ? [1.9, w - 0.5] : [0.5, w - 1.9];
  out.push(...at([panel(du, du + 0.9, 0.02, 2.2, -0.02, 'gate', pick(R, ['#5a3e2a', '#6a4a32', '#2f5a46', '#8a3a2a']))]));
  if (wb - wa > 0.6) out.push(...at([panel(wa, wb, 0.9, 2.1, -0.02, 'glass', C.glass), ...grille(wa - 0.05, wb + 0.05, 0.85, 2.15, 0.08, gr)]));
  for (let f = 1; f < n; f++) { const z = g + (f - 1) * uh; out.push(...at([panel(0.5, w - 0.5, z + 0.7, z + 2.0, -0.02, 'glass', C.glass), ...grille(0.45, w - 0.45, z + 0.65, z + 2.05, 0.1, gr)])); }
  // its teras: a lean-to of genteng out over its apron on two posts
  const p = Math.max(0.8, a - 0.4), zt = 2.75, ze = zt - p * T(16);
  out.push(...pentRoof({ u0: 0.1, u1: w - 0.1, v: v0, z: zt, p, pitch: 16, hex: tile, ridgeHex: C.gentengRidge, under: '#e8e2d6' }));
  for (const u of [0.25, w - 0.37]) out.push(...box(u, v0 - p + 0.05, u + 0.12, v0 - p + 0.17, 0, ze, 'pole', '#e8e4da', ['top']));
  // its low wall along the gang (its opening at the door), its potted plants along its top
  const o0 = du - 0.2, o1 = du + 1.1;
  for (const [u0, u1] of [[0, o0], [o1, w]]) if (u1 - u0 > 0.3) {
    out.push(...box(u0, 0, u1, 0.16, 0, 0.8, 'paint', face));
    for (let u = u0 + 0.3; u < u1 - 0.2; u += 0.55) if (R() < 0.6) out.push(...box(u - 0.12, 0.02, u + 0.12, 0.14, 0.8, 1.0, 'pot', pick(R, C.pot)), ...box(u - 0.17, 0, u + 0.17, 0.16, 1.0, 1.0 + 0.2 + 0.25 * R(), 'leaf', C.leaf, []));
  }
  // its roof: its ridge along the gang, or its gable to it
  const side = R() < 0.55, pitch = Rg.pitch.main;
  const RF = side
    ? gableRoof({ u0: 0, u1: w, v0, v1, z0: top, pitch, of: 0.6, ob: 0.4, os: 0.15, hex: tile, ridgeHex: C.gentengRidge, gableHex: face, under: '#e8e2d6' })
    : gableRoof({ u0: v0, u1: v1, v0: 0, v1: w, z0: top, pitch, of: 0.35, ob: 0.35, os: 0.5, hex: tile, ridgeHex: C.gentengRidge, gableHex: face, under: '#e8e2d6' });
  out.push(...(side ? RF.faces : swapUV(RF.faces)));
  return built(out, [[0, v0, w, v1, RF.top]], [du + 0.45, v0], RF.top);
}

/**
 * A RUKO (rumah toko) on its apron: three or four storeys, its shop behind a folding steel gate (folded back on some, the
 * shop dark behind), a signboard across its first storey, its upper windows behind grilles, an air conditioner and a
 * balcony on some, a tarp over its apron on some; a flat roof behind its parapet and its water tank, or a gable of genteng.
 */
export function rukoOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.6, uh = 3.2, n = P.storeys, top = g + (n - 1) * uh, face = pick(R, C.ruko), gr = pick(R, C.grille);
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) })), zg = g - 0.45;
  out.push(...box(0, v0, w, v1, 0, top, 'concrete', C.concrete, ['-v', 'top']), ...at([panel(0, w, g, top, 0, 'paint', face), panel(0, w, 0, g, 0, 'concrete', C.concrete)]));
  if (R() < 0.6) out.push(...at([panel(0.25, w - 0.25, 0.02, zg, -0.01, 'recess', C.recess), panel(0.25, 0.7, 0.02, zg, -0.03, 'shutter', C.shutter), panel(w - 0.7, w - 0.25, 0.02, zg, -0.03, 'shutter', C.shutter)]));
  else { out.push(...at([panel(0.25, w - 0.25, 0.02, zg, -0.02, 'shutter', C.shutter)])); for (let u = 0.45; u < w - 0.3; u += 0.22) out.push(...at([panel(u - 0.012, u + 0.012, 0.02, zg, -0.03, 'recess', '#6a6e72')])); }
  out.push(...at(box(0.05, -0.3, w - 0.05, -0.05, g - 0.35, g + 1.0, 'sign', pick(R, C.sign), ['+v'])));
  if (R() < 0.35) out.push(...at(awningAt(0.1, w - 0.1, P.apron, 2.9, pick(R, C.tarp))));
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh, z0 = f === 1 ? z + 0.8 : z + 0.6;
    out.push(...at([panel(0.5, w - 0.5, z0, z + 2.3, -0.02, 'glass', C.glass), ...grille(0.45, w - 0.45, z0 - 0.05, z + 2.35, 0.12, gr)]));
    if (f > 1 && R() < 0.3) out.push(...at([...box(0.1, -0.9, w - 0.1, 0, z - 0.15, z, 'concrete', face, []), ...box(0.1, -0.9, w - 0.1, -0.86, z, z + 1.05, 'rail', gr, ['top'])]));
    if (R() < 0.45) { const u = R() < 0.5 ? 0.25 : w - 1.05; out.push(...at(box(u, -0.5, u + 0.8, -0.13, z + 0.1, z + 0.65, 'alu', '#e4e6e7'))); }
  }
  let H = top + STOREY.parapet;
  if (R() < 0.35) {
    const RF = gableRoof({ u0: 0, u1: w, v0, v1, z0: top, pitch: Rg.pitch.main, of: 0.5, ob: 0.4, os: 0, hex: pick(R, C.genteng), ridgeHex: C.gentengRidge, gableHex: C.concrete, under: '#d9d6cf' });
    out.push(...RF.faces); H = RF.top;
  } else {
    out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: face }));
    if (R() < 0.7) out.push(...tankAt(w / 2, v1 - 1.5, top, { ...C, tank: pick(R, C.tandon) }));
  }
  return built(out, [[0, v0, w, v1, H]], [w / 2, v0], H);
}

/** A WALLED HOUSE of a perumahan (rumah tinggal) behind its yard: one or two storeys painted, its windows behind grilles,
 *  its teras on two columns before its door, its hip roof of genteng; its tall fence of steel bars on a low wall along
 *  the lane and its sliding gate across its carport. */
export function rumahOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 3.1, top = uh * P.storeys, face = pick(R, C.rumah), gr = pick(R, C.grille), fence = pick(R, C.pagar);
  const pv = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) })), su = P.slots[0][0], mu = (u0 + u1) / 2;
  out.push(...box(u0, v0, u1, v1, 0, top, 'paint', face, ['top']));
  // its teras on the side of the yard its car leaves clear; its door under it
  const tu = su < w / 2 ? (mu + u1) / 2 : (u0 + mu) / 2, th = Math.min(1.25, (u1 - u0) / 4), td = Math.min(1.8, v0 - 0.6);
  out.push(panel(tu - 0.55, tu + 0.55, 0.02, 2.3, v0 - 0.02, 'gate', '#6a4a32'));
  out.push(...box(tu - th, v0 - td, tu + th, v0, 2.8, 3.0, 'concrete', face, []));
  for (const u of [tu - th + 0.05, tu + th - 0.3]) out.push(...box(u, v0 - td + 0.05, u + 0.25, v0 - td + 0.3, 0, 2.8, 'concrete', '#f2efe6', ['top']));
  for (let f = 0; f < P.storeys; f++) for (const [a, b] of [[u0 + 0.6, tu - th - 0.4], [tu + th + 0.4, u1 - 0.6]]) if (b - a > 0.6) out.push(...pv([panel(a, b, f * uh + 0.9, f * uh + 2.2, -0.02, 'glass', C.glass), ...grille(a - 0.05, b + 0.05, f * uh + 0.85, f * uh + 2.25, 0.1, gr)]));
  const RF = hipRoof({ u0, u1, v0, v1, z0: top, pitch: 30, o: 0.8, hex: pick(R, C.genteng), ridgeHex: C.gentengRidge, under: '#e8e2d6' });
  out.push(...RF.faces);
  // its fence: steel bars on a low wall, its sliding gate across its carport
  const gw = 3.2, ga = Math.max(0.3, Math.min(w - 0.3 - gw, su - gw / 2));
  for (const [a, b] of [[0, ga], [ga + gw, w]]) if (b - a > 0.2) {
    out.push(...box(a, 0, b, 0.2, 0, 0.6, 'paint', face), ...box(a, 0.04, b, 0.16, 1.82, 1.9, 'grille', fence, []));
    for (let u = a + 0.08; u < b - 0.05; u += 0.14) out.push(panel(u - 0.012, u + 0.012, 0.6, 1.82, 0.08, 'grille', fence));
  }
  out.push(...box(ga, 0.04, ga + gw, 0.12, 0.05, 0.25, 'grille', fence, []), ...box(ga, 0.04, ga + gw, 0.12, 1.75, 1.9, 'grille', fence, []));
  for (let u = ga + 0.1; u < ga + gw - 0.05; u += 0.12) out.push(panel(u - 0.012, u + 0.012, 0.25, 1.75, 0.03, 'grille', fence));
  return built(out, [[u0, v0, u1, v1, RF.top]], [tu, v0], RF.top);
}

/**
 * A JAVANESE MOSQUE (a masjid agung, a Demak) in its piece's frame (its front, −v, toward its forecourt): its square
 * prayer hall of white walls on its plinth, its doors and its windows; its roof of three tiers stacked into a pyramid
 * (tajug tumpang tiga), each tier's clerestory rising out of the one below, its vents round it, a mustaka at its crown;
 * its serambi before it, a veranda of timber columns (soko) under its own hipped roof, its bedug drum hung in its
 * corner; its brick tower beside them under its own little pyramid; its pool on its forecourt.
 */
export function tajugOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2, vm = (v0 + v1) / 2, white = C.mosque, h = 5.2, dark = '#3a3430';
  const [su0, sv0, su1, sv1] = S.serambi;
  out.push(...box(su0 - 0.6, sv0 - 0.6, su1 + 0.6, v1 + 0.6, 0, 0.7, 'marble', '#d8d4cb'));
  out.push(...box(u0, v0, u1, v1, 0.7, h, 'stucco', white, ['top']));
  for (let i = 0; i < 3; i++) { const c = u0 + (u1 - u0) * (0.25 + 0.25 * i); out.push(panel(c - 0.8, c + 0.8, 0.7, 3.4, v0 - 0.01, 'gate', C.soko)); }
  for (const v of [v0 + (v1 - v0) * 0.3, v0 + (v1 - v0) * 0.7]) for (const [u, s] of [[u0, -1], [u1, 1]]) out.push(F([[u + s * 0.01, v - 0.7, 1.8], [u + s * 0.01, v + 0.7, 1.8], [u + s * 0.01, v + 0.7, 3.8], [u + s * 0.01, v - 0.7, 3.8]], [s, 0, 0], 'recess', dark));
  // its three tiers: each a pyramid of shingle, the next tier's clerestory rising out of its slope, its vents round it
  const vents = (r, z0, z1) => [panel(m - r + 0.3, m + r - 0.3, z0, z1, vm - r - 0.01, 'recess', dark), F([[m + r - 0.3, vm + r + 0.01, z0], [m - r + 0.3, vm + r + 0.01, z0], [m - r + 0.3, vm + r + 0.01, z1], [m + r - 0.3, vm + r + 0.01, z1]], [0, 1, 0], 'recess', dark),
    F([[m - r - 0.01, vm + r - 0.3, z0], [m - r - 0.01, vm - r + 0.3, z0], [m - r - 0.01, vm - r + 0.3, z1], [m - r - 0.01, vm + r - 0.3, z1]], [-1, 0, 0], 'recess', dark), F([[m + r + 0.01, vm - r + 0.3, z0], [m + r + 0.01, vm + r - 0.3, z0], [m + r + 0.01, vm + r - 0.3, z1], [m + r + 0.01, vm - r + 0.3, z1]], [1, 0, 0], 'recess', dark)];
  let z = h, half = Math.min(u1 - u0, v1 - v0) / 2, crown = h;
  for (const [k, [pitch, o]] of [[28, 1.4], [34, 0.9], [42, 0.7]].entries()) {
    const RF = hipRoof({ u0: m - half, u1: m + half, v0: vm - half, v1: vm + half, z0: z, pitch, o, hex: C.sirap, ridgeHex: C.sirapRidge, under: C.soko });
    out.push(...RF.faces); crown = RF.top;
    if (k === 2) break;
    const nh = half * 0.5, t = T(pitch), zEm = z - o * t + (half + o - nh) * t, zc = zEm + 1.5;
    out.push(...box(m - nh, vm - nh, m + nh, vm + nh, zEm - 0.4, zc, 'stucco', white, ['top']), ...vents(nh, zEm + 0.35, zc - 0.35));
    z = zc; half = nh;
  }
  // its mustaka: a crowned finial at the apex
  out.push(...drumAt(m, vm, crown - 0.2, crown + 0.45, 0.32, 8, 'gold', C.gold, true), ...beam([m, vm, crown + 0.45], [m, vm, crown + 1.9], 0.07, 'gold', C.gold), ...box(m - 0.18, vm - 0.04, m + 0.18, vm + 0.04, crown + 1.2, crown + 1.5, 'gold', C.gold));
  // its serambi: a grid of soko under a hipped roof, its bedug hung on its stand at a front corner
  const zs = 3.4;
  for (let i = 0; i <= 4; i++) for (const v of [sv0 + 0.3, (sv0 + sv1) / 2]) { const u = su0 + 0.3 + ((su1 - su0 - 0.6) * i) / 4; out.push(...box(u - 0.15, v - 0.15, u + 0.15, v + 0.15, 0.7, zs, 'timber', C.soko, ['top'])); }
  out.push(...hipRoof({ u0: su0, u1: su1, v0: sv0, v1: sv1, z0: zs, pitch: 22, o: 0.9, hex: C.sirap, ridgeHex: C.sirapRidge, under: C.soko }).faces);
  const bu = su0 + 1.6, bv = sv0 + 1.6;
  for (const s of [-1, 1]) out.push(...box(bu + s * 0.9 - 0.06, bv - 0.06, bu + s * 0.9 + 0.06, bv + 0.06, 0.7, 2.6, 'timber', C.soko));
  out.push(...box(bu - 0.96, bv - 0.06, bu + 0.96, bv + 0.06, 2.5, 2.62, 'timber', C.soko), ...beam([bu - 0.7, bv, 1.85], [bu + 0.7, bv, 1.85], 0.42, 'timber', '#7a4a2a'));
  // its brick tower (a Kudus's): a candi-like shaft of brick in stages, its open lantern, its little pyramid
  const [tu, tv] = S.minaret, th = 14;
  out.push(...box(tu - 2.0, tv - 2.0, tu + 2.0, tv + 2.0, 0, 1.2, 'brick', C.bataDark), ...box(tu - 1.6, tv - 1.6, tu + 1.6, tv + 1.6, 1.2, th - 3, 'brick', C.bata, ['top']));
  for (const zz of [4, 7.5]) out.push(...box(tu - 1.75, tv - 1.75, tu + 1.75, tv + 1.75, zz, zz + 0.35, 'brick', C.bataDark));
  for (const [cu, cv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(...box(tu + cu * 1.4 - 0.2, tv + cv * 1.4 - 0.2, tu + cu * 1.4 + 0.2, tv + cv * 1.4 + 0.2, th - 3, th, 'brick', C.bata));
  out.push(...box(tu - 1.6, tv - 1.6, tu + 1.6, tv + 1.6, th - 3, th - 2.85, 'brick', C.bataDark));
  const TR = hipRoof({ u0: tu - 1.6, u1: tu + 1.6, v0: tv - 1.6, v1: tv + 1.6, z0: th, pitch: 40, o: 0.6, hex: C.sirap, ridgeHex: C.sirapRidge, under: C.soko });
  out.push(...TR.faces, ...beam([tu, tv, TR.top - 0.1], [tu, tv, TR.top + 0.9], 0.05, 'gold', C.gold));
  // its pool on its forecourt
  const [pu, pv0] = S.pool;
  out.push(...box(pu - 3.2, pv0 - 1.8, pu + 3.2, pv0 + 1.8, 0, 0.5, 'marble', '#d8d4cb'), F([[pu - 2.9, pv0 - 1.5, 0.52], [pu + 2.9, pv0 - 1.5, 0.52], [pu + 2.9, pv0 + 1.5, 0.52], [pu - 2.9, pv0 + 1.5, 0.52]], [0, 0, 1], 'water', '#5a8aa0'));
  return built(out, [[su0 - 0.6, sv0 - 0.6, su1 + 0.6, v1 + 0.6, crown + 1.9], [tu - 2.0, tv - 2.0, tu + 2.0, tv + 2.0, TR.top + 0.9], [pu - 3.2, pv0 - 1.8, pu + 3.2, pv0 + 1.8, 0.5]], [m, sv0 - 1.5], crown + 1.9);
}

// ── INDIA's buildings ──────────────────────────────────────────────────────────────────────────────────────────────
/** A hex colour darkened by f (0–1). */
const dim = (hex, f) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')}`;
/** A stone sunshade (a chhajja) out from a front plane v = 0 at z, `p` deep over [u0, u1], its brackets under it. */
function chhajjaAt(u0, u1, z, p, hex) {
  const out = box(u0, -p, u1, 0, z - 0.12, z, 'stone', hex, ['+v']);
  const n = Math.max(2, Math.round((u1 - u0) / 1.3));
  for (let i = 0; i <= n; i++) { const u = Math.min(u1 - 0.12, Math.max(u0, u0 + ((u1 - u0 - 0.12) * i) / n)); out.push(...box(u, -p * 0.7, u + 0.12, 0, z - 0.45, z - 0.12, 'stone', hex, ['+v'])); }
  return out;
}
/** A jharokha: a balcony window out from a front plane v = 0 over [u - w/2, u + w/2] from z, on its corbel, its lattice
 *  (jali) screen, its little hipped canopy and its finial. */
function jharokhaAt(u, z, w, screen, trim) {
  const u0 = u - w / 2, u1 = u + w / 2, d = 0.75, h = 1.7, out = [];
  out.push(...box(u0 + 0.15, -d * 0.6, u1 - 0.15, 0, z - 0.45, z, 'stone', trim, ['+v']), ...box(u0, -d, u1, 0, z, z + 0.25, 'stone', trim, ['+v']));
  for (const [a, b] of [[u0, u0 + 0.14], [u1 - 0.14, u1]]) out.push(...box(a, -d, b, -d + 0.14, z + 0.25, z + h, 'stone', trim));
  out.push(F([[u0 + 0.14, -d + 0.07, z + 0.25], [u1 - 0.14, -d + 0.07, z + 0.25], [u1 - 0.14, -d + 0.07, z + h], [u0 + 0.14, -d + 0.07, z + h]], [0, -1, 0], 'recess', '#2a2420'));
  out.push(...grille(u0 + 0.14, u1 - 0.14, z + 0.25, z + 1.0, -d + 0.02, screen));
  for (const s of [-1, 1]) out.push(F([[u + s * w / 2, -d, z + 0.25], [u + s * w / 2, 0, z + 0.25], [u + s * w / 2, 0, z + h], [u + s * w / 2, -d, z + h]], [s, 0, 0], 'stone', trim));
  const RF = hipRoof({ u0, u1, v0: -d, v1: 0, z0: z + h, pitch: 38, o: 0.18, hex: trim, ridgeHex: trim, under: '#4a3a30', role: 'stone' });
  out.push(...RF.faces, ...beam([u, -d / 2, RF.top - 0.1], [u, -d / 2, RF.top + 0.35], 0.04, 'gold', '#d8a63c'));
  return out;
}
/** A chhatri: a little domed pavilion on four posts at (u, v) on a roof at z, its half-width r. */
function chhatriAt(u, v, z, r, hex) {
  const out = [];
  for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(...box(u + su * r - (su > 0 ? 0.16 : 0), v + sv * r - (sv > 0 ? 0.16 : 0), u + su * r + (su < 0 ? 0.16 : 0), v + sv * r + (sv < 0 ? 0.16 : 0), z, z + 1.5, 'stone', hex, ['top']));
  out.push(...box(u - r - 0.15, v - r - 0.15, u + r + 0.15, v + r + 0.15, z + 1.5, z + 1.72, 'stone', hex), ...domeAt(u, v, z + 1.72, r * 0.9, hex, { n: 10, bands: 4, swell: 1.05, role: 'stone' }));
  return out;
}

/**
 * A HAVELI of the old bazaar on its apron: two or three storeys of lime plaster washed pink, ochre or indigo, a band of
 * white trim at each floor; its shop open on its plinth (the otla) behind its timber leaves under a stone sunshade (the
 * chhajja), or its carved arched door; a jharokha out over the lane on its first storey between arched windows behind
 * their screens, a sunshade over each storey; a parapet of merlons round its flat roof, a domed chhatri on some, a
 * black water tank on some.
 */
export function haveliOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.4, uh = 3.0, n = P.storeys, top = g + (n - 1) * uh;
  const face = pick(R, C.haveli), trim = C.haveliTrim, scr = pick(R, C.jharokha), at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  // its otla: a plinth of sandstone over its apron, the shop raised on it
  out.push(...box(0.05, 0.1, w - 0.05, v0, 0, 0.45, 'stone', C.sandstone, ['+v']));
  out.push(...box(0, v0, w, v1, 0, top, 'plaster', face, ['top']));
  if (R() < 0.65) {
    // (its shop: open on its otla behind its timber leaves folded back, its board over it)
    out.push(...at([panel(0.3, w - 0.3, 0.45, g - 0.55, -0.01, 'recess', C.recess), panel(0.3, 0.75, 0.45, g - 0.55, -0.03, 'timber', '#6a4a32'), panel(w - 0.75, w - 0.3, 0.45, g - 0.55, -0.03, 'timber', '#6a4a32')]));
    out.push(...at(box(0.4, -0.12, w - 0.4, -0.02, g - 0.5, g - 0.15, 'sign', pick(R, C.sign), ['+v'])));
  } else {
    // (its carved arched door, its grilled window)
    const du = R() < 0.5 ? 0.5 : w - 1.7;
    out.push(...at([panel(du - 0.2, du + 1.4, 0.45, 2.95, -0.01, 'stone', C.sandstone), ...archAt(du, du + 1.2, 0.45, 2.4, -0.02, 0.45, '#5a3e2a')]));
    const [wa, wb] = du < w / 2 ? [2.2, w - 0.5] : [0.5, w - 2.2];
    if (wb - wa > 0.7) out.push(...at([...archAt(wa, wb, 1.2, 2.4, -0.02, 0.3, C.recess), ...grille(wa, wb, 1.2, 2.4, 0.06, scr)]));
  }
  out.push(...at(chhajjaAt(0, w, g - 0.05, 0.7, C.sandstone)));
  // its storeys: a band of trim at each floor; its jharokha on its first, arched windows behind their screens
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh;
    out.push(...at([panel(0, w, z - 0.05, z + 0.12, -0.012, 'cornice', trim)]));
    const jw = Math.min(1.8, w - 1.8), jh = f === 1 && jw >= 1.2 && R() < 0.8;
    if (jh) out.push(...at(jharokhaAt(w / 2, z + 0.5, jw, scr, trim)));
    const slots = jh ? [[0.35, w / 2 - jw / 2 - 0.25], [w / 2 + jw / 2 + 0.25, w - 0.35]] : (w >= 4 ? [[0.6, w / 2 - 0.3], [w / 2 + 0.3, w - 0.6]] : [[0.6, w - 0.6]]);
    for (const [a, b0] of slots) { const b = Math.min(b0, a + 1.0); if (b - a >= 0.45) out.push(...at([...archAt(a, b, z + 0.8, z + 2.1, -0.02, 0.28, C.recess), ...grille(a, b, z + 0.8, z + 2.1, 0.04, scr)])); }
    if (f < n - 1 || R() < 0.5) out.push(...at(chhajjaAt(0, w, z + uh - 0.1, 0.45, C.sandstone)));
  }
  // its parapet of merlons round its flat roof; a chhatri or a tank on some
  out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: face }));
  for (let u = 0.2; u < w - 0.25; u += 0.6) out.push(...box(u, v0, u + 0.3, v0 + 0.18, top + STOREY.parapet, top + STOREY.parapet + 0.32, 'plaster', trim));
  let H = top + STOREY.parapet + 0.32;
  if (w >= 5 && R() < 0.25) { out.push(...chhatriAt(w / 2, v0 + 2.2, top, 1.0, trim)); H = top + 1.72 + 1.2; }
  else if (R() < 0.5) out.push(...tankAt(w - 1.0, v1 - 1.3, top, C));
  return built(out, [[0, v0, w, v1, H]], [w / 2, v0], H);
}

/**
 * A SHOP-HOUSE (a dukaan) on its apron, built up a storey at a time: three or four storeys painted bright, its shop
 * behind a rolling shutter (rolled up on some, the shop lit behind) under its signboard and a concrete sunshade, a tarp
 * over its apron on some; its upper windows behind grilles, a balcony and an air conditioner on some; a flat roof behind
 * its parapet and a black water tank on it, or on the region's `unfinished` share its top storey bare and its rebar out.
 */
export function dukaanOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.4, uh = 3.0, n = P.storeys, top = g + (n - 1) * uh, face = pick(R, C.dukaan), gr = pick(R, C.grille);
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) })), zg = g - 0.6, bare = R() < (Rg.unfinished ?? 0), finished = bare ? top - uh : top;
  out.push(...box(0, v0, w, v1, 0, top, 'block', '#a29f98', ['-v', 'top']), ...at([panel(0, w, g, finished, 0, 'paint', face), panel(0, w, 0, g, 0, 'concrete', C.concrete)]));
  if (bare) out.push(...at([panel(0, w, finished, top, 0, 'block', '#a8a59e'), panel(0.4, w - 0.4, finished + 0.6, top - 0.4, -0.01, 'recess', '#3a3836')]));
  // its shutter: rolled up on some, the shop behind; down on the rest, its ribs
  if (R() < 0.6) out.push(...at([panel(0.2, w - 0.2, 0.02, zg, -0.01, 'recess', C.recess), panel(0.2, w - 0.2, zg - 0.3, zg, -0.03, 'shutter', C.shutter)]));
  else { out.push(...at([panel(0.2, w - 0.2, 0.02, zg, -0.02, 'shutter', C.shutter)])); for (let z = 0.25; z < zg; z += 0.18) out.push(...at([panel(0.2, w - 0.2, z - 0.012, z + 0.012, -0.03, 'recess', '#6a6e72')])); }
  out.push(...at(box(0.05, -0.25, w - 0.05, -0.03, zg + 0.05, g - 0.05, 'sign', pick(R, C.sign), ['+v'])), ...at(chhajjaAt(0, w, g + 0.05, 0.6, C.concrete)));
  if (R() < 0.35) out.push(...at(awningAt(0.1, w - 0.1, P.apron, 2.7, pick(R, C.tarp))));
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh;
    if (bare && f === n - 1) break;
    out.push(...at([panel(0.5, w - 0.5, z + 0.75, z + 2.2, -0.02, 'glass', C.glass), ...grille(0.45, w - 0.45, z + 0.7, z + 2.25, 0.12, gr), ...chhajjaAt(0.2, w - 0.2, z + 2.45, 0.4, C.concrete)]));
    if (R() < 0.35) out.push(...at([...box(0.1, -0.9, w - 0.1, 0, z - 0.15, z, 'concrete', face, []), ...box(0.1, -0.9, w - 0.1, -0.86, z, z + 1.0, 'rail', gr, ['top'])]));
    if (R() < 0.45) { const u = R() < 0.5 ? 0.25 : w - 1.05; out.push(...at(box(u, -0.5, u + 0.8, -0.13, z + 0.1, z + 0.65, 'alu', '#e4e6e7'))); }
  }
  if (bare) { out.push(...rebarAt(0, v0, w, v1, top)); return built(out, [[0, v0, w, v1, top + 1.3]], [w / 2, v0], top + 1.3); }
  out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: face }));
  if (R() < 0.8) out.push(...tankAt(w / 2, v1 - 1.4, top, C));
  return built(out, [[0, v0, w, v1, top + STOREY.parapet]], [w / 2, v0], top + STOREY.parapet);
}

/** A KOTHI behind its yard: one or two storeys painted, its windows behind grilles, its porch slab on two columns before
 *  its door, a balcony on its upper storey; its flat roof behind its parapet and its black tank; its boundary wall on
 *  the lane between its piers, their caps, and its iron gate across its car's way. */
export function kothiOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 3.2, top = uh * P.storeys, face = pick(R, C.kothi), gr = pick(R, C.grille), wall = pick(R, C.boundary), gate = pick(R, C.gate);
  const pv = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) })), su = P.slots[0][0], mu = (u0 + u1) / 2;
  out.push(...box(u0, v0, u1, v1, 0, top, 'plaster', face, ['top']));
  // its porch on the side its car leaves clear, its door under it; its balcony over it on a second storey
  const tu = su < w / 2 ? (mu + u1) / 2 : (u0 + mu) / 2, th = Math.min(1.5, (u1 - u0) / 4), td = Math.min(2.2, v0 - 0.6);
  out.push(panel(tu - 0.6, tu + 0.6, 0.02, 2.4, v0 - 0.02, 'gate', '#6a4a32'));
  out.push(...box(tu - th, v0 - td, tu + th, v0, 2.9, 3.12, 'concrete', C.haveliTrim, []));
  for (const u of [tu - th + 0.05, tu + th - 0.33]) out.push(...box(u, v0 - td + 0.05, u + 0.28, v0 - td + 0.33, 0, 2.9, 'column', '#f2efe6', ['top']));
  if (P.storeys > 1) out.push(...box(tu - th, v0 - td, tu + th, v0 - td + 0.08, 3.12, 4.1, 'rail', gr, ['top']), panel(tu - 0.6, tu + 0.6, 3.2, 5.6, v0 - 0.02, 'gate', '#6a4a32'));
  for (let f = 0; f < P.storeys; f++) for (const [a, b] of [[u0 + 0.6, tu - th - 0.4], [tu + th + 0.4, u1 - 0.6]]) if (b - a > 0.6) out.push(...pv([panel(a, b, f * uh + 0.9, f * uh + 2.2, -0.02, 'glass', C.glass), ...grille(a - 0.05, b + 0.05, f * uh + 0.85, f * uh + 2.25, 0.1, gr), ...chhajjaAt(a - 0.2, b + 0.2, f * uh + 2.5, 0.45, C.haveliTrim)]));
  out.push(...flatRoof(u0, v0, u1, v1, top, { ...C, concrete: face }));
  if (R() < 0.85) out.push(...tankAt(u1 - 1.2, v1 - 1.2, top, C));
  // its boundary wall: plastered panels between piers and their caps, its iron gate across its car's way
  const gw = 3.2, ga = Math.max(0.3, Math.min(w - 0.3 - gw, su - gw / 2));
  for (const [a, b] of [[0, ga], [ga + gw, w]]) if (b - a > 0.2) {
    out.push(...box(a, 0, b, 0.22, 0, 1.5, 'wall', wall));
    for (let u = a; u <= b - 0.4 + 1e-6; u += Math.max(0.4, (b - a - 0.4) / Math.max(1, Math.round((b - a) / 3)))) out.push(...box(u, -0.05, u + 0.4, 0.27, 0, 1.75, 'wall', wall), ...box(u - 0.04, -0.09, u + 0.44, 0.31, 1.75, 1.85, 'stone', C.haveliTrim));
  }
  out.push(...box(ga, 0.06, ga + gw, 0.14, 0.05, 0.2, 'grille', gate, []), ...box(ga, 0.06, ga + gw, 0.14, 1.5, 1.62, 'grille', gate, []));
  for (let u = ga + 0.1; u < ga + gw - 0.05; u += 0.13) out.push(panel(u - 0.014, u + 0.014, 0.2, 1.5, 0.05, 'grille', gate));
  return built(out, [[u0, v0, u1, v1, top + STOREY.parapet]], [tu, v0], top + STOREY.parapet);
}

/** A Nagara shikhara over (u, v) from z: its square base `b` across, `h` tall, curving in as it rises in courses, each
 *  face's middle projecting (its ratha); its neck, its ribbed amalaka and its golden kalasha. → { faces, top } */
function shikharaAt(u, v, z, b, h, hex, shade, C) {
  const out = [], N = 9, half = (t) => (b / 2) * (1 - 0.62 * t ** 1.7);
  for (let k = 0; k < N; k++) {
    const t0 = k / N, za = z + h * t0, zb = z + h * ((k + 1) / N) - 0.03, r = half(t0), q = r * 0.42;
    out.push(...box(u - r, v - r, u + r, v + r, za, zb, 'stone', k % 2 ? shade : hex, k === N - 1 ? [] : ['top']));
    // (its ratha: each face's middle stood out from it)
    out.push(...box(u - q, v - r - 0.12, u + q, v + r + 0.12, za, zb, 'stone', hex, ['top']), ...box(u - r - 0.12, v - q, u + r + 0.12, v + q, za, zb, 'stone', hex, ['top']));
  }
  const zt = z + h, rn = half(1) * 0.7, ra = half(1) * 1.25;
  out.push(...drumAt(u, v, zt - 0.03, zt + 0.3, rn, 10, 'stone', shade, true), ...drumAt(u, v, zt + 0.3, zt + 0.75, ra, 16, 'stone', hex, true));
  for (let i = 0; i < 16; i++) { const a = (2 * Math.PI * i) / 16; out.push(...box(u + Math.cos(a) * ra - 0.05, v + Math.sin(a) * ra - 0.05, u + Math.cos(a) * ra + 0.05, v + Math.sin(a) * ra + 0.05, zt + 0.32, zt + 0.73, 'stone', shade, ['top'])); }
  out.push(...drumAt(u, v, zt + 0.75, zt + 1.15, ra * 0.35, 8, 'gold', C.gold, true), ...beam([u, v, zt + 1.15], [u, v, zt + 1.6], 0.06, 'gold', C.gold));
  return { faces: out, top: zt + 1.6 };
}

/**
 * A HINDU TEMPLE (a mandir) in the Nagara style in its piece's frame (its front, −v, toward its court): its stone
 * plinth (the jagati) and its steps; its open pillared hall (the mandapa) under a stepped pyramid of courses; its
 * sanctum behind, its niches, under its curving shikhara, four small towers at its foot, the saffron flag over its
 * crown; its gateway (a torana) at the court's mouth; its stepped tank (a kund) on its court.
 */
export function mandirOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2, hex = pick(R, C.mandir), shade = dim(hex, 0.86), zp = 1.2;
  const vm = v0 + (v1 - v0) * 0.45, sw = Math.min(u1 - u0, v1 - vm) - 1, vs = (vm + 1 + v1) / 2;
  // its jagati and its steps up from the court
  out.push(...box(u0 - 1, v0 - 1, u1 + 1, v1 + 1, 0, zp, 'stone', C.mandirStone));
  for (let k = 0; k < 4; k++) out.push(...box(m - 2.2, v0 - 1 - (4 - k) * 0.4, m + 2.2, v0 - 1, 0, zp * ((k + 1) / 4), 'stone', C.mandirStone, ['+v']));
  // its mandapa: an open hall of pillars under its slab, a stepped pyramid of courses over it, its little amalaka
  const zh = zp + 3.6;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = u0 + 0.4 + ((u1 - u0 - 1.2) * i) / 3, v = v0 + 0.4 + ((vm - v0 - 1.2) * j) / 2; out.push(...box(u, v, u + 0.4, v + 0.4, zp, zh, 'column', hex, ['top'])); }
  out.push(...box(u0, v0, u1, vm, zh, zh + 0.45, 'stone', shade));
  let z = zh + 0.45, a = (u1 - u0) / 2, c = (vm - v0) / 2;
  const cv = (v0 + vm) / 2;
  for (let k = 0; k < 6; k++) { out.push(...box(m - a, cv - c, m + a, cv + c, z, z + 0.55, 'stone', k % 2 ? shade : hex)); z += 0.55; a *= 0.84; c *= 0.84; }
  out.push(...drumAt(m, cv, z, z + 0.4, Math.min(a, c) * 1.2, 14, 'stone', hex, true), ...drumAt(m, cv, z + 0.4, z + 0.75, 0.25, 8, 'gold', C.gold, true));
  // its sanctum: solid walls and their niches; its shikhara over it, four small towers at its foot, its flag
  out.push(...box(m - sw / 2, vm, m + sw / 2, v1, zp, zh + 1.2, 'stone', hex));
  for (const s of [-1, 1]) out.push(F([[m + s * (sw / 2 + 0.01), vs - 0.7, zp + 1], [m + s * (sw / 2 + 0.01), vs + 0.7, zp + 1], [m + s * (sw / 2 + 0.01), vs + 0.7, zp + 3], [m + s * (sw / 2 + 0.01), vs - 0.7, zp + 3]], [s, 0, 0], 'recess', '#3a2a22'));
  const SH = shikharaAt(m, vs, zh + 1.2, sw * 0.92, Math.max(10, sw * 1.55), hex, shade, C);
  out.push(...SH.faces);
  for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(...shikharaAt(m + su * sw * 0.34, vs + sv * sw * 0.34, zh + 1.2, sw * 0.3, sw * 0.6, hex, shade, C).faces);
  out.push(...beam([m, vs, SH.top - 0.2], [m, vs, SH.top + 3.2], 0.05, 'pole', '#6a4a32'), F([[m, vs, SH.top + 3.1], [m, vs, SH.top + 2.2], [m + 1.6, vs, SH.top + 2.75]], [0, -1, 0], 'tarp', C.saffron));
  // its torana at the court's mouth
  const [gu, gv] = S.gate;
  for (const s of [-1, 1]) out.push(...box(gu + s * 2.4 - 0.3, gv - 0.3, gu + s * 2.4 + 0.3, gv + 0.3, 0, 4.4, 'column', C.mandirStone));
  out.push(...box(gu - 3.0, gv - 0.35, gu + 3.0, gv + 0.35, 4.4, 5.0, 'stone', C.mandirStone), ...box(gu - 1.2, gv - 0.3, gu + 1.2, gv + 0.3, 5.0, 5.6, 'stone', C.saffron), ...drumAt(gu, gv, 5.6, 6.0, 0.35, 10, 'gold', C.gold, true));
  // its kund: a stepped tank on its court
  const [ku, kv] = S.kund;
  for (let k = 0; k < 3; k++) { const r = 4.2 - k * 0.7; out.push(...box(ku - r, kv - r * 0.75, ku + r, kv + r * 0.75, 0, 0.42 - k * 0.12, 'stone', k % 2 ? C.mandirStone : C.kund)); }
  out.push(F([[ku - 2.6, kv - 1.95, 0.2], [ku + 2.6, kv - 1.95, 0.2], [ku + 2.6, kv + 1.95, 0.2], [ku - 2.6, kv + 1.95, 0.2]], [0, 0, 1], 'water', '#5a8a86'));
  return built(out, [[u0 - 1, v0 - 2.6, u1 + 1, v1 + 1, SH.top + 3.2], [gu - 3.0, gv - 0.35, gu + 3.0, gv + 0.35, 6.0], [ku - 4.2, kv - 3.15, ku + 4.2, kv + 3.15, 0.42]], [m, v0 - 2.6], SH.top + 3.2);
}

// ── MOROCCO's buildings ───────────────────────────────────────────────────────────────────────────────────────────────
/** A pent of green tile out from a front plane v = 0 at z, `p` deep over [u0, u1]: its slope, its ribs of tile, its
 *  timber plate under it. */
function tilePentAt(u0, u1, z, p, hex, under) {
  const out = [F([[u0, -p, z], [u1, -p, z], [u1, 0, z + p * 0.55], [u0, 0, z + p * 0.55]], [0, -0.6, 0.8], 'roof', hex)];
  const n = Math.max(2, Math.round((u1 - u0) / 0.32));
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; out.push(...beam([u, -p - 0.02, z + 0.02], [u, 0, z + p * 0.55 + 0.02], 0.035, 'roof', dim(hex, 0.78))); }
  out.push(...box(u0, -p, u1, -p + 0.08, z - 0.16, z, 'timber', under, ['+v']));
  return out;
}
/** A horseshoe arch's dark opening on a front plane at v (facing −v): its jambs from z0 to its springing zs, its round
 *  head swelling past its jambs below its centre (a Maghrebi arch); a frame round its head where `frame` is given. */
function horseshoeAt(u0, u1, z0, zs, v, hex, frame) {
  const out = [], w = u1 - u0, r = w * 0.56, uc = (u0 + u1) / 2, zc = zs + w * 0.12, N = 10, a0 = -0.28, a1 = Math.PI + 0.28, at = (t, rr) => [uc + Math.cos(t) * rr, v - 0.01, zc + Math.sin(t) * rr];
  // (its jambs' opening up to its head's centre, the head's fan over it, the wedge under its centre between its feet)
  out.push(F([[u0, v - 0.01, z0], [u1, v - 0.01, z0], [u1, v - 0.01, zc], [u0, v - 0.01, zc]], [0, -1, 0], 'recess', hex), F([[uc, v - 0.01, zc], at(a1, r), at(a0, r)], [0, -1, 0], 'recess', hex));
  for (let k = 0; k < N; k++) {
    const t0 = a0 + ((a1 - a0) * k) / N, t1 = a0 + ((a1 - a0) * (k + 1)) / N;
    out.push(F([[uc, v - 0.01, zc], at(t0, r), at(t1, r)], [0, -1, 0], 'recess', hex));
    if (frame) out.push(F([at(t0, r), at(t0, r + 0.22), at(t1, r + 0.22), at(t1, r)].map(([a, , c]) => [a, v - 0.02, c]), [0, -1, 0], 'stone', frame));
  }
  return out;
}
/** A satellite dish on its post at (u, v) on a roof at z: its pale disc tilted to the southern sky, its arm. */
function dishAt(u, v, z) {
  const out = [...beam([u, v, z], [u, v, z + 0.7], 0.03, 'alu', '#8a8c8e')], r = 0.42, N = 10, c = [u, v, z + 0.85], p = (t) => [u + Math.cos(t) * r, v - Math.sin(t) * r * 0.5, z + 0.85 + Math.sin(t) * r * 0.86];
  for (let k = 0; k < N; k++) out.push(F([c, p((k / N) * Math.PI * 2), p(((k + 1) / N) * Math.PI * 2)], [0, -0.86, 0.5], 'alu', '#dcdedf'));
  out.push(...beam([u, v - 0.05, z + 0.6], [u, v - 0.5, z + 0.95], 0.015, 'alu', '#8a8c8e'));
  return out;
}

/**
 * A RIAD of the medina built to its lane: two or three storeys of lime plaster washed ochre, rose or white, a darker
 * wash at its foot; blank but for its one carved door in a horseshoe arch, its frame of stone, a pent of green tile over
 * it, and a few small windows high behind iron; its roof a terrace behind its parapet, its court open in its middle (its
 * life turned inward), a timber screen and a satellite dish on some.
 */
export function riadOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, uh = 3.3, top = uh * P.storeys, face = pick(R, C.riad);
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(0, v0, w, v1, 0, top, 'plaster', face, ['top']), ...at([panel(0, w, 0, 0.6, -0.01, 'plaster', dim(face, 0.82))]));
  // its door: carved timber in a horseshoe arch in its stone frame, a pent of green tile over it
  const dw = 1.3, du = R() < 0.5 ? Math.min(0.8, w * 0.15) : Math.max(w - 2.3, w * 0.55);
  out.push(...at([...horseshoeAt(du, du + dw, 0.02, 2.1, 0, pick(R, C.door), C.riadTrim), ...tilePentAt(du - 0.45, du + dw + 0.45, 3.05, 0.55, C.greenTile, '#5a3e2a')]));
  // its windows: few, small and high, behind their iron
  for (let f = 1; f < P.storeys; f++) {
    const z = f * uh + 0.9, k = w >= 6 ? 2 : 1;
    for (let i = 0; i < k; i++) { if (R() < 0.3) continue; const u = w * ((i + 0.5) / k) - 0.35; out.push(...at([panel(u, u + 0.7, z, z + 0.9, -0.01, 'recess', C.recess), ...grille(u - 0.05, u + 0.75, z - 0.05, z + 0.95, 0.06, C.iron)])); }
  }
  out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: face, flatroof: dim(face, 0.9) }));
  const cu = w / 2, cv = (v0 + v1) / 2, cr = Math.min(w, v1 - v0) * 0.22;
  if (cr > 0.9) out.push(F([[cu - cr, cv - cr, top + 0.05], [cu + cr, cv - cr, top + 0.05], [cu + cr, cv + cr, top + 0.05], [cu - cr, cv + cr, top + 0.05]], [0, 0, 1], 'recess', '#3a3028'));
  if (R() < 0.35) out.push(...box(0.3, v1 - 1.6, w - 0.3, v1 - 1.5, top, top + 1.8, 'timber', '#7a5a3a'));
  if (R() < 0.4) out.push(...dishAt(w - 0.9, v0 + 1.2, top));
  return built(out, [[0, v0, w, v1, top + STOREY.parapet]], [du + dw / 2, v0], top + STOREY.parapet);
}

/**
 * A SOUK SHOP (a hanout) on its sill: its plastered front a cell every three metres, each on its raised sill of stone,
 * its timber shutters folded back on its goods (rugs, lamps, pots stacked and hung by its door), or shut; one or two
 * storeys plain over it, a small window behind iron; a reed lattice on timber out over the lane on its posts on the
 * region's share.
 */
export function hanoutOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.2, uh = 3.0, n = P.storeys, top = g + (n - 1) * uh, face = pick(R, C.riad);
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(0, v0, w, v1, 0, top, 'plaster', face, ['top']));
  const k = Math.max(1, Math.round(w / 3)), cw = w / k;
  for (let i = 0; i < k; i++) {
    const a = i * cw + 0.25, b = (i + 1) * cw - 0.25, open = R() < 0.75;
    out.push(...at(box(a, -0.35, b, 0, 0, 0.5, 'stone', C.riadTrim, ['+v'])), ...at([panel(a, b, 0.5, 2.5, -0.01, 'recess', open ? '#4a3626' : C.recess)]));
    if (!open) { out.push(...at([panel(a, b, 0.5, 2.5, -0.03, 'timber', pick(R, C.door))])); continue; }
    for (const [p, q] of [[a - 0.04, a + 0.38], [b - 0.38, b + 0.04]]) out.push(...at([panel(p, q, 0.5, 2.5, -0.04, 'timber', pick(R, C.door))]));
    // (its goods stacked on its sill, a rug hung over its door)
    for (let j = 0; j < 3; j++) { const u = a + 0.55 + ((b - a - 1.1) * j) / 2; out.push(...at(box(u - 0.18, -0.3, u + 0.18, -0.06, 0.5, 0.9 + 0.5 * R(), 'goods', pick(R, C.goods)))); }
    out.push(...at([panel(a + 0.3, b - 0.3, 1.6, 2.35, -0.05, 'goods', pick(R, C.goods))]));
  }
  if (R() < (Rg.shades ?? 0)) {
    const p = Math.min(P.apron + 0.6, 1.8), z = g + 0.15;
    out.push(...at(box(0, -p, w, -p + 0.1, z - 0.12, z, 'timber', '#6a4a30')));
    for (const u of [0.1, w - 0.2]) out.push(...at(box(u, -p, u + 0.1, -p + 0.1, 0, z - 0.12, 'timber', '#6a4a30', ['top'])));
    for (let u = 0.15; u < w - 0.05; u += 0.22) out.push(...at(box(u, -p, u + 0.08, 0, z, z + 0.04, 'reed', '#c9ae78', ['-u', '+u'])));
  }
  for (let f = 1; f < n; f++) { const z = g + (f - 1) * uh + 1.0; if (R() < 0.6) out.push(...at([panel(w / 2 - 0.4, w / 2 + 0.4, z, z + 0.9, -0.01, 'recess', C.recess), ...grille(w / 2 - 0.45, w / 2 + 0.45, z - 0.05, z + 0.95, 0.06, C.iron)])); }
  out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: face, flatroof: dim(face, 0.9) }));
  return built(out, [[0, v0, w, v1, top + STOREY.parapet]], [w / 2, v0], top + STOREY.parapet);
}

/**
 * A BLOCK OF FLATS (an immeuble) on its apron: four or five storeys of concrete rendered white, cream or ochre, its
 * shops behind rolling shutters (rolled up on some) under their signs; its windows behind painted shutters, a balcony
 * on some; satellite dishes on its roof behind its parapet, or on the region's `unfinished` share its rebar out of it.
 */
export function immeubleOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.4, uh = 3.0, n = P.storeys, top = g + (n - 1) * uh, face = pick(R, C.immeuble);
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) })), bare = R() < (Rg.unfinished ?? 0), zg = g - 0.6;
  out.push(...box(0, v0, w, v1, 0, top, 'concrete', face, ['top']));
  if (R() < 0.55) out.push(...at([panel(0.2, w - 0.2, 0.02, zg, -0.01, 'recess', C.recess), panel(0.2, w - 0.2, zg - 0.3, zg, -0.03, 'shutter', C.shutter)]));
  else out.push(...at([panel(0.2, w - 0.2, 0.02, zg, -0.02, 'shutter', C.shutter)]));
  out.push(...at(box(0.1, -0.2, w - 0.1, -0.02, zg + 0.05, g - 0.1, 'sign', pick(R, C.sign), ['+v'])));
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh, ws = w >= 7 ? [[0.6, w / 2 - 0.4], [w / 2 + 0.4, w - 0.6]] : [[0.6, w - 0.6]];
    for (const [a, b] of ws) { const sh = pick(R, C.persienne); out.push(...at([panel(a, b, z + 0.75, z + 2.3, -0.02, 'glass', C.glass), panel(a - 0.3, a, z + 0.75, z + 2.3, -0.03, 'shutter', sh), panel(b, b + 0.3, z + 0.75, z + 2.3, -0.03, 'shutter', sh)])); }
    if (R() < 0.5) out.push(...at([...box(0.2, -0.85, w - 0.2, 0, z - 0.15, z, 'concrete', face, []), ...box(0.2, -0.85, w - 0.2, -0.75, z, z + 1.05, 'concrete', face, ['top'])]));
  }
  if (bare) { out.push(...rebarAt(0, v0, w, v1, top)); return built(out, [[0, v0, w, v1, top + 1.3]], [w / 2, v0], top + 1.3); }
  out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: face }));
  const dishes = 1 + Math.floor(R() * 3);
  for (let i = 0; i < dishes; i++) out.push(...dishAt(0.8 + ((w - 1.6) * (i + 0.5)) / dishes, v0 + 1.0 + R() * 1.5, top));
  return built(out, [[0, v0, w, v1, top + STOREY.parapet]], [w / 2, v0], top + STOREY.parapet);
}

/** A WALLED HOUSE (a dar of the newer quarters) behind its yard: one or two storeys rendered, its windows behind iron,
 *  its terrace roof behind its parapet; its wall on the lane washed its colour and capped, its gate of painted iron
 *  under a pent of green tile, bougainvillea spilling over its wall on some. */
export function darOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [u0, v0, u1, v1] = P.body, uh = 3.2, top = uh * P.storeys, face = pick(R, C.dar), su = P.slots[0][0];
  const pv = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(u0, v0, u1, v1, 0, top, 'plaster', face, ['top']));
  for (let f = 0; f < P.storeys; f++) for (let u = u0 + 0.8; u < u1 - 1.6; u += 2.4) out.push(...pv([panel(u, u + 1.1, f * uh + 0.9, f * uh + 2.2, -0.02, 'glass', C.glass), ...grille(u - 0.05, u + 1.15, f * uh + 0.85, f * uh + 2.25, 0.1, C.iron)]));
  out.push(panel((u0 + u1) / 2 - 0.6, (u0 + u1) / 2 + 0.6, 0.02, 2.3, v0 - 0.02, 'gate', pick(R, C.door)));
  out.push(...flatRoof(u0, v0, u1, v1, top, { ...C, concrete: face, flatroof: dim(face, 0.9) }));
  const gw = 3.0, ga = Math.max(0.3, Math.min(w - 0.3 - gw, su - gw / 2)), wall = face;
  for (const [a, b] of [[0, ga], [ga + gw, w]]) if (b - a > 0.2) {
    out.push(...box(a, 0, b, 0.3, 0, 2.4, 'wall', wall), ...box(a, -0.04, b, 0.34, 2.4, 2.55, 'stone', C.riadTrim));
    const m = (a + b) / 2, hw = Math.min(1.6, (b - a) / 2 - 0.1);
    if (hw > 0.4 && R() < 0.5) out.push(...box(m - hw, -0.25, m + hw, 0.4, 1.9, 2.9, 'leaf', pick(R, C.bougainvillea)));
  }
  out.push(...box(ga, 0.08, ga + gw, 0.2, 0.02, 2.2, 'gate', pick(R, C.gate)), ...tilePentAt(ga - 0.3, ga + gw + 0.3, 2.6, 0.5, C.greenTile, '#5a3e2a'));
  return built(out, [[u0, v0, u1, v1, top + STOREY.parapet]], [ga + gw / 2, 0], top + STOREY.parapet);
}

/**
 * A MOSQUE of the Maghreb (a jamaa) in its piece's frame (its front, −v, toward its forecourt): its court (the sahn)
 * walled, its gate in a horseshoe arch under green tile, arcades down its sides, its fountain at its middle; its prayer
 * hall behind, white, its horseshoe doors onto the court, its naves under parallel ridges of green tile running back to
 * its qibla wall, their gables to the court; its minaret at the court's corner, square, its faces carved in panels of
 * lattice (the darj wa ktaf) over a band of tile, its merlons, its lantern under its little dome and its three golden
 * balls (the jamour).
 */
export function jamaaOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, [cu0, cv0, cu1, cv1] = S.sahn, m = (u0 + u1) / 2, wall = pick(R, C.jamaa), wh = 6.5, gt = '#6a4a30', ridge = dim(C.greenTile, 0.8);
  // its court's walls, its gate
  for (const [a0, b0, a1, b1] of [[cu0 - 0.5, cv0 - 0.5, m - 2.2, cv0], [m + 2.2, cv0 - 0.5, cu1 + 0.5, cv0], [cu0 - 0.5, cv0, cu0, cv1], [cu1, cv0, cu1 + 0.5, cv1]]) out.push(...box(a0, b0, a1, b1, 0, 4.2, 'plaster', wall));
  out.push(...box(m - 2.2, cv0 - 0.8, m + 2.2, cv0 + 0.3, 0, 5.4, 'plaster', wall), ...horseshoeAt(m - 1.1, m + 1.1, 0, 2.9, cv0 - 0.8, '#5a3e2a', C.zellij));
  out.push(...tilePentAt(m - 2.4, m + 2.4, 5.0, 0.7, C.greenTile, gt).map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v + cv0 - 0.8, z]) })));
  // its arcades down the court's sides under green tile
  for (const s of [-1, 1]) {
    const ua = s < 0 ? cu0 : cu1 - 3, ub = s < 0 ? cu0 + 3 : cu1, uc = s < 0 ? ub - 0.4 : ua;
    out.push(...box(ua, cv0 + 0.5, ub, cv1, 3.4, 3.7, 'plaster', wall));
    for (let v = cv0 + 1; v < cv1 - 0.5; v += 2.6) out.push(...box(uc, v, uc + 0.4, v + 0.4, 0, 3.4, 'column', wall, ['top']));
    out.push(...hipRoof({ u0: ua, u1: ub, v0: cv0 + 0.5, v1: cv1, z0: 3.7, pitch: 26, o: 0.35, hex: C.greenTile, ridgeHex: ridge, under: gt }).faces);
  }
  // its fountain
  const [fu, fv] = S.fountain;
  out.push(...drumAt(fu, fv, 0, 0.6, 1.4, 12, 'stone', C.zellij, true), ...drumAt(fu, fv, 0.6, 1.1, 0.4, 8, 'stone', C.riadTrim, true), F([[fu - 0.95, fv - 0.95, 0.62], [fu + 0.95, fv - 0.95, 0.62], [fu + 0.95, fv + 0.95, 0.62], [fu - 0.95, fv + 0.95, 0.62]], [0, 0, 1], 'water', '#5a8a86'));
  // its prayer hall: its doors onto the court, its naves' ridges back to its qibla wall, their gables to the court
  out.push(...box(u0, v0, u1, v1, 0, wh, 'plaster', wall, ['top']));
  const nd = Math.max(3, Math.round((u1 - u0) / 3.2));
  for (let i = 0; i < nd; i++) { const a = u0 + ((u1 - u0) * i) / nd + 0.6, b = u0 + ((u1 - u0) * (i + 1)) / nd - 0.6; out.push(...horseshoeAt(a, b, 0.02, 3.0, v0, '#3a2a20', null)); }
  const nr = Math.max(2, Math.round((u1 - u0) / 5)), rw = (u1 - u0) / nr;
  for (let k = 0; k < nr; k++) out.push(...swapUV(gableRoof({ u0: v0, u1: v1, v0: u0 + k * rw, v1: u0 + (k + 1) * rw, z0: wh, pitch: 30, of: 0.15, ob: 0.15, os: 0.3, hex: C.greenTile, ridgeHex: ridge, gableHex: wall, under: gt }).faces));
  // its minaret: its shaft, its carved panels and its band of tile on each face, its merlons, its lantern, its dome, its balls
  const [mu, mv] = S.minaret, h = Math.max(22, (u1 - u0) * 1.25), r = Math.max(2.2, h / 9);
  out.push(...box(mu - r, mv - r, mu + r, mv + r, 0, h, 'stone', wall));
  for (const [nx, ny] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const on = (t, z) => [mu + nx * (r + 0.02) + ny * t, mv + ny * (r + 0.02) - nx * t, z], pane = (t0, t1, z0, z1, hex, role) => F([on(t0, z0), on(t1, z0), on(t1, z1), on(t0, z1)], [nx, ny, 0], role, hex);
    out.push(pane(-r * 0.7, r * 0.7, h * 0.45, h * 0.82, C.minaretPanel, 'stone'));
    for (let k = 0; k < 4; k++) { const z = h * 0.48 + k * h * 0.085; out.push(pane(-r * 0.62, r * 0.62, z, z + h * 0.02, dim(C.minaretPanel, 0.72), 'stone')); }
    out.push(pane(-r * 0.25, r * 0.25, h * 0.22, h * 0.32, '#3a2a20', 'recess'), pane(-r, r, h * 0.86, h * 0.9, C.zellij, 'tile'));
    // (its merlons: four along each face's top, stepped in from its edge)
    for (let k = 0; k < 4; k++) { const t = -r + (2 * r * (k + 0.5)) / 4, cx = mu + nx * (r - 0.25) + ny * t, cy = mv + ny * (r - 0.25) - nx * t, ex = Math.abs(ny) * 0.3 + Math.abs(nx) * 0.25, ey = Math.abs(nx) * 0.3 + Math.abs(ny) * 0.25; out.push(...box(cx - ex, cy - ey, cx + ex, cy + ey, h, h + 0.8, 'stone', wall)); }
  }
  const lr = r * 0.42, lh = h * 0.16;
  out.push(...box(mu - lr, mv - lr, mu + lr, mv + lr, h, h + lh, 'stone', wall), ...box(mu - lr * 1.1, mv - lr * 1.1, mu + lr * 1.1, mv + lr * 1.1, h + lh, h + lh + 0.25, 'tile', C.zellij));
  out.push(...domeAt(mu, mv, h + lh + 0.25, lr * 0.95, C.greenTile, { n: 10, bands: 4, swell: 1.0, role: 'roof', finial: C.gold }));
  const zb = h + lh + 0.25 + lr * 0.95 * 1.15;
  for (const [k, rr] of [[0.45, 0.34], [1.25, 0.27], [1.9, 0.2]]) out.push(...drumAt(mu, mv, zb + k - rr, zb + k + rr, rr, 8, 'gold', C.gold, true));
  const H = zb + 2.4;
  return built(out, [[cu0 - 0.5, cv0 - 0.8, cu1 + 0.5, v1, wh + 3], [mu - r, mv - r, mu + r, mv + r, H]], [m, cv0 - 0.8], H);
}

// ── EGYPT's buildings ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Ablaq on a front plane at v (facing −v): courses of stone in two colours, `k` metres each, over [u0, u1] from z0 to
 *  z1, the darker every other course. */
function ablaqAt(u0, u1, z0, z1, v, k, pale, dark) {
  const out = [];
  for (let z = z0, i = 0; z < z1 - 0.01; z += k, i++) if (i % 2) out.push(panel(u0, u1, z, Math.min(z + k, z1), v, 'stone', dark));
  return [panel(u0, u1, z0, z1, v + 0.005, 'stone', pale), ...out];
}
/** A mashrabiya out from a front plane v = 0 over [u - w/2, u + w/2] from z: its box of turned timber lattice on its
 *  corbels, its sides latticed, its little cornice over it. */
function mashrabiyaAt(u, z, w, h, hex) {
  const u0 = u - w / 2, u1 = u + w / 2, d = 0.65, out = [];
  out.push(...box(u0 + 0.1, -d * 0.7, u1 - 0.1, 0, z - 0.4, z, 'timber', dim(hex, 0.85), ['+v']), ...box(u0, -d, u1, 0, z, z + 0.12, 'timber', hex, ['+v']));
  out.push(F([[u0, -d, z + 0.12], [u1, -d, z + 0.12], [u1, -d, z + h], [u0, -d, z + h]], [0, -1, 0], 'recess', '#2a2018'), ...grille(u0 + 0.05, u1 - 0.05, z + 0.12, z + h, d + 0.01, hex));
  for (const s of [-1, 1]) out.push(F([[u + s * w / 2, -d, z + 0.12], [u + s * w / 2, 0, z + 0.12], [u + s * w / 2, 0, z + h], [u + s * w / 2, -d, z + h]], [s, 0, 0], 'timber', hex));
  out.push(...box(u0 - 0.08, -d - 0.12, u1 + 0.08, 0, z + h, z + h + 0.18, 'timber', hex, ['+v']));
  return out;
}
/** A dovecote on a roof at (u, v) from z: a tapered timber frame of rungs, its box on top. */
function dovecoteAt(u, v, z, hex) {
  const out = [], a = 1.0, b = 0.6, h = 4.2;
  for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(...beam([u + su * a, v + sv * a, z], [u + su * b, v + sv * b, z + h], 0.05, 'timber', hex));
  for (let k = 1; k < 5; k++) { const t = k / 5, r = a + (b - a) * t, zz = z + h * t; for (const [p, q] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) out.push(...beam([u + p[0], v + p[1], zz], [u + q[0], v + q[1], zz], 0.03, 'timber', hex)); }
  out.push(...box(u - b - 0.15, v - b - 0.15, u + b + 0.15, v + b + 0.15, z + h, z + h + 0.9, 'timber', dim(hex, 0.8)));
  return out;
}

/**
 * An old CAIRENE HOUSE (a bayt) built to its lane: its ground storey of ablaq, courses of pale and red stone, its door
 * in a pointed arch (a shop's opening on some); its upper storeys of plaster washed sand or ochre, a mashrabiya of
 * turned timber out over the lane on its corbels on each, small windows behind their shutters; its roof a terrace behind
 * its parapet, a wind catcher (a malqaf) to the north on some, a satellite dish on others.
 */
export function baytOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.6, uh = 3.2, n = P.storeys, top = g + (n - 1) * uh, face = pick(R, C.bayt);
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) }));
  out.push(...box(0, v0, w, v1, 0, top, 'plaster', face, ['top']), ...at(ablaqAt(0, w, 0, g, -0.01, 0.4, C.stone, C.ablaq)));
  // its door in a pointed arch, its frame of stone; a shop's opening beside it on some
  const dw = 1.3, du = R() < 0.5 ? Math.min(0.8, w * 0.15) : Math.max(w - 2.3, w * 0.55);
  out.push(...at([panel(du - 0.25, du + dw + 0.25, 0, 2.95, -0.02, 'stone', C.stone), ...archAt(du, du + dw, 0.02, 2.3, -0.03, 0.55, pick(R, C.door))]));
  if (w > 6.5 && R() < 0.5) { const a = du < w / 2 ? du + dw + 0.8 : 0.6, b = Math.min(w - 0.6, a + 2.4); if (b - a > 1.4) out.push(...at([panel(a, b, 0.02, 2.6, -0.03, 'recess', '#3a2c22')])); }
  // its upper storeys: a mashrabiya on each, small shuttered windows beside it
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh, mw = Math.min(3.0, w * 0.42), mu = w * (0.3 + 0.4 * R());
    if (R() < 0.75) out.push(...at(mashrabiyaAt(Math.min(w - mw / 2 - 0.3, Math.max(mw / 2 + 0.3, mu)), z + 0.7, mw, 2.0, pick(R, C.mashrabiya))));
    for (const u of [0.5, w - 1.3]) if (Math.abs(u + 0.4 - mu) > mw / 2 + 0.6 && R() < 0.7) out.push(...at([panel(u, u + 0.8, z + 1.0, z + 2.2, -0.01, 'recess', C.recess), panel(u - 0.25, u, z + 1.0, z + 2.2, -0.02, 'shutter', pick(R, C.mashrabiya)), panel(u + 0.8, u + 1.05, z + 1.0, z + 2.2, -0.02, 'shutter', pick(R, C.mashrabiya))]));
  }
  out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: face, flatroof: dim(face, 0.9) }));
  if (R() < 0.3) { const mu = w * 0.5, mv = v1 - 1.2; out.push(...box(mu - 0.9, mv - 0.5, mu + 0.9, mv + 0.5, top, top + 2.2, 'plaster', face, []), F([[mu - 0.9, mv - 0.5, top + 2.2], [mu + 0.9, mv - 0.5, top + 2.2], [mu + 0.9, mv + 0.5, top + 2.8], [mu - 0.9, mv + 0.5, top + 2.8]], [0, -0.5, 0.86], 'timber', '#6a4a30'), F([[mu - 0.9, mv - 0.51, top + 0.9], [mu + 0.9, mv - 0.51, top + 0.9], [mu + 0.9, mv - 0.51, top + 2.1], [mu - 0.9, mv - 0.51, top + 2.1]], [0, -1, 0], 'recess', '#2a2018')); }
  else if (R() < 0.45) out.push(...dishAt(w - 0.9, v0 + 1.2, top));
  return built(out, [[0, v0, w, v1, top + STOREY.parapet]], [du + dw / 2, v0], top + STOREY.parapet);
}

/**
 * A BLOCK of the informal city (an imara) on its apron: five to nine storeys of a concrete frame, its columns and its
 * slabs grey, red brick laid between them (rendered sand on a share), its windows small and dark, a balcony on some
 * storeys; its shops behind rolling shutters under their signs; satellite dishes crowding its roof, a dovecote on some;
 * on the region's `unfinished` share its columns standing on past its roof, their rebar out of them.
 */
export function imaraOf(pl, Rg, R) {
  const { w, plan: P } = pl, C = Rg.paint, out = [], [, v0, , v1] = P.body, g = 3.4, uh = 2.9, n = P.storeys, top = g + (n - 1) * uh;
  const at = (fs) => fs.map((f) => ({ ...f, c: f.c.map(([u, v, z]) => [u, v0 + v, z]) })), bare = R() < (Rg.unfinished ?? 0), brick = R() < 0.8, fill = brick ? pick(R, C.imara) : pick(R, C.imaraRender), frame = C.frame, zg = g - 0.6;
  out.push(...box(0, v0, w, v1, 0, top, brick ? 'brick' : 'plaster', fill, ['top']));
  // its shops
  if (R() < 0.55) out.push(...at([panel(0.3, w - 0.3, 0.02, zg, -0.01, 'recess', C.recess), panel(0.3, w - 0.3, zg - 0.3, zg, -0.03, 'shutter', C.shutter)]));
  else out.push(...at([panel(0.3, w - 0.3, 0.02, zg, -0.02, 'shutter', C.shutter)]));
  out.push(...at(box(0.2, -0.2, w - 0.2, -0.02, zg + 0.05, g - 0.1, 'sign', pick(R, C.sign), ['+v'])));
  // its frame: its columns at its ends and its middle, its slabs at each floor, proud of its infill
  const cols = w >= 8 ? [0, w / 2 - 0.15, w - 0.3] : [0, w - 0.3];
  for (const u of cols) out.push(...at(box(u, -0.06, u + 0.3, 0, 0, top, 'concrete', frame, ['top', '+v'])));
  for (let f = 1; f < n; f++) {
    const z = g + (f - 1) * uh;
    out.push(...at(box(0, -0.08, w, 0, z - 0.25, z, 'concrete', frame, ['+v'])));
    const bays = cols.length - 1;
    for (let b = 0; b < bays; b++) {
      const a = cols[b] + 0.3, c = cols[b + 1], m = (a + c) / 2;
      if (R() < 0.12) continue;
      out.push(...at([panel(m - 0.55, m + 0.55, z + 0.8, z + 2.1, -0.01, 'recess', C.recess)]));
      if (R() < 0.3) out.push(...at([panel(m - 0.55, m + 0.55, z + 0.8, z + 2.1, -0.02, 'shutter', pick(R, C.persienne))]));
    }
    if (R() < 0.3) { const a = 0.4, b = w - 0.4; out.push(...at([...box(a, -0.8, b, 0, z - 0.2, z, 'concrete', frame, []), ...box(a, -0.8, b, -0.7, z, z + 1.0, brick ? 'brick' : 'plaster', fill, ['top'])])); }
  }
  // its roof: the frame's columns on past it with their rebar on the unfinished share, its dishes, a dovecote on some
  const dishes = 1 + Math.floor(R() * 4);
  for (let i = 0; i < dishes; i++) out.push(...dishAt(0.8 + ((w - 1.6) * (i + 0.5)) / dishes, v0 + 1.0 + R() * 1.5, top));
  if (bare) {
    out.push(...rebarAt(0, v0, w, v1, top));
    for (const u of cols) for (const v of [v0, v1 - 0.3]) out.push(...box(u, v, u + 0.3, v + 0.3, top, top + 1.0, 'concrete', frame, []));
    return built(out, [[0, v0, w, v1, top + 1.3]], [w / 2, v0], top + 1.3);
  }
  out.push(...flatRoof(0, v0, w, v1, top, { ...C, concrete: frame }));
  if (R() < 0.18 && v1 - v0 > 6) out.push(...dovecoteAt(w / 2, v1 - 2.2, top, '#7a5a3a'));
  return built(out, [[0, v0, w, v1, top + STOREY.parapet]], [w / 2, v0], top + STOREY.parapet);
}

/**
 * A MAMLUK MOSQUE (a jami' of Cairo) in its piece's frame (its front, −v, toward its forecourt): its front of ablaq,
 * courses of pale and red stone, its tall portal recessed under its pointed hood, its windows paired in pointed arches
 * in their recesses, its cresting along its top; its founder's tomb at its front corner under its carved stone dome on
 * its drum; its minaret of tiers at its other corner: square, then octagonal, then round, a balcony between each, its
 * pavilion of columns under its bulb and its crescent; a sabil on its forecourt.
 */
export function mamlukOf(S, Rg, R) {
  const C = Rg.paint, out = [], [u0, v0, u1, v1] = S.hall, m = (u0 + u1) / 2, wall = pick(R, C.mamluk), h = 10, pale = C.stone, dark = C.ablaq, stoneDome = C.mamlukStone;
  // its hall, its front of ablaq, its cresting
  out.push(...box(u0, v0, u1, v1, 0, h, 'stone', wall, ['top']), ...flatRoof(u0, v0, u1, v1, h, { ...C, concrete: wall, flatroof: dim(wall, 0.9) }));
  out.push(...ablaqAt(u0, u1, 0, h, v0 - 0.01, 0.55, pale, dark));
  for (let u = u0 + 0.1; u < u1 - 0.3; u += 0.9) out.push(...box(u, v0, u + 0.45, v0 + 0.4, h + STOREY.parapet, h + STOREY.parapet + 0.7, 'stone', pale));
  // its portal: proud of its front, its tall niche under its pointed hood, its door at its foot
  const pw = 5.2, pd = 1.2, ph = h + 3;
  out.push(...box(m - pw / 2, v0 - pd, m + pw / 2, v0, 0, ph, 'stone', pale, ['+v']), ...ablaqAt(m - pw / 2, m + pw / 2, 0, ph, v0 - pd - 0.01, 0.55, pale, dark));
  out.push(...archAt(m - 1.5, m + 1.5, 0.02, ph - 3.2, v0 - pd - 0.02, 2.0, '#4a3a2c'), panel(m - 0.9, m + 0.9, 0.02, 3.2, v0 - pd - 0.03, 'timber', '#5a3e2a'));
  for (let k = 0; k < 5; k++) { const z = ph - 3.2 + k * 0.32, ww = 1.5 - k * 0.24; out.push(panel(m - ww, m + ww, z, z + 0.3, v0 - pd - 0.025, 'stone', k % 2 ? dark : pale)); }
  // its windows: paired in pointed arches in their tall recesses, along its front and its sides
  const bays = Math.max(2, Math.round((u1 - u0 - pw) / 2 / 3.2));
  for (const s of [-1, 1]) for (let i = 0; i < bays; i++) {
    const c = m + s * (pw / 2 + 1.6 + i * 3.2);
    if (c - 1.2 < u0 || c + 1.2 > u1) continue;
    out.push(panel(c - 1.2, c + 1.2, 1.2, h - 1.2, v0 - 0.02, 'recess', dim(wall, 0.75)), ...archAt(c - 0.9, c - 0.1, 3.0, 6.2, v0 - 0.03, 0.4, '#2e2a26'), ...archAt(c + 0.1, c + 0.9, 3.0, 6.2, v0 - 0.03, 0.4, '#2e2a26'));
  }
  // its tomb at its front corner: its chamber over the hall, its stepped transition, its drum, its carved dome
  const [du, dv] = S.dome, dr = Math.min(u1 - u0, v1 - v0) * 0.2, zt = h + 3.5;
  out.push(...box(du - dr - 0.6, dv - dr - 0.6, du + dr + 0.6, dv + dr + 0.6, h, zt, 'stone', wall, ['top']), ...box(du - dr - 0.6, dv - dr - 0.61, du + dr + 0.6, dv - dr - 0.6, h, zt, 'stone', wall));
  out.push(...drumAt(du, dv, zt, zt + 1.0, dr + 0.3, 8, 'stone', pale, true), ...drumAt(du, dv, zt + 1.0, zt + 3.0, dr, 16, 'stone', wall));
  for (let k = 0; k < 8; k++) { const a = (2 * Math.PI * (k + 0.5)) / 8; out.push(F([[du + Math.cos(a - 0.08) * (dr + 0.01), dv + Math.sin(a - 0.08) * (dr + 0.01), zt + 1.4], [du + Math.cos(a + 0.08) * (dr + 0.01), dv + Math.sin(a + 0.08) * (dr + 0.01), zt + 1.4], [du + Math.cos(a + 0.08) * (dr + 0.01), dv + Math.sin(a + 0.08) * (dr + 0.01), zt + 2.6], [du + Math.cos(a - 0.08) * (dr + 0.01), dv + Math.sin(a - 0.08) * (dr + 0.01), zt + 2.6]], [Math.cos(a), Math.sin(a), 0], 'recess', '#2e2a26')); }
  out.push(...domeAt(du, dv, zt + 3.0, dr, stoneDome, { n: 16, bands: 7, swell: 1.05, role: 'stone', finial: C.gold }));
  // its minaret of tiers: square, octagonal, round, a balcony between each, its pavilion and its bulb
  const [mu, mv] = S.minaret, H = Math.max(34, (u1 - u0) * 1.6), r = 2.0, h1 = H * 0.4, h2 = H * 0.68, h3 = H * 0.82;
  out.push(...box(mu - r, mv - r, mu + r, mv + r, 0, h1, 'stone', wall, ['top']));
  for (const [nx, ny] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const on = (t, z) => [mu + nx * (r + 0.02) + ny * t, mv + ny * (r + 0.02) - nx * t, z], pane = (t0, t1, z0, z1, hex, role) => F([on(t0, z0), on(t1, z0), on(t1, z1), on(t0, z1)], [nx, ny, 0], role, hex);
    for (let k = 0; k < 3; k++) { const z = h1 * (0.3 + k * 0.22); out.push(pane(-r, r, z, z + 0.5, dark, 'stone')); }
    out.push(pane(-0.45, 0.45, h1 * 0.78, h1 * 0.92, '#2e2a26', 'recess'));
  }
  const balcony = (z, rr, n) => [...drumAt(mu, mv, z - 0.3, z, rr + 0.7, n, 'stone', pale, true), ...drumAt(mu, mv, z, z + 0.9, rr + 0.65, n, 'rail', dim(pale, 0.85))];
  out.push(...balcony(h1, r * 1.1, 8), ...drumAt(mu, mv, h1, h2, r * 0.95, 8, 'stone', wall));
  for (let k = 0; k < 8; k++) { const a = (2 * Math.PI * (k + 0.5)) / 8, rr = r * 0.95 * Math.cos(Math.PI / 8) + 0.02, c = [mu + Math.cos(a) * rr, mv + Math.sin(a) * rr], t = [-Math.sin(a) * 0.3, Math.cos(a) * 0.3]; out.push(F([[c[0] - t[0], c[1] - t[1], h1 + 2], [c[0] + t[0], c[1] + t[1], h1 + 2], [c[0] + t[0], c[1] + t[1], h2 - 2], [c[0] - t[0], c[1] - t[1], h2 - 2]], [Math.cos(a), Math.sin(a), 0], 'recess', '#2e2a26')); }
  out.push(...balcony(h2, r * 0.8, 12), ...drumAt(mu, mv, h2, h3, r * 0.7, 12, 'stone', wall), ...balcony(h3, r * 0.6, 12));
  for (let k = 0; k < 8; k++) { const a = (2 * Math.PI * k) / 8, c = [mu + Math.cos(a) * r * 0.55, mv + Math.sin(a) * r * 0.55]; out.push(...beam([c[0], c[1], h3], [c[0], c[1], h3 + 2.6], 0.09, 'column', pale)); }
  out.push(...drumAt(mu, mv, h3 + 2.6, h3 + 3.0, r * 0.7, 12, 'stone', pale, true), ...domeAt(mu, mv, h3 + 3.0, r * 0.6, stoneDome, { n: 10, bands: 4, swell: 1.3, role: 'stone', finial: C.gold }));
  const Hm = h3 + 3.0 + r * 0.6 * 1.15 + 1.2;
  // its sabil on its forecourt
  const [fu, fv] = S.fountain;
  out.push(...drumAt(fu, fv, 0, 0.7, 1.8, 8, 'stone', pale, true), ...drumAt(fu, fv, 0.7, 1.4, 0.5, 8, 'stone', dark, true));
  const top = zt + 3.0 + dr * 1.15 + 0.6;
  return built(out, [[u0, v0 - pd, u1, v1, Math.max(ph, top)], [mu - r - 0.7, mv - r - 0.7, mu + r + 0.7, mv + r + 0.7, Hm]], [m, v0 - pd], Math.max(Hm, top));
}
