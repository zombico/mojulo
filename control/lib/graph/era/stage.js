/**
 * STAGE — a level built the way sixth-gen levels were: kit pieces on a grid, small painted tiles
 * multiplied by vertex light, and lights placed by hand. The `stage` world kind.
 *
 * Recipe (z-up, metres):
 *   { kind:'stage', reference:'dmc3', kit:'gothic-stone',
 *     rooms:[{ id, x, y, w, d, h }],                 // axis-aligned boxes on the kit grid; x,y = min corner
 *     links:[{ from, to, width?, height? }],         // a doorway where two rooms share a wall
 *     lights?: 'auto' | [{ at:[x,y,z], color?, intensity?, radius?, fixture?, cast?: 'authored' }],
 *     dirt?: { age, damp, soot, traffic, seed } }    // scales the causes in dirt.js; absent ⇒ DIRT_DEFAULTS
 *   stands?: { room?, from?, rows?, fill?, seed? }    // an audience facing a room's one open side (stands.js)
 *
 * The level is three layers that never share a material: FLOOR, a JUNCTION band (a recessed gutter in front of
 * the plinth, rubble fallen into it) and WALL; the kit's pairing sets them apart. Dirt is baked per corner by
 * cause (dirt.js). The shell is dressed by the KIT card: a plinth and a cornice run every wall, pilasters stand at each
 * bay and at the corners, ribs cross the ceiling at each bay, a stone frame rings each doorway. Every
 * surface is split into grid cells so vertex light has corners to land on (the era's trick: a pool of
 * torchlight needs vertices under it). Each corner carries its own baked colour (`cornerFills`), the
 * tile multiplies over it (`textureLit`).
 *
 * Lights: `'auto'` (the default) seats a torch on every other pilaster. Each light is baked into the
 * corners, drawn as a sconce with a glowing flame, and leaves as a KHR punctual point light in the GLB.
 * Deterministic: a pure function of the recipe.
 */
import { layExhibits } from './exhibits.js';
import { layTanks } from './aquarium.js';
import { layPens } from './zoo.js';
import { planVents, readVents, shadeDucts } from './vents.js';
import { planInnerWindows, readInnerWindows } from './inner-windows.js';
import { glazeOpening } from './bay-glass.js';
import { lookOf } from './style/looks.js';
import { SIXTH_GEN_REFERENCES, SIXTH_GEN_LOOK_IDS, resolveLook, lookOfReference } from './sixth-gen.js';
import { tileFamilyOf, normalizeTileSpec, proportionsOver } from './tile-specs.js';
import { generatedSpecOf } from '../landscape/surface-textures.js';
import { makeDirt, hash3, DIRT_DEFAULTS } from './dirt.js';
import { LIQUID_IDS } from '../rupa/matter.js';
import { liquidLook } from '../rupa/liquid-look.js';
import { readWetness } from './wetness.js';
import { readBayDirection } from './dungeon-bays.js';
import { wallOrder } from './wall-rhythm.js';
import { shadeTint } from './floor-shades.js';
import { rockPool, rockRepeats, expandRepeats } from '../polygonizer/rock-pool.js';
import { add, sub, mul, dot, r5, P, hexRgb, rgbHex, wallFrame, openingU, panel, box, wallBox, solidSpans, onWall, lathe } from './geom.js';
import { archedOpening, engagedColumn, naveVault, portal, oculus } from './gothic.js';
import { roundArch, archInfill, archRing, archSoffit } from './arches.js';
// a round-headed doorway's jamb is laid in courses about this tall (metres), a mortar joint between each
const JAMB_COURSE = 0.6, JAMB_JOINT = 0.02;
import { GOTHIC_NAVE } from './style/gothic-nave.js';
import { naveDress } from './nave.js';
import { cryptDress, tombSite } from './crypt.js';
import { BACKDROP_KITS, readDungeonWall } from './dungeon-backdrop.js';
import { burialArch } from './burial-wall.js';
import { buildConceptReliquary } from './concept-reliquary.js';
import { buildConceptMine } from './concept-mine.js';
import { buildConceptWell } from './concept-well.js';
import { lineRoomBays, readRoomBays } from './room-bays.js';
import { dungeonDress } from './dungeon.js';
import { DEEP_FORGE, FUNGAL_GROTTO, DROWNED_SHRINE, ARCANE_VAULT } from './style/dungeon-kits.js';
import { carveFaces } from './carve.js';
import { CRYPT, CRYPT_SOBER } from './style/crypt.js';
import { CATACOMB } from './style/catacomb.js';
import { pitOf, readPit } from './pit.js';
import { kitWithArt, artForBuild } from './art-direction.js';
import { plazaDress } from './plaza-dress.js';
import { DELFINO_PLAZA } from './style/delfino-plaza.js';
import { RESEARCH_LAB } from './style/research-lab.js';
import { labRoom } from './lab.js';
import { bayRoom, bayLaws, catwalkLayout, BAY_NIGHT } from './bay.js';
import { bayKit, bayKitOf, BAY_REGISTERS } from './style/bay-kits.js';
import { composeForBuild, rolesPinned, beatsPinned } from './compose.js';
import { roomRoles } from './compose-roles.js';
import { plotLights, keyTuner } from './compose-plot.js';
import { composeReport } from './compose-report.js';
import { PIECES, layProps, layCover, propFaces, dressLaws, layoutReport } from './compose-dress.js';
import { assembleComplexScene } from '../network/complex.js';
import { assembleStationScene } from '../network/station.js';
import { assembleSubwayScene } from '../network/subway.js';
import { labDress } from './lab-dress.js';
import { readDecay, pickDecay } from './decay.js';
import { cardMask } from './leaf-cards.js';
import { plazaWall } from './plaza.js';
import { makeSunShadow, makeSoftSunShadow, makePointShadow, sunDir } from './sun.js';
import { sunShare, LIVE_SHADOW_KEYS } from '../scene/live-light.js';
import { readFormLight, twinMeanValue } from '../form/room-form.js';
import { GLASS_GROUPS } from './bay-glass.js';
import { STAIR_PROFILE_IDS } from '../construction/circulation.js';
import { solveRoomLight, solveDayLight, referenceLamp, paintAtReference, paintMean, linHex, falloff, ROOM_LIGHT } from '../form/room-light.js';
import { decodeSrgb, encodeSrgb } from '../color-theorist/light.js';
import { assembleNatureScene } from './nature.js';
import { assembleJungleScene } from './jungle.js';
import { assembleIsekaiScene } from './isekai.js';
import { readBiocube } from './biocube.js';
import { placeIndoorFauna } from './biocube-fauna.js';
import { assembleLocalMeruScene } from '../local-meru/scene.js';
import { withGeocube, geocubePaint, geocubeBones } from './geocube.js';
import { readInHall, planInHall, hallAnchors, inHallLaws } from './in-hall.js';
import { withProgram } from './programs.js';
import { withBuildings } from './stage-buildings.js';
import { composeCloudDeck } from '../effects/effects-clouds.js';
import { stageDoors, doorFaces, withoutBuild, stageItems } from './doors.js';
import { stageRooms, doorwayAnchors, nodeBounds, roomAt, stageColliders } from './anchors.js';
import { readTone, drainFaces, tonePageSpec, exposureOf } from './tone.js';
import { readInterceptors, intercept } from './interceptors.js';
import { readSkandart, skandartLay, skandartRepeats, skandartRead, resolveSkandartCard, SKANDART, SKANDART_CAUSES, skandartStamps } from './skandart.js';
import { skandartVessels } from './skandart-vessels.js';
import { withCondition } from './condition.js';
import { withWeathering, weatherKit } from './weathering.js';
import { readTarget, RESOLUTIONS, DEFAULT_TARGET } from './target.js';
import { normalizeJets } from '../materials/jet.js';
import { readStoreys, placeStairs, placeLifts, storeyCut, stairFaces, inStairs, boxInStairs, assembleStoreys } from './storeys.js';
import { resolveTerrainWind } from '../vegetation/wind.js';
import { standsRepeats } from './stands.js';

// ── kit cards ────────────────────────────────────────────────────────────────
// (glass, every kind of it, lets the light through: out of the shadow occluders)
const GLASS = new Set(GLASS_GROUPS);

export const STAGE_KITS = ({
  'gothic-stone': Object.freeze({
    grid: 1, bay: 4, wall: 0.5,   // wall = thickness between neighbouring rooms (each room's interior sits wall/2 inside its box)
    // light/dirt cells per part: walls and trim finer, so soot plumes and streaks have corners to land on
    cells: { wall: 0.5, trim: 0.5, floor: 1, ceiling: 1, gutter: 0.5 },
    plinth: { h: 0.6, out: 0.18 },
    cornice: { h: 0.45, out: 0.3 },
    pilaster: { w: 0.7, out: 0.28 },
    rib: { w: 0.45, drop: 0.4 },
    door: { width: 2, height: 3.4, frame: 0.35, out: 0.12 },
    // tiles: a family mixes its four seeded variants (per wall run; per flag on the floor); scale = metres per repeat.
    // PAIRING: cool bluestone walls in running-bond COURSES over a warm-neutral, darker FLAGSTONE floor of square and
    // oblong flags — a different material and a different shape. The floor is laid one tile per structural bay, so
    // its long joints land on the pilasters; dressed slate trim sits between the two in value.
    tiles: {
      wall: { family: 'stone-wall-bluestone', scale: 2 },
      floor: { family: 'flagstone', perBay: true },   // one tile per bay; the variant (its own layout, lost/cracked flags) per bay
      ceiling: { family: 'stone-wall-bluestone', scale: 2.5 },
      trim: { key: 'slate', scale: 1.5 },
      gutter: { key: 'soil-mud', scale: 1.2 },
    },
    // material tint under the tile (the tile carries the colour; tint sets the value band each layer lives in)
    tint: { wall: [0.86, 0.88, 0.94], floor: [0.66, 0.6, 0.53], ceiling: [0.7, 0.72, 0.8], trim: [0.88, 0.88, 0.92], gutter: [0.8, 0.8, 0.78] },
    // the junction band: a recessed gutter in front of the plinth, and rubble fallen into it
    gutter: { width: 0.35, depth: 0.08 },
    rubble: { rock: 'basalt', tone: '#5e626c', variants: 6, perMetre: 0.5, size: [0.22, 0.55] },
    torch: { every: 2, z: 2.7, out: 0.38, color: '#ffa850', intensity: 1.7, radius: 7.5 },
  }),
});
// GRIME (`grime: 0…1` on a room-kit recipe): one dial for how long the place has stood. It scales the dressing's moss
// and grime blends, the baked dirt (soot, damp, age, traffic: dirt.js), and the crypt's own wall wear (recessed joints,
// streaks, chipped arrises). The crypt stands at CRYPT_GRIME; a kit without blends takes the dirt only.
export const CRYPT_GRIME = 0.5;
/** The crypt's wall at a grime: the bluestone courses, worn as long as the place has stood. */
function cryptWallFamily(g) {
  return tileFamilyOf({ gen: 'stone-brick', stone: [118, 128, 140], mortar: [70, 78, 88], rows: 6, cols: 4, radius: 0.18, shadow: 0.5, mortarThick: 0.1, vary: 28, grain: 11, bevel: 0.2,
    accent: 0.14, accentDark: 40, accentLight: 26, jointDepth: r5(0.25 + 0.65 * g), grime: r5(g), chips: r5(0.1 + 0.5 * g) });
}
/** A kit at a grime: blends scaled (as a share of the card's own at the default), the crypt's wall re-worn. */
function withGrime(kit, kitId, g, recipeWall) {
  const f = Math.min(2, g / CRYPT_GRIME), D = kit.dress;
  const dress = D && D.moss && D.grime ? { ...D, moss: { ...D.moss, max: r5(Math.min(1, D.moss.max * f)) }, grime: { ...D.grime, max: r5(Math.min(1, D.grime.max * f)) } } : D;
  const tiles = kitId === 'gothic-stone' && !recipeWall ? { ...kit.tiles, wall: { ...kit.tiles.wall, family: cryptWallFamily(g) } } : kit.tiles;
  return { ...kit, dress, tiles };
}
/** The baked dirt at a grime: each cause scaled from its default, none past 1. */
export const dirtAtGrime = (g) => ({ age: r5(Math.min(1, DIRT_DEFAULTS.age * g * 2)), damp: r5(Math.min(1, DIRT_DEFAULTS.damp * g * 2)), soot: r5(Math.min(1, DIRT_DEFAULTS.soot * g * 2)), traffic: r5(Math.min(1, DIRT_DEFAULTS.traffic * g * 2)) });

