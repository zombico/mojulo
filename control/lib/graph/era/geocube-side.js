/**
 * THE SIDE STRIP — a side-scroller's level as the geocube draws it: the course the hero plays (its floors, steps and
 * walls), skinned in the cube's own layers, a little land behind it, the land and the range far behind that, and a few
 * low shapes in front. No valley round it: a side camera sees one band along one line, so that band is all that is built.
 *
 *   the PLAY LAYER   the course's boxes (gameworld/course.js, a straight lane along +y at x 0, the camera on the +x
 *                    side), merged into runs and drawn as columns down out of the frame: a `terrain` run in the cube's
 *                    land bands (a turf cap, a dirt band, the rock's beds and joints, the beds level across the whole
 *                    level so a gap shows the same strata on both sides), a `built` run as the cube's structure (a
 *                    trim cornice over ashlar courses in running bond, the stone and trim ramps). Only what the camera
 *                    sees is made: the top, the face toward it, an end where a gap or a lower neighbour shows it
 *   the TERRACE      a strip of land behind the lane, a little below the floors (where foes wait off the rail)
 *   the LAYERS       hills (with a few round crowns on their crest) and a far range at their own depth behind: the
 *                    side camera's perspective moves each by its depth, the parallax a real one
 *   the FOREGROUND   a few low hummocks between the camera and the lane, held under the hero's feet in the frame (law)
 *   the DRESS        what makes the land behind the lane a place (docs/side-strip-principles.md, lifted from a running
 *                    course's dress): the terrace in slices, A a grove and B open ground, in the walls' order; tufts
 *                    over it; clouds low over the range; a small tower where the lane goes
 *   the LANDMARK     (opt-in, `side.landmark`: SIDE_LANDMARKS) a place's one giant thing far behind the lane, at a far
 *                    row's depth and in its air (a minaret on the sea, an amphitheatre)
 *   (`side.fore: false` lays no foreground: a camera nearer the lane than the side camera stands among it)
 *   the SHAPES       (opt-in, a cube's or the strip's own: SHAPE_FAMILIES) one family of silhouettes for the whole
 *                    strip, flat and facing the camera, and a camera nearly level so the sky is in the frame
 *   the LIGHT        the cube's outside card (geocube.js lowerGeocube → its look card): the key, its ambient, its fog
 *                    and sky; every face baked under it
 *
 *   SIDE                      the strip's measures
 *   sidePads(boxes, length)   the ground before the first step and after the last, past the lane's ends (terrain runs)
 *   sideRuns(boxes)           the boxes merged into runs: { y0, y1, x0, x1, top, lo, role }
 *   assembleSideStrip(m, ctx) the `geocube` kind's `show: 'side'`: { cube?, seed?, side: { length, boxes } } → payload
 *   sideLaws(m, payload)      what the strip holds to (every run skinned, the foreground under the feet, the budget)
 *
 * Pure: the same recipe makes the same bytes.
 */
import { readGeocube, lowerGeocube, geocubeRamps } from './geocube.js';
import { outTrailStyle } from './out-trail-board.js';
import { sunDir } from './sun.js';
import { hash3, vnoise } from './dirt.js';
import { dressTownFace, DETAIL_MEAN } from './town-dress.js';
import { r5, hexRgb, rgbHex } from './geom.js';
import { rhythmFaults } from './wall-rhythm.js';

/** The cube a strip is drawn in when its level names none: limestone, red roofs, a green valley (the meadow's). */
export const SIDE_CUBE = 'valley-morning';
/** The side camera's own defaults (worlds/controllable/rules-basic.js side): the foreground's law is read against them. */
export const SIDE_CAMERA = Object.freeze({ dist: 11, tilt: 0.2, lookH: 1.2, vfov: 32.64 });
/**
 * THE SHAPE FAMILIES a strip's land is drawn in (docs/side-strip-principles.md, "one family of shapes"): a side level is
 * a stack of silhouettes, and it is one place when every silhouette is the same kind of shape. A family is a row.
 *   scoops   every shape a dome or a circle: scooped hills in three rows, each about 1.6 times the one before it and a
 *            step paler; round crowns; puffed clouds; a domed tower; turf that hangs over a floor's edge in scallops
 * A cube names its family (SIDE_SHAPES), a strip's `side.shapes` says its own, and one with neither is drawn as it was.
 */
export const SHAPE_FAMILIES = Object.freeze({ scoops: 'every shape a dome or a circle: scooped hills, round crowns, puffed clouds, a domed tower, scalloped turf' });
/**
 * THE SCENERIES a shaped strip's land behind the lane may be (docs/side-strip-principles.md "Sceneries"), segment by
 * segment along the lane (`side.scenery`: one, or a list laid on the strip's segments in turn, a level's
 * `style.scenery`): the same family of shapes, the same light, another place. Where the scenery changes a headland
 * stands on each row, so the change is a cape passed and never a seam. A new scenery is a row and its drawing.
 *   orchard  the domed hills in three rows, groves of blossom on the terrace (the scoops as they always were)
 *   lake     a lake before the far hills: its water in bands, deep near and pale far, the far hills' reflection at its
 *            far shore, light glinting on it, a sailing boat drifting; the near row gone under it
 *   forest   a forest's edge: its canopy in two rows of round crowns, mint behind blossom, swaying; the terrace's groves
 *            thicker
 *   coast    the sea to the horizon, islands on it, light on the waves; the terrace a beach of sand
 *   dunes    (a re-key: no new drawing) the orchard's three rows in sand, the terrace a beach, cacti for groves
 *   snowfield (a re-key) the three rows under snow, the terrace snow, the groves' crowns frosted
 *   corniche the open ocean to the horizon (the coast's sea, no islands on it), the terrace a beach, palms for groves:
 *            a city's seafront on the Atlantic
 *   campagna (a re-key) the three rows in dry gold, umbrella pines for groves: the hills round a southern city in summer
 * A RE-KEY is a row of SCENE_KEYS: what its rows' land is (`land`: sand or snow over the cube's own), its terrace's turf
 * and its groves (`grove`: blossom, cactus, frost); docs/backdrop-variations.md "Re-key a row".
 */
export const SCENERIES = Object.freeze({
  orchard: 'domed hills in three rows, groves of blossom on the terrace',
  lake: 'a lake before the far hills, glinting, a boat drifting on it',
  forest: 'a forest\'s edge, its canopy in two rows of round crowns swaying',
  coast: 'the sea to the horizon, islands on it, a beach of sand',
  dunes: 'the hills in sand, a beach, cacti for groves',
  snowfield: 'the hills under snow, the terrace snow, the groves frosted',
  corniche: 'the open ocean to the horizon, a beach, palms for groves',
  campagna: 'the hills in dry gold, umbrella pines for groves',
});
// (which of the scoops' rows each scenery keeps: 0 the range, 1 the far hills, 2 the near hills)
const SCENE_ROWS = Object.freeze({ orchard: [0, 1, 2], lake: [0, 1], forest: [0, 1], coast: [], dunes: [0, 1, 2], snowfield: [0, 1, 2], corniche: [], campagna: [0, 1, 2] });
/** THE RE-KEYS: a scenery's colours over the cube's own (`land` its rows' hills, `turf` its terrace, `grove` what stands
 * in its groves); unsaid, the cube's grass and blossom */
export const SCENE_KEYS = Object.freeze({
  coast: Object.freeze({ turf: 'sand' }),
  dunes: Object.freeze({ land: 'sand', turf: 'sand', grove: 'cactus' }),
  snowfield: Object.freeze({ land: 'snow', turf: 'snow', grove: 'frost' }),
  corniche: Object.freeze({ turf: 'sand', grove: 'palm' }),
  campagna: Object.freeze({ land: 'sand', grove: 'pine' }),
});
/**
 * THE LANDMARKS a strip may stand far behind its lane (`side.landmark`: { kind, at? }, `at` metres along the lane, its
 * middle by default): a place's one giant thing, the focal piece the stretch is remembered by
 * (docs/side-scroll-backgrounds.md "a focal piece and quiet around it"), drawn flat in the strip's shapes, at the depth
 * of a far row and taken into the air with it, painted as tall in the frame as a painter would stand it there.
 *   minaret       a square tower of a great mosque on the sea: its shaft in panels of tile, a gallery, a lantern under a
 *                 dome and its finial, the prayer hall long and low beside it under green tile (Hassan II's, Casablanca)
 *   amphitheatre  an amphitheatre's oval wall: three storeys of arches and an attic over them, its outer ring broken
 *                 down on one side to the storey under it (the Colosseum, Rome)
 * A new landmark is a row and its drawing.
 */
/**
 * THE SETS a strip may build between its lane and its land (`side.set`: one of SIDE_SETS): the place's playable stage,
 * in 3D and at its true size, the picture's middle. Its wall stands behind the lane with its openings, its floor laid in
 * its paving under the fight; the land, the sea and the landmark are seen through its openings and over its top, the
 * depth behind it. Every face is baked under the strip's key, as the rest of it is.
 *   medina  a whitewashed wall in bays (a horseshoe arch open to what is beyond, or a blind bay with a grille and a
 *           lantern) on a dado of zellige, Moroccan stepped merlons along its top, a tall gate under a tiled frame at
 *           its middle; an esplanade of pale marble in squares, bordered in tile (Casablanca)
 *   piazza  a travertine arcade: round arches on piers, a pilaster up each pier, the entablature over them and a
 *           balustrade on top; a floor of dark cobbles (Rome)
 * A new set is a row and its drawing.
 */
export const SIDE_SETS = Object.freeze({
  medina: Object.freeze({ reads: 'a whitewashed medina wall in bays of horseshoe arches over zellige, stepped merlons, a gate; a marble esplanade', x: -5, deep: 0.55, h: 3.0, bay: 3.2, gate: Object.freeze({ w: 4.6, h: 5.4 }), border: 0.45,
    // (its fires, a pair mirrored about the set's middle: a torch on a bracket each side of the gate)
    fires: Object.freeze([Object.freeze({ kind: 'torch', y: 2.75, out: 0.35, z: 2.4 })]),
    // (its weather: a lime render over the rammed earth, fallen away in patches to its ochre; damp at its foot, streaks under its merlons)
    weather: Object.freeze({ top: 3.0, foot: 0.9, damp: 0.2, dampTint: Object.freeze([0.88, 0.8, 0.64]), streak: Object.freeze({ every: 0.8, len: 1.3, dark: 0.14 }), soot: 0.55, vary: 0.04,
      dress: Object.freeze({ cut: 'render', under: 0.7, loss: 0.08, rows: 6, cols: 2, metres: 3, wear: Object.freeze({ grit: 0.16, spall: 0.12, pit: 0.08 }) }),
      // (its floor: marble slabs in a running bond, each its own tone; the lane walked pale, dust along the wall's foot,
      // ash under the torches; the slabs' own joints, so the paving draws its border alone)
      floor: Object.freeze({ cell: 1.2, wear: 0.06, foot: 1.5, dust: 0.12, mottle: 0.09, ash: 0.35, joints: false, dress: Object.freeze({ rows: 3, cols: 2, metres: 2.4, tool: 'none', vary: 18, wear: Object.freeze({ grit: 0.22, spall: 0.12, pit: 0.06 }) }) }) }) }),
  piazza: Object.freeze({ reads: 'a travertine arcade of round arches, pilasters and a balustrade over them; a floor of dark cobbles', x: -5.5, deep: 0.8, h: 4.6, bay: 3.6, border: 0.5,
    // (a brazier on its legs out on the cobbles each side of the middle)
    fires: Object.freeze([Object.freeze({ kind: 'brazier', y: 5.4, out: 1.3, z: 1.0 })]),
    // (its weather: travertine ashlar, its base rusticated; damp and green at its foot, streaks under its cornice)
    weather: Object.freeze({ top: 3.75, foot: 1.2, damp: 0.3, dampTint: Object.freeze([0.76, 0.8, 0.66]), streak: Object.freeze({ every: 0.7, len: 1.8, dark: 0.2 }), soot: 0.35, vary: 0.05,
      dress: Object.freeze({ rows: 5, cols: 2, metres: 2.4, base: 1.15 }),
      // (its floor: basalt setts in courses (the city's sampietrini), worn smooth down the lane, dust and damp along the
      // arcade's foot, ash round the braziers; the setts' own joints, so the paving draws its bands alone)
      floor: Object.freeze({ cell: 1, wear: 0.1, foot: 1.6, dust: 0.16, mottle: 0.09, ash: 0.6, joints: false, dress: Object.freeze({ cut: 'setts', rows: 10, cols: 8, metres: 1.2, vary: 24, wear: Object.freeze({ grit: 0.45, spall: 0.35, pit: 0.25 }) }) }) }) }),
});
export const SIDE_LANDMARKS = Object.freeze({
  minaret: Object.freeze({ reads: 'a great mosque\'s square minaret on the sea, its prayer hall beside it', x: -62, w: 3, h: 17 }),
  amphitheatre: Object.freeze({ reads: 'an amphitheatre\'s oval wall in three storeys of arches and an attic, broken down on one side', x: -56, w: 46, h: 19 }),
});
// (snow: the land's own colour taken most of the way to a cool white)
const SNOW_RGB = Object.freeze([246, 248, 255]);
/** The family each cube's side strip is drawn in. */
export const SIDE_SHAPES = Object.freeze({ 'sherbet-orchard': 'scoops' });
const cubeIdOf = (c) => (typeof c === 'string' ? c : isObj(c) ? c.from ?? c.id ?? null : null);
/** A strip's shape family: its own word, else its cube's; null: none (drawn as it was). */
export function sideShapes(cube, own) {
  const f = own ?? SIDE_SHAPES[cubeIdOf(cube)] ?? null;
  if (f !== null && !SHAPE_FAMILIES[f]) no(`side.shapes is one of: ${Object.keys(SHAPE_FAMILIES).join(', ')}`);
  return f;
}
/** The side camera a shaped strip is framed by: nearly level and looking a little over the hero, so the sky and the far
 * rows are in the frame (the default looks down at the lane and shows mostly ground). */
