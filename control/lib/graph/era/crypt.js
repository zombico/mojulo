/**
 * CRYPT DRESSING — what the `gothic-stone` kit lays over its rooms, read from its style card (style/crypt.js):
 *   tomb     the set piece: a tomb chest on a stepped dais in the last room of the walk, set back from the way in;
 *   candles  a cluster at each dais corner: wax, a flame, a small warm light baked like a torch (and kept as a light);
 *   cobwebs  painted cards in the angle of a pilaster and the wall, above the plinth and under the cornice, where
 *            nothing disturbs them; no two neighbouring pilasters dress alike;
 *   blends   moss up the wall bases and in the gutter, grime at the floor's edges worn off the walking line (blendsByCause).
 * Every placement has a cause and a seeded die (integer hashes); a pure function of the plan.
 */
import { hash3, walkLine } from './dirt.js';
import { P, r5, box, card as cardRaw, hexRgb, lathe } from './geom.js';
import { blendsByCause } from './nave.js';
import { cornerThings, skull, obox } from './props.js';
import { tileFamilyOf } from './tile-specs.js';
import { buildBurialWall, burialContains, externalWallSpace } from './burial-wall.js';
import { carveFaces } from './carve.js';
import { directBays, featureRecess, isDirectedSide, tideStain } from './dungeon-bays.js';
import { wallOrder } from './wall-rhythm.js';
import { tubeAB } from './lab.js';
import { panel, wallBox } from './geom.js';
import { roundArch, archUnder, archRing } from './arches.js';
import './leaf-cards.js';

const mix = (a, b, t) => a + (b - a) * t;
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const at = (F, u, off, z) => [F.o[0] + F.U[0] * u + F.N[0] * off, F.o[1] + F.U[1] * u + F.N[1] * off, z];

// the corner things a room's debris lays itself when it is asked for (era/skandart.js): the stone that fell
const SKANDART_LAYS = Object.freeze(['stones', 'boulder', 'debris']);

/** The last room of the walk, and where the way comes into it. */
function lastRoom(plan) {
  const walk = walkLine(plan), byId = new Map(plan.rooms.map((r) => [r.id, r]));
  const last = plan.links.length ? byId.get(plan.links[plan.links.length - 1].to) : plan.rooms[0];
  return { r: last, entry: walk.length > 2 ? walk[walk.length - 2] : walk[0] };
}

/** the inward normal of a room's FAR wall, where its great window stands (era/stage.js plotWindows: the wall facing its
 *  way in; a room with no way in, the one facing its way on; else +y): [nx, ny] */
function farWallN(plan, id) {
  const inn = plan.links.find((Lk) => Lk.to === id), out = plan.links.find((Lk) => Lk.from === id);
  const away = inn ? inn.wall : out ? { '+x': '-x', '-x': '+x', '+y': '-y', '-y': '+y' }[out.wall] : '+y';
  return { '+x': [-1, 0], '-x': [1, 0], '+y': [0, -1], '-y': [0, 1] }[away];
}
/** the axis a set piece is set back along: the room's long one; a square room's BELL (`focus: 'bell'`) the axis from its way
 *  in, so it hangs on the walk behind the fight, where the long-axis rule would take it to a side wall */
function setBackAlongX(plan, r, entry) {
  const w = r.x1 - r.x0, d = r.y1 - r.y0, f = plan.plot && plan.plot[r.id] && plan.plot[r.id].focus;
  if (f === 'bell' && Math.abs(w - d) < 1e-6) return Math.abs((r.x0 + r.x1) / 2 - entry[0]) > Math.abs((r.y0 + r.y1) / 2 - entry[1]);
  return w >= d;
}
/** Where the tomb stands, before it is built (the floor is laid round it, era/stage.js): the room, the dais's middle
 *  and its footprint across x and y. The same reckoning cryptTomb places it by. */