// the floor's dirt (blendsByCause's earth layer), coloured by the soil tile, a little darker than the flags
// ivy in the dark: a deep, cool green, darker than any lit leaf
const IVY = Object.freeze({ tint: [0.5, 0.62, 0.48] });
const EARTH = Object.freeze({ key: 'soil-dirt', scale: 2.4, tint: [0.78, 0.72, 0.66], max: 0.92 });
// the round vocabulary a room kit opts into: round-headed doorways, a barrel vault (a semicircle, a segment past maxRise)
export const ARCHED = Object.freeze({ door: { seg: 8 }, vault: { rise: 0.5, maxRise: 3, seg: 10 } });
// the stone the nave and the plaza are cut from: gothic-stone's own numbers before its crypt dressing
const GOTHIC_STONE_BASE = STAGE_KITS['gothic-stone'];
// The CRYPT: gothic-stone dressed as a burial vault (style/crypt.js, era/crypt.js): a tomb chest on a dais at the end of
// the walk, candles, cobwebs, moss and grime by cause, and a vault of rough limewash, darker than the walls, its own
// material (never the walls' coursed stone carried overhead).
STAGE_KITS['gothic-stone'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  tiles: { ...GOTHIC_STONE_BASE.tiles, wall: { family: cryptWallFamily(CRYPT_GRIME), scale: 2 }, ceiling: { key: 'stucco', scale: 2 } },
  tint: { ...GOTHIC_STONE_BASE.tint, ceiling: [0.26, 0.25, 0.28] },
  rubble: { ...GOTHIC_STONE_BASE.rubble, perMetre: 0.35 },
  // round, not boxed (arches.js): doorways under a semicircular head, a barrel vault on ribs over every room
  arch: ARCHED,
  // its motif, small: a key carved along the plinth (an art direction picks its own)
  motif: { family: tileFamilyOf({ gen: 'frieze', pattern: 'meander', ground: [88, 92, 100], figure: [150, 154, 162], relief: 0.6 }), on: 'plinth', tint: [1, 1, 1] },
  dress: CRYPT,
});
// The crypt in ASHLAR (`gothic-ashlar`): the same vault in a graver register, drawn to read as built stone at the scale
// of the room and not as a pattern of blocks. Where gothic-stone outlines every stone (a deep black joint round a
// pillowed, bright face, each block its own value), this lays dressed ashlar (matte-paint/dressed.js: long low
// courses, a third of a metre high and over a metre long, thin joints, a tooled face, each block's tone close to its
// neighbour's), which the form render reads as its true relief; a floor of large worn slabs; slimmer pilasters, a
// lower plinth and cornice; arches and a vault cut in twice the segments, so a curve is a curve; its motif a low band
// of dentils under the cornice in the wall's own tone; and
// torches set higher with a longer reach, so a tall wall is lit up its height and the vault is lost above them. Its dressing is the crypt's, sober
// (style/crypt.js CRYPT_SOBER). Made for tall rooms: give it height.
STAGE_KITS['gothic-ashlar'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  plinth: { h: 0.42, out: 0.1 },
  cornice: { h: 0.3, out: 0.18 },
  // (worked, not a flat strip: a fluted shaft, tiles.pillar below, on a base, a ring and a capital over it)
  pilaster: { w: 0.56, out: 0.15, bands: { base: { h: 0.24, out: 0.04 }, cap: { h: 0.2, out: 0.05 }, ring: { h: 0.06, out: 0.025, below: 0.12 } } },
  rib: { w: 0.36, drop: 0.3 },
  door: { width: 2, height: 3.6, frame: 0.26, out: 0.08 },
  tiles: {
    // (a wall in LAYERS: a coat of lime render over the ashlar, fallen away in patches to the courses behind; the coat
    // stands proud, and in the form render its broken edge casts its shadow on the stone, matte-paint/dressed.js)
    wall: { family: tileFamilyOf({ gen: 'dressed', cut: 'render', stone: [112, 113, 114], mortar: [74, 73, 72], render: [146, 142, 134], loss: 0.72, rows: 7, cols: 2, joint: 0.012, recess: 0.006, tool: 'tooled', chamfer: 0.004, pillow: 0.003, spall: 0.3, pit: 0.25, vary: 8, grit: 0.5, scale: 2.4 }), scale: 2.4, perBay: true },
    // (over the string course the same coat, less lost: the upper wall the paler and the calmer)
    wallUpper: { family: tileFamilyOf({ gen: 'dressed', cut: 'render', stone: [112, 113, 114], mortar: [74, 73, 72], render: [150, 146, 138], loss: 0.22, rows: 7, cols: 2, joint: 0.012, recess: 0.006, tool: 'tooled', chamfer: 0.004, pillow: 0.003, spall: 0.3, pit: 0.25, vary: 8, grit: 0.4, scale: 2.4 }), scale: 2.4 },
    // (its pilasters' shafts fluted: channels between narrow fillets, lit across)
    pillar: { family: tileFamilyOf({ gen: 'dressed', cut: 'fluted', stone: [108, 107, 106], mortar: [70, 70, 70], flutes: 5, vary: 6, grit: 0.4, scale: 0.56 }), scale: 0.56 },
    floor: { family: tileFamilyOf({ gen: 'dressed', face: 'floor', stone: [96, 92, 86], mortar: [58, 56, 52], rows: 3, cols: 2, joint: 0.014, recess: 0.008, tool: 'none', chamfer: 0.006, pillow: 0.004, spall: 0.35, pit: 0.3, vary: 10, grit: 0.6, scale: 2.4 }), scale: 2.4 },
    ceiling: { key: 'stucco', scale: 2 },
    // (its trim one plain monolith's stone, its grain running up it: a pilaster is never coursed like its wall)
    trim: { family: tileFamilyOf({ gen: 'dressed', cut: 'shaft', stone: [104, 103, 102], mortar: [70, 70, 70], vary: 6, grit: 0.4, scale: 2 }), scale: 2 },
    gutter: { key: 'soil-mud', scale: 1.2 },
  },
  tint: { wall: [0.8, 0.8, 0.83], floor: [0.62, 0.6, 0.58], ceiling: [0.2, 0.2, 0.22], trim: [0.72, 0.71, 0.7], gutter: [0.6, 0.6, 0.58], pillar: [0.76, 0.75, 0.74], wallUpper: [0.82, 0.82, 0.84] },
  cells: { ...GOTHIC_STONE_BASE.cells, pillar: 0.5, wallUpper: 0.5 },
  // (a wall in storeys: a string course at this share of its height, a blind arch a bay over it, era/crypt.js)
  storeys: { at: 0.6, string: { h: 0.14, out: 0.06 }, arch: { share: 0.62, rise: 0.5, under: 0.45, frame: 0.1, out: 0.035, seg: 18 } },
  rubble: { ...GOTHIC_STONE_BASE.rubble, perMetre: 0.25, tone: '#4e5058' },
  // (its floor laid by a plan: a darker border course along the walls, a worn walk of larger slabs down the room,
  // fields bay by bay that keep a rhythm, the second kind the same slabs turned a quarter; a threshold inside each
  // doorway and an apron round the tomb; each part's shade by its cause, era/floor-shades.js)
  floorPlan: { border: { w: 0.8, shade: 'unwalked' }, walk: { w: 2.6, scale: 1.5, shade: 'worn' }, threshold: { depth: 1.5, margin: 0.3, scale: 1.5, shade: 'worn' },
    apron: { margin: 0.9, shade: 'soot' }, fields: { relaid: 0.15, damp: 0.2 } },
  // (its debris, asked for by a recipe's `skandart`, era/skandart.js: what falls here and where it comes to rest, each
  // by its cause, its pieces named off the debris shelf, era/debris-shelf.js, as many as a heap holds at the most)
  skandart: Object.freeze({
    foot: Object.freeze({ why: 'the coat fails low where damp rises: its render flakes, the ashlar behind it spalls and a block comes away; they heap at the wall\'s foot, filling the gutter and spilling onto the border course, a heap a bay in the wall\'s rhythm',
      pieces: Object.freeze({ 'fallen-block': 1, spall: 16, 'render-flake': 12 }) }),
    corner: Object.freeze({ why: 'what falls is pushed into the corners: a deeper heap against the pilasters\' feet where two walls meet, a block or two at its toe',
      pieces: Object.freeze({ 'fallen-block': 2, spall: 14, 'render-flake': 8 }) }),
    apron: 'the candles at the tomb\'s corners pour their wax on the dais and down onto the floor at its foot',
    // (and what the tomb's keepers stored here, era/skandart-vessels.js: urns, pots and a chest in the bays, tipped and broken
    // the further the room is gone)
    vessels: Object.freeze({ kinds: Object.freeze({ urn: 2, pot: 2, jar: 1, chest: 0.6 }), every: 3 }),
    webs: 'within reach the webs are swept; over the string course nothing disturbs them',
  }),
  arch: Object.freeze({ door: { seg: 16 }, vault: { rise: 0.5, maxRise: 3, seg: 20 } }),
  torch: { every: 2, z: 3.2, out: 0.34, color: '#ff9c48', intensity: 1.85, radius: 9.5, form: 'cone' },
  // its motif, cut and not painted: dentils under the cornice in the wall's own tone, low relief (the crypt's principle
  // holds: a motif is small, in a band; the form register's: the light finds it)
  motif: { family: tileFamilyOf({ gen: 'frieze', pattern: 'dentil', ground: [98, 98, 98], figure: [118, 118, 118], relief: 0.35 }), on: 'cornice', tint: [0.78, 0.77, 0.76] },
  dress: CRYPT_SOBER,
});
// The NAVE kit: the same stone, but nothing is a box. Each wall bay is a blind pointed arcade arch below a string course
// and a lancet window above; engaged columns stand at the bay lines; the ceiling is a tall pointed barrel vault with
// transverse ribs that continue the columns, a ridge rib, and lunettes filling the end walls.
STAGE_KITS['gothic-nave'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  shell: 'nave',
  column: { r: 0.34, embed: 0.12, sides: 10, baseH: 0.5 },
  arcade: { margin: 0.32, spring: 0.36, rise: 1.05, depth: 0.45, ring: 0.26, ringOut: 0.14, seg: 8 },
  string: { h: 0.28, out: 0.16, gap: 0.55 },
  lancet: { w: 1.0, rise: 1.6, depth: 0.55, seg: 6, sill: 0.7, glass: '#8fa6e6',
    light: { color: '#7f98e8', intensity: 0.85, radius: 11, off: 1.6 } },
  vault: { rise: 0.62, seg: 12, rib: { w: 0.42, drop: 0.3 } },
  torch: { every: 2, z: 2.7, out: 0.32, color: '#ffa850', intensity: 1.7, radius: 7.5 },
  // the dressing (style/gothic-nave.js, era/nave.js): blends, cutouts, shafts and pools, and the great door
  dress: GOTHIC_NAVE,
});
// The PLAZA kit (Sunshine): an open-air square whose sides are house fronts (plaza.js) over a raised pavement step,
// paved in warm flagstone bays, lit by a hard high sun with baked cast shadows and a blue sky fill.
STAGE_KITS['island-plaza'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  shell: 'plaza', bay: 5, sun: true, rubble: null,
  cells: { wall: 0.5, trim: 0.5, floor: 0.5, ceiling: 1, gutter: 0.5, base: 0.5, roof: 0.75, step: 0.5 },
  tiles: {
    wall: { key: 'stucco', scale: 1.5 },
    base: { family: 'rock-sandstone', scale: 1.5 },
    floor: { family: 'flagstone-warm', perBay: true },
    trim: { key: 'rock-sandstone', scale: 1.2 },
    roof: { key: 'clay-terracotta', scale: 1.2 },
    step: { key: 'granite-pink', scale: 1.5 },
    ceiling: { key: 'stucco', scale: 2 },
  },
  tint: { wall: [1, 1, 1], base: [0.92, 0.86, 0.78], floor: [1, 0.96, 0.9], ceiling: [1, 1, 1], trim: [1.08, 1.04, 0.98], roof: [1.05, 1, 0.95], step: [0.98, 0.95, 0.9] },
  step: { width: 0.9, h: 0.16 },   // the pavement along the house fronts: the junction band of an exterior
  house: {
    storey: 3.2, storeys: [2, 4], parapet: 0.7,
    palette: ['#f2e4c6', '#f4c8a0', '#f6f0e4', '#bcd4e8', '#eab4a4', '#f0d890'],
    base: { h: 0.7, out: 0.06 },
    door: { w: 1.4, h: 2.6, depth: 0.4, dark: '#2a1e18' },
    window: { w: 0.95, h: 1.5, sill: 0.9, depth: 0.3, glass: '#26303c' },
    eave: { h: 0.35, out: 0.45 },
    roof: { depth: 2.5, rise: 1.4 },
    balcony: { chance: 0.45, w: 2.2, out: 0.85, iron: '#3a3430' },
  },
  sky: { fill: 0.55, bounce: [0.95, 0.82, 0.62], bounceGain: 0.22, sunGain: 1.05 },
  // the dressing (style/delfino-plaza.js, era/plaza-dress.js): the fountain, the fronts' life, blends, the town beyond
  dress: DELFINO_PLAZA,
});
// The RESEARCH-LAB kit (Doom 3): a tall lab whose structure shows (lab.js) — steel columns at the bays, panelled
// walls under a clerestory of observation windows, trusses, ducts and a cable tray under a corrugated deck, troffers
// hung on chains; a vinyl floor. Its dressing (style/research-lab.js, lab-dress.js): the blast door, the tank, the benches.
STAGE_KITS['research-lab'] = Object.freeze({
  shell: 'lab', grid: 1, bay: 4.8, wall: 0.5,
  door: { width: 2, height: 3, frame: 0.3, out: 0.1 },
  // (its debris, asked for by a recipe's `skandart` or its `condition`, era/skandart.js: a lab sheds no stone; what lies
  // in it is what the draughts carried and the walls let go, and where its roof came down (decay's collapse), the deck)
  skandart: Object.freeze({
    foot: Object.freeze({ why: 'the upper boards come loose and fall, and the draughts carry papers and broken glass to the kick band: a drift a bay, over a skin of dust',
      pieces: Object.freeze({ board: 3, paper: 10, 'glass-shard': 8, 'concrete-chunk': 2 }) }),
    corner: Object.freeze({ why: 'what drifts is pushed into the corners: boards, papers and glass deeper in the angle',
      pieces: Object.freeze({ board: 3, paper: 9, 'glass-shard': 6, 'concrete-chunk': 3 }) }),
    collapse: Object.freeze({ why: 'where the roof came down the deck lies under its hole: concrete broken off the slab, the deck\'s sheets across it',
      pieces: Object.freeze({ 'slab-chunk': 26, 'concrete-chunk': 34, 'deck-sheet': 6 }), spread: 2.6 }),
    // (its stores: crates, some stacked, and kegs in the bays, era/skandart-vessels.js)
    vessels: Object.freeze({ kinds: Object.freeze({ crate: 3, keg: 1 }), every: 4 }),
    // (a drift is a skin of dust, not a talus; a collapse a heap of the slab; what lies is carried past the body)
    // (a roof's slab breaks into pieces, not into fines: its heap a low bed of dust under many chunks)
    heights: Object.freeze({ foot: Object.freeze([0.03, 0.12]), corner: Object.freeze([0.06, 0.24]), cone: Object.freeze([0.3, 0.7]) }),
    spread: 1.2, reach: 2.2,
    matters: Object.freeze({ concrete: '#8c8a85', steel: '#9ea4aa', board: '#8f918e', paper: '#dcd7ca', glass: '#5c7477', grit: '#7c7a75' }),
  }),
  torch: { color: '#e8f0ff', intensity: 1.2, radius: 8 },
  rubble: null,
  cells: { wall: 0.6, trim: 0.6, floor: 0.6, ceiling: 1.2, kick: 0.6, upper: 0.8, column: 0.6, skirt: 1, duct: 1.2, cable: 2, housing: 1 },
  tiles: {
    floor: { key: 'lab:vct', scale: 2.4 },
    wall: { key: 'lab:panel', scale: 1.2 },
    kick: { key: 'hull-plate-dark', scale: 1.2 },
    upper: { key: 'concrete-board', scale: 2.4 },
    trim: { key: 'steel-strut', scale: 1.2 },
    column: { key: 'steel-column', scale: 1.5 },
    ceiling: { key: 'lab:deck', scale: 1.6 },
    duct: { key: 'hull-plate', scale: 1.5 },
    skirt: { key: null, scale: 1 }, cable: { key: null, scale: 1 }, housing: { key: null, scale: 1 },
  },
  tint: { floor: [0.98, 0.99, 1.0], wall: [0.68, 0.7, 0.73], kick: [0.7, 0.72, 0.74], upper: [0.62, 0.64, 0.66], trim: [0.78, 0.8, 0.82], column: [0.66, 0.68, 0.72],
    ceiling: [0.42, 0.44, 0.46], duct: [0.78, 0.8, 0.82], skirt: [0.16, 0.16, 0.17], cable: [0.1, 0.1, 0.11], housing: [0.78, 0.8, 0.82] },
  lab: {
    band: { w: 0.6, tint: [0.62, 0.64, 0.66] }, skirt: { h: 0.12, out: 0.03 },
    kick: { h: 1.0, out: 0.05 }, field: { top: 3.9 }, service: { h: 0.32, out: 0.24 },
    column: { w: 0.42, out: 0.32 },
    window: { w: 3.2, h: 1.5, sill: 0.7, margin: 0.4, depth: 0.3, ring: 0.1, ringOut: 0.05, glass: '#4f6c88', light: { color: '#8fb0d8', intensity: 0.35, radius: 7, off: 1.2 } },
    truss: { depth: 0.75, w: 0.3, web: 0.05, flange: 0.05 },
    duct: { at: [0.3, 0.7], r: 0.32, sides: 10, gap: 0.12 },
    tray: { at: 0.5, w: 0.45, side: 0.1, drop: 0.35, cables: [0.03, 0.025, 0.035] },
    // (THE CEILING LIGHT REACHES THE FLOOR: in a tall lab the troffers hang on longer chains, no higher than `hang` over
    // the floor, and a lamp's reach is at least `reach` times its height, so the work floor is lit whatever the roof's height)
    troffer: { rows: [0.25, 0.5, 0.75], len: 1.5, w: 0.36, h: 0.1, drop: 1.6, hang: 4.6, reach: 2, diffuser: '#eef4ff', color: '#dde8ff', intensity: 1.15, radius: 7.5, deadTint: [0.42, 0.44, 0.46] },
  },
  dress: RESEARCH_LAB,
});
// The BAY kits (era/bay.js, style/bay-kits.js): a modern room whose structure is its ornament, in three registers
// (military, utility, science): the layered wall, the zoned floor, strips on the pilasters, lamps between the beams, a
// crane and a catwalk in a tall room.
for (const reg of BAY_REGISTERS) STAGE_KITS[`bay-${reg}`] = bayKit(reg);
// The CATACOMB: burial galleries cut into soft rock (style/catacomb.js, dressed by era/crypt.js like the crypt): the
// gothic-stone shell's proportions pared down to carved piers, a low plinth and cornice, walls and vault one warm tufa,
// the vault sooted darker, the floor worn flags in earth; round-headed passages and barrel vaults throughout.
const TUFA = (base, seed, amp = 40) => tileFamilyOf({ gen: 'rock', style: 'cave', base, amp, crackFreq: 8, crackWidth: 0.03, crackDepth: 0.35, speckle: 0.12, seed });
STAGE_KITS.catacomb = Object.freeze({
  ...GOTHIC_STONE_BASE,
  plinth: { h: 0.35, out: 0.1 },
  cornice: { h: 0.25, out: 0.14 },
  // (a pier is the rock left standing: splayed at its foot, an impost cut at its head; no ring, nothing was turned)
  pilaster: { w: 0.6, out: 0.18, bands: { base: { h: 0.32, out: 0.06 }, cap: { h: 0.16, out: 0.05 } } },
  rib: { w: 0.5, drop: 0.22 },
  door: { width: 2, height: 3.1, frame: 0.3, out: 0.1 },
  tiles: {
    // (THE COAT, by its cause: within reach the rock was plastered round the tombs, and hands and damp have had it off
    // in patches down to the picked rock; over the old floor's ledge nobody plastered, and the lamps have sooted it)
    wall: { family: tileFamilyOf({ gen: 'dressed', cut: 'render', stone: [166, 146, 116], mortar: [136, 118, 94], render: [184, 168, 140], loss: 0.42, rows: 1, cols: 1, joint: 0.004, recess: 0.002, tool: 'pitched', chamfer: 0, pillow: 0.004, spall: 0.4, pit: 0.5, vary: 6, grit: 0.7, scale: 2.2 }), scale: 2.2, perBay: true },
    wallUpper: { family: TUFA([126, 108, 86], 31), scale: 2.2 },
    floor: { family: tileFamilyOf({ gen: 'flagstone', stone: [138, 120, 98], mortar: [74, 60, 46], gravel: [96, 80, 62], cells: 4, mortarThick: 0.06, wobble: 2.5, vary: 26, grain: 14, lost: 0.16, cracked: 0.4, seed: 37 }), perBay: true },
    ceiling: { family: TUFA([96, 84, 72], 43, 30), scale: 2.4 },
    trim: { family: TUFA([176, 156, 126], 53, 28), scale: 1.6 },
    gutter: { key: 'soil-mud', scale: 1.2 },
  },
  tint: { wall: [0.92, 0.88, 0.82], floor: [0.7, 0.64, 0.58], ceiling: [0.36, 0.33, 0.31], trim: [0.94, 0.9, 0.84], gutter: [0.78, 0.74, 0.7], wallUpper: [0.7, 0.66, 0.62] },
  cells: { ...GOTHIC_STONE_BASE.cells, wallUpper: 0.5 },
  // (STOREYS, by their cause: a gallery is dug DOWN as it fills, so a ledge marks the floor the first diggers stood on,
  // and over it are the oldest tombs, every one long sealed and out of reach: the same slot, with nothing open)
  storeys: { at: 0.56, string: { h: 0.1, out: 0.09 }, loculi: { tiers: 2, lesser: 1, rise: 0.4 } },
  // (the floor: an unwalked margin of earth at the walls, the way worn down the middle, a threshold at each passage,
  // the ground round the sarcophagus sooted by its candles)
  floorPlan: { border: { w: 0.7, shade: 'unwalked' }, walk: { w: 2.2, shade: 'worn' }, threshold: { depth: 1.2, margin: 0.2, shade: 'worn' }, apron: { margin: 0.8, shade: 'soot' }, fields: { relaid: 0.08, damp: 0.3 } },
  rubble: { ...GOTHIC_STONE_BASE.rubble, tone: '#7a6e60' },
  // (its light a clay lamp on a corbel of the rock, close to the wall: no iron was forged down here)
  torch: { ...GOTHIC_STONE_BASE.torch, z: 2.3, out: 0.02, form: 'lamp', color: '#ffb060', intensity: 1.5 },
  arch: ARCHED,
  motif: { family: tileFamilyOf({ gen: 'frieze', pattern: 'scallop', ground: [118, 100, 80], figure: [178, 158, 128], relief: 0.55 }), on: 'cornice', tint: [1, 1, 1] },
  dress: CATACOMB,
});
// THE RPG DUNGEON KITS (style/dungeon-kits.js, dressed by era/dungeon.js): a chamber and its halls, each a dungeon no
// masonry kit is. Shaped by their causes: the forge CUT (square piers, flat beams, no arch), the grotto GROWN (no plinth,
// cornice or pier to speak of, a domed vault of raw rock), the shrine DROWNED (rubble masonry gone green, a scallop
// frieze), the vault MADE EXACT (slender worked piers, indigo stone, a gold rosette frieze). Their light is mostly
// their doodads' own glow; each kit's lamps are few and low, in the glow's colour.
const ROCK = (style, base, seed, amp = 50, extra = {}) => tileFamilyOf({ gen: 'rock', style, base, amp, crackFreq: 7, crackWidth: 0.03, crackDepth: 0.4, speckle: 0.1, seed, ...extra });
STAGE_KITS['deep-forge'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  bay: 5,
  plinth: { h: 1.0, out: 0.22 },
  cornice: { h: 0.7, out: 0.45 },
  pilaster: { w: 1.3, out: 0.55, bands: { base: { h: 0.5, out: 0.1 }, cap: { h: 0.4, out: 0.12 } } },
  rib: { w: 1.0, drop: 0.7 },
  door: { width: 3, height: 3.6, frame: 0.5, out: 0.2 },
  tiles: {
    wall: { family: tileFamilyOf({ gen: 'stone-brick', stone: [62, 58, 60], mortar: [28, 26, 28], bond: 'ashlar', rows: 3, cols: 2, radius: 0.05, shadow: 0.6, mortarThick: 0.06, vary: 14, grain: 6, bevel: 0.05, jointDepth: 0.7, chips: 0.2, seed: 611 }), scale: 3 },
    floor: { family: tileFamilyOf({ gen: 'stone-brick', stone: [72, 68, 66], mortar: [34, 30, 30], bond: 'hex', rows: 4, cols: 4, radius: 0.08, shadow: 0.5, mortarThick: 0.08, vary: 18, grain: 8, bevel: 0.1, jointDepth: 0.5, chips: 0.3, seed: 613 }), perBay: true },
    ceiling: { family: ROCK('slate', [40, 38, 40], 617, 40), scale: 3 },
    trim: { family: ROCK('slate', [86, 80, 76], 619, 30), scale: 1.6 },
    gutter: { key: 'soil-mud', scale: 1.2 },
  },
  tint: { wall: [0.8, 0.78, 0.78], floor: [0.72, 0.68, 0.66], ceiling: [0.4, 0.38, 0.38], trim: [0.86, 0.82, 0.78], gutter: [0.6, 0.56, 0.54] },
  rubble: { ...GOTHIC_STONE_BASE.rubble, tone: '#4a4644', perMetre: 0.3 },
  torch: { ...GOTHIC_STONE_BASE.torch, every: 2, z: 3.2, color: '#ff9a40', intensity: 1.6, radius: 8, form: 'lamp' },
  motif: { family: tileFamilyOf({ gen: 'frieze', pattern: 'chevron', ground: [60, 50, 40], figure: [190, 140, 70], relief: 0.7 }), on: 'cornice', tint: [1, 1, 1] },
  dress: DEEP_FORGE,
});
STAGE_KITS['fungal-grotto'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  plinth: { h: 0.05, out: 0.02 },
  cornice: { h: 0.05, out: 0.02 },
  pilaster: { w: 0.25, out: 0.03 },
  rib: { w: 0.15, drop: 0.05 },
  door: { width: 2.6, height: 3.2, frame: 0.05, out: 0.02 },
  tiles: {
    wall: { family: ROCK('cave', [86, 66, 82], 621, 70, { bands: 3, bandAmp: 12 }), scale: 2.6 },
    floor: { family: ROCK('granite', [52, 58, 50], 623, 45), scale: 2.2 },
    ceiling: { family: ROCK('cave', [54, 42, 56], 627, 60), scale: 3 },
    trim: { family: ROCK('cave', [70, 56, 68], 629, 50), scale: 2 },
    gutter: { key: 'soil-mud', scale: 1.2 },
  },
  tint: { wall: [0.78, 0.74, 0.8], floor: [0.6, 0.64, 0.6], ceiling: [0.42, 0.4, 0.46], trim: [0.74, 0.7, 0.76], gutter: [0.55, 0.55, 0.55] },
  rubble: { ...GOTHIC_STONE_BASE.rubble, tone: '#5a4a5a', perMetre: 0.9, size: [0.3, 0.9] },
  torch: { ...GOTHIC_STONE_BASE.torch, none: true },
  arch: Object.freeze({ door: { seg: 8 }, vault: { rise: 0.9, maxRise: 4, seg: 12 } }),
  dress: FUNGAL_GROTTO,
});
STAGE_KITS['drowned-shrine'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  plinth: { h: 0.5, out: 0.12 },
  cornice: { h: 0.35, out: 0.2 },
  pilaster: { w: 0.6, out: 0.2, bands: { base: { h: 0.3, out: 0.05 }, cap: { h: 0.25, out: 0.06 } } },
  tiles: {
    wall: { family: tileFamilyOf({ gen: 'stone-brick', stone: [96, 118, 110], mortar: [52, 70, 62], bond: 'rubble', rows: 6, cols: 5, radius: 0.3, shadow: 0.5, mortarThick: 0.1, vary: 30, grain: 12, bevel: 0.25, jointDepth: 0.6, grime: 0.8, chips: 0.6, seed: 631 }), scale: 2 },
    floor: { family: tileFamilyOf({ gen: 'flagstone', stone: [84, 106, 96], mortar: [40, 58, 50], gravel: [60, 80, 70], cells: 4, mortarThick: 0.06, wobble: 2, vary: 24, grain: 12, lost: 0.12, cracked: 0.35, seed: 633 }), perBay: true },
    ceiling: { family: ROCK('cave', [62, 82, 80], 637, 40), scale: 2.6 },
    trim: { family: ROCK('slate', [120, 134, 124], 639, 30), scale: 1.6 },
    gutter: { key: 'soil-mud', scale: 1.2 },
  },
  tint: { wall: [0.74, 0.84, 0.82], floor: [0.6, 0.7, 0.68], ceiling: [0.4, 0.5, 0.52], trim: [0.82, 0.9, 0.88], gutter: [0.5, 0.6, 0.6] },
  rubble: { ...GOTHIC_STONE_BASE.rubble, tone: '#5a706a', perMetre: 0.6 },
  torch: { ...GOTHIC_STONE_BASE.torch, every: 3, z: 2.4, color: '#6fe8ff', intensity: 0.6, radius: 5.5, form: 'lamp' },
  arch: ARCHED,
  motif: { family: tileFamilyOf({ gen: 'frieze', pattern: 'scallop', ground: [70, 94, 88], figure: [196, 214, 200], relief: 0.6 }), on: 'cornice', tint: [1, 1, 1] },
  dress: DROWNED_SHRINE,
});
STAGE_KITS['arcane-vault'] = Object.freeze({
  ...GOTHIC_STONE_BASE,
  plinth: { h: 0.4, out: 0.1 },
  cornice: { h: 0.4, out: 0.25 },
  pilaster: { w: 0.45, out: 0.25, bands: { base: { h: 0.22, out: 0.05 }, cap: { h: 0.22, out: 0.06 }, ring: { h: 0.06, out: 0.03, below: 0.14 } } },
  rib: { w: 0.32, drop: 0.3 },
  tiles: {
    wall: { family: tileFamilyOf({ gen: 'stone-brick', stone: [62, 60, 100], mortar: [30, 28, 54], bond: 'stack', rows: 5, cols: 3, radius: 0.04, shadow: 0.4, mortarThick: 0.05, vary: 10, grain: 4, bevel: 0.08, jointDepth: 0.4, chips: 0.05, seed: 641 }), scale: 2 },
    floor: { family: tileFamilyOf({ gen: 'flagstone', stone: [46, 46, 62], mortar: [150, 128, 70], gravel: [40, 40, 52], cells: 3, mortarThick: 0.03, wobble: 0, vary: 8, grain: 4, lost: 0, cracked: 0.05, seed: 643 }), perBay: true },
    ceiling: { family: ROCK('slate', [44, 42, 72], 647, 25), scale: 3 },
    trim: { family: ROCK('granite', [150, 140, 170], 649, 20), scale: 1.4 },
    gutter: { key: 'slate', scale: 1.2 },
  },
  tint: { wall: [0.8, 0.8, 0.9], floor: [0.62, 0.62, 0.7], ceiling: [0.36, 0.36, 0.46], trim: [0.9, 0.88, 0.94], gutter: [0.5, 0.5, 0.58] },
  rubble: { ...GOTHIC_STONE_BASE.rubble, perMetre: 0.05 },
  torch: { ...GOTHIC_STONE_BASE.torch, every: 2, z: 2.6, color: '#b98cff', intensity: 0.8, radius: 6, form: 'lamp' },
  arch: ARCHED,
  motif: { family: tileFamilyOf({ gen: 'frieze', pattern: 'rosette', ground: [44, 40, 80], figure: [200, 168, 80], relief: 0.65 }), on: 'cornice', tint: [1, 1, 1] },
  dress: ARCANE_VAULT,
});
// Two compositions of the same lining primitive, independent of the older
// starter defaults. Existing routes, walls, ribs and openings are native.
const cistern = STAGE_KITS['drowned-shrine'], guard = STAGE_KITS['deep-forge'];
const bayMasonry = (stone, mortar, scale, spec) => ({
  family: tileFamilyOf({ gen: 'dressed', stone, mortar, scale, joint: 0.012, recess: 0.006,
    chamfer: 0.007, pillow: 0.003, vary: 7, grit: 0.43, spall: 0.24, ...spec }), scale,
});
STAGE_KITS['barrel-cistern'] = Object.freeze({
  ...cistern, bay: 4.5, roomBayProfiles: ['barrel-cistern'],
  plinth: { h: 0.28, out: 0.18 }, cornice: { h: 0.22, out: 0.45 },
  pilaster: { w: 0.92, out: 0.47, bands: { base: { h: 0.30, out: 0.11 }, cap: { h: 0.29, out: 0.10 } } },
  rib: { w: 0.54, drop: 0.27 },
  torch: { ...cistern.torch, every: 1, z: 2.05, color: '#ffcb85', intensity: 1.35, radius: 7 },
  tint: { ...cistern.tint, wall: [0.86, 0.92, 0.91], floor: [0.82, 0.86, 0.85], ceiling: [0.77, 0.83, 0.83] },
  tiles: { ...cistern.tiles,
    wall: bayMasonry([117, 125, 118], [80, 86, 81], 2.4, { rows: 5, cols: 2, seed: 672 }),
    floor: bayMasonry([101, 108, 101], [71, 77, 72], 2.25, { face: 'floor', rows: 3, cols: 2, seed: 673 }),
    ceiling: bayMasonry([102, 112, 109], [82, 88, 86], 2.4, { cut: 'shaft', seed: 674 }),
    trim: bayMasonry([122, 128, 119], [90, 95, 90], 2, { cut: 'shaft', seed: 675 }),
  },
  motif: undefined, dress: undefined,
});
STAGE_KITS['guard-hall'] = Object.freeze({
  ...guard, bay: 4.3, roomBayProfiles: ['guard-hall'],
  plinth: { h: 0.45, out: 0.16 }, cornice: { h: 0.30, out: 0.29 },
  pilaster: { w: 0.67, out: 0.29, bands: { base: { h: 0.22, out: 0.09 }, cap: { h: 0.26, out: 0.08 } } },
  door: { ...guard.door, width: 2.6, height: 2.45, frame: 0.42, out: 0.25 },
  rib: { w: 0.30, drop: 0.27 },
  torch: { ...guard.torch, every: 2, z: 1.94, color: '#ffc079', intensity: 1.55, radius: 7.5 },
  tint: { ...guard.tint, wall: [0.89, 0.86, 0.80], floor: [0.77, 0.71, 0.63], ceiling: [0.73, 0.67, 0.58] },
  tiles: { ...guard.tiles,
    wall: bayMasonry([133, 122, 105], [88, 79, 68], 2.3, { rows: 5, cols: 2, seed: 677 }),
    floor: bayMasonry([109, 100, 87], [82, 72, 64], 2.2, { face: 'floor', rows: 3, cols: 2, seed: 678 }),
    ceiling: bayMasonry([93, 84, 76], [82, 75, 67], 2.6, { cut: 'shaft', seed: 679 }),
    trim: bayMasonry([110, 80, 56], [100, 73, 52], 2.0, { cut: 'veneer', cols: 1, seed: 676 }),
  },
  motif: undefined, dress: undefined,
});
// Prototype studies: closed chambers with a native structural composition
// authored by their starter recipes. Off for other rooms in the same kit.
const cisternKit = STAGE_KITS['barrel-cistern'], watchKit = STAGE_KITS['guard-hall'];
const conceptBuilders = Object.freeze({
  'ribbed-reliquary': buildConceptReliquary,
  'timber-mine': buildConceptMine,
  'octagonal-well': buildConceptWell,
});
STAGE_KITS['ribbed-reliquary'] = Object.freeze({
  ...cisternKit, roomBayProfiles: undefined, bay: 4.1,
  wall: 0.5, door: { width: 2.45, height: 3.1, out: 0.24, frame: 0.25 },
  arch: { door: { seg: 14 }, vault: { rise: 0.37, maxRise: 3.05, seg: 20, profile: 'burial' } },
  plinth: { h: 0.38, out: 0.17 }, cornice: { h: 0.19, out: 0.27 }, rib: { w: 0.43, drop: 0.23 },
  pilaster: { w: 0.65, out: 0.38, bands: { base: { h: 0.21, out: 0.08 }, cap: { h: 0.24, out: 0.1 } } },
  torch: { ...cisternKit.torch, every: 2, intensity: 1.18, radius: 6.0, color: '#ffd8a2' },
  tiles: { ...cisternKit.tiles,
    wall: bayMasonry([138, 137, 132], [91, 89, 84], 2.4, { rows: 6, cols: 2, seed: 690 }),
    trim: bayMasonry([157, 153, 144], [103, 99, 91], 2.0, { cut: 'shaft', seed: 691 }),
    ceiling: bayMasonry([135, 131, 125], [91, 89, 82], 2.4, { rows: 5, cols: 2, seed: 692 }),
  },
});
STAGE_KITS['timber-mine'] = Object.freeze({
  ...watchKit, roomBayProfiles: undefined, bay: 3.65,
  plinth: { h: 0.07, out: 0.07 }, cornice: { h: 0.10, out: 0.05 },
  pilaster: { w: 0.22, out: 0.15 }, rib: { w: 0.22, drop: 0.18 },
  torch: { ...watchKit.torch, z: 2.07, intensity: 1.35, radius: 7.3, color: '#ffba70' },
  rubble: { ...watchKit.rubble, perMetre: 0.18, size: [0.1,0.30] },
  tint: { ...watchKit.tint, wall: [0.90, 0.81, 0.72], ceiling: [0.82,0.72,0.64], trim:[0.95,0.88,0.81] },
  tiles: { ...watchKit.tiles,
    wall: { family: ROCK('cave', [126,104,82], 693, 37, { bands: 3, bandAmp: 6 }), scale: 2.5 },
    ceiling: { family: ROCK('cave', [111,93,77], 694, 36, { bands: 2, bandAmp: 5 }), scale: 2.6 },
    floor: { family: ROCK('granite', [112,95,81], 695, 27), scale: 2.0 },
  },
});
STAGE_KITS['octagonal-well'] = Object.freeze({
  ...watchKit, roomBayProfiles: undefined, bay: 4.3,
  plinth: { h: 0.16, out: 0.09 }, cornice: { h: 0.18, out: 0.15 },
  pilaster: { w: 0.29, out: 0.18 },
  door: { width: 2.3, height: 3.05, frame: 0.26, out: 0.12 },
  torch: { ...watchKit.torch, z: 2.15, intensity: 1.5, radius: 7.6, color: '#ffc17b' },
  tint: { ...watchKit.tint, wall: [0.91,0.88,0.83], trim: [0.91,0.88,0.82], ceiling: [0.90,0.86,0.80] },
  tiles: { ...watchKit.tiles,
    wall: bayMasonry([144,131,111], [96,84,68], 2.4, { rows: 5, cols: 2, seed: 696 }),
    trim: bayMasonry([161,148,125], [102,90,73], 1.75, { cut: 'shaft', seed: 697 }),
    ceiling: bayMasonry([130,121,105], [92,81,68], 2.2, { rows: 4, cols: 2, seed: 698 }),
  },
});
// The TRAIL-VALLEY kit: no architecture — a trail, a cliff and trees built to a style card (nature.js).
STAGE_KITS['trail-valley'] = Object.freeze({ shell: 'nature', style: 'nature-trail' });
// The JUNGLE-TRAIL kit: the late sixth-gen jungle — grown giants, leaf cards, a canopy the light comes through (jungle.js).
STAGE_KITS['jungle-trail'] = Object.freeze({ shell: 'jungle', style: 'jungle-mgs3' });
// The ISEKAI-MEADOW kit: the current era's open-field anime look from sixth-gen parts — a locked palette, pixel-locked
// rocks and cliffs, hats (isekai.js).
STAGE_KITS['isekai-meadow'] = Object.freeze({ shell: 'isekai', style: 'isekai-meadow' });
// The isekai GROVES: smaller levels in the same look — a bamboo grove, a sakura grove.
STAGE_KITS['isekai-bamboo'] = Object.freeze({ shell: 'isekai', style: 'isekai-bamboo' });
STAGE_KITS['isekai-sakura'] = Object.freeze({ shell: 'isekai', style: 'isekai-sakura' });
// The ALIEN-NIGHT kit: another world at night in the same look — the moon the key, lantern plants lighting the ground.
STAGE_KITS['alien-night'] = Object.freeze({ shell: 'isekai', style: 'alien-night' });
STAGE_KITS['airless-plain'] = Object.freeze({ shell: 'isekai', style: 'airless-plain' });
STAGE_KITS['isekai-garden'] = Object.freeze({ shell: 'isekai', style: 'isekai-garden' });
Object.freeze(STAGE_KITS);
/** The proportions each room kit is built by (tile-specs.js PROPORTION_RAILS): a part it inherits but never draws (the
 *  plaza's pilasters, the nave's ribs) is not offered. Measured, and kept honest by tile-specs.test.js. */
export const STAGE_KIT_PROPORTIONS = Object.freeze({
  'gothic-stone': ['bay', 'plinth', 'cornice', 'pilaster', 'rib', 'door', 'torch'],
  catacomb: ['bay', 'plinth', 'cornice', 'pilaster', 'rib', 'door', 'torch'],
  'gothic-nave': ['bay', 'plinth', 'cornice', 'torch', 'column', 'arcade', 'vault'],
  'island-plaza': ['bay'],
  'research-lab': ['bay'],
  ...Object.fromEntries(BAY_REGISTERS.map((r) => [`bay-${r}`, ['bay']])),
});
/** Kit ids a recipe may still carry from before a kit was renamed: read as the kit it became. */
export const STAGE_KIT_ALIASES = Object.freeze({ 'delfino-plaza': 'island-plaza' });
/** A kit id (or an alias) → the kit's id; the id as given when it names neither, so the refusal can quote it. */
export const resolveKitId = (id) => STAGE_KIT_ALIASES[id] || id;
/** A kit by id: a written kit, or a composed look (era/style/looks.js), which is open ground in the isekai shell. */
export const stageKit = (id) => STAGE_KITS[id] ?? (lookOf(id) ? { shell: 'isekai', style: id } : undefined);
/** The shells whose kits are OPEN GROUND: a trail, a climb, a level's land and its natural world are drawn from their
 * style cards (gameworld/nature.js SHELLS). A kit with another shell (the nave, the plaza, the lab) or none (the crypt's
 * stone, the catacomb) is a ROOM kit: a building's, never a level's ground. */
export const GROUND_SHELLS = Object.freeze(['nature', 'jungle', 'isekai']);
/** Whether a kit (an id, an alias or a composed look) is open ground. */
export const isGroundKit = (id) => GROUND_SHELLS.includes(stageKit(resolveKitId(id))?.shell);
/** The written ground kits, for a refusal or a card to list. */
export const GROUND_KITS = Object.freeze(Object.keys(STAGE_KITS).filter((k) => GROUND_SHELLS.includes(STAGE_KITS[k].shell)));
/** What to say to a room kit given as ground: the door that builds it. */
export const roomKitDoor = (id) => `'${id}' is a room kit, not open ground: a dungeon, a crypt or an interior is a building level, levels.<id>.building: { use: 'crypt', kit: '${resolveKitId(id)}' } (a quick game: quick.building)`;
const VARIANTS = ['a', 'b', 'c', 'd'];

/** The recipe's own tiles (`tiles: { wall: { gen, … } }`, tile-specs.js) over the kit's, surface by surface: each spec
 *  becomes a four-variant family named from its numbers, laid where the kit laid its own. A dressing that paves its own
 *  floor (the nave's runner and kerbs) keeps it. */
const DERIVED_PARTS = Object.freeze({ pillar: 'trim', plinth: 'trim', path: 'floor' });
function withRecipeTiles(kit, kitId, tiles) {
  if (!tiles || typeof tiles !== 'object' || Array.isArray(tiles)) throw new Error('stage: tiles is { <surface>: { gen, … } }');
  const out = { ...kit.tiles }, tint = { ...kit.tint }, cells = { ...kit.cells };
  for (const [part, spec] of Object.entries(tiles)) {
    // a part a kit draws in another's tile, a surface of its own when a recipe names one: the PILLARS (pilasters, engaged
    // columns) and the PLINTH (the baseboard along the walls' feet) in the trim's laying, cells and band, the PATH (the
    // nave's runner) in the floor's; a pillar upright (a fluted shaft's flutes stand up it)
    const from = !kit.tiles[part] && DERIVED_PARTS[part];
    if (from && kit.tiles[from]) {
      const { key, ...was } = kit.tiles[from], n = normalizeTileSpec(spec, `stage: tiles.${part}`);
      const laid = n.gen === 'dressed' && n.scale === undefined ? { ...spec, scale: was.scale ?? 2 } : spec;
      out[part] = { ...was, family: tileFamilyOf(laid, `stage: tiles.${part}`), scale: laid.scale ?? was.scale ?? 1, ...(part === 'pillar' ? { upright: true } : {}), ...(n.gen === 'dressed' ? { variants: 2 } : {}) };
      if (tint[from]) { const v = r5(tint[from].reduce((a, b) => a + b, 0) / 3); tint[part] = [v, v, v]; }
      cells[part] = kit.cells[from];
      continue;
    }
    if (!kit.tiles[part]) throw new Error(`stage: tiles.${part}: kit '${kitId}' has no ${part} surface (surfaces: ${Object.keys(kit.tiles).join(', ')})`);
    const n = normalizeTileSpec(spec, `stage: tiles.${part}`), { key, ...was } = kit.tiles[part];
    // (dressed stone with no scale of its own is painted at the metres the kit lays this surface at: a floor laid a tile a
    // bay, at the bay's)
    const bayFloor = part === 'floor' && kit.bay && kit.shell !== 'lab' && kit.shell !== 'bay';
    const laid = n.gen === 'dressed' && n.scale === undefined ? { ...spec, scale: bayFloor ? kit.bay : was.scale ?? 2 } : spec;
    // (a dressed family's every block is its own stone already: two variants, half the bytes, read as varied as four)
    out[part] = { ...was, family: tileFamilyOf(laid, `stage: tiles.${part}`), scale: laid.scale ?? was.scale ?? 1, ...(n.gen === 'dressed' ? { variants: 2 } : {}) };
    // the kit's tint sets the value band a surface lives in; the recipe's own colour is the hue, so keep the band, drop the cast
    if (tint[part]) { const v = r5(tint[part].reduce((a, b) => a + b, 0) / 3); tint[part] = [v, v, v]; }
  }
  return { ...kit, tiles: out, tint, cells };
}

// ── plan ─────────────────────────────────────────────────────────────────────
const onGrid = (v, g) => Math.abs(v / g - Math.round(v / g)) < 1e-9;

/** Validate + resolve the recipe. Structural errors throw (at mint); nothing here is advisory. */
/** The materials a recipe may set down to be looked at (`samples`). A LIQUID is any of the matter table's (rupa/matter.js),
 *  drawn as every liquid is, from its own look (rupa/liquid-look.js: its thickness and smoothness from its physics, its
 *  colour, clearness and film beside); a METAL a cube: `tint` its colour under no light, `rough` 0 a mirror to 1 chalk,
 *  `metal` 1 a bare metal (the form render's, channels/form.js). */
// The bounded resident catalog consists of solid box parts. Ask the same
// builder as the drawing for its extrema, including the tools and handles.
export function stagePropFit({ rooms, props }) {
  const { x, y, w, d, h } = rooms[0];
  const bounds = props.map((item) => {
    const points = propFaces({ rooms }, [item], () => ({ scale: 1 })).faces.flatMap(f => f.corners);
    const extreme = fn => [0, 1, 2].map(i => fn(...points.map(p => p[i])));
    return { id: item.id, min: extreme(Math.min), max: extreme(Math.max) };
  });
  const issues = [];
  const check = (id, against, gap) => {
    if (gap < -1e-8) issues.push({ id, against, overlapMm: Math.ceil(-gap * 1000 - 1e-7) });
  };
  for (const [i, a] of bounds.entries()) {
    check(a.id, 'wall', Math.min(a.min[0] - x, a.min[1] - y, x + w - a.max[0], y + d - a.max[1]));
    check(a.id, 'ceiling', h - a.max[2]);
    for (const b of bounds.slice(0, i)) {
      check(a.id, b.id, Math.max(...a.min.map((v, k) => Math.max(v - b.max[k], b.min[k] - a.max[k]))));
    }
  }
  return { bounds, issues };
}

const METAL_SAMPLES = Object.freeze({
  chrome: Object.freeze({ tint: [0.9, 0.9, 0.92], rough: 0.1, metal: 1 }),
  steel: Object.freeze({ tint: [0.56, 0.57, 0.6], rough: 0.34, metal: 1 }),
});
export const SAMPLES = Object.freeze({ ...Object.fromEntries(LIQUID_IDS.map((id) => [id, Object.freeze({ pool: true, metal: 0, ...liquidLook(id) })])), ...METAL_SAMPLES });
function sampleFaces(plan) {
  const out = [];
  (plan.samples || []).forEach((q, i) => {
    const M = SAMPLES[q.of], [x, y] = q.at, group = `stage:sample-${q.of}`, node = `sample-${i + 1}`, n0 = out.length;
    if (M.pool) {
      // (a pool: a ring of many points, its edge wandering by the sample's own dice. A LIQUID STANDS PROUD of what it
      // lies on, as a coat does of its wall (era/laws.js 'layers-stand-proud'): its face `thick` over the floor, its
      // edge a rounded lip down to it in two steps, so the lip turns the light and the pool reads as lying ON the floor)
      const R = (q.size ?? 3) / 2, N = 72, T = M.thick, ph = [1, 2, 3].map((j) => hash3(i, j, 4441) * 2 * Math.PI);
      // (its outline a smooth one: a few slow waves round it by the sample's dice, never a corner)
      const ring = (k, inset, z) => { const a = (k / N) * 2 * Math.PI, r = R * (0.9 + 0.1 * Math.sin(a * 2 + ph[0]) + 0.06 * Math.sin(a * 3 + ph[1]) + 0.03 * Math.sin(a * 5 + ph[2])) - inset; return P([x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r, z]); };
      const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => r5(c / l)); };
      const lip = (k, i0, z0, i1, z1) => { const a = ring(k, i0, z0), b = ring(k + 1, i0, z0), c = ring(k + 1, i1, z1), d = ring(k, i1, z1), u = sub(b, a), v = sub(d, a);
        const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), up = n[2] < 0 ? n.map((c2) => -c2) : n;
        out.push({ corners: [a, b, c, d], normal: up, outNormal: up, tint: M.tint, group }); };
      for (let k = 0; k < N; k++) {
        out.push({ corners: [P([x, y, T]), ring(k, T * 3, T), ring(k + 1, T * 3, T)], normal: [0, 0, 1], outNormal: [0, 0, 1], tint: M.tint, group });
        lip(k, T * 3, T, T * 1.2, T * 0.7); lip(k, T * 1.2, T * 0.7, 0, 0.002);
      }
    } else { const h = q.size ?? 1; box(out, [x - h / 2, y - h / 2, 0], [x + h / 2, y + h / 2, h], { key: null, scale: 1, tint: M.tint, group }, h, ['-z']); }
    for (let k = n0; k < out.length; k++) out[k].node = node;
  });
  return out;
}