export const SHAPED_CAMERA = Object.freeze({ dist: 11, tilt: 0.08, lookH: 1.8, vfov: 32.64 });
/** The words a level's side camera takes for a shaped strip ({} for none). */
export const sideCameraWords = (cube, own) => (sideShapes(cube, own) ? { tilt: SHAPED_CAMERA.tilt, lookH: SHAPED_CAMERA.lookH } : {});
// the scoops' measures: three rows of domes (their depth, widths and heights over the land's base, how far each is
// taken into the air), the crowns, the clouds, the scallops under a floor's turf
const SCOOPS = Object.freeze({
  // (a STAIR of silhouettes, docs/side-scroll-backgrounds.md: each nearer row's crests stand under the farther row's in
  // the frame, so every row shows its own edge against the one behind it and the sky keeps a quarter of the picture)
  rows: Object.freeze([
    { x: -115, w: [60, 104], h: [9, 15], lap: 0.7, ramp: 'far', t: 0.55, haze: 0.55, group: 'side:range' },
    { x: -44, w: [24, 40], h: [4.5, 7.5], lap: 0.76, ramp: 'grass', t: 0.74, haze: 0.34, group: 'side:hills' },
    { x: -22, w: [12, 20], h: [2.4, 4.2], lap: 0.8, ramp: 'grass', t: 0.62, haze: 0.16, group: 'side:hills' },
  ]),
  // THE LIGHT, as shapes (the seventh generation's principles turned into silhouettes: one key every shape agrees on,
  // the air between the rows, contact where things meet). The key comes from up the lane (+y) and above: each dome
  // wears a lit cap toward it, each crown its light on that side; mist pools at a row's foot; a thing on the ground
  // lays a soft shadow down the lane from the light; the turf's lip shades the dirt under it; a floor's edge catches
  // the light
  light: Object.freeze({ side: 1, cap: 0.62, capLift: 0.3, gain: 0.55, mist: 0.32, mistH: 0.34, shadow: 0.2, lip: 0.14, rim: 0.05 }),
  // (the clouds high in the sky the rows leave, each a few puffs on a flat base that is a step into the shade)
  crown: Object.freeze({ r: [0.5, 1.05] }), cloud: Object.freeze({ every: [26, 50], x: -150, z: [17, 30], w: [12, 24] }),
  // (THE MOTION, channels/ambient.js: the clouds drift a few metres over a minute and more; the blossom breathes in the breeze)
  motion: Object.freeze({ 'side:clouds': Object.freeze({ amp: [0, 7, 0.4], period: 84, spread: 0.02 }), 'side:blossom': Object.freeze({ amp: [0, 0.05, 0.035], period: 3.6, spread: 0.9 }),
    'side:canopy': Object.freeze({ amp: [0, 0.09, 0.05], period: 4.8, spread: 0.45 }), 'side:shimmer': Object.freeze({ amp: [0, 0.5, 0], period: 5.5, spread: 0.8, depth: 0.8, beat: 2.6 }),
    'side:boat': Object.freeze({ amp: [0, 6, 0.06], period: 38, spread: 0 }) }),
  // (the water's bands, near to far: [x, its tone toward the sky's pale end]; the sea's to the horizon; a glint's size)
  water: Object.freeze({ lake: Object.freeze([[-9, 0.25], [-15, 0.42], [-23, 0.58], [-33, 0.7], [-41, 0.8]]), sea: Object.freeze([[-9, 0.2], [-16, 0.34], [-30, 0.5], [-60, 0.66], [-110, 0.8], [-175, 0.9]]), drop: 1.6, glint: Object.freeze([0.8, 2.6]) }),
  scallop: 0.27, bud: [0.1, 0.2],
});

export const SIDE = Object.freeze({
  under: 8,                              // m a column runs below the lowest top (out of the frame)
  cap: 0.24, dirt: 0.62,                 // the terrain's turf and dirt bands
  bed: [0.34, 0.66], joint: [0.8, 1.7],  // the rock's beds and the joints along them
  course: 0.42, stone: [0.7, 1.35],      // a built run's ashlar: its courses and its stones
  cornice: 0.2,                          // its trim at the top
  dressed: 6,                            // m below a top the bands and joints run; under that one plain face
  pad: 16,                               // m of ground past each end of the lane
  terrace: Object.freeze({ back: -9, front: -2.4, drop: 0.85, step: 1.5 }),
  hills: Object.freeze({ crest: -27, foot: -13, rise: [2.5, 8], period: 28, step: 2, crown: [5, 10], haze: 0.22 }),
  range: Object.freeze({ crest: -115, foot: -70, rise: [14, 36], period: 64, step: 4, haze: 0.5 }),
  fore: Object.freeze({ x: 5.2, every: [14, 24], len: [1.6, 3.2], margin: 3, shade: 0.72 }),
  // THE DRESS of the land behind the lane (docs/side-strip-principles.md): the terrace laid in SLICES `cell` metres
  // long, A (a grove: trees of unlike sizes, a bush, a stone) and B (open ground that lets A be seen), ordered by the
  // walls' rule; tufts along its front edge, where the land passes fastest; clouds low over the range; and where the
  // lane goes, a small tower at the terrace's back past its end
  dress: Object.freeze({ cell: 9, trees: [2, 3], tree: Object.freeze({ r: [0.5, 1.05], h: [1.3, 2.4], trunk: [0.6, 1.1], back: [0.8, 3.4], haze: 0.1 }), bush: [0.5, 0.95], stone: [0.35, 0.7], tuft: Object.freeze({ every: [0.5, 1.3], h: [0.28, 0.6], w: 0.17 }), clouds: Object.freeze({ every: [22, 44], x: -150, z: [7, 15], w: [10, 22], h: [1.4, 2.8] }), tower: Object.freeze({ past: 2.5, w: 1.9, h: 3, roof: 1.5 }) }),
  // the KEY a side-scroller is lit by: from behind the camera and above, a little from the left, so the faces it shows
  // are the lit ones (the cube's key colour, ambient and gains); its exposure brought to the light a lit face takes
  key: Object.freeze([0.52, -0.3, 0.8]),
});

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a, b, t) => a + (b - a) * t;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const no = (m) => { throw new Error(`geocube side: ${m}`); };
// how far a shaped strip's terrace is taken into the air (toward the sky's own colour)
const TERRACE_AIR = 0.24;

/** The ground past the lane's ends: from the first step's foot back `pad` metres, from the last step's foot on. */
export function sidePads(boxes, length) {
  const ys = boxes.map((b) => [b.min[1], b.max[1]]), lo = Math.min(...ys.map((y) => y[0])), hi = Math.max(...ys.map((y) => y[1]));
  return [
    { min: [-1.5, r5(-SIDE.pad), -0.5], max: [1.5, r5(lo), 0], role: 'terrain' },
    { min: [-1.5, r5(hi), -0.5], max: [1.5, r5(length + SIDE.pad), 0], role: 'terrain' },
  ];
}

/** Boxes into runs: one run while the boxes touch along the lane at one top and one role. */
export function sideRuns(boxes) {
  const B = [...boxes].sort((a, b) => a.min[1] - b.min[1] || a.max[2] - b.max[2]), runs = [];
  for (const b of B) {
    const role = b.role === 'built' ? 'built' : 'terrain', last = runs[runs.length - 1];
    if (last && last.role === role && Math.abs(last.top - b.max[2]) < 1e-3 && b.min[1] <= last.y1 + 1e-3) {
      last.y1 = Math.max(last.y1, b.max[1]); last.lo = Math.min(last.lo, b.min[2]);
      last.x0 = Math.min(last.x0, b.min[0]); last.x1 = Math.max(last.x1, b.max[0]);
    } else runs.push({ y0: b.min[1], y1: b.max[1], x0: b.min[0], x1: b.max[0], top: b.max[2], lo: b.min[2], role });
  }
  return runs;
}

function readSide(m) {
  const S = m.side;
  if (!isObj(S)) no('side is { length, boxes: [{ min, max, role? }] }: the course a side camera plays, on a lane along +y');
  if (!(Number.isFinite(S.length) && S.length > 0)) no('side.length is the lane\'s metres');
  if (!Array.isArray(S.boxes) || !S.boxes.length) no('side.boxes are the course\'s boxes');
  if (S.scenery !== undefined) for (const v of [S.scenery].flat()) if (!SCENERIES[v]) no(`side.scenery is one of ${Object.keys(SCENERIES).join(', ')}, or a list of them laid on the strip's segments`);
  if (S.fore !== undefined && S.fore !== false) no('side.fore is false (no low shapes before the lane: a camera that stands among them), or left out');
  if (S.set !== undefined && !SIDE_SETS[S.set]) no(`side.set is one of ${Object.keys(SIDE_SETS).join(', ')}: the place's stage built between the lane and the land`);
  if (S.landmark !== undefined && !(isObj(S.landmark) && SIDE_LANDMARKS[S.landmark.kind] && Object.keys(S.landmark).every((k) => k === 'kind' || k === 'at') && (S.landmark.at === undefined || Number.isFinite(S.landmark.at)))) no(`side.landmark is { kind: ${Object.keys(SIDE_LANDMARKS).join(' | ')}, at?: metres along the lane }`);
  for (const b of S.boxes) if (!Array.isArray(b.min) || !Array.isArray(b.max) || b.min.length !== 3 || b.max.length !== 3) no('a side box is { min: [x, y, z], max: [x, y, z], role? }');
  return S;
}

/** The cube's outside card and ramps, and its light as a bake. */
function lookOf(m) {
  const cube = readGeocube(m.cube ?? SIDE_CUBE), low = lowerGeocube(cube, 'outside');
  const { st } = outTrailStyle({ kit: low.kit }), R = geocubeRamps(cube), Lt = st.light;
  const L = ((v) => { const l = Math.hypot(...v); return v.map((x) => x / l); })(SIDE.key), amb = hexRgb(Lt.ambient).map((v) => v * (Lt.fill ?? 0.6)), key = hexRgb(Lt.key.color).map((v) => v * (Lt.sunGain ?? 1));
  const expose = 1.05 / ((amb[0] + amb[1] + amb[2]) / 3 + 0.8 * (key[0] + key[1] + key[2]) / 3);
  const hexes = (h) => h.map((x) => hexRgb(x).map((v) => v * 255));
  const ramps = { grass: st.palette.grass, soil: st.palette.soil, rock: st.palette.rock, foliage: st.palette.foliage, far: st.palette.far, sky: st.palette.sky, sand: st.palette.sand ?? st.palette.soil,
    stone: hexes(R.stone), trim: hexes(R.trim), accent: hexes(R.accent) };
  // a ramp at t (0 its dark end, 1 its light)
  const at = (name, t) => { const r = ramps[name], u = Math.max(0, Math.min(1, t)) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(u)); return r[i].map((c, k) => lerp(c, r[i + 1][k], u - i)); };
  const lit = (rgb, n, k = 1) => rgbHex(rgb.map((c, i) => (c / 255) * (amb[i] + key[i] * Math.max(0, dot(n, L))) * expose * k));
  // (a colour seen through the air: toward the horizon by `k`)
  const horizon = st.palette.sky[st.palette.sky.length - 1], hazed = (hex, k) => rgbHex(hexRgb(hex).map((v, i) => lerp(v, horizon[i] / 255, k)));
  // (AERIAL PERSPECTIVE, a shaped strip's: a far thing goes toward the SKY'S OWN COLOUR, not toward white, so distance
  // is told by hue and the land keeps its chroma; and the key's colour, for what the light touches)
  const air = st.palette.sky[Math.floor((st.palette.sky.length - 1) / 2)], aired = (hex, k) => rgbHex(hexRgb(hex).map((v, i) => lerp(v, air[i] / 255, k)));
  const warm = hexRgb(Lt.key.color), sunlit = (hex, k) => rgbHex(hexRgb(hex).map((v, i) => Math.min(1, lerp(v, Math.min(1, v * 1.18 + 0.1 * warm[i]), k))));
  return { cube, st, at, lit, hazed, aired, sunlit, sun: sunDir(Lt.key.elevation, Lt.key.azimuth) };
}

// a quad facing n, its corners turned anticlockwise seen from outside (from its normal's side)
const quad = (out, corners, n, fill, group) => {
  const [a, b, c] = corners, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  out.push({ corners: (dot(w, n) < 0 ? [...corners].reverse() : corners).map((p) => p.map(r5)), normal: n, fill, group });
};
const FACE = { top: [0, 0, 1], px: [1, 0, 0], ny: [0, -1, 0], py: [0, 1, 0] };
const n_px = FACE.px;

// the rock's beds, level across the level: a datum high over it, each bed's thickness its own die
function bedsOf(seed, hi, lo) {
  const out = [];
  let z = Math.ceil(hi) + 2, k = 0;
  while (z > lo) { const t = lerp(SIDE.bed[0], SIDE.bed[1], hash3(k, 3, seed + 11)); out.push([z - t, z, k]); z -= t; k++; }
  return out;
}

/** The face toward the camera of a span [y0, y1] at x, from top down to bottom, in its role's bands. */
function skinFront(out, look, run, { x, y0, y1, top, bottom, n, seed, beds, end = false }) {
  const { at, lit } = look;
  // (an end stands across x at one y; a front along y at one x)
  const plane = (ya, yb, za, zb) => (end ? [[x[0], ya, za], [x[1], ya, za], [x[1], ya, zb], [x[0], ya, zb]] : [[x, ya, za], [x, yb, za], [x, yb, zb], [x, ya, zb]]);
  const band = (za, zb, rgb, g, ya = y0, yb = y1) => { if (zb - za > 1e-4 && (end || yb - ya > 1e-4)) quad(out, plane(ya, yb, za, zb), n, end ? lit(rgb, FACE.px, 0.82) : lit(rgb, n), g); };
  const deep = Math.max(bottom, top - SIDE.dressed);
  if (run.role === 'built') {
    band(top - SIDE.cornice, top, at('trim', 0.72), 'side:trim');
    let k = 0;
    for (let z1 = top - SIDE.cornice; z1 > deep + 1e-4; z1 -= SIDE.course, k++) {
      const z0 = Math.max(deep, z1 - SIDE.course);
      if (end) { band(z0, z1, at('stone', 0.5 + 0.12 * (hash3(k, 7, seed) - 0.5)), 'side:stone'); continue; }
      // stones in running bond: a course's joints offset by half a stone from the course above
      let y = Math.floor(y0 / SIDE.stone[1]) * SIDE.stone[1] - (k % 2 ? SIDE.stone[1] / 2 : 0), j = 0;
      while (y < y1) {
        const len = lerp(SIDE.stone[0], SIDE.stone[1], hash3(Math.round(y * 10), k, seed + 21)), ya = Math.max(y0, y), yb = Math.min(y1, y + len);
        band(z0, z1 - 0.03, at('stone', 0.42 + 0.2 * hash3(j, k, seed + 23)), 'side:stone', ya, yb);
        band(z1 - 0.03, z1, at('stone', 0.22), 'side:mortar', ya, yb);
        y += len; j++;
      }
    }
  } else {
    band(top - SIDE.cap, top, at('grass', 0.62), 'side:turf');
    band(top - SIDE.cap - SIDE.dirt, top - SIDE.cap, at('soil', 0.5), 'side:dirt');
    // (scoops: the turf hangs over the dirt in scallops, a row of half discs under the cap)
    if (look.shapes === 'scoops' && !end) {
      // (the lip's shade on the dirt under the scallops, and the light caught along the floor's edge)
      band(top - SIDE.cap - SCOOPS.scallop - SCOOPS.light.lip, top - SIDE.cap - SCOOPS.scallop * 0.35, at('soil', 0.36), 'side:lip');
      quad(out, plane(y0, y1, top - SCOOPS.light.rim, top).map((c) => [c[0] + 0.02, c[1], c[2]]), n, look.sunlit(lit(at('grass', 0.66), FACE.top), 0.5), 'side:rim');
    }
    if (look.shapes === 'scoops' && !end) { const r = SCOOPS.scallop, n = Math.floor((y1 - y0) / (2 * r)), pad = (y1 - y0 - n * 2 * r) / 2; for (let i = 0; i < n; i++) scallop(out, x + 0.012, y0 + pad + r + i * 2 * r, top - SIDE.cap + 0.01, r, lit(at('grass', 0.62), n_px), 'side:scallop'); }
    const z1d = top - SIDE.cap - SIDE.dirt;
    for (const [b0, b1, k] of beds) {
      const za = Math.max(b0, deep), zb = Math.min(b1, z1d);
      if (zb <= za) continue;
      const shade = 0.42 + 0.22 * hash3(k, 5, seed + 31);
      if (end) { band(za, zb, at('rock', shade), 'side:rock'); continue; }
      let y = Math.floor(y0 / SIDE.joint[1]) * SIDE.joint[1] + SIDE.joint[1] * hash3(k, 9, seed + 33), j = 0;
      if (y > y0) y -= SIDE.joint[1];
      while (y < y1) {
        const len = lerp(SIDE.joint[0], SIDE.joint[1], hash3(Math.round(y * 10), k, seed + 35)), ya = Math.max(y0, y), yb = Math.min(y1, y + len);
        band(za, zb, at('rock', shade + 0.1 * (hash3(j, k, seed + 37) - 0.5)), 'side:rock', ya, yb);
        y += len; j++;
      }
    }
  }
  // under the dressed depth: one plain face, out of the frame
  if (deep > bottom) band(bottom, deep, run.role === 'built' ? at('stone', 0.3) : at('rock', 0.3), 'side:under');
}