export function tombSite(plan) {
  const T = plan.kit.dress.tomb, { r, entry } = lastRoom(plan);
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, alongX = setBackAlongX(plan, r, entry);
  const half = alongX ? (r.x1 - r.x0) / 2 : (r.y1 - r.y0) / 2, dl = (alongX ? T.dais.w : T.dais.d) / 2 + 1.2;
  const away = Math.sign(alongX ? cx - entry[0] : cy - entry[1]) || 1, shift = Math.max(0, Math.min(half * 0.45, half - dl));
  return { room: r.id, at: alongX ? [cx + away * shift, cy] : [cx, cy + away * shift], w: alongX ? T.dais.w : T.dais.d, d: alongX ? T.dais.d : T.dais.w };
}
/** The tomb: dais, chest and lid, set back from the way in along the room's long axis. → { faces, corners }. */
export function cryptTomb(plan) {
  const T = plan.kit.dress.tomb, { r, entry } = lastRoom(plan), out = [];
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, alongX = setBackAlongX(plan, r, entry);
  // set back: from the centre, away from the way in, as far as the dais and a walkway round it allow
  const half = alongX ? (r.x1 - r.x0) / 2 : (r.y1 - r.y0) / 2, dl = (alongX ? T.dais.w : T.dais.d) / 2 + 1.2;
  const away = Math.sign(alongX ? cx - entry[0] : cy - entry[1]) || 1, shift = Math.max(0, Math.min(half * 0.45, half - dl));
  const [tx, ty] = alongX ? [cx + away * shift, cy] : [cx, cy + away * shift];
  const [dw, dd] = alongX ? [T.dais.w, T.dais.d] : [T.dais.d, T.dais.w], [cw, cd] = alongX ? [T.chest.w, T.chest.d] : [T.chest.d, T.chest.w];
  const stone = { key: T.stone.key, scale: T.stone.scale, tint: T.stone.tint, group: 'stage:focus' };
  let z = 0;
  for (let s = 0; s < T.dais.steps; s++) {
    const k = s * T.dais.inset;
    box(out, [tx - dw / 2 + k, ty - dd / 2 + k, z], [tx + dw / 2 - k, ty + dd / 2 - k, z + T.dais.step], { ...stone, group: 'stage:focus-dais' }, 0.6, ['-z']);
    z += T.dais.step;
  }
  // the set piece itself, by its kind (art direction picks one): a closed tomb, an EMPTY one (its lid off and leaning,
  // the dark inside showing), an altar, a well, an OBELISK, a THRONE or a BELL; a plot room may say its own (`focus`:
  // era/stage.js)
  const kind = (plan.plot && plan.plot[r.id] && plan.plot[r.id].focus) || T.kind || 'tomb';
  if (kind === 'obelisk') {
    // THE OBELISK: a pedestal on the dais, a needle tapering up out of it (a third of its width lost by the top, its
    // height the room's to fill, at most nine metres), a pyramidion on it in gilt, as a Praetor marks the hall he holds
    const b0 = Math.min(cw, cd) * 0.3, b1 = b0 * 0.62, room = (r.h ?? 9), H = Math.min(9, Math.max(4, room * 0.5)), ped = 0.9, pw = b0 + 0.28;
    box(out, [tx - pw, ty - pw, z], [tx + pw, ty + pw, z + ped], { ...stone, group: 'stage:focus-lid' }, 0.5, ['-z']);
    box(out, [tx - pw - 0.1, ty - pw - 0.1, z + ped], [tx + pw + 0.1, ty + pw + 0.1, z + ped + 0.12], { ...stone, group: 'stage:focus-lid' }, 0.5, ['-z']);
    const zb = z + ped + 0.12, zt = zb + H, q = (pts, n, surf) => out.push({ corners: pts.map((p) => P(p)), normal: n, outNormal: n, texture: surf.key, textureLit: true, uv: pts.map((p) => [r5((p[0] + p[1]) / surf.scale), r5(p[2] / surf.scale)]), tint: surf.tint, group: surf.group });
    const sides = [[[1, 0, 0], [0, 1, 0]], [[0, 1, 0], [-1, 0, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, -1, 0], [1, 0, 0]]];
    for (const [nrm, t] of sides) {
      const c = (b, zz, sgn) => [tx + nrm[0] * b + t[0] * b * sgn, ty + nrm[1] * b + t[1] * b * sgn, zz];
      const tilt = (b0 - b1) / H, nl = Math.hypot(1, tilt), n = [r5(nrm[0] / nl), r5(nrm[1] / nl), r5(tilt / nl)];
      q([c(b0, zb, -1), c(b0, zb, 1), c(b1, zt, 1), c(b1, zt, -1)], n, { ...stone, group: 'stage:focus' });
      // (the pyramidion: each face a triangle to the point, gilt)
      const tip = [tx, ty, zt + b1 * 1.7], i0 = out.length;
      q([c(b1, zt, -1), c(b1, zt, 1), tip], n, { ...stone, group: 'stage:focus-gold' });
      for (let k = i0; k < out.length; k++) { out[k].tint = [0.91, 0.76, 0.35]; out[k].emissive = [0.91, 0.76, 0.35]; out[k].emissiveStrength = 0.22; }
    }
  } else if (kind === 'throne') {
    // THE THRONE: a high seat of stone on the dais, facing the way in, its back a tall slab rising over the seat in two
    // steps, its arms blocks, its back crowned with a bronze band; a king's, empty
    const dir = alongX ? [-away, 0] : [0, -away], side = alongX ? [0, 1] : [1, 0], sw = 2.1, sd = 1.3, seatH = 0.8, backH = Math.min(2.9, (r.h ?? 6) * 0.3);
    const at2 = (f, s2, zz) => [tx + dir[0] * f + side[0] * s2, ty + dir[1] * f + side[1] * s2, zz];
    const blk = (f0, f1, s0, s1, z0, z1, g) => { const A = at2(f0, s0, z0), B = at2(f1, s1, z1); box(out, [Math.min(A[0], B[0]), Math.min(A[1], B[1]), z0], [Math.max(A[0], B[0]), Math.max(A[1], B[1]), z1], { ...stone, group: g }, 0.5, ['-z']); };
    blk(-sd / 2, sd / 2, -sw / 2, sw / 2, z, z + seatH, 'stage:focus');                                   // the seat
    blk(-sd / 2 - 0.45, -sd / 2, -sw / 2 - 0.3, sw / 2 + 0.3, z, z + backH, 'stage:focus-lid');             // the back, broad
    for (const sg of [-1, 1]) blk(-sd / 2 - 0.5, -sd / 2 - 0.05, sg * (sw / 2 + 0.3), sg * (sw / 2 + 0.62), z, z + backH * 0.72, 'stage:focus');   // its wings
    blk(-sd / 2 - 0.4, -sd / 2 - 0.05, -sw / 2 + 0.1, sw / 2 - 0.1, z + backH, z + backH + 0.35, 'stage:focus-lid'); // its crown
    for (const sg of [-1, 1]) blk(-sd / 2, sd / 2 - 0.05, sg * (sw / 2 - 0.05), sg * (sw / 2 + 0.28), z, z + seatH + 0.45, 'stage:focus');   // the arms
    const i0 = out.length; blk(-sd / 2 - 0.48, -sd / 2 - 0.02, -sw / 2 - 0.33, sw / 2 + 0.33, z + backH - 0.22, z + backH - 0.08, 'stage:focus-gold');
    for (let k = i0; k < out.length; k++) { out[k].tint = [0.75, 0.52, 0.26]; out[k].emissive = [0.75, 0.52, 0.26]; out[k].emissiveStrength = 0.2; }
  } else if (kind === 'bell') {
    // THE BELL: a tower's alarm bell hung in a frame of black iron on the dais, its two posts across the walk and their
    // beam high, the bell under the beam on its yoke, bronze, its mouth dark, hung over a man's height so the fight is
    // seen under it; the bell a Praetor's hammer makes the room ring with
    const side = alongX ? [0, 1] : [1, 0], room = r.h ?? 9, H = Math.min(7.5, Math.max(4.5, room * 0.56)), bw = 2.1, pw = 0.24;
    const iron = { key: stone.key, scale: stone.scale, tint: [0.13, 0.13, 0.14] };
    const post = (sg) => { const px = tx + side[0] * sg * bw, py = ty + side[1] * sg * bw; box(out, [px - pw, py - pw, z], [px + pw, py + pw, z + H], { ...iron, group: 'stage:focus' }, 0.5, ['-z']);
      box(out, [px - pw - 0.12, py - pw - 0.12, z], [px + pw + 0.12, py + pw + 0.12, z + 0.5], { ...iron, group: 'stage:focus' }, 0.5, ['-z']); };
    post(-1); post(1);
    const L = bw + pw + 0.35, ext = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const [bx0, bx1] = ext(tx - side[0] * L - (1 - side[0]) * 0.3, tx + side[0] * L + (1 - side[0]) * 0.3), [by0, by1] = ext(ty - side[1] * L - (1 - side[1]) * 0.3, ty + side[1] * L + (1 - side[1]) * 0.3);
    box(out, [bx0, by0, z + H - 0.55], [bx1, by1, z + H], { ...iron, group: 'stage:focus-lid' }, 0.5);
    // (the yoke, and the bell under it: its lip flared, its waist, its shoulder and crown)
    const top = z + H - 0.55, bh = 2.5, yk = 0.35, z0b = top - yk - bh;
    box(out, [tx - 0.3, ty - 0.3, top - yk - 0.05], [tx + 0.3, ty + 0.3, top], { ...iron, group: 'stage:focus-lid' }, 0.5);
    const bronze = { key: null, scale: 1, tint: [0.6, 0.42, 0.22] }, i0 = out.length;
    lathe(out, [tx, ty], [[1.25, 0], [1.18, 0.16], [0.98, 0.42], [0.84, 0.9], [0.78, 1.5], [0.74, 2.05], [0.6, 2.36], [0.3, 2.5], [0, 2.52]].map(([a, b]) => [a, z0b + b]), 20, bronze, 'stage:focus-gold');
    for (let k = i0; k < out.length; k++) { out[k].emissive = [0.6, 0.42, 0.22]; out[k].emissiveStrength = 0.16; }
    const down = [0, 0, -1];
    out.push({ corners: [...Array(20).keys()].map((k) => P([tx + 1.2 * Math.cos((-k / 20) * 2 * Math.PI), ty + 1.2 * Math.sin((-k / 20) * 2 * Math.PI), z0b + 0.04])), normal: down, outNormal: down, tint: [0.03, 0.025, 0.02], group: 'stage:focus-gold' });
  } else if (kind === 'altar') {
    for (const sg of [-1, 1]) { const ox = alongX ? sg * cw * 0.32 : 0, oy = alongX ? 0 : sg * cd * 0.32; box(out, [tx + ox - (alongX ? 0.2 : cw / 2 - 0.1), ty + oy - (alongX ? cd / 2 - 0.1 : 0.2), z], [tx + ox + (alongX ? 0.2 : cw / 2 - 0.1), ty + oy + (alongX ? cd / 2 - 0.1 : 0.2), z + T.chest.h - 0.14], stone, 0.5, ['-z']); }
    box(out, [tx - cw / 2 - 0.12, ty - cd / 2 - 0.12, z + T.chest.h - 0.14], [tx + cw / 2 + 0.12, ty + cd / 2 + 0.12, z + T.chest.h + 0.04], { ...stone, group: 'stage:focus-lid' }, 0.5);
  } else if (kind === 'well') {
    const rw = Math.min(cw, cd) * 0.75 + 0.2, wall = rw - 0.2;
    lathe(out, [tx, ty], [[rw, z], [rw, z + 0.82], [wall, z + 0.82], [wall, z + 0.12]].map(([a, b]) => [a, b]), 16, stone, 'stage:focus');
    out.push({ corners: [...Array(16).keys()].map((k) => P([tx + wall * Math.cos((k / 16) * 2 * Math.PI), ty + wall * Math.sin((k / 16) * 2 * Math.PI), z + 0.12])), normal: [0, 0, 1], outNormal: [0, 0, 1], tint: [0.04, 0.04, 0.05], group: 'stage:focus' });
  } else {
    box(out, [tx - cw / 2, ty - cd / 2, z], [tx + cw / 2, ty + cd / 2, z + T.chest.h], stone, 0.5, kind === 'open-tomb' ? ['-z', '+z'] : ['-z']);
  }
  if (kind === 'open-tomb') {
    // the void: a dark floor just under the rim, and the inner faces of the walls round it
    const w = 0.09, zi = z + T.chest.h - 0.04, inner = { ...stone, tint: stone.tint.map((v) => v * 0.45) };
    panel(out, [tx - cw / 2 + w, ty - cd / 2 + w, z + 0.3], [1, 0, 0], cw - 2 * w, [0, 1, 0], cd - 2 * w, [0, 0, 1], { key: null, scale: 1, tint: [0.05, 0.05, 0.06], group: 'stage:focus' }, 0.5);
    for (const [o0, A, len, N] of [[[tx - cw / 2 + w, ty - cd / 2 + w], [1, 0, 0], cw - 2 * w, [0, 1, 0]], [[tx + cw / 2 - w, ty + cd / 2 - w], [-1, 0, 0], cw - 2 * w, [0, -1, 0]], [[tx + cw / 2 - w, ty - cd / 2 + w], [0, 1, 0], cd - 2 * w, [-1, 0, 0]], [[tx - cw / 2 + w, ty + cd / 2 - w], [0, -1, 0], cd - 2 * w, [1, 0, 0]]])
      panel(out, [o0[0], o0[1], z + 0.3], A, len, [0, 0, 1], zi - z - 0.3, N, inner, 0.5);
    for (const [a, b, c, d] of [[-1, -1, 1, -1 + 2 * w / cd], [-1, 1 - 2 * w / cd, 1, 1]]) box(out, [tx + a * cw / 2, ty + b * cd / 2, zi], [tx + c * cw / 2, ty + d * cd / 2, z + T.chest.h], stone, 0.5, ['-z']);
    for (const [a, b] of [[-1, -1 + 2 * w / cw], [1 - 2 * w / cw, 1]]) box(out, [tx + a * cw / 2, ty - cd / 2 + w, zi], [tx + b * cw / 2, ty + cd / 2 - w, z + T.chest.h], stone, 0.5, ['-z']);
    // the lid, off and leaning against the chest's long side, its foot on the dais
    const o = T.lid.over, lw = (alongX ? cw : cd) + 2 * o, ld = (alongX ? cd : cw) + 2 * o, ang = 1.15, side = alongX ? [0, -1, 0] : [-1, 0, 0], long = alongX ? [1, 0, 0] : [0, 1, 0];
    const up = [-side[0] * Math.cos(ang), -side[1] * Math.cos(ang), Math.sin(ang)], thin = [side[0] * Math.sin(ang), side[1] * Math.sin(ang), Math.cos(ang)];
    const foot = alongX ? [tx, ty - cd / 2 - ld * Math.cos(ang) - T.lid.h, z] : [tx - cw / 2 - ld * Math.cos(ang) - T.lid.h, ty, z];
    obox(out, [foot[0] + up[0] * ld / 2 + thin[0] * T.lid.h / 2, foot[1] + up[1] * ld / 2 + thin[1] * T.lid.h / 2, z + up[2] * ld / 2 + thin[2] * T.lid.h / 2], long, up, thin, [lw / 2, ld / 2, T.lid.h / 2], { ...stone, group: 'stage:focus-lid' }, 0.5);
  }
  if (kind === 'tomb') {
  const o = T.lid.over;
  box(out, [tx - cw / 2 - o, ty - cd / 2 - o, z + T.chest.h], [tx + cw / 2 + o, ty + cd / 2 + o, z + T.chest.h + T.lid.h], { ...stone, group: 'stage:focus-lid' }, 0.5);
  if (T.lid.round) {
    // a coped lid: a low round cushion across the short span, run the chest's length, its ends closed
    const zt = z + T.chest.h + T.lid.h, hl = (alongX ? cw : cd) / 2 + o * 0.5, hs = (alongX ? cd : cw) / 2 + o * 0.5, sec = roundArch(-hs, hs, zt, T.lid.round, 6);
    const pt = (s, l, zz) => P(alongX ? [tx + l, ty + s, zz] : [tx + s, ty + l, zz]), n3 = (n) => (alongX ? [0, -n[0], -n[1]] : [-n[0], 0, -n[1]]).map(r5);
    for (let i = 0; i < 6; i++) {
      const p = sec[i], q = sec[i + 1], n = n3([(p.n[0] + q.n[0]) / 2, (p.n[1] + q.n[1]) / 2]);
      out.push({ corners: [pt(p.u, -hl, p.z), pt(q.u, -hl, q.z), pt(q.u, hl, q.z), pt(p.u, hl, p.z)], normal: n, outNormal: n, texture: stone.key, textureLit: true,
        uv: [[p.u, -hl], [q.u, -hl], [q.u, hl], [p.u, hl]].map(([a, b]) => [r5(a / stone.scale), r5(b / stone.scale)]), tint: stone.tint, group: 'stage:focus-lid' });
    }
    for (const sg of [-1, 1]) { const n = alongX ? [sg, 0, 0] : [0, sg, 0]; out.push({ corners: sec.map((q) => pt(q.u, sg * hl, q.z)), normal: n, outNormal: n, tint: stone.tint, group: 'stage:focus-lid' }); }
  }
  }
  const top = z - T.dais.step * 0 , k = (T.dais.steps - 1) * T.dais.inset + 0.18;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [tx + sx * (dw / 2 - k), ty + sy * (dd / 2 - k), top]);
  // addressable (anchors.js): the set piece is one node, its lid (closed, leaning or the altar's slab) another
  for (const f of out) f.node = f.group === 'stage:focus-lid' ? 'set-piece-lid' : 'set-piece';
  return { faces: out, corners, form: kind, room: r.id, at: P([tx, ty, 0]) };
}