const flip2 = (s) => (s.startsWith('+') ? `-${s[1]}` : `+${s[1]}`);
export function planStage(m = {}) {
  // a composed interior (era/compose.js): its kit composed from a value on each bay axis, its id the bay kit it names
  const composed = m.compose !== undefined ? composeForBuild(m) : null;
  const kitId = resolveKitId(m.kit || (composed ? `bay-${composed.construction}` : 'gothic-stone'));
  if (composed && !kitId.startsWith('bay-')) throw new Error(`stage: compose composes a bay room (a hangar, a warehouse, a lab, an office); kit '${kitId}' is not one`);
  const kit00 = composed ? bayKitOf(composed) : stageKit(kitId);
  // (a bay building seated on open ground, era/stage-buildings.js: its windows' sun is the land's, `_sun` { el, toward,
  // day }, the daylight in at its windows as bright as the land's day; set into its slope, `_ground` the land against its
  // walls, and no window where the land stands over it)
  const kitS = m._sun && kit00?.B?.glass ? (({ day = 1, ...S }) => ({ ...kit00, B: { ...kit00.B, glass: { ...kit00.B.glass, sun: { ...kit00.B.glass.sun, ...S } },
    ...(kit00.B.light?.daylight ? { light: { ...kit00.B.light, daylight: { ...kit00.B.light.daylight, intensity: r5(kit00.B.light.daylight.intensity * day) } } } : {}) } }))(m._sun) : kit00;
  const kit0 = m._ground && kitS?.B ? { ...kitS, B: { ...kitS.B, ground: m._ground } } : kitS;
  if (!kit0) throw new Error(`stage: unknown kit '${kitId}' (known: ${Object.keys(STAGE_KITS).join(', ')})`);
  // a room's CONDITION (`condition`: kept … ruined, or a word for one, condition.js): its debris and its grime from one word
  if (m.condition !== undefined && !m._condition) return planStage(withCondition(m, kit0));
  // its WEATHERING (`weathering`, weathering.js): one scale told by its causes, each where it acts on the surfaces
  if (m.weathering !== undefined && !m._weathering) return planStage(withWeathering(m, kit0));
  // the art direction (art-direction.js) first: its tiles, proportions and dressing; the recipe's own tiles and
  // proportions are then laid over it, surface by surface
  const artA = m.art !== undefined ? kitWithArt(kit0, kitId, artForBuild(kitId, m.art), STAGE_KIT_PROPORTIONS[kitId] || [], tileFamilyOf) : null;
  const kitArt = artA ? withRecipeTiles(artA.kit, kitId, artA.tiles) : kit0;
  const kitT = m.tiles ? withRecipeTiles(kitArt, kitId, m.tiles) : kitArt;
  // the recipe's own proportions (tile-specs.js PROPORTION_RAILS) over the kit's: its columns, plinths, bays, doors
  const kitP = m.proportions ? { ...kitT, ...proportionsOver(kitT, kitId, m.proportions, STAGE_KIT_PROPORTIONS[kitId] || []) } : kitT;
  if (m.grime !== undefined && !(typeof m.grime === 'number' && m.grime >= 0 && m.grime <= 1)) throw new Error('stage: grime is a number from 0 (just built) to 1 (abandoned for centuries)');
  let kitG = m.grime !== undefined ? withGrime(kitP, kitId, m.grime, !!(m.tiles && m.tiles.wall) || !!artA) : kitP;
  // (weathered, weathering.js: its render walls' coat lost as far as its causes took it, damp low and water high)
  if (m._weathering && m.coat !== false) kitG = weatherKit(kitG, m._weathering);
  // THE COAT IS OPTIONAL (`coat: false`): a kit whose wall wears a coat of render lays its bare wall, the same stone
  // with nothing over it, on every storey that wore it; a kit without a coat is as it was. Bare by intent answers the
  // coat's question (era/room-craft.js) as a wall all alike answers the rhythm's
  if (m.coat !== undefined && m.coat !== false) throw new Error(`stage: coat is false (the wall bare, on purpose), or left out (the kit's own), got ${JSON.stringify(m.coat)}`);
  if (m.coat === false) {
    const bare = (t) => { const S = t && t.family ? generatedSpecOf(`${t.family}-a`) : null;
      if (!S || S.cfg.cut !== 'render') return t;
      const { cut, render, loss, metres, ...cfg } = S.cfg;
      return { ...t, family: tileFamilyOf({ gen: S.gen, ...cfg }) }; };
    const up = kitG.tiles.wallUpper, upSpec = up && up.family ? generatedSpecOf(`${up.family}-a`) : null, { wallUpper, ...rest } = kitG.tiles;
    kitG = { ...kitG, tiles: { ...rest, wall: bare(kitG.tiles.wall), ...(up && !(upSpec && upSpec.cfg.cut === 'render') ? { wallUpper: up } : {}) } };
  }
  // EARTH (`earth: 0…1`): how far the floor has given way to packed dirt (era/nave.js blendsByCause); the recipe's
  // own over the art direction's; a kit without blends takes none
  if (m.earth !== undefined && !(typeof m.earth === 'number' && m.earth >= 0 && m.earth <= 1)) throw new Error('stage: earth is a number from 0 (a laid floor) to 1 (mostly packed dirt)');
  const earthAt = m.earth ?? (kitG.dress && kitG.dress.earth ? kitG.dress.earth.amount : 0);
  // IVY (`ivy: 0…1`): how much ivy has taken the bare walls (era/crypt.js ivyGrowth); a dressing without walls takes none
  if (m.ivy !== undefined && !(typeof m.ivy === 'number' && m.ivy >= 0 && m.ivy <= 1)) throw new Error('stage: ivy is a number from 0 (none) to 1 (overgrown)');
  if (m.ivy !== undefined && kitG.dress && kitG.dress.niches) kitG = { ...kitG, dress: { ...kitG.dress, ivy: { ...IVY, ...(kitG.dress.ivy || {}), amount: m.ivy } } };
  // SHADOWS (`shadows: { torch, sun, cells }`, opt-in): the gen-6 shadow upgrades. `torch` 'hard' or 'soft' gives every
  // placed light a shadow test (a torch no longer lights what a column hides from it); `sun` is the key's soft edge in
  // degrees (0 hard); `cells` the finest a surface is cut for light to land on (metres), so a shadow has corners to
  // fall on. Absent ⇒ today's bake: no torch shadows, a hard sun, the kit's cells.
  const shadows = m.shadows !== undefined ? readShadows(m.shadows) : null;
  // SHADE (`shade: 0.02…0.6`, opt-in, the form render's): how much of the light a surface turned from every lamp keeps
  // (form/room-light.js, the solve's contrast; left out, what the look's ambient gives). Low, a room of black shade and
  // lamp-lit pools, its figures lit by its lamps where they stand (scene/channels/form.js lightAt); the paint render
  // keeps its own bake
  if (m.shade !== undefined && !(typeof m.shade === 'number' && m.shade >= 0.02 && m.shade <= 0.6)) throw new Error('stage: shade is the share of the light a surface turned from every lamp keeps, 0.02 (black shade) to 0.6');
  const shade = m.shade ?? null;
  // PLOT (`plot: { <room>: { torches?, fill?, key?, lead? } }`, opt-in): a room's light DESIGNED, not laid by the kit's
  // rhythm (era/laws.js 'value-by-light': a place's contrast is its light's). `torches` how many of its wall torches it
  // keeps, spread round it (the rest taken down, fixture and all); `fill` what each kept one gives (× its own: the form
  // render's bake is solved against its median lamp, so its contrast is the lamps' strengths against each other, not
  // their level); `key` the gain on what hangs over its floor (a ring of candles: the room's key, a pool over the fight);
  // `lead` the way on lit: a pair of torches flanking its doorway to the next room, at that gain over the kit's own. A room it names none of, as
  // the kit lays it. Rooms' ids are the stage's (a program's roles)
  const plotRooms = m.plot !== undefined ? readPlot(m.plot) : null;
  if (shadows && shadows.cells) kitG = { ...kitG, cells: Object.fromEntries(Object.entries(kitG.cells).map(([k, v]) => [k, Math.min(v, shadows.cells)])) };
  // DRESS (`dress: false`): the kit's bones only, its dressing left out: no set piece, no accent, no doodads, no blends.
  // A specimen of a room's structure and light, before anything is placed in it. Absent ⇒ the kit as dressed.
  if (m.dress !== undefined && m.dress !== false) throw new Error('stage: dress is false (the kit\'s bones only), or left out (the kit as dressed)');
  if (m.dress === false) kitG = { ...kitG, dress: null };
  const kit = kitG.dress && kitG.dress.moss && earthAt > 0 ? { ...kitG, dress: { ...kitG.dress, earth: { ...EARTH, ...(kitG.dress.earth || {}), amount: earthAt } } }
    : kitG.dress && kitG.dress.earth ? { ...kitG, dress: { ...kitG.dress, earth: undefined } } : kitG;
  // TONE (`tone`, tone.js): colour as its own concern; the build is drained to its values and the page colours them
  const tone = m.tone !== undefined ? readTone(m.tone) : null;
  // INTERCEPTORS (`growth`, `litter`, `cracks`: interceptors.js): detail grown on the built rooms, never colliding
  // the art direction's dials first, the recipe's own over them, kind by kind
  const icp0 = readInterceptors(m), icpAll = { ...(kit.intercept || {}), ...(icp0 || {}) }, icp = Object.values(icpAll).some((v) => v > 0) ? icpAll : null;
  const refId = resolveLook(m.reference || kit0.reference || 'gothic-night');
  const ref0 = SIXTH_GEN_REFERENCES[refId];
  if (!ref0) throw new Error(`stage: unknown reference '${m.reference}' (known looks: ${SIXTH_GEN_LOOK_IDS.join(', ')})`);
  // (a kit may carry its own air over its look's, a room the look's light without its hue: the recipe's own look keeps its own)
  const ref = kit0.ambient && !m.reference ? { ...ref0, light: { ...ref0.light, ambient: kit0.ambient } } : ref0;
  // a sunlit kit (the plaza) is lit by its look's key: a look with no sun has nothing to light it with
  if (kit0.sun && !ref.light.key) throw new Error(`stage: kit '${kitId}' is lit by the sun; give it a look with one (${SIXTH_GEN_LOOK_IDS.filter((l) => SIXTH_GEN_REFERENCES[resolveLook(l)].light.key).join(', ')})`);
  if (!Array.isArray(m.rooms) || !m.rooms.length) throw new Error('stage: needs a non-empty `rooms` array ({ id, x, y, w, d, h })');
  const g = kit.grid, byId = new Map();
  // LIFT (`lift`, or the art direction's): every room's height times it, to the half metre — don't be afraid of height
  if (m.lift !== undefined && !(typeof m.lift === 'number' && m.lift >= 1 && m.lift <= 2)) throw new Error('stage: lift is a number from 1 (as drawn) to 2 (every room twice as tall)');
  const lift = m.lift ?? kit.lift ?? 1;
  // ATMOSPHERE (`atmosphere: { fog, dust, flicker }`, or the art direction's): the look's fog thickened or thinned
  // (a factor), dust in the air (0–1, channels/motes.js), the torches' flicker pace (fire.js `pace`)
  const At = { ...(kit.atmosphere || {}), ...(m.atmosphere && typeof m.atmosphere === 'object' ? m.atmosphere : {}) };
  for (const [k, lo, hi] of [['fog', 0.3, 3], ['dust', 0, 1], ['flicker', 0.2, 2]]) if (At[k] !== undefined && !(typeof At[k] === 'number' && At[k] >= lo && At[k] <= hi)) throw new Error(`stage: atmosphere.${k} is a number from ${lo} to ${hi}`);
  // STOREYS (`rooms[].storey`, storeys.js): rooms stacked over the storey below, a link across two storeys a stair
  const storeyed = m.rooms.some((r) => r && r.storey !== undefined && r.storey !== 0);
  if (storeyed && kit.shell === 'plaza') throw new Error(`stage: kit '${kitId}' is open to the sky; storeys stand in a room kit with ceilings`);
  const flatIds = new Set(m._storey ? m._storey.flat : []);
  const rooms = m.rooms.map((r, i) => {
    const id = r.id ?? `r${i}`;
    if (byId.has(id)) throw new Error(`stage: duplicate room id '${id}'`);
    if (r.storey !== undefined && !(Number.isInteger(r.storey) && r.storey >= 0 && r.storey <= 6)) throw new Error(`stage: room '${id}' storey is a whole number from 0 (the ground) to 6`);
    for (const k of ['x', 'y', 'w', 'd', 'h']) if (!Number.isFinite(r[k])) throw new Error(`stage: room '${id}' needs a numeric ${k}`);
    for (const k of ['x', 'y', 'w', 'd']) if (!onGrid(r[k], g)) throw new Error(`stage: room '${id}' ${k}=${r[k]} is off the ${g} m grid`);
    if (r.w < 2 * g || r.d < 2 * g || r.h < 2.5) throw new Error(`stage: room '${id}' is too small (w, d ≥ ${2 * g} m, h ≥ 2.5 m)`);
    const t = kit.wall / 2;   // the interior: the box inset by half a wall
    // `open`: sides left out (a stage SET seen from the open side while iterating — no third or fourth wall)
    const open = Array.isArray(r.open) ? r.open.filter((s) => ['-x', '+x', '-y', '+y'].includes(s)) : [];
    const room = { id, box: [r.x, r.y, r.x + r.w, r.y + r.d], x0: r.x + t, y0: r.y + t, x1: r.x + r.w - t, y1: r.y + r.d - t, h: lift === 1 ? r.h : Math.round(r.h * lift * 2) / 2, open, openings: { '-x': [], '+x': [], '-y': [], '+y': [] },
      ...(storeyed ? { storey: r.storey ?? 0 } : {}), ...(flatIds.has(id) ? { flat: true } : {}),
      // (a hall's gallery, a building designed as a fighting map: programs.js FIGHT; resolved below)
      ...(r.gallery ? { gallery: { ...r.gallery } } : {}) };
    byId.set(id, room);
    return room;
  });
  for (const [id, q] of Object.entries(plotRooms ?? {})) if (q.walls?.direction) {
    if (!byId.has(id)) throw new Error(`stage: plot.${id}.walls.direction names an unknown room`);
    if (kitId !== 'gothic-ashlar' || m.dress === false || m.rhythm === 'same' || storeyed || m._storey || q.window || q.pit) {
      throw new Error(`stage: plot.${id}.walls.direction is for dressed, single-storey gothic-ashlar rooms without a plotted window, pit or rhythm: 'same'`);
    }
  }
  for (const [id, q] of Object.entries(plotRooms ?? {})) if (q.dungeonWall) {
    if (!byId.has(id) || !BACKDROP_KITS.includes(kitId) || storeyed || m._storey || q.pit || q.window || m.dress === false)
      throw new Error(`stage: plot.${id}.dungeonWall needs a dressed single-storey RPG dungeon room without a pit or great window`);
  }
  for (const [id, q] of Object.entries(plotRooms ?? {})) if (q.roomBays) {
    const r = byId.get(id);
    if (!r || !kit.roomBayProfiles?.includes(q.roomBays.profile) || r.open.length || storeyed ||
        m._storey || q.pit || q.window || q.dungeonWall || q.walls || q.oculus || r.h < 3.5)
      throw new Error(`stage: plot.${id}.roomBays needs a compatible enclosed single-storey room (at least 3.5 m high) without conflicting wall or roof dressing`);
  }
  const St = storeyed ? readStoreys(rooms) : null, stairLinks = [];
  const links = (m.links || []).filter((l) => {
    if (!storeyed) return true;
    const a = byId.get(l.from), b = byId.get(l.to);
    if (!a || !b || a.storey === b.storey) return true;
    if (Math.abs(a.storey - b.storey) !== 1) throw new Error(`stage: link ${l.from} → ${l.to} joins storeys ${a.storey} and ${b.storey}; a stair climbs one storey`);
    stairLinks.push(l);
    return false;
  }).map((l) => {
    const a = byId.get(l.from), b = byId.get(l.to);
    if (!a || !b) throw new Error(`stage: link ${l.from} → ${l.to} names an unknown room`);
    const width = l.width ?? kit.door.width, height = Math.min(l.height ?? kit.door.height, a.h - 0.5, b.h - 0.5);
    // the shared wall: a's +x is b's −x, etc.; the doorway centres on the overlap
    let wall = null;
    const [ax0, ay0, ax1, ay1] = a.box, [bx0, by0, bx1, by1] = b.box;
    if (ax1 === bx0) wall = { ax: '+x', bx: '-x', at: ax1, lo: Math.max(a.y0, b.y0), hi: Math.min(a.y1, b.y1) };
    else if (bx1 === ax0) wall = { ax: '-x', bx: '+x', at: ax0, lo: Math.max(a.y0, b.y0), hi: Math.min(a.y1, b.y1) };
    else if (ay1 === by0) wall = { ax: '+y', bx: '-y', at: ay1, lo: Math.max(a.x0, b.x0), hi: Math.min(a.x1, b.x1) };
    else if (by1 === ay0) wall = { ax: '-y', bx: '+y', at: ay0, lo: Math.max(a.x0, b.x0), hi: Math.min(a.x1, b.x1) };
    if (!wall || wall.hi - wall.lo < width + 2 * kit.door.frame) throw new Error(`stage: rooms '${a.id}' and '${b.id}' do not share enough wall for a ${width} m doorway`);
    // (`along`: the doorway's middle set along its wall, plan metres, a ring's second doorway off the first: programs.js
    // FIGHT; absent, the shared wall's middle on the grid)
    if (l.along !== undefined && !(Number.isFinite(l.along) && l.along - width / 2 >= wall.lo + kit.door.frame - 1e-6 && l.along + width / 2 <= wall.hi - kit.door.frame + 1e-6)) throw new Error(`stage: link ${a.id} → ${b.id} along ${l.along} stands off the wall they share (its middle from ${wall.lo + kit.door.frame + width / 2} to ${wall.hi - kit.door.frame - width / 2})`);
    const mid = l.along !== undefined ? l.along : Math.round((wall.lo + wall.hi) / 2 / g) * g;
    const op = { lo: mid - width / 2, hi: mid + width / 2, top: height };
    a.openings[wall.ax].push(op); b.openings[wall.bx].push(op);
    return { from: a.id, to: b.id, wall: wall.ax, at: wall.at, ...op };
  });
  // WAYS (`ways: [{ room, side, width?, along? }]`): a doorway out of a room through an outside wall, the middle of that
  // side (a building standing in open ground is walked into by it); the side must face out (no room against it there). A
  // room on an upper storey has one too: a building set into its slope is walked into at the ground its storey stands on.
  // `along`: the doorway's middle along its side (plan metres, off the grid), where a passage outside meets it (a
  // tunnel under a street, network/passage.js); absent, the side's middle on the grid
  const ways = (m.ways || []).map((w) => {
    const r = byId.get(w.room);
    if (!r) throw new Error(`stage: way out of '${w.room}', which is not a room`);
    if (!['-x', '+x', '-y', '+y'].includes(w.side)) throw new Error(`stage: way out of '${w.room}' needs side, one of -x +x -y +y`);
    const width = w.width ?? kit.door.width, height = Math.min(w.height ?? kit.door.height, r.h - 0.5), alongX = w.side.endsWith('y');
    const lo0 = alongX ? r.x0 : r.y0, hi0 = alongX ? r.x1 : r.y1, mid = w.along !== undefined ? w.along : Math.round((lo0 + hi0) / 2 / g) * g;
    if (hi0 - lo0 < width + 2 * kit.door.frame) throw new Error(`stage: the ${w.side} wall of '${r.id}' is too short for a ${width} m way out`);
    if (w.along !== undefined && !(Number.isFinite(w.along) && w.along - width / 2 >= lo0 + kit.door.frame - 1e-6 && w.along + width / 2 <= hi0 - kit.door.frame + 1e-6)) throw new Error(`stage: way out of '${r.id}' along ${w.along} stands off its ${w.side} wall (its middle from ${lo0 + kit.door.frame + width / 2} to ${hi0 - kit.door.frame - width / 2})`);
    const at = w.side === '-y' ? r.box[1] : w.side === '+y' ? r.box[3] : w.side === '-x' ? r.box[0] : r.box[2];
    const op = { lo: mid - width / 2, hi: mid + width / 2, top: height };
    r.openings[w.side].push(op);
    return { room: r.id, side: w.side, at, ...op };
  });
  // A GALLERY'S DOORWAY (a building designed as a fighting map, program-core.js fight.gallery): the storey over the
  // ground's room opens onto the hall's catwalk through the wall they share, at that storey's floor; laid where the
  // catwalk fits (bay.js catwalkLayout), else the hall keeps its catwalk as it was and the gallery is said lost. A storey
  // built alone takes the doorway as its rooms' raw openings (`_openings`: storeys.js assembleStoreys)
  const galleries = [];
  for (const r0 of m.rooms) for (const o of r0._openings ?? []) byId.get(r0.id)?.openings[o.side].push({ lo: o.lo, hi: o.hi, top: o.top, ...(o.sill ? { sill: o.sill } : {}) });
  for (const r of rooms) {
    if (!r.gallery || r.gallery.z !== undefined) continue;
    const G = r.gallery, f = byId.get(G.from), s = G.side, X = s.endsWith('x');
    delete r.gallery;
    if (!storeyed || !f || !kit.B?.catwalk || !(f.storey > r.storey)) { galleries.push({ hall: r.id, from: G.from, side: s, lost: !storeyed || !f ? `no storey over the ${r.id} to enter it from` : !kit.B?.catwalk ? `kit '${kitId}' builds no catwalk` : `the ${G.from} stands no higher than the ${r.id}` }); continue; }
    const line = s === '-x' ? r.box[0] : s === '+x' ? r.box[2] : s === '-y' ? r.box[1] : r.box[3], fl = s === '-x' ? f.box[2] : s === '+x' ? f.box[0] : s === '-y' ? f.box[3] : f.box[1];
    const lo0 = Math.max(X ? r.y0 : r.x0, X ? f.y0 : f.x0), hi0 = Math.min(X ? r.y1 : r.x1, X ? f.y1 : f.x1), width = kit.door.width;
    const z = r5(f.z0 - r.z0), top = Math.min(kit.door.height, f.h - 0.5), mid = Math.round((lo0 + hi0) / 2 / g) * g, fs = flip2(s);
    if (Math.abs(line - fl) > 1e-6 || hi0 - lo0 < width + 2 * kit.door.frame || r.h < z + top + 1) { galleries.push({ hall: r.id, from: G.from, side: s, lost: `the ${G.from} and the ${r.id} share no wall for a doorway at ${z} m` }); continue; }
    const op = { lo: mid - width / 2, hi: mid + width / 2, top: r5(z + top), sill: z };
    r.openings[s].push(op);
    const Lw = catwalkLayout(r, kit, s, z, true);
    if (!Lw) { r.openings[s].pop(); galleries.push({ hall: r.id, from: G.from, side: s, lost: `the ${r.id}'s ${s} wall holds no catwalk at ${z} m clear of its doorways` }); continue; }
    f.openings[fs].push({ lo: op.lo, hi: op.hi, top });
    r.gallery = { side: s, z, from: f.id, lo: op.lo, hi: op.hi, top };
    // (where it stands, in plan metres along its wall: its deck, its near stair along the wall, a long one's second
    // stair coming in square through its front rail, the deck's depth off the wall)
    const pc = (u) => r5(Lw.F.start + (Lw.F.U[0] + Lw.F.U[1]) * u), span = (a, b) => [pc(a), pc(b)].sort((p, q) => p - q);
    galleries.push({ hall: r.id, from: f.id, side: s, z, at: line, lo: op.lo, hi: op.hi, top, deck: span(Lw.landU, Lw.endU), near: span(Lw.startU, Lw.landU), foot: pc(0),
      ...(Lw.second ? { front: span(Lw.gapA, Lw.gapB), reach: r5(Lw.o1 + Lw.sLen) } : {}), depth: [r5(Lw.o0), r5(Lw.o1)], slope: r5(z / Lw.sLen) });
  }
  for (const [id, q] of Object.entries(plotRooms ?? {})) if (q.conceptRoom) {
    const r = byId.get(id), w = r && r.x1-r.x0, d = r && r.y1-r.y0;
    const label = `stage: plot.${id}.conceptRoom`;
    if (!r || !Object.hasOwn(conceptBuilders, kitId) || storeyed || m._storey || r.open.length ||
        q.roomBays || q.walls || q.window || q.dungeonWall || q.pit || q.cold ||
        r.openings['-x'].length || r.openings['+x'].length)
      throw new Error(`${label} needs an enclosed single-storey concept kit with no doors on its long sides or other wall dressing`);
    const center = (r.x0 + r.x1)/2;
    const mounts = [...r.openings['-y'], ...r.openings['+y']];
    if (mounts.some(o=>Math.abs((o.lo+o.hi)/2-center)>0.5 || o.hi-o.lo>3.2 || o.sill))
      throw new Error(`${label} needs narrow, centered end doorways`);
    if (kitId === 'ribbed-reliquary' && (r.h < 4.4 || w < 8 || d < w || r.openings['+y'].length || q.oculus))
      throw new Error(`${label}: reliquary needs a closed north focal wall, at least 8 m wide and 4.4 m high`);
    if (kitId === 'timber-mine' && (w < 6 || w > 10 || d < 13 || r.h < 4 || q.oculus))
      throw new Error(`${label}: mine needs a 6–10 m wide north-south run, at least 13 m long and 4 m high`);
    if (kitId === 'octagonal-well' && (Math.abs(w-d)>1.5 || w < 9.5 || d < 9.5 || r.h < 5.5 || q.oculus?.r !== 0.74))
      throw new Error(`${label}: well needs a near-square room, at least 9.5 m inside and 5.5 m high, with a 0.74 m radius oculus`);
  }
  // a building's VENTS (vents.js, a program's `vents`): a duct behind each row of rooms, a hole a body lying passes
  // through each wall they share
  const vents = m._program?.vents ? planVents(rooms, links, readVents(m._program.vents)) : null;
  if (vents) for (const h of vents.holes) rooms.find((r) => r.id === h.room)?.openings[h.side].push({ lo: h.lo, hi: h.hi, top: h.top, vent: true });
  // its INNER WINDOWS (inner-windows.js, a program's `windows`): glass between a room and its corridor, cut in both walls
  const panes = m._program?.windows ? planInnerWindows(rooms, links, readInnerWindows(m._program.windows), kit.wall) : null;
  if (panes) for (const h of panes.holes) rooms.find((r) => r.id === h.room)?.openings[h.side].push({ lo: h.lo, hi: h.hi, top: h.top, sill: h.sill, glass: true });
  for (const r of rooms) for (const k of Object.keys(r.openings)) r.openings[k].sort((p, q) => p.lo - q.lo);
  // (a stage's stairs: a keep's steep flight, or a building's switchback, construction/circulation.js STAIR_PROFILES)
  if (m.stair !== undefined && !STAIR_PROFILE_IDS.includes(m.stair)) throw new Error(`stage: stair is ${STAIR_PROFILE_IDS.join(' or ')} (a keep's steep flight, or a building's switchback)`);
  const stairs = storeyed ? placeStairs(rooms, stairLinks, links, ways, kit, m.stair ?? 'keep') : null;
  // a stage's LIFTS (`lifts: [{ lower, upper, w?, d?, at? }]`, storeys.js): each an opening through the floor between a
  // room and the one over it, where they overlap, for a deck that travels it
  const lifts = storeyed && Array.isArray(m.lifts) && m.lifts.length ? placeLifts(rooms, m.lifts) : null;
  const first = rooms[0];
  // `time: 'night'`: the style card's night takes the reference's light and air; its moon is the key (the bake's sun)
  const time = m.time ?? 'day';
  if (time !== 'day' && time !== 'night') throw new Error(`stage: time must be 'day' or 'night', got ${JSON.stringify(time)}`);
  const N = time === 'night' ? kit.dress && kit.dress.night : null;
  // (a BAY at night, era/bay.js: no night card and no sun, an interior lit by its own lamps; its windows dark, no day let in)
  const bayNight = time === 'night' && !N && !!kit.B;
  if (time === 'night' && !(N && kit.sun) && !bayNight) throw new Error(`stage: kit '${kitId}' has no night (its style card carries none)`);
  // (a bay at night keeps its reference's light but for its ambient, taken down: the day's even fill is what made a
  // hall at night read as lit through, bay.js BAY_NIGHT)
  const nightRef = N ? { ...ref, light: { ...ref.light, ambient: N.light.ambient, key: { color: N.moon.color, elevation: N.moon.elevation, azimuth: N.moon.azimuth } }, air: { ...ref.air, ...N.air } }
    : bayNight ? { ...ref, light: { ...ref.light, ambient: rgbHex(hexRgb(ref.light.ambient).map((v) => v * BAY_NIGHT.ambient)) } } : ref;
  const nightKit = N ? { ...kit, sky: { ...kit.sky, ...N.sky, sunGain: N.moon.gain } } : bayNight ? { ...kit, B: { ...kit.B, night: true } } : kit;
  // `decay` (decay.js): how hard each event hit and where; a blackout takes the ambient down and thickens the air
  const Dk = readDecay(m.decay);
  if (Dk && !(kit.dress && kit.dress.decay)) throw new Error(`stage: kit '${kitId}' can't decay (its style card carries no decay)`);
  const decay = Dk ? { ...Dk, picks: pickDecay({ kit, rooms }, kit.dress, Dk.seed) } : null;
  const dRef = decay ? (() => {
    const Dd = kit.dress.decay.air, b = decay.k.blackout, a = decay.k.abandon;
    const amb = rgbHex(hexRgb(nightRef.light.ambient).map((v, i) => v * (1 - Dd.dim * b) + Dd.tint[i] * 0.04 * b));
    return { ...nightRef, light: { ...nightRef.light, ambient: amb }, air: { ...nightRef.air, fog: { color: Dd.fog, density: r5(nightRef.air.fog.density * (1 + Dd.thicken * Math.max(a, b))) } } };
  })() : nightRef;
  // SAMPLES (`samples: [{ of, at: [x, y], size? }]`): a material set down in a room to be looked at under its light. A
  // liquid (any of rupa's: water, crude, gasoline, honey, mud, …) lies on the floor as a pool `size` metres across; a
  // metal (`chrome`, `steel`) stands as a cube `size` metres on a side. Each is its own material to the form render: how rough, how much a metal
  if (m.samples !== undefined) {
    if (!Array.isArray(m.samples) || m.samples.length > 24 || m.samples.some((q) => !q || !SAMPLES[q.of] || !Array.isArray(q.at) || q.at.length !== 2 || !q.at.every(Number.isFinite) || (q.size !== undefined && !(q.size > 0.1 && q.size <= 20))))
      throw new Error(`stage: samples are [{ of: ${Object.keys(SAMPLES).join(' | ')}, at: [x, y], size?: metres }] (at most 24)`);
  }
  // WET (`wet`, era/wetness.js: true, a degree, 0 to 1, or { degree?, amount?, spots? }): the place wet with no depth. A wetness is a state of the surface it lies
  // on (era/laws.js 'wet-hugs-the-surface'): no thickness and no edge of its own, the relief kept, the water lying by
  // the tile's own height (its joints fill first and lie mirror-smooth, its faces darken and sheen). The dial: damp,
  // wet, brimming; past that it is a pool, which has a thickness (a sample). The form render's; a painted page none
  const wetness = (() => { try { return readWetness(m.wet); } catch (e) { throw new Error(`stage: ${e.message}`); } })();
  // DAYLIGHT (`daylight: { elevation, azimuth?, color?, gain?, alone? }`, a room kit's): a sun over rooms that stand indoors.
  // The form render takes it LIVE: every corner turned to it carries its share, and the page's hour map takes that
  // share away where a roof or a wall hides it, so it comes in at a window, a roof light or an open door as its own
  // shape on the floor, at this elevation and bearing (degrees: 0 along +x, 90 along +y). A painted page lays none.
  if (m.daylight !== undefined) {
    const D = m.daylight;
    if (!D || typeof D !== 'object' || Array.isArray(D) || Object.keys(D).some((k) => !['elevation', 'azimuth', 'color', 'gain', 'alone'].includes(k)) || (D.alone !== undefined && typeof D.alone !== 'boolean') || !(D.elevation >= 2 && D.elevation <= 88)
      || (D.azimuth !== undefined && !(D.azimuth >= 0 && D.azimuth < 360)) || (D.color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(D.color)) || (D.gain !== undefined && !(D.gain > 0 && D.gain <= 3)))
      throw new Error('stage: daylight is { elevation: 2 to 88 degrees, azimuth?: 0 up to 360, color?: \'#rrggbb\', gain?: over 0 up to 3, alone?: true (the lamps off: the room lit by the day alone) }');
    if (kit0.sun) throw new Error(`stage: kit '${kitId}' stands under its look's own sun; daylight is for rooms indoors`);
  }
  // (`rhythm: 'same'`: every wall's bays alike, meant, era/wall-rhythm.js; else the kit's own rhythm where it has one)
  if (m.rhythm !== undefined && m.rhythm !== 'same') throw new Error(`stage: rhythm is 'same' (every wall's bays alike, on purpose), or left out (the kit's own), got ${JSON.stringify(m.rhythm)}`);
  // DEBRIS (`skandart`, era/skandart.js): the kit's answer to what falls and where it rests, asked for by the recipe
  // (the answer: the recipe's own over the kit's card, or over what the room's materials shed when it has none,
  // skandart-derive.js; a room whose materials shed nothing and that names no answer of its own says so)
  const sk0 = readSkandart(m), skC = sk0 ? resolveSkandartCard(nightKit, sk0.card, { use: m._program?.use ?? null }) : null;
  if (sk0 && !skC) throw new Error(`stage: skandart: nothing kit '${kitId}' is made of sheds anything, and the recipe names no answer of its own; give one: skandart: { foot: { pieces: { <a debris shelf row>: how many } } }`);
  const sk = sk0 ? { ...sk0, card: skC.card, from: skC.from } : null;
  const planned = { kit: nightKit, kitId, ref: dRef, refId, rooms, links, ...(galleries.length ? { galleries } : {}), ...(vents && vents.ducts.length ? { vents } : {}), ...(panes && panes.windows.length ? { windows: panes } : {}), ...(sk ? { skandart: sk } : {}), ...(m._condition ? { condition: m._condition } : {}), ...(m._weathering ? { weathering: m._weathering } : {}), ...(ways.length ? { ways } : {}), ...(m.rhythm ? { rhythm: m.rhythm } : {}), ...(m.coat === false ? { coat: false } : {}), ...(m.daylight ? { daylight: m.daylight } : {}), ...(m.samples ? { samples: m.samples } : {}), ...(wetness ? { wet: wetness } : {}),
    // (its rooms' floors laid in a figure where the program asks: room-layouts.js)
    ...(m._program?.layouts ? { layouts: m._program.layouts } : {}),
    // (its rooms left bare of their stock, by role)
    ...(m._program?.bare ? { bare: m._program.bare } : {}),
    // (a military base's building is stocked by its rooms' uses, a hospital's by its own table, a
    // vernacular town's by its uses: stocking.js,
    // compose-dress.js layProps)
    ...(m._program?.base || (composed && composed.dressing === 'vernacular' && m._program?.use) ? { use: m._program.use } : m._program?.hospital ? { use: m._program.use, stock: 'hospital' } : m._program?.home ? { use: m._program.use, stock: 'home' } : {}),
    // (a composed interior's rooms read for their parts in the walk: compose-roles.js)
    ...(composed ? { compose: { axes: composed, mood: composed.mood ?? 'even', beats: beatsPinned(m), roles: m._composeRoles ?? roomRoles({ rooms, links, ways, stairs }, { goal: m._program?.goal, pinned: rolesPinned(m) }) } } : {}), spawn: [(first.x0 + first.x1) / 2, first.y0 + 1.5, 0], lights: m.lights ?? 'auto', ...(N ? { night: N } : {}), ...(decay ? { decay } : {}), ...(Object.keys(At).length ? { atmosphere: At } : {}), ...(tone ? { tone } : {}), ...(icp ? { intercept: icp } : {}), ...(shadows ? { shadows } : {}), ...(shade !== null ? { shade } : {}), ...(plotRooms ? { plot: plotRooms, ...(m._program?.goal ? { plotGoal: m._program.goal } : {}) } : {}),
    ...(St ? { storeys: St.z0s.map((z0, index) => ({ index, z0 })), flat: St.flat, stairs, ...(lifts ? { lifts } : {}) } : {}), ...(m._storey ? { cuts: m._storey } : {}) };
  // a composed interior's things (compose-dress.js): the recipe's own (`props`, laid at authoring time and edited since),
  // else laid now; `props: false` none. A storey takes the ones in its rooms. A building designed as a fighting map
  // (programs.js FIGHT `cover`) lays its halls' cover over them, composed or not (compose-dress.js layCover)
  const coverAsk = !!m._program?.fight?.cover && !m._storey && !Array.isArray(m.props) && m.props !== false;
  if (composed || m.props !== undefined || coverAsk) {
    if (m.props !== undefined && m.props !== false && !Array.isArray(m.props)) throw new Error('stage: props is a list of items ([{ id, kind, room, at, facing }]), or false for none');
    const list0 = Array.isArray(m.props) ? m.props : m.props === false || !composed ? [] : layProps(planned);
    const mine = new Set(rooms.map((r) => r.id)), list = coverAsk ? [...list0, ...layCover(planned, list0)] : list0;
    for (const [i, it] of list.entries()) {
      if (it && typeof it.id !== 'string') throw new Error(`stage: props[${i}] needs a string id even without a finish`);
      if (!it || !PIECES[it.kind]) throw new Error(`stage: props[${i}] is { id, kind: ${Object.keys(PIECES).join(' | ')}, room, at: [x, y], facing }`);
      if (!m._storey && !mine.has(it.room)) throw new Error(`stage: props[${i}] (${it.id}) stands in '${it.room}', no room of this stage`);
      if (!Array.isArray(it.at) || it.at.length !== 2 || !['+x', '-x', '+y', '-y'].includes(it.facing)) throw new Error(`stage: props[${i}] (${it.id}) needs at: [x, y] and facing: +x | -x | +y | -y`);
      if (it.finish !== undefined) {
        if (!['workbench', 'press', 'tool-chest'].includes(it.kind))
          throw new Error(`stage: props[${i}] (${it.kind}) cannot set finish. Omit finish to keep this prop. Only workbench, press and tool-chest accept finish.`);
        if (!['kit', 'oak', 'steel'].includes(it.finish) || !/^[\w-]{1,48}$/.test(it.id))
          throw new Error(`stage: props[${i}] needs a kit, oak or steel finish and an id of 1–48 letters, digits, underscores or hyphens`);
      }
      if (it.scale !== undefined && !(typeof it.scale === 'number' && it.scale >= 0.25 && it.scale <= 4)) throw new Error(`stage: props[${i}] (${it.id}).scale is 0.25 to 4`);
    }
    planned.props = list.filter((it) => mine.has(it.room));
    if (planned.compose) planned.compose.dress = dressLaws(planned, planned.props);
    // (each room given a layout held to its laws: compose-dress.js layoutReport)
    if (planned.compose && planned.layouts) planned.compose.layouts = layoutReport(planned, planned.props);
  }
  return planned;
}
const SHADOWS = { torch: 'off', sun: 0, cells: null };
function readShadows(v0) {
  if (v0 === null || typeof v0 !== 'object' || Array.isArray(v0)) throw new Error('stage: shadows is { torch, sun, cells }');
  // (the page's own keys, the cast channel's and the live light's, are the World page's to read: scene/live-light.js)
  const v = Object.fromEntries(Object.entries(v0).filter(([k]) => !LIVE_SHADOW_KEYS.includes(k)));
  if (!Object.keys(v).length) return null;
  for (const k of Object.keys(v)) if (!(k in SHADOWS)) throw new Error(`stage: shadows.${k} is not a setting (shadows: torch, sun, cells; the page's: ${LIVE_SHADOW_KEYS.join(', ')})`);
  const S = { ...SHADOWS, ...v };
  if (!['off', 'hard', 'soft'].includes(S.torch)) throw new Error("stage: shadows.torch is 'off', 'hard' or 'soft' (a placed light's shadow, its edge soft over the flame's size)");
  if (!(typeof S.sun === 'number' && S.sun >= 0 && S.sun <= 5)) throw new Error('stage: shadows.sun is the sun\'s soft edge in degrees, 0 (hard) to 5');
  if (S.cells !== null && !(typeof S.cells === 'number' && S.cells >= 0.25 && S.cells <= 1)) throw new Error('stage: shadows.cells is the finest cut for light to land on, 0.25 to 1 metre');
  return S;
}

