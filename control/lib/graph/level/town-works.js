/**
 * A TOWN'S WORKS — what a world map's town is built with besides its houses (a region that says `town`, level/grid.js;
 * its houses era/village-look.js): STONE UNDERFOOT and WALLS ROUND IT, laid over the tiles its page builds.
 *
 *   THE PAVING   setts of stone, each its own tone of the town's stone, on the land a little over it: a SQUARE at every
 *                crossing of its ways, a LANE along each way (wider than the brick of its street, its houses beside it
 *                untouched), a FORECOURT before each building's door, out to its tile's edge
 *   THE WALLS    a stone wall round the town's block, set in from its edge onto its own level land, battlemented, broken by a GATEWAY
 *                wherever a way leaves the block; a TOWER at each of its corners. Solid: each run and tower a collider
 *
 *   townWorks(G, cells, { seed }) → { faces, colliders, paved(x, y) }   G levelGrid's read, `cells` the tiles the page
 *                                   builds ({ r, c, kind, open?, region? }); `paved` whether a point is stone (the
 *                                   grass and the bushes kept off it: level/grid-scene.js); a page with no town's tile,
 *                                   nothing
 *   TOWN_WORKS                     its measures (m) and its stones
 *
 * Every face `town:paving` or `town:works`. Pure: a sett's tone where a hash of its place puts it, never dice.
 */
import { levelHeight } from '../era/out-tile.js';
import { placeDoors } from './grid.js';

export const TOWN_WORKS = Object.freeze({
  sett: 2, lift: 0.07, square: 18, lane: 7.2, forecourt: 11,
  // (its wall set in from the block's edge onto the town's own level land: an edge is where the terraces step)
  wall: Object.freeze({ h: 4.2, t: 1.1, inset: 3.6, gate: 7, merlon: 1.1, gap: 1.1, piece: 4, tower: Object.freeze({ w: 4.6, h: 7.4 }) }),
  stones: Object.freeze(['#bdb6a8', '#afa89a', '#c7c0b2', '#a69f92', '#b6b0a4']), masonry: '#a29b8e', cap: '#8e887c',
});
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const hash = (a, b, n) => { let h = Math.imul(Math.round(a * 8) + 101, 73856093) ^ Math.imul(Math.round(b * 8) + 7, 19349663) ^ Math.imul(n + 3, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function quad(a, b, c, d, fill, group) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n) || 1;
  return { corners: [a, b, c, d].map((p) => p.map(r3)), normal: n.map((x) => r3(x / L)), fill, group };
}
function box(x0, y0, x1, y1, z0, z1, fill, cap = fill) {
  const g = 'town:works';
  return [quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cap, g), quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], fill, g),
    quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], fill, g), quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], fill, g), quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], fill, g)];
}