/** A cluster of candles at each dais corner: wax faces, flame faces, and one baked light per cluster. */
export function cryptCandles(plan, spots) {
  const C = plan.kit.dress.candles, faces = [], lights = [];
  spots.forEach((p, i) => {
    let hi = 0;
    for (let j = 0; j < C.per; j++) {
      const a = (j / C.per) * Math.PI * 2 + hash3(i, j, 4201) * 1.3, d = j === 0 ? 0 : 0.08 + hash3(i, j, 4203) * 0.05;
      const x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d, h = mix(C.h[0], C.h[1], hash3(i, j, 4205));
      const wax = [];
      box(wax, [x - C.r, y - C.r, p[2]], [x + C.r, y + C.r, p[2] + h], { key: null, scale: 1, tint: [1, 1, 1], group: 'stage:candle' }, 1, ['-z']);
      for (const { texture, textureLit, uv, tint, ...f } of wax) faces.push({ ...f, fill: C.wax });
      // the flame: two crossed quads, emissive, carrying its glow
      for (const [ax, ay] of [[1, 0], [0, 1]]) {
        const zb = p[2] + h, n = [ay, -ax, 0], q = (u, zz) => P([x + ax * u, y + ay * u, zz]);
        faces.push({ corners: [q(-0.018, zb), q(0.018, zb), q(0.004, zb + 0.07), q(-0.004, zb + 0.07)], fill: '#fff2c8', normal: n, outNormal: n, group: 'stage:candle', emissive: hexRgb(C.color), emissiveStrength: 3, glow: `0 0 5px 2px ${C.color}` });
      }
      hi = Math.max(hi, h);
    }
    lights.push({ at: P([p[0], p[1], p[2] + hi + 0.06]), n: [0, 0, 1], color: C.color, intensity: C.intensity, radius: C.radius, fixture: 'candle' });
  });
  return { faces, lights };
}

/** Which pilasters wear cobwebs: a share of them, by die, never two neighbours on one wall. */
export function cobwebPilasters(plan, pilasters) {
  const W = plan.kit.dress.cobwebs;
  let prev = null;
  return pilasters.map((p, i) => {
    const neighbour = prev && prev.room === p.room && prev.F === p.F && prev.k === p.k - 1 && prev.dressed;
    const dressed = !neighbour && hash3(i, p.k, 4301) < W.share;
    prev = { ...p, dressed };
    return dressed;
  });
}

/** Cobwebs in the pilaster angles, where nothing disturbs them; a dressed pilaster never stands beside another. */
export function cryptCobwebs(plan, pilasters) {
  const W = plan.kit.dress.cobwebs, pw = plan.kit.pilaster.w, out = [], dressed = cobwebPilasters(plan, pilasters);
  pilasters.forEach((p, i) => {
    if (!dressed[i]) return;
    // (a room whose debris is asked for, era/skandart.js: within reach the webs are swept, over it left; where nobody
    // sweeps, `swept: false` (a derelict room's, era/condition.js), they stay)
    for (const [lvl, z, up] of [[0, plan.kit.plinth.h + 0.04, 1], [1, p.top - 0.04, -1]]) {
      if (lvl === 0 && plan.skandart && plan.skandart.swept !== false) continue;
      const sg = hash3(i, lvl, 4303) < 0.5 ? -1 : 1;
      if (p.u + sg * pw < 0 || p.u + sg * pw > p.F.len) continue;
      const s = mix(W.size[0], W.size[1], hash3(i, lvl, 4305));
      const along = unit([p.F.U[0] * -sg + p.F.N[0], p.F.U[1] * -sg + p.F.N[1], 0]), corner = at(p.F, p.u + sg * (pw / 2 + 0.01), 0.02, z);
      cardRaw(out, [corner[0] + along[0] * s / 2, corner[1] + along[1] * s / 2, corner[2]], along, [0, 0, up], s, s, 'card:cobweb', W.tint, 'stage:cobweb');
    }
  });
  return out;
}

/** The walls of the plan, each with its pilasters in order: the bays between two neighbours are its runs of bare wall. */
function wallsOf(pilasters) {
  const by = new Map();
  for (const p of pilasters) { const k = `${p.room}|${p.F.o.join()}|${p.F.U.join()}`; if (!by.has(k)) by.set(k, { F: p.F, room: p.room, ps: [] }); by.get(k).ps.push(p); }
  for (const w of by.values()) w.ps.sort((a, b) => a.k - b.k);
  return [...by.values()];
}

/** Whether a doorway opens in the wall `F` between `u0` and `u1` (its centre on the wall's plane, its span overlapping). */
export function doorIn(plan, F, u0, u1) {
  return plan.links.some((l) => {
    const mid = (l.lo + l.hi) / 2, c = l.wall.endsWith('y') ? [mid, l.at] : [l.at, mid], half = (l.hi - l.lo) / 2 + plan.kit.door.frame;
    const off = (c[0] - F.o[0]) * F.N[0] + (c[1] - F.o[1]) * F.N[1], u = (c[0] - F.o[0]) * F.U[0] + (c[1] - F.o[1]) * F.U[1];
    return Math.abs(off) < plan.kit.wall + 0.1 && u + half > u0 && u - half < u1;
  });
}

/** The accent wall: in the last room, the wall behind the tomb (its normal faces back toward the way in). */
export function accentWall(plan, pilasters, tombAt) {
  const { r } = lastRoom(plan);
  let best = null;
  for (const w of wallsOf(pilasters)) {
    if (w.room !== r.id) continue;
    const mid = [w.F.o[0] + w.F.U[0] * w.F.len / 2, w.F.o[1] + w.F.U[1] * w.F.len / 2], d = Math.hypot(mid[0] - tombAt[0], mid[1] - tombAt[1]);
    const behind = (tombAt[0] - mid[0]) * w.F.N[0] + (tombAt[1] - mid[1]) * w.F.N[1] > 0;   // the tomb stands in front of it
    if (behind && (!best || d < best.d)) best = { ...w, d };
  }
  return best;
}

/** The repeating element: a burial niche (a loculus) centred in every bare bay, the same on every wall, in tiers where
 *  the wall is tall; a niche holds an urn now and then. The accent wall carries none: it breaks the repeat. */
/** A WALL HUNG WITH BANNERS (a room's plot `walls: { banners }`, in place of its niches): in a bay, a cloth hung from a
 *  crossbar under the string course, its hem cut in a swallowtail, a pale trim down its sides (or none), a device on it
 *  (the crescent, a Praetor's sign; or none). Flat cloth stood a hand off the wall, seen from both sides. */
export function wallBanner(out, F, um, span, zTop, zFloor, Bn, cloth0 = null) {
  const bw = Math.min(1.7, span * 0.5), zT = zTop, bl = Math.min(6.5, Math.max(2, zT - zFloor - 1.6)), tail = Math.min(1, bl * 0.16), zB = zT - bl;
  const off = 0.14, cloth = hexRgb(Bn.cloth ?? '#3a2248').map(r5), trim = hexRgb(Bn.trim === 'none' ? '#000000' : Bn.trim ?? '#c9a64a').map(r5), dev = hexRgb(Bn.device === 'none' ? '#000000' : Bn.gold ?? '#d9b44a').map(r5);
  // (drawn as the room's other surfaces are, a tile under a tint: the form page lights a textured face as it lights its
  // walls; the cloth a fine weave, the trim's stone at a small scale, tinted the banner's colours)
  const tex = cloth0 && cloth0.key, sc = 0.5;
  // (the gold, the device and the trim, catching what light there is: a faint glow of their own, as gilt thread does
  // in a dark hall; the cloth lit as the wall it hangs on)
  const N = F.N.map(r5), face = (pts, tint, group, d = off) => out.push({ corners: pts.map(([u, z]) => P(at(F, u, d, z))), normal: N, outNormal: N, tint, group, doubleSided: true,
    ...(tex ? { texture: tex, textureLit: true, uv: pts.map(([u, z]) => [r5(u / sc), r5(z / sc)]) } : {}),
    ...(group !== 'stage:banner' ? { emissive: tint, emissiveStrength: group === 'stage:banner-device' ? 0.4 : 0.16 } : {}) });
  const u0 = um - bw / 2, u1 = um + bw / 2;
  // (the crossbar, dark iron, a little wider than the cloth, its finials knobbed)
  const iron = { key: null, scale: 1, tint: [0.12, 0.11, 0.1], group: 'stage:motif' };
  wallBox(out, F, u0 - 0.22, u1 + 0.22, zT, zT + 0.07, off + 0.06, iron, 0.5);
  wallBox(out, F, u0 - 0.3, u0 - 0.2, zT - 0.04, zT + 0.11, off + 0.08, iron, 0.5); wallBox(out, F, u1 + 0.2, u1 + 0.3, zT - 0.04, zT + 0.11, off + 0.08, iron, 0.5);
  // (the cloth to the hem, the swallowtail's two points below it)
  face([[u0, zB + tail], [u1, zB + tail], [u1, zT], [u0, zT]], cloth, 'stage:banner');
  face([[u0, zB], [um, zB + tail], [u0, zB + tail]], cloth, 'stage:banner'); face([[um, zB + tail], [u1, zB], [u1, zB + tail]], cloth, 'stage:banner');
  // (its trim: down its sides and under the bar)
  const t = Math.min(0.1, bw * 0.07);
  if (Bn.trim !== 'none') {
    face([[u0, zB + 0.02], [u0 + t, zB + 0.06], [u0 + t, zT], [u0, zT]], trim, 'stage:banner-trim', off + 0.008);
    face([[u1 - t, zB + 0.06], [u1, zB + 0.02], [u1, zT], [u1 - t, zT]], trim, 'stage:banner-trim', off + 0.008);
    face([[u0, zT - 0.22], [u1, zT - 0.22], [u1, zT - 0.12], [u0, zT - 0.12]], trim, 'stage:banner-trim', off + 0.008);
  }
  // (the device: a crescent, its horns to one side, and its dot; or none)
  if (Bn.device !== 'none') {
    const R = bw * 0.27, th = R * 0.36, cz = zT - Math.min(bl * 0.38, 2.2), n = 18, a0 = 0.65, a1 = 2 * Math.PI - 0.65;
    for (let k = 0; k < n; k++) {
      const b0 = a0 + ((a1 - a0) * k) / n, b1 = a0 + ((a1 - a0) * (k + 1)) / n, w = (b) => th * (0.35 + 0.65 * Math.sin(((b - a0) / (a1 - a0)) * Math.PI));
      const pt = (b, rr) => [um - Math.cos(b) * rr, cz + Math.sin(b) * rr];
      face([pt(b0, R - w(b0) / 2), pt(b0, R + w(b0) / 2), pt(b1, R + w(b1) / 2), pt(b1, R - w(b1) / 2)], dev, 'stage:banner-device', off + 0.016);
    }
    const dr = R * 0.22, m = 10;
    for (let k = 0; k < m; k++) { const b0 = (2 * Math.PI * k) / m, b1 = (2 * Math.PI * (k + 1)) / m; face([[um, cz], [um + dr * Math.cos(b0), cz + dr * Math.sin(b0)], [um + dr * Math.cos(b1), cz + dr * Math.sin(b1)]], dev, 'stage:banner-device', off + 0.016); }
  }
}