/** Every kit face for the plan (untinted, unlit), plus the torch seats the kit offers. */
export function buildStageGeometry(plan) {
  const { kit } = plan, out = [], seats = [], drains = [], dressBays = [], columns = [], houses = [], labs = [], pilasters = [], bayRooms = [], conceptColliders = [];
  // (a part the kit does not carry, a prop's surface on a kit drawn in stone, compose-dress.js PIECES: the kit's nearest
  // of its own, so a pillar stood in a gothic hall is its pilasters' stone; a part the kit carries reads as it did)
  const NEAREST = { column: ['pillar', 'trim', 'wall'], concrete: ['trim', 'wall'], paint: ['trim', 'wall'], cabinet: ['trim', 'wall'], beam: ['trim', 'wall'], services: ['trim', 'wall'], grate: ['trim', 'wall'] };
  const surf = (part0, variant = 0) => {
    const part = kit.tiles[part0] ? part0 : (NEAREST[part0] ?? ['trim', 'wall']).find((k) => kit.tiles[k]) ?? part0;
    const t = kit.tiles[part];
    return { key: t.family ? `${t.family}-${VARIANTS[variant % (t.variants ?? 4)]}` : t.key, scale: t.scale, tint: kit.tint[part], group: `stage:${part}`, turn: !!t.turn, cell: kit.cells[part], ...(t.upright ? { upright: true } : {}) };
  };
  // the floor is paved in BAYS: one flagstone tile spans each structural bay (so its edge joints meet the
  // pilasters), each bay its own variant; a rectangle of floor is split at the bay lines so no face straddles two
  const ft = kit.tiles.floor;
  const bays = (r) => { const nx = Math.max(1, Math.round((r.x1 - r.x0) / kit.bay)), ny = Math.max(1, Math.round((r.y1 - r.y0) / kit.bay)); return { nx, ny, bx: (r.x1 - r.x0) / nx, by: (r.y1 - r.y0) / ny }; };
  // a DRESSED floor is laid in zones across the room's long axis instead: irregular flags, a slate kerb, the
  // hexagonal runner down the middle, a kerb, flags; each zone's tile mapped the floor's way (world x, y)
  const Fd = kit.dress && kit.dress.floor;
  const zonedRect = (r, X0, Y0, X1, Y1) => {
    const alongY = r.y1 - r.y0 >= r.x1 - r.x0, c = alongY ? (r.x0 + r.x1) / 2 : (r.y0 + r.y1) / 2, w = Fd.runner / 2, base = surf('floor'), trimS = surf('trim');
    const zones = [[-Infinity, c - w - Fd.kerb, Fd.field], [c - w - Fd.kerb, c - w, null], [c - w, c + w, Fd.hex], [c + w, c + w + Fd.kerb, null], [c + w + Fd.kerb, Infinity, Fd.field]];
    for (const [z0, z1, tile] of zones) {
      const a0 = Math.max(alongY ? X0 : Y0, z0), a1 = Math.min(alongY ? X1 : Y1, z1); if (a1 - a0 < 1e-6) continue;
      // (the runner in a recipe's own path when it names one, laid and dirtied as floor)
      const sf = tile === Fd.hex && kit.tiles.path ? { ...surf('path'), group: 'stage:floor', cell: base.cell } : tile ? { ...base, key: tile.key, scale: tile.scale } : { ...trimS, tint: Fd.kerbTint, group: 'stage:floor', cell: base.cell };
      const o = alongY ? [a0, Y0, 0] : [X0, a0, 0], A = alongY ? [1, 0, 0] : [0, 1, 0], B = alongY ? [0, 1, 0] : [1, 0, 0];
      const la = a1 - a0, lb = alongY ? Y1 - Y0 : X1 - X0;
      panel(out, o, alongY ? A : B, alongY ? la : lb, alongY ? B : A, alongY ? lb : la, [0, 0, 1], { ...sf, uvOf: (p) => [p[0] / sf.scale, p[1] / sf.scale] }, base.cell);
    }
  };
  // A FLOOR'S INLAYS (a room's designed floor, its plot's `floor`): laid a few millimetres over the floor, flat, so the
  // floor stays one clear plane to fight on. A MEDALLION at the room's middle (where its fight stands): an outer band of
  // the darker course, spokes of the floor's own stone alternating worn and dark between it and an inner band, a dark
  // heart; LEDGER STONES set in the fields either side of the walk, dark slabs in a lighter frame, the room's dead
  const floorDesign = (r, ri, RF) => {
    const F = RF === true ? {} : RF, base = surf('floor'), trimS = surf('trim'), sc = ft.scale ?? 2, N = [0, 0, 1];
    const tile = (v) => (ft.family ? `${ft.family}-${VARIANTS[((v % 4) + 4) % 4]}` : base.key);
    // (each layer a little over the one under it: the courses, then the walk, then the medallion, then the stones)
    const put = (corners, key, tint, z = 0.006, scale = sc) => out.push({ corners: corners.map((c) => P([c[0], c[1], z])), normal: N, outNormal: N, texture: key, textureLit: true, uv: corners.map((c) => [r5(c[0] / scale), r5(c[1] / scale)]), tint, group: 'stage:floor' });
    const rect = (x0, y0, x1, y1, key, tint, z, scale) => { if (x1 - x0 > 1e-6 && y1 - y0 > 1e-6) put([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], key, tint, z, scale); };
    const tone = (tint, k) => tint.map((v) => Math.round(Math.min(1, v * k) * 1e5) / 1e5);
    const ftint = base.tint, ttint = trimS.tint || base.tint;
    // (its walk runs from its way in to the wall facing it, where a great window stands: across the room when the way in
    // is in a long wall; with no way in, down its long axis)
    const inn = plan.links.find((Lk) => Lk.to === r.id), fx0 = r.x0 + B, fx1 = r.x1 - B, fy0 = r.y0 + B, fy1 = r.y1 - B;
    const alongY = inn ? inn.wall === '-y' || inn.wall === '+y' : r.y1 - r.y0 >= r.x1 - r.x0;
    // (the COURSE round its walls: a dark band of the trim's stone, laid along each wall; nobody walks there)
    const bw = Math.min(F.border ?? 1.6, (fx1 - fx0) / 4, (fy1 - fy0) / 4), course = tone(ttint, 0.62);
    rect(fx0, fy0, fx1, fy0 + bw, trimS.key, course, 0.004); rect(fx0, fy1 - bw, fx1, fy1, trimS.key, course, 0.004);
    rect(fx0, fy0 + bw, fx0 + bw, fy1 - bw, trimS.key, course, 0.004); rect(fx1 - bw, fy0 + bw, fx1, fy1 - bw, trimS.key, course, 0.004);
    // (the WALK: a runner of the trim's stone down the room's long axis, from its way in to its far wall, worn pale, edged
    // either side with a dark line)
    // (the walk laid in the floor's own stone in larger slabs, worn paler; its edging the trim's, dark)
    const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, ww = (F.walk ?? 4) / 2, edge = 0.16, walkT = tone(ftint, 1.06), line = tone(ttint, 0.45), wk = tile(ri + 7);
    if (alongY) { rect(cx - ww, fy0, cx + ww, fy1, wk, walkT, 0.005, sc * 1.3); rect(cx - ww - edge, fy0, cx - ww, fy1, trimS.key, line, 0.005); rect(cx + ww, fy0, cx + ww + edge, fy1, trimS.key, line, 0.005); }
    else { rect(fx0, cy - ww, fx1, cy + ww, wk, walkT, 0.005, sc * 1.3); rect(fx0, cy - ww - edge, fx1, cy - ww, trimS.key, line, 0.005); rect(fx0, cy + ww, fx1, cy + ww + edge, trimS.key, line, 0.005); }
    const M = F.medallion === undefined ? { r: Math.min(6, (Math.min(r.x1 - r.x0, r.y1 - r.y0) - 4) / 2) } : F.medallion;
    if (M && M.r >= 2) {
      const R = M.r, n = 48, sp = M.spokes ?? 12, at = (rad, a) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)], zm = 0.007;
      const ring = (r0, r1, tint) => { for (let i = 0; i < n; i++) { const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n; put([at(r0, a0), at(r1, a0), at(r1, a1), at(r0, a1)], trimS.key, tint, zm); } };
      const rIn = R * 0.4, band = Math.max(0.35, R * 0.085), pale = tone(ttint, 1.25), darkS = tone(ftint, 0.55), paleS = tone(ttint, 1.05);
      // (an outer band pale, a dark line inside it; the spokes alternate the trim's pale stone and the floor's dark; an
      // inner band pale; a dark heart)
      ring(R - band, R, pale); ring(R - band - edge, R - band, line);
      // (a COMPASS ROSE, `medallion.rose`: in place of the spokes and the heart, a dark field and eight points on it, the
      // four winds long to the band and the four between them short, each point split down its length pale and dark as
      // a rose is drawn, and a pale boss where they meet)
      if (M.rose) {
        const R1 = R - band - edge, field = tone(ftint, 0.5);
        for (let i = 0; i < n; i++) { const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n; put([[cx, cy], at(R1, a0), at(R1, a1), [cx, cy]], tile(ri + 5), field, zm); }
        const tri = (a, b, c, key, tint, z) => put([a, b, c, a], key, tint, z);
        for (const long of [false, true]) for (let k = long ? 0 : 1; k < 8; k += 2) {
          const a = (Math.PI * k) / 4, tip = at(long ? R1 : R1 * 0.62, a), wb = R * (long ? 0.15 : 0.11), z = zm + (long ? 0.002 : 0.001);
          tri([cx, cy], tip, at(wb, a + Math.PI / 4), trimS.key, pale, z); tri([cx, cy], at(wb, a - Math.PI / 4), tip, tile(ri + k), darkS, z);
        }
        for (let i = 0; i < n; i++) { const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n; put([[cx, cy], at(R * 0.06, a0), at(R * 0.06, a1), [cx, cy]], trimS.key, pale, zm + 0.003); }
      }
      for (let k = 0; k < (M.rose ? 0 : sp); k++) {
        const a0 = (2 * Math.PI * k) / sp, a1 = (2 * Math.PI * (k + 1)) / sp, m = Math.max(2, Math.round(n / sp));
        for (let j = 0; j < m; j++) { const b0 = a0 + ((a1 - a0) * j) / m, b1 = a0 + ((a1 - a0) * (j + 1)) / m; put([at(rIn, b0), at(R - band - edge, b0), at(R - band - edge, b1), at(rIn, b1)], k % 2 ? tile(ri + k) : trimS.key, k % 2 ? darkS : paleS, zm); }
      }
      if (!M.rose) {
        ring(rIn - band, rIn, pale);
        for (let i = 0; i < n; i++) { const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n; put([[cx, cy], at(rIn - band, a0), at(rIn - band, a1), [cx, cy]], tile(ri + 5), tone(ftint, 0.4), zm); }
      }
    }
    // (the LEDGER STONES: the room's dead, set in the fields either side of the walk, beyond the medallion, in two rows
    // across the walk's line; as many as fit before the course, at most its count)
    const L = F.ledgers ?? 4, Rm = M && M.r ? M.r : 0, sw = 1.3, sl = 2.5, fw = 0.14;
    // (P across the walk, W along it; the stones lie along the walk, their long side with it)
    const Pmax = (alongY ? fx1 - fx0 : fy1 - fy0) / 2 - bw - sw / 2 - 0.5, Wrow = Math.min(3.6, (alongY ? fy1 - fy0 : fx1 - fx0) / 2 - bw - sl / 2 - 0.5);
    const slots = [];
    for (let j = 0; slots.length < L; j++) { const P0 = Math.max(Rm, ww) + 1.6 + sw / 2 + j * (sw + 1.4); if (P0 > Pmax) break; for (const sp of [-1, 1]) for (const sw2 of [-1, 1]) if (slots.length < L) slots.push([sp * P0, sw2 * Wrow]); }
    slots.forEach(([Pq, Wq], k) => {
      const c = alongY ? [cx + Pq, cy + Wq] : [cx + Wq, cy + Pq], hx = (alongY ? sw : sl) / 2, hy = (alongY ? sl : sw) / 2;
      rect(c[0] - hx, c[1] - hy, c[0] + hx, c[1] + hy, trimS.key, tone(ttint, 1.15), 0.008);
      rect(c[0] - hx + fw, c[1] - hy + fw, c[0] + hx - fw, c[1] + hy - fw, tile(ri + k), tone(ftint, 0.42), 0.009);
    });
  };
  // A FLOOR LAID BY A PLAN (a kit's `floorPlan`, era/laws.js 'floor-is-laid'): a room's floor is not one field of tile
  // but parts, each laid for what it is. A BORDER course runs round the room along its walls (its slabs' long side
  // along the wall, a tone darker: nobody walks there); the WALK runs down the room's long axis (larger slabs laid
  // along the way, a tone lighter: worn); the FIELDS either side are laid bay by bay, their joints on the pilasters'
  // lines, and along the room they keep a wall's rhythm (era/wall-rhythm.js): the second kind of bay is the first
  // with its slabs turned a quarter, the same stone laid the other way. A recipe's `rhythm: 'same'` lays every bay
  // alike. Every part's shade has a cause (era/floor-shades.js)
  const planRect = (r, ri, X0, Y0, X1, Y1, FP = kit.floorPlan) => {
    const base = surf('floor'), sc = ft.scale ?? 2, alongY = r.y1 - r.y0 >= r.x1 - r.x0;
    const shaded = (cause, v) => ({ ...base, key: ft.family ? `${ft.family}-${VARIANTS[((v % 4) + 4) % 4]}` : base.key, tint: shadeTint(base.tint, cause) });
    // (the floor's own edge is the junction band's, off the wall: the border is measured from there)
    const fx0 = r.x0 + B, fx1 = r.x1 - B, fy0 = r.y0 + B, fy1 = r.y1 - B;
    // THE PARTS LAID OVER THE REST, each a rectangle the rest is cut round: a THRESHOLD inside each doorway (the feet
    // of everyone who comes in: its slabs across the way in, larger, worn), and an APRON round the set piece (a tomb's
    // dais and a walk round it: under its candles, sooted)
    const over = [];
    if (FP.threshold) for (const sd of Object.keys(r.openings)) for (const op of r.openings[sd]) {
      const T = FP.threshold, lo = op.lo - T.margin, hi = op.hi + T.margin, S = shaded(T.shade ?? 'worn', ri + 3), ts = sc * (T.scale ?? 1);
      if (sd === '-y') over.push({ x0: lo, y0: r.y0, x1: hi, y1: fy0 + T.depth, S, scale: ts, turn: false });
      else if (sd === '+y') over.push({ x0: lo, y0: fy1 - T.depth, x1: hi, y1: r.y1, S, scale: ts, turn: false });
      else if (sd === '-x') over.push({ x0: r.x0, y0: lo, x1: fx0 + T.depth, y1: hi, S, scale: ts, turn: true });
      else over.push({ x0: fx1 - T.depth, y0: lo, x1: r.x1, y1: hi, S, scale: ts, turn: true });
    }
    const site = FP.apron && kit.dress && kit.dress.tomb ? tombSite(plan) : null;
    if (site && site.room === r.id) { const m = FP.apron.margin; over.push({ x0: Math.max(fx0, site.at[0] - site.w / 2 - m), y0: Math.max(fy0, site.at[1] - site.d / 2 - m), x1: Math.min(fx1, site.at[0] + site.w / 2 + m), y1: Math.min(fy1, site.at[1] + site.d / 2 + m), S: shaded(FP.apron.shade ?? 'soot', ri + 1), scale: sc, turn: alongY ? false : true }); }
    // (a rectangle less the parts laid over it: up to four pieces a part)
    const less = (R, H) => (H.x1 <= R.x0 || H.x0 >= R.x1 || H.y1 <= R.y0 || H.y0 >= R.y1 ? [R]
      : [{ ...R, y1: Math.max(R.y0, H.y0) }, { ...R, y0: Math.min(R.y1, H.y1) }, { ...R, x1: Math.max(R.x0, H.x0), y0: Math.max(R.y0, H.y0), y1: Math.min(R.y1, H.y1) }, { ...R, x0: Math.min(R.x1, H.x1), y0: Math.max(R.y0, H.y0), y1: Math.min(R.y1, H.y1) }]
        .filter((q) => q.x1 - q.x0 > 1e-6 && q.y1 - q.y0 > 1e-6));
    const lay = (x0, y0, x1, y1, S, scale, turn) => {
      const a0 = Math.max(X0, x0), a1 = Math.min(X1, x1), b0 = Math.max(Y0, y0), b1 = Math.min(Y1, y1);
      if (a1 - a0 < 1e-6 || b1 - b0 < 1e-6) return;
      panel(out, [a0, b0, 0], [1, 0, 0], a1 - a0, [0, 1, 0], b1 - b0, [0, 0, 1], { ...S, uvOf: turn ? (p) => [p[1] / scale, p[0] / scale] : (p) => [p[0] / scale, p[1] / scale] }, base.cell);
    };
    const put = (x0, y0, x1, y1, S, scale, turn) => { for (const q of over.reduce((Rs, H) => Rs.flatMap((R) => less(R, H)), [{ x0, y0, x1, y1 }])) lay(q.x0, q.y0, q.x1, q.y1, S, scale, turn); };
    // (the parts laid over: each whole, a later one cut round an earlier where they meet)
    over.forEach((H, i) => { for (const q of over.slice(0, i).reduce((Rs, G) => Rs.flatMap((R) => less(R, G)), [H])) lay(q.x0, q.y0, q.x1, q.y1, H.S, H.scale, H.turn); });
    const bw = Math.min(FP.border.w, (fx1 - fx0) / 4, (fy1 - fy0) / 4), ix0 = fx0 + bw, ix1 = fx1 - bw, iy0 = fy0 + bw, iy1 = fy1 - bw;
    const edge = shaded(FP.border.shade ?? 'unwalked', ri);
    put(r.x0, r.y0, r.x1, iy0, edge, sc, false); put(r.x0, iy1, r.x1, r.y1, edge, sc, false); put(r.x0, iy0, ix0, iy1, edge, sc, true); put(ix1, iy0, r.x1, iy1, edge, sc, true);
    // (across the room: a field, the walk, a field; along it: the bays)
    const c = alongY ? (ix0 + ix1) / 2 : (iy0 + iy1) / 2, ww = Math.min(FP.walk.w, (alongY ? ix1 - ix0 : iy1 - iy0) * 0.5) / 2;
    const walk = shaded(FP.walk.shade ?? 'worn', ri + 2), ws = sc * FP.walk.scale;
    if (alongY) put(c - ww, iy0, c + ww, iy1, walk, ws, true); else put(ix0, c - ww, ix1, c + ww, walk, ws, false);
    const L0 = alongY ? iy0 : ix0, L1 = alongY ? iy1 : ix1, n = Math.max(1, Math.round((alongY ? r.y1 - r.y0 : r.x1 - r.x0) / kit.bay)), step = (L1 - L0) / n;
    const O = wallOrder(n, { order: plan.rhythm ?? null, pick: hash3(ri, n, 4411) }), order = O.order, Fs = FP.fields || {};
    for (let k = 0; k < n; k++) for (const side of [0, 1]) {
      // (a field's shade by its cause, a bay now and then: relaid, a repair; damp, where water stands. A floor meant all
      // alike is laid clean: every bay the floor as laid)
      const d = hash3(ri * 31 + k, side, 4413), cause = O.clean ? 'plain' : d < (Fs.relaid ?? 0) ? 'relaid' : d < (Fs.relaid ?? 0) + (Fs.damp ?? 0) ? 'damp' : 'plain';
      const S = shaded(cause, ri + k + side * 2 + 1), turned = (order[k] !== 'A') !== !alongY, l0 = L0 + k * step, l1 = l0 + step;
      if (alongY) put(side ? c + ww : ix0, l0, side ? ix1 : c - ww, l1, S, sc, turned); else put(l0, side ? c + ww : iy0, l1, side ? iy1 : c - ww, S, sc, turned);
    }
  };
  // A ROOM'S FLOOR DESIGNED (its plot's `floor`, floorDesign below): laid by the floor plan's parts whatever its kit says,
  // a course round its walls, its walk from its way in to its far wall, a threshold at each doorway
  const roomFloor = (r) => (plan.plot && plan.plot[r.id] && plan.plot[r.id].floor) || null;
  const designPlan = (RF) => { const F = RF === true ? {} : RF; return { border: { w: F.border ?? 1.6, shade: 'unwalked' }, walk: { w: F.walk ?? 4, scale: 1.5, shade: 'worn' }, threshold: { margin: 0.6, depth: 1.8, scale: 1.4, shade: 'worn' }, fields: { relaid: 0.12, damp: 0.12 } }; };
  const floorRect = (r, ri, X0, Y0, X1, Y1) => {
    if (roomFloor(r) && !Fd?.runner) return planRect(r, ri, X0, Y0, X1, Y1, designPlan(roomFloor(r)));
    if (kit.floorPlan && !Fd?.runner) return planRect(r, ri, X0, Y0, X1, Y1);
    if (Fd && Fd.runner) return zonedRect(r, X0, Y0, X1, Y1);
    if (Fd) { const base = surf('floor'), sf = { ...base, key: Fd.field.key, scale: Fd.field.scale }; return panel(out, [X0, Y0, 0], [1, 0, 0], X1 - X0, [0, 1, 0], Y1 - Y0, [0, 0, 1], { ...sf, uvOf: (p) => [p[0] / sf.scale, p[1] / sf.scale] }, base.cell); }
    const { nx, ny, bx, by } = bays(r), base = surf('floor');
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a0 = Math.max(X0, r.x0 + i * bx), a1 = Math.min(X1, r.x0 + (i + 1) * bx), b0 = Math.max(Y0, r.y0 + j * by), b1 = Math.min(Y1, r.y0 + (j + 1) * by);
      if (a1 - a0 < 1e-6 || b1 - b0 < 1e-6) continue;
      const key = `${ft.family}-${VARIANTS[Math.floor(hash3(ri * 97 + i, j, 103) * (ft.variants ?? 4))]}`;
      panel(out, [a0, b0, 0], [1, 0, 0], a1 - a0, [0, 1, 0], b1 - b0, [0, 0, 1], { ...base, key, uvOf: (p) => [(p[0] - r.x0) / bx, (p[1] - r.y0) / by] }, base.cell);
    }
  };
  const plaza = kit.shell === 'plaza';
  const B = plaza ? kit.step.width : kit.shell === 'lab' || kit.shell === 'bay' ? 0 : kit.plinth.out + kit.gutter.width;   // the junction band's depth off the wall
  // A NAVE wall, bay by bay: an engaged column at each bay line; between them a blind pointed arcade arch, a string
  // course, and a lancet window whose glass glows cool and lights the bay; a bay holding a doorway stays flat.
  const naveWall = (F, cuts, flatWall, sf, h, side) => {
    const col = kit.column, ar = kit.arcade, st = kit.string, ln = kit.lancet;
    const glass = { fill: ln.glass, emissive: hexRgb(ln.glass), emissiveStrength: 1.6, group: 'stage:glass' };
    // the bay lines: even bays, or — on the dressing's portal wall — the great door's bay in the middle, flanked
    const Pt = kit.dress && kit.dress.portal, isPortal = Pt && Pt.side === side && !cuts.length && F.len > Pt.width + 4;
    const lines = isPortal ? [0, (F.len - Pt.width) / 2, (F.len + Pt.width) / 2, F.len] : [...Array(Math.max(1, Math.round(F.len / kit.bay)) + 1)].map((_, k, a) => (F.len * k) / (a.length - 1));
    const n = lines.length - 1;
    for (let k = 0; k < n; k++) {
      const u0 = lines[k], u1 = lines[k + 1];
      if (cuts.some(([c0, c1]) => c1 > u0 && c0 < u1)) { flatWall(u0, u1); continue; }
      if (isPortal && k === 1) {
        // the scale break: the great door, an oculus in the wall above it
        const a = u0 + col.r + ar.margin, b = u1 - col.r - ar.margin, zs = h * Pt.spring, H = (b - a) * Pt.rise, top = h - kit.cornice.h;
        const apex = zs + Math.max(H, (b - a) / 2), O = Pt.oculus, S = Math.min((top - apex - 0.4) / 2, O.R + 0.6), zO = apex + 0.25 + S, mid = (u0 + u1) / 2;
        portal(out, F, { u0, u1, z0: 0, z1: zO - S, a, b, zs, H, seg: Pt.seg, orders: Pt.orders, step: Pt.step, depth: Pt.depth, hood: Pt.hood, hoodOut: Pt.hoodOut, bands: Pt.bands },
          { wall: sf.wall, trim: sf.trim, door: { key: Pt.door.key, scale: Pt.door.scale, tint: Pt.door.tint, group: 'stage:door', cell: 1 }, iron: Pt.iron });
        oculus(out, F, { u: mid, z: zO, R: Math.min(O.R, S - 0.25), S, sides: O.sides, depth: O.depth, ring: O.ring }, sf, glass);
        panel(out, onWall(F, u0, 0, zO - S), F.U, mid - S - u0, [0, 0, 1], 2 * S, F.N, sf.wall, sf.wall.cell);
        panel(out, onWall(F, mid + S, 0, zO - S), F.U, u1 - mid - S, [0, 0, 1], 2 * S, F.N, sf.wall, sf.wall.cell);
        panel(out, onWall(F, u0, 0, zO + S), F.U, u1 - u0, [0, 0, 1], h - zO - S, F.N, sf.wall, sf.wall.cell);
        seats.push({ at: P(onWall(F, mid, ln.light.off, zO)), n: F.N, color: ln.light.color, intensity: ln.light.intensity, radius: ln.light.radius, fixture: 'window' });
        dressBays.push({ F, side, k, u0, u1, portal: true, apex });
        continue;
      }
      const a = u0 + col.r + ar.margin, b = u1 - col.r - ar.margin, z0 = kit.plinth.h;
      const zs = Math.max(z0 + 1.6, h * ar.spring), H = (b - a) * ar.rise;
      const apex = archedOpening(out, F, { u0, u1, z0, z1: zs + Math.max(H, (b - a) / 2) + st.gap, a, b, zs, H, seg: ar.seg, depth: ar.depth, ring: ar.ring, ringOut: ar.ringOut }, sf);
      const zS = apex + st.gap;
      wallBox(out, F, u0, u1, zS, zS + st.h, st.out, sf.trim, sf.trim.cell, true);   // the string course
      // the clerestory lancet, if the wall is tall enough to hold one under the cornice
      const mid = (u0 + u1) / 2, la = mid - ln.w / 2, lb = mid + ln.w / 2, sill = zS + st.h + ln.sill, H2 = ln.w * ln.rise;
      const zs2 = h - kit.cornice.h - 0.35 - H2;
      if (zs2 - sill < 0.8) { panel(out, onWall(F, u0, 0, zS), F.U, u1 - u0, [0, 0, 1], h - zS, F.N, sf.wall, sf.wall.cell); dressBays.push({ F, side, k, u0, u1, a, b, zs, apex, zS }); continue; }
      panel(out, onWall(F, u0, 0, zS), F.U, u1 - u0, [0, 0, 1], sill - zS, F.N, sf.wall, sf.wall.cell);
      archedOpening(out, F, { u0, u1, z0: sill, z1: h, a: la, b: lb, zs: zs2, H: H2, seg: ln.seg, depth: ln.depth, ring: 0.12, ringOut: 0.08 }, sf, { glass });
      seats.push({ at: P(onWall(F, mid, ln.light.off, (sill + zs2 + H2) / 2)), n: F.N, color: ln.light.color, intensity: ln.light.intensity, radius: ln.light.radius, fixture: 'window' });
      dressBays.push({ F, side, k, u0, u1, a, b, zs, apex, zS, lancet: { mid, z: (sill + zs2 + H2) / 2, w: ln.w, sill, top: zs2 + H2 } });
    }
    // columns at every bay line, corners included; torches on every other interior one (a portal's flank both)
    for (let k = 0; k <= n; k++) {
      const u = lines[k];
      if (cuts.some(([c0, c1]) => u > c0 - kit.door.frame - col.r && u < c1 + kit.door.frame + col.r)) continue;
      engagedColumn(out, F, u, { ...col, z0: kit.plinth.h, top: h - kit.cornice.h, gutterDepth: kit.gutter.depth }, sf.trim, sf.pillar ?? sf.trim);
      if (k > 0 && k < n && (isPortal || (k - 1) % kit.torch.every === 0)) seats.push({ at: P(onWall(F, u, col.embed + col.r + kit.torch.out, kit.torch.z)), n: F.N });
      columns.push({ F, side, u, top: h - kit.cornice.h });
    }
  };
  plan.rooms.forEach((r, ri) => {
    const w = r.x1 - r.x0, d = r.y1 - r.y0, h = r.h;
    const concept = plan.plot?.[r.id]?.conceptRoom ? plan.kitId : null;
    if (concept) {
      const model = conceptBuilders[concept](r, surf);
      out.push(...model.faces);
      seats.push(...model.seats);
      for (const body of model.colliders ?? []) conceptColliders.push({ ...body, min:P(body.min), max:P(body.max), of:body.of || `concept:${r.id}` });
    }
    if (kit.shell === 'bay') {
      // a bay is its own floor, walls and roof too (bay.js): its structure goes to the laws and the dressing
      const L = bayRoom(out, r, ri, kit, surf, plan.rooms);
      seats.push(...L.seats); dressBays.push(...L.bays); bayRooms.push({ r, ...L.structure });
      return;
    }
    if (kit.shell === 'lab') {
      // a lab is its own floor, walls and roof (lab.js); its bays and structure go to the dressing
      const L = labRoom(out, r, ri, kit, surf, plan.decay ? { k: plan.decay.k, seed: plan.decay.seed, pick: plan.decay.picks[ri] } : null);
      seats.push(...L.seats); dressBays.push(...L.bays); labs.push({ r, ...L.structure });
      return;
    }
    // the floor field stops at the junction band (or runs to the edge on an open side)
    const inset = (side) => (r.open.includes(side) ? 0 : B);
    floorRect(r, ri, r.x0 + inset('-x'), r.y0 + inset('-y'), r.x1 - inset('+x'), r.y1 - inset('+y'));
    if (roomFloor(r)) floorDesign(r, ri, roomFloor(r));
    const nave = kit.shell === 'nave';
    if (plaza) {
      // open to the sky: no ceiling; each closed side is a row of house fronts over a raised pavement step
      ['-y', '+x', '+y', '-x'].forEach((s, si) => {
        if (r.open.includes(s)) return;
        const F = wallFrame(r, s), startSide = { '-y': '-x', '+y': '+x', '-x': '+y', '+x': '-y' }[s], endSide = { '-y': '+x', '+y': '-x', '-x': '-y', '+x': '+y' }[s];
        const alongX = s.endsWith('y'), lo = alongX || r.open.includes(startSide) ? 0 : B, hi = alongX || r.open.includes(endSide) ? F.len : F.len - B;
        const stepS = surf('step');
        wallBox(out, F, lo, hi, 0, kit.step.h, kit.step.width, stepS, stepS.cell, true);
        // behind a portico the first floor opens onto its walkway: no balconies there
        const under = kit.dress?.portico?.side === s ? { ...kit, house: { ...kit.house, balcony: { ...kit.house.balcony, chance: 0 } } } : kit;
        plazaWall(out, F, { kit: under, seed: ri * 4 + si + 1, surf, record: houses });
      });
      return;
    }
    if (concept === 'octagonal-well') {
      // Its custom hip vault is the roof. Do not cap its oculus with the flat shell.
    } else if (r.flat) {
      // a room with a room over it: a flat ceiling on its beams (a vault would rise through the floor above)
      const cs = surf('ceiling', ri);
      panel(out, [r.x0, r.y0, h], [1, 0, 0], w, [0, 1, 0], d, [0, 0, -1], cs, cs.cell);
    } else if (nave) {
      const alongY = d >= w, ends = (alongY ? ['-y', '+y'] : ['-x', '+x']).filter((e) => !r.open.includes(e));
      const cs = surf('ceiling', ri);
      naveVault(out, r, { ...kit.vault, bay: kit.bay, ends }, { ceiling: kit.dress ? { ...cs, ...kit.dress.vault } : cs, trim: surf('trim'), wall: surf('wall', ri * 4) });
    } else if (kit.arch && kit.arch.vault) {
      // a barrel vault on transverse ribs over the bay lines (arches.js): the ceiling curves, never a lid
      const alongY = d >= w, ends = (alongY ? ['-y', '+y'] : ['-x', '+x']).filter((e) => !r.open.includes(e));
      const pointed = kit.arch.vault.profile === 'burial';
      const section = pointed ? (a,b,z,H,n)=>Array.from({length:n+1},(_,i)=>burialArch(a,b,z,H,i/n)) : undefined;
      naveVault(out, r, { ...kit.arch.vault, round: !pointed, section, bay: kit.bay, rib: kit.rib, ends }, { ceiling: surf('ceiling', ri), trim: surf('trim'), wall: surf('wall', ri * 4) });
    } else {
      const cs = surf('ceiling', ri);
      panel(out, [r.x0, r.y0, h], [1, 0, 0], w, [0, 1, 0], d, [0, 0, -1], cs, cs.cell);
    }
    ['-y', '+x', '+y', '-x'].forEach((s, si) => {
      if (r.open.includes(s)) return;
      const F = wallFrame(r, s), cuts = r.openings[s].map((op) => [...openingU(F, op), op.top]).sort((p, q) => p[0] - q[0]);
      // (the pillars, a recipe's own surface when it names one: pilasters and engaged columns, else the trim as ever)
      const wallS = surf('wall', ri * 4 + si), trim = surf('trim'), cell = wallS.cell, pillar = kit.tiles.pillar ? surf('pillar', ri * 4 + si) : trim;
      // the wall: full-height solid spans + the lintel over each opening (a nave composes it per bay instead)
      // (a wall in storeys, a kit's `storeys` and `tiles.wallUpper`: over its string course the wall wears its upper
      // tile, the same coat less lost: damp rises from the floor)
      const zSplit = kit.storeys && kit.tiles.wallUpper ? kit.plinth.h + (h - kit.cornice.h - kit.plinth.h) * kit.storeys.at : null;
      const flatWall = (u0, u1, S = wallS, S2 = null) => {
        const inBay = cuts.map(([a, b, top]) => [Math.max(a, u0), Math.min(b, u1), top]).filter(([a, b]) => b > a);
        for (const [a, b] of solidSpans(u1 - u0, inBay.map(([a, b, top]) => [a - u0, b - u0, top]))) {
          if (zSplit && S2) { panel(out, add(F.o, mul(F.U, u0 + a)), F.U, b - a, [0, 0, 1], zSplit, F.N, S, cell); panel(out, add(add(F.o, mul(F.U, u0 + a)), [0, 0, zSplit]), F.U, b - a, [0, 0, 1], h - zSplit, F.N, S2, cell); }
          else panel(out, add(F.o, mul(F.U, u0 + a)), F.U, b - a, [0, 0, 1], h, F.N, S, cell);
        }
        for (const [a, b, top] of inBay) panel(out, add(add(F.o, mul(F.U, a)), [0, 0, top]), F.U, b - a, [0, 0, 1], h - top, F.N, S, cell);
      };
      // (a wall whose tile says `perBay`, as a floor's may: each bay its own variant of the tile, so a coat's patches
      // or a course's wear are not the same stamp in every bay; else the wall one run, as ever)
      if (!nave && kit.tiles.wall.perBay) { const nb = Math.max(1, Math.round(F.len / kit.bay)); for (let k = 0; k < nb; k++) flatWall((F.len * k) / nb, (F.len * (k + 1)) / nb, surf('wall', ri * 4 + si + k), kit.tiles.wallUpper ? { ...surf('wallUpper', ri * 4 + si + k + 2), group: 'stage:wall' } : null); }
      else if (!nave) flatWall(0, F.len);
      else naveWall(F, cuts, flatWall, { wall: wallS, trim, pillar }, h, s);
      const builtWall = concept === 'octagonal-well' || concept === 'timber-mine' ||
        (concept === 'ribbed-reliquary' && s === '+y');
      // plinth + cornice runs, broken at doorways (by the frame's width)
      for (const [a, b] of solidSpans(F.len, cuts, kit.door.frame)) wallBox(out, F, a, b, 0, kit.plinth.h, kit.plinth.out, kit.tiles.plinth ? surf('plinth', ri * 4 + si) : trim, cell);
      if (!builtWall) wallBox(out, F, 0, F.len, h - kit.cornice.h, h, kit.cornice.out, trim, cell, true);
      // the MOTIF (kit.motif: a frieze tile, art-direction.js): a small pattern carved along the plinth's face, the
      // cornice's, or both — a band a hair proud of the stone it is cut in, its motifs square to the band's height
      if (kit.motif) {
        const M = kit.motif, bandOn = (z0, bh, out0, spans) => {
          const sf = { key: `${M.family}-a`, scale: 1, tint: M.tint, group: 'stage:motif-band', uvOf: (p) => [dot(p, F.U) / (4 * bh), (p[2] - z0) / bh] };
          for (const [a, b] of spans) panel(out, add(add(F.o, mul(F.U, a)), add(mul(F.N, out0 + 0.006), [0, 0, z0])), F.U, b - a, [0, 0, 1], bh, F.N, sf, 1);   // a band is a thin strip: metre cells
        };
        if (M.on !== 'cornice') bandOn(kit.plinth.h * 0.2, kit.plinth.h * 0.6, kit.plinth.out, solidSpans(F.len, cuts, kit.door.frame));
        if (M.on !== 'plinth') bandOn(h - kit.cornice.h * 0.8, kit.cornice.h * 0.6, kit.cornice.out, [[0, F.len]]);
      }
      // door frames: two jambs + a head, standing a little proud
      for (const [a, b, top] of cuts) {
        const fw = kit.door.frame, fo = kit.door.out;
        if (kit.arch && kit.arch.door) {
          // a round head: the wall filled down to a semicircle, jambs to its springing, an archivolt round it
          const half = (b - a) / 2, zs = top - half, seg = kit.arch.door.seg;
          archInfill(out, F, roundArch(a, b, zs, half, seg), top, wallS);
          // (its jambs laid in courses, as its ring is in voussoirs: a joint between each, the wall behind in it)
          const courses = Math.max(2, Math.round(zs / JAMB_COURSE));
          for (let c = 0; c < courses; c++) {
            const z0 = (zs * c) / courses + (c ? JAMB_JOINT / 2 : 0), z1 = (zs * (c + 1)) / courses - (c < courses - 1 ? JAMB_JOINT / 2 : 0);
            wallBox(out, F, a - fw, a, z0, z1, fo, trim, cell);
            wallBox(out, F, b, b + fw, z0, z1, fo, trim, cell);
          }
          archRing(out, F, a, b, zs, half, seg, fw, fo, trim);
          continue;
        }
        wallBox(out, F, a - fw, a, 0, top + fw, fo, trim, cell);
        wallBox(out, F, b, b + fw, 0, top + fw, fo, trim, cell);
        wallBox(out, F, a, b, top, top + fw, fo, trim, cell, true);
      }
      // the junction band: a gutter in front of the plinth, broken at doorways where the floor runs to the wall.
      // ±y walls own the corner squares; ±x walls stop short of them.
      // the wall at this run's start/end (u = 0 / len); a ±x run stops short of a closed ±y wall's corner square
      const startSide = { '-y': '-x', '+y': '+x', '-x': '+y', '+x': '-y' }[s], endSide = { '-y': '+x', '+y': '-x', '-x': '-y', '+x': '+y' }[s];
      const alongX = s.endsWith('y'), gs = surf('gutter');
      const lo = alongX || r.open.includes(startSide) ? 0 : B, hi = alongX || r.open.includes(endSide) ? F.len : F.len - B;
      const g = kit.gutter, at = (u, off, z) => add(add(add(F.o, mul(F.U, u)), mul(F.N, off)), [0, 0, z]);
      const spans = solidSpans(F.len, cuts, kit.door.frame).map(([a, b]) => [Math.max(a, lo), Math.min(b, hi)]).filter(([a, b]) => b - a > 1e-6);
      for (const [a, b] of spans) {
        panel(out, at(a, kit.plinth.out, -g.depth), F.U, b - a, F.N, g.width, [0, 0, 1], gs, gs.cell);              // trench bed
        panel(out, at(a, kit.plinth.out, -g.depth), F.U, b - a, [0, 0, 1], g.depth, F.N, gs, gs.cell);             // under the plinth
        panel(out, at(a, B, -g.depth), F.U, b - a, [0, 0, 1], g.depth, mul(F.N, -1), trim, gs.cell);              // the lip
        for (const [u, sgn] of [[a, 1], [b, -1]]) if (u > lo + 1e-6 && u < hi - 1e-6) {                          // end caps at a doorway
          panel(out, at(u, kit.plinth.out, -g.depth), F.N, g.width, [0, 0, 1], g.depth, mul(F.U, sgn), trim, gs.cell);
        }
        drains.push({ F, a, b });
      }
      // at a doorway the floor runs from the band's edge up to the wall line (the threshold beyond is the reveal)
      for (const [a, b] of cuts) {
        const u0 = Math.max(lo, a - kit.door.frame), u1 = Math.min(hi, b + kit.door.frame);
        const p0 = at(u0, 0, 0), p1 = add(at(u1, 0, 0), mul(F.N, B));
        floorRect(r, ri, Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]));
      }
      const architecture = plan.plot?.[r.id]?.roomBays;
      // Use the same short-span axis as the existing vault/beam builder.
      const vaultRunsY = d > w || (d === w && !!kit.arch?.vault && !r.flat);
      if (architecture && s.endsWith(vaultRunsY ? 'x' : 'y'))
        lineRoomBays(out, F, kit, h, cuts, architecture, { wall: wallS, trim });
      // pilasters: every bay along the wall (corners included), skipped where a doorway would be cut
      const pw = kit.pilaster.w, nBays = Math.max(1, Math.round(F.len / kit.bay));
      for (let k = 0; k <= nBays && !nave && !builtWall; k++) {
        const u = (F.len * k) / nBays, a = Math.max(0, u - pw / 2), b = Math.min(F.len, u + pw / 2);
        if (cuts.some(([c0, c1]) => b > c0 - kit.door.frame && a < c1 + kit.door.frame)) continue;
        // the pilaster: its face lit in the trim's fine cells, its sides (seen edge-on) in metre cells; its top and foot
        // are hidden under the cornice and on the plinth
        const z0p = kit.plinth.h, hp = h - kit.cornice.h - z0p, po = kit.pilaster.out, base0 = add(add(F.o, mul(F.U, a)), [0, 0, z0p]);
        panel(out, add(base0, mul(F.N, po)), F.U, b - a, [0, 0, 1], hp, F.N, pillar, cell);
        panel(out, base0, F.N, po, [0, 0, 1], hp, mul(F.U, -1), pillar, 1);
        panel(out, add(add(F.o, mul(F.U, b)), [0, 0, z0p]), F.N, po, [0, 0, 1], hp, F.U, pillar, 1);
        // (a pilaster WORKED, a kit's `pilaster.bands`, era/laws.js 'pillars-are-worked': cut in parts as a column is,
        // a base under its shaft, a ring and a capital over it, each a little proud of the shaft)
        if (kit.pilaster.bands) {
          const Bd = kit.pilaster.bands, top = z0p + hp, band = (z0b, hb, ob) => wallBox(out, F, Math.max(0, a - ob), Math.min(F.len, b + ob), z0b, z0b + hb, po + ob, pillar, 0.5);
          if (Bd.base) band(z0p, Bd.base.h, Bd.base.out);
          if (Bd.cap) band(top - Bd.cap.h, Bd.cap.h, Bd.cap.out);
          if (Bd.ring) band(top - (Bd.cap ? Bd.cap.h : 0) - Bd.ring.below - Bd.ring.h, Bd.ring.h, Bd.ring.out);
        }
        pilasters.push({ F, u, k, room: r.id, top: h - kit.cornice.h });
        // (a kit no hand lit, torch.none: no lamp on its walls, its light its dressing's own: the fungal grotto)
        if (k > 0 && k < nBays && !kit.torch.none && (k - 1) % kit.torch.every === 0) seats.push({ at: P(add(add(F.o, mul(F.U, u)), add(mul(F.N, kit.pilaster.out + kit.torch.out), [0, 0, kit.torch.z]))), n: F.N });
      }
    });
    // ribs across the short span at each bay (a nave's ribs ride its vault)
    const alongX = w >= d, span = alongX ? w : d, nRib = concept === 'octagonal-well' || concept === 'timber-mine' ? 0 : (nave || (kit.arch && kit.arch.vault)) && !r.flat ? 0 : Math.max(1, Math.round(span / kit.bay));
    for (let k = 1; k < nRib; k++) {
      const c = (alongX ? r.x0 : r.y0) + (span * k) / nRib, half = kit.rib.w / 2;
      const mn = alongX ? [c - half, r.y0, h - kit.rib.drop] : [r.x0, c - half, h - kit.rib.drop];
      const mx = alongX ? [c + half, r.y1, h] : [r.x1, c + half, h];
      box(out, mn, mx, surf('trim'), kit.cells.trim, ['+z', alongX ? '-y' : '-x', alongX ? '+y' : '+x']);
    }
  });
  // doorway reveals: two jambs, a soffit and a threshold through the wall's thickness
  const t = kit.wall / 2, trim = surf('trim'), cell = trim.cell;
  for (const l of plan.links) {
    const alongX = l.wall.endsWith('y');   // a ±y wall runs along x; the passage crosses y
    const A = alongX ? [0, 1, 0] : [1, 0, 0], base = l.at - t;
    const pt = (u, c, z) => (alongX ? [u, c, z] : [c, u, z]);
    const jn = alongX ? [1, 0, 0] : [0, 1, 0], S = alongX ? [1, 0, 0] : [0, 1, 0];
    const half = (l.hi - l.lo) / 2, zs = kit.arch && kit.arch.door ? l.top - half : l.top;
    panel(out, pt(l.lo, base, 0), A, 2 * t, [0, 0, 1], zs, jn, trim, cell);
    panel(out, pt(l.hi, base, 0), A, 2 * t, [0, 0, 1], zs, mul(jn, -1), trim, cell);
    if (kit.arch && kit.arch.door) archSoffit(out, (u, dd, z) => pt(u, base + dd, z), roundArch(l.lo, l.hi, zs, half, kit.arch.door.seg), 2 * t, trim, (n) => (alongX ? [n[0], 0, n[1]] : [0, n[0], n[1]]), S, { a: l.lo, b: l.hi, zs, rise: half });
    else panel(out, pt(l.lo, base, l.top), S, l.hi - l.lo, A, 2 * t, [0, 0, -1], trim, cell);
    panel(out, pt(l.lo, base, 0), S, l.hi - l.lo, A, 2 * t, [0, 0, 1], trim, cell);   // the sill: one dressed stone
  }
  // a storey's stairs (storeys.js): its ground cut round its flights and holes, the flights, wells and rails laid in
  // a composed room's things (compose-dress.js): each named by its id on its faces, an anchor each
  const props = plan.props && plan.props.length ? propFaces(plan, plan.props, surf) : null;
  if (props) {
    // Opt in per item. A legacy kit assignment keeps its own UVs and paint.
    const finishes = new Map(plan.props.filter(it => it.finish !== undefined).map(it => [it.id, it.finish]));
    for (const f of props.faces) {
      if (finishes.has(f.node)) {
        const finish = finishes.get(f.node);
        // Kit surfaces must keep their original tone role through the light solve.
        if (finish === 'kit') f.propGroup = 'stage:prop:' + f.node;
        else f.group = 'stage:prop:' + f.node;
        if (finish === 'oak') {
          f.texture = 'wood-oak';
          f.tint = [0.86, 0.53, 0.29];
        } else if (finish === 'steel') {
          f.texture = null;
          f.tint = METAL_SAMPLES.steel.tint;
        }
      }
      out.push(f);
    }
  }
  // the vents' ducts (vents.js): each front wall and lid a box of the services' finish
  for (const d of plan.vents?.ducts ?? []) for (const s of d.segments) for (const b of s.parts) box(out, b.min, b.max, { ...surf('services'), group: 'stage:vent' }, 2);
  // (and each hole's floor through the wall: the floor's own finish, a body crawls on it)
  for (const b of plan.vents?.sills ?? []) box(out, b.min, b.max, surf('floor'), 2);
  // (each inner window glazed by the kit's own glazing from the room's side, no daylight beyond it: inner-windows.js)
  for (const w of plan.windows?.windows ?? []) {
    const r = plan.rooms.find((q) => q.id === w.room), F = wallFrame(r, w.side), [u0, u1] = openingU(F, w), G = kit.glass;
    if (G && G.line !== undefined) {
      glazeOpening(out, F, u0, u1, w.sill, w.top, { ...G, reveal: kit.wall / 2 }, { reveal: surf('wall'), frame: surf('trim'), sill: surf('trim'), look: G.look, group: 'stage:pane' });
      if (out[out.length - 1]?.group === 'stage:sky') out.pop();
    } else {
      // (a kit with no glazing of its own: one pane across the opening, in the clear glass's group)
      const a = onWall(F, u0, -kit.wall / 2, w.sill), b = onWall(F, u1, -kit.wall / 2, w.sill), c = onWall(F, u1, -kit.wall / 2, w.top), d = onWall(F, u0, -kit.wall / 2, w.top);
      out.push({ corners: [a, b, c, d].map(P), normal: F.N, outNormal: F.N, fill: '#9fb4bf', alpha: 0.28, group: 'stage:pane', doubleSided: true });
    }
  }
  // (a duct's LINING: a plate on its floor and one on the back wall under its lid, each its own faces cut half a metre,
  // so the light baked inside it is the duct's own (vents.js shadeDucts), not the room's floor and wall blended through)
  for (const d of plan.vents?.ducts ?? []) for (const s of d.segments) {
    const lid = s.parts.find((p) => p.part === 'lid'), z0 = Math.min(...s.parts.map((p) => p.min[2])), top = lid.min[2], { min: a, max: b } = s.strip, ln = { ...surf('services'), group: 'stage:vent' };
    panel(out, [a[0], a[1], z0 + 0.01], [1, 0, 0], b[0] - a[0], [0, 1, 0], b[1] - a[1], [0, 0, 1], ln, 0.5);
    const bk = d.back, X = bk.endsWith('x'), v = bk.startsWith('+') ? (X ? b[0] - 0.01 : b[1] - 0.01) : X ? a[0] + 0.01 : a[1] + 0.01, n = bk.startsWith('+') ? -1 : 1;
    if (X) panel(out, [v, a[1], z0], [0, 1, 0], b[1] - a[1], [0, 0, 1], top - z0, [n, 0, 0], ln, 0.5);
    else panel(out, [a[0], v, z0], [1, 0, 0], b[0] - a[0], [0, 0, 1], top - z0, [0, n, 0], ln, 0.5);
  }
  const faces = plan.cuts ? storeyCut(out, plan.cuts) : out;
  if (plan.cuts) stairFaces(faces, plan.cuts, surf, (id) => plan.rooms.find((q) => q.id === id).h);
  // (no torch on the wall a flight climbs along: its iron would stand in the way up)
  const lit0 = plan.cuts ? seats.filter((l) => !plan.cuts.flights.some((x) => l.at[0] > x.rect[0] - 0.6 && l.at[0] < x.rect[2] + 0.6 && l.at[1] > x.rect[1] - 0.6 && l.at[1] < x.rect[3] + 0.6)) : seats;
  // (no lamp on the wall over a duct, under two metres and a half: it would light the lid and the floor along it)
  const ductSeat = (l) => (plan.vents?.ducts ?? []).some((d) => d.segments.some((s) => l.at[0] > s.strip.min[0] - 0.4 && l.at[0] < s.strip.max[0] + 0.4 && l.at[1] > s.strip.min[1] - 0.4 && l.at[1] < s.strip.max[1] + 0.4 && l.at[2] < Math.min(...s.parts.map((p) => p.min[2])) + 2.5));
  const lit = plan.vents ? lit0.filter((l) => !ductSeat(l)) : lit0;
  return { faces, seats: lit, drains, ...(conceptColliders.length ? { conceptColliders } : {}), bays: dressBays, columns, houses, pilasters, ...(labs.length ? { labs } : {}), ...(bayRooms.length ? { bayRooms } : {}), ...(props ? { propAnchors: props.anchors } : {}), ...(props?.screens ? { screens: props.screens } : {}) };
}

