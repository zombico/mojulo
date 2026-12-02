/**
 * THE PAINTED BACKDROP — a trail's backdrop composed as a background painter composes one (`trail.backdrop`, laid by
 * era/isekai.js): ranks of painted mountains (matte-paint/hero-mound.js) one behind another, the back rank tall and
 * capped in snow, the middle rank lower and off to a side, mist lying in every valley's foot, and a painted tree line
 * (matte-paint/tree-line.js) along the land's edge in front of them. The back rank's mountains a peak and a crag in
 * turn, the middle rank's a massif (matte-paint/terrain-mound.js: real terrain, each its own). The world's own colours and its own sun; snow and
 * trees only where the world has a green land (an airless world takes mesas, bare).
 *
 *   readBackdrop(v)       a trail's `backdrop` (true, or { peaks?, snow?, trees?, mist?, landmark?, falls?, lake?,
 *                         planet? }) → the words | null. The far things (matte-paint/far-things.js), each opt-in: a
 *                         `landmark` ('keep', 'tower', 'ruin' to a side; { kind, at: 'exit' } past the walk's end; 'ahead'
 *                         the place the walk leads to, landmarkOfPlace) between the ranks, the walk's destination; a waterfall
 *                         (`falls`) down the middle rank's first mountain; a `lake` at the back rank's foot; a `planet`
 *                         ('earth', 'ringed', 'moon') high in the sky
 *   planBackdrop(B, { seed, green, scale })  → the pieces, back to front: { kind: 'mound', M (hero-mound's words), snow,
 *                         mist, ppm } | { kind: 'trees', distance, width, trees, height, mist, ppm }. `scale` is the
 *                         world's: { trees: [lo, hi] its own trees' heights, ridge: its nearest far ridge's top }
 *                         (metres), so the tree line's firs and the mountains are sized from the world's own picture
 *                         (BACKDROP_RANKS.scale) and the strip as tall as its firs need
 *
 * Pure: a hash of the seed places every piece.
 */
import { hash3 } from '../era/dirt.js';
import { LANDMARK_KINDS, PLANET_KINDS } from './far-things.js';

export const BACKDROP_DEFAULT = Object.freeze({ peaks: 3, snow: true, trees: true, mist: 0.5, landmark: false, falls: false, lake: false, planet: false });
/** How the ranks stand (metres past the land's far edge, the mound's height and breadth, the strip's pixels a metre: the
 *  back rank coarser than the front, the page's cost kept to what it can see). */
export const BACKDROP_RANKS = Object.freeze({
  back: Object.freeze({ distance: [45, 75], height: [52, 72], width: [170, 230], snow: 0.34, ppm: 2.5 }),
  middle: Object.freeze({ distance: [12, 24], height: [24, 34], width: [100, 140], ppm: 4 }),
  trees: Object.freeze({ distance: 1, width: 260, ppm: 5 }),
  // (the tree line's firs at this share of the world's own trees' height: a far wood drawn smaller, as the kits' far
  // skirts draw their clumps, so the near trees stay the picture's measure; the mountains' heights × the world's own
  // nearest far ridge's top over `ridge` metres (the meadow's), held to `ridgeRange`)
  scale: Object.freeze({ trees: 0.5, ridge: 40, ridgeRange: Object.freeze([0.6, 1.6]) }),
  // (the FAR THINGS, matte-paint/far-things.js: the landmark before the middle rank and well off the walk's line (`off`
  // metres to the open side, so the near stones ahead do not hide it), its height a share of the back rank's lowest,
  // its breadth of its height; the lake at the back rank's foot, a few metres of water seen edge on; a planet
  // high in the sky, its disc's angular size and its height over the horizon, in degrees)
  landmark: Object.freeze({ distance: 8, height: 0.55, width: 0.9, ppm: 5, off: Object.freeze([28, 44]) }),
  lake: Object.freeze({ before: 8, width: 300, height: 2.6, ppm: 4 }),
  planet: Object.freeze({ size: 11, elevation: 24, side: 0.35, px: 160 }),
});

