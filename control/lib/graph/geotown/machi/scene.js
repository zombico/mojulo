/**
 * THE MACHI, BUILT — a geotown that names `plan: 'machi'` (geotown/scene.js hands it here): its map (design.js) stood on
 * the cube's land at its hour. Only what the map needs is drawn, each surface once:
 *
 *   lane      the shared lane in cells along it on the streets' ground, a stone gutter sunk at each edge; the road on
 *             through the fields, the roji back between the lots
 *   lots      each lot a level pad at its front: its open ground (a townhouse's court and garden, a house's garden, its
 *             gravel strip and its car's stall) laid on it, a stone face down from its edges to the land round it
 *   buildings each lot's building (build.js) in its lot's frame on its pad: a townhouse to the lane, a free-standing house
 *             in its walls
 *   shrine    its precinct's gravel and its approach, its torii at the lane's end, its stone lanterns, its hall, its grove
 *   fields    each paddy level within its bunds, terraced on the land; a bamboo grove at the fields' far corners
 *   wires     concrete poles along the lane, their wires sagging on from pole to pole (none where `wires: false`)
 *   green     the gardens' trees, the shrine's grove and its approach's cherries, the bamboo: grown variants stamped as
 *             repeats, each held to its room among the buildings
 *
 *   assembleMachiScene(m, ctx) → the payload: faces, repeats, colliders, anchors, cameras, sky, the walk and its route
 *     (up the lane to the shrine), and `geotown`: the plan, the ledger, the laws, the counts
 *
 * Metres, the design's frame (x east, y north, z up). Pure; seeded dice only.
 */
import { designMachi } from './design.js';
import { machiyaOf, ieOf, hallOf, toriiAt, toroAt, poleAt } from './build.js';
import { readGeocube, geocubeReadout } from '../../era/geocube.js';
import { readPaint, cubeLookSpec, lookLight, hourSky } from '../../city/plan/look.js';
import { shadeHex, hexToRgb, rgbToHex } from '../../polygonizer/vexar.js';
import { dressTownFace } from '../../era/town-dress.js';
import { plantPool, plantRepeats } from '../../vegetation/pool.js';
import { SPECIES } from '../../vegetation/species.js';
import { streamOf } from '../../city/plan/dice.js';
import { townFleet, pickCar, parkCar, carRepeats, CAR_PAINT_HEX } from '../cars.js';

const r5 = (v) => Math.round(v * 1e5) / 1e5 + 0;
const P3 = (p) => p.map(r5);
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const newell = (c) => { const n = [0, 0, 0]; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return unit(n); };
const mix = (a, b, t) => rgbToHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t));
const area = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
/** A rect less a rect: what is left of it, as up to four rects. */
const less = (r, c) => {
  const [x0, y0, x1, y1] = r, [a0, b0, a1, b1] = [Math.max(c[0], x0), Math.max(c[1], y0), Math.min(c[2], x1), Math.min(c[3], y1)];
  if (a0 >= a1 || b0 >= b1) return [r];
  return [[x0, y0, x1, b0], [x0, b1, x1, y1], [x0, b0, a0, b1], [a1, b0, x1, b1]].filter((q) => area(q) > 1e-6);
};

// a machi's faces at most: a law, advice (a building's own budget times its buildings, and its ground's)
export const MACHI_BUILDING_FACES = 700, MACHI_GROUND_FACES = 9000;
const TREE_FACES = 300000, TREE_EYE = 0.05, TREE_RAISE = 0.35, TREE_LEAST = 3.5, TREE_GAP = 0.5;
// the lane's cells (m) and how far down a lot's stone face runs from its pad
const CELL = 4, SKIRT = 1.6;
const TOWN_HAZE = 0.45;
const no = (msg) => { throw new Error(`geotown (machi): ${msg}`); };