// ── rubble: pooled low-detail rocks fallen into the gutter, in small clusters ─────
/** Rubble faces for the gutter runs: clusters seeded per run, each 2–4 stones of a pooled basalt. Untextured; each
 *  face carries `tint` + `normal` so the stage bake lights it like the shell. */
export function stageRubble(plan, drains) {
  const rb = plan.kit.rubble, g = plan.kit.gutter;
  // (a room whose debris is asked for lays its own, by its causes: era/skandart.js)
  if (!rb || !drains.length || plan.skandart) return [];
  const pool = rockPool({ rock: rb.rock, variants: rb.variants, detail: 0, tone: rb.tone, seed: 'stage-rubble', group: 'stage:rubble' });
  const items = [];
  drains.forEach(({ F, a, b }, di) => {
    const n = Math.floor((b - a) * rb.perMetre * (0.5 + hash3(di, 0, 211)));
    for (let c = 0; c < n; c++) {
      const u0 = a + 0.3 + (b - a - 0.6) * hash3(di, c, 223), stones = 2 + Math.floor(hash3(di, c, 227) * 3);
      for (let k = 0; k < stones; k++) {
        const u = u0 + (hash3(di * 31 + c, k, 229) - 0.5) * 0.7;
        if (u < a + 0.1 || u > b - 0.1) continue;
        const off = plan.kit.plinth.out + g.width * (0.2 + 0.6 * hash3(di * 31 + c, k, 233));
        const p = add(add(F.o, mul(F.U, u)), mul(F.N, off));
        const size = rb.size[0] + (rb.size[1] - rb.size[0]) * hash3(di * 31 + c, k, 239) ** 2;
        items.push({ x: r5(p[0]), y: r5(p[1]), z0: -g.depth, size: r5(size) });
      }
    }
  });
  const tint = hexRgb(rb.tone);
  return expandRepeats(rockRepeats(pool, items, { sink: 0.25, group: 'stage:rubble' }))
    .map((f) => ({ corners: f.corners.map(P), normal: f.outNormal, outNormal: f.outNormal, tint, group: 'stage:rubble', doubleSided: true }));
}

