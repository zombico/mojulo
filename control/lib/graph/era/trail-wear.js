/**
 * TRAIL WEAR — how a way is worn in its world, beyond the green meadow's beaten earth: the marks walkers and wheels leave
 * on it, the ground its edges throw up, what the wind lays over it. A painted gen-6 trail's (era/isekai.js draws it); the
 * form render (gen-7) reads none of it.
 *
 *   TRAIL_WEARS   the library, each a world's: its grade (isekai.js TRAIL_GRADES, by name) and its layers:
 *     earth     the meadow's beaten earth: its grade alone (a surface word or a way's rank picks its own)
 *     snow      a way trodden through snow: boot prints pressed into it, banks ploughed up along its edges, snow
 *               blown back across it
 *     regolith  an airless world's dust (a moon, Mercury, the airless plain): a rover's two ruts, an astronaut's boot
 *               prints, a low lip of thrown dust along its edges, no warmth
 *     dust      a windy dust world (Mars, a dune world): regolith's ruts and prints, sand drifting over it in streaks
 *     sand      a sand way (a sand surface, a dune shore): soft footprints, drifts
 *     loam      a damp forest floor (bamboo, jungle): dark trodden mud, puddles holding the sky, prints in the mud, leaves
 *               shed along its verge
 *   readWear(v)        a trail's `wear` word, checked → a wear's name | null (the world's own)
 *   wearOf({ wear?, snow?, card?, dunes?, surface? })  the wear a trail takes: the recipe's, else snow where snow lies on
 *                      it, else its kit card's (`trail.wear`: the airless plain's regolith, dust where dunes lie; bamboo's
 *                      loam), else sand's for a sand surface, else the earth's
 *   wearMarks(site, wear, { seed, keep? })  the marks a wear lays on its way, as 2D polygons: { kind: 'print' | 'puddle'
 *                      | 'leaf', poly: [[x, y]…], ring?: 'rim' | 'core', tone: 0..1 } (a puddle two rings, its rim and its
 *                      core); `keep(x, y, r)` says what stays (a tile's square)
 *   wayLines(site)     the lines walkers walk: a trail's centreline by depth, a glyph map's ways (not their fillets)
 *
 * Pure and seeded: the same way, the same marks.
 */
import { hash3, vnoise } from './dirt.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// a walker's prints: `walkers` lines, each `stride` metres a step, `gait` across between its feet, a print `size`
// [long, wide] metres; `skip` the share of steps the ground does not keep; `tone` how dark (0 none, 1 black); `spread`
// how far across the way (a share of its half width) its walkers keep apart
const BOOT = Object.freeze({ walkers: 2, stride: 0.72, gait: 0.11, size: Object.freeze([0.28, 0.11]), skip: 0.18, tone: 0.32, spread: 0.6 });
export const TRAIL_WEARS = Object.freeze({
  earth: Object.freeze({ grade: 'earth' }),
  snow: Object.freeze({ grade: 'snow', prints: Object.freeze({ ...BOOT, walkers: 3, size: Object.freeze([0.3, 0.13]), skip: 0.1, tone: 0.24, spread: 1.1, tint: Object.freeze([0.88, 0.94, 1.12]) }), berm: Object.freeze({ height: 0.22, out: 0.4, foot: 1.1 }), drift: Object.freeze({ share: 0.55, streak: Object.freeze([0.45, 0.1]) }) }),
  regolith: Object.freeze({ grade: 'regolith', prints: Object.freeze({ ...BOOT, walkers: 1, size: Object.freeze([0.32, 0.14]), skip: 0.05, tone: 0.36 }), berm: Object.freeze({ height: 0.07, out: 0.25, foot: 0.7 }) }),
  dust: Object.freeze({ grade: 'regolith', prints: Object.freeze({ ...BOOT, walkers: 1, size: Object.freeze([0.32, 0.14]), skip: 0.25, tone: 0.3 }), berm: Object.freeze({ height: 0.06, out: 0.25, foot: 0.7 }), drift: Object.freeze({ share: 0.75, streak: Object.freeze([0.6, 0.08]) }) }),
  sand: Object.freeze({ grade: 'sand', prints: Object.freeze({ ...BOOT, walkers: 2, size: Object.freeze([0.27, 0.12]), skip: 0.3, tone: 0.2 }), drift: Object.freeze({ share: 0.6, streak: Object.freeze([0.5, 0.1]) }) }),
  loam: Object.freeze({ grade: 'loam', prints: Object.freeze({ ...BOOT, walkers: 2, skip: 0.35, tone: 0.3 }), puddles: Object.freeze({ every: 5, chance: 0.55, size: Object.freeze([[0.5, 1.4], [0.35, 0.8]]) }), litter: Object.freeze({ per: 3.5, band: Object.freeze([0.5, 1.25]), size: Object.freeze([0.14, 0.26]) }) }),
});
export const WEAR_IDS = Object.freeze(Object.keys(TRAIL_WEARS));