function skinRun(out, look, run, runs, { seed, beds, bottom }) {
  const { at, lit } = look, { x0, x1, y0, y1, top } = run;
  quad(out, [[x0, y0, top], [x1, y0, top], [x1, y1, top], [x0, y1, top]], FACE.top, lit(run.role === 'built' ? at('trim', 0.62) : at('grass', 0.55), FACE.top), run.role === 'built' ? 'side:top-built' : 'side:top');
  skinFront(out, look, run, { x: x1, y0, y1, top, bottom, n: FACE.px, seed, beds });
  // (a BUILT run taller than a step is a TOWER of the place, never a bare block: a string course, round windows under its
  // cornice set in their frames, its quoins down its ends, so the face a hero climbs reads as the building it is)
  const tall = top - Math.max(...runs.filter((r) => r !== run && r.y1 >= y0 - 0.05 && r.y0 <= y1 + 0.05 && r.top < top - 1).map((r) => r.top), bottom);
  if (run.role === 'built' && look.shapes === 'scoops' && tall > 2.5) {
    const xw = x1 + 0.015, stone = at('stone', 0.42), trim = at('trim', 0.72);
    for (let z = top - 2.6; z > top - Math.min(tall, SIDE.dressed) + 0.6; z -= 2.6) quad(out, [[xw, y0, z - 0.12], [xw, y1, z - 0.12], [xw, y1, z], [xw, y0, z]], FACE.px, lit(trim, FACE.px, 0.92), 'side:trim');
    for (let y = y0 + 1.6, k = 0; y < y1 - 1.2; y += 3.1, k++) {
      const zc = top - 1.35 - (k % 2) * 0.12;
      disc(out, xw + 0.004, y, zc, 0.62, lit(trim, FACE.px, 0.95), 'side:trim');
      disc(out, xw + 0.008, y, zc, 0.44, lit(at('stone', 0.12), FACE.px, 0.7), 'side:window');
      quad(out, [[xw + 0.01, y - 0.5, zc - 0.62], [xw + 0.01, y + 0.5, zc - 0.62], [xw + 0.01, y + 0.5, zc - 0.5], [xw + 0.01, y - 0.5, zc - 0.5]], FACE.px, lit(trim, FACE.top), 'side:trim');
    }
    const quoin = lit(stone.map((v, i) => v + (trim[i] - v) * 0.35), FACE.px);
    for (const [ye, dir] of [[y0, 1], [y1, -1]]) for (let z = top - SIDE.cornice, k = 0; z > top - Math.min(tall, SIDE.dressed); z -= 0.6, k++) {
      const w = k % 2 ? 0.5 : 0.8, a = dir > 0 ? ye : ye - w, b = dir > 0 ? ye + w : ye;
      quad(out, [[xw + 0.006, a, z - 0.56], [xw + 0.006, b, z - 0.56], [xw + 0.006, b, z], [xw + 0.006, a, z]], FACE.px, quoin, 'side:stone');
    }
  }
  // an end shows where its neighbour stands lower (or none does): from the neighbour's top up
  for (const [y, n, side] of [[y0, FACE.ny, -1], [y1, FACE.py, 1]]) {
    const next = runs.filter((r) => r !== run && (side < 0 ? Math.abs(r.y1 - y) < 0.05 : Math.abs(r.y0 - y) < 0.05) && r.x0 <= x0 + 1e-3 && r.x1 >= x1 - 1e-3);
    const from = next.length ? Math.max(...next.map((r) => r.top)) : bottom;
    if (from < top - 1e-3) skinFront(out, look, run, { x: [x0, x1], y0: y, y1: y, top, bottom: from, n, seed, beds, end: true });
  }
}

// the floor's height along the lane, for what stands behind and before it: the lowest top within `w` metres
const topNear = (runs, y, w) => { let t = Infinity; for (const r of runs) if (r.y1 >= y - w && r.y0 <= y + w) t = Math.min(t, r.top); return Number.isFinite(t) ? t : 0; };