// A HALL'S WALLS IN RHYTHM (a room's plot `walls: { piers }`, with its banners): on each of its walls a PIER at every
// bay line, tall and short by turns out from the middle, the two that frame the middle bay tall;
// the middle bay the house's SIGIL (a framed panel, its crescent in gold), the bays either side of it banners, the next
// carved SHIELDS, and so on out, each wall symmetric about its middle, so a wall never runs one thing bay after bay; the
// bay before a great window kept bare (the window is that wall's middle)
export const WALL_PIERS = Object.freeze({ w: 1.1, out: 0.46, minor: Object.freeze({ w: 0.72, out: 0.24 }), gold: '#e8c25a' });
/** the gold of a pier's ring, a sigil's crescent, a shield's boss: lit a little of its own, as gilt is in a dark hall */
function gilt(out, i0, tint, strength) { for (let q = i0; q < out.length; q++) { out[q].tint = tint; out[q].emissive = tint; out[q].emissiveStrength = strength; out[q].group = 'stage:motif-gold'; } }
/** a crescent (its horns to one side) and its dot, laid flat on wall F `d` proud of it, centred at (um, cz) */
function crescentOn(out, F, um, cz, R, d, tint, strength) {
  const N = F.N.map(r5), th = R * 0.36, n = 20, a0 = 0.65, a1 = 2 * Math.PI - 0.65, i0 = out.length;
  const face = (pts) => out.push({ corners: pts.map(([u, z]) => P(at(F, u, d, z))), normal: N, outNormal: N, tint, group: 'stage:motif-gold', doubleSided: true });
  for (let k = 0; k < n; k++) {
    const b0 = a0 + ((a1 - a0) * k) / n, b1 = a0 + ((a1 - a0) * (k + 1)) / n, w = (b) => th * (0.35 + 0.65 * Math.sin(((b - a0) / (a1 - a0)) * Math.PI));
    const pt = (b, rr) => [um - Math.cos(b) * rr, cz + Math.sin(b) * rr];
    face([pt(b0, R - w(b0) / 2), pt(b0, R + w(b0) / 2), pt(b1, R + w(b1) / 2), pt(b1, R - w(b1) / 2)]);
  }
  const dr = R * 0.22, m = 10;
  for (let k = 0; k < m; k++) { const b0 = (2 * Math.PI * k) / m, b1 = (2 * Math.PI * (k + 1)) / m; face([[um, cz], [um + dr * Math.cos(b0), cz + dr * Math.sin(b0)], [um + dr * Math.cos(b1), cz + dr * Math.sin(b1)]]); }
  gilt(out, i0, tint, strength);
}
/** A PIER at a bay line (u) of wall F: a moulded base in two steps, its shaft, and a capital in three courses over a gilt
 *  ring; a tall one rises to the wall's head (`top`) with an engaged column on its face, a short one to the string
 *  course (`mid`), its capital in two */
export function wallPier(out, F, u, tall, zFloor, top, mid, Pr, stone, gold) {
  const W = tall ? Pr.w : Pr.minor.w, O = tall ? Pr.out : Pr.minor.out, h = (w, o, z0, z1) => wallBox(out, F, u - w / 2, u + w / 2, z0, z1, o, stone, 0.5);
  const capH = tall ? 0.62 : 0.4, capZ = Math.max(zFloor + 2.4, (tall ? top : mid) - capH);
  h(W + 0.3, O + 0.12, 0, zFloor + 0.42); h(W + 0.14, O + 0.06, zFloor + 0.42, zFloor + 0.66);
  h(W, O, zFloor + 0.66, capZ);
  if (tall) h(W * 0.46, O + 0.1, zFloor + 0.66, capZ);
  const i0 = out.length; h(W + 0.05, O + 0.03, capZ - 0.12, capZ - 0.04); gilt(out, i0, gold, 0.18);
  const courses = tall ? [[0.1, 0.06], [0.22, 0.12], [0.36, 0.2]] : [[0.08, 0.05], [0.18, 0.1]], ch = capH / courses.length;
  courses.forEach(([dw, dout], k) => h(W + dw, O + dout, capZ + k * ch, capZ + (k + 1) * ch));
}
/** THE SIGIL in a hall's middle bay: a panel of dark stone in a moulded frame, the house's crescent on it in gold */
export function wallSigil(out, F, um, span, zLo, zHi, stone, dark, gold) {
  const w = Math.min(2.6, span * 0.62), hgt = Math.min(4.2, (zHi - zLo) * 0.62), cz = zLo + (zHi - zLo) * 0.55, z0 = cz - hgt / 2, z1 = cz + hgt / 2, f = 0.16;
  wallBox(out, F, um - w / 2 - f, um + w / 2 + f, z0 - f, z1 + f, 0.12, stone, 0.5);
  wallBox(out, F, um - w / 2, um + w / 2, z0, z1, 0.14, { ...stone, tint: dark, group: 'stage:motif' }, 0.5);
  // (its head a gable: two courses stepped in over the frame)
  wallBox(out, F, um - w / 2 - f - 0.1, um + w / 2 + f + 0.1, z1 + f, z1 + f + 0.16, 0.18, stone, 0.5);
  wallBox(out, F, um - w * 0.3, um + w * 0.3, z1 + f + 0.16, z1 + f + 0.3, 0.16, stone, 0.5);
  crescentOn(out, F, um, cz, Math.min(w, hgt) * 0.3, 0.16, gold, 0.4);
}
/** A carved SHIELD in a bay: a heater shield of pale stone stood off the wall, its rim gilt and proud, a gilt crescent its
 *  boss */
export function wallShield(out, F, um, cz, stone, gold) {
  const N = F.N.map(r5), W = 0.68, Hh = 1.55, d = 0.12;
  const outline = [[-W, 0], [-W, -0.68], [-0.57, -1], [-0.35, -1.28], [0, -Hh], [0.35, -1.28], [0.57, -1], [W, -0.68], [W, 0]].map(([x, z]) => [um + x, cz + 0.75 + z]);
  const ctr = [um, cz], face = (pts, dd, tint) => out.push({ corners: pts.map(([u, z]) => P(at(F, u, dd, z))), normal: N, outNormal: N, tint, group: 'stage:motif', doubleSided: true,
    ...(stone.key ? { texture: stone.key, textureLit: true, uv: pts.map(([u, z]) => [r5(u / 0.6), r5(z / 0.6)]) } : {}) });
  const field = [0.58, 0.55, 0.5];
  for (let k = 0; k < outline.length; k++) face([ctr, outline[k], outline[(k + 1) % outline.length]], d, field);
  // (its rim: a gilt band round the edge, a hand proud of the pale field)
  const r0 = out.length;
  for (let k = 0; k < outline.length; k++) { const a = outline[k], b = outline[(k + 1) % outline.length], ia = [a[0] + (ctr[0] - a[0]) * 0.12, a[1] + (ctr[1] - a[1]) * 0.12], ib = [b[0] + (ctr[0] - b[0]) * 0.12, b[1] + (ctr[1] - b[1]) * 0.12]; face([a, b, ib, ia], d + 0.03, gold); }
  gilt(out, r0, gold, 0.16);
  crescentOn(out, F, um, cz + 0.05, 0.34, d + 0.05, gold, 0.3);
}