/** The dressed tiles a machi lays (each a generated tile, its colours its own), by face group. */
function finishesOf(Rg) {
  const t = (params, metres, as, seed) => ({ spec: { gen: 'dressed', grit: 0.25, spall: 0.2, pit: 0.12, ...params, seed }, metres, [as]: true });
  return {
    'geotown:roof': t({ cut: 'tile', stone: [92, 96, 103], mortar: [58, 60, 64], rows: 11, cols: 10 }, 2.2, 'roof', 171),
    'geotown:timber': t({ cut: 'boards', stone: [74, 54, 41], mortar: [38, 28, 22], cols: 10 }, 2, 'wall', 173),
    'geotown:plaster': t({ cut: 'stucco', stone: [226, 220, 206], mortar: [176, 168, 152], render: [234, 228, 214], grit: 0.05, spall: 0, pit: 0.02 }, 3, 'wall', 175),
    'geotown:lane': t({ cut: 'gravel', face: 'floor', stone: [158, 144, 122], mortar: [128, 114, 94], vary: 22 }, 1.6, 'floor', 177),
    'geotown:gutter': t({ cut: 'setts', face: 'floor', stone: [104, 102, 98], mortar: [70, 68, 64], rows: 6, cols: 4, vary: 20 }, 1, 'floor', 179),
    'geotown:roji': t({ face: 'floor', stone: [160, 154, 142], mortar: [104, 98, 88], rows: 3, cols: 2, tool: 'none' }, 1.6, 'floor', 181),
    'geotown:sando': t({ face: 'floor', stone: [170, 166, 156], mortar: [110, 104, 96], rows: 3, cols: 2, tool: 'none' }, 1.8, 'floor', 183),
    'geotown:road': t({ cut: 'asphalt', face: 'floor', stone: [72, 72, 74], mortar: [60, 60, 62], vary: 8 }, 4, 'floor', 185),
    ...Object.fromEntries(['court', 'gap', 'stall', 'precinct'].map((g, i) => [`geotown:${g}`, t({ cut: 'gravel', face: 'floor', stone: [176, 170, 158], mortar: [130, 124, 112], vary: 16 }, 1, 'floor', 187 + i)])),
  };
}