// FLAT SHAPES, facing the camera (a shape family's silhouettes): a disc, a half disc (a dome up, or a scallop down)
const arcPts = (x, y, z, r, a0, a1, n, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x, y + r * Math.cos(a), z + ry * Math.sin(a)]; });
const disc = (out, x, y, z, r, fill, group) => out.push({ corners: arcPts(x, y, z, r, 0, 2 * Math.PI * (11 / 12), 11).map((p) => p.map(r5)), normal: FACE.px, fill, group });
// a dome of half-width r and height h standing on z, drawn down to `foot` (its base a rectangle under it)
// (a big dome is cut finer: its arc never shows a facet at the size it is seen)
const dome = (out, x, y, z, r, h, foot, fill, group) => out.push({ corners: [...arcPts(x, y, z, r, 0, Math.PI, Math.max(10, Math.min(28, Math.round(Math.max(r, h) * 0.6))), h), [x, y - r, foot], [x, y + r, foot]].map((p) => p.map(r5)), normal: FACE.px, fill, group });
const scallop = (out, x, y, z, r, fill, group) => out.push({ corners: arcPts(x, y, z, r, Math.PI, 2 * Math.PI, 6).map((p) => p.map(r5)), normal: FACE.px, fill, group });
// a scoop tree: a trunk under three discs (the crown and a smaller one each side), a paler disc for its light
function scoopTree(out, look, { x, y, z, r, trunk, tone = 0, haze = 0, group, crown = group, frost = false }) {
  const { lit } = look, at = frost ? (n, t) => (n === 'foliage' ? look.at(n, t).map((v, i) => lerp(v, SNOW_RGB[i], 0.72)) : look.at(n, t)) : look.at, veil = (hex) => (haze ? look.hazed(hex, haze) : hex), tw = Math.max(0.1, r * 0.12), cz = z + trunk + r * 0.8;
  quad(out, [[x, y - tw, z - 0.3], [x, y + tw, z - 0.3], [x, y + tw, cz], [x, y - tw, cz]], FACE.px, veil(lit(at('soil', 0.3), FACE.px)), group);
  const body = veil(lit(at('foliage', 0.44 + tone), FACE.top)), light = veil(lit(at('foliage', 0.58 + tone), FACE.top));
  disc(out, x + 0.02, y - r * 0.62, cz - r * 0.28, r * 0.62, body, crown);
  disc(out, x + 0.02, y + r * 0.66, cz - r * 0.34, r * 0.56, body, crown);
  disc(out, x + 0.04, y, cz, r, body, crown);
  disc(out, x + 0.06, y + SCOOPS.light.side * r * 0.28, cz + r * 0.3, r * 0.42, look.sunlit ? look.sunlit(light, SCOOPS.light.gain * 0.5) : light, crown);
}
// a cactus in the scoops' family: a capsule of a trunk and two arms, each a body under a round cap, in the cube's accent
function cactus(out, look, { x, y, z, h, group }) {
  const { at, lit } = look, w = 0.24 + h * 0.06, body = lit(at('accent', 0.42), FACE.px), lightC = lit(at('accent', 0.6), FACE.px);
  const capsule = (cy, z0, z1, r) => { quad(out, [[x, cy - r, z0], [x, cy + r, z0], [x, cy + r, z1], [x, cy - r, z1]], FACE.px, body, group); disc(out, x + 0.01, cy, z1, r, body, group); quad(out, [[x + 0.02, cy + r * 0.15, z0 + 0.1], [x + 0.02, cy + r * 0.55, z0 + 0.1], [x + 0.02, cy + r * 0.55, z1], [x + 0.02, cy + r * 0.15, z1]], FACE.px, lightC, group); };
  capsule(y, z - 0.3, z + h, w);
  capsule(y - w * 2.1, z + h * 0.42, z + h * 0.72, w * 0.62); quad(out, [[x - 0.01, y - w * 2.1, z + h * 0.36], [x - 0.01, y, z + h * 0.36], [x - 0.01, y, z + h * 0.48], [x - 0.01, y - w * 2.1, z + h * 0.48]], FACE.px, body, group);
  capsule(y + w * 2.0, z + h * 0.55, z + h * 0.85, w * 0.55); quad(out, [[x - 0.01, y, z + h * 0.5], [x - 0.01, y + w * 2.0, z + h * 0.5], [x - 0.01, y + w * 2.0, z + h * 0.6], [x - 0.01, y, z + h * 0.6]], FACE.px, body, group);
}
// a palm in the scoops' family: a slim trunk leaning and curving up in rings, its crown a burst of fronds, each a long
// leaf arched out and drooping, under a round cluster of dates; the fronds lit toward the key on the upper side
function palm(out, look, { x, y, z, h, lean = 0, haze = 0, group, crown = group }) {
  const { at, lit } = look, veil = (hex) => (haze ? look.hazed(hex, haze) : hex), tw = 0.13 + h * 0.012, n = 7;
  const top = [y + lean * h * 0.35, z + h];
  const P = (u) => [y + lean * h * 0.35 * u * u, z + h * u];
  for (let i = 0; i < n; i++) {
    const [ya, za] = P(i / n), [yb, zb] = P((i + 1) / n), w = tw * (1 - 0.25 * (i / n));
    quad(out, [[x, ya - w, za - (i ? 0 : 0.3)], [x, ya + w, za - (i ? 0 : 0.3)], [x, yb + w * 0.92, zb], [x, yb - w * 0.92, zb]], FACE.px, veil(lit(at('soil', i % 2 ? 0.42 : 0.36), FACE.px)), group);
  }
  const body = veil(lit(at('foliage', 0.4), FACE.top)), light = veil(look.sunlit(lit(at('foliage', 0.56), FACE.top), SCOOPS.light.gain * 0.4));
  // (the fronds: out to each side and up, arched and drooping, the near ones longer)
  const fronds = [[-1, 0.15, 1.0], [-1, 0.55, 0.85], [-1, -0.25, 0.9], [1, 0.1, 1.0], [1, 0.6, 0.8], [1, -0.3, 0.92], [0.15, 1, 0.55]];
  fronds.forEach(([dy, up, k], f) => {
    const len = h * 0.36 * k, m = 8, upper = [], lower = [];
    for (let j = 0; j <= m; j++) {
      const t = j / m, along = len * t, rise = len * (up * t - 0.75 * t * t * (1 - up * 0.4)), w = 0.28 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * k + 0.02;
      const cy = top[0] + dy * along, cz = top[1] + rise;
      upper.push([x + 0.02 + f * 0.003, cy, cz + w]); lower.push([x + 0.02 + f * 0.003, cy, cz - w * 0.6]);
    }
    // (a strip of quads along the leaf: each convex, however the leaf arches)
    for (let j = 0; j < m; j++) quad(out, [lower[j], lower[j + 1], upper[j + 1], upper[j]], FACE.px, f % 3 === 1 ? light : body, crown);
  });
  disc(out, x + 0.05, top[0], top[1] - 0.12, 0.26, veil(lit(at('accent', 0.4), FACE.px)), group);
}
// an umbrella pine in the scoops' family: a bare trunk leaning, forking under the crown, the crown one broad flat dome
// with its shaded underside, a lit cap toward the key
function umbrellaPine(out, look, { x, y, z, h, r, lean = 0, haze = 0, group, crown = group }) {
  const { at, lit } = look, veil = (hex) => (haze ? look.hazed(hex, haze) : hex), tw = 0.12 + h * 0.016, ty = y + lean * h * 0.4, cz = z + h;
  quad(out, [[x, y - tw, z - 0.3], [x, y + tw, z - 0.3], [x, ty + tw * 0.7, cz - r * 0.2], [x, ty - tw * 0.7, cz - r * 0.2]], FACE.px, veil(lit(at('soil', 0.34), FACE.px)), group);
  for (const d of [-1, 1]) quad(out, [[x, ty - tw * 0.5, cz - r * 0.3], [x, ty + tw * 0.5, cz - r * 0.3], [x, ty + d * r * 0.45 + tw * 0.4, cz - 0.05], [x, ty + d * r * 0.45 - tw * 0.4, cz - 0.05]], FACE.px, veil(lit(at('soil', 0.3), FACE.px)), group);
  const under = veil(lit(at('foliage', 0.3), FACE.top)), body = veil(lit(at('foliage', 0.44), FACE.top)), cap = veil(look.sunlit(lit(at('foliage', 0.58), FACE.top), SCOOPS.light.gain * 0.5));
  out.push({ corners: arcPts(x + 0.02, ty, cz + 0.05, r * 1.02, Math.PI, 2 * Math.PI, 12, r * 0.22).map((p) => p.map(r5)), normal: FACE.px, fill: under, group: crown });
  dome(out, x + 0.03, ty, cz, r, r * 0.48, cz - 0.01, body, crown);
  dome(out, x + 0.04, ty + SCOOPS.light.side * r * 0.2, cz + r * 0.16, r * 0.55, r * 0.26, cz + r * 0.15, cap, crown);
}
// THE SET (SIDE_SETS): the place's stage between the lane and the land, built as boxes and arches seen from the camera's
// side (their fronts, their tops, their reveals and their ends), then its floor's paving over the lane's run
/** → the set's fires ({ kind, at }), its faces pushed onto `out`, weathered where its row says how (weatherSet) */
function setFaces(out, look, opts) {
  const n0 = out.length, B = buildSet(out, look, opts), T = SIDE_SETS[opts.kind];
  if (T.weather) out.push(...weatherSet(out.splice(n0), look, T, { ...opts, ...B }));
  return B.fires;
}
// the set built: → { fires, walls: the fills of its wall faces (what its dress is laid on) }
function buildSet(out, look, { kind, y0, y1, seed, xNear, z0 }) {
  const T = SIDE_SETS[kind], { at, lit } = look, G = 'side:set', wx = T.x, bx = wx - T.deep, Z = z0;
  const nrm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
  const front = (ya, yb, za, zb, rgb, x = wx, k = 1) => { if (yb - ya > 1e-4 && zb - za > 1e-4) quad(out, [[x, ya, za], [x, yb, za], [x, yb, zb], [x, ya, zb]], FACE.px, lit(rgb, FACE.px, k), G); };
  const top = (ya, yb, z, rgb, xa = bx, xb = wx) => quad(out, [[xb, ya, z], [xb, yb, z], [xa, yb, z], [xa, ya, z]], FACE.top, lit(rgb, FACE.top), G);
  const end = (y, n, za, zb, rgb, xa = bx, xb = wx) => quad(out, [[xa, y, za], [xb, y, za], [xb, y, zb], [xa, y, zb]], n, lit(rgb, n, 0.9), G);
  // an ARCH through the wall: the spandrels between its curve and `zt`, its intrados (the reveal under the curve), its
  // jambs' reveals; the opening itself left open, so what is beyond is seen through it
  const arch = (yc, r, zs, zt, rgb, reveal, { horseshoe = 0 } = {}) => {
    const n = 12, a0 = -horseshoe, a1 = Math.PI + horseshoe, P = arcPts(wx, yc, zs, r, a0, a1, n);
    for (let i = 0; i < n; i++) {
      const [, ya, za] = P[i], [, yb, zb] = P[i + 1];
      // (the spandrel: from the curve up to the wall's top, a convex quad a segment; under the springing a horseshoe's
      // lip from the curve out to the jamb)
      if (za >= zs - 1e-6 && zb >= zs - 1e-6) quad(out, [[wx, ya, za], [wx, yb, zb], [wx, yb, zt], [wx, ya, zt]], FACE.px, lit(rgb, FACE.px), G);
      else { const yj = ya < yc ? yc - r : yc + r; quad(out, [[wx, ya, za], [wx, yb, zb], [wx, yj, Math.max(zb, za)], [wx, yj, Math.min(za, zb)]], FACE.px, lit(rgb, FACE.px), G); }
      const am = (a0 + ((a1 - a0) * (i + 0.5)) / n), nn = nrm([0, -Math.cos(am), -Math.sin(am)]);
      quad(out, [[wx, ya, za], [wx, yb, zb], [bx, yb, zb], [bx, ya, za]], nn, lit(reveal, nn, 0.85), G);
    }
    const zl = zs - Math.sin(horseshoe) * r;
    for (const [y, nn] of [[yc - r, FACE.py], [yc + r, FACE.ny]]) quad(out, [[wx, y, Z], [bx, y, Z], [bx, y, zl], [wx, y, zl]], nn, lit(reveal, nn, 0.8), G);
  };
  const order = sliceOrder(Math.ceil((y1 - y0) / T.bay), seed + 131);
  const mid = (y0 + y1) / 2;
  // (its fires, mirrored about its middle: the page's fire channel lights them where the world asks for fire)
  const fires = (T.fires || []).flatMap((f) => [-1, 1].map((s) => ({ kind: f.kind, at: [r5(wx + f.out), r5(mid + s * f.y), r5(Z + f.z)] })));
  if (kind === 'medina') {
    const lime = [247, 241, 228], wash = (t) => at('stone', t).map((v, i) => lerp(v, lime[i], 0.72)), wall = wash(0.9), shade = wash(0.62), tileA = at('foliage', 0.4), tileB = at('accent', 0.55), tileC = at('stone', 0.94), dark = at('stone', 0.12), dado = 0.85;
    // the gate's bay at the middle, the others A (an arch) and B (a blind bay) in the walls' order
    const gate = { y0: mid - T.gate.w / 2, y1: mid + T.gate.w / 2 };
    const zellige = (ya, yb) => {
      front(ya, yb, Z, Z + dado, tileC, wx + 0.003);
      const q = 0.24;
      for (let y = Math.ceil(ya / q) * q, k = 0; y < yb - q + 1e-6; y += q, k++) for (let r = 0; r < 3; r++) if ((k + r) % 2 === 0) front(y + 0.02, y + q - 0.02, Z + 0.1 + r * q + 0.02, Z + 0.1 + (r + 1) * q - 0.02, (k + r) % 4 === 0 ? tileA : tileB, wx + 0.006);
      front(ya, yb, Z + dado - 0.06, Z + dado, tileA, wx + 0.007);
    };
    const merlons = (ya, yb, zt) => {
      for (let y = ya + 0.1; y + 0.5 < yb; y += 0.75) {
        front(y, y + 0.5, zt, zt + 0.28, wall, wx); front(y + 0.1, y + 0.4, zt + 0.28, zt + 0.46, wall, wx);
        out.push({ corners: [[wx, y + 0.18, zt + 0.46], [wx, y + 0.32, zt + 0.46], [wx, y + 0.25, zt + 0.58]].map((p) => p.map(r5)), normal: FACE.px, fill: lit(wall, FACE.px), group: G });
        top(y, y + 0.5, zt + 0.28, shade, wx - 0.3, wx); top(y + 0.1, y + 0.4, zt + 0.46, shade, wx - 0.3, wx);
      }
    };
    let y = y0, b = 0;
    while (y < y1) {
      if (y < gate.y1 && y + T.bay > gate.y0) {
        // (the bay before the gate is cut short, so the gate stands at the middle)
        const ya = y, yb = gate.y0;
        if (yb - ya > 0.3) { front(ya, yb, Z, Z + T.h, wall); top(ya, yb, Z + T.h, shade); zellige(ya, yb); merlons(ya, yb, Z + T.h); }
        // THE GATE: a tall block, its great horseshoe arch under a frame of tile, merlons on top
        const G0 = gate.y0, G1 = gate.y1, gh = T.gate.h, r = 1.25, gc = mid, zs = Z + 2.7;
        front(G0, gc - r, Z, Z + gh, wall, wx + 0.25); front(gc + r, G1, Z, Z + gh, wall, wx + 0.25);
        quad(out, [[wx + 0.25, G0, Z + gh], [wx + 0.25, G1, Z + gh], [bx, G1, Z + gh], [bx, G0, Z + gh]], FACE.top, lit(shade, FACE.top), G);
        for (const [yy, nn] of [[G0, FACE.ny], [G1, FACE.py]]) end(yy, nn, Z, Z + gh, shade, bx, wx + 0.25);
        // (the gate stands a little proud of the wall)
        const gx = wx + 0.25, P = arcPts(gx, gc, zs, r, -0.35, Math.PI + 0.35, 14);
        for (let i = 0; i < 14; i++) {
          const [, ya2, za2] = P[i], [, yb2, zb2] = P[i + 1];
          if (za2 >= zs - 1e-6 && zb2 >= zs - 1e-6) quad(out, [[gx, ya2, za2], [gx, yb2, zb2], [gx, yb2, Z + gh], [gx, ya2, Z + gh]], FACE.px, lit(wall, FACE.px), G);
          else { const yj = ya2 < gc ? gc - r : gc + r; quad(out, [[gx, ya2, za2], [gx, yb2, zb2], [gx, yj, Math.max(za2, zb2)], [gx, yj, Math.min(za2, zb2)]], FACE.px, lit(wall, FACE.px), G); }
          const am = -0.35 + ((Math.PI + 0.7) * (i + 0.5)) / 14, nn = nrm([0, -Math.cos(am), -Math.sin(am)]);
          quad(out, [[gx, ya2, za2], [gx, yb2, zb2], [bx, yb2, zb2], [bx, ya2, za2]], nn, lit(shade, nn, 0.85), G);
        }
        // (its frame of tile, the alfiz: bands up each side and across over the arch)
        front(gc - r - 0.42, gc - r - 0.16, Z + 0.9, zs + r + 0.55, tileA, gx + 0.004); front(gc + r + 0.16, gc + r + 0.42, Z + 0.9, zs + r + 0.55, tileA, gx + 0.004);
        front(gc - r - 0.42, gc + r + 0.42, zs + r + 0.3, zs + r + 0.55, tileA, gx + 0.004);
        front(gc - r - 0.36, gc + r + 0.36, zs + r + 0.68, zs + r + 1.05, tileB, gx + 0.004);
        for (let k = 0; k < 5; k++) front(G0 + 0.15 + k * (G1 - G0 - 0.3) / 5 + 0.12, G0 + 0.15 + (k + 1) * (G1 - G0 - 0.3) / 5 - 0.12, Z + gh, Z + gh + 0.4, wall, gx);
        y = G1; b++; continue;
      }
      const ya = Math.max(y, y < gate.y0 ? y : gate.y1), yb = Math.min(y + T.bay, y < gate.y0 ? gate.y0 : y1 + T.bay), w = yb - ya;
      if (w < 0.3) { y = yb; b++; continue; }
      // (most bays an arch, open to what is beyond; a blind bay between them in the walls' order, never two together)
      const kind2 = order[b % order.length] === 'B' && b % 3 === 1 ? 'B' : 'A', yc = (ya + yb) / 2;
      top(ya, yb, Z + T.h, shade);
      merlons(ya, yb, Z + T.h);
      if (kind2 === 'A' && w > 2.6) {
        // an arch open to the sea: the piers either side with their dado, the spandrels over it
        const r = 0.95, zs = Z + 1.85;
        front(ya, yc - r, Z, Z + T.h, wall); front(yc + r, yb, Z, Z + T.h, wall);
        zellige(ya, yc - r); zellige(yc + r, yb);
        arch(yc, r, zs, Z + T.h, wall, shade, { horseshoe: 0.3 });
        front(yc - r - 0.2, yc + r + 0.2, zs + r + 0.12, zs + r + 0.3, tileA, wx + 0.004);
      } else {
        // a blind bay: its window grille and a lantern by it
        front(ya, yb, Z, Z + T.h, wall); zellige(ya, yb);
        front(yc - 0.45, yc + 0.45, Z + 1.5, Z + 2.5, dark, wx + 0.004);
        for (let k = 1; k < 4; k++) front(yc - 0.45 + k * 0.225 - 0.025, yc - 0.45 + k * 0.225 + 0.025, Z + 1.5, Z + 2.5, tileB, wx + 0.008);
        front(yc - 0.45, yc + 0.45, Z + 1.95, Z + 2.0, tileB, wx + 0.008);
        poly3(out, wx + 0.006, [[yc - 0.5, Z + 2.5], [yc + 0.5, Z + 2.5], [yc, Z + 2.85]], lit(tileA, FACE.px), G);
        const ly = yc + 1.1, lz = Z + 2.3;
        front(ly - 0.12, ly + 0.12, lz - 0.32, lz, at('accent', 0.75), wx + 0.12);
        poly3(out, wx + 0.125, [[ly - 0.14, lz], [ly + 0.14, lz], [ly, lz + 0.18]], lit(at('accent', 0.4), FACE.px), G);
      }
      y = yb; b++;
    }
    // the ESPLANADE: pale marble slabs (laid by its floor's dress in a running bond), a border of zellige along the wall's
    // foot and none across the fight
    const pave = { base: wash(0.84), joint: wash(0.66) };
    paving(out, look, { xa: bx, xb: xNear, ya: y0, yb: y1, z: Z, ...pave, step: 1.2, band: tileA, border: T.border, fine: T.weather?.floor?.joints !== false });
    return { fires, pave, wx, walls: [lit(wall, FACE.px)], stone: at('sand', T.weather?.dress?.under ?? 0.5).map((v, i) => lerp(v, [214, 168, 112][i], 0.5)).map((v, i) => lerp(v, wall[i], 0.3)), render: wall };
  }
  // THE PIAZZA's arcade: a pier between each pair of arches, its pilaster and capital, the entablature, the balustrade
  const trav = at('stone', 0.78), shade = at('stone', 0.6), trim = at('trim', 0.74), arch0 = 2.3, r = 1.1, ent = Z + arch0 + r + 0.35, bal = ent + 0.45;
  for (let y = y0; y < y1; y += T.bay) {
    const yc = y + T.bay / 2;
    front(y, yc - r, Z, ent, trav); front(yc + r, y + T.bay, Z, ent, trav);
    arch(yc, r, Z + arch0, ent, trav, shade);
    // (the archivolt round the arch, a keystone at its crown)
    poly3(out, wx + 0.004, [[yc - 0.14, Z + arch0 + r - 0.05], [yc + 0.14, Z + arch0 + r - 0.05], [yc + 0.18, Z + arch0 + r + 0.3], [yc - 0.18, Z + arch0 + r + 0.3]], lit(trim, FACE.px), G);
    // the pilaster up the pier, its base and its capital
    const py = y, pw = 0.32;
    front(py - pw, py + pw, Z, ent - 0.1, trim, wx + 0.12);
    for (const [yy, nn] of [[py - pw, FACE.ny], [py + pw, FACE.py]]) quad(out, [[wx, yy, Z], [wx + 0.12, yy, Z], [wx + 0.12, yy, ent - 0.1], [wx, yy, ent - 0.1]], nn, lit(shade, nn, 0.9), G);
    front(py - pw - 0.08, py + pw + 0.08, Z, Z + 0.3, trim, wx + 0.16);
    front(py - pw - 0.1, py + pw + 0.1, ent - 0.32, ent - 0.1, trim, wx + 0.18);
    front(yc - r - 0.1, yc - r + 0.12, Z + arch0 - 0.16, Z + arch0, trim, wx + 0.01); front(yc + r - 0.12, yc + r + 0.1, Z + arch0 - 0.16, Z + arch0, trim, wx + 0.01);
    // the balustrade: its plinth, its balusters, its rail
    front(y, y + T.bay, ent, ent + 0.12, trim, wx + 0.05);
    for (let k = 0; k < 9; k++) { const by = y + 0.3 + k * ((T.bay - 0.6) / 8); front(by - 0.07, by + 0.07, ent + 0.12, bal + 0.25, trav, wx - 0.05); disc(out, wx - 0.04, by, ent + 0.42, 0.1, lit(trav, FACE.px), G); }
    front(y, y + T.bay, bal + 0.25, bal + 0.4, trim, wx + 0.05);
  }
  // the entablature: the frieze and its cornice across the whole arcade, the cornice's top and its rail's
  front(y0, y1, ent - 0.1, ent, trim, wx + 0.2);
  top(y0, y1, ent, shade, bx, wx + 0.2);
  top(y0, y1, bal + 0.4, shade, wx - 0.2, wx + 0.05);
  // the COBBLES: dark basalt in small squares, the joints paler
  // (the setts basalt, the cube's rock taken toward its grey; sand in their joints)
  const pave = { base: at('rock', 0.34).map((v, i) => lerp(v, [84, 83, 82][i], 0.6)), joint: at('rock', 0.55).map((v, i) => lerp(v, [168, 158, 140][i], 0.5)) };
  // (a gutter of travertine along the arcade's foot, none across the fight)
  paving(out, look, { xa: bx, xb: xNear, ya: y0, yb: y1, z: Z, ...pave, step: 0.5, band: at('stone', 0.74), border: T.border, fine: T.weather?.floor?.joints !== false });
  return { fires, pave, wx, walls: [lit(trav, FACE.px)], stone: trav };
}