/** The landmark a place is seen as from afar: a keep for a castle, a tower for a temple or a town's spire, a ruin for a
 *  crypt or a tomb (a place's `use`, or a stage's section; else a tower). */
export function landmarkOfPlace(use) {
  if (/keep|castle|fort|citadel|palace|barracks|guard/.test(use ?? '')) return 'keep';
  if (/crypt|tomb|ruin|catacomb|dungeon|lair|cave/.test(use ?? '')) return 'ruin';
  return 'tower';
}

/** A trail's `backdrop`: true, or { peaks?: 1..5, snow?: boolean, trees?: boolean, mist?: 0..1 }; false/absent → null. */
export function readBackdrop(v, at = 'trail.backdrop') {
  if (v === undefined || v === null || v === false) return null;
  if (v === true) return { ...BACKDROP_DEFAULT };
  if (typeof v !== 'object' || Array.isArray(v)) throw new Error(`stage: ${at} is true, or { peaks?, snow?, trees?, mist? }: painted mountains behind the walk, snow on the far ones, mist in their valleys, a tree line before them`);
  for (const k of Object.keys(v)) if (!(k in BACKDROP_DEFAULT)) throw new Error(`stage: ${at}.${k} is not a setting (${Object.keys(BACKDROP_DEFAULT).join(', ')})`);
  const B = { ...BACKDROP_DEFAULT, ...v };
  if (!(Number.isInteger(B.peaks) && B.peaks >= 1 && B.peaks <= 5)) throw new Error(`stage: ${at}.peaks is 1 to 5`);
  if (typeof B.snow !== 'boolean' || typeof B.trees !== 'boolean') throw new Error(`stage: ${at}.snow and .trees are true or false`);
  if (!(typeof B.mist === 'number' && B.mist >= 0 && B.mist <= 1)) throw new Error(`stage: ${at}.mist is 0 to 1`);
  // (a landmark: a kind, set to a side of the walk; `{ kind, at: 'exit' }` straight past the walk's end, where it leads;
  // 'ahead' the place the walk leads to, a level's next stage's (gameworld/levels.js resolves it; unresolved, a tower at
  // the exit))
  const LM = B.landmark;
  if (LM === 'ahead') B.landmark = { kind: 'tower', at: 'exit' };
  else if (typeof LM === 'string') B.landmark = { kind: LM, at: 'side' };
  else if (LM !== false && !(LM && typeof LM === 'object' && !Array.isArray(LM))) throw new Error(`stage: ${at}.landmark is ${LANDMARK_KINDS.join(', ')}, 'ahead' or false: the walk's destination on the horizon`);
  if (B.landmark) {
    for (const k of Object.keys(B.landmark)) if (!['kind', 'at'].includes(k)) throw new Error(`stage: ${at}.landmark.${k} is not a setting (kind, at)`);
    if (!LANDMARK_KINDS.includes(B.landmark.kind)) throw new Error(`stage: ${at}.landmark is ${LANDMARK_KINDS.join(', ')}, 'ahead' or false: the walk's destination on the horizon`);
    if (!['side', 'exit'].includes(B.landmark.at ?? 'side')) throw new Error(`stage: ${at}.landmark.at is 'side' or 'exit'`);
    B.landmark = { kind: B.landmark.kind, at: B.landmark.at ?? 'side' };
  }
  if (B.planet !== false && !PLANET_KINDS.includes(B.planet)) throw new Error(`stage: ${at}.planet is ${PLANET_KINDS.join(', ')} or false: a world hung in the sky`);
  if (typeof B.falls !== 'boolean' || typeof B.lake !== 'boolean') throw new Error(`stage: ${at}.falls and .lake are true or false`);
  return B;
}