export function cryptNiches(plan, pilasters, accent, anchors = null, holes = null, featureCandles = [], wetWalls = [], burialWalls = []) {
  const N = plan.kit.dress.niches, pw = plan.kit.pilaster.w, out = [];
  const trimT = plan.kit.tiles.trim, trim = { key: trimT.family ? `${trimT.family}-a` : trimT.key, scale: trimT.scale, tint: plan.kit.tint.trim, group: 'stage:motif' };
  const back = { key: null, scale: 1, tint: N.dark, group: 'stage:niche' };
  // (CUT IN, a card's `niches.depth`, era/carve.js: the wall is cut round each niche and the niche built behind it, a
  // back, a floor, a head and two sides, so it is hollow and what it holds stands inside it)
  const D = holes && N.depth ? N.depth : 0, side = { ...trim, tint: trim.tint.map((v) => r5(v * 0.62)), group: 'stage:niche-side' };
  let n = 0, wi = 0;
  const found = new Set();
  const walls = wallsOf(pilasters);
  for (const w of walls) {
    const want = plan.plot?.[w.room]?.walls?.direction, directed = isDirectedSide(w.F, want);
    if (accent && w.room === accent.room && w.F === accent.F && !directed) continue;
    // A WALL'S RHYTHM (a card's `niches.rhythm`, era/wall-rhythm.js): along a wall never three bays alike and never a
    // pair followed by the same pair. Its second kind of bay is DERIVED: the same bay with less on it (`less` tiers of
    // niches fewer, and nothing in them). A recipe's `rhythm: 'same'` means a wall all alike, and then each bay is
    // drawn clean and repeatable (no urn, no sealed niche: nothing that marks one bay from the next)
    const bare = (i) => { const a = w.ps[i], b = w.ps[i + 1]; return b.k === a.k + 1 && !doorIn(plan, w.F, a.u + pw / 2, b.u - pw / 2); };
    const bays = N.rhythm ? Array.from({ length: Math.max(0, w.ps.length - 1) }, (_, i) => i).filter(bare) : null;
    const order = bays && bays.length ? wallOrder(bays.length, { order: plan.rhythm ?? N.rhythm.order ?? null, pick: hash3(wi, bays.length, 4409) }) : null;
    // Do not advance the stock dice for a wall which was previously accent-only.
    if (!(accent && w.room === accent.room && w.F === accent.F)) wi++;
    const roles = directed ? directBays(w, bays ?? [], pw, (a, b) => doorIn(plan, w.F, a - 1.25, b + 1.25), want.bay) : null;
    if (directed && !roles) continue;
    const sharesCut = directed && walls.some((v) => {
      if (v.room === w.room || v.F.N[0] !== -w.F.N[0] || v.F.N[1] !== -w.F.N[1] ||
          !isDirectedSide(v.F, plan.plot?.[v.room]?.walls?.direction)) return false;
      const [dx, dy] = [w.F.o[0] - v.F.o[0], w.F.o[1] - v.F.o[1]];
      if (Math.abs(dx * w.F.N[0] + dy * w.F.N[1] - plan.kit.wall) > 0.002) return false;
      const u = -dx * w.F.U[0] - dy * w.F.U[1];
      return u > 0 && u - v.F.len < w.F.len;
    });
    // The two opposing recesses must leave a solid web of masonry.
    const depthLimit = (plan.kit.wall - 0.06) / (sharesCut ? 2 : 1);
    let relief = null, trio = -1;
    if (directed && want.asset === 'burial-wall') {
      trio = [...roles].find(([, role]) => role === 'feature')[0] - 1;
      const piers = w.ps.slice(Math.max(0, trio), trio + 4);
      const fail = (what) => { throw new Error(`stage: plot.${w.room}.walls.direction burial-wall ${what}`); };
      if (trio < 0 || piers.length !== 4 || ![trio, trio + 1, trio + 2].every(bare)) fail('needs three consecutive clear bays');
      const lines = piers.map((p) => p.u);
      if (doorIn(plan, w.F, lines[0] - 0.26, lines[3] + 0.26)) fail('needs clear margins at its ends');
      if (!externalWallSpace(w.F, [lines[0], lines[3]], plan, w.room)) fail('needs an external wall with room behind it');
      relief = buildBurialWall(w.F, lines, Math.min(...piers.map((p) => p.top)), { archDepth: want.depth ?? 0.86 });
      if (!relief || !holes) fail('does not fit the host wall');
      burialWalls.push(relief);
      holes.push(relief.cut);
      out.push(...relief.faces);
      featureCandles.push({ at: relief.lightAt, asset: true });
      if (anchors) anchors.push({ id: `burial-wall:${w.room}:${want.side}`, kind: 'wall-asset', asset: 'burial-wall',
        room: w.room, side: want.side, N: P(w.F.N), at: relief.at, depth: relief.archDepth, width: relief.width, height: relief.height, elevation: relief.elevation });
    }
    // (a hall's long walls in rhythm, its plot's `walls.piers`: WALL_PIERS above; its piers laid here, its bays below)
    const RP0 = plan.plot && plan.plot[w.room], RW0 = RP0 && RP0.walls, Pr = RW0 && RW0.piers ? { ...WALL_PIERS, ...(RW0.piers === true ? {} : RW0.piers) } : null;
    let bayKind = null;
    if (Pr) {
      // (piers alone, no banners: the bays keep the kit's own (its niches), the piers their relief between them)
      const runs = Array.from({ length: Math.max(0, w.ps.length - 1) }, (_, i) => i).filter((i) => w.ps[i + 1].k === w.ps[i].k + 1 && !doorIn(plan, w.F, w.ps[i].u + pw / 2, w.ps[i + 1].u - pw / 2));
      // (symmetric about the wall's middle: an odd wall's middle bay its sigil, an even wall's middle the pier between its
      // two middle bays, which hang banners)
      const n = runs.length, odd = n % 2 === 1, gold = hexRgb(Pr.gold).map(r5), rank = (i) => Math.floor(Math.abs(runs.indexOf(i) - (n - 1) / 2));
      bayKind = (i) => { const d = rank(i); return odd ? (d === 0 ? 'sigil' : d % 2 ? 'banner' : 'shield') : (d % 2 ? 'shield' : 'banner'); };
      // (no pier stands before a great window: the window wall's middle is its opening)
      const GW0 = RP0.window, Nw0 = GW0 && farWallN(plan, w.room);
      const rw0 = GW0 && plan.rooms.find((q) => q.id === w.room), far0 = Nw0 && rw0 && Math.abs(w.F.N[0] - Nw0[0]) < 1e-6 && Math.abs(w.F.N[1] - Nw0[1]) < 1e-6;
      const wu = far0 ? ((rw0.x0 + rw0.x1) / 2 - w.F.o[0]) * w.F.U[0] + ((rw0.y0 + rw0.y1) / 2 - w.F.o[1]) * w.F.U[1] : null;
      const St0 = plan.kit.storeys, mj = (w.ps.length - 1) / 2;
      w.ps.forEach((p, j) => {
        if (doorIn(plan, w.F, p.u - Pr.w, p.u + Pr.w)) return;
        if (wu !== null && Math.abs(p.u - wu) < GW0.w / 2 + Pr.w) return;
        const d = Math.round(Math.abs(j - mj) - (odd ? 0.5 : 0)), mid = St0 ? plan.kit.plinth.h + (p.top - plan.kit.plinth.h) * St0.at : p.top * 0.6;
        wallPier(out, w.F, p.u, d % 2 === 0, 0, p.top, mid, Pr, trim, gold);
      });
    }
    for (let i = 0; i + 1 < w.ps.length; i++) {
      const a = w.ps[i], b = w.ps[i + 1];
      if (b.k !== a.k + 1) continue;   // a doorway lies between: not a bare run
      const u0 = a.u + pw / 2, u1 = b.u - pw / 2, wd = Math.min(N.w, (u1 - u0) * 0.6), um = (u0 + u1) / 2;
      if (doorIn(plan, w.F, u0, u1)) continue;   // a doorway inside the bay: not bare either
      const role = roles?.get(i), kind = order ? order.order[bays.indexOf(i)] : 'A';
      const lesser = role ? role !== 'feature' : kind !== 'A', clean = !!(order && order.clean);
      // a round head (an arcosolium) rises half the niche's width over its jambs; a flat one is a loculus's slot
      const round = N.head === 'round', nh = N.h + (round ? wd / 2 : 0), z0 = plan.kit.plinth.h + N.sill;
      // A WALL HAS STOREYS (a kit's `storeys`, era/laws.js 'wall-has-storeys'): a string course divides it, and over the
      // course an upper register derived from the lower: one large blind arch a bay, shallow, where the niches below
      // are deep; a full bay's springs from an impost, a lesser bay's is the arch alone
      const St = plan.kit.storeys, zs = St ? plan.kit.plinth.h + (a.top - plan.kit.plinth.h) * St.at : Infinity;
      const onAsset = relief && i >= trio && i <= trio + 2;
      if (St && !onAsset) {
        const bu0 = a.u + pw / 2, bu1 = b.u - pw / 2, Sc = St.string, Ar = St.arch;
        wallBox(out, w.F, bu0, bu1, zs, zs + Sc.h, Sc.out, trim, 0.5, true);
        const aw = Ar ? (bu1 - bu0) * Ar.share : 0, au0 = um - aw / 2, au1 = um + aw / 2, zj = Ar ? zs + Sc.h + Ar.rise : 0, zt = Ar ? a.top - Ar.under - aw / 2 : 0;
        if (Ar && zt - zj > 0.25) {
          archRing(out, w.F, au0, au1, zt, aw / 2, Ar.seg, Ar.frame, Ar.out, trim);
          wallBox(out, w.F, au0 - Ar.frame, au0, zj, zt, Ar.out, trim, 0.5, true);
          wallBox(out, w.F, au1, au1 + Ar.frame, zj, zt, Ar.out, trim, 0.5, true);
          if (!lesser) wallBox(out, w.F, au0 - Ar.frame - 0.06, au1 + Ar.frame + 0.06, zj - 0.1, zj, Ar.out + 0.03, trim, 0.5, true);   // the impost it springs from
        }
      }
      const tiers0 = Math.max(1, Math.min(N.tiers ?? 2, Math.floor((Math.min(a.top, zs) - z0 - 0.3 + N.gap) / (nh + N.gap))));
      if (role) {
        // Preserve the stock urn draw indices in later, unmanaged walls.
        if (!(accent && w.room === accent.room && w.F === accent.F)) n += kind === 'A' ? tiers0 : Math.max(0, tiers0 - (N.rhythm.less ?? 1));
        if (onAsset) {
          if (role === 'feature') found.add(w.room);
          if (anchors) anchors.push({ id: `wall-bay:${w.room}:${want.side}:${i}`, kind: 'wall-bay', room: w.room, side: want.side,
            role, ...(role === 'feature' ? { feature: want.feature, asset: want.asset, depth: relief.archDepth } : {}),
            N: P(w.F.N), at: role === 'feature' ? relief.at : P(at(w.F, um, 0, z0)) });
        } else if (role === 'feature') {
          const R = featureRecess(out, holes, w.F, [u0, u1], plan.kit.plinth.h, Math.min(zs, a.top), depthLimit, want, trim);
          if (!R) continue;
          found.add(w.room);
          const { candle, ...feature } = R;
          if (candle) featureCandles.push(candle);
          if (feature.waterline) wetWalls.push({ F: w.F, height: feature.waterline });
          if (anchors) anchors.push({ id: `wall-bay:${w.room}:${want.side}:${i}`, kind: 'wall-bay', room: w.room, side: want.side, role, feature: want.feature, N: P(w.F.N), ...feature });
        } else {
          // One continuous datum, no occupied niches on the supporting bays.
          // At a linked doorway the nearby bay only picks up a thin sill.
          if (role === 'threshold') wallBox(out, w.F, um - wd * 0.45, um + wd * 0.45, z0 - 0.07, z0, Math.min(0.04, N.out), trim, 0.5);
          if (anchors) anchors.push({ id: `wall-bay:${w.room}:${want.side}:${i}`, kind: 'wall-bay', room: w.room, side: want.side, role, N: P(w.F.N), at: P(at(w.F, um, 0, z0)) });
        }
        continue;
      }
      // (a room hung with BANNERS, its plot's `walls`: a banner in each full bay of its rhythm, a lesser bay bare; no
      // niche, no sealed slot: a room that is not a crypt)
      const RP = plan.plot && plan.plot[w.room], RW = RP && RP.walls && RP.walls.banners ? RP.walls : null;
      if (RW) {
        // (a great window's bay kept bare: the window is the room's backdrop, nothing hangs before it)
        const GW = RP.window, Nw = GW && farWallN(plan, w.room);
        const rr = GW && plan.rooms.find((q) => q.id === w.room), onFar = Nw && Math.abs(w.F.N[0] - Nw[0]) < 1e-6 && Math.abs(w.F.N[1] - Nw[1]) < 1e-6;
        const p0 = at(w.F, um, 0, 0), before = onFar && rr && Math.abs((Nw[1] !== 0 ? p0[0] - (rr.x0 + rr.x1) / 2 : p0[1] - (rr.y0 + rr.y1) / 2)) < GW.w / 2 + (u1 - u0) / 2;
        const zHang = Math.min(zs - 0.3, a.top - 1.2);
        if (bayKind && before) continue;
        if (bayKind) {
          // (in rhythm: the middle bay its sigil, then banners and shields by turns out from it)
          const k = bayKind(i), gold = hexRgb(Pr.gold).map(r5), su0 = a.u + Pr.w / 2, su1 = b.u - Pr.w / 2;
          if (k === 'sigil') wallSigil(out, w.F, um, su1 - su0, plan.kit.plinth.h + 0.8, zHang, trim, [0.06, 0.055, 0.06], gold);
          else if (k === 'banner' && RW.banners) wallBanner(out, w.F, um, su1 - su0, zHang, plan.kit.plinth.h, RW.banners, trim);
          else if (k === 'shield') wallShield(out, w.F, um, plan.kit.plinth.h + (zHang - plan.kit.plinth.h) * 0.62, trim, gold);
          continue;
        }
        if (RW.banners && !lesser && !before) wallBanner(out, w.F, um, u1 - u0, zHang, plan.kit.plinth.h, RW.banners, trim);
        continue;
      }
      // (an upper register of SEALED slots, a kit's `storeys.loculi`: the lower wall's own slot, closed with a slab and
      // out of reach; a lesser bay has fewer)
      if (St && St.loculi) { const Lc = St.loculi, rows = lesser ? Lc.lesser ?? 1 : Lc.tiers ?? 2, f = N.frame;
        for (let t = 0; t < rows; t++) { const zb = zs + St.string.h + Lc.rise + t * (N.h + N.gap);
          if (zb + N.h > a.top - 0.3) break;
          wallBox(out, w.F, um - wd / 2 - f, um + wd / 2 + f, zb - f, zb + N.h + f, N.out * 0.6, trim, 0.5);
          panel(out, at(w.F, um - wd / 2, N.out * 0.6 + 0.012, zb), w.F.U, wd, [0, 0, 1], N.h, w.F.N, { ...trim, group: 'stage:motif', tint: N.slab || trim.tint }, 0.5); } }
      const tiers = lesser ? Math.max(0, tiers0 - (N.rhythm.less ?? 1)) : tiers0;
      for (let t = 0; t < tiers; t++) {
        const zb = z0 + t * (nh + N.gap), zt = zb + N.h, F = w.F, f = N.frame, u0 = um - wd / 2, u1 = um + wd / 2;
        // the recess reads by its dark back; the frame stands proud of the wall around it
        const two = (i0) => { for (let q = i0; q < out.length; q++) out[q].doubleSided = true; };
        if (D) {
          const i0 = out.length, arch = round ? roundArch(u0, u1, zt, wd / 2, N.seg ?? 6) : null;
          holes.push({ F, poly: [[u0, zb], [u1, zb], [u1, zt], ...(arch ? arch.slice(1, -1).reverse().map((q) => [q.u, q.z]) : []), [u0, zt]] });
          panel(out, at(F, u0, -D, zb), F.U, wd, [0, 0, 1], N.h, F.N, back, 0.5);
          panel(out, at(F, u0, -D, zb), F.U, wd, F.N, D, [0, 0, 1], side, 0.5);                                  // its floor
          panel(out, at(F, u0, -D, zb), F.N, D, [0, 0, 1], N.h, F.U, side, 0.5);                                 // its sides
          panel(out, at(F, u1, -D, zb), F.N, D, [0, 0, 1], N.h, F.U.map((v) => -v), side, 0.5);
          if (!arch) panel(out, at(F, u0, -D, zt), F.U, wd, F.N, D, [0, 0, -1], side, 0.5);                      // its head, flat
          else for (let q = 0; q + 1 < arch.length; q++) { const A = arch[q], B = arch[q + 1], du = B.u - A.u, dz = B.z - A.z, L = Math.hypot(du, dz) || 1, nu = dz / L, nz = -du / L;
            const n3 = [r5(F.U[0] * nu), r5(F.U[1] * nu), r5(nz)];
            out.push({ corners: [at(F, A.u, -D, A.z), at(F, B.u, -D, B.z), at(F, B.u, 0, B.z), at(F, A.u, 0, A.z)].map(P), normal: n3, outNormal: n3, texture: side.key, textureLit: true,
              uv: [[0, 0], [r5(L / side.scale), 0], [r5(L / side.scale), r5(D / side.scale)], [0, r5(D / side.scale)]], tint: side.tint, group: side.group }); }
          two(i0);
        } else panel(out, at(F, u0, 0.012, zb), F.U, wd, [0, 0, 1], N.h, F.N, back, 0.5);
        wallBox(out, F, u0 - f, u1 + f, zb - f, zb, N.out, trim, 0.5);        // sill
        if (round) {
          // (its head cut in `seg` pieces, six where the card names none)
          archUnder(out, F, roundArch(u0, u1, zt, wd / 2, N.seg ?? 6), zt, back, D ? -D : 0.012);
          archRing(out, F, u0, u1, zt, wd / 2, N.seg ?? 6, f, N.out, trim);             // the archivolt
        } else wallBox(out, F, u0 - f, u1 + f, zt, zt + f, N.out, trim, 0.5);   // lintel
        wallBox(out, F, u0 - f, u0, zb, zt, N.out, trim, 0.5, true);          // jambs
        wallBox(out, F, u1, u1 + f, zb, zt, N.out, trim, 0.5, true);
        const sealed = !lesser && !clean && !!(N.sealed && hash3(n, t, 4407) < N.sealed), urn = !lesser && !clean && !(D && sealed) && hash3(n, t, 4401) < N.urns;
        if (anchors) anchors.push({ id: `niche-${anchors.filter((q) => q.kind === 'niche').length + 1}`, kind: 'niche', room: w.room, at: P(at(F, um, 0, zb)), N: P(F.N), width: r5(wd), height: r5(nh), tier: t, ...(order ? { bay: kind } : {}), ...(sealed ? { sealed } : {}), ...(urn ? { urn } : {}) });
        if (sealed) panel(out, at(F, D ? u0 : u0 + 0.04, D ? -0.04 : 0.03, D ? zb : zb + 0.03), F.U, D ? wd : wd - 0.08, [0, 0, 1], D ? N.h : N.h - 0.06, F.N, { ...trim, group: 'stage:motif', tint: N.slab || trim.tint }, 0.5);   // a slab closes it
        if ((n++, urn)) {
          const c = at(F, um + (hash3(n, t, 4403) - 0.5) * wd * 0.5, D ? -D * 0.45 : 0.18, zb);   // (in a cut niche it stands inside, on the niche's floor)
          for (let k = 0; k < 8; k++) {
            const a0 = (k / 8) * 2 * Math.PI, a1 = ((k + 1) / 8) * 2 * Math.PI, nrm = [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0].map(r5);
            const pt = (a, rr, z) => P([c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a), z]);
            out.push({ corners: [pt(a0, 0.09, zb), pt(a1, 0.09, zb), pt(a1, 0.12, zb + 0.18), pt(a0, 0.12, zb + 0.18)], normal: nrm, outNormal: nrm, tint: N.urn, group: 'stage:motif-urn', doubleSided: true });
            out.push({ corners: [pt(a0, 0.12, zb + 0.18), pt(a1, 0.12, zb + 0.18), pt(a1, 0.07, zb + 0.3), pt(a0, 0.07, zb + 0.3)], normal: nrm, outNormal: nrm, tint: N.urn, group: 'stage:motif-urn', doubleSided: true });
          }
        }
      }
    }
  }
  for (const [id, room] of Object.entries(plan.plot ?? {})) if (room.walls?.direction && !found.has(id)) {
    throw new Error(`stage: plot.${id}.walls.direction has no clear bay${room.walls.direction.bay ? ` ${room.walls.direction.bay}` : ''} on its ${room.walls.direction.side} wall`);
  }
  return out;
}