/**
 * THE SET'S WEATHER (a row's `weather`), what a stage's walls have and a painted set lacks (era/dirt.js, era/town-dress.js):
 *   cells    its upright faces cut into cells of `cell` metres near the lane (within `reach` of its middle), so what
 *            follows has corners to land on (and the page's occlusion and contrast with them)
 *   grime    each corner's colour taken down by its causes: the DAMP rising at its foot (`foot` metres, `damp` deep,
 *            toward `dampTint`), the rain's STREAKS hanging from its top (`top`; in stripes `streak.every` metres apart,
 *            `streak.len` long), the SOOT over each of its fires (`soot`), and each bay's own lime or stone (`vary`)
 *   dress    its walls laid with a dressed tile as relief (matte-paint/dressed.js, as a town's walls are): a lime render
 *            fallen away to the stone under it (`cut: 'render'`, `loss`) or ashlar, a rusticated course to `base` metres
 * Pure: the lattice's hash and noise, no dice.
 */
const SET_CELL = 0.6, SET_REACH = 26;
// HEADROOM: a dressed face's colour is lifted by 1/DETAIL_MEAN before the tile's relief (matte-paint/detail.js), so a
// face paler than that clips and its grime with it (a whitewash, a marble floor). Its colours taken down together, in
// linear light, till its palest corner lifts to white exactly: its clean corner drawn as it was, its grime kept
const lin1 = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb1 = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function headroom(f) {
  const all = [f.fill, ...f.cornerFills].map((h) => hexRgb(h).map(lin1)), top = Math.max(...all.flat());
  if (top <= DETAIL_MEAN) return f;
  const k = DETAIL_MEAN / top, down = (h) => rgbHex(hexRgb(h).map((v) => srgb1(lin1(v) * k)));
  return { ...f, fill: down(f.fill), cornerFills: f.cornerFills.map(down) };
}
function weatherSet(faces, look, T, { y0, y1, seed, z0: Z, fires, walls, stone, render, pave, wx }) {
  const W = T.weather, mid = (y0 + y1) / 2, out = [], wallSet = new Set(walls);
  // (an upright rectangle in a plane of x, cut into cells: each cell's corners its parent's, in the parent's winding)
  const cells = (f) => {
    const C = f.corners, x = C[0][0];
    if (C.length !== 4 || !C.every((c) => Math.abs(c[0] - x) < 1e-6)) return [f];
    const ys = C.map((c) => c[1]), zs = C.map((c) => c[2]), ya = Math.min(...ys), yb = Math.max(...ys), za = Math.min(...zs), zb = Math.max(...zs);
    if (!C.every((c) => (Math.abs(c[1] - ya) < 1e-6 || Math.abs(c[1] - yb) < 1e-6) && (Math.abs(c[2] - za) < 1e-6 || Math.abs(c[2] - zb) < 1e-6))) return [f];
    if (Math.abs((ya + yb) / 2 - mid) > SET_REACH) return [f];
    const nu = Math.max(1, Math.round((yb - ya) / SET_CELL)), nv = Math.max(1, Math.round((zb - za) / SET_CELL));
    if (nu * nv === 1) return [f];
    const uv = C.map((c) => [Math.abs(c[1] - ya) < 1e-6 ? 0 : 1, Math.abs(c[2] - za) < 1e-6 ? 0 : 1]), res = [];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const Y = (u) => ya + ((i + u) * (yb - ya)) / nu, Zz = (v) => za + ((j + v) * (zb - za)) / nv;
      res.push({ ...f, corners: uv.map(([u, v]) => [x, r5(Y(u)), r5(Zz(v))]) });
    }
    return res;
  };
  // the grime at a corner: a multiplier on its colour
  const ramp = (t) => Math.max(0, Math.min(1, t));
  const grime = (c, bayK) => {
    let m = [bayK, bayK, bayK];
    const h = c[2] - Z, damp = W.damp * ramp(1 - h / W.foot) ** 1.5;
    m = m.map((v, i) => v * (1 - damp + damp * W.dampTint[i]));
    const d = W.top - c[2];
    if (d >= -1e-6) {
      const stripe = ramp((vnoise(c[1] / W.streak.every, 0.5, seed + 211) - 0.42) * 3), k = W.streak.dark * stripe * Math.exp(-d / W.streak.len);
      m = m.map((v) => v * (1 - k));
    }
    for (const F of fires) {
      const dz = c[2] - F.at[2];
      if (dz < -0.3) continue;
      const w = 0.3 + 0.22 * Math.max(0, dz), dy = c[1] - F.at[1], dx = Math.abs(c[0] - F.at[0]);
      const k = W.soot * Math.exp(-(dy * dy) / (w * w)) * Math.exp(-Math.max(0, dz) / 1.6) * Math.exp(-dx / 1.1);
      m = m.map((v, i) => v * (1 - k * [0.78, 0.8, 0.82][i]));
    }
    return m;
  };
  const tint = (hex, m) => rgbHex(hexRgb(hex).map((v, i) => Math.min(1, v * m[i])));
  // its dress: the wall's tile and, under `base`, its rusticated course (town-dress.js's keys, its laying)
  const D = W.dress, mortar = stone.map((v) => Math.round(v * 0.68)), wear = { grit: 0.55, spall: 0.55, pit: 0.33, ...(D.wear ?? {}) };
  const dress = {
    'set:wall': { spec: { gen: 'dressed', ...(D.cut ? { cut: D.cut, render: render.map(Math.round), loss: D.loss } : { tool: 'tooled' }), stone: stone.map(Math.round), mortar, rows: D.rows, cols: D.cols, ...wear, seed: seed % 997 + 23 }, metres: D.metres },
    ...(D.base ? { 'set:base': { spec: { gen: 'dressed', stone: stone.map((v) => Math.round(v * 0.92)), mortar, rows: 2, cols: 2, tool: 'pitched', ...wear, seed: seed % 997 + 31 }, metres: 1.6 } } : {}),
  };
  const floor = W.floor ? floorWeather(W.floor, { Z, mid, seed, fires, pave, wx, damp: W.dampTint }) : null;
  for (const f0 of faces) {
    if (floor && f0.group === 'side:paving') { out.push(...floor(f0)); continue; }
    if (f0.group !== 'side:set') { out.push(f0); continue; }
    const isWall = wallSet.has(f0.fill);
    for (const f of isWall ? cells(f0) : [f0]) {
      const cy = f.corners.reduce((a, c) => a + c[1], 0) / f.corners.length, cz = f.corners.reduce((a, c) => a + c[2], 0) / f.corners.length;
      const bayK = 1 + W.vary * (hash3(Math.floor((cy - y0) / T.bay), 7, seed + 17) - 0.5) * 2;
      const g = { ...f, cornerFills: f.corners.map((c) => tint(f.fill, grime(c, bayK))) };
      out.push(isWall ? dressTownFace(headroom(g), D.base && cz < Z + D.base ? 'set:base' : 'set:wall', dress) : g);
    }
  }
  return out;
}

/**
 * THE FLOOR'S WEATHER (a set's `weather.floor`): its paving's ground cut into cells of `cell` metres near the lane, each
 * corner taken down or lifted by its causes (the lane WALKED pale and smooth by `wear`, the DUST and damp gathered along
 * the wall's foot over `foot` metres, broad STAINS of `mottle`, the ASH round each fire's foot), each cell dressed with
 * its paving's tile as relief (a slab each, or the setts in their courses) laid world-locked as a floor. Its joints and
 * bands stay as they were drawn. → (face) → the faces it becomes
 */
function floorWeather(F, { Z, mid, seed, fires, pave, wx, damp }) {
  const ramp = (t) => Math.max(0, Math.min(1, t)), tint = (hex, m) => rgbHex(hexRgb(hex).map((v, i) => Math.min(1, v * m[i])));
  const D = F.dress, wear = { grit: 0.4, spall: 0.3, pit: 0.2, ...(D.wear ?? {}) };
  const dress = { 'set:floor': { spec: { gen: 'dressed', ...(D.cut ? { cut: D.cut } : {}), face: 'floor', stone: pave.base.map(Math.round), mortar: pave.joint.map(Math.round), rows: D.rows, cols: D.cols,
    ...(D.tool ? { tool: D.tool } : {}), ...(D.vary !== undefined ? { vary: D.vary } : {}), ...wear, seed: seed % 997 + 61 }, metres: D.metres, floor: true } };
  const grime = (c) => {
    // (the lane: walked pale where the fighters stand, most at its middle)
    const lane = F.wear * ramp(1 - Math.abs(c[0]) / 1.8) * ramp(1 - Math.max(0, Math.abs(c[1] - mid) - 8) / 4);
    let m = [1 + lane, 1 + lane, 1 + lane * 0.9];
    // (the wall's foot: dust and the damp's colour gathered into it)
    const foot = F.dust * ramp(1 - (c[0] - wx) / F.foot) ** 1.4;
    m = m.map((v, i) => v * (1 - foot + foot * (damp ? damp[i] : 0.85) * 0.85));
    // (stains, broad and soft)
    const st = F.mottle * (vnoise(c[0] / 2.6, c[1] / 2.6, seed + 307) - 0.5) * 2;
    m = m.map((v) => v * (1 + st));
    // (ash round each fire's foot: a brazier's on the ground under it, a torch's dropped at the wall's foot)
    for (const f of fires) {
      const dx = c[0] - f.at[0], dy = c[1] - f.at[1], r = Math.hypot(dx, dy), k = F.ash * Math.exp(-(r * r) / 0.5);
      m = m.map((v) => v * (1 - k));
    }
    return m;
  };
  return (f) => {
    const C = f.corners;
    // (only the paving's ground, the one face under its joints; the joints and bands as they were)
    if (C.length !== 4 || Math.abs(C[0][2] - (Z + 0.001)) > 1e-6) return [f];
    const xs = C.map((c) => c[0]), ys = C.map((c) => c[1]), xa = Math.min(...xs), xb = Math.max(...xs), ya = Math.max(Math.min(...ys), mid - SET_REACH), yb = Math.min(Math.max(...ys), mid + SET_REACH);
    const z = C[0][2], out = [];
    // (the ground past the lane's reach kept whole, either end)
    for (const [a, b] of [[Math.min(...ys), ya], [yb, Math.max(...ys)]]) if (b - a > 1e-6) out.push({ ...f, corners: [[xa, r5(a), z], [xb, r5(a), z], [xb, r5(b), z], [xa, r5(b), z]] });
    // (the cells on the floor's own grid, a slab's: world-locked, so a cell's edge is a joint)
    const g = F.cell, ys0 = [ya, ...Array.from({ length: Math.max(0, Math.ceil(yb / g) - Math.floor(ya / g) + 1) }, (_, k) => (Math.floor(ya / g) + k) * g).filter((v) => v > ya + 1e-6 && v < yb - 1e-6), yb];
    const xs0 = [xa, ...Array.from({ length: Math.max(0, Math.ceil(xb / g) - Math.floor(xa / g) + 1) }, (_, k) => (Math.floor(xa / g) + k) * g).filter((v) => v > xa + 1e-6 && v < xb - 1e-6), xb];
    for (let i = 0; i + 1 < xs0.length; i++) for (let j = 0; j + 1 < ys0.length; j++) {
      const cs = [[xs0[i], ys0[j], z], [xs0[i + 1], ys0[j], z], [xs0[i + 1], ys0[j + 1], z], [xs0[i], ys0[j + 1], z]].map((p) => p.map(r5));
      const cell = { ...f, corners: cs, cornerFills: cs.map((c) => tint(f.fill, grime(c))) };
      out.push(dressTownFace(headroom(cell), 'set:floor', dress));
    }
    return out;
  };
}
// a flat convex polygon facing the camera, at x
function poly3(out, x, pts, fill, group) { out.push({ corners: pts.map(([y, z]) => [x, y, z].map(r5)), normal: FACE.px, fill, group }); }
// a FLOOR's paving over the lane's run: its colour laid a hair over the run's top, its joints over that in squares of
// `step` (`fine: false`: none, the floor's dressed tile lays its own), and a border of `band` `border` metres wide along
// the wall's foot, its inner edge a joint. A real floor's lines: nothing is ruled across the fight or along its middle
// (a line there reads as a court's marking, the training room's)
function paving(out, look, { xa, xb, ya, yb, z, base, joint, step, band, border = 0, fine = true }) {
  const { lit } = look, G = 'side:paving', L1 = z + 0.001, L2 = z + 0.002, jw = Math.min(0.025, step * 0.03), xe = xa + border;
  quad(out, [[xa, ya, L1], [xb, ya, L1], [xb, yb, L1], [xa, yb, L1]], FACE.top, lit(base, FACE.top), G);
  if (border > 0) {
    quad(out, [[xa, ya, L2], [xe, ya, L2], [xe, yb, L2], [xa, yb, L2]], FACE.top, lit(band, FACE.top), G);
    quad(out, [[xe, ya, L2], [xe + jw, ya, L2], [xe + jw, yb, L2], [xe, yb, L2]], FACE.top, lit(joint, FACE.top), G);
  }
  if (!fine) return;
  for (let x = Math.floor(xe / step + 1 + 1e-9) * step; x < xb; x += step) quad(out, [[x - jw, ya, L2], [x + jw, ya, L2], [x + jw, yb, L2], [x - jw, yb, L2]], FACE.top, lit(joint, FACE.top), G);
  for (let y = Math.ceil(ya / step) * step; y < yb; y += step) quad(out, [[xe, y - jw, L2], [xb, y - jw, L2], [xb, y + jw, L2], [xe, y + jw, L2]], FACE.top, lit(joint, FACE.top), G);
}
// THE LANDMARK (SIDE_LANDMARKS): flat, facing the camera, at its row's depth, every colour taken into the air there
function landmarkFaces(out, look, { kind, at: ly, base, scoops }) {
  const L = SIDE_LANDMARKS[kind], x = L.x, { at, lit } = look, haze = 0.42, air = (hex) => (scoops ? look.aired(hex, haze) : look.hazed(hex, haze));
  const face = (y0, y1, z0, z1, rgb, k = 1, dx = 0) => quad(out, [[x + dx, y0, z0], [x + dx, y1, z0], [x + dx, y1, z1], [x + dx, y0, z1]], FACE.px, air(lit(rgb, FACE.px, k)), 'side:landmark');
  const poly = (pts, rgb, k = 1, dx = 0) => out.push({ corners: pts.map(([yy, zz]) => [x + dx, yy, zz].map(r5)), normal: FACE.px, fill: air(lit(rgb, FACE.px, k)), group: 'side:landmark' });
  const z0 = base - 6;
  if (kind === 'minaret') {
    const w = L.w, H = L.h, my = ly + 4, stone = at('stone', 0.66), lightS = at('stone', 0.78), tile = at('foliage', 0.42), dark = at('stone', 0.16), sill = base;
    // the prayer hall, long and low to the minaret's side, its arcade dark, its roof green tile
    const hy0 = my - 28, hy1 = my - w;
    face(hy0, hy1, z0, sill + 5.2, stone, 0.95);
    for (let y = hy0 + 1.2; y < hy1 - 1.4; y += 2.4) { face(y, y + 1.3, sill + 0.4, sill + 3.2, dark, 1, 0.01); poly(arcPts(0, y + 0.65, sill + 3.2, 0.65, 0, Math.PI, 6).map(([, a, b]) => [a, b]), dark, 1, 0.01); }
    poly([[hy0 - 0.4, sill + 5.2], [hy1 + 0.2, sill + 5.2], [hy1 - 2, sill + 7.4], [hy0 + 2, sill + 7.4]], tile, 1.05, 0.02);
    // the shaft: stone, its edges lighter toward the key, a long panel of tile and windows in pairs down it
    face(my - w / 2, my + w / 2, z0, sill + H, stone);
    face(my + w * 0.3, my + w / 2, z0, sill + H, lightS, 1, 0.005);
    face(my - w * 0.32, my + w * 0.32, sill + H * 0.5, sill + H * 0.9, tile, 1, 0.01);
    for (let z = sill + H * 0.56; z < sill + H * 0.86; z += H * 0.1) for (const d of [-0.12, 0.12]) { face(my + d * w - 0.14, my + d * w + 0.14, z, z + H * 0.05, dark, 1, 0.02); poly(arcPts(0, my + d * w, z + H * 0.05, 0.14, 0, Math.PI, 4).map(([, a, b]) => [a, b]), dark, 1, 0.02); }
    for (let z = sill + H * 0.14; z < sill + H * 0.46; z += H * 0.11) face(my - 0.16, my + 0.16, z, z + H * 0.05, dark, 1, 0.01);
    // its gallery, a lantern under a dome, its finial
    face(my - w * 0.6, my + w * 0.6, sill + H, sill + H + 0.5, lightS, 1, 0.02);
    face(my - w * 0.6, my + w * 0.6, sill + H + 0.5, sill + H + 0.8, tile, 1, 0.02);
    face(my - w * 0.27, my + w * 0.27, sill + H + 0.8, sill + H + 4.2, stone, 1, 0.02);
    face(my - w * 0.27, my + w * 0.27, sill + H + 2.6, sill + H + 3.4, tile, 1, 0.03);
    dome(out, x + 0.03, my, sill + H + 4.2, w * 0.27, w * 0.32, sill + H + 4.19, air(lit(tile, FACE.px)), 'side:landmark');
    face(my - 0.05, my + 0.05, sill + H + 4.2 + w * 0.3, sill + H + 7, at('accent', 0.7), 1, 0.04);
    for (const [dz, r] of [[5.1, 0.24], [5.8, 0.2], [6.4, 0.15]]) disc(out, x + 0.05, my, sill + H + dz, r, air(lit(at('accent', 0.72), FACE.px)), 'side:landmark');
    return;
  }
  // the AMPHITHEATRE: its oval wall seen side on, three storeys of arches and the attic over them; the outer ring broken
  // down on its left to the second storey in steps, the inner ring's arches seen through the break
  const W = L.w, H = L.h, y0 = ly - W / 2, y1 = ly + W / 2, sz = base, st = H / 4, stone = at('stone', 0.64), shade = at('stone', 0.5), dark = at('stone', 0.14), trim = at('trim', 0.7);
  const broken = (y) => (y < y0 + W * 0.22 ? sz + st * (1.2 + 1.6 * (y - y0) / (W * 0.22)) : sz + H);
  // the inner ring behind, lower: its arches dark
  face(y0 + 2, y0 + W * 0.3, z0, sz + st * 2.6, shade, 0.9, -0.3);
  for (let y = y0 + 2.6; y < y0 + W * 0.3 - 1.4; y += 2.2) face(y, y + 1.1, sz + st * 1.5, sz + st * 2.3, dark, 1, -0.29);
  // the outer wall: its top stepped where it is broken
  // (a slice a step: a face is a convex polygon, so the stepped top is laid as steps)
  for (let k = 0; k < 6; k++) { const ya = y0 + (W * 0.22 * k) / 6, yb = y0 + (W * 0.22 * (k + 1)) / 6; face(ya, yb, z0, broken(ya + 0.01), stone); }
  face(y0 + W * 0.22, y1, z0, sz + H, stone);
  // the arches of each storey, piers between them; a cornice over each; the attic's windows in every other bay
  const bays = 16, bw = W / bays;
  for (let s2 = 0; s2 < 3; s2++) {
    const za = sz + st * s2 + st * 0.18, zb = sz + st * (s2 + 1) - st * 0.22;
    face(y0, y1, sz + st * (s2 + 1) - 0.22, sz + st * (s2 + 1), trim, 1, 0.01);
    for (let b = 0; b < bays; b++) {
      const yc = y0 + (b + 0.5) * bw, r = bw * 0.3;
      if (broken(yc) < zb + r) continue;
      face(yc - r, yc + r, za, zb - r, dark, 1, 0.02);
      poly(arcPts(0, yc, zb - r, r, 0, Math.PI, 6).map(([, a, c]) => [a, c]), dark, 1, 0.02);
    }
  }
  for (let b = 1; b < bays; b += 2) { const yc = y0 + (b + 0.5) * bw; if (broken(yc) >= sz + H - 0.01) face(yc - bw * 0.14, yc + bw * 0.14, sz + st * 3.35, sz + st * 3.7, dark, 1, 0.02); }
  face(y0 + W * 0.22, y1, sz + H - 0.3, sz + H, trim, 1, 0.01);
}
// a soft shadow on the ground under a thing, laid down the lane from the light: a flat ellipse, a step darker than the land
function contact(out, look, x, y, z, r) {
  const { at, lit } = look, L = SCOOPS.light, n = 10, cy = y - L.side * r * 0.5;
  out.push({ corners: Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [x + r * 0.55 * Math.cos(a), cy + r * 1.25 * Math.sin(a), z + 0.02].map(r5); }), normal: FACE.top, fill: lit(at('grass', 0.55 - L.shadow), FACE.top), group: 'side:contact' });
}

