/**
 * THE FAR VIEW — a zone's page (zones.js) seeing the rest of its map: every tile the page does not build laid as greybox
 * on the level's one land (era/out-tile.js levelHeight, the same land its own tiles stand on, its approved sketch's heights
 * lowered: map-sketch.js levelGrid), so the ground runs on past the apron to the map's edge and what stands far off reads
 * on the horizon: its ground tinted by the sketch (a forest darker, rocks grey, scrub dry), a wood's trees as cones, a
 * cliff's slabs, water, and its places as blocks (the walk's goal taller). Never walked: the zone's walls stand inside it.
 * SPOTTED FROM AFAR (a planned map's blocks the page does not build, each read by what it is: LANDMARKS): a town's spire
 * over its roofs, a ruin's broken columns, the walk's goal a keep with its smoke rising, so a place can be seen and gone
 * to (the map channel names what is looked at: scene/channels/map-channel.js).
 *
 *   farFaces(G, Z, { seed, ground, palette? }) → [face]   G levelGrid's read, Z zoneOf's, `ground` the land's own fill,
 *                                     `palette` the near tiles' own colours ({ crown, wood, rock, trail, roof }: the page's
 *                                     own trees, rocks, trail and roofs, grid-scene.js reads them), so the far land is
 *                                     theirs: its WILD, trees in groves and clearings (a ridden block's open, a few) and
 *                                     rocks on every unsketched tile, the ground's tone moved cell by cell, its ways a
 *                                     trail along each side they are open on, its places roofed
 *
 * Every face `map:far:*`; the land `map:far:ground` (the page's rim reads its height at the map's edge). Pure: a tile's
 * features where a hash of its place puts them, never dice.
 */
import { levelHeight } from '../era/out-tile.js';

export const FAR = Object.freeze({ k: 4, trees: { f: 7, g: 3 }, place: { h: 8, goal: 22 },
  // (the wild far off: the most trees an unsketched tile stands, a ridden one's, its rocks; a way's width; the ground's
  // tone moved by up to `tone` toward the crowns' or the light)
  wild: Object.freeze({ trees: 5, ridden: 1, rocks: 2, way: 3.2, tone: 0.12 }),
  // (what people built far off: a town tile's houses, how often a ridden tile is a farmstead, a ruin's wall stubs, a
  // keep's curtain wall's height and its thickness)
  built: Object.freeze({ houses: 3, farm: 0.16, stubs: 3, curtain: Object.freeze({ h: 7, t: 1.6 }) }),
  // (each kind of block's silhouette, in metres: a spire's shaft and its roof, a ruin's columns, a keep's tower, its smoke)
  landmark: Object.freeze({ spire: Object.freeze({ w: 4, h: 26, roof: 10 }), ruin: Object.freeze([9, 15, 6]), keep: Object.freeze({ w: 10, h: 40, smoke: 5 }) }) });
/** A planned map's block as the far view reads it: 'keep' (it holds the walk's goal), 'spire' (a town), 'ruin' (a block
 * named for ruins), else null (it has no silhouette of its own). */
export function landmarkOf(G, S) {
  const seg = G.plan?.segments?.[S];
  if (!seg) return null;
  const [r0, c0] = seg.at, n = G.plan.size, mine = (x) => x.r >= r0 && x.r < r0 + n && x.c >= c0 && x.c < c0 + n, R = G.regions?.[S] ?? {};
  return G.cells.some((x) => mine(x) && x.kind === 'place' && x.place?.goal) ? 'keep' : R.town !== undefined ? 'spire' : /\bruin/i.test(R.name ?? '') ? 'ruin' : null;
}
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const mix = (a, b, t) => '#' + [0, 2, 4].map((k) => Math.round(parseInt(a.slice(1 + k, 3 + k), 16) * (1 - t) + parseInt(b.slice(1 + k, 3 + k), 16) * t).toString(16).padStart(2, '0')).join('');
const TINT = Object.freeze({ f: ['#3f5f37', 0.55], g: ['#557a44', 0.4], m: ['#9cbf68', 0.25], r: ['#9a958a', 0.55], s: ['#b9a874', 0.5], c: ['#7d7366', 0.7], w: ['#4f7fa6', 0.85] });
const hash = (r, c, n) => { let h = Math.imul(r + 101, 73856093) ^ Math.imul(c + 7, 19349663) ^ Math.imul(n + 3, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function quad(a, b, c, d, fill, group) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n) || 1;
  return { corners: [a, b, c, d].map((p) => p.map(r3)), normal: n.map((x) => r3(x / L)), fill, group };
}
function block(x, y, z0, w, d, h, fill, group) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, z1 = z0 + h;
  return [quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], fill, group), quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], fill, group),
    quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], fill, group), quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], fill, group), quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], fill, group)];
}
// a tree far off: four faces round a point, its foot on the land
function cone(x, y, z0, r, h, fill) {
  const top = [x, y, z0 + h], pts = [[x + r, y], [x, y + r], [x - r, y], [x, y - r]];
  return pts.map((p, i) => { const q = pts[(i + 1) % 4]; return quad([p[0], p[1], z0], [q[0], q[1], z0], top, top, fill, 'map:far:tree'); });
}