/** A trail's `wear`: a wear's name (WEAR_IDS); absent → null (the world's own, wearOf). */
export function readWear(v, at = 'trail.wear') {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'string' || !TRAIL_WEARS[v]) throw new Error(`stage: ${at} is how the way is worn in its world, one of ${WEAR_IDS.join(', ')} (absent: the world's own)`);
  return v;
}

/** The wear a trail takes in its world (above): the recipe's, else snow's where snow lies on it, else its kit card's
 *  (`trail.wear`: the airless plain's regolith, dust where dunes lie; bamboo's loam), else sand's for a sand surface,
 *  else the earth's. */
export function wearOf({ wear = null, snow = false, card = null, dunes = false, surface = 'earth' } = {}) {
  if (wear) return wear;
  if (snow) return 'snow';
  if (card === 'regolith' && dunes) return 'dust';
  if (card && TRAIL_WEARS[card]) return card;
  if (surface === 'sand') return 'sand';
  return 'earth';
}

/** The lines walkers walk: [{ pts: [[x, y]…] }] (a trail's centreline by depth every half metre; a glyph map's ways). */
export function wayLines(site) {
  if (site.tile) return site.tile.paths.filter((P) => !P.fillet && P.length > 1).map((pts) => ({ pts }));
  const pts = [];
  for (let y = 0.25; y < site.D - 0.25; y += 0.5) { if (site.gapAt && site.gapAt(y)) { if (pts.length) pts.push(null); continue; } pts.push([site.trailX(y), y]); }
  // (a pit breaks the line: each run its own)
  const runs = [[]];
  for (const p of pts) { if (p) runs.at(-1).push(p); else runs.push([]); }
  return runs.filter((r) => r.length > 1).map((r) => ({ pts: r }));
}

// a polygon: an ellipse of half-axes (a along u, b across) round c, n sides
const ellipse = (c, u, a, b, n = 8, warp = null) => Array.from({ length: n }, (_, k) => { const t = (2 * Math.PI * k) / n, w = warp ? warp(k) : 1, x = Math.cos(t) * a * w, y = Math.sin(t) * b * w; return [c[0] + u[0] * x - u[1] * y, c[1] + u[1] * x + u[0] * y]; });

