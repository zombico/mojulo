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
 *   planHorizon(slots, { seed, mist, trees })  → the pieces a composed horizon paints (gameworld/far-horizon.js
 *                         horizonOf's slots, a backdrop's `slots`): each zone at its `turn` from the page's ahead, in its
 *                         own colours under the page's air (`look`), as tall in the sky as it stands from here (`angle`,
 *                         painted through BACKDROP_RANKS.horizon) and as wide (`arc`): a mound in its silhouette, a tree
 *                         line, the sea; its landmark before it (a tower where its way is shut); the water a crossing
 *                         takes before an isle. The nearer a zone the nearer it is painted, so depth keeps its order
 *   sizePiece(piece, R)   → a horizon piece in metres where it stands `R` from the page's middle: the pieces
 *                         planBackdrop makes (a mound's M, a tree line's, a lake's, a landmark's), drawn as they are
 *
 * Pure: a hash of the seed places every piece.
 */
import { hash3 } from '../era/dirt.js';
import { LANDMARK_KINDS, LANDMARK_FOOTED, PLANET_KINDS } from './far-things.js';

export const BACKDROP_DEFAULT = Object.freeze({ peaks: 3, snow: true, trees: true, mist: 0.5, landmark: false, falls: false, lake: false, planet: false, slots: false });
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
  // (a citadel, a world's centre, painted finer: its castle's towers read from every zone)
  landmark: Object.freeze({ distance: 8, height: 0.55, width: 0.9, ppm: 5, citadel: 8, off: Object.freeze([28, 44]) }),
  lake: Object.freeze({ before: 8, width: 300, height: 2.6, ppm: 4 }),
  planet: Object.freeze({ size: 11, elevation: 24, side: 0.35, px: 160 }),
  // (a COMPOSED HORIZON's zones, planHorizon: a zone's true height in the sky painted as a painter draws it, stronger and
  // held under `max`, a ridge one step out (`ref`, its rise over its distance) as tall as the middle rank reads (`refAngle`,
  // degrees); painted `near` metres past the land's edge one step out (`from` steps), `far` metres `to` steps out (past
  // a kit's green skirt, before its first blue ridge (isekai-meadow's layers at 45 and 120 m): a far zone stands beyond
  // the near land, never on it as a rock would), and farther still toward `beyond` metres, never reaching it, `tail` steps
  // a length (each zone behind every nearer one across a world, horizon-depth); a
  // mist thickening with its true distance, a zone `to` steps out or more in the page's whole mist, a nearer one in its
  // share, never under `air` (the core seen from the ring round it crisp, its keep and its mountain one), its air's
  // colour the same share of the sky's far ramp, the rest its land's own rock (`haze` on each piece); painted kin to
  // the page's own land, `kin` of each ramp the page's (era/isekai.js withLook: a big mountain of the local cliffs, the
  // zone's own colours a cast over them, its shape and its snow its own), and the page's own far ridges `ridges` of the
  // way to its rock (era/isekai.js kinRidges: one skyline in the foreground's light); a landmark that carries its own
  // rock (far-things.js LANDMARK_FOOTED) the zone's mountain itself; every landmark DRAWN IN LAYERS, behind its land's
  // card, its foot `cover` of the zone's height under that land's crest (a summit's, or the low land before a hold lifted
  // `footed`), so no card's foot is seen; a hold's card `broad` times a landmark's width, its land before it `wider`
  // still; a mound never narrower than `breadth` times its height; a landmark `landmark` of its zone's height, a core's
  // `core`)
  horizon: Object.freeze({ ref: 0.0625, refAngle: 16, max: 30, near: 48, far: 110, beyond: 118, tail: 2, from: 0.8, to: 3.8, air: 0.3, kin: 0.7, ridges: 0.7, footed: 0.4, cover: 0.12, broad: 1.7, wider: 1.3, breadth: 1.8, landmark: 0.55, core: 0.8, before: 4, sea: 10 }),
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
  // (a composed horizon's slots, gameworld/far-horizon.js: each zone at its turn, in its colours)
  if (B.slots !== false) {
    if (!Array.isArray(B.slots) || B.slots.length > 12) throw new Error(`stage: ${at}.slots is a composed horizon's slots (gameworld/far-horizon.js horizonOf), twelve at most`);
    B.slots.forEach((S, i) => {
      const num = (k, lo, hi) => { if (!(typeof S?.[k] === 'number' && S[k] >= lo && S[k] <= hi)) throw new Error(`stage: ${at}.slots[${i}].${k} is ${lo} to ${hi}`); };
      num('turn', -3.15, 3.15); num('distance', 1, 1e6); num('angle', 0, Math.PI / 2); num('arc', 0, Math.PI);
      const sg = S.signature;
      if (!sg || !['mesa', 'sea', 'trees', 'massif', 'crag', 'peak'].includes(sg.silhouette) || !sg.look || !['rock', 'grass', 'far'].every((k) => Array.isArray(sg.look[k]) && sg.look[k].every((h) => /^#[0-9a-f]{6}$/.test(h)))) throw new Error(`stage: ${at}.slots[${i}].signature is a zone's far signature (gameworld/far-signature.js): its silhouette and its look's ramps`);
      if (sg.landmark != null && !LANDMARK_KINDS.includes(sg.landmark)) throw new Error(`stage: ${at}.slots[${i}].signature.landmark is ${LANDMARK_KINDS.join(', ')} or null`);
    });
  }
  return B;
}

/** A zone's height in the sky as the horizon paints it (BACKDROP_RANKS.horizon: stronger, held under its max). */
export function paintedAngle(a) {
  const H = BACKDROP_RANKS.horizon, max = (H.max * Math.PI) / 180, k = -Math.log(1 - (H.refAngle / H.max)) / Math.atan(H.ref);
  return max * (1 - Math.exp(-k * a));
}

/** A composed horizon's pieces (the header). */
export function planHorizon(slots, { seed = 1, mist = 0.5, trees = null } = {}) {
  const H = BACKDROP_RANKS.horizon, STEP = 640, S = (seed | 0) + 9101, out = [], r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;
  // (near to far across its band, then on toward `beyond`, never reaching it)
  const slope = (H.far - H.near) / (H.to - H.from);
  const at = (d) => { const x = d / STEP; return r2(x <= H.to ? H.near + slope * Math.max(0, x - H.from) : H.beyond - (H.beyond - H.far) * Math.exp(-(x - H.to) / H.tail)); };
  // (far first: a nearer zone paints over a farther one where they share a bearing)
  [...slots].sort((a, b) => b.distance - a.distance || a.turn - b.turn).forEach((Z, i) => {
    const sg = Z.signature, D = at(Z.distance), A = r4(paintedAngle(Z.angle)), haze = r2(Math.max(H.air, Math.min(1, Z.distance / STEP / H.to))), air = r2(mist * haze), ppm = D < 30 ? BACKDROP_RANKS.middle.ppm : BACKDROP_RANKS.back.ppm, base = { turn: Z.turn, look: sg.look, haze, seed: 61 + i * 7 + Math.floor(hash3(i, 3, S) * 5) };
    // (the water a crossing takes, before the isle across it)
    if (Z.role === 'crossing' && Z.by === 'ship') out.push({ ...base, kind: 'lake', distance: r2(Math.max(3, D - H.sea)), arc: r4(Math.min(Math.PI * 0.6, Z.arc * 1.6)), height: BACKDROP_RANKS.lake.height, ppm: BACKDROP_RANKS.lake.ppm });
    // (its landmark: the place that stands up out of it, a tower where the way to it is shut. DRAWN IN LAYERS, never a
    // sticker on its mountain: the landmark whole at the back, its land's card before it, its foot under the land's crest
    // `cover` of the zone's height, so no card's foot is ever seen (the land's own feet sunk under the page's ground, its
    // foreground's). A landmark on a mountain stands on its summit, lifted to `cover` under the crest; one that carries
    // its own rock is the zone's mountain itself, lifted `footed`, the zone's land before it rolling foothills (a
    // massif's, whatever the zone's silhouette: that is the hold's own rock) only that high and `cover`;
    // over the sea, with no crest before it, it stands on the water, in front)
    const what = Z.role === 'edge' ? null : sg.landmark ?? (Z.shut ? 'tower' : null), own = LANDMARK_FOOTED.includes(what), crest = sg.silhouette !== 'sea';
    const landA = what && own ? r4(A * (H.footed + H.cover)) : A, arc = what && own ? r4(Math.max(Z.arc, Math.tan(A) * BACKDROP_RANKS.landmark.width * H.broad * H.wider)) : Z.arc;
    const lift = !what || !crest ? 0 : own ? H.footed : Math.max(0, landA / A - H.cover);
    const mark = what ? { ...base, kind: 'landmark', what, distance: r2(crest ? D + H.before : Math.max(2, D - H.before)), angle: r4(A * (own ? 1 : Z.role === 'core' ? H.core : H.landmark)), ...(lift ? { perch: r4(A * lift) } : {}), mist: air, ppm: what === 'citadel' ? BACKDROP_RANKS.landmark.citadel : BACKDROP_RANKS.landmark.ppm, seed: base.seed + 3 } : null;
    if (mark && crest) out.push(mark);
    if (sg.silhouette === 'sea') out.push({ ...base, kind: 'lake', distance: D, arc: Z.arc, height: BACKDROP_RANKS.lake.height, ppm: BACKDROP_RANKS.lake.ppm });
    else if (sg.silhouette === 'trees') out.push({ ...base, kind: 'trees', distance: D, angle: landA, arc, mist: r2(air * 0.6), ppm });
    else out.push({ ...base, kind: 'mound', shape: what && own ? 'massif' : sg.silhouette, distance: D, angle: landA, arc, snow: sg.green && sg.snow && !own ? BACKDROP_RANKS.back.snow : 0, mist: air, ppm });
    if (mark && !crest) out.push(mark);
  });
  // (the page's own tree line along its land's edge ahead, a green land's)
  if (trees) { const R = BACKDROP_RANKS.trees, t = r2(((trees.heights[0] + trees.heights[1]) / 2) * BACKDROP_RANKS.scale.trees); out.push({ kind: 'trees', turn: 0, own: true, distance: R.distance, width: R.width, trees: t, height: r2(t * 1.35), mist: r2(mist * 0.6), ppm: R.ppm, seed: 21 }); }
  return out;
}

/** A horizon piece in metres, standing `R` from the page's middle (the header). */
export function sizePiece(p, R) {
  const H = BACKDROP_RANKS.horizon, r2 = (v) => Math.round(v * 100) / 100, tall = (a) => r2(Math.tan(a) * R), wide = (arc) => r2(arc * R);
  if (p.kind === 'mound') { const h = tall(p.angle); return { kind: 'mound', M: { shape: p.shape, side: 0, distance: p.distance, height: h, width: Math.max(wide(p.arc), r2(h * H.breadth)) }, snow: p.snow, mist: p.mist, ppm: p.ppm, seed: p.seed }; }
  if (p.kind === 'trees') { if (p.own) return p; const h = tall(p.angle); return { kind: 'trees', distance: p.distance, width: wide(p.arc), trees: r2(h / 1.35), height: h, mist: p.mist, ppm: p.ppm, seed: p.seed }; }
  if (p.kind === 'lake') return { kind: 'lake', distance: p.distance, width: wide(p.arc), height: p.height, ppm: p.ppm, seed: p.seed };
  const h = tall(p.angle);
  return { kind: 'landmark', what: p.what, distance: p.distance, off: 0, height: h, width: r2(h * BACKDROP_RANKS.landmark.width * (LANDMARK_FOOTED.includes(p.what) ? BACKDROP_RANKS.horizon.broad : 1)), ...(p.perch ? { lift: tall(p.perch) } : {}), ...(p.mist ? { mist: p.mist } : {}), ppm: p.ppm, seed: p.seed };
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