/** An ossuary accent: on ledges along the accent wall, rows of skulls between its piers, over its courses of bone ends. */
export function ossuaryRows(plan, pilasters, accent) {
  const O = plan.kit.dress.accent.skulls, pw = plan.kit.pilaster.w, out = [];
  const ledge = { key: null, scale: 1, tint: O.ledge, group: 'stage:accent-ledge' };
  const piers = pilasters.filter((p) => p.room === accent.room && p.F === accent.F).map((p) => p.u).sort((a, b) => a - b);
  const runs = piers.slice(0, -1).map((u, i) => [u + pw / 2 + 0.05, piers[i + 1] - pw / 2 - 0.05]).filter(([a, b]) => b - a > 0.6);
  O.rows.forEach((z, ri) => {
    for (const [a, b] of runs) {
      wallBox(out, accent.F, a, b, z - 0.06, z, O.r * 2.4, ledge, 0.5);
      const n = Math.floor((b - a) / O.gap);
      for (let k = 0; k < n; k++) {
        const u = a + (b - a - (n - 1) * O.gap) / 2 + k * O.gap, s = O.r * mix(0.9, 1.08, hash3(ri, k, 4501));
        skull(out, at(accent.F, u, O.r * 1.1, z), accent.F.N, s, O.tone, 'stage:accent-skull');
      }
    }
  });
  return out;
}