export function assembleMachiScene(m, ctx = {}) {
  if (m.cube === undefined || m.cube === null) no('cube is a preset id or a document');
  const cube = readGeocube(m.cube), seed = m.seed ?? 1, d = designMachi(m.geotown ?? {}, { seed, ...(ctx.field ? { field: ctx.field } : {}) });
  const Rg = d.region, C = Rg.paint, { S, N } = d.land, ln = d.lane, gut = Math.min(ln.gutter, ln.width / 4);
  // ── the light: the cube's at its hour, under its clouds (city/plan/look.js: as it lights a geotown) ──
  const paint = readPaint({ geocube: m.cube, amount: 1, ...(m.hour !== undefined ? { hour: m.hour } : {}), ...(m.clouds !== undefined ? { clouds: m.clouds } : {}) });
  const spec = cubeLookSpec(paint), lit = lookLight(spec, paint), LIGHT = lit.light, sun = LIGHT.toLight, air = spec.air ?? spec.ref.air;
  const CC = cube.colour, faces = [], colliders = [], anchors = [], finish = finishesOf(Rg);
  const col = {
    garden: mix(CC.grass, '#7d7a5c', 0.55), court: '#aaa397', gap: '#aaa397', stall: '#a39c90', precinct: '#b2ab9e', skirt: mix('#8e887c', CC.stone, 0.3),
    water: mix(C.water, CC.sky ?? C.water, 0.15), rice: C.rice, bund: mix(C.earth, CC.grass, 0.45), grove: mix(CC.foliage, C.earth, 0.3), lane: '#9d968a', gutter: '#6e6b66', road: '#4d5055', roji: '#a8a194', sando: '#b4afa4',
  };
  // a face, wound to `want` (else up), shaded by the cube's light, its finish laid where its group has one
  const put = (corners, group, hex, want = null) => {
    let c = corners, n = newell(c);
    if (want && n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { c = c.slice().reverse(); n = n.map((x) => -x); }
    if (!want && n[2] < 0) { c = c.slice().reverse(); n = n.map((x) => -x); }
    const fill = shadeHex(hex, n, LIGHT), F0 = { corners: c.map(P3), normal: P3(n), outNormal: P3(n), group, fill, cornerFills: c.map(() => fill) }, E = finish[group];
    faces.push(E && (E.roof ? n[2] > 0.2 : E.floor ? Math.abs(n[2]) > 0.7 : Math.abs(n[2]) < 0.3) ? dressTownFace(F0, group, finish) : F0);
  };
  const flat = (r, z, group, hex) => put([[r[0], r[1], z], [r[2], r[1], z], [r[2], r[3], z], [r[0], r[3], z]], group, hex);
  const draped = (r, along, group, hex, dz = 0) => {
    const [x0, y0, x1, y1] = r, n = Math.max(1, Math.ceil((along === 'x' ? x1 - x0 : y1 - y0) / CELL));
    for (let i = 0; i < n; i++) {
      const a = along === 'x' ? [x0 + ((x1 - x0) * i) / n, y0, x0 + ((x1 - x0) * (i + 1)) / n, y1] : [x0, y0 + ((y1 - y0) * i) / n, x1, y0 + ((y1 - y0) * (i + 1)) / n];
      put([[a[0], a[1], S(a[0], a[1]) + dz], [a[2], a[1], S(a[2], a[1]) + dz], [a[2], a[3], S(a[2], a[3]) + dz], [a[0], a[3], S(a[0], a[3]) + dz]], group, hex);
    }
  };
  // ── the lane: its middle on the streets' ground, a gutter sunk each edge, the gutter's walls ──
  const [lx0, , lx1] = ln.rect, nL = Math.max(1, Math.ceil((lx1 - lx0) / CELL));
  for (let i = 0; i < nL; i++) {
    const xa = lx0 + ((lx1 - lx0) * i) / nL, xb = lx0 + ((lx1 - lx0) * (i + 1)) / nL;
    const at = (x, y, dz = 0) => [x, y, S(x, y) + dz];
    put([at(xa, ln.y0 + gut), at(xb, ln.y0 + gut), at(xb, ln.y1 - gut), at(xa, ln.y1 - gut)], 'geotown:lane', col.lane);
    for (const [g0, g1, inner] of [[ln.y0, ln.y0 + gut, ln.y0 + gut], [ln.y1 - gut, ln.y1, ln.y1 - gut]]) {
      put([at(xa, g0, -ln.drop), at(xb, g0, -ln.drop), at(xb, g1, -ln.drop), at(xa, g1, -ln.drop)], 'geotown:gutter', col.gutter);
      const s = inner === g1 ? -1 : 1;
      put([at(xa, inner, -ln.drop), at(xb, inner, -ln.drop), at(xb, inner), at(xa, inner)], 'geotown:gutter', col.gutter, [0, s, 0]);
      const outer = inner === g1 ? g0 : g1;
      put([at(xa, outer, -ln.drop), at(xb, outer, -ln.drop), at(xb, outer), at(xa, outer)], 'geotown:gutter', col.gutter, [0, -s, 0]);
    }
  }
  draped(d.road.rect, 'x', 'geotown:road', col.road);
  if (d.east) draped(d.east.rect, 'x', 'geotown:road', col.road);
  for (const r of d.roji) draped(r.rect, 'y', 'geotown:roji', col.roji, 0.02);
  // ── the lots: each its pad, its open ground, its stone faces, its building ──
  const Wd = (pl, u, v, z) => [pl.A[0] + pl.ex[0] * u + pl.ey[0] * v, pl.A[1] + pl.ex[1] * u + pl.ey[1] * v, pl.pad + z];
  const outW = (pl, o) => [pl.ex[0] * o[0] + pl.ey[0] * o[1], pl.ex[1] * o[0] + pl.ey[1] * o[1], o[2]];
  const rectW = (pl, [u0, v0, u1, v1]) => { const a = Wd(pl, u0, v0, 0), b = Wd(pl, u1, v1, 0); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
  const items = {}, grow = (sp, x, y, z, h) => (items[sp] ||= []).push({ x: r5(x), y: r5(y), z0: r5(z), height: r5(h) });
  const fleet = townFleet(Rg.cars), carsAt = [];
  let shops = 0, kura = 0, built = 0;
  for (const pl of d.lots) {
    const R = streamOf(seed, 'machi-build', pl.id), P = pl.plan;
    const ground = pl.type === 'machiya'
      ? [[P.court, 'court'], ...less(P.garden, P.kura ?? [0, 0, 0, 0]).map((r) => [r, 'garden'])]
      : [[P.stall, 'stall'], ...less(P.ring, P.body).map((r) => [r, 'gap']), ...less([0, 0, pl.w, pl.d], P.ring).flatMap((r) => less(r, P.stall)).map((r) => [r, 'garden'])];
    for (const [r, g] of ground) flat(rectW(pl, r), pl.pad + 0.01, `geotown:${g}`, col[g]);
    // its stone faces: down from its pad at its sides and back to the land, at its front to the gutter
    const corners = [[0, 0], [pl.w, 0], [pl.w, pl.d], [0, pl.d]];
    for (let k = 0; k < 4; k++) {
      const [u0, v0] = corners[k], [u1, v1] = corners[(k + 1) % 4], a = Wd(pl, u0, v0, 0), b = Wd(pl, u1, v1, 0);
      const lo = k === 0 ? Math.min(S(a[0], a[1]), S(b[0], b[1])) - ln.drop : pl.pad - SKIRT, o = outW(pl, [[0, -1], [1, 0], [0, 1], [-1, 0]][k].concat(0));
      if (pl.pad - lo > 0.01) put([[a[0], a[1], lo], [b[0], b[1], lo], [b[0], b[1], pl.pad], [a[0], a[1], pl.pad]], 'geotown:skirt', col.skirt, o);
    }
    // its building, turned into the world on its pad
    const B = pl.type === 'machiya' ? machiyaOf(pl, Rg, R) : ieOf(pl, Rg, R);
    for (const f of B.faces) put(f.c.map(([u, v, z]) => Wd(pl, u, v, z)), `geotown:${f.role}`, f.hex, outW(pl, f.out));
    for (const [u0, v0, u1, v1, top] of B.boxes) { const q = rectW(pl, [u0, v0, u1, v1]); colliders.push({ min: P3([q[0], q[1], pl.pad]), max: P3([q[2], q[3], pl.pad + top]), of: `${pl.id}:house` }); }
    const door = Wd(pl, B.door[0], B.door[1], 0), q = rectW(pl, [0, 0, pl.w, pl.d]);
    anchors.push({ id: `house-${pl.id}`, kind: 'house', use: pl.shop ? 'shop' : 'dwelling', row: pl.type, at: P3(door), N: P3([-pl.ey[0], -pl.ey[1], 0]), floor: r5(pl.pad), box: { min: P3([q[0], q[1], pl.pad]), max: P3([q[2], q[3], pl.pad + B.top]) } });
    built++; if (pl.shop) shops++; if (P.kura) kura++;
    // its garden's tree (a townhouse's in its garden clear of its storehouse; a house's one or two), its car in its stall
    const Rt = streamOf(seed, 'machi-trees', pl.id), sp = () => Rg.trees.garden[Math.floor(Rt() * Rg.trees.garden.length)];
    if (pl.type === 'machiya') {
      const [, g0, , g1] = P.garden, gd = g1 - g0;
      if (gd >= 3.5 && Rt() < 0.7) { const ku = P.kura ? (P.kura[0] + P.kura[2]) / 2 : null, u = ku === null ? pl.w * (0.3 + 0.4 * Rt()) : ku > pl.w / 2 ? pl.w * 0.28 : pl.w * 0.72, v = P.kura ? (g0 + P.kura[1]) / 2 : g0 + gd * 0.5, p = Wd(pl, u, v, 0); grow(sp(), p[0], p[1], pl.pad, 4 + 4 * Rt()); }
    } else {
      const gr = less([0, 0, pl.w, pl.d], P.ring).flatMap((r) => less(r, P.stall)).sort((a, b) => area(b) - area(a))[0];
      if (gr) { const p = Wd(pl, (gr[0] + gr[2]) / 2, (gr[1] + gr[3]) / 2, 0); grow(sp(), p[0], p[1], pl.pad, 5 + 4 * Rt()); }
      const s = P.stall, c = Wd(pl, (s[0] + s[2]) / 2, (s[1] + s[3]) / 2, 0);
      parkCar(carsAt, { x: c[0], y: c[1], z: pl.pad + 0.01, heading: Math.atan2(-pl.ey[0], pl.ey[1]), paint: CAR_PAINT_HEX[Math.floor(Rt() * CAR_PAINT_HEX.length)], model: pickCar(fleet, streamOf(seed, 'cars', pl.id)) });
    }
  }
  // ── the shrine: its precinct, its approach, its torii, its lanterns, its hall, its grove ──
  if (d.shrine) {
    const Sh = d.shrine, z = Sh.pad, [x0, y0, x1, y1] = Sh.rect;
    flat(Sh.rect, z, 'geotown:precinct', col.precinct);
    flat(Sh.sando, z + 0.03, 'geotown:sando', col.sando);
    const sk = [[x0, y0, x1, y0, [0, -1, 0]], [x1, y0, x1, y1, [1, 0, 0]], [x1, y1, x0, y1, [0, 1, 0]], [x0, y1, x0, y0, [-1, 0, 0]]];
    for (const [ax, ay, bx, by, o] of sk) put([[ax, ay, z - SKIRT], [bx, by, z - SKIRT], [bx, by, z], [ax, ay, z]], 'geotown:skirt', col.skirt, o);
    // (where the lane meets the precinct, the step between them)
    put([[x0, ln.y0, Math.min(z, S(x0, ln.y0)) - ln.drop], [x0, ln.y1, Math.min(z, S(x0, ln.y1)) - ln.drop], [x0, ln.y1, z], [x0, ln.y0, z]], 'geotown:skirt', col.skirt, [-1, 0, 0]);
    const tor = toriiAt(Sh.torii[0], Sh.torii[1], z, Rg);
    for (const f of tor) put(f.c, `geotown:${f.role}`, f.hex, f.out);
    for (const s of [-1, 1]) colliders.push({ min: P3([Sh.torii[0] - 0.21, Sh.torii[1] + s * 2.1 - 0.21, z]), max: P3([Sh.torii[0] + 0.21, Sh.torii[1] + s * 2.1 + 0.21, z + 4.7]), of: 'shrine:torii' });
    for (const s of [-1, 1]) for (const f of toroAt(Sh.toro[0], Sh.toro[1] + s * 2.9, z, C.stone, C.recess)) put(f.c, `geotown:${f.role}`, f.hex, f.out);
    // its hall facing west down the approach: its frame's front −v turned to −x
    const [hx0, hy0, hx1, hy1] = Sh.hall, H = hallOf(hy1 - hy0, hx1 - hx0, Rg), hp = { A: [hx0, hy1], ex: [0, -1], ey: [1, 0], pad: z };
    for (const f of H.faces) put(f.c.map(([u, v, zz]) => Wd(hp, u, v, zz)), `geotown:${f.role}`, f.hex, outW(hp, f.out));
    colliders.push({ min: P3([hx0, hy0, z]), max: P3([hx1, hy1, z + H.top]), of: 'shrine:hall' });
    anchors.push({ id: 'shrine', kind: 'shrine', use: 'shrine', at: P3([hx0 - 1.4, (hy0 + hy1) / 2, z]), N: [-1, 0, 0], floor: r5(z), box: { min: P3([hx0, hy0, z]), max: P3([hx1, hy1, z + H.top]) } });
    // its grove round its edges (its tall conifers), clear of its approach's mouth; its approach's cherries
    const Rs = streamOf(seed, 'machi-trees', 'shrine'), ring = [];
    for (let x = x0 + 3; x <= x1 - 3; x += 6.5) ring.push([x, y0 + 3], [x, y1 - 3]);
    for (let y = y0 + 9.5; y <= y1 - 9.5; y += 6.5) ring.push([x1 - 3, y]);
    for (let y = y0 + 9.5; y <= y1 - 9.5; y += 6.5) if (Math.abs(y - ln.yc) > ln.width / 2 + 3) ring.push([x0 + 3, y]);
    for (const [x, y] of ring) grow(Rg.trees.shrine[Math.floor(Rs() * Rg.trees.shrine.length)], x + (Rs() - 0.5) * 1.6, y + (Rs() - 0.5) * 1.6, z, 16 + 9 * Rs());
    for (const s of [-1, 1]) for (const f of [0.28, 0.62]) grow(Rg.trees.sando[0], x0 + (Sh.hall[0] - x0) * f, ln.yc + s * 4.6, z, 6 + 2 * Rs());
  }
  // ── the fields: each paddy level within its bunds; the groves at the fields' far corners ──
  const bh = Rg.paddy.bund / 2, rise = Rg.paddy.rise;
  for (const p of d.paddies) {
    const [x0, y0, x1, y1] = p.rect, z = p.level;
    if (p.kind === 'grove') {
      flat(p.rect, z, 'geotown:grove', col.grove);
      const Rb = streamOf(seed, 'machi-trees', p.id);
      for (let x = x0 + 2; x < x1 - 1; x += 3.2) for (let y = y0 + 2; y < y1 - 1; y += 3.2) if (Rb() < 0.7) grow(Rg.trees.grove[0], x + (Rb() - 0.5) * 1.8, y + (Rb() - 0.5) * 1.8, N(x, y), 10 + 6 * Rb());
      continue;
    }
    const In = [x0 + bh, y0 + bh, x1 - bh, y1 - bh];
    // (each paddy its own stand of rice: some still more water than leaf, some grown over)
    flat(In, z, 'geotown:paddy', mix(col.water, col.rice, 0.35 + 0.45 * streamOf(seed, 'machi-paddy', p.id)()));
    for (const r of less(p.rect, In)) flat(r, z + rise, 'geotown:bund', col.bund);
    const inner = [[In[0], In[1], In[2], In[1], [0, 1, 0]], [In[2], In[1], In[2], In[3], [-1, 0, 0]], [In[2], In[3], In[0], In[3], [0, -1, 0]], [In[0], In[3], In[0], In[1], [1, 0, 0]]];
    const outer = [[x0, y0, x1, y0, [0, -1, 0]], [x1, y0, x1, y1, [1, 0, 0]], [x1, y1, x0, y1, [0, 1, 0]], [x0, y1, x0, y0, [-1, 0, 0]]];
    for (const [ax, ay, bx, by, o] of inner) put([[ax, ay, z], [bx, by, z], [bx, by, z + rise], [ax, ay, z + rise]], 'geotown:bund', col.bund, o);
    for (const [ax, ay, bx, by, o] of outer) put([[ax, ay, z - SKIRT], [bx, by, z - SKIRT], [bx, by, z + rise], [ax, ay, z + rise]], 'geotown:bund', col.bund, o);
  }
  // ── the wires: concrete poles along the lane's north edge, their wires sagging on from pole to pole ──
  let poles = 0;
  if (d.spec.wires) {
    const py = ln.y1 - gut - 0.3, run = [];
    for (let x = lx0 + 6, k = 0; x <= Math.min(lx1, d.frame.X1) - 4; x += 30, k++) {
      const z = S(x, py), P = poleAt(x, py, z, Rg, { can: k % 3 === 1 });
      for (const f of P.faces) put(f.c, `geotown:${f.role}`, f.hex, f.out);
      colliders.push({ min: P3([x - 0.15, py - 0.15, z]), max: P3([x + 0.15, py + 0.15, z + 10]), of: `pole:${k}` });
      run.push(P.wires); poles++;
    }
    for (let i = 0; i + 1 < run.length; i++) for (let k = 0; k < run[i].length; k++) {
      const a = run[i][k], b = run[i + 1][k], mz = (a[2] + b[2]) / 2 - 0.45, mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, mz];
      for (const [u, v] of [[a, mm], [mm, b]]) put([[...u], [...v], [v[0], v[1], v[2] + 0.035], [u[0], u[1], u[2] + 0.035]], 'geotown:wire', C.wire, [0, -1, 0]);
    }
  }
  // ── the cameras ──
  const cam = (name, from, to, fov) => ({ name, worldFraming: { cameraPosition: P3(from), lookAt: P3(to), horizontalFov: fov } });
  const X0 = d.frame.X0, X1 = d.frame.X1, Lx = X1 - X0, yc = ln.yc, sz = (x, y = yc) => S(x, y);
  const zMean = (S(X0, yc) + S(X1, yc)) / 2, span = Math.max(d.frame.W, d.frame.D), cameras = [];
  cameras.push(cam('street', [X0 + 16, yc - 0.6, sz(X0 + 16) + 1.6], [X0 + 70, yc + 0.3, sz(X0 + 70) + 2.6], 62));
  if (d.shrine) cameras.push(cam('torii', [X1 - 22, yc + 1.0, sz(X1 - 22) + 1.6], [X1 + 6, yc, d.shrine.pad + 4.2], 58));
  cameras.push(cam('roofs', [X0 + Lx * 0.25, yc - 1, sz(X0 + Lx * 0.25) + 15], [X0 + Lx * 0.62, yc, sz(X0 + Lx * 0.62) + 3], 62));
  const by = d.rows[0].y0 - 26;
  cameras.push(cam('backs', [X0 + Lx * 0.35, by, N(X0 + Lx * 0.35, by) + 6], [X0 + Lx * 0.5, d.rows[0].y1 - 6, sz(X0 + Lx * 0.5) + 3], 62));
  cameras.push(cam('aerial', [X0 - 0.12 * d.frame.W, -0.3 * d.frame.D, zMean + 0.5 * span], [X0 + Lx * 0.55, d.frame.D * 0.5, zMean], 55));
  const eye = cameras[0].worldFraming.cameraPosition;
  // ── the trees, each held to its room among the buildings, grown and stamped at the detail the views see them at ──
  const repeats = [], textures = {}, eyes = cameras.map(({ worldFraming: wf }) => ({ pos: wf.cameraPosition, focalPx: (TREE_EYE * 1280) / (2 * Math.tan((wf.horizontalFov * Math.PI) / 360)) }));
  const prints = colliders.filter((c) => c.of.endsWith(':house') || c.of.startsWith('shrine:')).map((c) => [c.min[0], c.min[1], c.max[0], c.max[1]]);
  const roomAt = (x, y) => prints.reduce((a, [x0, y0, x1, y1]) => Math.min(a, Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1))), Infinity);
  const kept = {}, pools = {};
  let crowded = 0, treeFaces = 0;
  for (const sp of Object.keys(items).sort()) {
    const pool = plantPool({ species: sp, variants: 2, seed: `machi::${sp}`, light: LIGHT, maxLevel: 'L2', group: `geotown:tree-${sp}`, clear: TREE_RAISE });
    const reach = Math.max(0.15, ...pool.variants.map((v) => { const Tt = v.levels?.L1 ?? []; let r = 0, h = 0; for (const f of Tt) for (const c of f.corners) { r = Math.max(r, Math.hypot(c[0], c[1])); h = Math.max(h, c[2]); } return h > 0 ? r / h : 0.5; }));
    pools[sp] = pool; kept[sp] = [];
    for (const it of items[sp]) {
      const h = Math.min(it.height, SPECIES[sp].heights[1], (roomAt(it.x, it.y) - TREE_GAP) / reach);
      if (h < TREE_LEAST) { crowded++; continue; }
      kept[sp].push({ ...it, height: r5(h) });
    }
  }
  const all = Object.values(kept).reduce((a, l) => a + l.length, 0) || 1;
  for (const sp of Object.keys(kept).sort()) {
    if (!kept[sp].length) continue;
    const placed = plantRepeats(pools[sp], kept[sp], { eyes, level: 'L2', budget: Math.round((TREE_FACES * kept[sp].length) / all), sink: 0.05 });
    treeFaces += placed.stats.drawnFaces; repeats.push(...placed.repeats); Object.assign(textures, pools[sp].textures || {});
  }
  repeats.push(...carRepeats(carsAt, { group: 'geotown:car' }));
  // ── the route: up the lane's middle from the town's west end, through the torii, up the approach to the hall ──
  const route = [];
  for (let x = X0; x <= X1; x += 2) route.push(P3([x, yc, S(x, yc)]));
  if (d.shrine) for (let x = X1 + 2; x <= d.shrine.hall[0] - 2; x += 2) route.push(P3([x, yc, d.shrine.pad]));
  // ── the scene's laws: the faces' budget ──
  const budget = MACHI_BUILDING_FACES * built + MACHI_GROUND_FACES;
  const laws = [...d.laws, { law: 'faces', ok: faces.length <= budget, value: `${faces.length} faces (budget ${budget}); trees ${treeFaces} faces as repeats`, want: 'only what the map needs is drawn' }];
  const night = lit.night, bg = night ? air.fog.color : rgbToHex(air.dome.horizon);
  const counts = { lots: d.lots.length, townhouses: d.lots.filter((p) => p.type === 'machiya').length, houses: d.lots.filter((p) => p.type === 'ie').length, shops, kura, roji: d.roji.length, paddies: d.paddies.filter((p) => p.kind !== 'grove').length, groves: d.paddies.filter((p) => p.kind === 'grove').length, poles, cars: carsAt.length, trees: Object.values(kept).reduce((a, l) => a + l.length, 0), crowded, faces: faces.length, treeFaces };
  return {
    faces, repeats, ...(Object.keys(textures).length ? { textures } : {}), colliders, anchors, cameras,
    viewBox: { width: 1280, height: 720 }, title: ctx.title || `${cube.title} · machi`,
    bg, haze: { color: air.fog.color, density: r5(air.fog.density * TOWN_HAZE) },
    sky: { zenith: air.dome.zenith, horizon: air.dome.horizon, day: night ? 0 : 1, stars: 0, seed: 1, ...(night ? {} : { sun: { dir: P3(sun), size: 1.4, glow: 1.3 } }), ...(spec.air ? hourSky(spec.air) : {}) },
    walk: m.walk === false ? false : { speed: 6, spawn: P3(eye), minEye: 1.7, gravity: 22, radius: 0.4 },
    route,
    geocube: geocubeReadout(cube, 'geotown', null, m),
    geotown: {
      plan: 'machi', block: d.block.id, region: d.region.id, frame: d.frame, land: d.land.range, lane: { width: ln.width, gutter: ln.gutter },
      lots: d.lots.map((pl) => ({ id: pl.id, type: pl.type, w: pl.w, d: pl.d, pad: pl.pad, ...(pl.shop ? { shop: true } : {}), ...(pl.plan.kura ? { kura: true } : {}) })),
      counts, ledger: d.ledger, laws: laws.map((l) => ({ law: l.law, ok: l.ok, value: l.value })),
    },
  };
}