// a tree: a trunk under a round crown, eight-sided, widening and closing again; its back never drawn. `tone` shifts the
// crown along its ramp (a grove's trees are not one colour), `haze` takes it into the air (0: near)
function tree(out, look, { x, y, z, r, h, trunk, haze = 0, tone = 0, group }) {
  const { at, lit } = look, veil = (hex) => (haze ? look.hazed(hex, haze) : hex), tn = [1, 0, 0], tw = Math.max(0.12, r * 0.13);
  quad(out, [[x + 0.3, y - tw, z - 0.4], [x + 0.3, y + tw, z - 0.4], [x + 0.3, y + tw, z + trunk + 0.3], [x + 0.3, y - tw, z + trunk + 0.3]], tn, veil(lit(at('soil', 0.32), tn)), group);
  const ring = (rr, zz) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * Math.PI; return [x + rr * Math.cos(a), y + rr * Math.sin(a), zz]; });
  const rings = [ring(r * 0.55, z + trunk), ring(r, z + trunk + h * 0.4), ring(r * 0.78, z + trunk + h * 0.78), ring(r * 0.3, z + trunk + h)];
  for (let b = 0; b < 3; b++) for (let i = 0; i < 8; i++) {
    const i2 = (i + 1) % 8, a = ((i + 0.5) / 8) * 2 * Math.PI, up = [-0.55, 0.15, 0.7][b], n = ((v) => { const l = Math.hypot(...v); return v.map((c) => c / l); })([Math.cos(a), Math.sin(a), up]);
    if (n[0] < -0.35) continue;
    quad(out, [rings[b][i], rings[b][i2], rings[b + 1][i2], rings[b + 1][i]], n, veil(lit(at('foliage', 0.55 + tone), n)), group);
  }
  quad(out, rings[3], FACE.top, veil(lit(at('foliage', 0.68 + tone), FACE.top)), group);
}
// a low round shape on the ground (a bush in the foliage ramp, a stone in the rock's): a crown with no trunk
function mound(out, look, { x, y, z, r, ramp, t, group }) {
  const { at, lit } = look, ring = (rr, zz) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * Math.PI; return [x + rr * Math.cos(a), y + rr * Math.sin(a), zz]; });
  const rings = [ring(r, z - 0.05), ring(r * 0.82, z + r * 0.55), ring(r * 0.35, z + r * 0.9)];
  for (let b = 0; b < 2; b++) for (let i = 0; i < 6; i++) {
    const i2 = (i + 1) % 6, a = ((i + 0.5) / 6) * 2 * Math.PI, n = ((v) => { const l = Math.hypot(...v); return v.map((c) => c / l); })([Math.cos(a), Math.sin(a), b ? 0.75 : 0.25]);
    if (n[0] < -0.35) continue;
    quad(out, [rings[b][i], rings[b][i2], rings[b + 1][i2], rings[b + 1][i]], n, lit(at(ramp, t), n), group);
  }
  quad(out, rings[2], FACE.top, lit(at(ramp, t + 0.12), FACE.top), group);
}
/** The order of `n` slices in two kinds by the walls' rule (era/wall-rhythm.js: never three alike, never a pair
 * repeated), walked from a seed: a strip is long, so it is grown slice by slice and never enumerated. */
export function sliceOrder(n, seed) {
  let s = '';
  for (let k = 0; k < n; k++) {
    const want = hash3(k, 91, seed) < 0.5 ? 'A' : 'B', other = want === 'A' ? 'B' : 'A';
    const ok = (c) => { const t = s + c, L = t.length; return !(L >= 3 && t[L - 1] === t[L - 2] && t[L - 2] === t[L - 3]) && !(L >= 4 && t[L - 1] !== t[L - 2] && t[L - 1] === t[L - 3] && t[L - 2] === t[L - 4]); };
    s += ok(want) ? want : ok(other) ? other : want;
  }
  return s;
}