/** The backdrop's pieces, back to front (above). `green`: the world has a green land (snow and trees are its). */
export function planBackdrop(B, { seed = 1, green = true, scale = null } = {}) {
  const S = (seed | 0) + 7101, out = [], SC = BACKDROP_RANKS.scale;
  const k = scale?.ridge ? Math.max(SC.ridgeRange[0], Math.min(SC.ridgeRange[1], scale.ridge / SC.ridge)) : 1, mix = (r, t) => r[0] + (r[1] - r[0]) * t, tall = (r, t) => Math.round(mix(r, t) * k * 100) / 100;
  const nBack = Math.max(1, Math.ceil(B.peaks * 0.6)), nMid = B.peaks - nBack, backShape = (i) => (!green ? 'mesa' : i % 2 ? 'crag' : 'peak');
  for (let i = 0; i < nBack; i++) {
    const R = BACKDROP_RANKS.back, side = nBack === 1 ? (hash3(i, 1, S) - 0.5) * 0.5 : mix([-0.75, 0.75], i / (nBack - 1)) + (hash3(i, 1, S) - 0.5) * 0.3;
    out.push({ kind: 'mound', M: { shape: backShape(i), side, distance: mix(R.distance, hash3(i, 2, S)), height: tall(R.height, hash3(i, 3, S)), width: mix(R.width, hash3(i, 4, S)) }, snow: green && B.snow ? R.snow : 0, mist: B.mist, ppm: R.ppm, seed: i + 1 });
  }
  const backs = out.slice();
  // (the LAKE at the back rank's foot, before its nearest mountain)
  if (B.lake) { const L = BACKDROP_RANKS.lake; out.push({ kind: 'lake', distance: Math.max(6, Math.min(...backs.map((b) => b.M.distance)) - L.before), width: L.width, height: L.height, ppm: L.ppm, seed: 31 }); }
  // (the LANDMARK between the ranks, on the side the middle rank leaves open: the walk's destination)
  const midSide = nMid ? -1 : 1;
  if (B.landmark) { const L = BACKDROP_RANKS.landmark, h = Math.round(Math.min(...backs.map((b) => b.M.height)) * L.height * 100) / 100; out.push({ kind: 'landmark', what: B.landmark.kind, distance: L.distance, off: B.landmark.at === 'exit' ? 0 : -midSide * Math.round(mix(L.off, hash3(1, 9, S)) * 100) / 100, height: h, width: Math.round(h * L.width * 100) / 100, ppm: L.ppm, seed: 41 }); }
  for (let i = 0; i < nMid; i++) {
    const R = BACKDROP_RANKS.middle, side = (i % 2 ? 1 : -1) * (0.45 + 0.35 * hash3(i, 5, S));
    // (the WATERFALL down the first of the middle rank, or the first of the back where none stands before it)
    out.push({ kind: 'mound', M: { shape: green ? 'massif' : 'mesa', side, distance: mix(R.distance, hash3(i, 6, S)), height: tall(R.height, hash3(i, 7, S)), width: mix(R.width, hash3(i, 8, S)) }, snow: 0, mist: B.mist, ppm: R.ppm, seed: 11 + i, ...(B.falls && green && i === 0 ? { falls: 0.5 } : {}) });
  }
  if (B.falls && green && !nMid) out[0].falls = 0.45;
  // (a PLANET high in the sky, to a side)
  if (B.planet) { const L = BACKDROP_RANKS.planet; out.push({ kind: 'planet', what: B.planet, size: L.size, elevation: L.elevation, side: L.side * (hash3(2, 9, S) < 0.5 ? -1 : 1), px: L.px, seed: 51 }); }
  if (green && B.trees) {
    // (the firs' height from the world's own trees, the strip as tall as its tallest row needs over its foot)
    const R = BACKDROP_RANKS.trees, world = scale?.trees ?? [6, 10], trees = Math.round(((world[0] + world[1]) / 2) * BACKDROP_RANKS.scale.trees * 100) / 100;
    out.push({ kind: 'trees', distance: R.distance, width: R.width, trees, height: Math.round(trees * 1.35 * 100) / 100, mist: B.mist * 0.6, ppm: R.ppm, seed: 21 });
  }
  return out;
}