/**
 * IVY through the cracks: rooted in the joint above the plinth at the side of a bare bay (clear of its niche),
 * climbing in a ragged tongue; now and then a shorter tuft from a crack higher up. The ivy card hangs from its top
 * edge, so it is laid upside down: its mass at the root, its tips reaching up. `amount` 0–1: how much of the place it
 * has taken. Never on the accent wall (it breaks the repeat on its own terms).
 */
export function ivyGrowth(plan, pilasters, accent, amount, tint) {
  const N = plan.kit.dress.niches, pw = plan.kit.pilaster.w, out = [];
  if (!(amount > 0)) return out;
  let n = 0;
  for (const w of wallsOf(pilasters)) {
    if (accent && w.room === accent.room && w.F === accent.F) continue;
    for (let i = 0; i + 1 < w.ps.length; i++) {
      const a = w.ps[i], b = w.ps[i + 1];
      if (b.k !== a.k + 1 || doorIn(plan, w.F, a.u, b.u)) continue;
      const k = n++, um = (a.u + b.u) / 2, wd = Math.min(N.w, (b.u - a.u - pw) * 0.6), side = hash3(k, 1, 4601) < 0.5 ? -1 : 1;
      const s0 = side < 0 ? a.u + pw / 2 + 0.04 : um + wd / 2 + N.frame + 0.04, s1 = side < 0 ? um - wd / 2 - N.frame - 0.04 : b.u - pw / 2 - 0.04;
      if (s1 - s0 < 0.3) continue;
      if (hash3(k, 2, 4603) < amount * 0.75) {
        const wdt = Math.min(s1 - s0, mix(0.55, 1.1, hash3(k, 3, 4605))), h = Math.min(a.top - plan.kit.plinth.h - 0.3, mix(1.1, 3.4, hash3(k, 4, 4607)) * (0.6 + 0.4 * amount));
        const u = s0 + wdt / 2 + (s1 - s0 - wdt) * hash3(k, 5, 4609), z0 = plan.kit.plinth.h - 0.05;
        cardRaw(out, at(w.F, u, 0.03, z0 + h), w.F.U, [0, 0, -1], wdt, h, 'card:ivy', tint, 'stage:ivy');
      }
      if (hash3(k, 6, 4611) < amount * 0.3) {   // a tuft from a crack higher up
        const wdt = Math.min(s1 - s0, 0.5), h = mix(0.5, 0.9, hash3(k, 7, 4613)), z = mix(plan.kit.plinth.h + 1.2, a.top - 0.4, hash3(k, 8, 4615));
        if (z - h > plan.kit.plinth.h + 0.3) cardRaw(out, at(w.F, s0 + (s1 - s0) / 2, 0.03, z), w.F.U, [0, 0, -1], wdt, h, 'card:ivy', tint, 'stage:ivy');
      }
    }
  }
  return out;
}

/** THE AIR ABOVE, FURNISHED (a card's `above`, era/laws.js 'air-is-furnished'): what hangs in a tall room and what
 *  lights its height. A RING of candles on chains over the walk of every room tall enough for one (iron, turned; its
 *  candles lit, one baked light a ring, so the upper wall and the vault's ribs are lit from below); and one OPENING
 *  high in the wall behind the tomb, a slit of cold sky, its light falling as a pool on the tomb.
 *  → { faces, lights, pools } */
export function cryptAbove(plan, accent, site) {
  const A = plan.kit.dress.above, faces = [], lights = [], pools = [];
  if (!A) return { faces, lights, pools };
  const iron = (raw, fill) => { for (const { texture, textureLit, uv, tint, ...f } of raw) faces.push({ ...f, fill, group: 'stage:fixture' }); };
  const plain = { key: null, scale: 1, tint: [1, 1, 1] };
  if (A.ring) plan.rooms.forEach((r, ri) => {
    const R = A.ring, h = r.h, alongY = r.y1 - r.y0 >= r.x1 - r.x0, len = alongY ? r.y1 - r.y0 : r.x1 - r.x0;
    if (h < R.tall) return;
    const n = Math.max(1, Math.round(len / R.every)), z = Math.min(h - R.drop, R.z);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, c = alongY ? [(r.x0 + r.x1) / 2, r.y0 + len * t] : [r.x0 + len * t, (r.y0 + r.y1) / 2];
      // (never over the set piece: its own candles and its opening light it)
      if (site && site.room === r.id && Math.hypot(c[0] - site.at[0], c[1] - site.at[1]) < R.clear) continue;
      const band = []; lathe(band, c, [[R.r - 0.03, z], [R.r + 0.035, z], [R.r + 0.035, z + 0.06], [R.r - 0.03, z + 0.06], [R.r - 0.03, z]], 18, plain, 'stage:fixture'); iron(band, '#2a2420');
      const hub = []; lathe(hub, c, [[0.02, z + 0.5], [0.07, z + 0.56], [0.07, z + 0.64], [0.02, z + 0.7]], 8, plain, 'stage:fixture'); iron(hub, '#3a3028');
      for (let j = 0; j < R.candles; j++) {
        const a = (2 * Math.PI * (j + 0.5 * (ri % 2))) / R.candles, x = c[0] + Math.cos(a) * R.r, y = c[1] + Math.sin(a) * R.r, zc = z + 0.06, ch = 0.12 + 0.05 * hash3(ri * 7 + k, j, 4415);
        const cup = []; lathe(cup, [x, y], [[0.012, zc - 0.03], [0.05, zc], [0.05, zc + 0.012], [0.02, zc + 0.012]], 6, plain, 'stage:fixture'); iron(cup, '#3a3028');
        const wax = []; lathe(wax, [x, y], [[0.018, zc + 0.012], [0.018, zc + ch]], 6, plain, 'stage:candle'); for (const { texture, textureLit, uv, tint, ...f } of wax) faces.push({ ...f, fill: plan.kit.dress.candles.wax, group: 'stage:candle' });
        for (const [ax, ay] of [[1, 0], [0, 1]]) { const zb = zc + ch, nn = [ay, -ax, 0], q = (u, zz) => P([x + ax * u, y + ay * u, zz]);
          faces.push({ corners: [q(-0.02, zb), q(0.02, zb), q(0.005, zb + 0.08), q(-0.005, zb + 0.08)], fill: '#fff2c8', normal: nn, outNormal: nn, group: 'stage:candle', emissive: hexRgb(R.color), emissiveStrength: 3, glow: `0 0 5px 2px ${R.color}` }); }
        // (a spoke to the hub, and every other one a chain up into the dark: thin rods)
        const rod = (p0, p1, th) => { const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...d) || 1, u = Math.abs(d[2]) / L > 0.9 ? [1, 0, 0] : [0, 0, 1];
          const s1 = unit([d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]), s2 = unit([d[1] * s1[2] - d[2] * s1[1], d[2] * s1[0] - d[0] * s1[2], d[0] * s1[1] - d[1] * s1[0]]);
          for (const sd of [s1, s2]) faces.push({ corners: [[p0[0] - sd[0] * th, p0[1] - sd[1] * th, p0[2] - sd[2] * th], [p0[0] + sd[0] * th, p0[1] + sd[1] * th, p0[2] + sd[2] * th], [p1[0] + sd[0] * th, p1[1] + sd[1] * th, p1[2] + sd[2] * th], [p1[0] - sd[0] * th, p1[1] - sd[1] * th, p1[2] - sd[2] * th]].map(P), normal: sd.map(r5), outNormal: sd.map(r5), fill: '#2a2420', group: 'stage:fixture', doubleSided: true }); };
        rod([x, y, z + 0.03], [c[0], c[1], z + 0.6], 0.008);
        if (j % 2 === 0) rod([c[0], c[1], z + 0.68], [c[0], c[1], h - 0.3], 0.008);
      }
      lights.push({ at: P([c[0], c[1], z + 0.3]), n: [0, 0, 1], color: R.color, intensity: R.intensity, radius: R.radius, fixture: 'candle' });
    }
  });
  // SHORING ACROSS THE GALLERY (a card's `above.span`): where the rock is soft and the walls stand tall, logs are wedged
  // from wall to wall on the ledge, one every `every` metres of a room at least `tall`; a clay lamp hangs from each
  // on a cord, so the upper wall is lit from the thing that crosses it
  if (A.span) plan.rooms.forEach((r, ri) => {
    const Sp = A.span, K = plan.kit, h = r.h, alongY = r.y1 - r.y0 >= r.x1 - r.x0, len = alongY ? r.y1 - r.y0 : r.x1 - r.x0;
    if (h < Sp.tall) return;
    const z = K.storeys ? K.plinth.h + (h - K.cornice.h - K.plinth.h) * K.storeys.at + K.storeys.string.h + Sp.r : Math.min(h - 1.5, Sp.z ?? 4.5);
    const n = Math.max(1, Math.round(len / Sp.every)), wood = { key: null, scale: 1, tint: [1, 1, 1], group: 'stage:fixture' };
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n + (hash3(ri, k, 4421) - 0.5) * 0.06, c = alongY ? [(r.x0 + r.x1) / 2, r.y0 + len * t] : [r.x0 + len * t, (r.y0 + r.y1) / 2];
      if (site && site.room === r.id && Math.hypot(c[0] - site.at[0], c[1] - site.at[1]) < Sp.clear) continue;
      const tilt = (hash3(ri, k, 4423) - 0.5) * 0.12, a = alongY ? [r.x0, c[1], z - tilt] : [c[0], r.y0, z - tilt], b = alongY ? [r.x1, c[1], z + tilt] : [c[0], r.y1, z + tilt];
      const log = []; tubeAB(log, a, b, Sp.r, 8, wood); iron(log, k % 2 ? '#4a3a2a' : '#54432f');
      const zl = z - Sp.r - Sp.drop;
      const cord = []; tubeAB(cord, [c[0], c[1], z - Sp.r], [c[0], c[1], zl + 0.08], 0.006, 4, wood); iron(cord, '#2c241c');
      const bowl = []; lathe(bowl, c, [[0.0, zl], [0.07, zl], [0.11, zl + 0.04], [0.1, zl + 0.075], [0.05, zl + 0.085]], 8, plain, 'stage:fixture'); iron(bowl, '#9a5c3c');
      for (const [ax, ay] of [[1, 0], [0, 1]]) { const zb = zl + 0.085, nn = [ay, -ax, 0], q = (u, zz) => P([c[0] + ax * u, c[1] + ay * u, zz]);
        faces.push({ corners: [q(-0.03, zb), q(0.03, zb), q(0.006, zb + 0.12), q(-0.006, zb + 0.12)], fill: '#fff2c8', normal: nn, outNormal: nn, group: 'stage:candle', emissive: hexRgb(Sp.color), emissiveStrength: 3, glow: `0 0 5px 2px ${Sp.color}` }); }
      lights.push({ at: P([c[0], c[1], zl + 0.25]), n: [0, 0, 1], color: Sp.color, intensity: Sp.intensity, radius: Sp.radius, fixture: 'candle' });
    }
  });
  if (A.opening && accent && site && !(A.opening.tall && plan.rooms.find((q) => q.id === accent.room).h < A.opening.tall)) {
    const O = A.opening, F = accent.F, r = plan.rooms.find((q) => q.id === accent.room), top = r.h - plan.kit.cornice.h, um = F.len / 2, z0 = top - O.below - O.h;
    const q = (u, z) => P(at(F, u, 0.03, z)), n = P(F.N);
    faces.push({ corners: [q(um - O.w / 2, z0), q(um + O.w / 2, z0), q(um + O.w / 2, z0 + O.h), q(um - O.w / 2, z0 + O.h)], normal: n, outNormal: n, fill: O.sky, group: 'stage:glass', emissive: hexRgb(O.sky), emissiveStrength: 2.5, glow: `0 0 12px 5px ${O.sky}` });
    const trimT = plan.kit.tiles.trim, trim = { key: trimT.family ? `${trimT.family}-a` : trimT.key, scale: trimT.scale, tint: plan.kit.tint.trim, group: 'stage:motif' };
    wallBox(faces, F, um - O.w / 2 - 0.1, um + O.w / 2 + 0.1, z0 - 0.1, z0, 0.06, trim, 0.5);
    wallBox(faces, F, um - O.w / 2 - 0.1, um - O.w / 2, z0, z0 + O.h, 0.06, trim, 0.5, true);
    wallBox(faces, F, um + O.w / 2, um + O.w / 2 + 0.1, z0, z0 + O.h, 0.06, trim, 0.5, true);
    wallBox(faces, F, um - O.w / 2 - 0.1, um + O.w / 2 + 0.1, z0 + O.h, z0 + O.h + 0.1, 0.06, trim, 0.5);
    pools.push({ at: P([site.at[0], site.at[1], O.lift]), n: [0, 0, 1], color: O.color, intensity: O.intensity, radius: O.radius, fixture: 'pool' });
  }
  return { faces, lights, pools };
}