export function townWorks(G, cells, { seed = 1 } = {}) {
  const T = G.tile, n = G.plan?.size, W = TOWN_WORKS, L = { seed, ...(G.rise ? { rise: G.rise } : {}) }, land = (x, y) => levelHeight(x, y, L);
  const townOf = (S) => G.regions?.[S]?.town !== undefined;
  const mine = cells.filter((x) => x.region && townOf(x.region));
  if (!mine.length || !n) return { faces: [], colliders: [], paved: () => false };
  const faces = [], colliders = [], paved = new Set();
  // (an area of setts, [x0, y0, x1, y1]: each sett on the land, its own tone; one laid twice is laid once)
  const pave = (x0, y0, x1, y1) => {
    const s = W.sett;
    for (let x = Math.floor(x0 / s) * s; x < x1 - 1e-6; x += s) for (let y = Math.floor(y0 / s) * s; y < y1 - 1e-6; y += s) {
      const k = `${x},${y}`;
      if (paved.has(k) || x + s <= x0 || y + s <= y0) continue;
      paved.add(k);
      const fill = W.stones[Math.floor(hash(x, y, seed) * W.stones.length)], z = (px, py) => land(px, py) + W.lift;
      faces.push(quad([x, y, z(x, y)], [x + s, y, z(x + s, y)], [x + s, y + s, z(x + s, y + s)], [x, y + s, z(x, y + s)], fill, 'town:paving'));
    }
  };
  const doors = placeDoors(T);
  for (const x of mine) {
    const X0 = x.c * T, Y0 = -(x.r + 1) * T, mx = X0 + T / 2, my = Y0 + T / 2, open = x.open ?? [];
    if (x.kind === 'path') {
      // (a crossing a square; every way a lane to each side it is open on)
      if (open.length >= 3) pave(mx - W.square / 2, my - W.square / 2, mx + W.square / 2, my + W.square / 2);
      const h = W.lane / 2;
      for (const sd of open) {
        if (sd === 'n') pave(mx - h, my - h, mx + h, Y0 + T); else if (sd === 's') pave(mx - h, Y0, mx + h, my + h);
        else if (sd === 'e') pave(mx - h, my - h, X0 + T, my + h); else pave(X0, my - h, mx + h, my + h);
      }
    } else if (x.kind === 'place' && open.length) {
      // (a forecourt before its door, out to its tile's edge on the way's side)
      const sd = open[0], d = doors[sd], w = W.forecourt, dx = X0 + d.x, dy = Y0 + d.y;
      if (sd === 'n') pave(dx - w / 2, dy, dx + w / 2, Y0 + T); else if (sd === 's') pave(dx - w / 2, Y0, dx + w / 2, dy);
      else if (sd === 'e') pave(dx, dy - w / 2, X0 + T, dy + w / 2); else pave(X0, dy - w / 2, dx, dy + w / 2);
    }
  }
  // THE WALLS: each tile on its block's edge its run of wall along that edge, a gateway where its way leaves; a tower at
  // each corner of the block
  const WL = W.wall;
  for (const x of mine) {
    const [r0, c0] = G.plan.segments?.[x.region]?.at ?? [];
    if (r0 === undefined) continue;
    const X0 = x.c * T, Y0 = -(x.r + 1) * T, i = WL.inset, t = WL.t;
    const edges = [x.r === r0 && 'n', x.r === r0 + n - 1 && 's', x.c === c0 && 'w', x.c === c0 + n - 1 && 'e'].filter(Boolean);
    for (const sd of edges) {
      const horiz = sd === 'n' || sd === 's', fixed = sd === 'n' ? Y0 + T - i - t : sd === 's' ? Y0 + i : sd === 'w' ? X0 + i : X0 + T - i - t;
      const a = horiz ? X0 : Y0, b = a + T, mid = a + T / 2, gate = (x.open ?? []).includes(sd);
      const runs = gate ? [[a, mid - WL.gate / 2], [mid + WL.gate / 2, b]] : [[a, b]];
      for (const [p, q] of runs) {
        if (q - p < 0.5) continue;
        // (laid in pieces of a few metres, each standing on the land under it: a run up a slope steps up it, and one along a
        // cliff's edge stands on its top, never a slab hung down its face)
        const k = Math.max(1, Math.round((q - p) / WL.piece));
        for (let j = 0; j < k; j++) {
          const pa = p + (q - p) * j / k, pb = p + (q - p) * (j + 1) / k, at = (u) => (horiz ? [u, fixed + t / 2] : [fixed + t / 2, u]);
          const zs = [pa, (pa + pb) / 2, pb].map((u) => land(...at(u))), zm = zs[1];
          // (its foot down the slope under it, never more than 2 m: down a cliff it stops, on the cliff's top)
          const z0 = zm - 0.6 - Math.min(2, Math.max(0, zm - Math.min(...zs))), z1 = zm + WL.h;
          const [x0, y0, x1, y1] = horiz ? [pa, fixed, pb, fixed + t] : [fixed, pa, fixed + t, pb];
          faces.push(...box(x0, y0, x1, y1, z0, z1, W.masonry, W.cap));
          colliders.push({ min: [r3(x0), r3(y0), r3(z0)], max: [r3(x1), r3(y1), r3(z1 + 1)], of: 'town:wall' });
          // (its battlements: a merlon, a gap, along its top)
          for (let u = pa + WL.gap / 2; u + WL.merlon <= pb; u += WL.merlon + WL.gap) {
            const [mx0, my0, mx1, my1] = horiz ? [u, fixed, u + WL.merlon, fixed + t] : [fixed, u, fixed + t, u + WL.merlon];
            faces.push(...box(mx0, my0, mx1, my1, z1, z1 + 0.8, W.masonry, W.cap));
          }
        }
      }
    }
    // (a corner of the block: its tower)
    const corner = (edges.includes('n') || edges.includes('s')) && (edges.includes('w') || edges.includes('e'));
    if (corner) {
      const tw = WL.tower.w, cx = edges.includes('w') ? X0 + i + t / 2 : X0 + T - i - t / 2, cy = edges.includes('s') ? Y0 + i + t / 2 : Y0 + T - i - t / 2;
      const z0 = land(cx, cy) - 0.6, z1 = z0 + 0.6 + WL.tower.h;
      faces.push(...box(cx - tw / 2, cy - tw / 2, cx + tw / 2, cy + tw / 2, z0, z1, W.masonry, W.cap));
      for (const [ox, oy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) faces.push(...box(cx + ox * tw * 0.36 - 0.55, cy + oy * tw * 0.36 - 0.55, cx + ox * tw * 0.36 + 0.55, cy + oy * tw * 0.36 + 0.55, z1, z1 + 1, W.masonry, W.cap));
      colliders.push({ min: [r3(cx - tw / 2), r3(cy - tw / 2), r3(z0)], max: [r3(cx + tw / 2), r3(cy + tw / 2), r3(z1 + 1)], of: 'town:tower' });
    }
  }
  const s0 = W.sett;
  return { faces, colliders, paved: (x, y) => paved.has(`${Math.floor(x / s0) * s0},${Math.floor(y / s0) * s0}`) };
}