// ── light ────────────────────────────────────────────────────────────────────
function nearestWallNormal(plan, [x, y]) {
  let best = null;
  for (const r of plan.rooms) for (const [d, n] of [[x - r.x0, [1, 0, 0]], [r.x1 - x, [-1, 0, 0]], [y - r.y0, [0, 1, 0]], [r.y1 - y, [0, -1, 0]]]) {
    if (d >= -0.6 && (!best || d < best.d)) best = { d, n };
  }
  return best ? best.n : [0, 0, 1];
}
/** Resolve the recipe's lights: 'auto' seats a torch on the kit's seats; an array is taken as authored. */
export const PLOT_KEYS = { torches: [0, 12, true], fill: [0, 3], key: [0, 6], lead: [0, 4], vary: [0, 1], cold: [0, 4] };
function readPlot(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('stage: plot is { <room id>: { torches?, fill?, key?, lead?, vary?, cold?, window?, floor?, walls? } }');
  for (const [id, R] of Object.entries(v)) {
    if (!R || typeof R !== 'object' || Array.isArray(R)) throw new Error(`stage: plot.${id} is { torches?, fill?, key?, lead?, vary?, cold? }`);
    for (const [k, x] of Object.entries(R)) {
      // (an OCULUS, `oculus: { r?, strength?, color? }`: a round opening in its vault, its key light straight down: plotWindows)
      if (k === 'oculus') {
        const O = x, num = (v, lo, hi) => v === undefined || (typeof v === 'number' && v >= lo && v <= hi);
        if (!O || typeof O !== 'object' || Array.isArray(O) || !num(O.r, 0.5, 5) || !num(O.strength, 0.2, 4) || !(O.color === undefined || (typeof O.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(O.color))) || Object.keys(O).some((q) => !['r', 'strength', 'color'].includes(q)))
          throw new Error(`stage: plot.${id}.oculus is { r?: 0.5–5 (metres), strength?: 0.2–4, color?: '#rrggbb' }: a round opening in its vault, its key light straight down`);
        continue;
      }
      // (its WALLS dressed, `walls: { banners: { cloth?, trim?, gold?, device?: 'crescent' | 'none' }, piers? }`: banners hung
      // in its bays in place of a crypt's niches: era/crypt.js wallBanner)
      if (k === 'walls') {
        const hex = (v) => v === undefined || (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)), Bn = x && x.banners, Pr = x && x.piers, direction = x && x.direction;
        if (direction !== undefined) {
          readBayDirection(direction, `plot.${id}.walls.direction`);
          if (Bn !== undefined || Pr !== undefined) throw new Error(`stage: plot.${id}.walls.direction replaces banners and piers`);
        }
        // (and its walls in RHYTHM, `piers: true | { w?, out?, gold? }`: piers tall and short by turns, each wall's middle bay
        // a sigil, banners and carved shields either side of it: era/crypt.js WALL_PIERS)
        const num = (v, lo, hi) => v === undefined || (typeof v === 'number' && v >= lo && v <= hi);
        if (Pr !== undefined && !(Pr === true || (Pr && typeof Pr === 'object' && !Array.isArray(Pr) && num(Pr.w, 0.5, 2) && num(Pr.out, 0.1, 0.9) && hex(Pr.gold) && Object.keys(Pr).every((q) => ['w', 'out', 'gold'].includes(q)))))
          throw new Error(`stage: plot.${id}.walls.piers is true or { w?: 0.5–2, out?: 0.1–0.9 (metres), gold?: '#rrggbb' }: its walls in rhythm, piers at its bay lines`);
                if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).some((q) => q !== 'banners' && q !== 'piers' && q !== 'direction') || (Bn === undefined && Pr === undefined && direction === undefined) || !(Bn === undefined || Bn === true || (Bn && typeof Bn === 'object' && hex(Bn.cloth) && (Bn.trim === 'none' || hex(Bn.trim)) && hex(Bn.gold) && (Bn.device === undefined || ['crescent', 'none'].includes(Bn.device)) && Object.keys(Bn).every((q) => ['cloth', 'trim', 'gold', 'device'].includes(q)))))
          throw new Error(`stage: plot.${id}.walls is { banners: true | { cloth?, trim?: '#rrggbb' | 'none', gold?: '#rrggbb', device?: 'crescent' | 'none' }, piers?, direction? }: banners hung in its bays in place of niches`);
        continue;
      }
      // (a fighting PIT, `pit`: the room a colosseum, its sand ringed by tiers, braziers its key: era/pit.js)
      if (k === 'conceptRoom') {
        if (x !== true) throw new Error(`stage: plot.${id}.conceptRoom is true; omit it for the plain shell`);
        continue;
      }
      if (k === 'roomBays') { readRoomBays(x, `plot.${id}.roomBays`); continue; }
      if (k === 'dungeonWall') { readDungeonWall(x, `plot.${id}.dungeonWall`); continue; }
      if (k === 'pit') { readPit(x, `plot.${id}.pit`); continue; }
      // (its FOCUS, `focus`: the set piece a room holds, where the crypt lays one (its last: era/crypt.js cryptTomb), in
      // place of the kit's)
      if (k === 'focus') {
        if (!['tomb', 'open-tomb', 'altar', 'well', 'obelisk', 'throne', 'bell', 'gate'].includes(x)) throw new Error(`stage: plot.${id}.focus is 'tomb' | 'open-tomb' | 'altar' | 'well' | 'obelisk' | 'throne' | 'bell' | 'gate' (a pit's): the set piece the room holds`);
        continue;
      }
      // (a FLOOR DESIGNED, `floor`: the room's floor laid in parts, a medallion inlaid and ledger stones set: floorDesign)
      if (k === 'floor') {
        const F = x === true ? {} : x, num = (v, lo, hi) => v === undefined || (typeof v === 'number' && v >= lo && v <= hi);
        const M = F && F.medallion;
        if (!F || typeof F !== 'object' || Array.isArray(F) || !num(F.border, 0.6, 4) || !num(F.walk, 1, 8) || !(F.ledgers === undefined || (Number.isInteger(F.ledgers) && F.ledgers >= 0 && F.ledgers <= 12)) || !num(F.lift, 1, 4) || (M !== undefined && !(M && typeof M === 'object' && num(M.r, 2, 10) && (M.spokes === undefined || (Number.isInteger(M.spokes) && M.spokes >= 4 && M.spokes <= 24)) && (M.rose === undefined || M.rose === true) && Object.keys(M).every((q) => ['r', 'spokes', 'rose'].includes(q))))
          || Object.keys(F).some((q) => !['border', 'walk', 'medallion', 'ledgers', 'lift'].includes(q))) throw new Error(`stage: plot.${id}.floor is true or { border?: 0.6–4, walk?: 1–8 (metres), medallion?: { r: 2–10, spokes?: 4–24, rose?: true }, ledgers?: 0–12, lift?: 1–4 }: its floor laid as designed (a rose: the medallion a compass rose; lift: its tiles' relief that many times as deep, so their edges catch the light, the form render's)`);
        continue;
      }
      // (a GREAT WINDOW, `window`: the far wall's window made large, its light the room's backdrop: plotWindows)
      if (k === 'window') {
        const W = x, num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
        if (!W || typeof W !== 'object' || Array.isArray(W) || !num(W.w, 0.5, 8) || !num(W.h, 1, 16) || (W.strength !== undefined && !num(W.strength, 0, 6)) || (W.color !== undefined && !(typeof W.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(W.color))) || (W.breach !== undefined && W.breach !== true) || (W.cast !== undefined && W.cast !== true) || Object.keys(W).some((q) => !['w', 'h', 'strength', 'color', 'breach', 'cast'].includes(q))) throw new Error(`stage: plot.${id}.window is { w: 0.5–8, h: 1–16 (metres), strength?: 0–6, color?: '#rrggbb', breach?: true, cast?: true }: a great window on its far wall, the room's backdrop (a breach: the wall broken open low, the sun's light long across the floor; cast: what stands in its light throws its shadow on the floor, live)`);
        continue;
      }
      const L = PLOT_KEYS[k];
      if (!L) throw new Error(`stage: plot.${id}.${k} is not a setting (torches: how many wall torches it keeps; fill: what each gives; key: the gain on what hangs over its floor; lead: its way on lit; vary: how far its flames differ; cold: a moonlit window high on its far wall)`);
      if (!(typeof x === 'number' && x >= L[0] && x <= L[1] && (!L[2] || Number.isInteger(x)))) throw new Error(`stage: plot.${id}.${k} is ${L[2] ? 'a whole number' : 'a number'} from ${L[0]} to ${L[1]}`);
    }
  }
  return v;
}
/** A plot's rooms lit as designed (`plot`, planStage): each named room's torches thinned and dimmed, its hung lights
 *  raised to its key, its way on flanked; every other light as it was. */
/** The room one doorway on from `from` along the shortest way to `goal` (null at the goal, or none there). */
function nextToward(plan, from, goal) {
  if (from === goal) return null;
  const prev = new Map([[goal, null]]), q = [goal];
  while (q.length) { const r = q.shift(); for (const L of plan.links) { const o = L.from === r ? L.to : L.to === r ? L.from : null; if (o && !prev.has(o)) { prev.set(o, r); q.push(o); } } }
  return prev.has(from) ? prev.get(from) : null;
}
function plotLit(plan, lights) {
  if (!plan.plot) return lights;
  const out = [], t = plan.kit.torch;
  const roomOf = (p) => plan.rooms.find((r) => p[0] >= r.x0 - 0.5 && p[0] <= r.x1 + 0.5 && p[1] >= r.y0 - 0.5 && p[1] <= r.y1 + 0.5 && p[2] >= (r.z0 ?? 0) - 0.5 && p[2] <= (r.z0 ?? 0) + r.h + 0.5);
  const kept = new Map();
  for (const [id, R] of Object.entries(plan.plot)) {
    const r = plan.rooms.find((q) => q.id === id);
    if (!r) throw new Error(`stage: plot names '${id}', no room of this stage (${plan.rooms.map((q) => q.id).join(', ')})`);
    // (the torches it keeps: evenly through its own, walked round the room)
    const own = lights.filter((l) => l.fixture === 'torch' && roomOf(l.at) === r), c = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
    own.sort((a, b) => Math.atan2(a.at[1] - c[1], a.at[0] - c[0]) - Math.atan2(b.at[1] - c[1], b.at[0] - c[0]));
    const n = R.torches ?? own.length, pick = new Set();
    for (let i = 0; i < Math.min(n, own.length); i++) pick.add(own[Math.floor((i * own.length) / n)]);
    kept.set(r, pick);
  }
  for (const l of lights) {
    const r = roomOf(l.at), R = r && plan.plot[r.id];
    if (!R) { out.push(l); continue; }
    if (l.fixture === 'torch') { if (kept.get(r).has(l)) out.push({ ...l, intensity: r5(l.intensity * (R.fill ?? 1)) }); continue; }
    if (l.fixture === 'candle' && R.key !== undefined) { out.push({ ...l, intensity: r5(l.intensity * R.key), radius: r5(l.radius * Math.min(1.25, Math.sqrt(Math.max(1, R.key)))) }); continue; }
    out.push(l);
  }
  // the way on: a torch each side of the doorway to the next room, inside this one, at the kit's height (a kept torch
  // hanging where one goes is taken down for it)
  const leads = [];
  for (const [id, R] of Object.entries(plan.plot)) {
    if (!R.lead) continue;
    const r = plan.rooms.find((q) => q.id === id);
    for (const L of plan.links.filter((k) => k.from === id || k.to === id)) {
      const side = L.from === id ? L.wall : { '+x': '-x', '-x': '+x', '+y': '-y', '-y': '+y' }[L.wall];
      // (the way on: the doorway it leaves by toward the goal, the first step of the shortest way there; a building that
      // names no goal, every doorway it leaves by)
      if (plan.plotGoal ? (L.from === id ? L.to : L.from) !== nextToward(plan, id, plan.plotGoal) : L.from !== id) continue;
      const along = side === '+y' || side === '-y', N = { '+x': [-1, 0, 0], '-x': [1, 0, 0], '+y': [0, -1, 0], '-y': [0, 1, 0] }[side];
      const wallAt = { '+x': r.x1, '-x': r.x0, '+y': r.y1, '-y': r.y0 }[side], off = (t.out ?? 0.34);
      for (const u of [L.lo - 0.9, L.hi + 0.9]) {
        const at = along ? [u, wallAt + N[1] * off, t.z] : [wallAt + N[0] * off, u, t.z];
        leads.push({ at: P(at), n: N, color: t.color, intensity: r5(t.intensity * R.lead), radius: t.radius, fixture: 'torch' });
      }
    }
  }
  const laid = [...out.filter((l) => !(l.fixture === 'torch' && leads.some((q) => Math.hypot(q.at[0] - l.at[0], q.at[1] - l.at[1], q.at[2] - l.at[2]) < 2.5))), ...leads];
  // each flame its own (`vary`): its strength and its colour from an ember's low red to a bright one's, by where it
  // hangs (seeded: the same flame every read); and the moonlit window (`cold`)
  const flame = (l) => {
    const r = roomOf(l.at), R = r && plan.plot[r.id];
    if (!R || !R.vary || l.fixture !== 'torch') return l;
    const h1 = hash3(Math.round(l.at[0] * 10), Math.round(l.at[1] * 10), 7121), h2 = hash3(Math.round(l.at[1] * 10), Math.round(l.at[0] * 10), 3301);
    const c = mixHex(PLOT_EMBER, PLOT_BRIGHT, h2), k = 1 + R.vary * (h1 * 0.8 - 0.4);
    return { ...l, color: mixHex(l.color, c, R.vary), intensity: r5(l.intensity * k) };
  };
  return [...laid.map(flame), ...plotWindows(plan).map((w) => w.light)];
}
// a flame's colour from an ember's to a bright one's; a window's moonlight
const PLOT_EMBER = '#ff5a1e', PLOT_BRIGHT = '#ffc46a', PLOT_MOON = '#8ea9ef';
const mixHex = (a, b, t) => rgbHex(hexRgb(a).map((v, k) => v + (hexRgb(b)[k] - v) * t));
/** A plot's moonlit windows (`cold`): a lancet high on the wall facing each such room's way in (its far wall), its slit
 *  aglow and its cold light falling into the room; a great window (`window`) the same, large, and its shaft.
 *  → [{ faces, light, shaft? }] */
/** A plot room's floor LIFTED (`plot.<room>.floor.lift`): the tiles its floor wears, their relief read that many times as
 *  deep by the form render (form/room-form.js), so a joint sinks and a tile's edge turns the light. A tile is read once a
 *  page, so one a lifted floor wears is lifted wherever the page lays it. → { lift: { by, keys } } | null */
function floorLift(plan, faces) {
  const asks = plan.plot ? Object.entries(plan.plot).filter(([, R]) => R && R.floor && R.floor.lift) : [];
  if (!asks.length) return null;
  const by = Math.max(...asks.map(([, R]) => R.floor.lift)), rooms = new Set(asks.map(([id]) => id));
  const keys = [...new Set(faces.filter((f) => f.group === 'stage:floor' && typeof f.texture === 'string' && (() => { const c = f.corners, r = roomAt(plan, [c.reduce((s, p) => s + p[0], 0) / c.length, c.reduce((s, p) => s + p[1], 0) / c.length, c.reduce((s, p) => s + p[2], 0) / c.length + 0.1]); return r !== null && rooms.has(r); })()).map((f) => f.texture))].sort();
  return keys.length ? { lift: { by, keys } } : null;
}
/** a breach's outline in its wall's (u, z): points round an ellipse (half-width a, half-height b) about (u0, z0), each drawn
 *  in by its seeded die, its foot flat a little over the floor, made convex so it lays as one face */
function breachOutline(u0, z0, a, b, seed) {
  let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const n = 14, pts = [];
  for (let k = 0; k < n; k++) {
    const t = Math.PI * 2 * (k / n) + Math.PI / n, d = 0.78 + 0.22 * hash3(s % 997, k, 307);
    pts.push([u0 + a * d * Math.cos(t), Math.max(z0 - b * 0.92, z0 + b * d * Math.sin(t))]);
  }
  // (the hull, Andrew's monotone chain, counter-clockwise in (u, z))
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), lo = [], hi = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of [...pts].reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)].map(([u, z]) => [r5(u), r5(z)]);
}
export function plotWindows(plan) {
  if (!plan.plot) return [];
  const out = [], t = plan.kit.torch;
  for (const [id, R] of Object.entries(plan.plot)) {
    if (!R.cold && !R.window && !R.oculus) continue;
    const r = plan.rooms.find((q) => q.id === id), inn = plan.links.find((L) => L.to === id);
    // (an OCULUS, `oculus`: a round opening in the vault over the room's middle, the sky seen through it, its light
    // straight down on the floor below as the room's key, and its shaft falling through the air to its pool)
    if (R.oculus) {
      const O = R.oculus, base0 = r.z0 ?? 0, cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, zc = base0 + r.h - 0.04, rad = O.r ?? 1.6, n = 20;
      const col = O.color ?? PLOT_MOON, power = (O.strength ?? 1.6) * (R.cold || 1), down = [0, 0, -1];
      const ring = Array.from({ length: n }, (_, k) => P([cx + rad * Math.cos((2 * Math.PI * k) / n), cy - rad * Math.sin((2 * Math.PI * k) / n), zc]));
      const faces = [{ corners: ring, normal: down, outNormal: down, fill: mixHex(col, '#ffffff', 0.55), group: 'stage:window', emissive: hexRgb(col), emissiveStrength: 2.2, glow: `0 0 12px 4px ${col}` }];
      const sq = rad * 0.86, a = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => P([cx + u * sq, cy + v * sq, zc - 0.05])), b = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => P([cx + u * sq * 1.3, cy + v * sq * 1.3, base0 + 0.02]));
      const shaft = { a, b, color: hexRgb(col).map((v) => r5(v)), alpha: r5(Math.min(0.6, 0.3 * (O.strength ?? 1.6))) };
      out.push({ faces, light: { at: P([cx, cy, base0 + r.h - 1.2]), n: down, color: col, intensity: r5(t.intensity * power), radius: r5(Math.max(t.radius, r.h * 1.6, Math.max(r.x1 - r.x0, r.y1 - r.y0) * 0.5)), fixture: 'window', room: id }, shaft });
      if (!R.window && !R.cold) continue;
    }
    // (the far wall: the one facing the way in; a room with no way in, the one facing its way on)
    const away = inn ? inn.wall : (() => { const L = plan.links.find((k) => k.from === id); return L ? { '+x': '-x', '-x': '+x', '+y': '-y', '-y': '+y' }[L.wall] : '+y'; })();
    const N = { '+x': [-1, 0, 0], '-x': [1, 0, 0], '+y': [0, -1, 0], '-y': [0, 1, 0] }[away], along = away === '+y' || away === '-y';
    const wallAt = { '+x': r.x1, '-x': r.x0, '+y': r.y1, '-y': r.y0 }[away], mid = along ? (r.x0 + r.x1) / 2 : (r.y0 + r.y1) / 2;
    // (a great window, `window`: its own size, from a little over the floor up toward the vault, its light the room's
    // backdrop at its strength and colour; else the moonlit lancet high on the wall)
    const GW = R.window || null, base = r.z0 ?? 0, BR = !!(GW && GW.breach);
    const h = GW ? Math.min(GW.h, r.h - 2) : 2.6, w = GW ? GW.w : 0.7;
    // (a BREACH, `window.breach`: the wall broken open from a little over the floor, its edge ragged, the sun low through it)
    const z1 = GW ? Math.min(base + r.h - 1, base + (BR ? 0.7 : 1.6) + h) : Math.min(r.h - 1.2, base + r.h * 0.78), z0 = z1 - h, f = wallAt + (along ? N[1] : N[0]) * 0.02;
    const col = GW && GW.color ? GW.color : PLOT_MOON, power = GW ? (GW.strength ?? 2) * (R.cold || 1) : R.cold;
    const q = (u, z) => (along ? [u, f, z] : [f, u, z]);
    // the slit: a lancet, its head a point; a breach, a broken hole: its outline round an ellipse, each point drawn in or
    // out by its seeded die, then made convex (the hull), so it reads as stone knocked out and never as a cut shape
    const corners = BR ? breachOutline(mid, (z0 + z1) / 2, w / 2, h / 2, id).map(([u, z]) => P(q(u, z)))
      : [q(mid - w / 2, z0), q(mid + w / 2, z0), q(mid + w / 2, z1 - w * 0.6), q(mid, z1), q(mid - w / 2, z1 - w * 0.6)].map(P);
    const faces = [{ corners, normal: N, outNormal: N, fill: GW ? mixHex(col, '#ffffff', 0.55) : '#cfdcff', group: 'stage:window', emissive: hexRgb(col), emissiveStrength: 2.2, glow: `0 0 12px 4px ${col}` }];
    const at = q(mid, (z0 + z1) / 2).map((v, k) => v + N[k] * (GW ? 2.5 : 1.2));
    // (and a great window's SHAFT, channels/shafts.js: its opening's corners carried down the light's fall, into the room
    // and to its floor, so the upper corners land farther in and the patch lengthens as a high window's does)
    const shaft = GW ? (() => {
      // (a breach's sun low: its shaft laid long across the floor, toward the room's middle)
      const run = BR ? 3.2 : 1.6, D = [N[0] * run, N[1] * run, -1], a = [q(mid - w / 2, z0), q(mid + w / 2, z0), q(mid + w / 2, z1 - (BR ? 0 : w * 0.6)), q(mid - w / 2, z1 - (BR ? 0 : w * 0.6))].map((c) => c.map((v, k) => v + N[k] * 0.05));
      const b = a.map((c) => { const k = (c[2] - base) / -D[2]; return [c[0] + D[0] * k, c[1] + D[1] * k, base + 0.02]; });
      // (`cast`: the page draws the light's fall and darkens the floor where what stands in it blocks it, channels/shafts.js)
      return { a: a.map(P), b: b.map(P), color: hexRgb(col).map((v) => r5(v)), alpha: r5(Math.min(0.6, 0.3 * (GW.strength ?? 2))), ...(GW.cast ? { cast: true } : {}) };
    })() : null;
    out.push({ faces, light: { at: P(at), n: N, color: col, intensity: r5(t.intensity * power), radius: r5(Math.max(t.radius, ((z0 + z1) / 2) * 1.5, GW ? Math.max(r.x1 - r.x0, r.y1 - r.y0) * 0.55 : 0)), fixture: 'window', room: id, ...(GW && GW.cast ? { lead: true } : {}) }, ...(shaft ? { shaft } : {}) });
  }
  return out;
}
export const AUTHORED_STAGE_CAST = 1;
export function resolveStageLights(plan, seats) {
  const t = plan.kit.torch;
  const list = plan.lights === 'auto' ? seats : Array.isArray(plan.lights) ? plan.lights : [];
  return list.map((l, i) => {
    if (!Array.isArray(l.at) || l.at.length !== 3 || !l.at.every(Number.isFinite)) throw new Error(`stage: light ${i} needs at:[x,y,z]`);
    // the wall a light hangs on (its soot lands there): a seat knows it; an authored light takes the nearest wall
    if (l.cast !== undefined && l.cast !== 'authored') throw new Error('stage: expected cast authored or an omitted cast');
    return { ...(l.cast ? { cast: l.cast } : {}), at: P(l.at), n: l.n || nearestWallNormal(plan, l.at), color: l.color || t.color, intensity: l.intensity ?? t.intensity, radius: l.radius ?? t.radius, fixture: l.fixture ?? 'torch' };
  });
}
// the era's vertex colour had headroom (PS2 0x80 = 1.0, up to 2×) but a pool still rolled off before white:
// linear to KNEE, then an exponential shoulder that approaches 1
const KNEE = 0.75, NEAR_LIGHT = 1.1;
const shoulder = (v) => (v <= KNEE ? v : KNEE + (1 - KNEE) * (1 - Math.exp(-(v - KNEE) / (1 - KNEE))));
/** Bake ambient + every light into each corner: Lambert (half-wrapped, so pools spill round corners) × a smooth radius falloff. */
export function bakeStageLight(faces, lights, ambient, dirt = () => [1, 1, 1], sun = null) {
  const L = lights.map((l) => ({ ...l, rgb: hexRgb(l.color) }));
  // a soft light's shadow (sun.js makePointShadow `hard`): a quad all of whose corners agree on the flame's centre
  // takes that; one a shadow's edge crosses takes the soft test at each corner
  const edge = (f) => L.map((l) => {
    if (!l.shadow || !l.shadow.hard || f.corners.length !== 4) return null;
    // only the corners the light reaches and faces (the bake asks no others)
    const h = f.corners.map((c) => { const d = sub(l.at, c), r = Math.hypot(d[0], d[1], d[2]); return r < l.radius && (r < 1e-6 || dot(f.normal, d) / r > -0.25) ? l.shadow.hard(c, f.normal) : 1; });
    return h.every((v) => v === h[0]) ? h : null;
  });
  let hardAt = null;
  // the live light's SUN SHARE (`sun.share`, a world whose shadows ask for actors or the hour: scene/live-light.js): the
  // share of each corner's finished light that comes straight from the sun, so the page darkens an actor's shadow by it
  // and never doubles a baked one. The colour is worked as it always was; the share is read beside it
  let sunT = null;
  const at = (f, c, k = -1) => {
      const lit = [...ambient];
      if (sun) {
        // daylight: the sun's Lambert where the shadow test reaches it, plus warm bounce off the ground onto faces that look down or sideways
        const lam = Math.max(0, dot(f.normal, sun.dir));
        if (sun.share) sunT = [0, 0, 0];
        if (lam > 0) { const reach = sun.shadow(c, f.normal); for (let k = 0; k < 3; k++) lit[k] += sun.rgb[k] * sun.gain * lam * reach; if (sunT) for (let k = 0; k < 3; k++) sunT[k] = sun.rgb[k] * sun.gain * lam * reach; }
        const down = Math.max(0, 0.5 - 0.5 * f.normal[2]);
        for (let k = 0; k < 3; k++) lit[k] += sun.bounce[k] * sun.bounceGain * down;
      }
      for (let li = 0; li < L.length; li++) {
        const l = L[li];
        const to = sub(l.at, c), dist = Math.hypot(to[0], to[1], to[2]);
        if (dist >= l.radius) continue;
        const ndl = dist > 1e-6 ? dot(f.normal, mul(to, 1 / dist)) : 1;
        // the falloff holds flat inside NEAR_LIGHT: a flame doesn't burn the stone behind it white
        const lam = Math.max(0, (ndl + 0.25) / 1.25), fall = (1 - Math.max(dist, NEAR_LIGHT) / l.radius) ** 2;
        // a light with a shadow test (the recipe's `shadows.torch`) reaches only the corners it can see
        const reach = l.shadow && lam > 0 ? (k >= 0 && hardAt && hardAt[li] ? hardAt[li][k] : l.shadow(c, f.normal)) : 1;
        if (reach === 1) for (let k = 0; k < 3; k++) lit[k] += l.rgb[k] * l.intensity * lam * fall;
        else for (let k = 0; k < 3; k++) lit[k] += l.rgb[k] * l.intensity * lam * fall * reach;
      }
      const grime = dirt(f, c);
      if (sunT) { shareAt = sunShare(lit, lit.map((v, k) => v - sunT[k]), shoulder); sunT = null; }
      return lit.map((v, k) => shoulder(v) * f.tint[k] * grime[k]);
  };
  let shareAt = 0;
  const share = sun && sun.share;
  return faces.map((f) => {
    if (!f.tint) return f;   // self-lit (glass): carries its own fill
    const { tint, top, ...rest } = f;
    // a quad gets a colour per corner; an n-gon (a rubble stone) is lit once at its centroid
    if (f.corners.length !== 4) {
      const c = [0, 1, 2].map((k) => f.corners.reduce((s, p) => s + p[k], 0) / f.corners.length);
      const fill = rgbHex(at(f, c));
      return share ? { ...rest, fill, sunShare: shareAt } : { ...rest, fill };
    }
    hardAt = L.length && L.some((l) => l.shadow && l.shadow.hard) ? edge(f) : null;
    const shares = share ? [] : null;
    const cols = f.corners.map((c, k) => { const v = at(f, c, k); if (shares) shares.push(shareAt); return v; });
    const mean = [0, 1, 2].map((k) => cols.reduce((s, v) => s + v[k], 0) / cols.length);
    return shares ? { ...rest, fill: rgbHex(mean), cornerFills: cols.map(rgbHex), sunShare: shares } : { ...rest, fill: rgbHex(mean), cornerFills: cols.map(rgbHex) };
  });
}
/** A stage's `water` as a circuit: `'works'`, or `{ works: true | { head?, nozzle?, mist?, impact? } }` (materials/hydraulics.js);
 *  any other `water` is the live water it was. → the works' dials, or null. */
export function waterWorks(w) {
  if (w === 'works') return {};
  if (!w || typeof w !== 'object' || !w.works) return null;
  if (w.works === true) return {};
  if (typeof w.works !== 'object' || Array.isArray(w.works)) throw new Error('stage: water.works is true or { head?, nozzle?, mist?, impact? }');
  for (const k of Object.keys(w.works)) if (!['head', 'nozzle', 'mist', 'impact'].includes(k)) throw new Error(`stage: water.works.${k} is not a dial of it (head, nozzle, mist, impact)`);
  return w.works;
}
/** THE FORM RENDER'S BAKE (gen-7 under no sun: form/room-light.js). The room's look is its paint read at arm's length from
 *  its median lamp: each surface's colour there (the sixth generation's bake of its tint over its tile; a toned room, its
 *  ramp's colour at that light: tone.js) is a TARGET, and the bases and one lamp's light are solved for them
 *  (solveRoomLight). Each corner then carries its base under its dirt (`cornerFills`: the page divides its tile by the
 *  tile's mean, so the base sets the colour and the tile the detail) and the light the room lays there (`cornerLight`,
 *  linear): the ambient, every lamp by the solved key, its falloff and its cosine where it can see the corner (its shadow
 *  test), and its bounce in its own room. The page multiplies the two and adds only what the nearest lamps do to the
 *  relief (scene/channels/form.js). `lights` carry their shadow tests (makePointShadow) or none (a pool casts nothing);
 *  `tone` a toned room's (its light neutral, its contrast its ramp's); `roomOf(p)` names the room a point stands in.
 *  UNDER A SUN OR A MOON (`sun`, the paint bake's own: dir, rgb, gain, bounce, bounceGain, shadow, share?) the reference
 *  is the sun: a surface square to it, unshadowed, shows its paint (solveDayLight), and a corner's light is the ambient,
 *  the sun by its cosine where its shadow test reaches the corner, what the ground throws back onto a face turned down,
 *  and the lamps in the sun's share; with `sun.share` each corner carries the share of its light the sun gives.
 *  → { faces, light: the solve (under a sun, `sun`: { key, dir, ground: the light a face turned down takes with no sun }) } */