/** The accent's stone: larger, darker ashlar than the courses round it, named from its own numbers. */
// (bonded stone-brick where the card names no generator; a card may name its own, dressed ashlar)
const accentFamily = (A) => tileFamilyOf(A.stone.gen ? A.stone : { gen: 'stone-brick', ...A.stone });

/** The view the walk leads to: from the way into the last room, eye height, on the tomb. */
export function tombCamera(plan, corners) {
  const { r, entry } = lastRoom(plan), cx = corners.reduce((s, c) => s + c[0], 0) / 4, cy = corners.reduce((s, c) => s + c[1], 0) / 4;
  // stand in the way in, a little above the eye, a step to the side so the dais reads in three-quarter
  const dx = cx - entry[0], dy = cy - entry[1], L = Math.hypot(dx, dy) || 1, ex = entry[0] + (dx / L) * 0.4 - (dy / L) * 0.6, ey = entry[1] + (dy / L) * 0.4 + (dx / L) * 0.6;
  return { name: 'tomb', worldFraming: { cameraPosition: P([Math.min(r.x1 - 0.6, Math.max(r.x0 + 0.6, ex)), Math.min(r.y1 - 0.6, Math.max(r.y0 + 0.6, ey)), plan.kit.dress.camera?.z ?? 2.3]), lookAt: P([cx, cy, plan.kit.dress.camera?.at ?? 0.45]), horizontalFov: 80, pictureCenter: [560, 390] } };
}

// a coffin is cut from the kit's own dressed stone (its trim), not the tomb's marble
const coffinStone = (plan) => { const t = plan.kit.tiles.trim; return { key: t.family ? `${t.family}-a` : t.key, scale: t.scale || 1.5, tint: plan.kit.tint.trim }; };

/** Everything the crypt adds, in the shape the stage composes (see naveDress). */
export function cryptDress(plan, geom) {
  const D = plan.kit.dress, tomb = cryptTomb(plan), candles = cryptCandles(plan, tomb.corners), pil = geom.pilasters || [];
  const tc = [tomb.corners.reduce((s, c) => s + c[0], 0) / 4, tomb.corners.reduce((s, c) => s + c[1], 0) / 4];
  const accent = accentWall(plan, pil, tc), fam = accentFamily(D.accent);
  // the accent wall's courses re-cut in its own stone: the shell's wall faces on that plane are replaced, variant kept
  const onAccent = (f) => accent && f.group === 'stage:wall' && f.normal[0] === accent.F.N[0] && f.normal[1] === accent.F.N[1]
    && f.corners.every((c) => Math.abs((c[0] - accent.F.o[0]) * accent.F.N[0] + (c[1] - accent.F.o[1]) * accent.F.N[1]) < 0.02);
  const k = D.accent.repeat || 1, uv = (f) => (k === 1 ? f.uv : f.uv.map(([u, v]) => [r5(u * k), r5(v * k)]));
  const accentFaces = accent ? geom.faces.filter(onAccent).map((f) => ({ ...f, texture: `${fam}-${(f.texture || 'x-a').slice(-1)}`, uv: uv(f), tint: D.accent.tint, group: 'stage:accent' })) : [];
  const keepClear = [{ x: tc[0], y: tc[1], r: Math.hypot(D.tomb.dais.w, D.tomb.dais.d) / 2 + 0.6 }];
  // what the dressing places, by name (anchors.js): the set piece and its lid, the accent wall, every niche and thing
  const anchors = [
    { id: 'set-piece', kind: 'set-piece', form: tomb.form, room: tomb.room, at: tomb.at, solid: true },
    { id: 'set-piece-lid', kind: 'part', of: 'set-piece', name: 'lid', room: tomb.room, at: tomb.at, solid: true },
    ...(accent ? [{ id: 'accent-wall', kind: 'accent-wall', room: accent.room, at: P(at(accent.F, accent.F.len / 2, 0, 0)), N: P(accent.F.N), length: r5(accent.F.len), ...(D.accent.skulls ? { form: 'ossuary' } : {}) }] : []),
  ];
  const holes = [], featureCandles = [], wetWalls = [], burialWalls = [];
  const niches = cryptNiches(plan, pil, accent, anchors, holes, featureCandles, wetWalls, burialWalls);
  const ledges = cryptCandles(plan, featureCandles.filter((p) => !p.asset));
  for (const { at } of featureCandles.filter((p) => p.asset)) {
    const C = { ...D.candles, color: '#ffcb8d', h: [0.18, 0.24], intensity: 2.15, radius: 6.2 };
    const lamp = cryptCandles({ ...plan, kit: { ...plan.kit, dress: { ...D, candles: C } } }, [at]);
    ledges.faces.push(...lamp.faces.map((f) => ({ ...f, group: 'stage:burial-candle' })));
    ledges.lights.push(...lamp.lights);
  }
  const covers = (p, depth) => burialWalls.some((R) => burialContains(R, p, depth));
  const replace = (faces) => burialWalls.length ? faces.filter((f) =>
    !['stage:pillar', 'stage:pilaster', 'stage:plinth', 'stage:trim'].includes(f.group) || !f.corners.every((p) => covers(p))) : faces;
  const above = cryptAbove(plan, accent, D.above ? tombSite(plan) : null);
  const faces = [...tomb.faces, ...above.faces.filter((f) => f.tint), ...tideStain(carveFaces(accentFaces, holes, { groups: ['stage:accent'] }), wetWalls), ...(accent && D.accent.skulls ? ossuaryRows(plan, pil, accent) : []), ...niches, ...cryptCobwebs(plan, pil), ...(D.ivy && D.ivy.amount > 0 ? ivyGrowth(plan, pil, accent, D.ivy.amount, D.ivy.tint) : []), ...cornerThings(plan, pil, { stone: coffinStone(plan), ...D.props, ...(plan.skandart ? { leave: SKANDART_LAYS } : {}) }, keepClear, anchors)];
  return {
    cameras: [tombCamera(plan, tomb.corners)],
    faces, anchors,
    blends: (faces) => blendsByCause(plan, faces, D.moss, D.grime, D.earth),
    after: [...candles.faces, ...ledges.faces, ...above.faces.filter((f) => !f.tint)], pools: above.pools, lights: [...candles.lights, ...ledges.lights, ...above.lights], cut: onAccent, carve: holes, ...((wetWalls.length || burialWalls.length) ? { gradeWalls: (faces) => tideStain(replace(faces), wetWalls) } : {}),
    ...(burialWalls.length ? { allowSeat: (l) => !covers(l.at, 0.85) } : {}), shadowSkip: () => false,
  };
}