/** The `geocube` kind's side strip: the course skinned in the cube's layers, its land behind, its foreground. */
export function assembleSideStrip(m, ctx = {}) {
  const S = readSide(m), seed = Number.isFinite(m.seed) ? m.seed : 1, look = lookOf(m), { at, lit, st } = look;
  // (the shape family the land is drawn in, and the camera it is framed by)
  const shapes = sideShapes(m.cube ?? SIDE_CUBE, S.shapes), scoops = shapes === 'scoops', cam = shapes ? SHAPED_CAMERA : SIDE_CAMERA;
  look.shapes = shapes;
  const runs = sideRuns(S.boxes), faces = [];
  const tops = runs.map((r) => r.top), hi = Math.max(...tops), lo = Math.min(...tops), bottom = lo - SIDE.under;
  const beds = bedsOf(seed, hi, bottom);
  for (const r of runs) skinRun(faces, look, r, runs, { seed, beds, bottom });
  const y0 = -SIDE.pad, y1 = S.length + SIDE.pad;
  // (the scenery along the lane: a shaped strip's segments each their own, in turn; the ground past its ends its ends')
  const scenes = scoops && S.scenery !== undefined ? [S.scenery].flat() : ['orchard'], segs = S.segments?.length ? S.segments : [{ s0: 0, length: S.length }];
  const sceneOf = (k) => scenes[k % scenes.length], sceneryAt = (y) => { let k = segs.findIndex((g) => y < g.s0 + g.length); if (k < 0) k = segs.length - 1; return sceneOf(Math.max(0, k)); };
  const stretches = segs.map((g, k) => ({ y0: k ? g.s0 : -Infinity, y1: k === segs.length - 1 ? Infinity : g.s0 + g.length, scene: sceneOf(k) }));

  // the TERRACE behind the lane: a little below the floors near it, its top turf, its face toward the camera dirt and rock
  // (a shaped strip's terrace is a step into the air: cooler and quieter than the lane, so the floor the hero runs on is
  // the clearest land on the screen and never one field with the land behind it)
  const T = SIDE.terrace, terrace = [], veil = (hex) => (scoops ? look.aired(hex, TERRACE_AIR) : hex);
  // (a turf or a land by its key's name: the cube's ramps, or snow over its grass)
  const land = (name, t) => (name === 'snow' ? at('grass', t).map((v, i) => lerp(v, SNOW_RGB[i], 0.84)) : at(name, t));
  for (let y = y0 - 10; y < y1 + 10 - 1e-6; y += T.step) {
    const h = (yy) => topNear(runs, yy, 3) - T.drop + 0.35 * (vnoise(yy * 0.09, 0.5, seed + 41) - 0.5);
    const ha = h(y), hb = h(y + T.step), yb = y + T.step;
    terrace.push({ y, h: ha });
    const turf = scoops ? SCENE_KEYS[sceneryAt(y + T.step / 2)]?.turf ?? 'grass' : 'grass';
    quad(faces, [[T.back, y, ha], [T.front, y, ha], [T.front, yb, hb], [T.back, yb, hb]], FACE.top, veil(lit(land(turf, scoops ? 0.5 : 0.55), FACE.top)), 'side:terrace');
    const band = (za, zb, zc, zd, rgb, g) => quad(faces, [[T.front, y, za], [T.front, yb, zc], [T.front, yb, zd], [T.front, y, zb]], FACE.px, veil(lit(rgb, FACE.px)), g);
    band(ha - SIDE.cap, ha, hb - SIDE.cap, hb, land(turf, 0.45), 'side:terrace');
    band(ha - 1.2, ha - SIDE.cap, hb - 1.2, hb - SIDE.cap, at('soil', 0.42), 'side:terrace');
    band(bottom, ha - 1.2, bottom, hb - 1.2, at('rock', 0.36), 'side:terrace');
  }

  // THE DRESS (docs/side-strip-principles.md). The terrace is where a thing behind the lane is seen best, so it is
  // where the designed pieces stand: slices A and B in the walls' order. Nothing here is met: faces only
  const Dr = SIDE.dress, nCells = Math.max(1, Math.round((y1 - y0) / Dr.cell)), cellLen = (y1 - y0) / nCells, order = sliceOrder(nCells, seed + 81);
  const landAt = (yy) => { const k = Math.max(0, Math.min(terrace.length - 2, Math.floor((yy - terrace[0].y) / T.step))), u = Math.max(0, Math.min(1, (yy - terrace[k].y) / T.step)); return lerp(terrace[k].h, terrace[k + 1].h, u); };
  const cells = [];
  for (let c = 0; c < nCells; c++) {
    const ya = y0 + c * cellLen, kind = order[c], rnd = (i) => hash3(c, i, seed + 83);
    cells.push({ y0: r5(ya), y1: r5(ya + cellLen), kind });
    if (kind === 'A') {
      // a GROVE: two or three trees of unlike sizes, the tallest off the middle, each at its own depth on the terrace
      const n = (rnd(1) < 0.5 ? Dr.trees[0] : Dr.trees[1]) + (scoops && sceneryAt(ya + cellLen / 2) === 'forest' ? 1 : 0), big = Math.floor(rnd(2) * n);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 + 0.5 * (rnd(10 + i) - 0.5)) / n, y = ya + (0.12 + 0.76 * u) * cellLen, x = T.back + lerp(Dr.tree.back[0], Dr.tree.back[1], rnd(20 + i)), k = i === big ? 1 : 0.35 + 0.4 * rnd(30 + i);
        if (scoops) contact(faces, look, x, y, landAt(y), lerp(SCOOPS.crown.r[0], SCOOPS.crown.r[1], k));
        const grove = scoops ? SCENE_KEYS[sceneryAt(y)]?.grove ?? 'blossom' : null;
        if (grove === 'cactus') cactus(faces, look, { x, y, z: landAt(y), h: lerp(1.2, 2.6, k), group: 'side:grove' });
        else if (grove === 'palm') palm(faces, look, { x, y, z: landAt(y), h: lerp(3.2, 5.6, k), lean: (rnd(60 + i) - 0.5) * 0.8, haze: Dr.tree.haze, group: 'side:grove', crown: 'side:blossom' });
        else if (grove === 'pine') umbrellaPine(faces, look, { x, y, z: landAt(y), h: lerp(3.4, 5.4, k), r: lerp(1.5, 2.4, k), lean: (rnd(60 + i) - 0.5) * 0.5, haze: Dr.tree.haze, group: 'side:grove', crown: 'side:canopy' });
        else if (scoops) scoopTree(faces, look, { x, y, z: landAt(y), r: lerp(SCOOPS.crown.r[0], SCOOPS.crown.r[1], k), trunk: lerp(Dr.tree.trunk[0], Dr.tree.trunk[1], rnd(40 + i)), tone: 0.06 + 0.16 * (rnd(50 + i) - 0.5), haze: Dr.tree.haze, group: 'side:grove', crown: 'side:blossom', frost: grove === 'frost' });
        else tree(faces, look, { x, y, z: landAt(y), r: lerp(Dr.tree.r[0], Dr.tree.r[1], k), h: lerp(Dr.tree.h[0], Dr.tree.h[1], k), trunk: lerp(Dr.tree.trunk[0], Dr.tree.trunk[1], rnd(40 + i)), tone: 0.08 + 0.14 * (rnd(50 + i) - 0.5), haze: Dr.tree.haze, group: 'side:grove' });
      }
      const yb = ya + (0.2 + 0.6 * rnd(3)) * cellLen, ys = ya + (0.15 + 0.7 * rnd(4)) * cellLen;
      if (scoops) {
        const rb = lerp(Dr.bush[0], Dr.bush[1], rnd(5)), rs = lerp(Dr.stone[0], Dr.stone[1], rnd(6));
        contact(faces, look, T.front - 1.1, yb, landAt(yb), rb * 0.9);
        dome(faces, T.front - 1.1, yb, landAt(yb) - 0.05, rb, rb * 0.85, landAt(yb) - 0.3, lit(at('foliage', 0.46), FACE.top), 'side:grove');
        dome(faces, T.front - 1.08, yb + SCOOPS.light.side * rb * 0.25, landAt(yb) + rb * 0.3, rb * 0.5, rb * 0.42, landAt(yb) + rb * 0.29, look.sunlit(lit(at('foliage', 0.62), FACE.top), SCOOPS.light.gain), 'side:grove');
        dome(faces, T.front - 0.7, ys, landAt(ys) - 0.05, rs, rs * 0.75, landAt(ys) - 0.3, lit(at('stone', 0.62), FACE.top), 'side:grove');
      } else {
        mound(faces, look, { x: T.front - 1.1, y: yb, z: landAt(yb), r: lerp(Dr.bush[0], Dr.bush[1], rnd(5)), ramp: 'foliage', t: 0.42, group: 'side:grove' });
        mound(faces, look, { x: T.front - 0.7, y: ys, z: landAt(ys), r: lerp(Dr.stone[0], Dr.stone[1], rnd(6)), ramp: 'rock', t: 0.6, group: 'side:grove' });
      }
    } else if (rnd(7) < 0.5) {
      // open ground: at most one low bush, so the grove beside it is what is looked at
      const yb = ya + (0.25 + 0.5 * rnd(8)) * cellLen;
      if (scoops) dome(faces, T.front - 1.4, yb, landAt(yb) - 0.05, Dr.bush[0] * 0.8, Dr.bush[0] * 0.65, landAt(yb) - 0.3, lit(at('foliage', 0.44), FACE.top), 'side:open');
      else mound(faces, look, { x: T.front - 1.4, y: yb, z: landAt(yb), r: Dr.bush[0] * 0.8, ramp: 'foliage', t: 0.4, group: 'side:open' });
    }
  }
  // tufts over the terrace, thickest toward its front: the nearest land behind the hero, so it is what passes fastest.
  // (the terrace lies a little under the floors, so its front edge is hidden: a tuft stands on the land the camera sees)
  for (let y = y0, k = 0; y < y1; k++) {
    y += lerp(Dr.tuft.every[0], Dr.tuft.every[1], hash3(k, 21, seed + 85));
    const u = hash3(k, 24, seed + 85), x = lerp(T.front - 0.5, T.back + 1, u * u), h = lerp(Dr.tuft.h[0], Dr.tuft.h[1], hash3(k, 22, seed + 85)), z = landAt(y), lean = Dr.tuft.w * (hash3(k, 23, seed + 85) - 0.5);
    if (scoops) { const rb = lerp(SCOOPS.bud[0], SCOOPS.bud[1], hash3(k, 22, seed + 85)); dome(faces, x, y, z - 0.02, rb, rb, z - 0.1, lit(land(SCENE_KEYS[sceneryAt(y)]?.turf ?? 'grass', hash3(k, 29, seed + 85) < 0.5 ? 0.64 : 0.52), FACE.top), 'side:tufts'); continue; }
    for (const d of [-1, 1]) quad(faces, [[x, y + d * Dr.tuft.w * 0.2, z], [x, y + d * Dr.tuft.w, z], [x, y + d * Dr.tuft.w * 0.8 + lean, z + h * 0.7], [x, y + d * Dr.tuft.w * 0.25 + lean, z + h]], FACE.px, lit(at('grass', hash3(k, 29, seed + 85) < 0.5 ? 0.66 : 0.44), FACE.top), 'side:tufts');   // (lit as the ground is: a blade a stop lighter or darker than the land it stands on, never grey)
  }

  // SCOOPS: the land beyond the terrace is three rows of domes, far to near, each row about 1.6 times the one before it
  // and a step further into the air; then the clouds, puffed. (The hills, their crowns and the range are the plain strip's)
  if (scoops) {
    const base0 = lo - 3;
    const ramp = (name, t) => { const r = st.palette[name] ?? st.palette.sky, u = Math.max(0, Math.min(1, t)) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(u)); return r[i].map((c, k) => lerp(c, r[i + 1][k], u - i)); };
    SCOOPS.rows.forEach((R, ri) => {
      const Lg = SCOOPS.light, body = lit(ramp(R.ramp, R.t), FACE.top), reach = (Math.abs(R.x) + cam.dist) * 0.62, fill = look.aired(body, R.haze);
      // (the lit cap fades with the row's distance: a far row is quieter than a near one, never busier)
      const capFill = look.aired(look.sunlit(body, Lg.gain * (1 - R.haze)), R.haze), mistFill = look.aired(body, Math.min(0.9, R.haze + Lg.mist));
      // (a re-keyed scenery's hills in its own land: sand, or snow over the cube's; the far range snowed lightly, a desert's
      // range its own)
      const keyedFills = new Map(), keyed = (sc) => {
        const K = SCENE_KEYS[sc]?.land;
        if (!K) return { fill, capFill, mistFill };
        if (!keyedFills.has(sc)) {
          const base = ramp(R.ramp, R.t), own = K === 'snow' ? base.map((v, i) => lerp(v, SNOW_RGB[i], ri ? 0.8 : 0.45)) : ri ? look.at('sand', ri === 2 ? 0.36 : 0.47) : base;
          const b2 = lit(own, FACE.top);
          keyedFills.set(sc, { fill: look.aired(b2, R.haze), capFill: look.aired(look.sunlit(b2, Lg.gain * (1 - R.haze)), R.haze), mistFill: look.aired(b2, Math.min(0.9, R.haze + Lg.mist)) });
        }
        return keyedFills.get(sc);
      };
      for (let y = y0 - reach, k = 0; y < y1 + reach; k++) {
        const w = lerp(R.w[0], R.w[1], hash3(k, 31 + ri, seed + 61)), h = lerp(R.h[0], R.h[1], hash3(k, 41 + ri, seed + 61));
        // (each dome a hair nearer than the last, so where two lap neither flickers)
        const xk = R.x + 0.02 * (k % 7), cy = y + w / 2;
        const sc = sceneryAt(cy);
        if (!SCENE_ROWS[sc].includes(ri)) { y += w * R.lap; continue; }
        const F = keyed(sc);
        dome(faces, xk, cy, base0, w / 2, h, base0 - 14, F.fill, R.group);
        // (its lit cap: a smaller dome inside it toward the key, risen off its foot; and the mist at its foot)
        dome(faces, xk + 0.004, cy + Lg.side * w * 0.11, base0 + h * Lg.capLift, (w / 2) * Lg.cap, h * (1 - Lg.capLift) * 0.86, base0 + h * Lg.capLift - 0.01, F.capFill, R.group);
        dome(faces, xk + 0.008, cy, base0, w / 2, h * Lg.mistH, base0 - 14, F.mistFill, R.group);
        y += w * R.lap;
      }
      // (a HEADLAND on the row where the scenery changes: a cape passed, never a seam; drawn a step nearer than the row)
      stretches.slice(1).forEach((st2, q) => {
        if (st2.scene === stretches[q].scene) return;
        const hw = R.w[1] * 0.62, hh = R.h[1] * 1.05;
        const F = keyed(SCENE_ROWS[st2.scene].includes(ri) ? st2.scene : stretches[q].scene);
        dome(faces, R.x + 0.2, st2.y0, base0, hw, hh, base0 - 14, F.fill, R.group);
        dome(faces, R.x + 0.204, st2.y0 + Lg.side * hw * 0.22, base0 + hh * Lg.capLift, hw * Lg.cap, hh * (1 - Lg.capLift) * 0.86, base0 + hh * Lg.capLift - 0.01, F.capFill, R.group);
        dome(faces, R.x + 0.208, st2.y0, base0, hw, hh * Lg.mistH, base0 - 14, F.mistFill, R.group);
      });
    });
    sceneryFaces(faces, look, { stretches, base0, lo, seed, ramp, span: [y0 - 110, y1 + 110] });
    const Cs = SCOOPS.cloud, reachC = (Math.abs(Cs.x) + cam.dist) * 0.62, cr = st.palette.cloud ?? st.palette.sky, white = look.hazed(rgbHex(cr[cr.length - 1].map((v) => v / 255)), 0.12), shadeC = look.hazed(rgbHex(cr[cr.length - 2].map((v) => v / 255)), 0.12);
    for (let y = y0 - reachC, k = 0; y < y1 + reachC; k++) {
      y += lerp(Cs.every[0], Cs.every[1], hash3(k, 25, seed + 87));
      const w = lerp(Cs.w[0], Cs.w[1], hash3(k, 26, seed + 87)), z = base0 + lerp(Cs.z[0], Cs.z[1], hash3(k, 28, seed + 87));
      // (its underside a step into the shade: each puff over a twin of itself in the cloud's mid tone, a little lower)
      for (const [dy, dz, r] of [[0, 0, 0.22], [0.3, 0.1, 0.3], [0.62, 0, 0.2]]) disc(faces, Cs.x - 0.1, y + w * dy, z + w * (dz - 0.06), w * r, shadeC, 'side:clouds');
      disc(faces, Cs.x, y, z, w * 0.22, white, 'side:clouds'); disc(faces, Cs.x + 0.05, y + w * 0.3, z + w * 0.1, w * 0.3, white, 'side:clouds'); disc(faces, Cs.x, y + w * 0.62, z, w * 0.2, white, 'side:clouds');
    }
  }
  // the HILLS: a slope from their crest down toward the lane, in the air's first veil, round crowns along the crest
  const Hl = SIDE.hills, base = lo - 3, reachH = (Math.abs(Hl.crest) + SIDE_CAMERA.dist) * 0.6, hillH = (yy) => base + lerp(Hl.rise[0], Hl.rise[1], vnoise(yy / Hl.period, 1.5, seed + 51));
  const slopeN = (dz) => { const v = [dz, 0, Hl.foot - Hl.crest]; const l = Math.hypot(...v); return v.map((x) => x / l); };
  if (!scoops) for (let y = y0 - reachH; y < y1 + reachH; y += Hl.step) {
    const ha = hillH(y), hb = hillH(y + Hl.step), yb = y + Hl.step, n = slopeN(ha - (base - 2));
    quad(faces, [[Hl.crest, y, ha], [Hl.foot, y, base - 2], [Hl.foot, yb, base - 2], [Hl.crest, yb, hb]], n, look.hazed(lit(at('grass', 0.5), n), Hl.haze), 'side:hills');
  }
  // (a tree every few metres along the crest, in the hills' veil)
  if (!scoops) for (let y = y0 - reachH, k = 0; y < y1 + reachH; k++) {
    y += lerp(Hl.crown[0], Hl.crown[1], hash3(k, 13, seed + 53));
    tree(faces, look, { x: Hl.crest + 2.5, y, z: hillH(y), r: 1.4 + 0.9 * hash3(k, 14, seed + 53), h: 2.6 + 1.6 * hash3(k, 15, seed + 53), trunk: 0.9 + 0.6 * hash3(k, 16, seed + 53), haze: Hl.haze, group: 'side:crowns' });
  }

  // the RANGE: far, in the far ramp and deep in the air, a slope of peaks
  const Rg = SIDE.range, reachR = (Math.abs(Rg.crest) + SIDE_CAMERA.dist) * 0.62;
  if (!scoops) for (let y = y0 - reachR; y < y1 + reachR; y += Rg.step) {
    const h = (yy) => base + lerp(Rg.rise[0], Rg.rise[1], Math.abs(2 * vnoise(yy / Rg.period, 2.5, seed + 61) - 1)), ha = h(y), hb = h(y + Rg.step), n = [0.4, 0, 0.92];
    quad(faces, [[Rg.crest, y, ha], [Rg.foot, y, base - 12], [Rg.foot, y + Rg.step, base - 12], [Rg.crest, y + Rg.step, hb]], n, look.hazed(lit(at('rock', 0.62), n), Rg.haze), 'side:range');
  }

  // CLOUDS low over the range (the side camera looks a little down: what is high is out of its frame), flat and pale,
  // each a few stacked bars; and WHERE THE LANE GOES: a small tower at the back of the terrace just past the lane's end,
  // the one thing on the land in the cube's accent
  const Cl = Dr.clouds, cloudRamp = st.palette.cloud ?? st.palette.sky, cloudAt = (t) => rgbHex(cloudRamp[Math.min(cloudRamp.length - 1, Math.round(t * (cloudRamp.length - 1)))].map((v) => v / 255));
  if (!scoops) for (let y = y0 - reachR, k = 0; y < y1 + reachR; k++) {
    y += lerp(Cl.every[0], Cl.every[1], hash3(k, 25, seed + 87));
    const w = lerp(Cl.w[0], Cl.w[1], hash3(k, 26, seed + 87)), h = lerp(Cl.h[0], Cl.h[1], hash3(k, 27, seed + 87)), z = base + lerp(Cl.z[0], Cl.z[1], hash3(k, 28, seed + 87));
    for (const [u0, u1, v0, v1, t] of [[0, 1, 0, 0.45, 0.8], [0.14, 0.8, 0.4, 0.78, 1], [0.34, 0.62, 0.72, 1, 1]]) quad(faces, [[Cl.x, y + u0 * w, z + v0 * h], [Cl.x, y + u1 * w, z + v0 * h], [Cl.x, y + u1 * w, z + v1 * h], [Cl.x, y + u0 * w, z + v1 * h]], FACE.px, look.hazed(cloudAt(t), 0.25), 'side:clouds');
  }
  // THE LANDMARK far behind the lane (SIDE_LANDMARKS), at a far row's depth and in its air
  const setFires = S.set ? setFaces(faces, look, { kind: S.set, y0: y0 - 12, y1: y1 + 12, seed, xNear: Math.max(...runs.map((r) => r.x1)), z0: lo }) : null;
  if (S.landmark) landmarkFaces(faces, look, { ...S.landmark, at: S.landmark.at ?? S.length / 2, base: lo - (scoops ? 3 : 3), scoops });
  const Tw = Dr.tower, ty = S.length + Tw.past, tz = landAt(ty), tx = T.back + 1.5, twr = { y: r5(ty), z: r5(tz), top: r5(tz + Tw.h + Tw.roof) };
  quad(faces, [[tx, ty - Tw.w / 2, tz - 1], [tx, ty + Tw.w / 2, tz - 1], [tx, ty + Tw.w / 2, tz + Tw.h], [tx, ty - Tw.w / 2, tz + Tw.h]], FACE.px, lit(at('stone', 0.6), FACE.px), 'side:tower');
  quad(faces, [[tx + 0.05, ty - Tw.w * 0.62, tz + Tw.h - 0.5], [tx + 0.05, ty + Tw.w * 0.62, tz + Tw.h - 0.5], [tx + 0.05, ty + Tw.w * 0.62, tz + Tw.h], [tx + 0.05, ty - Tw.w * 0.62, tz + Tw.h]], FACE.px, lit(at('trim', 0.75), FACE.px), 'side:tower');
  if (scoops) dome(faces, tx + 0.05, ty, tz + Tw.h, Tw.w * 0.7, Tw.roof, tz + Tw.h - 0.01, lit(at('accent', 0.5), FACE.px), 'side:tower');
  else quad(faces, [[tx + 0.05, ty - Tw.w * 0.7, tz + Tw.h], [tx + 0.05, ty + Tw.w * 0.7, tz + Tw.h], [tx + 0.05, ty + 0.02, tz + Tw.h + Tw.roof], [tx + 0.05, ty - 0.02, tz + Tw.h + Tw.roof]], FACE.px, lit(at('accent', 0.5), FACE.px), 'side:tower');

  // the FOREGROUND: a few low hummocks before the lane, each held under the hero's feet line in the frame (foreTop)
  const F = SIDE.fore, fore = [];
  for (let y = y0 + 4, k = 0; S.fore !== false && y < y1 - 4; k++) {
    y += lerp(F.every[0], F.every[1], hash3(k, 17, seed + 71));
    const len = lerp(F.len[0], F.len[1], hash3(k, 18, seed + 71)), cap = foreTop(topNear(runs, y, len), F.x, cam), peak = cap - 0.25 * hash3(k, 19, seed + 71);
    const pts = Array.from({ length: 5 }, (_, i) => { const u = i / 4; return [y + u * len, lerp(cap - 1.1, peak, Math.sin(u * Math.PI))]; });
    for (let i = 0; i < 4; i++) {
      const [[ya, za], [yb, zb]] = [pts[i], pts[i + 1]];
      quad(faces, [[F.x, ya, bottom], [F.x, yb, bottom], [F.x, yb, zb], [F.x, ya, za]], FACE.px, lit(at('foliage', 0.4), FACE.px, F.shade), 'side:fore');
    }
    fore.push({ y0: r5(y), y1: r5(y + len), top: r5(peak), cap: r5(cap) });
    y += len;
  }

  const sky = st.palette.sky, ground0 = runs.find((r) => r.y0 <= 1 && r.y1 >= 1)?.top ?? 0;
  const payload = {
    faces,
    lights: [],
    cameras: [{ name: 'side', worldFraming: { cameraPosition: [r5(SIDE_CAMERA.dist), 6, r5(ground0 + 3.4)], lookAt: [0, 6, r5(ground0 + SIDE_CAMERA.lookH)], horizontalFov: 55 } }],
    viewBox: m.viewBox || { width: 1120, height: 780 },
    title: ctx.title || m.title || `mojulo geocube · side strip`,
    bg: rgbHex(sky[sky.length - 1].map((v) => v / 255)),
    haze: { color: st.air.fog.color, density: st.air.fog.density },
    sky: { zenith: sky[0], horizon: sky[sky.length - 1], day: 1, stars: 0, seed: 1, ...(st.sun ? { sun: { dir: look.sun.map(r5), size: st.sun.size, glow: st.sun.glow } } : {}) },
    pack: true,
    // (a set's fires, where it stands any: lit only where the world asks for `fire`, the page's fire channel; the page drops them otherwise)
    ...(setFires && setFires.length ? { fireSources: setFires } : {}),
    // (a shaped strip's backdrop moves: its clouds drift, its blossom breathes; channels/ambient.js)
    ...(scoops ? { ambient: { groups: Object.fromEntries(Object.entries(SCOOPS.motion).filter(([g]) => faces.some((f) => f.group === g))) } } : {}),
  };
  Object.defineProperty(payload, 'side', { value: { runs, terrace, fore, bottom, cube: look.cube.id, cells, order, tower: twr, shapes }, enumerable: false });
  return payload;
}