export function formLightFaces(raw, lights, ambient6, dirt = () => [1, 1, 1], { tone = null, roomOf = () => null, tune = null, sun = null, probes = null, paints = null, shade = null, hued = false } = {}) {
  const lin = decodeSrgb, keep = tone ? new Set(tone.keep) : new Set();
  // each lamp's share at every corner (its falloff, its cosine where it sees the corner, its bounce in its own room),
  // worked first: the solve's level scales them, so they need it not
  const rooms = lights.map((l) => roomOf(l.at)), anyRoom = rooms.some((r) => r !== null);
  const sharesAt = (f, c) => {
    const out = [], here = anyRoom ? roomOf(add(c, mul(f.normal, 0.15))) : null;
    lights.forEach((l, i) => {
      const to = sub(l.at, c), d = Math.hypot(to[0], to[1], to[2]);
      if (d >= l.radius * ROOM_LIGHT.reach) return;
      const ndl = d > 1e-6 ? dot(f.normal, mul(to, 1 / d)) : 1;
      let w = ndl > 0 && d < l.radius ? falloff(d, l.radius) * ndl * (l.shadow ? l.shadow(c, f.normal) : 1) : 0;
      // (its bounce: what its own room's lit surfaces throw back, wider and softer, in that room alone)
      if (rooms[i] !== null && here === rooms[i]) w += ROOM_LIGHT.bounce * falloff(d, l.radius * ROOM_LIGHT.reach) * (0.6 + 0.4 * Math.max(0, ndl));
      if (w > 0) out.push(i, w);
    });
    return out;
  };
  const centroid = (f) => [0, 1, 2].map((k) => f.corners.reduce((s, p) => s + p[k], 0) / f.corners.length);
  const shares = raw.map((f) => (!f.tint ? null : f.corners.length !== 4 ? [sharesAt(f, centroid(f))] : f.corners.map((c) => sharesAt(f, c))));
  const median = (xs) => { const v = xs.sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : 0; };
  const lit6 = sun ? ambient6.map((v, k) => shoulder(v + sun.rgb[k] * sun.gain)) : paintAtReference(ambient6, referenceLamp(lights));
  const L6 = 0.2126 * lit6[0] + 0.7152 * lit6[1] + 0.0722 * lit6[2];
  // the target each surface's paint shows at the reference (a role: its tile, its tint, and a toned room's ramp: its grey
  // over the room's middle grey lands on the key, as the toned page's gain brings it there). A toned room's colour is its
  // own concern (tone.js): its light is neutral, so its ramps' colours hold in its shade as by its lamps, and its contrast
  // is its ramp's own, the colour at half its key against the colour at its key
  const ramps = tone ? Object.fromEntries(Object.entries(tone.ramps).map(([n, R]) => [n, R.map(hexRgb)])) : null;
  const band = (x) => { x = Math.min(1, Math.max(0, x)); return tone.steps > 0.5 ? (Math.min(Math.floor(x * tone.steps), tone.steps - 1) + 0.5) / tone.steps : x; };
  const onRamp = (R, t) => { const x = Math.min(1, Math.max(0, t)) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)), u = x - i; return R[i].map((v, k) => v + (R[i + 1][k] - v) * u); };
  const grey = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const midGrey = tone ? Math.max(0.02, median(raw.filter((f) => f.tint && !keep.has(f.group)).map((f) => grey(f.tint)))) : 1;
  const roles = new Map(), targets = {};
  const roleOf = (f) => {
    const toned = tone && !keep.has(f.group), id = `${toned ? f.group : ''}|${f.texture ?? ''}|${f.tint.map((v) => v.toFixed(4)).join()}`;
    if (roles.has(id)) return roles.get(id);
    const r = `r${roles.size}`;
    roles.set(id, r);
    if (toned) {
      const twin = typeof f.texture === 'string' && /^(value|shade):/.test(f.texture), mv = twin ? twinMeanValue(f.texture) : null;
      const shift = mv !== null ? (mv - (tone.texture === 'shade' ? 0.9 : 0.5)) * tone.detail : 0;
      targets[r] = rgbHex(onRamp(ramps[tone.groups[f.group] ?? tone.default], band((tone.key * grey(f.tint)) / midGrey) + shift));
    } else {
      const m = paintMean(f.texture);
      // (the paint under a light of the reference's level and no hue: the lamps bring their hue to it, form/room-light.js)
      targets[r] = linHex(m.map((mk, k) => mk * lin(Math.min(1, L6 * f.tint[k]))));
    }
    return r;
  };
  for (const f of raw) if (f.tint) roleOf(f);
  const ramp0 = tone ? ramps[tone.default] : null;
  const toneC = tone ? grey(onRamp(ramp0, tone.key / 2).map(lin)) / Math.max(1e-4, grey(onRamp(ramp0, tone.key).map(lin))) : null;
  const S1 = (sun ? solveDayLight : solveRoomLight)({ targets, ambient: ambient6, lights, ...(sun ? { sun } : {}), ...(tone ? { neutral: true, contrast: toneC, ...(hued ? { hued: true } : {}) } : {}), ...(shade !== null ? { contrast: shade } : {}) });
  // (asked a shade, `dim` is how far below the room's own the shade was taken: its air darkened with it, era/stage.js)
  const S0 = shade !== null ? { ...S1, dim: Math.min(1, shade / Math.max(1e-4, toneC ?? S1.own ?? shade)) } : S1;
  // (a sun that stands over its paint, `sun.over`: the solve lays the sunlit colour as painted, and the sun is then this
  // many times that, so a sunlit floor is brighter than its paint: a daylight's `gain`)
  const S = sun && sun.over && sun.over !== 1 ? { ...S0, sun: S0.sun.map((v) => v * sun.over) } : S0;
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  // (a tuner's scale on each lamp's key, solved on these very shares: the scene composer's plot, compose-plot.js keyTuner)
  const scale = tune ? tune({ raw, shares, keys: S.keys, ambient: S.ambient, lights }) : null;
  const keys = scale ? S.keys.map((K, i) => K.map((v) => r4(v * scale[i]))) : S.keys;
  // the light the room lays at a corner (linear, base-multiplier units); a lamp a beat changes (compose-plot.js BEATS) is
  // solved with the rest but laid by the page, live, not here
  // (under a sun: its cosine where its shadow test reaches the corner, and the ground's bounce on a face turned down)
  const sunAt = (f, c) => { const lam = Math.max(0, dot(f.normal, sun.dir)); return [lam > 0 ? lam * sun.shadow(c, f.normal) : 0, Math.max(0, 0.5 - 0.5 * f.normal[2])]; };
  const suns = sun ? raw.map((f) => (!f.tint ? null : f.corners.length !== 4 ? [sunAt(f, centroid(f))] : f.corners.map((c) => sunAt(f, c)))) : null;
  const lightAt = (sh, sw) => {
    const e = [...S.ambient];
    for (let j = 0; j < sh.length; j += 2) { if (lights[sh[j]].beat) continue; const K = keys[sh[j]]; for (let k = 0; k < 3; k++) e[k] += K[k] * sh[j + 1]; }
    if (sw) for (let k = 0; k < 3; k++) e[k] += S.sun[k] * sw[0] + S.bounce[k] * sw[1];
    return e;
  };
  const light = (sh, sw = null) => lightAt(sh, sw).map(r4);
  const yOf = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const shareOf = (sh, sw) => { const y = yOf(lightAt(sh, sw)); return y > 1e-9 ? Math.round(Math.min(1, (yOf(S.sun) * sw[0]) / y) * 1000) / 1000 : 0; };
  const colour = (base, f, c) => { const g = dirt(f, c); return base.map((v, k) => encodeSrgb(Math.min(1, v * g[k]))); };
  const faces = raw.map((f, i) => {
    if (!f.tint) return f;
    const { tint, top, ...rest } = f, base = S.bases[roleOf(f)];
    const sw = suns ? suns[i] : null, shared = sun && sun.share;
    if (f.corners.length !== 4) return { ...rest, fill: rgbHex(colour(base, f, centroid(f))), cornerLight: light(shares[i][0], sw ? sw[0] : null), ...(shared ? { sunShare: shareOf(shares[i][0], sw[0]) } : {}) };
    const cols = f.corners.map((c) => colour(base, f, c)), mean = [0, 1, 2].map((k) => cols.reduce((s, v) => s + v[k], 0) / 4);
    return { ...rest, fill: rgbHex(mean), cornerFills: cols.map(rgbHex), cornerLight: shares[i].map((sh, j) => light(sh, sw ? sw[j] : null)), ...(shared ? { sunShare: shares[i].map((sh, j) => shareOf(sh, sw[j])) } : {}) };
  });
  const L = scale ? { ...S, keys } : S;
  // (asked for, era/skandart.js: the light the room lays at points that are no face of it, `probes` [{ at, normal }],
  // as a corner's; and the base a paint takes in this room, `paints` [{ colour, tint }] (a tile's colour, sRGB 0…1, and
  // its tint): its target at the reference over the solve's level, as a surface of that paint is solved. Neither
  // touches the solve: a room asked for none is as it was)
  const extra = {
    ...(probes ? { probes: probes.map((p) => light(sharesAt(p, p.at), sun ? sunAt(p, p.at) : null)) } : {}),
    ...(paints ? { paints: paints.map(({ colour, tint }) => colour.map((c, k) => r4(Math.min(1, (lin(c) * lin(Math.min(1, L6 * tint[k]))) / S.level)))) } : {}),
  };
  return { faces, light: sun ? { ...L, sun: { key: S.sun.map(r4), dir: sun.dir, ground: S.ambient.map((v, k) => r4(v + S.bounce[k])) } } : L, ...extra };
}
/** A torch's live flame (metres): as wide and as tall as the two polygons it stands for. */
export const TORCH_FLAME = Object.freeze({ w: 0.3, h: 0.56 });
/** An oil lamp's live flame (a kit's `torch.form: 'lamp'`): a wick's, a hand high. */
export const LAMP_FLAME = Object.freeze({ w: 0.11, h: 0.22 });
/** A torch: an iron bracket, a bowl, and two crossed flame cards; the flame carries a glow halo and is emissive in the GLB.
 *  With live fire (`live`) the fire channel draws the torch's staff and its flame: the wall keeps only an iron arm and
 *  a collar the staff stands in. */
export function torchFaces(l, live = false, flame = false, form = null) {
  const out = [], [x, y, z] = l.at, plain = { key: null, scale: 1, tint: [1, 1, 1] };
  // A TURNED TORCH (a kit's `torch.form: 'cone'`; era/laws.js 'no-voxel-first'): nothing of it is a box. A cone of iron,
  // its point down, holds the fire; a ring holds the cone; an arm, a rod, holds the ring off the wall
  // AN OIL LAMP ON A CORBEL (a kit's `torch.form: 'lamp'`): where the rock is cut and no iron is forged, the light is a
  // clay lamp on a knob of the rock left standing for it. A corbel turned out of the wall, a low bowl of fired clay, a
  // small flame at its lip
  if (form === 'lamp' && !live) {
    const turned = (c, prof, fill, sides = 10) => { const raw = []; lathe(raw, c, prof.map(([r, dz]) => [r, z + dz]), sides, plain, 'stage:fixture'); for (const { texture, textureLit, uv, tint, ...f } of raw) out.push({ ...f, fill }); };
    const [nx, ny] = l.n, cw = [x - nx * 0.05, y - ny * 0.05];
    turned(cw, [[0.07, -0.36], [0.1, -0.33], [0.135, -0.26], [0.15, -0.21], [0.15, -0.17], [0.0, -0.17]], '#a08a68');     // the corbel, the wall's rock
    turned([x, y], [[0.0, -0.17], [0.06, -0.17], [0.095, -0.135], [0.09, -0.105], [0.05, -0.095], [0.03, -0.1]], '#9a5c3c');   // the lamp, fired clay
    if (flame) {
      out.push({ corners: [P([x - 0.03, y - 0.03, z - 0.094]), P([x + 0.03, y - 0.03, z - 0.094]), P([x + 0.03, y + 0.03, z - 0.094]), P([x - 0.03, y + 0.03, z - 0.094])], normal: [0, 0, 1], outNormal: [0, 0, 1], group: 'stage:fixture',
        fill: '#fff0c0', emissive: hexRgb(l.color), emissiveStrength: 4, glow: `0 0 6px 2px ${l.color}` });
      return out;
    }
    const zb = z - 0.095, zm = z - 0.02, zt = z + 0.12;
    for (const [ax, ay] of [[1, 0], [0, 1]]) {
      const at = (u, zz) => P([x + ax * u, y + ay * u, zz]), n = [ay, -ax, 0];
      const common = { normal: n, outNormal: n, group: 'stage:fixture', emissive: hexRgb(l.color), emissiveStrength: 4 };
      out.push({ corners: [at(-0.02, zb), at(0.02, zb), at(0.045, zm), at(-0.045, zm)], fill: '#fff0c0', ...common, glow: `0 0 6px 2px ${l.color}` });
      out.push({ corners: [at(-0.045, zm), at(0.045, zm), at(0.005, zt), at(-0.005, zt)], fill: '#ff9a3c', ...common });
    }
    return out;
  }
  if (form === 'cone' && !live) {
    const turned = (prof, fill, sides = 10) => { const raw = []; lathe(raw, [x, y], prof.map(([r, dz]) => [r, z + dz]), sides, plain, 'stage:fixture'); for (const { texture, textureLit, uv, tint, ...f } of raw) out.push({ ...f, fill }); };
    turned([[0.012, -0.54], [0.05, -0.32], [0.105, -0.1], [0.118, -0.06]], '#2a2420');                 // the cone
    turned([[0.118, -0.06], [0.128, -0.05], [0.118, -0.04], [0.1, -0.045]], '#3a3028');                // its lip, rolled
    turned([[0.09, -0.21], [0.108, -0.2], [0.108, -0.165], [0.09, -0.155]], '#3a3028');                // the ring that holds it
    // (the arm: a six-sided rod from the wall to the ring, along the wall's normal)
    const [nx, ny] = l.n, len = 0.36, zr = z - 0.182, rr = 0.016, side = [-ny, nx];
    for (let k = 0; k < 6; k++) {
      const a0 = (Math.PI * k) / 3, a1 = (Math.PI * (k + 1)) / 3, at = (a, d) => P([x - nx * d + side[0] * Math.cos(a) * rr, y - ny * d + side[1] * Math.cos(a) * rr, zr + Math.sin(a) * rr]);
      const am = (a0 + a1) / 2, n = [r5(side[0] * Math.cos(am)), r5(side[1] * Math.cos(am)), r5(Math.sin(am))];
      out.push({ corners: [at(a0, 0.1), at(a1, 0.1), at(a1, len), at(a0, len)], normal: n, outNormal: n, fill: '#2a2420', group: 'stage:fixture' });
    }
    if (flame) {
      out.push({ corners: [P([x - 0.07, y - 0.07, z - 0.055]), P([x + 0.07, y - 0.07, z - 0.055]), P([x + 0.07, y + 0.07, z - 0.055]), P([x - 0.07, y + 0.07, z - 0.055])], normal: [0, 0, 1], outNormal: [0, 0, 1], group: 'stage:fixture',
        fill: '#fff0c0', emissive: hexRgb(l.color), emissiveStrength: 4, glow: `0 0 8px 3px ${l.color}` });
      return out;
    }
    // (the sixth generation's flame, its two crossed cards, stands in the cone as it stood in the bowl)
    const fl = l.color, b0 = 0.06, b1 = 0.14, zb = z - 0.06, zm = z + 0.12, zt = z + 0.46;
    for (const [ax, ay] of [[1, 0], [0, 1]]) {
      const at = (u, zz) => P([x + ax * u, y + ay * u, zz]), n = [ay, -ax, 0];
      const common = { normal: n, outNormal: n, group: 'stage:fixture', emissive: hexRgb(fl), emissiveStrength: 4 };
      out.push({ corners: [at(-b0, zb), at(b0, zb), at(b1, zm), at(-b1, zm)], fill: '#fff0c0', ...common, glow: `0 0 8px 3px ${fl}` });
      out.push({ corners: [at(-b1, zm), at(b1, zm), at(0.01, zt), at(-0.01, zt)], fill: '#ff9a3c', ...common });
    }
    return out;
  }
  const iron = (mn, mx, fill) => {
    const raw = [];
    box(raw, mn, mx, plain, 1);
    for (const { texture, textureLit, uv, tint, ...f } of raw) out.push({ ...f, fill, group: 'stage:fixture' });
  };
  if (live) {
    const [nx, ny] = l.n, w = [x - nx * 0.32, y - ny * 0.32];
    iron([Math.min(x, w[0]) - 0.025, Math.min(y, w[1]) - 0.025, z - 0.36], [Math.max(x, w[0]) + 0.025, Math.max(y, w[1]) + 0.025, z - 0.31], '#2a2420');   // the arm
    iron([x - 0.045, y - 0.045, z - 0.4], [x + 0.045, y + 0.045, z - 0.28], '#3a3028');   // the collar
    return out;
  }
  iron([x - 0.07, y - 0.07, z - 0.5], [x + 0.07, y + 0.07, z - 0.14], '#2a2420');   // the bracket
  iron([x - 0.12, y - 0.12, z - 0.14], [x + 0.12, y + 0.12, z - 0.06], '#3a3028');  // the bowl
  // (a live flame, scene/channels/flames.js, stands where the polygons did: the bowl keeps its bed of coals, which
  // carries the fixture's glow and what an engine reads as its light)
  if (flame) {
    out.push({ corners: [P([x - 0.07, y - 0.07, z - 0.055]), P([x + 0.07, y - 0.07, z - 0.055]), P([x + 0.07, y + 0.07, z - 0.055]), P([x - 0.07, y + 0.07, z - 0.055])], normal: [0, 0, 1], outNormal: [0, 0, 1], group: 'stage:fixture',
      fill: '#fff0c0', emissive: hexRgb(l.color), emissiveStrength: 4, glow: `0 0 8px 3px ${l.color}` });
    return out;
  }
  // the flame: per card, a tapered lower quad (bowl → belly) and a pointed upper quad (belly → tip)
  const fl = l.color, b0 = 0.06, b1 = 0.14, zb = z - 0.06, zm = z + 0.12, zt = z + 0.46;
  for (const [ax, ay] of [[1, 0], [0, 1]]) {
    const at = (u, zz) => P([x + ax * u, y + ay * u, zz]), n = [ay, -ax, 0];
    const common = { normal: n, outNormal: n, group: 'stage:fixture', emissive: hexRgb(fl), emissiveStrength: 4 };
    out.push({ corners: [at(-b0, zb), at(b0, zb), at(b1, zm), at(-b1, zm)], fill: '#fff0c0', ...common, glow: `0 0 8px 3px ${fl}` });
    out.push({ corners: [at(-b1, zm), at(b1, zm), at(0.01, zt), at(-0.01, zt)], fill: '#ff9a3c', ...common });
  }
  return out;
}

// ── the world kind ───────────────────────────────────────────────────────────
const ambientOf = (ref) => hexRgb(ref.light.ambient).map((v) => Math.min(1, v * 1.7));

/** The night sky: stars, and the moon placed on the dome where the bake's moonlight comes from (the dome's front sky
 *  spans azimuths −180°…0°: u 0…1; h is elevation over 90°). */
function nightSky(N, air) {
  const az = ((((N.moon.azimuth % 360) + 540) % 360) - 180) * (Math.PI / 180);
  return { zenith: air.dome.zenith, horizon: air.dome.horizon, day: 0, stars: N.stars, seed: 1,
    moon: { u: +((az + Math.PI / 2) / Math.PI + 0.5).toFixed(4), h: +(N.moon.elevation / 90).toFixed(4), phase: N.moon.phase, size: N.moon.size } };
}

/** A stage's World page, every element on, stays under this (bytes, inline three.js included), checked by
 *  stage-budget.test.js. A tripwire for our own generators bloating a page, never a limit on what a world may hold:
 *  nothing reads it at run time. 10 MB since n-gon faces are drawn whole (the rubble's polytope faces used to drop all
 *  but four corners), which took the heaviest dungeon rolls just past the old 7 MB. */
export const STAGE_PAGE_BUDGET = 10 * 1024 * 1024;

/** A card cut into nu × nv cells (corners and uv interpolated), so a page can bend it down its length. */
function splitCard(f, nu, nv) {
  const [a, b, c, d] = f.corners, lerp = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), out = [];
  const at = (s, t) => P(lerp(lerp(a, b, s), lerp(d, c, s), t)), uv = (s, t) => lerp(lerp(f.uv[0], f.uv[1], s), lerp(f.uv[3], f.uv[2], s), t).map(r5);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const s0 = i / nu, s1 = (i + 1) / nu, t0 = j / nv, t1 = (j + 1) / nv;
    out.push({ ...f, corners: [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], uv: [uv(s0, t0), uv(s1, t0), uv(s1, t1), uv(s0, t1)] });
  }
  return out;
}

/**
 * A HALL (in-hall.js): its beats laid as rooms on the kit's grid (the recipe's kit, else its cube's interior's bones),
 * built as any rooms are, its anchors (beats and ports) and its readout (`payload.hall`: the beats, the ports and the
 * laws, measured on the stage's own plan) added. The hall writes the rooms, their links and its ways.
 */
export function withHall(manifest) {
  const { hall: h, ...m } = manifest;
  for (const k of ['rooms', 'links', 'ways', 'program']) if (m[k] !== undefined) throw new Error(`stage: hall lays the rooms, their links and its ways: a recipe with a hall names no ${k}`);
  const H = readInHall(h), kitId = resolveKitId(m.kit ?? (m.geocube !== undefined ? geocubeBones(m.geocube, m.domain) : 'gothic-stone')), kit = stageKit(kitId);
  if (!kit || GROUND_SHELLS.includes(kit.shell) || kit.shell === 'plaza') throw new Error(`stage: hall: kit '${kitId}' is not a room kit with ceilings (a hall is walked under a roof)`);
  const hall = planInHall(kit, H, Number.isFinite(m.seed) ? m.seed : 1);
  return { manifest: { ...m, ...(m.kit === undefined && m.geocube === undefined ? { kit: kitId } : {}), rooms: hall.rooms, links: hall.links, ways: hall.ways }, hall, H };
}
function assembleHall(manifest, ctx) {
  const { manifest: m, hall, H } = withHall(manifest), P = assembleStageScene(m, ctx);
  const plan = planStage(m.geocube !== undefined ? withGeocube(m) : m), anchors = hallAnchors(hall, plan);
  P.anchors = [...(P.anchors || []), ...anchors];
  P.hall = { id: hall.id, beats: hall.beats, ports: anchors.filter((a) => a.kind === 'port').map(({ id, as, room, side, at, N }) => ({ id, as, room, side, at, N })), laws: inHallLaws(hall, H, plan) };
  return P;
}

/**
 * HEADROOM: a building's highest floor stood taller (`headroom: { top }`, metres added to the height of every room on its
 * highest storey; a building of one storey, every room). Nothing stands over those rooms, so no floor moves; their walls,
 * their doors' heads and their ceilings rise with them. A played building asks for it so that a follow camera over the
 * walker's shoulder, which stands higher than the walker's head, is not pushed down onto the walker by the ceiling.
 */
export const HEADROOM = Object.freeze({ most: 6 });
export function withHeadroom(manifest) {
  const C = manifest.headroom;
  if (!C || typeof C !== 'object' || Array.isArray(C) || Object.keys(C).some((k) => k !== 'top') || !(typeof C.top === 'number' && C.top >= 0 && C.top <= HEADROOM.most)) throw new Error(`stage: headroom is { top }: metres added to the rooms of the highest storey, 0 to ${HEADROOM.most}`);
  const rooms = Array.isArray(manifest.rooms) ? manifest.rooms : [];
  const top = rooms.reduce((t, r) => Math.max(t, (r && r.storey) ?? 0), 0);
  return { ...manifest, _headroom: true, rooms: rooms.map((r) => (r && ((r.storey ?? 0) === top) && Number.isFinite(r.h) ? { ...r, h: Math.round((r.h + C.top) * 100) / 100 } : r)) };
}