/** The marks a wear lays on its way (above). */
export function wearMarks(site, wear, { seed = 1, keep = null } = {}) {
  const W = TRAIL_WEARS[wear];
  if (!W || (!W.prints && !W.puddles && !W.litter)) return [];
  const S = seed | 0, out = [], ok = (p, r) => !keep || keep(p[0], p[1], r);
  const [fx, fy] = site.tile ? site.tile.origin : [0, 0];
  const half = (p) => (site.tile?.halfAt ? site.tile.halfAt(p[0], p[1]) : site.halfWAt(p[1]));
  const lines = wayLines(site);
  lines.forEach(({ pts }, li) => {
    // (the line's length, and a point and its heading `s` metres along it)
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = L.at(-1);
    const at = (s) => {
      let i = 1; while (i < pts.length - 1 && L[i] < s) i++;
      const a = pts[i - 1], b = pts[i], t = Math.max(0, Math.min(1, (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1))), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return { p: [a[0] + dx * t, a[1] + dy * t], u: [dx / l, dy / l] };
    };
    const off = (A, d) => [A.p[0] + A.u[1] * d, A.p[1] - A.u[0] * d];
    // PRINTS: each walker a line of steps, left and right, wandering across the way as people do
    const P = W.prints;
    if (P) for (let w = 0; w < P.walkers; w++) {
      const lane = P.walkers > 1 ? ((w + 0.5) / P.walkers - 0.5) * P.spread + (hash3(li, w, S + 4101) - 0.5) * 0.2 : (hash3(li, w, S + 4101) - 0.5) * 0.3, phase = hash3(li, w, S + 4103) * P.stride;
      for (let s = phase, k = 0; s < len; s += P.stride, k++) {
        if (hash3(k, w * 131 + li, S + 4105) < P.skip) continue;
        const A = at(s), h = half(A.p), stray = 0.25 * h * (vnoise((A.p[0] + fx) * 0.08 + w * 3.1, (A.p[1] + fy) * 0.08, S + 4107) - 0.5) * 2;
        const c = off(A, lane * h + stray + (k % 2 ? P.gait : -P.gait)), r = P.size[0] / 2;
        if (!ok(c, r)) continue;
        // (a boot: broad at its toe, narrower at its heel, turned out a little)
        const turn = (k % 2 ? 1 : -1) * 0.12, u = [A.u[0] * Math.cos(turn) - A.u[1] * Math.sin(turn), A.u[1] * Math.cos(turn) + A.u[0] * Math.sin(turn)];
        out.push({ kind: 'print', poly: ellipse(c, u, r, P.size[1] / 2, 8, (q) => (q === 0 || q === 1 || q === 7 ? 1.08 : q === 3 || q === 4 || q === 5 ? 0.86 : 1)), tone: P.tone * (0.85 + 0.3 * hash3(k, w, S + 4109)), ...(P.tint ? { tint: P.tint } : {}) });
      }
    }
    // PUDDLES: now and then a hollow in the way holding water, its rim the wet mud round it
    const Q = W.puddles;
    if (Q) for (let s = Q.every * hash3(li, 1, S + 4201), k = 0; s < len; s += Q.every, k++) {
      if (hash3(k, li, S + 4203) > Q.chance) continue;
      const A = at(s + (hash3(k, li, S + 4205) - 0.5) * Q.every * 0.6), h = half(A.p), c = off(A, (hash3(k, li, S + 4207) - 0.5) * h);
      const a = (Q.size[0][0] + (Q.size[0][1] - Q.size[0][0]) * hash3(k, li, S + 4209)) / 2, b = Math.min(h * 0.9, (Q.size[1][0] + (Q.size[1][1] - Q.size[1][0]) * hash3(k, li, S + 4211)) / 2);
      if (!ok(c, a + 0.2)) continue;
      const lobe = (q) => 1 + 0.18 * (hash3(k * 16 + q, li, S + 4213) - 0.5) * 2;
      out.push({ kind: 'puddle', ring: 'rim', poly: ellipse(c, A.u, a + 0.16, b + 0.12, 12, lobe), tone: 0.28 });
      out.push({ kind: 'puddle', ring: 'core', poly: ellipse(c, A.u, a, b, 12, lobe), tone: 1 });
    }
    // LITTER: leaves shed along the verge, thinning in toward the trodden middle
    const T = W.litter;
    if (T) for (let s = 0, k = 0; s < len; s += 1 / T.per, k++) {
      const A = at(s), h = half(A.p), side = hash3(k, li, S + 4301) < 0.5 ? -1 : 1, t = T.band[0] + (T.band[1] - T.band[0]) * hash3(k, li, S + 4303) ** 0.7;
      const c = off(A, side * t * h + (hash3(k, li, S + 4305) - 0.5) * 0.3), sz = T.size[0] + (T.size[1] - T.size[0]) * hash3(k, li, S + 4307), th = hash3(k, li, S + 4309) * Math.PI;
      if (!ok(c, sz)) continue;
      const u = [Math.cos(th), Math.sin(th)];
      out.push({ kind: 'leaf', poly: ellipse(c, u, sz / 2, sz * 0.22, 4), tone: hash3(k, li, S + 4311) });
    }
  });
  return out;
}

/** A drift's weight at a corner of a way: wind-laid streaks, heaviest at its edges (`t` its share of the half width). */
export function driftAt(D, x, y, t, seed = 1) {
  if (!D) return 0;
  const n = vnoise(x * D.streak[1] + y * D.streak[1] * 0.3, y * D.streak[0] * 0.2 + x * 0.02, (seed | 0) + 4401);
  return D.share * smooth(0.42, 0.78, n) * (0.3 + 0.7 * smooth(0.25, 1.05, t));
}