/** THE SCENERIES' own drawing (SCENERIES): each stretch's lake, forest or sea, in the family's shapes under its light. */
function sceneryFaces(faces, look, { stretches, base0, lo, seed, ramp: palRamp, span }) {
  // (the cube's own ramps for its built colours and its accent, the palette's for its land and sky)
  const ramp = (n, t) => (['stone', 'trim', 'accent', 'sand'].includes(n) ? look.at(n, t) : palRamp(n, t));
  const { lit, aired } = look, Wt = SCOOPS.water, wz = lo - Wt.drop, skyHex = (t) => rgbHex(ramp('sky', t).map((v) => v / 255));
  // (a sheet of water in bands along x, each a step paler toward the far shore: deep near, the sky's own colour far)
  const sheet = (ya, yb, bands, group) => {
    for (let k = 0; k < bands.length - 1; k++) {
      const [xa, ta] = bands[k], [xb] = bands[k + 1];
      quad(faces, [[xb, ya, wz], [xa, ya, wz], [xa, yb, wz], [xb, yb, wz]], FACE.top, aired(lit(ramp('sky', ta * 0.85), FACE.top), ta * 0.55), group);
    }
  };
  const glints = (ya, yb, xa, xb, every, k0) => {
    for (let y = ya, k = k0; y < yb; k++) {
      y += every * (0.5 + hash3(k, 61, seed + 91));
      const x = lerp(xa, xb, hash3(k, 62, seed + 91)), l = lerp(Wt.glint[0], Wt.glint[1], hash3(k, 63, seed + 91)) * (1 + (-x) / 40), w = 0.08 + (-x) / 200;
      if (y + l < yb) quad(faces, [[x - w, y, wz + 0.01], [x + w, y, wz + 0.01], [x + w, y + l, wz + 0.01], [x - w, y + l, wz + 0.01]], FACE.top, '#ffffff', 'side:shimmer');
    }
  };
  stretches.forEach((st, q) => {
    const ya = Math.max(st.y0, span[0]), yb = Math.min(st.y1, span[1]);
    if (!Number.isFinite(yb - ya) || yb <= ya) return;
    if (st.scene === 'lake') {
      sheet(ya, yb, Wt.lake, 'side:water');
      // (the far hills' reflection along the far shore: a band of their colour laid on the water)
      const hill = aired(lit(ramp('grass', 0.74), FACE.top), 0.4);
      quad(faces, [[-43, ya, wz + 0.005], [-36, ya, wz + 0.005], [-36, yb, wz + 0.005], [-43, yb, wz + 0.005]], FACE.top, rgbHex(hexRgb(hill).map((v, i) => lerp(v, hexRgb(skyHex(0.6))[i], 0.45))), 'side:water');
      glints(ya, yb, -12, -38, 3.2, q * 1000);
      // (a sailing boat on it, drifting: a hull and its sail, one family's shapes)
      const by = (ya + Math.min(yb, ya + 60)) / 2, bx = -26, hull = aired(lit(ramp('trim', 0.6), FACE.px), 0.25), sail = aired('#fffaf2', 0.2);
      faces.push({ corners: [[bx, by - 1.6, wz + 0.5], [bx, by + 1.6, wz + 0.5], [bx, by + 1.0, wz - 0.05], [bx, by - 1.0, wz - 0.05]].map((p) => p.map(r5)), normal: FACE.px, fill: hull, group: 'side:boat' });
      faces.push({ corners: [[bx + 0.01, by - 0.1, wz + 0.55], [bx + 0.01, by + 1.2, wz + 0.55], [bx + 0.01, by - 0.1, wz + 2.6]].map((p) => p.map(r5)), normal: FACE.px, fill: sail, group: 'side:boat' });
    } else if (st.scene === 'coast' || st.scene === 'corniche') {
      sheet(ya, yb, Wt.sea, 'side:water');
      glints(ya, yb, -11, -70, 2.4, q * 1000 + 500);
      // (the corniche's is the open ocean: no islands on it)
      if (st.scene === 'corniche') return;
      // (islands on the sea: low domes of the far land, a lit cap on each)
      for (let y = ya, k = 0; y < yb; k++) {
        y += lerp(30, 60, hash3(k, 71, seed + 93));
        if (y >= yb) break;
        const x = lerp(-60, -110, hash3(k, 72, seed + 93)), w = lerp(12, 28, hash3(k, 73, seed + 93)), h = lerp(2.5, 6, hash3(k, 74, seed + 93)), body = aired(lit(ramp('grass', 0.7), FACE.top), 0.38);
        dome(faces, x, y, wz, w / 2, h, wz - 0.4, body, 'side:islands');
        dome(faces, x + 0.01, y + w * 0.1, wz + h * 0.3, w * 0.3, h * 0.6, wz + h * 0.3 - 0.01, aired(look.sunlit(body, 0.4), 0.4), 'side:islands');
      }
    } else if (st.scene === 'forest') {
      // (the forest's edge: a far canopy in mint, a near one in blossom, each a row of round crowns on a body down out of
      // the frame, a lit cap on each crown toward the key)
      [[-30, 'accent', 0.48, 0.32, [2.6, 3.6], [1.6, 3.4]], [-19, 'foliage', 0.46, 0.14, [1.8, 2.7], [0.4, 2.2]]].forEach(([x, rp, t, hz, rr, zz], row) => {
        const body = aired(lit(ramp(rp, t), FACE.top), hz), cap = aired(look.sunlit(lit(ramp(rp, t + 0.14), FACE.top), 0.5), hz);
        for (let y = ya, k = 0; y < yb; k++) {
          // (the forest thins toward its ends: its edge crowns smaller and lower, its body under the crowns only)
          const edge = Math.min(1, (y - ya) / 9, (yb - y) / 9), taper = 0.45 + 0.55 * Math.max(0, edge);
          const r = lerp(rr[0], rr[1], hash3(k, 81 + row, seed + 95)) * taper, cz = lo + lerp(zz[0], zz[1], hash3(k, 83 + row, seed + 95)) - (1 - taper) * 2.2, xk = x + 0.02 * (k % 5);
          disc(faces, xk, y, cz, r, body, 'side:canopy');
          faces.push({ corners: [[xk, y - r * 0.72, cz], [xk, y + r * 0.72, cz], [xk, y + r * 0.72, base0 - 14], [xk, y - r * 0.72, base0 - 14]].map((p) => p.map(r5)), normal: FACE.px, fill: body, group: 'side:canopy' });
          disc(faces, xk + 0.01, y + SCOOPS.light.side * r * 0.28, cz + r * 0.32, r * 0.42, cap, 'side:canopy');
          y += r * 1.25;
        }
      });
    }
  });
}

/** The highest a foreground shape at `x` may stand over a floor at `top`: under the hero's feet line in the side frame,
 * by SIDE.fore.margin degrees (the camera at its defaults over that floor). */
export function foreTop(top, x, C = SIDE_CAMERA) {
  const H = C.lookH + C.dist * Math.sin(C.tilt), Dc = C.dist * Math.cos(C.tilt), feet = Math.atan2(H, Dc);
  return top + H - (Dc - x) * Math.tan(feet + (SIDE.fore.margin * Math.PI) / 180);
}

/** What a side strip holds to: every run skinned (its top and its face toward the camera), every foreground shape under
 * the feet line, the faces within the budget. → [{ id, holds, says }]. */
export function sideLaws(m, payload, { budget = 12000 } = {}) {
  const P = payload.side, faces = payload.faces;
  const skinned = P.runs.every((r) => faces.some((f) => f.group?.startsWith('side:top') && Math.abs(f.corners[0][2] - r.top) < 1e-3 && f.corners[0][1] >= r.y0 - 1e-3 && f.corners[2][1] <= r.y1 + 1e-3));
  const under = P.fore.every((f) => f.top <= f.cap + 1e-6);
  return [
    { id: 'skinned', holds: skinned, says: `every run of the course wears the cube's layers (${P.runs.length} runs)` },
    { id: 'foreground', holds: under, says: `every foreground shape stands under the hero's feet in the frame (${P.fore.length})` },
    // (the dress, docs/side-strip-principles.md: its slices in the walls' order; the land behind standing clear of the lane)
    { id: 'rhythm', holds: P.cells.length < 3 || (rhythmFaults(P.order).length === 0 && new Set(P.order).size > 1), says: `the land behind the lane in slices, never three alike and never a pair repeated (${P.order})` },
    { id: 'behind', holds: faces.every((f) => !/^side:(grove|blossom|open|tufts|crowns|clouds|tower)$/.test(f.group ?? '') || f.corners.every((c) => c[0] <= SIDE.terrace.front + 0.05)), says: 'everything that dresses the land stands behind the lane: nothing of it is met, nothing covers the hero' },
    ...(P.shapes === 'scoops' ? [{ id: 'one-family', holds: !faces.some((f) => /^side:(hills|range|clouds)$/.test(f.group ?? '') && f.corners.length < 8), says: 'the land beyond the terrace is one family of shapes: every hill and cloud a dome or a disc, none a slope or a bar' }] : []),
    ...(P.shapes === 'scoops' ? [{ id: 'one-light', holds: faces.some((f) => f.group === 'side:contact') && faces.some((f) => f.group === 'side:rim') && faces.some((f) => f.group === 'side:lip'), says: 'one key every shape agrees on: lit caps toward it, shadows laid away from it, the lip\'s shade and the edge\'s light' }] : []),
    { id: 'quiet', holds: faces.filter((f) => f.group === 'side:grove' || f.group === 'side:blossom').every((f) => f.corners.every((c) => c[0] <= SIDE.terrace.back + SIDE.dress.tree.back[1] + SIDE.dress.tree.r[1] + 0.05 || c[2] <= Math.max(...P.terrace.map((t) => t.h)) + SIDE.dress.bush[1] + 0.2)), says: 'a grove stands at the back of the terrace and only low things at its front: the band the hero runs in is the hero\'s' },
    { id: 'budget', holds: faces.length <= budget, says: `${faces.length} faces, ${budget} at most` },
  ];
}