/** manifest → World payload (the WORLD_KINDS resolver). */
export function assembleStageScene(manifest = {}, ctx = {}) {
  // a recipe's `hall` (in-hall.js): rooms strung on a walk, laid from the hall's beats before its cube lowers
  if (manifest.hall !== undefined) return assembleHall(manifest, ctx);
  // a recipe's `complex` (network/complex.js): several buildings on one site, each with a basement, joined below grade
  if (manifest.complex !== undefined) return assembleComplexScene(manifest, ctx);
  if (manifest.station !== undefined) return assembleStationScene(manifest, ctx);
  if (manifest.subway !== undefined) return assembleSubwayScene(manifest, ctx);
  // a recipe's `program` (programs.js): a building's rooms and doorways laid from its use, before its cube lowers
  if (manifest.program !== undefined) return assembleStageScene(withProgram(manifest), ctx);
  // a recipe's `geocube` (geocube.js): the cube's inside or outside lowered under the recipe's own keys
  if (manifest.geocube !== undefined) {
    const P = assembleStageScene(withGeocube(manifest), ctx);
    // a trail, a terrain or a domain asked for: the answer says what the cube painted, on which terrain, and from whom
    if (manifest.trail !== undefined || manifest.terrain !== undefined || manifest.domain !== undefined) P.painted = geocubePaint(manifest);
    return P;
  }
  const kit = stageKit(resolveKitId(manifest.kit));
  if (kit && manifest.tiles && GROUND_SHELLS.includes(kit.shell)) throw new Error(`stage: tiles: kit '${manifest.kit}' is open ground, painted by its style card; tiles are for a room kit`);
  // a recipe's `trail` (out-trail.js) is the trail grammar's: open ground drawn by the nature or isekai builder
  if (manifest.trail !== undefined && !(kit && ['nature', 'isekai'].includes(kit.shell))) throw new Error(`stage: trail: kit '${manifest.kit}' ${kit && kit.shell === 'jungle' ? 'lays its own trail (the grammar is not on the jungle yet)' : 'is not open ground'}; a trail is for ${Object.keys(STAGE_KITS).filter((k) => ['nature', 'isekai'].includes(STAGE_KITS[k].shell)).join(', ')}`);
  // a recipe's `meru` (local-meru/scene.js) builds a level that goes up, laid on from the trail it follows, on an isekai kit
  if (manifest.meru !== undefined) {
    if (!(kit && kit.shell === 'isekai')) throw new Error(`stage: meru: kit '${manifest.kit}' is not an isekai kit; a local meru is drawn in the isekai look (${Object.keys(STAGE_KITS).filter((k) => STAGE_KITS[k].shell === 'isekai').join(', ')})`);
    const M = { ...manifest, kit: resolveKitId(manifest.kit) }, meru = (m) => assembleLocalMeruScene({ style: kit.style, ...m }, ctx);
    if (manifest.buildings === undefined && manifest.town === undefined) return meru(manifest);
    return withBuildings(meru(manifest), M, ctx);   // a climb's land is its own (no growth to plan round): seated on it
  }
  // a recipe's `buildings` and `town` (stage-buildings.js): game buildings and a town's street seated on the open
  // ground, walked into as terrain
  // planned before anything grows: a first pass over the land seats them only to claim their ground, and the land is
  // laid again with that ground reserved (`_keepOut`: no tree, rock or arrangement on it), then they are built on it
  // (a building set into its slope, `embed`, grades the land round it too: the land is laid again cut and filled, and
  // each building stands where the first pass placed it)
  const seat = (build) => {
    if (manifest.buildings === undefined && manifest.town === undefined) return build(manifest);
    const M = { ...manifest, kit: resolveKitId(manifest.kit) };
    const { reserved, grade, placed } = withBuildings(build(manifest), M, { ...ctx, planOnly: true });
    const again = { ...manifest, ...(reserved.length ? { _keepOut: [...(manifest._keepOut ?? []), ...reserved] } : {}), ...(grade?.length ? { _grade: grade } : {}) };
    return withBuildings(build(reserved.length || grade?.length ? again : manifest), M, grade?.length ? { ...ctx, placed } : ctx);
  };
  if (kit && kit.shell === 'nature') return seat((m) => assembleNatureScene({ style: kit.style, ...m }, ctx));
  if (kit && kit.shell === 'jungle') return seat((m) => assembleJungleScene({ style: kit.style, ...m }, ctx));
  if (kit && kit.shell === 'isekai') return seat((m) => assembleIsekaiScene({ style: kit.style, ...m }, ctx));
  if (manifest.buildings !== undefined || manifest.town !== undefined) throw new Error(`stage: buildings and a town's street stand on open ground; kit '${manifest.kit}' is a room kit (its rooms are the building)`);
  // a stage on storeys (storeys.js): each storey built as a stage of its own and lifted to its floor
  // (a room's condition, condition.js, filled into the recipe before anything reads it: the bake's grime reads the recipe)
  if (manifest.condition !== undefined && !manifest._condition) return assembleStageScene(withCondition(manifest, kit), ctx);
  if (manifest.weathering !== undefined && !manifest._weathering) return assembleStageScene(withWeathering(manifest, kit), ctx);
  // (the HEADROOM of its highest floor, `headroom: { top }`, withHeadroom: a played building's top storey clear of a
  // follow camera over its walker's shoulder; not `ceilings`, which lays each room's ceiling as a collider)
  if (manifest.headroom !== undefined && !manifest._headroom) return assembleStageScene(withHeadroom(manifest), ctx);
  if (Array.isArray(manifest.rooms) && manifest.rooms.some((r) => r && r.storey !== undefined && r.storey !== 0)) return assembleStoreys(manifest, ctx, planStage(manifest), assembleStageScene);
  // a building's EXHIBITS (exhibits.js): its rooms planned once to stand its plinths, then laid with them; each piece
  // the plinth holds leaves as an itemRef, resolved where the store is (worlds/world-scene.js)
  // and its TANKS (aquarium.js): glass tanks of water in its rooms, their water handed on for the sea's animals
  // (marine/tank.js, resolved where the world is: worlds/world-scene.js)
  // and its PENS (zoo.js): a mesh fence round an enclosure in each room, its ground handed on for the land's animals
  if ((manifest.exhibits !== undefined || manifest.tanks !== undefined || manifest.pens !== undefined) && !manifest._exhibits) {
    const plan = planStage(manifest), L = manifest.exhibits !== undefined ? layExhibits(plan, manifest.exhibits) : null, T = manifest.tanks !== undefined ? layTanks(plan, manifest.tanks) : null, Z = manifest.pens !== undefined ? layPens(plan, manifest.pens) : null;
    const P = assembleStageScene({ ...manifest, _exhibits: true, ...(L || Z ? { props: [...(Array.isArray(manifest.props) ? manifest.props : []), ...(L?.props ?? []), ...(Z?.props ?? [])] } : {}) }, ctx);
    if (Z) { if (Z.walks.length) P.penWalks = Z.walks; P.pens = { wings: Z.wings, ...(Z.findings.length ? { findings: Z.findings } : {}) }; }
    if (L?.items.length) P.itemRefs = [...(P.itemRefs ?? []), ...L.items];
    if (L) P.exhibits = { wings: L.wings, ...(L.findings.length ? { findings: L.findings } : {}) };
    if (T) {
      P.faces = [...(P.faces ?? []), ...T.faces];
      P.colliders = [...(P.colliders ?? []), ...T.colliders];
      if (T.swims.length) P.tankSwims = T.swims;
      P.tanks = { wings: T.wings, ...(T.findings.length ? { findings: T.findings } : {}) };
    }
    return P;
  }
  const plan = planStage(manifest);
  const Bio = manifest.biocube !== undefined ? readBiocube(manifest.biocube) : null;
  const roomFauna = Bio?.fauna ? ((F) => (Object.keys(F).length > 1 ? F : null))(placeIndoorFauna(Bio.fauna, { rooms: plan.rooms, seed: Number.isFinite(manifest.seed) ? manifest.seed : 1 })) : null;
  const geom = buildStageGeometry(plan), { seats, drains } = geom;
  // a face with no tile (the portal's iron) carries its tint only
  const shell = geom.faces.map((f) => (f.texture === null ? (({ texture, textureLit, uv, ...g }) => g)(f) : f));
  // the kit's DRESSING (nave.js, plaza-dress.js): its own faces, blends over the shell, unbaked sheets, bake-only pools
  // the ends by which this map links to others, and the things a walker can take (doors.js): resolved first, since a
  // dressing reads the way in from them
  const ends = manifest.doors ? stageDoors(plan, geom, manifest.doors) : [], taken = manifest.items ? stageItems(plan, manifest.items) : null;
  const dress = !plan.kit.dress ? null : plan.kit.dress.id === 'delfino-plaza' ? plazaDress(plan, { ...geom, ends, water: !!manifest.water, works: waterWorks(manifest.water) }) : plan.kit.dress.id === 'research-lab' ? labDress(plan, { ...geom, ends, water: !!manifest.water }) : plan.kit.dress.id === 'crypt' || plan.kit.dress.id === 'catacomb' ? cryptDress(plan, geom) : plan.kit.dress.dressing === 'dungeon' ? dungeonDress(plan, geom) : naveDress(plan, geom);
  // live wind (`manifest.wind`): the dressing's hung cloth swings in the gust field on the page; its cards are cut into
  // a grid first, so they bend down their length and the bake lights each cell
  const Sw = manifest.wind && plan.kit.dress && plan.kit.dress.sway, windSpec = Sw ? resolveTerrainWind(manifest.wind) : null;
  const hung = (f) => windSpec && Sw.groups[f.group] && typeof f.texture === 'string' && f.texture.startsWith('card:');
  // the interceptors grow on what is built (interceptors.js): the large things they climb are the dressing's solid ones
  const grown = plan.intercept ? (() => {
    const b = dress && dress.anchors ? nodeBounds(dress.faces) : {};
    return intercept(plan, geom, dress && dress.anchors ? dress.anchors.filter((a) => a.solid && a.kind !== 'part').map((a) => ({ id: a.id, box: b[a.id] || a.box })) : [], plan.intercept);
  })() : [];
  // a storey's stairs keep clear of what its dressing stands about (storeys.js): nothing over a flight or by a hole
  const mid3 = (f) => [0, 1, 2].map((k) => f.corners.reduce((a, c) => a + c[k], 0) / f.corners.length);
  // (a thing of the dressing that stands in them goes whole, its parts with it)
  const gone = !dress || !plan.cuts || !dress.anchors ? new Set() : (() => { const b = nodeBounds(dress.faces);
    // (on a storey the walk does not end on, its set piece goes too: storeys.js)
    return new Set(dress.anchors.filter((a) => a.kind !== 'part' && (boxInStairs(plan.cuts, b[a.id] || a.box) || (plan.cuts.bare && a.kind === 'set-piece'))).map((a) => a.id)); })();
  const goneAnchor = (a) => !!plan.cuts && (gone.has(a.id) || gone.has(a.of) || (a.at && inStairs(plan.cuts, [a.at[0], a.at[1], 1])));
  const dressFaces = !dress ? [] : plan.cuts ? dress.faces.filter((f) => !(f.node && gone.has(f.node)) && !inStairs(plan.cuts, mid3(f))) : dress.faces;
  // (and the VESSELS its debris answer keeps, era/skandart-vessels.js: groups in a share of its bays, standing, tipped or
  // broken by the amount; each standing or tipped one a solid thing of its own, so a game that breaks objects breaks it)
  const skV = plan.skandart && plan.skandart.amount > 0 && plan.skandart.card.vessels
    ? skandartVessels(plan, skandartStamps(plan, geom).vessels, { amount: plan.skandart.amount, seed: Number.isFinite(manifest.seed) ? manifest.seed : 1, card: plan.skandart.card.vessels, read: ctx.formLit ? skandartRead(manifest.target !== undefined ? readTarget(manifest.target).screenPx : RESOLUTIONS[DEFAULT_TARGET.resolution]) : skandartRead() })
    : null;
  // (a room made a fighting pit, its plot's `pit`: its tiers, sand and braziers, lit with the room: era/pit.js)
  const pit = plan.plot && Object.values(plan.plot).some((R) => R && R.pit) ? pitOf(plan) : null;
  const carved = dress ? carveFaces(shell.filter((f) => !dress.cut(f)), dress.carve) : shell;
  const base0 = [...(pit ? pit.faces : []), ...(dress?.gradeWalls ? dress.gradeWalls(carved) : carved), ...sampleFaces(plan), ...stageRubble(plan, drains), ...dressFaces, ...grown, ...doorFaces(plan, ends), ...(taken ? taken.faces : []), ...(skV ? skV.faces : [])];
  const base = windSpec ? base0.flatMap((f) => (hung(f) ? splitCard(f, Sw.grid[0], Sw.grid[1]) : [f])) : base0;
  // the night's placed lights (plaza-night.js): lanterns, the basin's glow, lit windows, baked like the torches
  // a composed room's light plot (compose-plot.js): the shell's lamps the fill, a key over each room's focus
  const placed = resolveStageLights(plan, dress?.allowSeat ? seats.filter(dress.allowSeat) : seats), plotted = plan.compose && plan.lights === 'auto' ? plotLights(plan, placed) : null;
  const lights = plotLit(plan, [...(plotted ? plotted.lights : placed), ...(dress && dress.night ? dress.night.lights : []), ...(dress && dress.lights ? dress.lights : [])]);
  // live fire (`manifest.fire`): a dressing's braziers stand by its portal and light the room like the torches do
  const live = !!manifest.fire, Fk = live && plan.kit.dress && plan.kit.dress.fire, portalBay = (geom.bays || []).find((b) => b.portal);
  const braziers = [...(Fk && Fk.braziers && portalBay ? [-1, 1].map((sg) => {
    const Bz = Fk.braziers, u = (portalBay.u0 + portalBay.u1) / 2 + (sg * Bz.apart) / 2;
    return { at: P(onWall(portalBay.F, u, Bz.out, Bz.z)), n: portalBay.F.N, color: Bz.color, intensity: Bz.intensity, radius: Bz.radius, fixture: 'brazier', size: Bz.size };
  }) : []), ...(pit ? pit.braziers : [])];
  const key = plan.ref.light.key, daylight = plan.kit.sun && key;
  const sun = daylight ? (() => {
    const dir = sunDir(key.elevation, key.azimuth ?? 225), sk = plan.kit.sky;
    // a painted card stops the sun only where it is painted (an awning's stripes, washing, flowers)
    const isCard = (f) => typeof f.texture === 'string' && f.texture.startsWith('card:');
    return { dir, rgb: hexRgb(key.color), gain: sk.sunGain, bounce: sk.bounce, bounceGain: sk.bounceGain, ...(ctx.liveSun ? { share: true } : {}),
      shadow: (plan.shadows && plan.shadows.sun ? (fs, d, o) => makeSoftSunShadow(fs, d, plan.shadows.sun, o) : makeSunShadow)(base.filter((f) => !GLASS.has(f.group) && !(dress && dress.shadowSkip(f))), dir, dress ? { maskOf: (f) => (isCard(f) ? cardMask(f.texture) : null) } : {}) };
  })() : null;
  // (a room's wet floor, the form render's: a kit of rooms indoors, not a plaza under its own sun)
  const isRoomWet = !plan.kit.sun && !!ctx.formLit && !ctx.unshaded, WET_GROUPS = ['stage:floor', 'stage:gutter', 'stage:path', 'stage:wall', 'stage:plinth', 'stage:trim'];
  // (a room's daylight, the form render's: no shadow baked, every corner turned to it its share; the page's hour map)
  const liveDay = !daylight && plan.daylight && !!ctx.formLit && !ctx.unshaded ? { dir: sunDir(plan.daylight.elevation, plan.daylight.azimuth ?? 225), rgb: hexRgb(plan.daylight.color ?? '#fff1dc'),
    gain: 1, over: plan.daylight.gain ?? 1, bounce: [0.9, 0.86, 0.8], bounceGain: 0.15, share: true, live: true, shadow: () => 1 } : null;
  // the blends come after the sun: they lie on the faces they blend, and must not shade them
  // (under a live sun the painted patches under the windows give way: the sun lays its own)
  const baseD = liveDay ? base.filter((f) => f.group !== 'stage:sunpatch') : base;
  const raw0 = dress ? [...baseD, ...dress.blends(baseD)] : baseD;
  // a tone drains the colour before the bake: the light lands on greys, and the page colours the lit value
  const raw = plan.tone ? drainFaces(raw0, plan.tone) : raw0;
  const ambient = daylight ? hexRgb(plan.ref.light.ambient).map((v) => v * plan.kit.sky.fill) : ambientOf(plan.ref);
  // torch shadows (`shadows.torch`): each placed light and brazier tests what stands between it and a corner; the
  // occluders are what the sun's are, and a painted card stops nothing (its alpha is not tested from a point)
  const shadowed = (ls) => (plan.shadows && plan.shadows.torch !== 'off' && !ctx.unshaded ? (() => {
    const occ = base.filter((f) => !GLASS.has(f.group) && !(typeof f.texture === 'string' && f.texture.startsWith('card:')) && !(dress && dress.shadowSkip(f)));
    return ls.map((l) => ({ ...l, shadow: makePointShadow(occ, l.at, { soft: plan.shadows.torch === 'soft' ? 0.12 : 0, radius: l.radius }) }));
  })() : ls);
  const dirt = () => makeDirt(plan, lights, dress && dress.dirt ? { ...(manifest.grime !== undefined ? dirtAtGrime(manifest.grime) : {}), ...dress.dirt, ...(manifest.dirt || {}) } : manifest.grime !== undefined ? { ...dirtAtGrime(manifest.grime), ...(manifest.dirt || {}) } : manifest.dirt);
  // THE FORM RENDER INDOORS (a read in an era whose surface is form, gen-7: form/room-light.js): a room under no sun is
  // baked as a lightmap is, its colour and its light apart: every placed light, brazier and pool at the level its palette
  // asks for, each lamp's shadow tested whatever the recipe's `shadows.torch` (the page casts none: scene/channels/form.js),
  // its bounce in its own room. A toned room's palette is its ramps' (tone.js). A stage under a sun or a moon is baked
  // the same way with the sun beside its lamps, its shadow the paint bake's own test (an engine's handoff of one is
  // paint, as it was)
  const form = !!ctx.formLit && (ctx.unshaded ? ctx.handoff === true && !daylight : true);
  // (`daylight.alone`: the lamps off, the room lit by the day alone)
  const formLamps = form ? (liveDay && plan.daylight.alone ? [] : [...lights, ...braziers, ...(dress ? dress.pools : [])]) : null;
  const formTest = (ls) => {
    const occ = base.filter((f) => !GLASS.has(f.group) && !(typeof f.texture === 'string' && f.texture.startsWith('card:')) && !(dress && dress.shadowSkip(f)));
    return ls.map((l) => (l.fixture === 'pool' ? l : { ...l, shadow: makePointShadow(occ, l.at, { soft: plan.shadows && plan.shadows.torch === 'soft' ? 0.12 : 0, radius: l.radius }) }));
  };
  const tuner = form && plan.compose ? keyTuner(plan) : null;
  // DEBRIS (`skandart`, era/skandart.js): its clumps built once and the places they lie; a stamp is lit where it lies, so
  // the bake is asked for the light at the middle of each one's mass (and, in the form render, the base each matter takes)
  // (what is too small to be read is left out, era/laws.js 'too-small-to-read': read in the frame the render reads at,
  // the sixth generation's 640×448, or the form render's target's lines)
  const skLaid = plan.skandart && plan.skandart.amount > 0 ? skandartLay(plan, geom, form ? skandartRead(manifest.target !== undefined ? readTarget(manifest.target).screenPx : RESOLUTIONS[DEFAULT_TARGET.resolution]) : skandartRead()) : null;
  const formLit = form ? formLightFaces(raw, formTest(formLamps), ambient, dirt(), { roomOf: (p) => roomAt(plan, p),
    ...(plan.tone ? { tone: plan.tone } : {}), ...(plan.shade !== undefined ? { shade: plan.shade } : {}), ...(plan.plot ? { hued: true } : {}), ...(tuner ? { tune: tuner } : {}), ...(sun || liveDay ? { sun: sun || liveDay } : {}), ...(skLaid ? { probes: skLaid.probes, paints: skLaid.paints } : {}) }) : null;
  // (a room asked its shade: its air is lit as its shade is, the fog and the void darkened with it; any other, as written)
  const airDim = (hex) => (formLit && formLit.light.dim !== undefined && formLit.light.dim < 1 ? rgbHex(hexRgb(hex).map((v) => encodeSrgb(decodeSrgb(v) * formLit.light.dim))) : hex);
  // (the paint's lights, with their shadow tests where asked: the room's bake and its debris's are one light)
  const paintLs = ctx.unshaded || formLit ? null
    : (dress && dress.pools.length) || braziers.length ? [...shadowed([...lights, ...braziers]), ...(dress ? dress.pools : [])] : shadowed(lights);
  // (an engine handoff's room: its solved bases, the light apart, though the read is unshaded)
  const lit0 = ctx.unshaded && !formLit
    ? raw.map(({ tint, top, ...f }) => (tint ? { ...f, fill: rgbHex(tint) } : f))
    : formLit ? formLit.faces
      : bakeStageLight(raw, paintLs, ambient, dirt(), sun);
  if (plan.props?.some(it => it.finish === 'kit')) {
    for (const f of lit0) if (f.propGroup) {
      f.group = f.propGroup;
      delete f.propGroup;
    }
  }
  // (a duct is dark: what lies inside one keeps a share of the room's light, more by its hatches: vents.js shadeDucts)
  const lit = plan.vents && !(ctx.unshaded && !formLit) ? shadeDucts(lit0, plan.vents) : lit0;
  // (the debris's stamps, each lit where it lies: in the paint, the bake's own light at each probe, on a face of no colour)
  // (and the grime of the ground each lies on, the room's own: the gutter's wet, the unwalked floor's dark)
  // (what lies loose in a wet room is wet with it: the debris's heaps and the vessels join the room's wet surfaces,
  // each by its own group, so a fall on a wet floor is not dry on it)
  const looseGroups = () => (plan.wet && isRoomWet ? [...new Set([...(Array.isArray(skRepeats) ? skRepeats : []).map((c) => c.group), ...(skV ? skV.faces.map((f) => f.group) : [])].filter((g) => typeof g === 'string' && /^(skandart|break):/.test(g)))] : []);
  const skRepeats = skLaid ? (() => {
    const grime = dirt(), probe = (q) => ({ corners: [[q.at[0] - 0.05, q.at[1] - 0.05, q.at[2]], [q.at[0] + 0.05, q.at[1] - 0.05, q.at[2]], [q.at[0], q.at[1] + 0.05, q.at[2]]], normal: q.normal, group: q.group, tint: [1, 1, 1] });
    return skandartRepeats(skLaid, formLit ? { form: formLit, grime: skLaid.probes.map((q) => grime(probe(q), q.at)) }
      : paintLs ? { paintFills: bakeStageLight(skLaid.probes.map(probe), paintLs, ambient, (f, c) => grime(f, c).map((v) => 1 + (v - 1) * SKANDART.age), sun) } : {});
  })() : [];
  // live fire (`manifest.fire`, the fire channel): the torches go to the page as fires its bake already holds, so it
  // only flickers their light; the stage keeps their iron and leaves the flames to the channel
  const torches = lights.filter((l) => l.fixture === 'torch');
  // each torch its own node (anchors.js): an engine can snuff one by name
  // (in the form render a torch's flame is live, the cheap kind, scene/channels/flames.js: its two polygons give way to
  // it; under live fire the fire channel's own; for an engine, and in the sixth generation, the polygons as they were)
  const flamed = !live && form && !ctx.unshaded;
  const fixtures = torches.flatMap((l, i) => torchFaces(l, live, flamed, plan.kit.torch && plan.kit.torch.form ? plan.kit.torch.form : null).map((f) => ({ ...f, node: `torch-${i + 1}` })));
  const lampForm = plan.kit.torch && plan.kit.torch.form === 'lamp';
  const flames = flamed ? torches.map((l) => ({ at: [r5(l.at[0]), r5(l.at[1]), r5(l.at[2] - (lampForm ? 0.1 : 0.07))], w: lampForm ? LAMP_FLAME.w : TORCH_FLAME.w, h: lampForm ? LAMP_FLAME.h : TORCH_FLAME.h, color: hexRgb(l.color).map(r5) })) : [];
  const r0 = plan.rooms[0];
  // a SET (a room with open sides) is framed from its open corner, looking up into the far corner of the vault
  const setCam = r0.open.length ? (() => {
    const ox = r0.open.includes('+x') ? r0.x1 - 1.2 : r0.open.includes('-x') ? r0.x0 + 1.2 : (r0.x0 + r0.x1) / 2;
    const oy = r0.open.includes('-y') ? r0.y0 + 1.2 : r0.open.includes('+y') ? r0.y1 - 1.2 : (r0.y0 + r0.y1) / 2;
    const tx = ox > (r0.x0 + r0.x1) / 2 ? r0.x0 + 1 : r0.x1 - 1, ty = oy > (r0.y0 + r0.y1) / 2 ? r0.y0 + 3 : r0.y1 - 3;
    const lookZ = plan.kit.shell === 'plaza' ? 4.5 : r0.h * 0.75;
    return { name: 'set', worldFraming: { cameraPosition: [ox, oy, 1.7], lookAt: [tx, ty, lookZ], horizontalFov: 80, pictureCenter: [560, 390] } };
  })() : null;
  const look = plan.links[0] ? [(plan.links[0].lo + plan.links[0].hi) / 2, plan.links[0].at] : null;
  const lookAt = !look ? [(r0.x0 + r0.x1) / 2, r0.y1, 1.8]
    : plan.links[0].wall.endsWith('y') ? [look[0], look[1], 1.8] : [look[1], look[0], 1.8];
  const air = plan.ref.air;
  const windows = plotWindows(plan), shafts = windows.filter((w) => w.shaft).map((w) => w.shaft);
  const faces = [...(dress && dress.night ? lit.map(dress.night.relight) : lit), ...fixtures, ...(dress ? dress.after : []), ...windows.flatMap((w) => w.faces)];
  const Fk2 = plan.kit.dress && plan.kit.dress.decay && plan.kit.dress.decay.flicker;
  const flickerLamps = !plan.decay || !Fk2 ? [] : [
    ...geom.seats.filter((l) => l.flicker).map((l) => ({ at: l.at, radius: l.radius, share: Fk2.of, base: 1, mode: l.flicker.mode, seed: l.flicker.seed })),
    ...(geom.labs || []).flatMap((L) => (L.sparks || []).map((sp) => ({ at: sp.at, radius: sp.radius, share: Fk2.of, base: 0, mode: sp.mode, seed: sp.seed }))),
  ].slice(0, 8);
  // a card is alpha-tested, its greyscale twin under a tone too (`value:card:…`, tone.js)
  const cutouts = [...new Set(faces.filter((f) => typeof f.texture === 'string' && /^((value|shade):)?card:/.test(f.texture)).map((f) => f.texture))].sort();
  // ADDRESSABLE (anchors.js): the rooms, every named place and thing, and the hulls an engine walks against; a thing
  // whose faces carry its `node` takes its bounds from them (a part with no faces, a well's lid, is no anchor)
  const bounds = nodeBounds(faces);
  const anchors = [
    ...doorwayAnchors(plan),
    ...ends.map((e) => ({ id: e.id, kind: 'door', at: e.sill, N: e.N, to: e.to, ...(e.locked ? { locked: e.locked } : {}), trigger: e.trigger, spawn: e.spawn })),
    ...(taken ? taken.items.map((it) => ({ id: it.id, kind: 'item', at: it.at, r: it.r, node: `item:${it.id}`, box: { min: P([it.at[0] - 0.31, it.at[1] - 0.31, 0]), max: P([it.at[0] + 0.31, it.at[1] + 0.31, it.at[2] + 0.4]) }, solid: true })) : []),
    ...torches.map((l, i) => ({ id: `torch-${i + 1}`, kind: 'torch', at: l.at, N: P([l.n[0], l.n[1], 0]) })),
    ...(dress && dress.anchors ? (plan.cuts ? dress.anchors.filter((a) => !goneAnchor(a)) : dress.anchors) : []),
    ...(geom.propAnchors || []),
    ...(skV ? skV.anchors : []),
  ].filter((a) => a.kind !== 'part' || bounds[a.id])
    .map((a) => ({ id: a.id, kind: a.kind, room: a.room ?? roomAt(plan, a.at), ...a, ...(bounds[a.id] ? { box: bounds[a.id], node: a.id } : {}) }));
  // `ceilings: true` (a gameworld hero with the wall or the swinger): each room's ceiling a collider, unless open to the sky
  const colliders = stageColliders(plan, geom, anchors, { ceilings: manifest.ceilings === true && plan.kit.shell !== 'plaza' });
  // (a pit's tiers solid to walk into, its passages' sides walls: era/pit.js)
  if (pit) colliders.push(...pit.colliders);
  if (geom.conceptColliders) colliders.push(...geom.conceptColliders);
  // (a vent's front walls and lid: its lid over a body lying, under one standing)
  for (const d of plan.vents?.ducts ?? []) for (const s of d.segments) for (const b of s.parts) colliders.push({ min: b.min, max: b.max, of: `vent:${d.id}:${b.part}` });
  // a set's audience (stands.js, opt-in): tiers and people facing the open side, stamped as instanced repeats
  const stands = manifest.stands !== undefined ? standsRepeats(manifest.stands, manifest.rooms) : null;
  return {
    faces,
    ...(cutouts.length ? { cutouts } : {}),
    ...((stands && stands.repeats.length) || skRepeats.length ? { repeats: [...(stands ? stands.repeats : []), ...skRepeats] } : {}),
    // the page sends its textured geometry welded, its baked colour in 8 bits (scene-three.js `pack`): half the bytes
    pack: true,
    // the ends by which this map links to others, and its items (doors.js): only when the recipe names them
    ...(manifest.doors ? { doors: withoutBuild(ends) } : {}),
    ...(taken ? { items: taken.items } : {}),
    // the fires this map knows (the World route resolves `manifest.fire` against them: fire/fire.js resolveFire)
    ...(live ? { fireSources: [...torches.map((l) => ({ kind: 'torch', at: P([l.at[0], l.at[1], l.at[2] - 0.04]), ...(Fk && Fk.torch ? { size: Fk.torch } : {}), ...((plan.atmosphere && plan.atmosphere.flicker) || (plan.kit.dress && plan.kit.dress.flicker) ? { pace: (plan.atmosphere && plan.atmosphere.flicker) || plan.kit.dress.flicker } : {}), baked: true })),
      ...braziers.map((b) => ({ kind: 'brazier', at: b.at, size: b.size, baked: true }))] } : {}),
    lights: lights.map((l, i) => ({ name: `stage-light-${i}`, type: 'point', position: l.at, color: hexRgb(l.color), intensity: +(l.intensity * 40).toFixed(3), range: l.radius })),
    // the form render's light (form/room-light.js): the lamps the bake laid (placed lights, braziers, pools), each its solved
    // key, the ambient and the falloff, for the page to light the relief by; a toned room's void; only a room read in the
    // form render
    // the bay shell's readout (bay.js): what each room built (its roof, its walkways and their entries) and its laws
    // (a composed room's axes, mood, rooms' roles and what its plot reached: compose.js)
    ...(plan.compose ? { compose: { ...plan.compose, ...(plotted ? { plot: plotted.plot, report: composeReport(plan, formLit ? formLit.faces : null, { unreached: formLit?.light.unreached, plot: plotted.plot, tuned: tuner?.record }) } : {}) } } : {}),
    ...(geom.bayRooms ? { bay: { rooms: geom.bayRooms.map((R) => ({ id: R.r.id, roof: R.roof, surfaces: R.surfaces, walkways: R.walkways, ...(R.crane ? { crane: true } : {}) })), laws: bayLaws(geom.bayRooms, geom.faces, plan.kit) } } : {}),
    ...(formLit ? { form: { room: { ...(plan.shade !== undefined ? { figures: true } : {}), ...(floorLift(plan, raw) || {}), lights: [...readFormLight(formLamps, formLit.light.keys), ...(formLit.light.sun ? [{ at: formLit.light.sun.dir.map((v) => r5(v * 1e6)), key: formLit.light.sun.key, radius: 1e9, live: true }] : [])], ...(formLit.light.sun ? { sun: { ground: formLit.light.sun.ground, ...(liveDay ? { live: true } : {}) } } : {}), ...((formLit.light.sun && plan.samples) || (plan.wet && isRoomWet) ? { reflect: { env: { zenith: formLit.light.ambient.map((v) => r5(v * 0.3)), horizon: formLit.light.ambient.map((v) => r5(v * 0.7)), ground: formLit.light.ambient.map((v) => r5(v * 0.35)) }, ...(plan.wet && isRoomWet ? { wet: { ...plan.wet, pools: 0, rain: 0, seed: r5(((manifest.seed ?? 1) * 7.31) % 50), groups: [...WET_GROUPS, ...looseGroups()], damp: true } } : {}),   // (under a roof: no rain falls and no hollow fills; a spot may pool)
      surfaces: Object.fromEntries([
        ...(plan.props || []).filter(it => it.finish === 'steel').map(it => ['stage:prop:' + it.id, { rough: METAL_SAMPLES.steel.rough, metal: 1 }]),
        ...(plan.wet && isRoomWet ? [...WET_GROUPS, ...looseGroups()].map((g) => [g, { rough: 0.82 }]) : []), ...[...new Set((plan.samples || []).map((q) => q.of))].map((of) => [`stage:sample-${of}`, { rough: SAMPLES[of].rough, metal: SAMPLES[of].metal, ...(SAMPLES[of].clear ? { clear: SAMPLES[of].clear } : {}), ...(SAMPLES[of].film ? { film: SAMPLES[of].film } : {}) }])]),
      // (its pools, for what a footfall does in one: where each lies, its outline's own waves, how its liquid answers)
      pools: (plan.samples || []).map((q, i) => ({ q, i })).filter(({ q }) => SAMPLES[q.of].pool).map(({ q, i }) => ({ group: `stage:sample-${q.of}`, at: q.at, r: r5((q.size ?? 3) / 2), ph: [1, 2, 3].map((j) => r5(hash3(i, j, 4441) * 2 * Math.PI)),
        z: SAMPLES[q.of].thick, tint: SAMPLES[q.of].tint, ripple: SAMPLES[q.of].ripple, print: SAMPLES[q.of].print })),
      // (the room's capture, the form render's: from the middle of the first room at a standing eye, corrected to that room's box)
      probe: (({ x0, y0, x1, y1, h }) => ({ at: [r5((x0 + x1) / 2), r5((y0 + y1) / 2), r5(Math.min(h * 0.45, 1.7))], box: [[x0, y0, 0], [x1, y1, h]].map((c) => c.map(r5)) }))(plan.rooms[0]) } } : {}), ambient: formLit.light.ambient.map(r5), fall: ROOM_LIGHT.fall, ...(plan.tone ? { detail: plan.tone.detail, void: airDim(plan.tone.ramps[plan.tone.default][0]) } : {}) } } } : {}),
    cameras: [manifest.camera || setCam || { name: 'spawn', worldFraming: { cameraPosition: [plan.spawn[0], plan.spawn[1], 1.7], lookAt, horizontalFov: 75, pictureCenter: [560, 390] } }, ...(dress && dress.cameras ? dress.cameras : [])],
    viewBox: manifest.viewBox || { width: 1120, height: 780 },
    title: ctx.title || manifest.title || `mojulo stage · ${lookOfReference(plan.refId).replace('-', ' ')}`,
    bg: daylight ? rgbHex(air.dome.horizon.map((v) => v / 255)) : airDim(air.fog.color),
    haze: { color: airDim(air.fog.color), density: plan.atmosphere && plan.atmosphere.fog ? +(air.fog.density * plan.atmosphere.fog).toFixed(5) : air.fog.density },
    // a great window's light through the air (channels/shafts.js); none ⇒ no key
    ...(shafts.length ? { shafts } : {}),
    // dust hanging in the air (channels/motes.js), lit by the lights near it; about one mote per two cubic metres at full
    // a biocube's fauna under a roof (era/biocube-fauna.js placeIndoorFauna): the kinds that live indoors, along the
    // rooms' walls (channels/fauna.js); nothing grows under a roof, so its flora is not laid. None ⇒ no key
    ...(roomFauna ? { fauna: roomFauna } : {}),
    ...(plan.atmosphere && plan.atmosphere.dust > 0 ? { motes: {
      count: Math.min(3200, Math.round(plan.atmosphere.dust * 0.55 * plan.rooms.reduce((a, r) => a + (r.x1 - r.x0) * (r.y1 - r.y0) * r.h, 0))),
      boxes: plan.rooms.map((r) => [r.x0, r.y0, 0.2, r.x1, r.y1, r.h].map(r5)), lights: lights.slice(0, 48).map((l) => [...l.at, l.radius * 0.8].map(r5)),
      color: [1, 0.86, 0.64], size: 0.035, drift: 0.22 } } : {}),
    // the halo is a depth-tested camera-facing sprite: kept inside the torch's clearance from the wall, or the
    // pilasters around it slice it into bright wedges
    glow: { scale: 0.32, opacity: 0.8 },
    // an exterior gets the reference's painted sky dome; an interior declares itself one (engines keep their sun out)
    sky: plan.night ? nightSky(plan.night, air) : daylight ? { zenith: air.dome.zenith, horizon: air.dome.horizon, day: 1, stars: 0, seed: 1 } : { preset: 'interior' },
    // the dressing's weather: the cloud deck over the square, lit by the same sun (an overlay: exports carry none)
    // live water's falling streams (materials/jet.js), drawn on the page; exports carry the painted floor instead
    ...(dress && dress.jets && dress.jets.length ? { jets: normalizeJets(dress.jets) } : {}),
    // (a fountain run as a circuit, materials/hydraulics.js: the mist where its water lands, the air solved round it)
    ...(dress && dress.hydraulics ? { hydraulics: dress.hydraulics } : {}),
    ...(flames.length ? { flames } : {}),
    // at night the falling water is seen in the basin's glow and the moon, not the sun (scene/channels/jet.js `lit`)
    ...(plan.night && plan.night.jets && dress && dress.jets && dress.jets.length ? { jetLight: plan.night.jets } : {}),
    ...(dress && dress.jetLight && dress.jets && dress.jets.length ? { jetLight: dress.jetLight } : {}),
    // a decayed lab's dying lamps, flickered on the page (scene/channels/stage-flicker.js): baked on and stuttering, or
    // baked off and sparking
    ...(flickerLamps.length ? { flicker: { lamps: flickerLamps } } : {}),
    // live wind's hung cloth (scene/channels/stage-sway.js): indoors the wind is the draught through the doors
    ...(windSpec ? { sway: { wind: { speed: +(windSpec.speed * (Sw.draught ?? 1)).toFixed(4), dir: (windSpec.dir * Math.PI) / 180, gust: windSpec.gust, scale: windSpec.scale, evolve: windSpec.evolve,
      veer: (windSpec.veer * Math.PI) / 180, seed: windSpec.seed, z0: Sw.z0 }, groups: Sw.groups } } : {}),
    ...(dress && dress.clouds && sun ? { effects: [composeCloudDeck([], { up: 'z', ...dress.clouds, sun: sun.dir })] } : {}),
    rooms: stageRooms(plan), anchors, colliders,
    // the vents (vents.js): the ducts as the book draws them, their insides the page's crawl spaces (veil.js `under`)
    // the glass and the mesh (barrier.js): a body is held out of them, a gaze goes through; the windows' panes and the
    // see-through pieces' boxes (compose-dress.js PIECES `see`)
    ...(() => { const B = [...(plan.windows?.barriers ?? []), ...anchors.filter((a) => a.see && a.box).map((a) => ({ min: [a.box.min[0], a.box.min[1], a.box.min[2]], max: a.box.max, kind: 'mesh', of: a.id }))]; return B.length ? { barriers: B } : {}; })(),
    ...(plan.windows ? { windows: plan.windows.windows } : {}),
    // the screens the page streams (compose-dress.js `screen` parts; scene/channels/screens.js)
    ...(geom.screens ? { screens: { screens: geom.screens } } : {}),
    ...(plan.vents ? { vents: plan.vents.ducts.map((d) => ({ id: d.id, rooms: d.rooms, segments: d.segments.map((s) => ({ room: s.room, strip: s.strip, hatch: s.hatch })) })), veils: plan.vents.unders } : {}),
    // the program the rooms were laid from (programs.js): its use, way in, goal, language and findings
    ...(manifest._program ? { program: manifest._program } : {}),
    // the condition the room was asked in (condition.js): its step, the dials it set, what the kit could not answer
    ...(plan.condition ? { condition: plan.condition } : {}),
    // how weathered it was asked to be (weathering.js): the scale, its causes, and the dials they set
    ...(plan.weathering ? { weathering: plan.weathering } : {}),
    // its debris (skandart.js): how much, whose answer (the recipe's, the kit's card, or what its materials shed) and what
    ...(plan.skandart ? { skandart: { amount: plan.skandart.amount, from: plan.skandart.from, causes: SKANDART_CAUSES.filter((c) => plan.skandart.card[c]), ...(plan.skandart.card.derived ? { derived: plan.skandart.card.derived } : {}), ...(skV ? { vessels: { ...skV.readout, laws: skV.laws.filter((r) => !r.ok).map((r) => r.what) } } : {}) } } : {}),
    ...(plan.tone && !form ? { tone: tonePageSpec(plan.tone, exposureOf(lit, plan.tone)) } : {}),
    walk: manifest.walk === false ? false
      : { speed: 7, spawn: plan.spawn, minEye: 1.7, gravity: 22, radius: 0.4, ...(manifest.walk && typeof manifest.walk === 'object' ? manifest.walk : {}) },
  };
}