/** The tiles the page does not build, laid far off. */
// a house far off: its walls, and a gable roof along its length (`along`: its ridge east-west, else north-south)
function house(x, y, z0, w, d, h, wall, roof, along = true) {
  const W2 = (along ? w : d) / 2, D2 = (along ? d : w) / 2, rise = Math.min(w, d) * 0.45, z1 = z0 + h, top = z1 + rise, o = 0.4;
  const P = (u, v, z) => (along ? [x + u, y + v, z] : [x + v, y + u, z]);
  const out = block(x, y, z0, along ? w : d, along ? d : w, h, wall, 'map:far:house');
  // (the two slopes, their eaves out past the walls, and the two gables)
  out.push(quad(P(-W2 - o, -D2 - o, z1), P(W2 + o, -D2 - o, z1), P(W2 + o, 0, top), P(-W2 - o, 0, top), roof, 'map:far:house'));
  out.push(quad(P(W2 + o, D2 + o, z1), P(-W2 - o, D2 + o, z1), P(-W2 - o, 0, top), P(W2 + o, 0, top), roof, 'map:far:house'));
  out.push(quad(P(-W2, -D2, z1), P(-W2, D2, z1), P(-W2, 0, top), P(-W2, 0, top), wall, 'map:far:house'), quad(P(W2, D2, z1), P(W2, -D2, z1), P(W2, 0, top), P(W2, 0, top), wall, 'map:far:house'));
  return out;
}
// a tree far off as the page's own are: a trunk, and a crown of eight faces (a diamond), its foot on the land
function tree(x, y, z0, r, h, crown, wood) {
  // (a spreading crown, wide and low over a short trunk, as the near tiles' trees stand)
  const t0 = z0 + h * 0.5, mid = z0 + h * 0.78, top = [x, y, z0 + h], low = [x, y, t0], ring = [[x + r, y, mid], [x, y + r, mid], [x - r, y, mid], [x, y - r, mid]];
  const out = block(x, y, z0, r * 0.14, r * 0.14, h * 0.62, wood, 'map:far:tree');
  ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; out.push(quad(p, q, top, top, crown, 'map:far:tree'), quad(q, p, low, low, mix(crown, '#000000', 0.18), 'map:far:tree')); });
  return out;
}
export function farFaces(G, Z, { seed = 1, ground = '#7aa04a', palette = null } = {}) {
  const P = { crown: '#3f6b3a', wood: '#4a3b2e', rock: '#8d887c', trail: mix(ground, '#cdb98f', 0.55), roof: '#8a4b3a', wall: '#ddd4c4', ...(palette ?? {}) }, WD = FAR.wild, BT = FAR.built;
  // (each block's kind, once: a town's, a ruin's, the keep's; and the keep's block's square, for its curtain wall)
  const kindOf = {}; for (const S of Object.keys(G.plan?.segments ?? {})) kindOf[S] = landmarkOf(G, S);
  const nS = G.plan?.size, onEdge = (x) => { const seg = G.plan?.segments?.[x.region]; if (!seg) return []; const [r0, c0] = seg.at; return [x.r === r0 && 'n', x.r === r0 + nS - 1 && 's', x.c === c0 && 'w', x.c === c0 + nS - 1 && 'e'].filter(Boolean); };
  // (a low tone across the map: where the groves stand and the clearings lie, never a tree on every tile alike)
  const grove = (r, c) => (hash(r >> 1, c >> 1, 501) * 0.6 + hash(r, c, 502) * 0.4);
  const T = G.tile, k = FAR.k, step = T / k, L = { seed, ...(G.rise ? { rise: G.rise } : {}) }, land = (x, y) => levelHeight(x, y, L), out = [];
  const sketched = G.sketch?.ground ?? new Map();
  for (const x of G.cells) {
    if (Z.built.has(`${x.r},${x.c}`)) continue;
    const X0 = x.c * T, Y1 = -x.r * T, g = sketched.get(`${x.r},${x.c}`) ?? (x.water ? 'w' : null);   // (a grid's `~` is water as a sketch's `w` is)
    const fill = g && TINT[g] ? mix(ground, TINT[g][0], TINT[g][1]) : ground;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const a = X0 + i * step, b = Y1 - (j + 1) * step, c = [[a, b], [a + step, b], [a + step, b + step], [a, b + step]].map(([px, py]) => [px, py, land(px, py)]);
      // (its tone moved cell by cell: toward the crowns' shade or the light, as a meadow's patches are)
      const t = hash(x.r * 4 + j, x.c * 4 + i, 600) - 0.5, tone = t < 0 ? mix(fill, P.crown, -t * 2 * WD.tone) : mix(fill, '#ffffff', t * WD.tone);
      out.push(quad(c[0], c[1], c[2], c[3], g ? fill : tone, 'map:far:ground'));
    }
    // (a WAY: a trail from the tile's middle to each side it is open on, on the land, a little over it)
    if (x.kind === 'path') {
      // (a town's ways stone, wider, a square at each crossing: level/town-works.js far off)
      const town = kindOf[x.region] === 'spire', fillW = town ? '#b6b0a4' : P.trail;
      const mx = X0 + T / 2, my = Y1 - T / 2, w = town ? 2.8 : WD.way / 2, end = { n: [mx, Y1], s: [mx, Y1 - T], e: [X0 + T, my], w: [X0, my] };
      if (town && (x.open ?? []).length >= 3) { const h2 = 6, z = (px, py) => land(px, py) + 0.14; out.push(quad([mx - h2, my - h2, z(mx - h2, my - h2)], [mx + h2, my - h2, z(mx + h2, my - h2)], [mx + h2, my + h2, z(mx + h2, my + h2)], [mx - h2, my + h2, z(mx - h2, my + h2)], fillW, 'map:far:way')); }
      for (const sd of x.open ?? []) {
        const [ex, ey] = end[sd], n = 3;
        for (let q = 0; q < n; q++) {
          const p0 = [mx + (ex - mx) * q / n, my + (ey - my) * q / n], p1 = [mx + (ex - mx) * (q + 1) / n, my + (ey - my) * (q + 1) / n];
          const nx = ey === my ? 0 : w, ny = ey === my ? w : 0, z = (px, py) => land(px, py) + 0.12;
          const cs = [[p0[0] - nx, p0[1] - ny], [p1[0] - nx, p1[1] - ny], [p1[0] + nx, p1[1] + ny], [p0[0] + nx, p0[1] + ny]].map(([px, py]) => [px, py, z(px, py)]);
          out.push(quad(cs[0], cs[1], cs[2], cs[3], fillW, 'map:far:way'));
        }
      }
    }
    const at = (n) => [X0 + T * (0.15 + 0.7 * hash(x.r, x.c, n)), Y1 - T * (0.15 + 0.7 * hash(x.r, x.c, n + 40))];
    if (g === 'f' || g === 'g') for (let n = 0; n < FAR.trees[g]; n++) { const [px, py] = at(n); out.push(...cone(px, py, land(px, py) - 0.5, 2.5 + 1.5 * hash(x.r, x.c, n + 80), 9 + 6 * hash(x.r, x.c, n + 90), g === 'f' ? '#2f4a2c' : '#3e5f34')); }
    if (g === 'c') for (let n = 0; n < 3; n++) { const [px, py] = at(n); out.push(...block(px, py, land(px, py) - 1, 7, 5, 10 + 6 * hash(x.r, x.c, n + 80), '#6f655a', 'map:far:cliff')); }
    if (g === 'r') for (let n = 0; n < 4; n++) { const [px, py] = at(n); out.push(...block(px, py, land(px, py) - 0.4, 2.5, 2, 1.8, '#8d887c', 'map:far:rock')); }
    if (g === 'w') { const z = Math.min(land(X0 + 3, Y1 - 3), land(X0 + T - 3, Y1 - T + 3)) + 0.3; out.push(quad([X0 + 3, Y1 - T + 3, z], [X0 + T - 3, Y1 - T + 3, z], [X0 + T - 3, Y1 - 3, z], [X0 + 3, Y1 - 3, z], '#4f7fa6', 'map:far:water')); }
    if (x.kind === 'place') {
      const goal = !!x.place?.goal, cx = X0 + T / 2, cy = Y1 - T / 2, w = T * 0.45, h = goal ? FAR.place.goal : FAR.place.h, z0 = land(cx, cy) - 0.5;
      // (roofed as the page's own houses are: a gable in their roofs' colour, over walls in theirs)
      if (goal) out.push(...block(cx, cy, z0, w, w, h, '#8a7ba0', 'map:far:place'));
      else out.push(...house(cx, cy, z0, w, w * 0.8, h * 0.8, P.wall, P.roof, hash(x.r, x.c, 77) < 0.5).map((f) => ({ ...f, group: 'map:far:place' })));
    }
    // THE WILD: an unsketched tile of land its trees (a grove's or a clearing's few; a ridden block's open country fewer)
    // and its rocks, each where a hash of its place puts it, off the ways
    const kind = kindOf[x.region] ?? null, ride = !!G.regions?.[x.region]?.ride;
    // WHAT PEOPLE BUILT: a town's tiles their houses, a ridden tile now and then a farmstead, a ruin's its wall stubs, the
    // keep's block its curtain wall round its edge (open where a way crosses it)
    if (!g && !x.water && x.kind !== 'place') {
      if (kind === 'spire' && x.kind !== 'path') for (let q = 0; q < 1 + Math.round((BT.houses - 1) * hash(x.r, x.c, 700)); q++) {
        const [px, py] = at(710 + q), w = 6 + 3 * hash(x.r, x.c, 720 + q), d = 4.5 + 2 * hash(x.r, x.c, 730 + q);
        out.push(...house(px, py, land(px, py) - 0.4, w, d, 3.6 + 1.6 * hash(x.r, x.c, 740 + q), mix(P.wall, '#000000', 0.12 * hash(x.r, x.c, 750 + q)), mix(P.roof, '#000000', 0.2 * hash(x.r, x.c, 760 + q)), hash(x.r, x.c, 770 + q) < 0.5));
      }
      if (ride && x.kind !== 'path' && hash(x.r, x.c, 800) < BT.farm) {
        const [px, py] = at(810), along = hash(x.r, x.c, 820) < 0.5;
        out.push(...house(px, py, land(px, py) - 0.4, 7, 5, 3.8, P.wall, P.roof, along), ...house(px + (along ? 0 : 9), py + (along ? 9 : 0), land(px, py) - 0.4, 11, 6, 4.5, '#8a6a4a', mix(P.roof, '#000000', 0.3), along));
      }
      if (kind === 'ruin' && x.kind !== 'path') for (let q = 0; q < Math.round(BT.stubs * hash(x.r, x.c, 900)); q++) { const [px, py] = at(910 + q), along = hash(x.r, x.c, 920 + q) < 0.5; out.push(...block(px, py, land(px, py) - 0.4, along ? 6 : 1.2, along ? 1.2 : 6, 1.5 + 3 * hash(x.r, x.c, 930 + q), '#a39d90', 'map:far:ruin')); }
      // (the keep's curtain wall; a town's own wall, lower, in its stone: level/town-works.js far off)
      if (kind === 'keep' || kind === 'spire') for (const sd of onEdge(x)) {
        if ((x.open ?? []).includes(sd)) continue;
        const { h: h0, t } = BT.curtain, h = kind === 'spire' ? 4.6 : h0, mx = X0 + T / 2, my = Y1 - T / 2, i2 = t / 2 + (kind === 'spire' ? 3.6 : 0), at2 = { n: [mx, Y1 - i2], s: [mx, Y1 - T + i2], w: [X0 + i2, my], e: [X0 + T - i2, my] }[sd];
        // (in four pieces, each on the land under it: never a run floating off a slope)
        const hz = sd === 'n' || sd === 's';
        for (let j = 0; j < 4; j++) { const off = -T / 2 + T * (j + 0.5) / 4, px = hz ? at2[0] + off : at2[0], py = hz ? at2[1] : at2[1] + off; out.push(...block(px, py, land(px, py) - 0.8, hz ? T / 4 : t, hz ? t : T / 4, h + 0.2, kind === 'spire' ? '#a29b8e' : '#8f8478', 'map:far:wall')); }
      }
    }
    if (!g && x.kind !== 'path' && x.kind !== 'place' && !x.water) {
      const most = x.region === undefined ? WD.trees + 1 : kind === 'spire' ? 1 : ride ? WD.ridden : WD.trees, n = Math.round(most * grove(x.r, x.c) ** 1.5 * 1.4);
      for (let q = 0; q < Math.min(most, n); q++) { const [px, py] = at(200 + q), h = 6 + 4 * hash(x.r, x.c, 300 + q); out.push(...tree(px, py, land(px, py) - 0.3, 3.2 + 2 * hash(x.r, x.c, 310 + q), h, mix(P.crown, '#000000', 0.25 * hash(x.r, x.c, 320 + q)), P.wood)); }
      for (let q = 0; q < Math.round(WD.rocks * hash(x.r, x.c, 400)); q++) { const [px, py] = at(410 + q), s2 = 1 + 1.6 * hash(x.r, x.c, 420 + q); out.push(...block(px, py, land(px, py) - 0.3, s2 * 1.3, s2, s2 * 0.8, P.rock, 'map:far:rock')); }
    }
  }
  // THE LANDMARKS: each block the page does not build, its silhouette at its heart (a hash of its place off the middle)
  const n = G.plan?.size, LM = FAR.landmark;
  for (const [S, seg] of Object.entries(G.plan?.segments ?? {})) {
    const [r0, c0] = seg.at, kind = landmarkOf(G, S);
    // (a block whose middle the page builds is its own: an apron's tiles at its corner leave it far off still)
    if (!kind || Z.built.has(`${r0 + Math.floor(n / 2)},${c0 + Math.floor(n / 2)}`)) continue;
    const cx = (c0 + n / 2 + (hash(r0, c0, 7) - 0.5)) * T, cy = -(r0 + n / 2 + (hash(r0, c0, 9) - 0.5)) * T, z0 = land(cx, cy) - 0.5;
    if (kind === 'spire') {
      const { w, h, roof } = LM.spire;
      out.push(...block(cx, cy, z0, w, w, h, '#b8a48a', 'map:far:landmark'), ...cone(cx, cy, z0 + h, w * 0.75, roof, '#7a4a3a').map((f) => ({ ...f, group: 'map:far:landmark' })));
    } else if (kind === 'ruin') LM.ruin.forEach((h, i) => out.push(...block(cx + (i - 1) * 5, cy + (i % 2 ? 2 : -1), z0, 2.2, 2.2, h, '#a39d90', 'map:far:landmark')));
    else {
      const { w, h, smoke } = LM.keep;
      out.push(...block(cx, cy, z0, w, w, h, '#8f8478', 'map:far:landmark'));
      for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(...block(cx + dx * w * 0.38, cy + dy * w * 0.38, z0 + h, w * 0.22, w * 0.22, 2.4, '#8f8478', 'map:far:landmark'));
      // (its smoke: a plume rising and widening, leaning with the wind)
      for (let k = 0; k < smoke; k++) { const s2 = 3 + k * 2.2; out.push(...block(cx + k * 1.6, cy, z0 + h + 4 + k * 7, s2, s2, 6, mix('#5a5552', '#c9c6c0', k / smoke), 'map:far:smoke')); }
    }
  }
  return out;
}
