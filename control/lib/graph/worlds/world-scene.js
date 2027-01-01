import {directed} from '../broadcast/production.js';
/**
 * world-scene — the single kind → `assemble*Scene` dispatch seam.
 *
 * A stored sketch manifest is a tiny RECIPE; the full traversable-World geometry is
 * regenerated deterministically by the per-kind assembler. Both the live World route
 * (/api/sketches/[ref]/world → emitThreeWorld) and the .glb export route
 * (/api/sketches/[ref]/model.glb → facesToGlb) resolve the SAME payload here, so the
 * downloadable mesh always matches the rendered World.
 *
 * Per-kind knowledge (assembler, default title, calling convention, walk/fog capability)
 * lives in ONE place: the WORLD_KINDS registry (world-kinds.js) — adding a new world kind
 * is one table row there, and keeps both surfaces in sync. This file owns what is generic
 * across kinds: context normalization, the registry lookup + room fallback, and the opt-in
 * channel layering (ao / repeats / motion / signage / physics / controllable / events /
 * walk / fog / audio) below.
 *
 * `resolveWorldScene` returns `{ payload, kind }` where `payload` is null for any kind
 * with no traversable form (the caller then points the user back at /scene or /svg).
 */

import { wornSkin } from '../gameworld/hero-wardrobe.js';
import { readScreen, screenPayload, screenFrame } from '@/lib/graph/game/screen';
import { readRunner } from '@/lib/graph/worlds/controllable/runner';
import { readRoll, rolledIds, pickupsOf } from '@/lib/graph/game/roll';
import { readTempo } from '@/lib/graph/worlds/controllable/world-clock';
import { readKeying } from '@/lib/graph/worlds/controllable/keying';
import { readGrade } from '@/lib/graph/scene/channels/grade';
import { readDegree, breakablesOf, piecesOf } from '@/lib/graph/playscape/destruct/breakability';
import { skandartLoose, landLoose } from '@/lib/graph/era/skandart';
import { standBlocks } from '@/lib/graph/playscape/terrain';
import { readMatterSpec, readTool, readScarsSpec, loadAudit } from '@/lib/graph/rupa/index.js';
import { readPanels } from '@/lib/graph/rupa/panels.js';
import { shellBlocks } from '@/lib/graph/rupa/shell-blocks.js';
import { physicsWind } from '@/lib/graph/rupa/one-wind.js';
import { treeBlocks } from '@/lib/graph/rupa/tree-blocks.js';
import { fleetPayload } from '@/lib/graph/fleet/build.js';
import { groundGrid, waterBodies } from '@/lib/graph/rupa/ground-grid.js';
import { groundOfShares } from '@/lib/graph/rupa/look-matter.js';
import { manifestGarment } from '@/lib/graph/polygonizer/figure-outfit';
import { resolveMotionMovers } from '@/lib/graph/worlds/motion-vocabulary';
import { resolveSignage } from '@/lib/signage-chrome';
import { resolveSceneLighting } from '@/lib/graph/scene/scene-css3d';
import { composeVolumeFog } from '@/lib/graph/effects/effects-fog';
import { composeCloudDeck } from '@/lib/graph/effects/effects-clouds';
import { resolveWorldAudio } from '@/lib/graph/beats/beats-world';
import { composeLandscapeRaymarch } from '@/lib/graph/landscape/painted-landscape-raymarch';
import { renderFigureWorldFrames } from '@/lib/graph/polygonizer/figure-render';
import { WORLD_KINDS, ROOM_FALLBACK, playsBodyOffsets, resolveWrapTextures } from '@/lib/graph/worlds/world-kinds';
import { bookWorldKind } from '@/lib/graph/views/recipe-book/registry';
import { ensureBookLoaded } from '@/lib/graph/views/recipe-book/loader';
import { collectFaceTextures } from '@/lib/graph/landscape/surface-textures';
import { formRoomMaps, ROOM_MAPS } from '@/lib/graph/form/room-form';
import { readFinish } from '@/lib/graph/scene/page-light';
import { townReflect } from '@/lib/graph/form/town-gloss';
import { solveHydraulics, mistAir, hydraulicsFaces } from '@/lib/graph/materials/hydraulics';
import { normalizeJets } from '@/lib/graph/materials/jet';
import { resamplePlans, firstReading } from '@/lib/graph/matte-paint/detail';
import { ensureExactKernel } from '@/lib/graph/polygonizer/field-exact';
import { resolveFaceMaterials, weatherRigParts } from '@/lib/graph/materials/procedural-material';
import { automaticHouse } from '../scene/house-defaults.js';
import { readVexar } from '../scene/vexar-recipe.js';
import { depictBakedWorld } from '../scene/vexar-baked.js';
import { worldHouseLight } from '../scene/house-world.js';
import { FLAT_LIGHT, resolveToon } from '@/lib/graph/polygonizer/vexar';
import { resolveLookSpec, applyLook } from '@/lib/graph/era/look';
import { synthesizeLevel, mergeEventManifests, deriveLevelPlayer } from '@/lib/graph/game/level-synth';
import { lowerEventsProgram } from '@/lib/graph/game/events-program.js';
import { lowerPlay } from '@/lib/graph/playscape/ui/direction';
import { readWeather } from '@/lib/graph/weather/weather';
// a clock's four seasons, by climate (weather/weather.js CLIMATES)
const SEASON_CLIMATES = ['spring-blossom', 'temperate', 'autumn', 'alpine'];
import { airCard } from '@/lib/graph/era/air';
import { cubeMotesInput } from '@/lib/graph/era/cube-air';
import { sceneCubeReader, geocubeContrastOf, geocubeRegisterOf, geocubeStructures, geocubeEraOf, geocubeMatterOf, geocubeTownMatterOf, geocubeWindOf, geocubeAirOf, geocubeGlowFinishOf, geocubeCalmOf, readGeocube } from '@/lib/graph/era/geocube';
import { lowerWaterworks, liveBodies } from '@/lib/graph/era/water-live';
import { readBiocube } from '@/lib/graph/era/biocube';
import { readHour } from '@/lib/graph/era/geocube-hours';
import { landRead, formPayload, DRESS_DEFAULT, ROAD_PEBBLES, GRASS_CARDS, TOWN_FLORA } from '@/lib/graph/form/land-read';
import { readInterior, interiorLights, interiorPayload } from '@/lib/graph/form/interior-light';
// (a lean ground, a geocube's `parallax: false`: no detail marched or displaced, its cliffs plain faces (no relief), and
// a third of its scree's stones stood up; `parallax: 'cliffs'` the same ground with its rock kept: the fractured plates
// over the rock (the blocks a gorge's wall reads by, at every distance), the rock's own march near the eye
// (channels/form-land.js), and its cliffs' relief, each steep triangle cut LEAN_CUT x LEAN_CUT for it, not the full
// cut's 6 x 6, a quarter of its triangles)
const LEAN_STONES = 0.33, LEAN_CUT = 3;
import { readWetness, wetOfWeather } from '@/lib/graph/era/wetness';
// (the margin round a land's buildings their shadow map reaches: what stands by them and shades them, metres)
const BUILT_SHADE = 12;
import { GLASS_GROUPS } from '@/lib/graph/era/bay-glass';
import { floraRead, floraBox, viewHeld, FLORA_HIDES, leafPilesRead } from '@/lib/graph/form/flora-read';
import { snowBase, readSnow } from '@/lib/graph/era/snow';
import { readDrifts } from '@/lib/graph/form/grass-drifts';
import { readTallGrass, veilsOf } from '@/lib/graph/form/tall-grass';
import { tagCreaseRoles } from '@/lib/graph/scene/crease-roles';
import { readCreases } from '@/lib/graph/scene/channels/creases';
import { readCone } from '@/lib/graph/scene/channels/view-cone';
import { readAtmosphere, atmosphereInput, roomAirColour } from '@/lib/graph/scene/channels/atmosphere';
import { readSea, seaInput } from '@/lib/graph/scene/channels/sea';
import { readMarine } from '@/lib/graph/marine/roster';
import { seabedGrid, placeMarine } from '@/lib/graph/marine/place';
import { marineInput } from '@/lib/graph/scene/channels/marine';
import { castMarine, placeMarineFauna } from '@/lib/graph/marine/fauna';
import { marineLength, marineFigure, lowerMarineFauna } from '@/lib/graph/worlds/marine-fauna';
import { readClouds, CLOUDS_OF_WEATHER } from '@/lib/graph/matte-paint/sky';
import { wantsSunShare, readOcclusion, liveLightDefaults } from '@/lib/graph/scene/live-light';
import { readEra, ERAS } from '@/lib/graph/era/eras';
import { seedOfRef } from '@/lib/graph/beats/field-cue';
import { normalizeHud, validateHudStyle, titleThemeFor } from '@/lib/graph/game/hud-widgets';
import { hasTitleWords, localizeHudRows, readTitleLocale } from '@/lib/graph/game/title-words';
import { carveTitles } from '@/lib/graph/game/title-carve';
import { lowerGlyphBodies } from '@/lib/graph/game/glyph-forms';
import { lowerFaunaUnits } from '@/lib/graph/worlds/fauna-units';
import { declaredUnits, metersPerUnitFor } from '@/lib/graph/scene/world-units';
import { optionalPackModule } from '@/lib/graph/content-pack';
import { wieldsFigure, armHeld, FIST } from '@/lib/graph/worlds/held-strike';
import { readPixelLook, isPixelLens } from '@/lib/graph/scene/pixel-lens';

// a lifted piece's name, said on the page ("lift the couch"): its kind's word, from its id's last part (`living/+y/sofa-2`)
const heaveName = (id, a) => String(a?.piece ?? id.split('/').pop() ?? id).replace(/@\d+/g, '').replace(/-\d+$/, '').replace(/-/g, ' ');

export { resolveWrapTextures };

// Spatial ("moved through") kinds get first-person traverse on by default; the object-study /
// orbit-only kinds (workbench, vehicle-instance, planetary) are intentionally absent. Derived
// from the registry's per-kind `walk` flags (+ the room fallback), so the /world route's
// `payload.walk || WALK_KINDS.has(kind)` semantics are untouched by the registry refactor.
export const WALK_KINDS = new Set([
  ...Object.keys(WORLD_KINDS).filter((k) => WORLD_KINDS[k].walk),
  ...(ROOM_FALLBACK.walk ? ['room'] : []),
]);

// ── prelit posMap LRU (CACHE, not persistence — same discipline as unit-rig's RIG_CACHE) ──────
// A prelit figure's position→colour map is a pure read of its bound GLB (append-only slot, so
// the path names the content). One entry per bound suit; the arena fleet is 7, so 16 is roomy.
// Loader fns arrive as arguments (they're lazy-imported at the one call site).
const POSMAP_CACHE = new Map();
const POSMAP_CACHE_MAX = 16;
// (a glyph map's far range's own haze over the form's far land, level/far-range.js: a share of the page's fog, and the
// sky's air over its nearest ring to its farthest)
const MAP_HAZE = Object.freeze({ fog: 0.3, air: Object.freeze([0.08, 0.42]) });
function posMapFor(path, readBoundMeshFaces, buildPosMap) {
  let m = POSMAP_CACHE.get(path);
  if (m) { POSMAP_CACHE.delete(path); POSMAP_CACHE.set(path, m); return m; }   // LRU touch
  m = buildPosMap(readBoundMeshFaces(path));
  POSMAP_CACHE.set(path, m);
  if (POSMAP_CACHE.size > POSMAP_CACHE_MAX) POSMAP_CACHE.delete(POSMAP_CACHE.keys().next().value);
  return m;
}

/**
 * resolveWorldScene(sketch) → { payload, kind }
 *
 * Regenerates the traversable-World payload for a stored sketch via its per-kind
 * assembler. `payload` is null when the kind has no World form (the assembleRoomScene
 * fallback returns null for any non-room manifest). Async because the workbench path
 * resolves label-wrap textures (which may render referenced sketches to SVG).
 * `paint: true` (an engine or file export): a read in the form render keeps its surfaces as paint, since the export
 * carries no live light to draw the form render's material by (form/room-form.js).
 */
/** A hero's FACE under the runtime's state names (`clips` each state's clip, `own` the hero's clips by their names): a
 * state's facial track its clip's, the ambient blink over a state whose clip it played over or that has no track of
 * its own (a library's clip); a line's talking take (talk:<scene>:<beat>) kept under its own name. */
export function stateFace(face, own, clips) {
  const of = Object.fromEntries(Object.keys(clips).map((st) => [st, Object.keys(own).find((c) => own[c] === clips[st]) ?? null]));
  const tracks = {}, over = new Set(face.ambientOver || []);
  for (const [st, c] of Object.entries(of)) if (c && face.tracks[c]) tracks[st] = face.tracks[c];
  // (a line the hero says keeps its face's take under its own clip: playscape/ui/talk-lines.js, played by the page while
  // the scene's take names it)
  for (const k of Object.keys(face.tracks)) if (k.indexOf('talk:') === 0) tracks[k] = face.tracks[k];
  return { ...face, tracks, ambientOver: Object.keys(clips).filter((st) => !of[st] || !tracks[st] || over.has(of[st])) };
}
/** a body destroyed when it goes down (its `vanish.die` a dismantle, a cleave or a destroy: gameworld/vanish.js), or one
 * that sheds a mode (its `modes`): the page's wreck plays both */
// (a body destroyed in its going, a body with modes, or a summons whose strings may be cut: worlds/controllable/summon.js)
// the battle acts a figure's `moves` may name (egocube/moves.js battleMovesOf, a foe's foeBattleMovesOf, a beast's
// beastMovesOf), kept as names for the page's acts
const BATTLE_ACT_STATES = new Set(['strike', 'strike2', 'strike3', 'channel', 'cast', 'use', 'hurt', 'hurt2', 'hurt3', 'ready', 'win', 'roar']);
// (the blow's window a battle's held swing is baked to land in, a share of its length)
const BATTLE_SWING_CONTACT = Object.freeze([0.45, 0.6]);
const wrecks = (e) => !!(e && e.body && ((e.body.vanish && ['dismantle', 'cleave', 'destroy'].includes(e.body.vanish.die)) || (Array.isArray(e.body.modes) && e.body.modes.length > 1) || (e.rule && e.rule.summoned && e.rule.summoned.bound)));

/** A hero (or a mascot) as a figure-rig body: the layered kind's packed rig, its clips renamed for the runtime's states. */
/** A world's `seats`, checked against its entities: the bodies seats 2 to 4 take (pilotable, not the pilot, each once),
 * how many may sit (2 to 4, at most one more than the bodies), how they join (drop-in or lobby), what an empty seat's body
 * does (its AI, or held still), the height below which a seated body is brought back, and the lives its falls cost (each
 * seat's own, or one count shared). Throws, teaching. */
export function readSeats(seats, entities, pilot = null) {
  const bad = (m) => new Error(`seats${m}: seats is { bodies: [entity id, …], max?: 2-4, join?: 'drop-in' | 'lobby', drop?: 'ai' | 'pause', floor?: number, lives?: 1-99, pool?: 'own' | 'shared', contest?: 'versus' | 'free-for-all' | 'teams', downs?: 'level', crew?: { <seat>: { body: the pilot, as: 'gunner' } }, frame?: 'split', turns?: { seconds? } }, the bodies seats 2 to 4 take`);
  if (!seats || typeof seats !== 'object' || Array.isArray(seats)) throw bad('');
  for (const k of Object.keys(seats)) if (!['bodies', 'max', 'join', 'drop', 'floor', 'lives', 'pool', 'contest', 'downs', 'crew', 'frame', 'turns'].includes(k)) throw bad(`.${k} is not a seats key`);
  const list = Array.isArray(entities) ? entities : [], first = pilot ?? list.find((e) => e && e.pilotable)?.id;
  // (crew: a seat that works the pilot's gun, a gunner, with no body of its own: seats.crew { 2: { body, as: 'gunner' } })
  const crew = seats.crew === undefined ? null : seats.crew;
  if (crew !== null && (typeof crew !== 'object' || Array.isArray(crew))) throw bad('.crew is { <seat 2-4>: { body, as: \'gunner\' } }');
  const crewN = crew ? Object.keys(crew).length : 0;
  // (turns: the seats taking turns at the pilot's body, no bodies of their own: seats.turns { seconds? })
  const turns = seats.turns === undefined ? null : seats.turns;
  if (turns !== null && (typeof turns !== 'object' || Array.isArray(turns) || (turns.seconds !== undefined && !(Number.isFinite(turns.seconds) && turns.seconds > 0)))) throw bad('.turns is { seconds? }: the seats take turns at the pilot, a fall or the clock passing the turn');
  if (!Array.isArray(seats.bodies) || (!seats.bodies.length && !crewN && !turns) || seats.bodies.length + crewN > 3) throw bad('.bodies names one to three bodies (none, with a crew or turns)');
  seats.bodies.forEach((id, i) => {
    const e = list.find((x) => x && x.id === id);
    if (!e || !e.pilotable) throw bad(`.bodies[${i}] '${id}' is not a pilotable entity of this world`);
    if (id === first) throw bad(`.bodies[${i}] '${id}' is the pilot, seat 1's body`);
    if (seats.bodies.indexOf(id) !== i) throw bad(`.bodies[${i}] '${id}' appears twice`);
  });
  if (crew) for (const k of Object.keys(crew)) {
    const c = crew[k], n = Number(k);
    if (!Number.isInteger(n) || n < 2 || n > 4 || !c || c.as !== 'gunner' || c.body !== first) throw bad(`.crew['${k}'] is { body: '${first}', as: 'gunner' }: seat 2 to 4 working the pilot's gun`);
  }
  const all = turns ? 4 : seats.bodies.length + crewN + 1, max = seats.max ?? (turns ? 2 : all);
  if (!Number.isInteger(max) || max < 2 || max > all) throw bad(`.max is 2 to ${all} (one more than the bodies and the crew)`);
  if (seats.join !== undefined && !['drop-in', 'lobby'].includes(seats.join)) throw bad('.join is drop-in or lobby');
  if (seats.drop !== undefined && !['ai', 'pause'].includes(seats.drop)) throw bad('.drop is ai or pause');
  if (seats.floor !== undefined && !Number.isFinite(seats.floor)) throw bad('.floor is a height in metres');
  if (seats.lives !== undefined && !(Number.isInteger(seats.lives) && seats.lives >= 1 && seats.lives <= 99)) throw bad('.lives is a whole count, 1 to 99: the falls a seat (or the seats together) may take');
  if (seats.pool !== undefined && !['own', 'shared'].includes(seats.pool)) throw bad('.pool is own (each seat its lives) or shared (one count for all)');
  if (seats.pool !== undefined && seats.lives === undefined) throw bad('.pool shares or splits lives: give lives');
  if (seats.contest !== undefined && !['versus', 'free-for-all', 'teams'].includes(seats.contest)) throw bad('.contest is versus, free-for-all or teams (the seats against each other; absent, co-op)');
  if (seats.frame !== undefined && seats.frame !== 'split') throw bad('.frame is split (a view a seat; absent, one shared screen)');
  if (seats.downs !== undefined && seats.downs !== 'level') throw bad('.downs is level (the level\'s mechanics bring a downed seat back, a match\'s frags)');
  return { bodies: seats.bodies.slice(), max, ...(seats.join ? { join: seats.join } : {}), ...(seats.drop ? { drop: seats.drop } : {}), ...(seats.floor !== undefined ? { floor: seats.floor } : {}), ...(seats.lives !== undefined ? { lives: seats.lives, pool: seats.pool ?? 'own' } : {}), ...(seats.contest ? { contest: seats.contest } : {}), ...(seats.downs ? { downs: seats.downs } : {}), ...(crew ? { crew: JSON.parse(JSON.stringify(crew)) } : {}), ...(seats.frame ? { frame: seats.frame } : {}), ...(turns ? { turns: JSON.parse(JSON.stringify(turns)) } : {}) };
}

/** the moves a figure bakes its own clips for (hero-swing-body.js moveClip, strikeMoveClip, aimClip), and the fighting stances: those
 * of the weapons that show this figure (`r.weapons`' figure: the drawn hero the blade's, the sheathed one the fist's; a
 * lone `moveset` the drawn hero's) */
function movesOf(rule, name) {
  const Ws = Array.isArray(rule.weapons) && rule.weapons.length ? rule.weapons : [{ figure: 'drawn', moveset: rule.moveset }];
  const C = rule.combat || {}, sheathed = !!C.sheathed && name === C.sheathed && name !== C.drawn;
  // (a weapon HELD as its own item shows its own hero, `combat.held`: that hero bakes its moves, and the others never do)
  const H = C.held || {}, heldBy = (W) => (W.held && H[W.id]) || null, own = Object.values(H).includes(name);
  const mine = own ? Ws.filter((W) => heldBy(W) === name) : Ws.filter((W) => !heldBy(W) && (W.figure === 'sheathed') === sheathed);
  const moves = mine.flatMap((W) => Object.values(W.moveset.moves).filter((m) => m.clip).map((m) => ({ clip: m.clip, ...(m.swing ? { swing: m.swing } : { strike: m.strike }), ...(m.travel ? { travel: m.travel } : {}), ...(m.contact ? { contact: m.contact } : {}), ...(m.air ? { air: true } : {}), ...(m.plant ? { plant: m.plant } : {}) })));
  const readies = mine.map((W) => { const first = Object.values(W.moveset.moves)[0]; return { clip: W.moveset.ready ?? 'mv_ready', ...(first && first.strike ? { strike: first.strike } : {}) }; });
  // (the sidearms' aims, on every figure the hero shows: a sidearm is held on the sheathed hero, the blade on its back)
  const aims = [...new Map([...Ws.filter((W) => W.sidearm && W.sidearm.aim).map((W) => [W.sidearm.aim, { clip: W.sidearm.aim, pose: W.sidearm.pose, hand: W.sidearm.hand }]),
    // (and each weapon's guard: its pose while the guard is up, combat-melee.js stepGuard)
    ...Ws.filter((W) => W.guard && W.guard.clip).map((W) => [W.guard.clip, { clip: W.guard.clip, pose: W.guard.pose }])]).values()];
  // (and the arsenal's sword art: how the blades are swung, hero-swing-body.js SWING_STYLES)
  const art = mine.map((W) => W.moveset.art).find(Boolean);
  // (and the off arm held still on the move, a weapon's `offhand`: hero-swing-body.js offhandClip)
  const offhand = mine.map((W) => W.moveset.offhand).find(Boolean);
  return { moves, readies, ...(aims.length ? { aims } : {}), ...(art ? { art } : {}), ...(offhand ? { offhand } : {}) };
}
/** A rig figure's drawn bounds at its own scale (its parts' rest corners, z up): { h, ext } (its height, its longest
 * extent across the ground), or null for a figure with no packed corners. */
function rigBounds(fig) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const q of (fig && fig.parts) || []) {
    if (!q || typeof q.pos !== 'string') continue;
    const B = Buffer.from(q.pos, 'base64'), P = new Float32Array(B.buffer, B.byteOffset, B.length >> 2);
    for (let i = 0; i + 2 < P.length; i += 3) for (let k = 0; k < 3; k++) { if (P[i + k] < lo[k]) lo[k] = P[i + k]; if (P[i + k] > hi[k]) hi[k] = P[i + k]; }
  }
  return lo[2] === Infinity ? null : { h: hi[2] - lo[2], ext: Math.max(hi[0] - lo[0], hi[1] - lo[1]) };
}
/** A cel body: the character light baked lit and in shade (no highlight, so neither bake splits a face and both carry the
 * same corners); the lit bake's scene with each part's shade tones as `colS`, its face's corners as `faceM` (a third bake,
 * the face's groups marked), and the body's `toon` set, or null when the two bakes do not line up. */
// (a face's palette groups, and the marker its third bake paints them: a colour no palette names)
const CEL_FACE_GROUPS = /^(Skin|Sclera|Iris|Pupil|Mouth|Lip|Brow|Lash|Ink|Teeth|Tongue|Blush|Eye)/;
const CEL_FACE_MARK = '#ff00fe';
// (and a boss's SIGNAL, its eyes and its glow, gameworld/bosses.js: a fourth bake marks it, `sigM`, so the page lights it
// by its tell, worlds/controllable/tell.js; a body with no signal group bakes no fourth)
const CEL_SIGNAL_GROUPS = /^Signal/;
// (and GALAXY GEAR, a run and gun hero's earned armour, armor/toy.js `gear`: a fifth bake marks it, `galM`, so the page
// draws it dark with stars inside and a light rim, index.js CEL_GALAXY)
const CEL_GALAXY_GROUPS = /^Galaxy/;
/** metres of a heel and a sole past the ankle bone (and of a palm past the wrist): what of the wall slide's foot meets the wall */
const WALL_HEEL = 0.05;
async function celBody(manifest, ctx, jumps = null) {
  const { expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
  const groups = Object.keys(expandLayeredManifest(manifest).recipe?.palette ?? {});
  if (!groups.length) return null;
  // (each bake regenerates the hero from its record: the jumps its takes play, heroFigure's `jumps`, carried onto it, a
  // jump it already moves by its own)
  const withJumps = (E) => (jumps && E.recipe ? { ...E, recipe: { ...E.recipe, locomotion: { ...jumps, ...(E.recipe.locomotion || {}) } } } : E);
  const stepped = (t) => withJumps(expandLayeredManifest({ ...manifest, toon: { ...(manifest.toon ?? {}), light: { threshold: t, thresholds: Object.fromEntries(groups.map((g) => [g, t])), highlight: false } } }));
  // (the step at the ends of N·L's range, the most the light allows (vexar.js toonLightErrors: [-1, 1]): at -1 every group
  // lit, at 1 every group in shade; past them the light is refused and the default stands, both bakes the same)
  // (and a third, lit, its FACE's groups painted a marker: each corner whose colour that changes is the face's, so a charge
  // lights the helmet and the body and only edges the face, index.js uToonCharge)
  const faceGroups = groups.filter((g) => CEL_FACE_GROUPS.test(g));
  const markOf = (gs) => () => { const E = stepped(-1); return gs.length ? { ...E, recipe: { ...E.recipe, palette: { ...E.recipe.palette, ...Object.fromEntries(gs.map((g) => [g, CEL_FACE_MARK])) } } } : null; };
  const marked = markOf(faceGroups), sigGroups = groups.filter((g) => CEL_SIGNAL_GROUPS.test(g)), galGroups = groups.filter((g) => CEL_GALAXY_GROUPS.test(g));
  const [L, S, F, Sg, Gx] = await Promise.all([stepped(-1), stepped(1), marked(), markOf(sigGroups)(), markOf(galGroups)()].map((m) => (m ? WORLD_KINDS.layered.resolve(m, ctx) : null)));
  const A = L?.figures?.body, B = S?.figures?.body, Fb = F?.figures?.body, Sb = Sg?.figures?.body, Gb = Gx?.figures?.body;
  if (!A?.parts || !B?.parts || A.parts.length !== B.parts.length) return null;
  // (each part whose two bakes carry the same corners steps between them; one that does not (a piece the light splits
  // its own way) keeps its lit bake; two bakes of one tone are no cel, the light was not stepped)
  const lines = (p, q) => !!p && !!q && p.pos === q.pos && typeof p.col === 'string' && typeof q.col === 'string';
  const faceOf = (p, i, M = Fb) => {
    const q = M?.parts?.[i];
    if (!lines(p, q) || p.col === q.col) return null;
    const a = Buffer.from(p.col, 'base64'), b = Buffer.from(q.col, 'base64'), m = Buffer.alloc(a.length / 3);
    for (let v = 0; v < m.length; v++) m[v] = a[v * 3] !== b[v * 3] || a[v * 3 + 1] !== b[v * 3 + 1] || a[v * 3 + 2] !== b[v * 3 + 2] ? 255 : 0;
    return m.toString('base64');
  };
  // (a part the gear marks is kept whatever its two bakes: one tone (the Galaxy colour too dark for the light to step), or
  // split by the light its own way (its shade then its lit tone): the page draws it by its mark, not its tone)
  const orbit = manifest.hero?.adorn?.language?.orbit;
  const parts = A.parts.map((p, i) => {
    const x = Gb ? faceOf(p, i, Gb) : null, steps = lines(p, B.parts[i]) && p.col !== B.parts[i].col;
    // Keep the pilot's single-tone panels on the same rim shader as
    // the helmet. Ink hulls around nested trim would cover the lights.
    const orbital = orbit && /^(head|neck|torso|pelvis|lumbar|thigh[RL]|hipFold[RL]|kneeFold[RL]|upperArm[RL]|clavicle[RL])$/.test(A.bones[i]?.id);
    if (!steps && !x && !(orbital && p)) return p;
    const f = faceOf(p, i), g = Sb ? faceOf(p, i, Sb) : null;
    return { ...p, colS: steps ? B.parts[i].col : p.col, ...(f ? { faceM: f } : {}), ...(g ? { sigM: g } : {}), ...(x ? { galM: x } : {}) };
  });
  if (!parts.some((p) => p && p.colS)) return null;
  return { ...L, figures: { ...L.figures, body: { ...A, toon: true, parts } } };
}

/** A cast body's rig (color-theorist/cast-rig.js) as the page carries it, under the page's cast light: a land's cube at its
 * hour (its surface the form's: the renderer tones it with the land), or a cave's own (cave-rig.js: its surface the
 * paint's, the body toning itself). */
async function castOf(fc, { register = 'western', palette = null } = {}) {
  const { castRigInput } = await import('@/lib/graph/scene/channels/cast-rig.js');
  if (fc.cave) { const { caveRig } = await import('@/lib/graph/color-theorist/cave-rig.js'); return { ...castRigInput(caveRig(fc.cave, { register, ...(palette ? { palette } : {}) })), surface: 'paint' }; }
  const { castRig } = await import('@/lib/graph/color-theorist/cast-rig.js');
  return { ...castRigInput(castRig(fc.cube, { ...(fc.hour !== undefined ? { hour: fc.hour } : {}), register, ...(palette ? { palette } : {}) })), surface: 'form' };
}

import { exchangeTakes, withExchangeTakes } from '../shoot/exchange-poses.js';
export async function heroFigure(name, spec, { exchange = null, swing = null, swings = null, hands = false, ride = null, grade = null, takes = null, talks = null, lit = false, pilot = false, cel = false, marks = null } = {}) {
  let manifest, body;
  // a MODEL made elsewhere (`modelRef`: a sketch a rigged humanoid .glb is bound onto, stood `height` metres): its pack read
  // by scene/rig-import.js, played as a hero's is (worlds/controllable/model-figure.js)
  // (lit, a model under the cast rig: its own colour and its normals, rig-import.js `lit`)
  if (typeof spec.modelRef === 'string') body = await (await import('@/lib/graph/worlds/controllable/model-figure.js')).modelPack(name, spec.modelRef, { height: spec.height ?? null, ...(lit ? { lit: true } : {}) });
  else if (typeof spec.heroRef === 'string') {
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const src = SketchRepository.getByRef(spec.heroRef);
    // a hero, or a MASCOT on foot (egocube/mascot-pilot.js: its own walk, run and jump); the same check the minting doors run
    const { heroRefError } = await import('@/lib/graph/worlds/controllable/body-types.js');
    const refused = heroRefError(name, spec.heroRef, src, { walker: spec.walker === true });
    if (refused) throw new Error(refused);
    manifest = src.manifest;
  } else if (spec.layered && typeof spec.layered === 'object' && !Array.isArray(spec.layered)) {
    // an INLINE character (`layered`: a layered recipe the world carries instead of storing it, a mascot's plan or a
    // hero), regenerated on read as a stored one is, held to the same check a heroRef is (a hero or a mascot pilots)
    const { heroRefError } = await import('@/lib/graph/worlds/controllable/body-types.js');
    const inline = { ...spec.layered, kind: 'layered' };
    const refused = heroRefError(name, '(inline)', { manifest: inline }, { walker: spec.walker === true });
    if (refused) throw new Error(refused.replace("heroRef '(inline)'", 'its inline layered recipe'));
    const { expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
    manifest = expandLayeredManifest(inline);
  } else {
    const { heroRecord, expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
    manifest = expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec.hero, { staleScale: true }) });
  }
  // THE PLAY GRADE (figure-grades.js): the same hero baked to the budget a game plays it at, its skeleton, clips and palette
  // the pose grade's; a figure's own `grade` over the world's. A plan made without a hero, or the pose grade: as it is
  const G = spec.grade ?? grade;
  if (manifest?.hero && exchange) {
    const { expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
    const hero = withExchangeTakes(manifest.hero, exchange);
    manifest = expandLayeredManifest({ ...manifest, plan: undefined, recipe: undefined, hero: G === 'play' ? { ...hero, grade: 'play' } : hero });
  } else if (manifest && G === 'play' && manifest.hero) {
    const { expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
    manifest = expandLayeredManifest({ ...manifest, plan: undefined, recipe: undefined, hero: { ...manifest.hero, grade: 'play' } });
  }
  // `jumps`: the hero's own jumps a game's takes play (gameworld/feel/lower.js TAKES: hero-jump.js words), compiled onto
  // its rig beside its clips (its recipe's `locomotion`, as its door motion is); a jump it already moves by stays its own.
  // Absent: the hero's clips as minted
  let jumpsAdded = null;
  if (manifest && Array.isArray(spec.jumps) && spec.jumps.length && manifest.recipe?.rig) {
    const { motionPlan } = await import('@/lib/graph/polygonizer/hero-motion.js');
    const add = motionPlan(Object.fromEntries(spec.jumps.map((w) => [w, true])));
    jumpsAdded = add;
    manifest = { ...manifest, recipe: { ...manifest.recipe, locomotion: { ...add, ...(manifest.recipe.locomotion || {}) } } };
  }
  // `swing`: the world's game type (its composed juice's flavor), the timing the hero's swing plays at (hero-swing.js);
  // `swings`: the contact window of a body that strikes with what the hero holds (the held strike: its swing directions)
  if (!body) {
    // `hands`: a world a headset plays: the hero's hands as the headset draws them ride the pack (hero-xr-hands.js)
    // (`takes`: the scenes' takes this figure plays, playscape/ui/scene-takes.js, packed on its rig as clips of their own)
    // (`talks`: the lines this figure says, playscape/ui/talk-lines.js: each a face take its face carries on the page)
    // (and the lit read asks for the body as the skinned export gets it, `face`: a realistic hero's relief with it, its
    // normal map, its cloth's occlusion, roughness and metal, epidermis/cloth-relief.js: what the page's cast material reads)
    // (`lit`: a body the cast rig lights, color-theorist/cast-rig.js: its colour under no light and each corner's normal, as
    // the lit export reads it and a fight plays it, versus-character.js characterBody; its rig, its clips and what it
    // holds are the same read's. Absent: the body as it always was, its light baked)
    // (`pilot`: a body a player pilots plays it: its run the engagement run's body, world-kinds.js ctx.pilot)
    const ctx = { title: name, ...(marks ? { marks } : {}), ...(swing ? { swing } : {}), ...(swings ? { swings } : {}), ...(hands ? { xrHands: true } : {}), ...(ride ? { ride } : {}), ...(takes ? { takes } : {}), ...(talks ? { talks } : {}), ...(lit ? { light: FLAT_LIGHT, unshaded: true, face: true } : {}), ...(pilot ? { pilot: true } : {}) };
    // (`cel`: THE CEL BODY, a body's light and not its face's: the character light (station-loft-shade.js, its shade swatches
    // and its metal by materials/toon-materials.js) baked twice, every group stepped lit and every group in shade, as a
    // fight plays a toon body (versus-character.js toonBody), so each corner carries both tones (`colS` the shade's) and
    // the page steps between them by its world's key as the body turns. The bakes that do not line up: as it always was)
    const toon = cel && !lit && manifest ? await celBody(manifest, ctx, jumpsAdded) : null;
    const scene = toon ?? await WORLD_KINDS.layered.resolve(manifest, ctx);
    body = scene.figures && scene.figures.body;
    if (!body) throw new Error(`figures.${name}: the hero has no rig with clips to play`);
  }
  // (of what the lit read brings for a skinned export, the page keeps the maps its cast material reads, the normal map
  // and the roughness; each corner's tangent, the parallax's depth and legacy corrective drivers stay export-only)
  const { preview, embodies, held, ...pack0 } = body;
  const pack1 = lit && (pack0.normalTex || pack0.ormTex) ? (({ correctives: _c, depthTex: _d, ...rest }) => ({ ...rest, ...(playsBodyOffsets(manifest?.hero) && _c ? { correctives: _c } : {}), parts: rest.parts.map((q) => (q && q.tan ? (({ tan: _t, ...r }) => r)(q) : q)) }))(pack0) : pack0;
  // (and its face's rows as the page reads them: in 16-bit steps, said once and only where they move, exactly;
  // figures/morph-sparse.js. The lit read brings them as an export's floats)
  const { quantMorph, sparseMorph } = lit && pack1.parts.some((q) => q && q.morph && q.morph.d) ? await import('@/lib/graph/figures/morph-sparse.js') : {};
  const pack = quantMorph ? { ...pack1, parts: pack1.parts.map((q) => (q && q.morph ? { ...q, morph: sparseMorph(quantMorph(q.morph)) } : q)) } : pack1;
  const clips = { ...pack.clips };
  // a LIBRARY (figures/library: an outside animation library's clips, retargeted onto this rig through the T-pose mold):
  // a state's clip the hero lacks is taken from it, once per clip, under the library's own name
  const lib = spec.library ? await (await import('@/lib/graph/figures/library/index.js')).loadClipLibrary(spec.library) : null;
  const { retargetClip } = lib ? await import('@/lib/graph/figures/clip-library.js') : {};
  const { clipLoops } = lib ? await import('@/lib/graph/figures/library/index.js') : {};
  for (const [state, clip] of Object.entries(spec.clips || {})) {
    if (!clips[clip] && lib && lib.clips[clip]) clips[clip] = retargetClip(pack, lib.clips[clip], { once: !clipLoops(clip) });
    if (!clips[clip]) throw new Error(`figures.${name}: clips.${state} names '${clip}', which the hero does not have (it has ${Object.keys(pack.clips).join(', ')}${lib ? `; the ${lib.id} library has ${Object.keys(lib.clips).join(', ')}` : ''})`);
    clips[state] = clips[clip];
  }
  // (a hero in a CAPE playing a library's clips: the retarget hung its strings on the bone nearest them, the neck, so it
  // rode the head as a board the legs strode through; each such clip carries it by the trunk, swung back by the clip's
  // family, polygonizer/cape-poses.js. Its own clips, and a hero with no cape, as they were)
  if (lib && pack.bones.some((b) => /_capeS\d+$/.test(b.id))) {
    const [{ posedCapePacked }, { coatFamily }] = await Promise.all([import('@/lib/graph/polygonizer/cape-poses.js'), import('@/lib/graph/polygonizer/coat-poses.js')]);
    const posed = new Map();
    for (const [key, clip] of Object.entries(clips)) {
      if (pack.clips[key] === clip || !lib.clips[key]) continue;
      if (!posed.has(clip)) posed.set(clip, posedCapePacked(clip, pack.bones, coatFamily(key)));
    }
    for (const [key, clip] of Object.entries(clips)) if (posed.has(clip)) clips[key] = posed.get(clip);
  }
  // its OWN MOVES (`moves`: state → a clip of its own, egocube/moves.js `fieldStatesOf`): a state plays the hero's own
  // clip when it has it, over the library's; one it lacks keeps what the state played (absent ⇒ the same figure)
  // (a party battle's repertoire, egocube/moves.js battleMovesOf: its acts by name, `battle`, played by the page's battle
  // acts, never copied into the clips under a second name)
  let battle = null;
  for (const [state, clip] of Object.entries(spec.moves || {})) {
    if (!pack.clips[clip]) continue;
    // (a card's held swing baked on the rig, `swings.word`, is the swing: its own moves' strike does not stand over it)
    if (swings && swings.word && state.startsWith('swing_') && clips[state]) continue;
    if (BATTLE_ACT_STATES.has(state)) (battle ??= {})[state] = clip;
    else clips[state] = pack.clips[clip];
  }
  // (its FACE, the realistic hero's: each state's facial track the clip's it plays, the ambient blink over a state its
  // clip let it play over; a library's clip has no track and takes the ambient blink)
  const face = pack.face?.tracks ? stateFace(pack.face, pack.clips, clips) : null;
  // (read lit, a body whose colour is its palette's own (no painted texture) says how each of its materials answers the
  // light: color-theorist/cast-response.js; the page reads a corner's class off its colour)
  const response = lit && !pack.paintTex && manifest && manifest.recipe && manifest.recipe.palette ? (await import('@/lib/graph/color-theorist/cast-response.js')).castResponse(manifest.recipe.palette) : null;
  // ONE SKIN (realistic laws 17; the hero laws 24 for every other hero, polygonizer/hero-form.js): a hero minted under
  // them is drawn on the page as one skin, each part a skinned mesh on one skeleton, every corner carried by the bones it
  // is weighed to (controllable/index.js `skinParts`), its toon ink skinned with it; drawn as rigid parts, one bone a
  // part, its layers stepped past each other at every joint: a cape's sawtooth, a seat's panel broken open over the legs
  // at the hip. Before: as it was
  const H = manifest?.hero, skinParts = !!(H && (H.form === 'realistic' ? ((H.physique && typeof H.physique === 'object' ? H.physique.laws : undefined) ?? 1) >= SKIN_PARTS_LAWS : (H.laws ?? 1) >= SKIN_HERO_LAWS) && pack.parts?.some((q) => q && q.jnt !== undefined && q.wgt !== undefined));
  // (marked for the halo: its hair's own colour, so the page tells a head's painted hair from its skin by it)
  const haloHair = marks && typeof manifest?.recipe?.palette?.Hair === 'string' ? manifest.recipe.palette.Hair : null;
  // (a DRAGGED weapon, `drag`: its chain and ball the page's to swing and drag, controllable/flail-drag.js; a LANTERN hung
  // behind a shoulder, `lantern`, controllable/lantern.js; absent, nothing)
  // A rigid split by majority bone tears the triangles spanning the hip.
  // Preserve the authored per-corner weights there, leaving armour rigid.
  const hipSkin = !skinParts && cel && H?.adorn?.language?.orbit && pack.toon;
  // A cast may supply the kit directly. On an array, .with is a method.
  const kit = Array.isArray(H?.adorn) ? H.adorn : H?.adorn?.with;
  const pieces = Array.isArray(kit) ? kit : [];
  const tail = pieces.find(piece => piece?.signature?.ponytail)?.signature.ponytail;
  const tailLocks=hipSkin && tail?.twin ? (tail.n ?? 9) : 0;
  const out = { ...pack, clips, ...(tailLocks ? {tailLocks} : {}), ...(hipSkin ? { skinParts: true, hipSkin: true } : {}), ...(held ? { held } : {}), ...(spec.drag && typeof spec.drag === 'object' ? { drag: { ...spec.drag } } : {}), ...(spec.lantern && typeof spec.lantern === 'object' ? { lantern: { ...spec.lantern } } : {}), ...(face ? { face } : {}), ...(response && response.length ? { response } : {}), ...(battle ? { battle } : {}), ...(skinParts ? { skinParts: true } : {}), ...(haloHair ? { haloHair } : {}) };
  // (its palette, held for the cast rig's value and separation reads, color-theorist/cast-rig.js; never on the page)
  if (manifest && manifest.recipe && manifest.recipe.palette) Object.defineProperty(out, 'palette', { value: manifest.recipe.palette, enumerable: false });
  if (pieces.some(piece => piece?.signature?.flight)) out.flightVisor = true;
  return out;
}
/** THE HALO'S MARKS (a game whose meter carries a halo, worlds/controllable/style.js): the piloted hero's corners marked
 * by what they are, so the page recolours them as the hero transforms: 1 its hair (white), 2 its skin (dark grey) */
const HALO_MARKS = Object.freeze({ Hair: 1, HairHighlight: 1, HairAlt: 1, Brow: 1, Lash: 1, Skin: 2, Lip: 2, Lid: 2, EarInner: 2, Nostrils: 2 });
/** the realistic laws from which a hero is drawn as one skin on the page */
const SKIN_PARTS_LAWS = 17;
/** the hero laws (every hero but the realistic one) from which the page draws a hero as one skin (hero-form.js) */
const SKIN_HERO_LAWS = 24;

/**
 * A level's sketch as it is played: a city segment's level reads its city by ref (city/plan/ref.js), merged before it is
 * lowered as a level, and a city's sites read the edifices they stand by ref the same way; a building that asks to be a
 * level (`level: { goal }`, structure/level.js) has its game channel, walker, camera and colliders lowered from the
 * building on every read. Any other sketch is returned as it is. resolveWorldScene reads every world through it, and the
 * engine handoff its level record (scene/handoff.js), so the page, the game and the handoff read one level.
 */
export async function levelSketch(sketch) {
  if (sketch.manifest?.kind === 'city' && (typeof sketch.manifest.city === 'string' || (sketch.manifest.sites || []).some((x) => x && typeof x.from === 'string'))) {
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const { withCityRef } = await import('@/lib/graph/city/plan/ref.js');
    sketch = { ...sketch, manifest: withCityRef(sketch.manifest, (r) => SketchRepository.getByRef(r)?.manifest) };
  }
  if (sketch.manifest?.level && typeof sketch.manifest.level === 'object' && !sketch.manifest.game) {
    const { withBuildingLevel } = await import('@/lib/graph/structure/level.js');
    // (a level ranked on its results, game/rank.js: its `level.rank` is its game's)
    const rank = sketch.manifest.level.rank && typeof sketch.manifest.level.rank === 'object' ? sketch.manifest.level.rank : null;
    sketch = { ...sketch, manifest: withBuildingLevel(sketch.manifest, sketch.ref) };
    if (rank && sketch.manifest.game) sketch = { ...sketch, manifest: { ...sketch.manifest, game: { ...sketch.manifest.game, rank } } };
  }
  return sketch;
}

export async function resolveWorldScene(sketch, viewOpts = {}) {
  // field-exact: an `exact: true` field composes through Manifold, which loads asynchronously;
  // the lowering below is synchronous, so the kernel is readied here once (a no-op after).
  await ensureExactKernel();
  // the hero's WARDROBE (gameworld/hero-wardrobe.js): a level whose hero has skins is made in the one worn (`skin`, the
  // shell's ?skin=; none, the hero's own), its figures under the hero's names and the rest left out; an export keeps
  // every skin to bake (`skin: 'all'`). A level with none, as it is
  if (viewOpts.skin !== 'all' && Array.isArray(sketch?.manifest?.entities) && sketch.manifest.entities.some((e) => e && e.skins)) sketch = { ...sketch, manifest: wornSkin(sketch.manifest, viewOpts.skin ?? null) };
  // mapRef (map-ref.js): a controllable LEVEL manifest may inherit its terrain from a stored map
  // world instead of carrying a clone of it — the world twin of the figures-map `unitRef` (a game's
  // mode-variant levels share one map row; see mobile-suit/arena-modes.js). Resolved FIRST so every
  // channel below reads the merged manifest. Absent `mapRef` ⇒ byte-identical.
  if (sketch.manifest?.kind === 'controllable' && typeof sketch.manifest.mapRef === 'string') {
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const src = SketchRepository.getByRef(sketch.manifest.mapRef);
    if (!src || src.manifest?.kind !== 'controllable') {
      throw new Error(`mapRef '${sketch.manifest.mapRef}' is not a stored controllable world — mint the map first`);
    }
    const { applyMapRef } = await import('@/lib/graph/worlds/map-ref.js');
    sketch = { ...sketch, manifest: applyMapRef(sketch.manifest, src.manifest) };
  }

  // a PERSONA (persona/persona.js) is played as its hero, its reads the hero's face takes where the hero has the realistic
  // face (persona/bundle.js personaHero): the hero's World and its GLB's face:<read> clips, from the persona's scripts
  if (sketch.manifest?.kind === 'persona') {
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const hero = SketchRepository.getByRef(sketch.manifest.persona?.hero);
    if (!hero?.manifest?.hero) throw new Error(`persona '${sketch.ref}': its hero '${sketch.manifest.persona?.hero}' is not a stored hero (create_character { as: 'hero' })`);
    const { personaHero } = await import('@/lib/graph/persona/bundle.js');
    sketch = { ...sketch, manifest: personaHero(sketch.manifest.persona, hero.manifest) };
  }

  // a stage drawn in a composed look (a gameworld's look words or palette) carries the recipes that make it: composed here, once per
  // process, before anything reads its kit (color-theorist/look.js). Absent `looks` ⇒ byte-identical.
  if (Array.isArray(sketch.manifest?.looks)) {
    const { ensureLooks } = await import('@/lib/graph/color-theorist/look.js');
    ensureLooks(sketch.manifest.looks);
  }

  // a city segment's city merged in by ref, a building that asks to be a level lowered (levelSketch), before the game
  // channel below reads them
  sketch = await levelSketch(sketch);

  // parked vehicles (`parked`: [{ vehicle, at, heading?, livery?, wear?, seed? }], vehicle-registry/parked.js): each a
  // static loft figure, and a box over its footprint added to whatever colliders the level carries. Opt-in; absent ⇒
  // byte-identical.
  let parkedColliders = [], parkedUnders = null;
  if (sketch.manifest?.parked !== undefined) {
    const { withParked } = await import('@/lib/graph/vehicle-registry/parked.js');
    const P = withParked(sketch.manifest);
    sketch = { ...sketch, manifest: P.manifest };
    parkedColliders = P.colliders;
    // (the crawl spaces under them, `crawl: true`: the world's veils take them, where a body lying under one is hidden)
    if (P.unders) parkedUnders = P.unders;
  }

  // a controllable world's MOUNTS (worlds/mount-units.js readMounts): its horses, read here and laid once its figures are;
  // the solve that teaches its hero to ride them (the hero's pack's hook) kept for them. Absent ⇒ null, byte-identical
  // (and a map's page, its ridden blocks', gameworld/levels.js)
  const mountsSpec = (sketch.manifest?.kind === 'controllable' || sketch.manifest?.kind === 'map') && sketch.manifest.mounts != null ? (await import('@/lib/graph/worlds/mount-units.js')).readMounts(sketch.manifest.mounts) : null;
  let mountRide = null;

  // declarative scene lighting — same normalization the /scene route uses.
  const scene = sketch.manifest.scene && typeof sketch.manifest.scene === 'object' ? sketch.manifest.scene : {};
  const time = sketch.manifest.time ?? scene.time;
  const sky = sketch.manifest.sky ?? scene.sky;
  // opt-in per-building ground shadows (off unless the manifest asks). `true` for the default
  // look, or an object `{ strength, length, maxAlpha, max }` to tune the cast.
  const groundShadows = sketch.manifest.groundShadows ?? scene.groundShadows ?? false;
  // toon dial (toon-shading): `toon: true | { bands, ink, bake }` on the manifest (or scene.toon).
  // `bands` quantizes the baked Lambert term in every assembler that threads `ctx.toon`; `ink`
  // is the World's outline channel (emitThreeWorld reads `payload.toon`); `bake: true` (with ink)
  // additionally bakes the ink pair into the GLB export as real geometry (facesToGlb reads the same
  // `payload.toon` — shader-look phase 3). Absent → null → every byte identical. Dropped under the
  // unshaded export: raw albedo has no tones to band. `light` (the layered kind's character light;
  // `false` opts out) rides the same dial, read for a layered row only.
  const kind = sketch.manifest.kind;
  const toon = resolveToon(sketch.manifest.toon ?? scene.toon, { light: kind === 'layered' });

  // ?livery=<shelf name> (z-series assembler units — the arena hangar's swatch row): repaint
  // the stored unit onto another shelf livery BEFORE assembly. Deterministic (a pure tint
  // remap through the baseline anchors), so the /world HTML cache keys on it like any flag.
  let manifest = sketch.manifest;
  if (viewOpts.livery && kind === 'assembler') {
    // engine→mobile-suit seam: the shelf lives in the content pack — absent, serve the base world.
    // Said once per request, because this one was asked for.
    const livery = await optionalPackModule(() => import('../mobile-suit/z-series-livery.js'),
      'mobile-suit/z-series-livery.js', '?livery');
    if (!livery) console.error('?livery ignored: no livery shelf (the mobile-suit content pack is not installed or failed to load)');
    else {
      try { manifest = livery.reliveryZSeries(manifest, { to: viewOpts.livery }).manifest; }
      catch (err) { console.error('?livery ignored:', err?.message); }
    }
  }

  // UNSHADED (flat-albedo) export mode: resolve the
  // world carrying RAW ALBEDO — no Lambert directional shading, no ambient occlusion, no
  // procedural-material/weathering darkening — as a clean base for external GI baking
  // (Blender). The single mechanism is FLAT_LIGHT (vexar: ambient 1 / diffuse 0 ⇒ litFactor
  // ≡ 1), threaded onto `ctx.light` so object-kind assemblers shade flat; the material / AO /
  // weathering darkening passes below are additionally SKIPPED. Absent `viewOpts.unshaded`
  // (the universal case) ⇒ every guard below is inert and every output byte is identical.
  // a sixth-gen LOOK (era/look.js): `look` on the manifest. A kind that resolves to raw albedo is resolved unshaded so
  // the look can bake its own light into it; any other kind keeps its light and takes the look's air and sky. The
  // stage carries its look as `reference`. Absent `look` ⇒ null ⇒ every guard below is inert, every byte identical.
  const lookSpec = kind !== 'stage' ? resolveLookSpec(sketch.manifest.look) : null;
  const bakeLook = !!lookSpec && viewOpts.unshaded !== true && UNSHADED_LAMBERT_KINDS.has(kind);
  const unshaded = viewOpts.unshaded === true || bakeLook;
  // Registry miss → check the attached recipe book's Door-2 kinds
  // before falling back to the room resolver. The await
  // only runs on a core miss, so every core kind's path is untouched; a book
  // kind's row carries the same { title, resolve } shape as a WORLD_KINDS row.
  let desc = WORLD_KINDS[kind];
  if (!desc) {
    await ensureBookLoaded();
    desc = bookWorldKind(kind) ?? undefined;
  }
  desc = desc ?? ROOM_FALLBACK;
  // LIVE LIGHT ON BY DEFAULT where it pays (scene/live-light.js liveLightDefaults): a hero's level takes the actors'
  // shadows, a world whose cube names the seventh generation actors, the hour's map and occlusion, each the recipe's
  // own where it says; all of it under the tier (`light.tier`, auto by the `screen`). Read before the bake, which
  // writes the sun's share for it. The unshaded export bakes no sun and takes none of it. Neither a hero's level nor
  // gen-7 nor an ask: the recipe's own values, and every byte as it was
  // THE ERA IS THE READ'S (era/eras.js: an era is a render of the same recipe, as the engine is): `era` on the read or
  // the export, the cube's own by default, the recipe never written by it. Absent ⇒ the cube's, every byte as it was
  const vexar = readVexar(sketch.manifest.vexar);
  // Style alone leaves the ordinary house gate intact. A boolean pins the
  // house policy. Explicit view settings always take precedence.
  if (typeof vexar === 'boolean' && viewOpts.houseLighting === undefined) {
    viewOpts = { ...viewOpts, houseLighting: vexar };
  }
  const readCube = sceneCubeReader();
  const era = viewOpts.era !== undefined ? readEra(viewOpts.era) : geocubeEraOf(sketch.manifest, { readCube });
  // NO FLAT BUILDING POLYGONS (era/solid.js): the recipe's `solid` (stamped at mint on a world that builds), or every
  // world read in the form render; the builders read it from the ctx. Absent and gen-6: the skin as it was
  const solidAsked = sketch.manifest.solid;
  if (solidAsked !== undefined && typeof solidAsked !== 'boolean') throw new Error('solid is true (a building\'s every seen edge has thickness: its roofs slabs, its doorways cut through its walls; era/solid.js) or false');
  const solid = solidAsked === true || ERAS[era]?.surface === 'form';
  const liveL = unshaded ? null : liveLightDefaults(sketch.manifest, {
    era, screen: sketch.manifest.screen != null ? readScreen(sketch.manifest.screen) : null });
  const ctx = {
    title: sketch.title || sketch.manifest.title || desc.title,
    time,
    sky,
    groundShadows,
    view: viewOpts.view,
    render: viewOpts.render,
    ref: sketch.ref,
    // (solid: the builders' thickness, above; only when on, so a ctx without it is as it was)
    ...(solid ? { solid: true } : {}),
    // (form: a read in the form render (gen-7), for the builders that make more of the land for it: the meru island's
    // broken boulders, rims and strewn stones; only when on, so a gen-6 ctx is as it was)
    ...(ERAS[era]?.surface === 'form' ? { form: true } : {}),
    // (formLit: a room under no sun drawn by the form render, its colour and its light baked apart by its palette's solve
    // and its relief lit on the page: era/stage.js, form/room-light.js; a page's read only: the unshaded export bakes none of it, and `paint: true` (an
    // engine or file export, which carries its surfaces as paint until it carries materials) keeps the paint)
    ...(ERAS[era]?.surface === 'form' && (!unshaded || viewOpts.handoff === true) && viewOpts.paint !== true ? { formLit: true } : {}),
    // (the engine handoff, scene/handoff.js: a room's light solved apart from its colour though the read is unshaded, so
    // its surfaces leave as their solved bases and its lamps as lights an engine casts)
    ...(viewOpts.handoff === true ? { handoff: true } : {}),
    // the live /world page (not an export or a still): a kind that meshes itself in the page may skip its bake
    live: !!viewOpts.live,
    // FLAT_LIGHT when unshaded, else undefined → each object-kind assembler falls back to
    // its own default key (WORKBENCH_LIGHT etc.), so the shaded path is byte-identical.
    light: unshaded ? FLAT_LIGHT : viewOpts.houseLighting ? worldHouseLight(sketch.manifest, viewOpts, readCube) : viewOpts.light,
    // Kinds that shade their OWN faces (fractal-city) read this to emit RAW ALBEDO for a clean
    // GI bake — plain lighting + FLAT_LIGHT, no baked diffusion/moonlight/shadows.
    unshaded,
    toon: unshaded ? null : toon,
    // CREASES (scene/channels/creases.js): `creases` on the manifest (or scene.creases), the vgl rule as a World pass,
    // or the one the REGISTER of the cube that paints the world asks for (era/colour-register.js: cel, ink-wash, wii),
    // the manifest's own winning (false turns the register's off). A kind whose trees are grown here tags them organic
    // when it is on (fractal-city, city); the payload carries it below. Dropped under the unshaded export, as the other
    // baked shading is. Absent ⇒ null ⇒ every byte identical.
    creases: unshaded ? null : readCreases(sketch.manifest.creases ?? scene.creases ?? geocubeRegisterOf(sketch.manifest, { readCube }) ?? undefined),
    // LIVE LIGHT (scene/live-light.js): a world whose `shadows` ask for actors or the hour has its sun bake write each
    // corner's share of light from the sun (`sunShare`), so an actor's shadow on the page never doubles a baked one.
    // Dropped under the unshaded export (it bakes no sun). Absent ⇒ false ⇒ every byte identical
    liveSun: !!liveL && wantsSunShare(liveL.shadows),
    // OCCLUSION (scene/live-light.js, on the creases' prepass): live contact occlusion; the unshaded base drops it
    occlusion: liveL ? readOcclusion(liveL.occlusion) : null,
    // FACE (the skinned GLB's ask): the anime hero's rig pack carries its face rows (anime-face-rig.js), which the
    // skinned writer turns into morph targets; nothing else reads it, and the World page never asks
    face: viewOpts.face === true,
    // the T-pose export (rest: 'tpose'): the flat figure rebuilds its rest on the T armature; nothing else reads it
    tpose: viewOpts.tpose === true,
  };
  // Renderer channels stay outside strict geometry schemas.
  if (vexar !== undefined) { manifest = { ...manifest }; delete manifest.vexar; }
  const payload = await desc.resolve(manifest, ctx);
  if (payload && ctx.light?.house && !payload.form && !payload.light) payload.light = ctx.light;
  // the World's ink channel reads it; stills ignore it. A resolver that sets its own `toon` keeps it (the layered kind's
  // character ink — its default outline over the manifest's dial); no other kind sets one, so this is ctx.toon for them.
  // The character light is the resolver's input, baked into the faces, never a page dial: it stays off the payload.
  if (payload && ctx.toon && payload.toon === undefined) { const { light: _light, ...dial } = ctx.toon; if (Object.keys(dial).length) payload.toon = dial; }
  // the places a play block's cues name: the built map's anchors (a stage's), or for a building the rooms, doorways and
  // pieces its structure read names (structure/anchors.js), computed only when it carries a play block and never put on
  // the payload, so a building without one is built byte for byte as before
  const mapAnchors = payload ? payload.anchors ?? (await import('@/lib/graph/structure/anchors.js')).playAnchorsOf(sketch.manifest) : undefined;

  // opt-in RAYMARCH backend for painted-landscape (?render=raymarch): a per-pixel terrain/water/sky
  // render (painted-landscape-raymarch.js) instead of the polygon mesh. emitThreeWorld dispatches a
  // `raymarch` payload to emitRaymarchWorld (same path black-hole-view uses), so we swap the whole
  // payload and return early — the mesh channels (motion/signage/walk/…) don't apply to a shader world.
  if (payload && kind === 'painted-landscape' && viewOpts.render === 'raymarch') {
    try {
      const raymarch = composeLandscapeRaymarch(sketch.manifest);
      return { payload: { raymarch, viewBox: payload.viewBox || { width: 1120, height: 780 }, bg: payload.bg || '#9fb6c8', title: payload.title || ctx.title }, kind };
    } catch {
      // an unsupportable recipe (should not happen — both engines port) falls back to the mesh world.
    }
  }

  // Physical scenery uses the host world's units. Workbench already includes
  // these faces in its measurements and framing. HUD signage stays separate.
  if (kind !== 'workbench' && Array.isArray(payload?.faces) && sketch.manifest.signboards !== undefined) {
    const { signboardFaces } = await import('../signboards/compose.js');
    payload.faces = payload.faces.concat(signboardFaces(sketch.manifest.signboards));
  }

  if (kind !== 'workbench' && Array.isArray(payload?.faces) && sketch.manifest.graffiti !== undefined) {
    const { graffitiFaces } = await import('../graffiti/mesh.js');
    payload.faces = payload.faces.concat(graffitiFaces(sketch.manifest.graffiti));
  }
  if (kind !== 'workbench' && Array.isArray(payload?.faces) && sketch.manifest.murals !== undefined) {
    const { muralFaces } = await import('../muralizer/mesh.js');
    payload.faces = payload.faces.concat(muralFaces(sketch.manifest.murals));
  }

  // placed room items by ref (floorplan `rooms[i].items[].ref`): the house plans the footprint
  // and emits a placement record; the ref resolves HERE, where the store is — its bound mesh
  // when it has one, else its own World faces (a solid, a workbench piece, another sketch) —
  // and placeItemFaces fits it into the footprint. A ref that places itself (directly or
  // through a chain) refuses, like an unknown one. No itemRefs ⇒ untouched.
  if (payload && Array.isArray(payload.itemRefs)) {
    const recs = payload.itemRefs;
    delete payload.itemRefs;
    const chain = [...(viewOpts._itemChain || []), sketch.ref].filter(Boolean);
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const { latestBoundMesh } = await import('@/lib/graph/scene/mesh-store.js');
    const { placeItemFaces } = await import('@/lib/graph/polygonizer/floorplan-structure');
    for (const rec of recs) {
      const src = SketchRepository.getByRef(rec.ref);
      if (!src) throw new Error(`item '${rec.name}': ref '${rec.ref}' is not a stored sketch`);
      if (chain.includes(src.ref)) throw new Error(`item '${rec.name}': ref '${rec.ref}' places itself (${[...chain, src.ref].join(' → ')})`);
      const bound = latestBoundMesh(src.ref);
      let faces, textures = {};
      if (bound) {
        const { readBoundMeshScene } = await import('@/lib/graph/scene/scene-gltf-read.js');
        ({ faces, textures } = readBoundMeshScene(bound.path, {}));
      } else {
        const inner = await resolveWorldScene(src, { _itemChain: chain, unshaded, ...(viewOpts.era !== undefined ? { era: viewOpts.era } : {}), ...(viewOpts.paint ? { paint: true } : {}) });
        faces = inner.payload?.faces || [];
        textures = inner.payload?.textures || {};
      }
      const placed = placeItemFaces(faces, rec);
      for (const [k, url] of Object.entries(textures || {})) {
        if (!payload.textures?.[k]) (payload.textures ??= {})[k] = url;
      }
      payload.faces = [...(Array.isArray(payload.faces) ? payload.faces : []), ...placed];
    }
  }

  // a building's TANKS' fish (era/aquarium.js, marine/tank.js): the sea's animals on loops inside each tank's water, drawn
  // by the walkers channel as the sea's are. No tanks ⇒ untouched
  if (payload && Array.isArray(payload.tankSwims)) {
    const swims = payload.tankSwims;
    delete payload.tankSwims;
    const { tankFauna } = await import('@/lib/graph/marine/tank.js');
    const { lowerMarineFauna, marineLength } = await import('@/lib/graph/worlds/marine-fauna.js');
    await lowerMarineFauna(payload, tankFauna(swims, { lengthOf: marineLength, seed: sketch.manifest?.program?.seed ?? 1 }));
  }

  // a building's PENS' animals (era/zoo.js, fauna/pen.js): the land's animals walking loops inside each pen's fence
  if (payload && Array.isArray(payload.penWalks)) {
    const walks = payload.penWalks;
    delete payload.penWalks;
    const { penFauna } = await import('@/lib/graph/fauna/pen.js');
    const { sizeClassOf } = await import('@/lib/graph/fauna/size-class.js');
    const { lowerMarineFauna } = await import('@/lib/graph/worlds/marine-fauna.js');
    const { motionGaits } = await import('@/lib/graph/fauna/rig.js');
    const gaitOf = (sp) => { const g = motionGaits(sp); return ['walk', 'waddle', 'hop', 'trot'].find((x) => g.includes(x)) ?? g[0]; };
    await lowerMarineFauna(payload, penFauna(walks, { lengthOf: (sp) => sizeClassOf(sp).extent, gaitOf, seed: sketch.manifest?.program?.seed ?? 1 }));
  }

  // statue refs (historic/statues.js): a historic city's statue slots name stored statues; the city removed the stand-ins
  // and recorded where each figure stands (metres, its turn, its height). The ref resolves HERE, where the store is: its
  // World faces baked under the city's sun turned into its own frame (`light`), its base dropped, fitted onto the slot's
  // base (fitStatueFaces). A ref that places itself refuses, like an unknown one. No statueRefs ⇒ untouched.
  if (payload && payload.statueRefs) {
    const { unit, light, list } = payload.statueRefs;
    delete payload.statueRefs;
    const chain = [...(viewOpts._itemChain || []), sketch.ref].filter(Boolean);
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const { fitStatueFaces, lightInto, statueTurn } = await import('@/lib/graph/historic/statues.js');
    const { statueWords } = await import('@/lib/graph/statue/expand.js');
    const baked = new Map();   // one resolve per statue and turn
    for (const rec of list) {
      const key = `${rec.ref ?? (rec.hero ? `hero:${JSON.stringify(rec.hero)}` : `form:${rec.form}:${rec.material ?? ''}`)}|${rec.dir}`;
      if (!baked.has(key) && rec.form) {   // a library form (statue/forms.js): no store
        const { statueFormManifest } = await import('@/lib/graph/statue/forms.js');
        const inner = await resolveWorldScene({ ref: `form-${rec.form}`, title: rec.form, manifest: statueFormManifest(rec.form, { material: rec.material }) }, { _itemChain: chain, unshaded, ...(viewOpts.era !== undefined ? { era: viewOpts.era } : {}), ...(unshaded ? {} : { light: lightInto(light, statueTurn(rec.dir)) }) });
        if (rec.equestrian) throw new Error(`statue on '${rec.at}': an equestrian slot takes a mounted statue, not the ${rec.form}`);
        baked.set(key, (inner.payload?.faces || []).filter((f) => !f.studio));
      }
      if (!baked.has(key) && rec.hero) {   // an inline hero statue (statues: 'carved', or an entry's `hero`): no store
        const { heroRecord, expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
        const manifest = expandLayeredManifest({ kind: 'layered', hero: heroRecord(rec.hero, { staleScale: true }) });
        const mounted = statueWords(manifest.hero.statue).stand === 'mounted';
        if (!!rec.equestrian !== mounted) throw new Error(`statue on '${rec.at}': ${rec.equestrian ? 'an equestrian slot takes a mounted statue (statue.stand \'mounted\')' : 'a mounted statue stands on an equestrian slot'}`);
        const inner = await resolveWorldScene({ ref: `hero-${rec.at}`, title: rec.at, manifest }, { _itemChain: chain, unshaded, ...(viewOpts.era !== undefined ? { era: viewOpts.era } : {}), ...(unshaded ? {} : { light: lightInto(light, statueTurn(rec.dir)) }) });
        baked.set(key, (inner.payload?.faces || []).filter((f) => !f.studio));
      }
      if (!baked.has(key)) {
        const src = SketchRepository.getByRef(rec.ref);
        if (!src) throw new Error(`statue on '${rec.at}': ref '${rec.ref}' is not a stored sketch`);
        if (chain.includes(src.ref)) throw new Error(`statue on '${rec.at}': ref '${rec.ref}' places itself (${[...chain, src.ref].join(' → ')})`);
        // an equestrian slot takes a horse and rider, and a horse and rider takes no other slot
        const mounted = src.manifest?.hero?.statue ? statueWords(src.manifest.hero.statue).stand === 'mounted' : false;
        if (rec.equestrian && !mounted) throw new Error(`statue on '${rec.at}': an equestrian slot (a rider on a horse) takes a mounted statue — carve ref '${rec.ref}' with /hero/statue/stand 'mounted', or stand it on a standing slot`);
        if (!rec.equestrian && mounted) throw new Error(`statue on '${rec.at}': ref '${rec.ref}' is mounted (horse and rider); stand it on an equestrian slot`);
        const inner = await resolveWorldScene(src, { _itemChain: chain, unshaded, ...(viewOpts.era !== undefined ? { era: viewOpts.era } : {}), ...(unshaded ? {} : { light: lightInto(light, statueTurn(rec.dir)) }) });
        baked.set(key, (inner.payload?.faces || []).filter((f) => !f.studio));
      }
      payload.faces = [...(Array.isArray(payload.faces) ? payload.faces : []), ...fitStatueFaces(baked.get(key), rec, { s: 1 / unit, group: `statue:${rec.at}:${rec.figure}` })];
    }
  }

  // meshRef (the bind-back door): a figures-map entry may reference a
  // sketch carrying a BOUND external mesh (bind_mesh_render — e.g. an export_model .glb refined
  // in Blender and bound back). The GLB is lowered HERE, server-side, to the standard face-list
  // currency (scene-gltf-read.js: indexed/soup triangles → padded [a,b,c,c] quads, COLOR_0 /
  // baseColor → fill/cornerFills, node TRS applied, y-up→z-up), so every consumer (svg / scene /
  // world / export) inherits the mesh with ZERO emitted-page changes — no runtime GLB loader
  // ships. Static scenery, not a body (re-rigging imported meshes is deferred, per the plan):
  // the entry's `transform` ({ pos, rotZ, scale }) bakes into the corners at resolve time, and
  // the entity-body loop below skips these entries. Runs BEFORE the material/AO/texture channels
  // so they see the decoded faces. The recipe stores only the ref; the decode is LRU-memoized
  // per bound file. No meshRef entries ⇒ every existing payload is untouched.
  // `solid: true` on a placement stands it as one box collider, its placed bounds (a piloted world's hero is stopped by
  // it and stands on it: coarse on purpose, a table blocks whole); absent, it is scenery walked through, as it was.
  const meshColliders = [];
  if (payload && sketch.manifest.figures && typeof sketch.manifest.figures === 'object') {
    for (const [name, rawSpec] of Object.entries(sketch.manifest.figures)) {
      if (!rawSpec || typeof rawSpec !== 'object' || typeof rawSpec.meshRef !== 'string') continue;
      if (rawSpec.solid !== undefined && typeof rawSpec.solid !== 'boolean') throw new Error(`figures.${name}.solid is true (it stands as a box the hero is stopped by) or false`);
      const { SketchRepository } = await import('@/lib/db/repositories/sketches');
      const src = SketchRepository.getByRef(rawSpec.meshRef);
      if (!src) throw new Error(`figures.${name}: meshRef '${rawSpec.meshRef}' is not a stored sketch`);
      const { latestBoundMesh } = await import('@/lib/graph/scene/mesh-store.js');
      const bound = latestBoundMesh(src.ref);
      if (!bound) {
        // The Claude plugin profile has no bind_mesh_render (lib/mcp/plugin-profile.js): name no door.
        const { pluginProfileActive, pluginProfileNotice } = await import('@/lib/mcp/plugin-profile');
        throw new Error(pluginProfileActive()
          ? `figures.${name}: sketch '${rawSpec.meshRef}' has no bound mesh. ${pluginProfileNotice('Binding a mesh made outside mojulo')}`
          : `figures.${name}: sketch '${rawSpec.meshRef}' has no bound mesh — bind one first via bind_mesh_render`);
      }
      const { readBoundMeshScene } = await import('@/lib/graph/scene/scene-gltf-read.js');
      // A bind made with `units` / `scale` (text-to-cad-seam T4) records `scale_applied` on the
      // sidecar — the file's unit into this sketch's world units. It composes with the placement's
      // own `transform.scale`; absent (every bind before T4), the factor is 1 and nothing moves.
      let unitScale = 1;
      try {
        const { readFileSync } = await import('node:fs');
        const sc = JSON.parse(readFileSync(bound.sidecarPath, 'utf8'));
        if (Number.isFinite(sc.scale_applied) && sc.scale_applied > 0) unitScale = sc.scale_applied;
      } catch { /* no sidecar or unreadable — world units assumed */ }
      const placement = rawSpec.transform && typeof rawSpec.transform === 'object' ? rawSpec.transform : {};
      const transform = unitScale === 1 ? rawSpec.transform : { ...placement, scale: (Number.isFinite(placement.scale) && placement.scale > 0 ? placement.scale : 1) * unitScale };
      const { faces: meshFaces, textures: meshTextures } = readBoundMeshScene(bound.path, { transform, group: `mesh:${name}` });
      // Albedo textures the bound mesh brought home (seam 6b) join payload.textures under the
      // mesh's own keys, so the texture channel below carries them like any other opt-in. A key
      // the world already owns with a DIFFERENT image is re-keyed `<key>@mesh:<name>` on the
      // mesh's faces — the art pass never repaints the world's tile by name collision.
      for (const [k, url] of Object.entries(meshTextures)) {
        const owned = payload.textures?.[k];
        if (owned && owned !== url) {
          const nk = `${k}@mesh:${name}`;
          for (const f of meshFaces) if (f.texture === k) f.texture = nk;
          (payload.textures ??= {})[nk] = url;
        } else if (!owned) (payload.textures ??= {})[k] = url;
      }
      // `singleSide: true` on the placement renders the bound mesh FRONT-faces-only in the live
      // World (scene-three) — a closed solid (a baked, interior-culled statue) shows the same
      // silhouette at half the fragment cost. Opt-in per placement: a bound mesh with inconsistent
      // winding would drop faces, so the operator asserts the mesh is a clean solid.
      const tagged = rawSpec.singleSide === true ? meshFaces.map((f) => ({ ...f, singleSide: true })) : meshFaces;
      payload.faces = [...(Array.isArray(payload.faces) ? payload.faces : []), ...tagged];
      if (rawSpec.solid === true && meshFaces.length) {
        const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (const f of meshFaces) for (const c of f.corners) for (let k = 0; k < 3; k++) { if (c[k] < lo[k]) lo[k] = c[k]; if (c[k] > hi[k]) hi[k] = c[k]; }
        const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
        meshColliders.push({ min: lo.map(r3), max: hi.map(r3), of: `mesh:${name}` });
      }
    }
  }

  // structures (fractal-structure/): towers grown from a plan, a rise, a crown and an echo, stood anywhere in any
  // world by a few words each. Their faces join here, before the material / AO / texture passes, so those passes see
  // them; their box colliders join an entity world's below. Opt-in; absent ⇒ byte-identical.
  let structureColliders = [], structureRings = [];
  if (payload && sketch.manifest.structures !== undefined) {
    const { structureFaces, validateStructures } = await import('@/lib/graph/fractal-structure/index.js');
    const errs = validateStructures(sketch.manifest.structures);
    if (errs.length) throw new Error(`structures is invalid — see get_view_vocab({ id: 'structures' }):\n- ${errs.join('\n- ')}`);
    const S = structureFaces(sketch.manifest.structures, ctx.light ? { light: ctx.light } : {});
    payload.faces = [...(Array.isArray(payload.faces) ? payload.faces : []), ...S.faces];
    structureColliders = S.colliders; structureRings = S.rings;
  }
  // a brawl street's DRESS (brawl/brawl-dress.js): what stands along the belt beside the band, a set a screen. Its
  // faces join here, before the material / AO / texture passes. Absent ⇒ nothing.
  // a brawl's walk that BENDS through a place that already stands (brawl/brawl-warp.js): the place sheared by its belt,
  // across by the band's drift and (a building's rooms, whose ground does not climb of itself) up by its rise, so the
  // place runs along the band's line. A blockout is laid along it where it is made, and is not sheared again. Before
  // the dress (which stands on the moved ground) and the material / AO / texture passes. A straight, level belt
  // warps nothing.
  if (payload && sketch.manifest.brawl?.belt && sketch.manifest.kind !== 'greybox' && (sketch.manifest.brawl.belt.drift || (sketch.manifest.brawl.belt.rise && sketch.manifest.kind === 'stage'))) {
    const { placeWarp } = await import('@/lib/graph/brawl/brawl-warp.js');
    placeWarp(payload, sketch.manifest.brawl.belt, { rise: sketch.manifest.kind === 'stage' });
  }
  if (payload && sketch.manifest.brawl?.dress && sketch.manifest.brawl.belt) {
    const { dressSceneFaces } = await import('@/lib/graph/brawl/brawl-dress.js');
    payload.faces = [...(Array.isArray(payload.faces) ? payload.faces : []), ...dressSceneFaces(sketch.manifest.brawl.dress, sketch.manifest.brawl.belt, ctx.light ?? undefined)];
  }
  // a geocube domain's structures (era/geocube.js geocubeStructures): its landmarks, painted from the cube and lit by its
  // key (unshaded, the view's light), standing on the domain's land
  const domainStructures = payload && (kind === 'stage' || kind === 'geocube') && sketch.manifest.domain !== undefined ? geocubeStructures(sketch.manifest) : null;
  if (domainStructures) {
    const { structureFaces } = await import('@/lib/graph/fractal-structure/index.js');
    const S = structureFaces(domainStructures.list, { light: unshaded ? ctx.light : domainStructures.light });
    payload.faces = [...(Array.isArray(payload.faces) ? payload.faces : []), ...S.faces];
    structureColliders = [...structureColliders, ...S.colliders]; structureRings = [...structureRings, ...S.rings];
  }

  // science (science-worlds/setting.js): a science world stood in any world, a classical demo 1:1 or any other as a
  // bench prop in a glass case. Its surfaces join before the material / AO passes; its readout and panel ride the
  // page, with the placement's gates (the world's surfaces, its gravity). Opt-in; absent ⇒ byte-identical.
  if (payload && sketch.manifest.science !== undefined && !String(sketch.manifest.kind || '').match(/^(classical|microscopic|quantum|relativistic)-view$/)) {
    const { placeScience } = await import('@/lib/graph/science-worlds/setting.js');
    try { placeScience(payload, sketch.manifest.science); } catch (err) { throw new Error(`${err.message} — see get_view_vocab({ id: 'science-setting' })`); }
  }

  // generic, opt-in procedural VERTEX-COLOUR MATERIALS (materials/procedural-material.js): any face
  // carrying `material: '<preset>'` (or `{ kind, grid?, tint?, wear?, cloud?, seed? }`) is tessellated
  // and vertex-coloured through the layered material system (top-lit ramp + brushed cloud + weathering)
  // — the texture-free Wii-era metal look. Runs BEFORE the AO bake and texture collection so those
  // channels see the expanded faces. Absent `material` on every face ⇒ the list is returned untouched.
  // UNSHADED skips this: the material system's top-lit ramp + brushed cloud + weathering
  // are baked DARKENING, so a flat-albedo export leaves faces at their base tint.
  if (payload && !unshaded && Array.isArray(payload.faces) && payload.faces.length) {
    payload.faces = resolveFaceMaterials(payload.faces);
  }

  // generic, opt-in baked AMBIENT OCCLUSION: any mesh world may set
  // `ao: true` (or a tuning object: { strength, radius, steps }) to darken corners, crevices, and
  // contact junctions — a second baked lighting term beside the Lambert solve, sampled against the
  // world's OWN faces (no per-kind occluder extractor needed). Carried as a payload setting, not a
  // face mutation: the bake must run AFTER facade-card expansion (a card's sub-faces don't exist
  // yet here), so emitThreeWorld and facesToGlb apply effects/ao-bake.js to their expanded face
  // list and faceListToMesh folds the per-corner `vao` into the vertex colours. Every consumer
  // (live /world, PNG/MP4 bakes, .glb export) inherits it. Interior kinds default it ON via
  // their registry descriptor's `ao` field (renderer-convergence 1c) — a manifest `ao: false`
  // always wins. Otherwise additive; absent ⇒ untouched.
  // UNSHADED forces NO occlusion bake: ambient occlusion is a second baked darkening term,
  // exactly what a flat-albedo base must omit (it defaults ON for interior kinds via desc.ao).
  const aoSetting = sketch.manifest.ao ?? desc.ao;
  if (payload && !unshaded && aoSetting && Array.isArray(payload.faces) && payload.faces.length) {
    payload.ao = typeof aoSetting === 'object' ? aoSetting : {};
  }

  // the geocube's VERTEX CONTRAST (era/vertex-contrast.js): a world painted by a cube with `contrast` (a stage's
  // `geocube`, the geocube kind's `cube`, a city's `paint.geocube`) carries it resolved, and the emitters shape the
  // finished faces with it right after the AO bake, which it takes over (its occlusion tinted to the cube's shade). It
  // asks for that bake when it has a contact term, unless the manifest says `ao: false`. Under a tone only value moves.
  // UNSHADED skips it (it is baked shaping). Absent (no cube, or a cube with no contrast) ⇒ no key, byte-identical.
  if (payload && !unshaded && Array.isArray(payload.faces) && payload.faces.length) {
    const vc = geocubeContrastOf(sketch.manifest, { readCube, value: !!payload.tone });
    if (vc) {
      // a world not measured in metres (the city plan's 3.66 m unit) carries its unit, so the contrast's metres read
      const mpu = Number(payload.metersPerUnit ?? sketch.manifest.metersPerUnit);
      payload.vertexContrast = Number.isFinite(mpu) && mpu > 0 && mpu !== 1 ? { ...vc, unit: mpu } : vc;
      // (a hero's metal-only shaping asks no bake: its plate takes the foot and the crease, its body keeps its light)
      if (vc.contact > 0 && !vc.only && !payload.ao && sketch.manifest.ao !== false) payload.ao = {};
    }
  }

  // the crease pass (ctx.creases above): the World page reads the resolved terms; stills and exports ignore them
  // (and the land and the plant pools' faces take their class off their groups: scene/crease-roles.js)
  if (payload && ctx.creases && Array.isArray(payload.faces) && payload.faces.length) { payload.creases = ctx.creases; tagCreaseRoles(payload); }
  // the live occlusion pass (ctx.occlusion above): the World page reads the resolved terms; stills and exports ignore them
  // (a room in the form render bakes its occlusion with its light, form/room-light.js: it takes the live pass only when its
  // recipe asks for it, not by its era's default)
  const formRoomOcc = payload && payload.form && payload.form.room && liveL && liveL.from && liveL.from.occlusion === 'form';
  if (payload && ctx.occlusion && !formRoomOcc && Array.isArray(payload.faces) && payload.faces.length) payload.occlusion = ctx.occlusion;

  // generic, opt-in page BACKDROP image: `backdrop: '<url>'` on any mesh-world manifest paints
  // the image behind a TRANSPARENT canvas (emitThreeWorld gates the alpha + CSS on it), so the
  // world's solids composite over the photo — the hangar-bay read. Pure presentation; absent →
  // the emitted page is byte-identical.
  if (payload && typeof sketch.manifest.backdrop === 'string' && sketch.manifest.backdrop.trim()) {
    payload.backdrop = sketch.manifest.backdrop.trim();
  }

  // generic, opt-in face TEXTURES: any mesh world whose faces opt into a surface via
  // `texture: '<key>'` (+ per-corner `uv`) gets the { key: dataURL } map built here — procedural
  // surface-textures.js tiles (soils, grasses, concrete, stone, …) resolved by collectFaceTextures,
  // merged over any assembler-set payload.textures (e.g. the workbench label-wraps) and any explicit
  // manifest.textures (custom dataURL / an image-worker bound PNG). emitThreeWorld + facesToGlb read
  // payload.textures. Additive: a face list with no `texture` opt-ins leaves the payload untouched.
  if (payload && Array.isArray(payload.faces) && payload.faces.length) {
    // (a town in the form render, gen-7: each dressed tile drawn at its first reading, matte-paint/detail.js firstReading.
    // The page reads every tile again at seeded shifts, channels/resample.js, so its second seed adds nothing the eye
    // keeps, and on this page each tile carries a normal and an ORM beside it: half the tiles, half the relief)
    if (payload.form && payload.form.town && Array.isArray(payload.form.town.lights)) {
      const first = (f) => (f && typeof f.texture === 'string' && firstReading(f.texture) !== f.texture ? { ...f, texture: firstReading(f.texture) } : f);
      payload.faces = payload.faces.map(first);
      if (Array.isArray(payload.repeats)) payload.repeats = payload.repeats.map((r) => (Array.isArray(r?.template) ? { ...r, template: r.template.map(first) } : r));
    }
    // (and the instanced repeats' templates: a key only a template draws, a stock tree's leaves, is resolved too)
    const reps = Array.isArray(payload.repeats) ? payload.repeats : Array.isArray(sketch.manifest.repeats) ? sketch.manifest.repeats : [];
    const repeatFaces = reps.flatMap((r) => (Array.isArray(r?.template) ? r.template : []));
    const textures = collectFaceTextures(repeatFaces.length ? [...payload.faces, ...repeatFaces] : payload.faces, { ...(payload.textures || {}) });
    // Map cards acquire their generated PNGs here, after grid placement. Leave explicit overrides alone.
    if (sketch.manifest.kind === 'map' && sketch.manifest.level?.paint) {
      const { paintMapTextures } = await import('../level/map-paint.js');
      paintMapTextures(textures, sketch.manifest.level.paint);
    }
    const manifestTex = sketch.manifest.textures;
    if (manifestTex && typeof manifestTex === 'object') {
      for (const [k, v] of Object.entries(manifestTex)) if (typeof v === 'string') textures[k] = v;
    }
    // THE FORM RENDER INDOORS (form/room-form.js): a room baked for the form render has its tiles read as material, each
    // key's colour under no light in place of its paint, its normal, occlusion, height and mean beside it
    if (payload.form && payload.form.room && Array.isArray(payload.form.room.lights)) {
      // (under a sun, a plaza's dress beside its stage: every face that carries its baked light)
      const sunlit = !!payload.form.room.sun;
      const keys = payload.faces.filter((f) => typeof f.texture === 'string' && textures[f.texture] && typeof f.group === 'string' && ((f.group.startsWith('stage:') && f.group !== 'stage:fixture') || (sunlit && f.cornerLight !== undefined))).map((f) => f.texture);
      // (a lifted floor's tiles, era/stage.js floorLift: their relief read deeper; the page takes the maps, not the ask)
      const { lift, ...R } = payload.form.room, F = formRoomMaps(keys, { ...(R.detail !== undefined ? { detail: R.detail } : {}), ...(lift ? { lift } : {}) });
      Object.assign(textures, F.textures);
      payload.form = { ...payload.form, room: { ...R, maps: F.maps, ...(F.reliefSize ? { reliefSize: F.reliefSize } : {}) } };
    }
    // (and a town's buildings baked for it, form/sun-light.js: the tiles their faces wear, read the same way)
    if (payload.form && payload.form.town && Array.isArray(payload.form.town.lights)) {
      const keys = payload.faces.filter((f) => typeof f.texture === 'string' && textures[f.texture] && f.cornerLight !== undefined).map((f) => f.texture);
      // (a town's relief read at the smaller size outright, ROOM_MAPS.small: it is drawn only near the eye, `pom` and
      // `relief`, where a street's wall is a few hundred pixels a tile, and a city wears many tiles; never read twice)
      const R = payload.form.town, F = formRoomMaps(keys, { reliefSize: ROOM_MAPS.small });
      Object.assign(textures, F.textures);
      payload.form = { ...payload.form, town: { ...R, maps: F.maps, ...(F.reliefSize ? { reliefSize: F.reliefSize } : {}) } };
    }
    if (Object.keys(textures).length) payload.textures = textures;
    // the painted detail tiles' resampling (matte-paint/detail.js, scene/channels/resample.js): only where a page draws one
    const plans = resamplePlans(Object.keys(textures).filter((k) => k.startsWith('detail:')));
    if (Object.keys(plans).length) payload.resample = plans;
  }

  // generic, opt-in INSTANCED REPEATS (renderer-ladder P4): a manifest may carry `repeats` —
  // [{ template: faces[], transforms: [{pos, rotZ?, scale?, tint?}], group? }] — repeated
  // geometry stored once and stamped N times. emitThreeWorld lowers each entry to an
  // InstancedMesh (instances collide/occlude like real geometry); facesToGlb lowers to one
  // shared mesh + N thin nodes. Kind assemblers may also set payload.repeats natively (the
  // fractal-city/condo generators are the intended adopters); the manifest channel is additive
  // and never overrides an assembler's own.
  if (payload && !payload.repeats && Array.isArray(sketch.manifest.repeats) && sketch.manifest.repeats.length) {
    payload.repeats = sketch.manifest.repeats;
  }

  // generic, opt-in MOTION layer: ANY world may carry a `motion` spec — a list of motion-vocabulary
  // rules (ballistic arc, pendulum, spring, …) placed into the scene at a position/scale. Resolved here
  // so every kind gains it uniformly, and appended to the mover channel the renderer already animates.
  // Purely additive — absent `motion` (the common case) leaves every existing payload untouched.
  if (payload && Array.isArray(sketch.manifest.motion) && sketch.manifest.motion.length) {
    const placed = resolveMotionMovers(sketch.manifest.motion);
    if (placed.length) payload.movers = [...(payload.movers || []), ...placed];
  }

  // generic, opt-in adaptive-signage layer (the same channel the /scene + /svg backends read).
  // Chrome is derived from the World's own palette so notes match the scene's visual language.
  // { object } anchors are left unresolved here and bound to a mesh by render-group name at render
  // time (emitThreeWorld's signage channel). Absent `signage` leaves the payload untouched.
  if (payload && Array.isArray(sketch.manifest.signage) && sketch.manifest.signage.length) {
    const { lighting } = resolveSceneLighting(sketch.manifest);
    payload.signs = resolveSignage(sketch.manifest.signage, {
      palette: {
        bg: payload.bg,
        sky: payload.sky ?? lighting?.sky,
        tint: lighting?.tint,
        ambient: lighting?.vexar?.ambient,
        lamps: lighting?.lamps,
        mood: sketch.manifest.time === 'night' ? 'night' : undefined,
      },
    });
  }

  // generic, opt-in PHYSICS property: ANY world may carry a `physics` block
  // (gravity + bodies with mass/restitution/friction/velocity). It is the only LIVE, non-deterministic
  // channel — the browser runs the integrator rather than replaying a baked path — so a world carrying
  // it is flagged `nonBakeable`. The flag is INFORMATIONAL where surfaces cannot run live
  // channels: /svg + /scene degrade to frame zero structurally (they never see this payload),
  // the scene-* MCP tools surface it in their result stats, and /model.glb records the
  // degradation as an X-Mojulo-Degraded response header.
  // Purely additive — absent `physics` leaves every existing payload untouched.
  if (payload && sketch.manifest.physics && Array.isArray(sketch.manifest.physics.bodies) && sketch.manifest.physics.bodies.length) {
    payload.physics = sketch.manifest.physics;
    payload.nonBakeable = true;
    // the ACTIONS channel (input → impulse) rides alongside physics — same live tier.
    if (Array.isArray(sketch.manifest.actions) && sketch.manifest.actions.length) {
      payload.actions = sketch.manifest.actions;
    }
  }

  // generic, opt-in CONTROLLABLE channel: a manifest may carry `entities`
  // (transform + rule + body) and a `camera` spec — the unified "control a thing in a world" primitive
  // (walk/glide/follow/clock). It rides ON TOP of any recognized world kind (a figure walking a stored
  // city, a drone over a room), so it is gated on an existing `payload`. Input-driven ⇒ `nonBakeable`.
  // `figure-frames` bodies reference a baked-at-resolve-time figure: manifest.figures is a map of
  // name → renderFigureWorldFrames spec ({ motion, proto, frames? }); we bake each here so the stored
  // manifest stays a tiny recipe (no packed geometry persisted), matching the rest of the substrate.
  // MECHANIC DECORATION (U5): a level declared purely as `game.mechanics`
  // gets its default UI-language dressing here — glyph pickup/exit bodies + fx float/burst + sfx
  // sparkle/aura — merged into the manifest BEFORE the entities/glyph/fx/sfx lowering below, so a
  // verbs-only level renders legible + juicy with zero styling. Default-ON; `game.decorate:false`
  // opts out; hand-authored entities/fx/sfx compose on top. The decoration's bus reactions + the
  // set of mechanic markers it replaces are applied to the mechanics events further down.
  let decorReactions = null;
  let decorSuppress = null;
  if (payload && sketch.manifest.game && Array.isArray(sketch.manifest.game.mechanics)
      && sketch.manifest.game.mechanics.length && sketch.manifest.game.decorate !== false) {
    const { decorateMechanics, mergeDecorFx } = await import('@/lib/graph/game/mechanic-decor');
    // (`game.highlight`: what its mechanics lay to be taken is indicated, lit at its silhouette: game/highlight.js)
    const { highlightFor, readHighlight } = await import('@/lib/graph/game/highlight');
    const hl = highlightFor(sketch.manifest.game);
    if (hl) readHighlight(hl, 'game.highlight');
    const decor = decorateMechanics(sketch.manifest.game.mechanics, hl ? { highlight: hl } : {});
    decorReactions = decor.reactions;
    decorSuppress = new Set(decor.suppress);
    const m = sketch.manifest;
    sketch = { ...sketch, manifest: {
      ...m,
      entities: [...(Array.isArray(m.entities) ? m.entities : []), ...decor.entities],
      fx: mergeDecorFx(m.fx, decor.fx),
      sfx: [...(Array.isArray(m.sfx) ? m.sfx : []), ...decor.sfx],
    } };
  }

  // shadows: any world can opt in, entity-bearing or not. `shadows: true / { r, alpha, fade,
  // occlude, … }` is the suit contact-blob decal (controllable worlds — a soft down-probed pool
  // under every rig-figure body, the landing tell). `shadows: { cast: true, alpha?, span?,
  // mapSize?, toLight? }` is the scene-level CAST-SHADOW channel: real shadow-map silhouettes
  // off every opaque mass and figure (static masses, walkers, controllable bodies), light keyed
  // to the payload's baked sun when one exists. `shadows: { actors: true }` and `{ hour: true }` are the LIVE LIGHT's
  // split of it (scene/live-light.js, read and checked into ctx.liveSun above): what moves casts each frame, the static
  // world into its own map when the hour changes. Opt-in; absent ⇒ byte-identical.
  // (the live light's defaults filled in: liveL above; the unshaded export carries the recipe's own)
  // (a room in the form render, under no sun, bakes its lamps' shadows: of the live light it keeps what moves, the actors)
  // (a room's page has no hour map: its sun, where it has one, is in its bake. A building's rooms seated on a land,
  // era/stage-buildings.js (`payload.buildings`), stand outdoors: the hour's map is the land's, and the building casts into it)
  const shadowsOut = payload && payload.form && payload.form.room && !(Array.isArray(payload.buildings) && payload.buildings.length) && !(payload.form.room.sun && payload.form.room.sun.live) ? (liveL && liveL.shadows && liveL.shadows.actors ? { actors: true } : null) : liveL ? liveL.shadows : sketch.manifest.shadows;
  // (a room under a live sun, era/stage.js `daylight`: its glass, its sky cards and its painted sun patches let the sun by)
  const liveRoomSun = payload && payload.form && payload.form.room && payload.form.room.sun && payload.form.room.sun.live;
  // (and a building's rooms on a land, under the land's sun: their glass lets it by too)
  const builtSun = payload && payload.form && payload.form.room && Array.isArray(payload.buildings) && payload.buildings.length;
  // (a builder that seats its own maps, roads/track-form.js: a track's static map fitted to it and its clouds kept out,
  // keeps them; the defaults fill what it leaves unsaid)
  const ownShadows = payload && payload.shadows && typeof payload.shadows === 'object' && payload.form && payload.form.town ? payload.shadows : null;
  if (ownShadows) payload.shadows = { ...(shadowsOut && typeof shadowsOut === 'object' ? shadowsOut : {}), ...ownShadows };
  else if (payload && shadowsOut) payload.shadows = (liveRoomSun || builtSun) && typeof shadowsOut === 'object' ? { ...shadowsOut, noCastGroups: [...new Set([...(shadowsOut.noCastGroups || []), ...GLASS_GROUPS])] } : shadowsOut;
  // the tier the live light costs at (its maps' size, its occlusion's resolution) and the page's budget probe: only on a
  // page with live light on
  if (payload && liveL && liveL.tier) payload.lightTier = liveL.tier;
  // HYDRAULICS (`hydraulics`, materials/hydraulics.js): a circuit of flowing water any world may carry (a fountain, a wall
  // spout, a cascade), or a list of them. Each is solved once here: its falls join the world's jets, the mist where they
  // land goes to the page with the air solved round it (the world's own colliders). Absent ⇒ nothing. (A trail's
  // `waterworks` is another thing: the land's own rivers and falls, era/water-live.js)
  if (payload && sketch.manifest.hydraulics !== undefined && sketch.manifest.hydraulics !== null && !unshaded) {
    const circuits = Array.isArray(sketch.manifest.hydraulics) ? sketch.manifest.hydraulics : [sketch.manifest.hydraulics];
    const solved = circuits.map((c, i) => solveHydraulics(c && typeof c === 'object' && !c.id ? { ...c, id: `works${i + 1}` } : c, { colliders: Array.isArray(payload.colliders) ? payload.colliders : [] }));
    const jets = normalizeJets(solved.flatMap((w) => w.jets), { metersPerUnit: payload.metersPerUnit });
    // (its vessels, as plain stone and standing water, where the world brings none: `stone: false` for none)
    const stone = circuits.flatMap((c, i) => (c && c.stone === false ? [] : hydraulicsFaces(c.id ? c : { ...c, id: `works${i + 1}` })));
    if (stone.length) payload.faces = [...payload.faces, ...stone];
    if (jets.length) payload.jets = [...(Array.isArray(payload.jets) ? payload.jets : []), ...jets];
    const mine = { mists: solved.flatMap((w) => w.mists), impacts: solved.flatMap((w) => w.impacts), report: solved.map((w) => w.report) };
    payload.hydraulics = payload.hydraulics ? { mists: [...payload.hydraulics.mists, ...mine.mists], impacts: [...(payload.hydraulics.impacts || []), ...mine.impacts], report: [...payload.hydraulics.report, ...mine.report] } : mine;
  }
  // (a circuit a kit laid, a plaza's fountain: its mist's air solved again here, among the world's own solids)
  else if (payload && payload.hydraulics && Array.isArray(payload.hydraulics.mists) && payload.hydraulics.mists.length && !unshaded) {
    const { solids = [], ...H } = payload.hydraulics, walls = Array.isArray(payload.colliders) ? payload.colliders : [];
    payload.hydraulics = walls.length ? { ...H, mists: mistAir(H.mists, { colliders: [...walls, ...solids] }) } : H;
  }
  // THE FINISH (`light.finish`, scene/page-light.js readFinish): what a world asks to be laid over its bake; absent ⇒ none
  // (and the form render's own: a page drawn as form takes the default finish where its recipe says nothing of one, so
  // its lamps, its floods and its lit windows spill their light (the bloom) without being asked; `light.finish: false`
  // says otherwise, and a page that is paint is as it was)
  // (and a cube's glow, era/geocube.js `light.glow`: its pages bloomed in either era where the recipe names no finish)
  { const L = sketch.manifest.light, said = L && typeof L === 'object' && L.finish !== undefined;
    const cubeGlow = !said && payload && !unshaded ? geocubeGlowFinishOf(sketch.manifest, { readCube }) : null;
    const fin = payload && !unshaded ? (said ? readFinish(L) : cubeGlow ? readFinish({ finish: cubeGlow }) : payload.form && (payload.form.land || payload.form.room) ? readFinish({ finish: true }) : null) : null;
    if (fin) payload.finish = fin;
    // (a town's glass, form/town-gloss.js: given back the sky it stands under where its finish asks to reflect; on any
    // other page its gloss is dropped and the glass is the wall it was baked as)
    const T = payload && payload.form && payload.form.town;
    if (T && T.gloss) { const { gloss, ...rest } = T, R = fin && fin.reflect ? townReflect(payload.sky, gloss) : null; payload.form = { ...payload.form, town: R ? { ...rest, reflect: R } : rest }; } }
  // (a read in another era than its cube's says so where the cube's look is read back)
  if (payload && payload.geocube && viewOpts.era !== undefined && payload.geocube.era !== era) payload.geocube = { ...payload.geocube, era };
  // THE WATER, LIVE (era/water-live.js): a 'form' era's read on the page draws a trail's river and falls as they move,
  // the landscape views' own water (the surface channel's river, a sheet jet into a shallows pond), in the place of the
  // painted sheets it leaves out of the faces (so the form render never reads them). A 'paint' era's read (gen-6) draws its
  // FALLS so too, as gen-7 draws them now (the sheet off the lip, its mist, its brook and its pool): the falls are the
  // living water a painted sheet cannot be, and gen-7's grow on from here; its river and its lake stay painted. A still's
  // paint and the exports: the painted water. Either way the plan and its tags are the builder's, never a page's
  if (payload && payload.waterworks) {
    // Keep a sloped river's own ribbon in field exports. Treating it as
    // isekai:water makes the land reader stretch a flat sea across every bend.
    if (viewOpts.onWaterworks) {
      viewOpts.onWaterworks(payload.waterworks);
      const rivers = new Set(payload.waterworks.filter(w => w.form === 'river').map(w => w.id));
      const drops = new Set(payload.waterworks.filter(w => w.form === 'falls').map(w => w.id));
      if (rivers.size || drops.size) payload.faces = payload.faces.map(f => rivers.has(f.waterBody) ? { ...f, group: 'water' }
        : drops.has(f.waterBody) ? { ...f, fallSource: f.waterBody } : f);
    }
    const live = liveBodies(payload.waterworks, ERAS[era]?.surface);
    const W = !unshaded && viewOpts.paint !== true && live.length ? lowerWaterworks(live, { sky: payload.sky, bg: payload.bg }) : null;
    const drawn = new Set(W ? W.drawn : []);
    payload.faces = payload.faces.filter((f) => !(f.waterBody && drawn.has(f.waterBody))).map((f) => { if (!f.waterBody) return f; const { waterBody: _w, ...rest } = f; return rest; });
    if (W) {
      if (W.surfaces) payload.surfaces = [...(payload.surfaces || []), ...W.surfaces];
      if (W.shallows) payload.shallows = { bodies: [...(payload.shallows?.bodies || []), ...W.shallows.bodies], floaters: [...(payload.shallows?.floaters || []), ...W.shallows.floaters] };
      if (W.jets) payload.jets = [...(payload.jets || []), ...W.jets];
    }
    delete payload.waterworks;
  }
  // THE FORM RENDER'S LAND (gen-7): a 'form' era's read of a geocube's island or trail carries its land as material
  // (form/land-read.js: the cube's light solved for its palette, the layers, the trail's dress, the scree's stones, the
  // biocube's moss), drawn
  // on the page in the painted land's place (scene/channels/form-land.js). The trail's dress its words: rubble on or off,
  // its patches. Any other read, and the unshaded export: none, every byte as it was. The engine handoff (scene/handoff.js,
  // `handoff: true`) reads it unshaded: its land's data is what an engine is handed, its light the engine's own
  // (and a glyph map a geocube paints, level/grid-scene.js: its land and its plants read as the cube's trail's are, its
  // level's cube, hour, clouds and biocube the recipe's words)
  // (the cube and the hour a form page's land is lit by: the cast rig's, for the hero that walks it, below)
  let formCast = null;
  // (a world that is no form page may ask the cast rig for its bodies all the same, `castLight: { cube, hour? }`: a
  // practice room's hero drawn as a level's form page draws it, the skinned body under one light; absent, nothing;
  // `false`, a form page's bodies left out of it, their light baked as the sixth generation draws them)
  const CL = sketch.manifest.castLight;
  if (payload && !unshaded && viewOpts.paint !== true && CL && typeof CL === 'object' && !Array.isArray(CL) && CL.cube !== undefined) formCast = { cube: readGeocube(CL.cube), ...(CL.hour !== undefined ? { hour: readHour(CL.hour) } : {}) };
  // (a place with no sky, a cave (`castLight: { cave: { fire, key, ambient, tint, floor, wall, toLight } }`, a boss's lair):
  // its bodies under the rig solved from its own fire and rock, color-theorist/cave-rig.js; absent, nothing)
  else if (payload && !unshaded && viewOpts.paint !== true && CL && typeof CL === 'object' && !Array.isArray(CL) && CL.cave !== undefined) formCast = { cave: (await import('@/lib/graph/color-theorist/cave-rig.js')).readCave(CL.cave) };
  const formMap = sketch.manifest.kind === 'map' && sketch.manifest.level?.grid && sketch.manifest.level.geocube !== undefined;
  if (payload && (!unshaded || viewOpts.handoff === true) && viewOpts.paint !== true && (sketch.manifest.kind === 'geocube' || formMap) && ERAS[era]?.surface === 'form') {
    // (a metro's land a town's too, geocity/scene.js: its lawns mown, no trail's rubble)
    const M = formMap ? { ...sketch.manifest.level, cube: sketch.manifest.level.geocube } : sketch.manifest, path = M.path && typeof M.path === 'object' ? M.path : {}, town = M.show === 'geotown' || M.show === 'geocity';
    // (a town, geotown: its land a lawn's, no trail's rubble, dust, clay or patches)
    const dress = town ? { ...DRESS_DEFAULT, rubble: 0, dust: 0, clay: 0, patches: [] } : { ...DRESS_DEFAULT, ...(path.rubble === false ? { rubble: 0 } : path.rubble === 'parallax' ? { rubble: ROAD_PEBBLES.verge, pebbles: ROAD_PEBBLES.share } : {}), ...(path.patches === false ? { patches: [] } : Array.isArray(path.patches) ? { patches: path.patches } : {}), ...(path.match > 0 ? { match: path.match } : {}) };
    // (the biocube's words the form render reads: the rock's moss, `flora.moss`; the grass's length, `flora.grass.sward`;
    // its drifts, `flora.grass.drifts` and `flora.flowers`; the recipe's biocube or else the cube's, none without)
    // (a town's lawns are mown: the short sward, no meadow's drifts; and kept: bare only in a few worn places, their fields'
    // dice even, form/land-read.js LAWN)
    const cube = readGeocube(M.cube), bio = M.biocube ?? cube.biocube, F = bio ? readBiocube(bio).flora : null, moss = town ? 0 : F?.moss ?? 0, sward = town ? 'short' : F?.grass?.sward;
    // (a stealth land's TALL GRASS, form/tall-grass.js: its patches the only grass, tall, its sward one length, no drifts)
    const TG = town ? null : readTallGrass(M.tallGrass);
    const drifts = town || TG ? [] : readDrifts({ drifts: F?.grass?.drifts, flowers: F?.grass ? F.flowers : null });
    // (a raised view's ground claimed, form/flora-read.js viewHeld: no crown over an overlook's eye in what it looks over)
    if (payload.plants && !town) payload.plants = viewHeld(payload.plants, payload.cameras, { kinds: payload.plants.kinds });
    // (where the form grows its own plants, floraBox: the painted trees and bushes there are not read as land)
    const grown = floraBox(payload.plants);
    // (a winter, snow over the whole land with no line, grows no grass at all; under a snow line the grass stands below it)
    // (and a city told `grass: false`, geocity/metro.js, none: its parks the land's material alone)
    const S0 = payload.snowMap ? readSnow(cube.snow) : null, winter = !!S0 && (S0.line === undefined || S0.line === null);
    // (a map carries no camera of its own: the land is read framed from the south over its middle, raised, as an island's)
    const mapCam = formMap && !(payload.cameras ?? []).length && payload.map ? (() => { const W = payload.map.cols * payload.map.tile, H = payload.map.rows * payload.map.tile; return [{ name: 'island', worldFraming: { cameraPosition: [W / 2, -H * 1.15, H * 0.55], lookAt: [W / 2, -H / 2, 0], horizontalFov: 60, pictureCenter: [560, 390] } }]; })() : null;
    const read = landRead(mapCam ? { ...payload, cameras: mapCam } : payload, cube, { ...(town ? { lawn: {} } : {}), ...(M.hour !== undefined ? { hour: readHour(M.hour) } : {}), ...(viewOpts.handoff === true ? { relit: true } : {}), dress, grass: winter || (F?.marine && !F.grass) || M.geocity?.grass === false ? false : 'map', ...(moss ? { moss } : {}), ...(TG ? (TG.elsewhere === 'meadow' ? { tallGrass: TG, ...(sward !== undefined ? { sward } : {}) } : { sward: { short: 0, medium: 0 }, tallGrass: TG }) : sward !== undefined ? { sward } : {}), ...(M.parallax === false ? { relief: false, stones: LEAN_STONES } : M.parallax === 'cliffs' ? { stones: LEAN_STONES } : {}), ...(drifts.length ? { drifts } : {}), ...(grown ? { grown } : {}), ...(payload.snowMap ? { snow: payload.snowMap } : {}) });
    if (read) payload.form = { ...(payload.form || {}), land: formPayload(read) };
    // (a city at night, geocity/scene.js NIGHT_CITY: its land under the same dimmed moon and sky as its buildings, so its
    // lawns and its parks fall into the dark with them)
    const NL = payload.geocity?.night;
    if (read && NL && payload.form?.land?.light) { const Ll = payload.form.land.light; payload.form = { ...payload.form, land: { ...payload.form.land, light: { ...Ll, sun: Ll.sun.map((v) => v * NL.moon), ambient: Ll.ambient.map((v) => v * NL.ambient) } } }; }
    // (a works' floor plan, local-meru/works-floor.js: the form's land draws it; nothing else reads it)
    if (payload.floorPlan) { if (read) payload.form.land = { ...payload.form.land, floor: payload.floorPlan }; delete payload.floorPlan; }
    // (and the molten metal its runners carry, channels/works-melt.js)
    if (payload.melt) { if (read) payload.form.land = { ...payload.form.land, melt: payload.melt }; delete payload.melt; }
    // (a land under a roof, the cube's `light.interior`, form/interior-light.js: no sky on the page, its background the
    // void, the lights the place hangs or rows under its roof; the works' own lamps and glows when it has them)
    const IN = read ? readInterior(cube.light?.interior) : null;
    if (IN) {
      const box = payload.form.land.box, lights = interiorLights(IN, { box, floor: 0, lamps: payload.lamps ?? null, glows: payload.glows ?? [] });
      payload.form.land = { ...payload.form.land, sky: null, interior: interiorPayload(IN, lights) };
      payload.sky = null; payload.bg = IN.void;
    }
    // (and each patch a VEIL the runtime's sight reads, worlds/controllable/veil.js: its foot on the ground the map has)
    // (each standing on the level ground its grass grows on, none where too little grows; how each stood is said beside it)
    // (and the land under the radar's map, a level's `radar: { map: 'topo' }`: its contours and its trail, gameworld/radar.js)
    if (read && M.radar && typeof M.radar === 'object' && M.radar.map === 'topo') { const { radarLand } = await import('@/lib/graph/gameworld/radar.js'); const RL = radarLand(read); if (RL) payload.radarMap = RL; }
    if (TG) { const PR = read?.grassMap?.patches ?? TG.patches; payload.veils = veilsOf(PR, (x, y) => read?.grassMap?.at?.(x, y)?.z ?? 0); payload.tallGrassRead = PR; }
    // (a town's lawns drawn near the eye only, form/land-read.js TOWN_FLORA)
    if (read && town && payload.form.land.grass) payload.form.land.grass = { ...payload.form.land.grass, reach: TOWN_FLORA.grass };
    // (unless its bodies keep their baked light, `castLight: false`: the land alone in the form's light)
    if (read && CL !== false) formCast = { cube, ...(M.hour !== undefined ? { hour: readHour(M.hour) } : {}) };
    // (a map's far range, level/far-range.js, stands hundreds of metres out: its own haze, the page's fog thinned over it
    // and less of the sky's air, so its mountains read through a morning's haze; channels/form-land.js)
    if (read && formMap) payload.form.land.haze = MAP_HAZE;
    // (the recipe's weather for the form's sky, channels/form-sky.js: its clouds, or the weather's own; absent, the sky reads
    // what the stage painted)
    // (buildings under a wet weather and no clouds named: the weather's own sky, era/geocube.js)
    if (read && M.clouds === undefined && M.buildings !== undefined && CLOUDS_OF_WEATHER[M.weather] === 'storm' || read && M.clouds === undefined && M.buildings !== undefined && M.weather === 'drizzle') payload.form.land.clouds = { kind: CLOUDS_OF_WEATHER[M.weather], cover: 0.5, seed: 1 };
    if (read && M.clouds !== undefined) payload.form.land.clouds = M.clouds === 'weather' ? { kind: CLOUDS_OF_WEATHER[M.weather] || 'fair', cover: 0.5, seed: 1 } : readClouds(M.clouds);
    // (the flight sky's cumulus over the land on a clear, fair or hazy day, skyscape/sky.js groundCumulus: its weather's,
    // else the one the sky reads, fair where the stage painted clouds and clear where it painted none; channels/sky-cumulus.js)
    // (none under a sky of its own heavens, a Sol world's, sol/geocubes.js: an airless one, or Mars's thin air, grows no
    // heaped water cloud)
    if (read && payload.form.land.sky && !cube.light?.heavens) {
      const { groundCumulus } = await import('@/lib/graph/skyscape/sky.js');
      const painted = Array.isArray(payload.faces) && payload.faces.some((f) => f && f.group === 'isekai:cloud');
      const cu = groundCumulus(payload.form.land.clouds ?? { kind: painted ? 'fair' : 'clear', cover: 0.5, seed: 1 });
      if (cu && cu.n) payload.form.land.cumulus = cu;
    }
    // (the view cone's reach fixed in metres, channels/view-cone.js; absent, the screen's)
    // (rain on the land: where it is raining, the land wears the film its buildings' walls and slabs do, era/wetness.js;
    // by the recipe's `wet`, or its weather's where it has buildings, as the buildings read it)
    { const rain = read ? readWetness(M.wet !== undefined ? M.wet : M.buildings !== undefined ? wetOfWeather(M.weather) : null) : null;
      if (rain && rain.rain > 0) payload.form.land.rain = rain.rain; }
    if (read && M.cone !== undefined && M.cone !== null) payload.form.land.cone = readCone(M.cone);
    // (ONE FAR GRASS, `farGrass: 'lift'`: past the reach the grass is the far lift alone, the ground raised to its height
    // (channels/far-lift.js), coloured calm (the blanket's colour, no speck); the tall cover's blades end at the reach too)
    // (`{ as: 'lift', blades?, raise? }`: the share of the reach the blades are whole to, where the lift begins, and the
    // lift's height over the grass's mean, its platform)
    // (its FLOODLIGHTS, `floods`: each a spot that lights the land and the cast as its sun does, its head burning;
    // channels/form-floods.js)
    if (read && M.floods !== undefined) { const { readFloods } = await import('@/lib/graph/scene/channels/form-floods.js'); payload.form.land.floods = readFloods(M.floods); }
    if (read && (M.farGrass === 'lift' || (M.farGrass && M.farGrass.as === 'lift'))) {
      payload.form.land.farLift = true; payload.form.land.farCalm = true;
      if (Number.isFinite(M.farGrass.blades)) payload.form.land.farBlades = M.farGrass.blades;
      if (Number.isFinite(M.farGrass.raise)) payload.form.land.farRaise = M.farGrass.raise;
    }
    // (a lean ground, `parallax: false`: none of the ground's height marches, its procedural kinds on the trail alone,
    // channels/form-land.js; the page's ground the dearest of its frame on a laptop's GPU; absent, every byte as it was)
    if (read && (M.parallax === false || M.parallax === 'cliffs')) payload.form.land.parallax = false;
    if (read && M.parallax === 'cliffs') { payload.form.land.reliefCut = LEAN_CUT; payload.form.land.rockParallax = true; }
    // (and the page's pixel density at most, `density`: its budget's cap, 1.5 unless said; a level played at a window's
    // full size on a high-DPI screen shades fewer pixels at 1 than a boxed page does at 1.5)
    if (M.density !== undefined) payload.density = M.density;
    // (a land's buildings under its hour's map: the map fitted to the built place (its aprons and a margin for what
    // stands by them and shades them), not to the whole land, which its own sun's map shades: channels/cast-shadows.js)
    if (payload && builtSun && payload.shadows && typeof payload.shadows === 'object' && payload.shadows.hour && payload.form.land) {
      const A = payload.buildings.map((b) => b.site && b.site.apron).filter(Array.isArray);
      if (A.length) {
        const x0 = Math.min(...A.map((a) => a[0])), y0 = Math.min(...A.map((a) => a[1])), x1 = Math.max(...A.map((a) => a[2])), y1 = Math.max(...A.map((a) => a[3]));
        const z = payload.buildings.reduce((t, b) => t + (b.floor ?? 0), 0) / payload.buildings.length;
        payload.shadows = { ...payload.shadows, fit: { at: [(x0 + x1) / 2, (y0 + y1) / 2, z + 6].map((v) => Math.round(v * 100) / 100), half: Math.round((Math.hypot(x1 - x0, y1 - y0) / 2 + BUILT_SHADE) * 100) / 100 } };
      }
    }
    // (and its dunes' sand drawn by the wind that laid them: ripples, slip faces, glint; era/out-dunes.js duneMap)
    if (read && payload.dunes) payload.form = { ...payload.form, land: { ...payload.form.land, dunes: payload.dunes } };
    // (and its snow laid over the ground as it lies: era/snow.js snowMap, its colour solved under the cube's light)
    if (read && payload.snowMap) payload.form = { ...payload.form, land: { ...payload.form.land, snow: { ...payload.snowMap, base: snowBase(payload.snowMap.albedo, read.light) } } };
    // (its plants grown as form where the trail's placement stood them, form/flora-read.js: the painted trees, bushes and
    // shrubs hidden in their place; a bamboo or a blossom card keeps its own)
    // (an engine handoff that draws more, scene/handoff.js `budget`: the plants' budget that many times over)
    const flora = read && payload.plants ? floraRead(viewOpts.handoff === true && viewOpts.floraBudget > 1 ? { ...payload.plants, budget: viewOpts.floraBudget } : payload.plants, { kinds: payload.plants.kinds, bushKinds: payload.plants.bushKinds, colours: cube.colour, bases: read.light.linearBases, autumn: F?.autumn ?? 0 }) : null;
    // (a town's street trees lay no litter, TOWN_FLORA)
    if (flora && town) flora.litter = TOWN_FLORA.litter;
    // (the fall's leaf piles, era/leaf-piles.js: each in its tree's own leaves, packed beside the trees; the level says how
    // many the page draws)
    if (payload._leafPiles) { const LP = leafPilesRead(flora, payload._leafPiles); if (LP) flora.piles = LP; payload.leafPiles = { ...payload.leafPiles, drawn: LP ? LP.n : 0 }; delete payload._leafPiles; }
    // (a glyph map says what of the form it got: a gen-7 map is the form render's, never paint under the live light)
    if (formMap && payload.map) payload.map.form = read ? { read: true, plants: !!flora, far: 'range' } : { read: false, why: 'the map has no land the form reads' };
    // (and a metro says what of the form it got, geocity/scene.js: its lawns, its street trees and its towns' grown)
    if (M.show === 'geocity' && payload.geocity) payload.geocity.form = read ? { read: true, plants: !!flora } : { read: false, why: 'the metro has no soft ground the form reads' };
    // (a metro's buildings keep their own tiers, detail, massing and skyline, geocity/scene.js, lit by the live light: no
    // far structure's card is baked for them, channels/far-structures.js, whose cards read a painted fill a metro's
    // textured faces do not carry)
    if (read && M.show === 'geocity') payload.form.land.structures = false;
    if (flora) {
      const stamped = (payload.repeats || []).map((r) => r.group).filter((g) => g && g.startsWith('isekai:trees:'));
      payload.form = { ...payload.form, land: { ...payload.form.land, hides: [...new Set([...payload.form.land.hides, ...FLORA_HIDES, ...stamped])] }, flora };
    }
    // (the gen-6 live grass's blades go with the painted land: the form render's grass is its own; its wind stays, and the
    // crowns' sway in it, so the form's grass bends in the same gusts as the trees; channels/form-grass.js)
    if (read && payload.liveGrass) {
      const { grid, wind, crowns, seed, cards, petals } = payload.liveGrass;
      if (wind && grid) payload.liveGrass = { grid, wind, crowns, seed, cards, field: false, ...(petals ? { petals } : {}) };
      else delete payload.liveGrass;
    }
    // (and its blade cards, never walked on: gone from the page, not only hidden)
    if (read) payload.faces = payload.faces.filter((f) => f.group !== GRASS_CARDS);
  }
  // (leaf piles no form flora took: none on the page)
  if (payload && payload._leafPiles) delete payload._leafPiles;
  // (a glyph map read in a form era that no geocube paints: drawn as paint under the live light, and says so, with how to
  // have the form's: the map's level names its geocube, level/grid-scene.js)
  if (payload && payload.map && !formMap && sketch.manifest.kind === 'map' && sketch.manifest.level?.grid && ERAS[era]?.surface === 'form' && !unshaded && viewOpts.paint !== true) payload.map.form = { read: false, why: 'no geocube paints the map: name its level\'s geocube (level.geocube, or a gameworld style\'s) for the form render\'s land, plants and far range' };
  // (a gen-7 geocube page without the form render, a geocity: the form's sky over it, channels/form-sky.js, its light the
  // cube's own sky colours, its sun the page's, its clouds the recipe's)
  if (payload && !payload.form && sketch.manifest.kind === 'geocube' && ERAS[era]?.surface === 'form' && payload.sky && !payload.sky.space && Array.isArray(payload.sky.zenith) && Array.isArray(payload.sky.sun?.dir)) {
    const Mc = sketch.manifest.clouds;
    payload.formSky = { sun: payload.sky.sun.dir, zenith: payload.sky.zenith, horizon: payload.sky.horizon,
      ...(Mc !== undefined ? { clouds: Mc === 'weather' ? { kind: CLOUDS_OF_WEATHER[sketch.manifest.weather] || 'fair', cover: 0.5, seed: 1 } : readClouds(Mc) } : {}) };
    // (its cumulus as a form land's, the flight sky's on a clear, fair or hazy day)
    {
      const { groundCumulus } = await import('@/lib/graph/skyscape/sky.js');
      const painted = Array.isArray(payload.faces) && payload.faces.some((f) => f && f.group === 'isekai:cloud');
      const cu = groundCumulus(payload.formSky.clouds ?? { kind: painted ? 'fair' : 'clear', cover: 0.5, seed: 1 });
      if (cu && cu.n) payload.formSky.cumulus = cu;
    }
  }
  // (a page without the form render carries the view cone and its far structures only when its world asks: `cone`)
  if (payload && !payload.form && sketch.manifest.cone !== undefined && sketch.manifest.cone !== null) payload.cone = readCone(sketch.manifest.cone);
  // (the crust softened past the cone's reach, `cone.soften`: the page's frame pass, channels/frame-pass.js; a page's read only)
  { const C = payload ? (payload.form?.land?.cone ?? payload.cone) : null; if (C && C.soften && !unshaded && viewOpts.paint !== true) payload.soften = C.soften; }
  // THE AIR of a gen-7 geocube page (channels/atmosphere.js): the recipe's `air`, a fog by its visibility over the outside
  // (lying low over the walk's ground, glowing toward the sun) or the inside (a hall, a room, a cavern: even), the gen-7
  // sky veiled to it and the far softened past the view cone. Read on any geocube read (a bad word refuses there too);
  // drawn on a gen-7 page alone: a painted page keeps its haze, and the unshaded export its faces
  if (payload && sketch.manifest.kind === 'geocube' && sketch.manifest.air !== undefined) {
    const sun = payload.sky && !payload.sky.space && Array.isArray(payload.sky.sun?.dir) ? payload.sky.sun.dir : null;
    // (inside is what the page is, a room's form or a cavern, never the sun's absence: a night outside has none)
    const inside = !!payload.form?.room || (payload.anchors || []).some((a) => a && a.kind === 'cavern');
    const A = readAtmosphere(sketch.manifest.air, { where: inside ? 'inside' : sketch.manifest.show === 'geocity' ? 'city' : 'outside' });
    if (A && !unshaded && viewOpts.paint !== true && ERAS[era]?.surface === 'form') {
      const spawn = Array.isArray(payload.walk?.spawn) ? payload.walk.spawn : null;
      // (a room's air is the colour of the room's own light, not the sky's: roomAirColour; a cavern keeps its page's dark)
      // (the recipe's own colour wins: a neon night's air the glow of its lights)
      const room = payload.form?.room, colour = A.colour ?? (room && Array.isArray(room.ambient) ? roomAirColour(room) : null);
      payload.air = atmosphereInput(A, { base: spawn && Number.isFinite(spawn[2]) ? spawn[2] : 0, sun: inside ? null : sun, unit: payload.metersPerUnit || 1, colour });
    }
  }
  // THE CUBE'S AIR (era/cube-air.js): a cube that names its outside's `light.air` is seen through it in either era, its
  // colour solved at the land's value and warmer toward the sun; a recipe's own `air`, or `sea`, says otherwise. Absent
  // the word, nothing: every page as it was
  if (payload && !payload.air && sketch.manifest.kind === 'geocube' && sketch.manifest.air === undefined && sketch.manifest.sea === undefined && !unshaded && viewOpts.paint !== true
    && !payload.form?.room && !(payload.anchors || []).some((a) => a && a.kind === 'cavern')) {
    const CA = geocubeAirOf(sketch.manifest, { readCube });
    if (CA) {
      const A = readAtmosphere(CA.air, { where: sketch.manifest.show === 'geocity' ? 'city' : 'outside' });
      const sun = payload.sky && !payload.sky.space && Array.isArray(payload.sky.sun?.dir) ? payload.sky.sun.dir : null;
      const spawn = Array.isArray(payload.walk?.spawn) ? payload.walk.spawn : null;
      payload.air = atmosphereInput(A, { base: spawn && Number.isFinite(spawn[2]) ? spawn[2] : 0, sun, unit: payload.metersPerUnit || 1, colour: A.colour, toward: CA.toward, keepSky: true });
      if (payload.geocube) payload.geocube = { ...payload.geocube, air: CA.readout };
      // (its motes, where it names them: sunlit over the play round the walk's spawn, scene/channels/motes.js)
      if (CA.motes && !payload.motes) payload.motes = cubeMotesInput(CA.motes, { at: spawn && spawn.length === 3 ? spawn : [0, 0, 0], unit: payload.metersPerUnit || 1 });
    }
  }
  // THE CUBE'S CALM (era/geocube.js `calm`): the near softened by the frame pass on its outside's pages, in either era,
  // in the page's units
  if (payload && !unshaded && viewOpts.paint !== true && (sketch.manifest.kind === 'geocube' || sketch.manifest.kind === 'stage')) {
    const N = geocubeCalmOf(sketch.manifest, { readCube });
    if (N) payload.near = { px: N.px, reach: Math.round((N.reach / (payload.metersPerUnit || 1)) * 1e4) / 1e4 };
  }
  // THE SEA a gen-7 geocube page is seen through (channels/sea.js): the recipe's `sea`, its land (or its flooded hall, room
  // or cavern) put under water by light alone: the sun's light at a depth colour by colour, the water along the view,
  // caustics, shafts, the surface from below, lamps and snow. Read on any geocube read (a bad word refuses there too);
  // drawn on a gen-7 page alone. Under the sea there is no air: the two are not asked together
  if (payload && sketch.manifest.kind === 'geocube' && sketch.manifest.sea !== undefined) {
    const inside = !!payload.form?.room || (payload.anchors || []).some((a) => a && a.kind === 'cavern');
    const S = readSea(sketch.manifest.sea, { inside });
    if (S && sketch.manifest.air !== undefined && sketch.manifest.air !== null && sketch.manifest.air !== false) throw new Error('sea and air are not asked together: under the sea there is no air (how far the water is seen through is sea.visibility)');
    if (S && !unshaded && viewOpts.paint !== true && ERAS[era]?.surface === 'form') {
      const spawn = Array.isArray(payload.walk?.spawn) ? payload.walk.spawn : null, sun = payload.sky && !payload.sky.space && Array.isArray(payload.sky.sun?.dir) ? payload.sky.sun.dir : null;
      // (the depth is the water over the walk's ground: the spawn stands an eye's height over it)
      payload.sea = seaInput(S, { base: spawn && Number.isFinite(spawn[2]) ? spawn[2] - (Number.isFinite(payload.walk.minEye) ? payload.walk.minEye : 0) : 0, sun: inside ? null : sun, unit: payload.metersPerUnit || 1 });
    }
  }
  // WHAT GROWS ON THE BED (marine/, channels/marine.js): the biocube's `flora.marine` (the recipe's biocube, else the
  // cube's), laid as an aquarium is along the trail on the land as built: its rocks, what grows on them, round them, in
  // stands and in drifts, by the sea's zone and depth where the recipe has a sea. Read on any geocube read; drawn on a
  // gen-7 page alone
  if (payload && sketch.manifest.kind === 'geocube') {
    const bio = sketch.manifest.biocube ?? readGeocube(sketch.manifest.cube).biocube, B0 = bio ? readBiocube(bio) : null, ask = B0?.flora?.marine ?? null, seaAsk = B0?.fauna?.sea ?? null;
    let laid = null, comp0 = null, marineSaid = null;
    if (ask) {
      const S = sketch.manifest.sea !== undefined ? readSea(sketch.manifest.sea) : null, comp = readMarine(ask, { zone: S?.zone ?? null, depth: S?.depth ?? null });
      if (comp && !unshaded && viewOpts.paint !== true && ERAS[era]?.surface === 'form') {
        const placed = placeMarine(comp, seabedGrid(payload.faces), { seed: sketch.manifest.seed ?? 1 });
        const input = marineInput(placed, { sun: payload.sky && !payload.sky.space && Array.isArray(payload.sky.sun?.dir) ? payload.sky.sun.dir : null, light: payload.form?.land?.light ?? null });
        if (input) { payload.marine = input; marineSaid = placed.readout; }
        laid = placed; comp0 = comp;
      }
    }
    // WHO LIVES THERE (marine/fauna.js, worlds/marine-fauna.js): the biocube's `fauna.sea`, the encyclopedia's sea animals
    // called by the laws of the call (depth, room, habitat, the pyramid) for the flora's mix and the sea's depth, each
    // on a loop by its habit round the seats the flora laid (its rocks, its anemones); drawn by the walkers channel
    if (seaAsk && sketch.manifest.sea !== undefined && !unshaded && viewOpts.paint !== true && ERAS[era]?.surface === 'form') {
      const S = readSea(sketch.manifest.sea), grid = seabedGrid(payload.faces), sites = laid?.sites ?? { rocks: [], anemones: [], trail: [...grid.trail].map((k) => grid.cells.get(k)).filter(Boolean) };
      const called = castMarine(seaAsk, { mix: comp0?.mix ?? null, depth: S.depth, has: { rock: sites.rocks.length, anemone: sites.anemones.length }, lengthOf: marineLength, seed: sketch.manifest.seed ?? 1 });
      const spawn = Array.isArray(payload.walk?.spawn) ? payload.walk.spawn : null, base = spawn ? spawn[2] - (Number.isFinite(payload.walk.minEye) ? payload.walk.minEye : 0) : 0;
      // (each called animal's rig, built once a species and kept: its bones are what the page poses a frame, the budget's measure)
      const rigs = {}; for (const c of called.cast) rigs[c.species] = await marineFigure(c);
      const placed = placeMarineFauna(called.cast, { z: grid.z, ...sites, surface: base + S.depth / (payload.metersPerUnit || 1), seed: seaAsk.seed ?? sketch.manifest.seed ?? 1, bonesOf: (sp) => rigs[sp].bones.length });
      await lowerMarineFauna(payload, placed);
      marineSaid = { ...(marineSaid ?? {}), fauna: { cast: called.cast.map(({ species, lives, count }) => ({ species, lives, count })), ...placed.readout, ...(called.left.length ? { left: called.left } : {}), ...(called.offered.length ? { offered: called.offered } : {}) } };
    }
    // (said in the geocube's own readout, where the agent reads what was laid, what was left out and why, and who else lives there)
    if (marineSaid && payload.geocube) payload.geocube = { ...payload.geocube, marine: marineSaid };
  }
  // (where the plants stand is the form render's read alone: never on a page)
  if (payload && payload.plants) delete payload.plants;
  if (payload && payload.dunes) delete payload.dunes;
  if (payload && payload.snowMap) delete payload.snowMap;
  // crystal light (crystal-rig R3): lamps whose beams pass through the world's crystals, each gem an operator. Any
  // world can carry it; emitThreeWorld resolves it against the faces. Opt-in; absent ⇒ byte-identical.
  // effect light (scene/effect-light.js): what a world's beams and moments throw on it, by rule. Opt-in: one word.
  // The effects' style floor (scene/effect-style.js): every beam and explosion raised to it, by rule. Opt-in: one word,
  // or a composed floor (scene/juice-style.js: { register: anime | western, flavor: the game type, …dials }). Both are
  // laid on the world's events here, and again on the events its play's cues make below (which are built afresh)
  const fxOnto = async (events) => {
    let out = events;
    if (sketch.manifest.fxLight !== undefined) {
      if (typeof sketch.manifest.fxLight !== 'boolean') throw new Error('fxLight is true (the light a world\'s beams, puffs and explosions throw on it, by rule) or false');
      if (sketch.manifest.fxLight && out) out = { ...out, fxLight: true };
    }
    if (sketch.manifest.fxStyle === undefined) return out;
    const fxs = sketch.manifest.fxStyle;
    if (typeof fxs !== 'boolean' && !(fxs && typeof fxs === 'object' && !Array.isArray(fxs))) throw new Error('fxStyle is true (every beam and explosion raised to the effects\' style floor, by rule), false, or { register?, flavor?, …dials } (the floor composed for the game: scene/juice-style.js)');
    if (fxs === true && out) return { ...out, fxStyle: true };
    if (!fxs) return out;
    const { readJuiceStyle, fidelityOfRead, particleDirection } = await import('@/lib/graph/scene/juice-style.js');
    const S = readJuiceStyle(fxs);
    if (payload) payload.particleStyle = particleDirection(S, era, sketch.manifest.seed);
    if (!out) return out;
    // (a floor at the era's fidelity is drawn at the read's: the sixth generation's paint, the seventh's form)
    out = { ...out, fxStyle: S.fidelity ? { ...S, fidelity: fidelityOfRead(S.fidelity, era) } : S };
    // on the flow (rupa-vayo, rupa/vayo.js): the air its effects move in is the world's one wind (its physics' own when it
    // names one), at 10 m; a still world's is still
    if (S.flow) {
      const W = (sketch.manifest.matter && sketch.manifest.matter.wind) || physicsWind(sketch.manifest.wind);
      const sp = W && W.speed > 0 ? W.speed : 0, d = W && Array.isArray(W.dir) ? Math.atan2(W.dir[1], W.dir[0]) : (((W && W.dir) || 0) * Math.PI) / 180;
      if (sp > 0) out = { ...out, flowWind: [Math.round(sp * Math.cos(d) * 1000) / 1000, Math.round(sp * Math.sin(d) * 1000) / 1000] };
    }
    return out;
  };
  if (payload && payload.events) payload.events = await fxOnto(payload.events);
  else if (payload) await fxOnto(null);   // (checked all the same)
  if (payload && sketch.manifest.crystalLight) {
    const { validateCrystalLight } = await import('@/lib/graph/scene/crystal-rig.js');
    const errs = validateCrystalLight(sketch.manifest.crystalLight);
    if (errs.length) throw new Error(`crystalLight is invalid — see get_solid_vocab({ id: 'workbench' }), "Light rigs":\n- ${errs.join('\n- ')}`);
    payload.crystalLight = sketch.manifest.crystalLight;
  }
  // fire (flame-depiction): live flames that light the world. A kind that knows where its fires are hands them over as
  // payload.fireSources (a dungeon's chambers and tunnels; a terrain's sources set on the ground); `fire.sources` with
  // a 3D `at` add to them anywhere. Opt-in; absent ⇒ byte-identical.
  // A play block's burning statuses (playscape elements burning / blaze) add a fire per body they may set alight.
  // (and a status a body is born under: a foe's base state)
  const bornAlight = Array.isArray(sketch.manifest.entities) && sketch.manifest.entities.some((e) => e && e.body && e.body.born && e.body.born.statuses && Object.keys(e.body.born.statuses).length);
  const bodyFire = payload && (sketch.manifest.play || bornAlight) ? (await import('@/lib/graph/playscape/elements/body-fire.js')).bodyFires(sketch.manifest.play, sketch.manifest.entities) : [];
  // (a page that lights its own, a glyph map's play layer's fire markers, level/play-layer.js: `fireLit`, no `fire` asked)
  if (payload && (sketch.manifest.fire || bodyFire.length || payload.fireLit)) {
    const { validateFire, resolveFire, firePageChannel } = await import('@/lib/graph/fire/fire.js');
    const errs = validateFire(sketch.manifest.fire);
    if (errs.length) throw new Error(`fire is invalid — see get_view_vocab({ id: 'dungeon' }) or ({ id: 'terrain' }), "Fire":\n- ${errs.join('\n- ')}`);
    const placed = [...(payload.fireSources || []), ...bodyFire];
    const r = resolveFire(sketch.manifest.fire || {}, placed, { explicit: !payload.fireSourcesAll, spread: payload.fireSpread || null });
    if (r) payload.fire = firePageChannel(r, { terrainAir: !!payload.terrain, day: payload.sky && Number.isFinite(payload.sky.day) ? payload.sky.day : 0 });
  }
  if (payload) { delete payload.fireSources; delete payload.fireSourcesAll; delete payload.fireSpread; delete payload.fireLit; }
  if (payload && Array.isArray(sketch.manifest.entities) && sketch.manifest.entities.length) {
    payload.entities = sketch.manifest.entities;
    if (sketch.manifest.camera && sketch.manifest.camera.rule) payload.camera = sketch.manifest.camera;
    // (a chase that asks a tall room's pull-back, `tall: true | { from?, … }`, controllable/rules-basic.js: the stage's
    // rooms that stand over its `from`, as boxes; a world with none so tall drops the word and its page is as it was)
    if (payload.camera && payload.camera.tall !== undefined) {
      const { tall, ...cam } = payload.camera, T = tall && typeof tall === 'object' ? tall : {}, from = T.from ?? 7;
      const rooms = tall ? (payload.rooms || []).filter((q) => q && q.box && q.h > from).map((q) => [q.box.min[0], q.box.min[1], q.box.max[0], q.box.max[1], q.h]) : [];
      payload.camera = rooms.length ? { ...cam, tall: { ...T, rooms } } : cam;
    }
    // suit switcher: `pilot` names the initially-piloted `pilotable` entity (default: the first one)
    if (typeof sketch.manifest.pilot === 'string') payload.pilot = sketch.manifest.pilot;
    // spectate: NO pilot — the whole cast runs its ai brain and the
    // operator watches from a glide/follow spectator camera (WASD free-fly, Tab cycles the watched
    // fighter). Opt-in; absent ⇒ the world seats a pilot as before (byte-identical).
    if (sketch.manifest.spectate === true) payload.spectate = true;
    // SEATS (docs/local-multiplayer-principles.md): `seats: { bodies, max?, join?, drop?, floor? }`, the pilotable bodies seats 2 to 4 take, each
    // a player's own controller on the page (scene/channels/controllable seatsScript). Opt-in; absent ⇒ byte-identical.
    if (sketch.manifest.seats !== undefined) payload.seats = readSeats(sketch.manifest.seats, sketch.manifest.entities, payload.pilot);
    // AI-attack switch: `ai:'off'` loads the world passive (ai-ambient suits stand down until the
    // G / HUD toggle wakes them); absent ⇒ authored ai runs from load.
    if (typeof sketch.manifest.ai === 'string') payload.ai = sketch.manifest.ai;
    // lateral blocking: analytic AABB colliders (the invisible collision hull under the visual
    // faces) — the platform rule ejects the suit's footprint from them.
    if (Array.isArray(sketch.manifest.colliders) && sketch.manifest.colliders.length) payload.colliders = sketch.manifest.colliders;
    // structures (above): a box for each tier and plinth step of each tower, so a walker stands on its terraces
    if (structureColliders.length) payload.colliders = [...(payload.colliders || []), ...structureColliders];
    // a placed model stood `solid` (the meshRef block above): its box joins them
    if (meshColliders.length) payload.colliders = [...(payload.colliders || []), ...meshColliders];
    if (parkedColliders.length) payload.colliders = [...(payload.colliders || []), ...parkedColliders];
    // (and the crawl spaces under them, `crawl: true`: veils the runtime's sight reads, worlds/controllable/veil.js `under`)
    if (parkedUnders) payload.veils = [...(payload.veils ?? []), ...parkedUnders];
    // blocks (playscape/terrain.js standBlocks): forms the level stands in its stage, solid and drawn (a shooter's
    // cover: low walls, crates). Absent ⇒ byte-identical.
    const rolls = sketch.manifest.roll != null ? readRoll(sketch.manifest.roll, { blocks: sketch.manifest.blocks, pickups: pickupsOf(sketch.manifest.game && sketch.manifest.game.mechanics) }) : null;
    let rolledThings = {};
    // (a greybox's `blocks` are its blockout, drawn and collided by its own kind, level/greybox-scene.js: never cover)
    if (sketch.manifest.kind !== 'greybox' && Array.isArray(sketch.manifest.blocks) && sketch.manifest.blocks.length) {
      // a ROLL (below): the blocks its seed may leave out are things of their own, stood by the runtime
      const B = standBlocks(sketch.manifest.blocks, { seed: Number.isInteger(sketch.manifest.seed) ? sketch.manifest.seed : 1, ...(rolls && (rolls.cover || rolls.pattern) ? { rolled: rolledIds(rolls) } : {}) });
      payload.faces = [...(payload.faces || []), ...B.faces];
      payload.colliders = [...(payload.colliders || []), ...B.colliders];
      if (rolls && (rolls.cover || rolls.pattern)) rolledThings = B.things;
    }
    // the level's ROLL (game/roll.js): what its seed picks on it (its cover, its items, its start), in the runtime's
    // shape; the page carries the roll's engine only then. Absent ⇒ byte-identical.
    if (rolls) payload.roll = { ...(rolls.cover ? { cover: rolls.cover } : {}), ...(rolls.pattern ? { pattern: rolls.pattern } : {}), ...(rolls.cover || rolls.pattern ? { things: rolledThings } : {}), ...(rolls.items || rolls.with ? { items: rolls.items ?? [], ...(rolls.with ? { with: rolls.with } : {}), at: Object.fromEntries(pickupsOf(sketch.manifest.game && sketch.manifest.game.mechanics).map((p) => [p.zone, p.at])) } : {}), ...(rolls.start ? { start: rolls.start } : {}) };
    // what moves in a level's scenery (gameworld/course-scenery.js: a train along its viaduct): the mover channel's own rows. Absent ⇒ nothing
    if (Array.isArray(sketch.manifest.sceneryMovers) && sketch.manifest.sceneryMovers.length) payload.movers = [...(payload.movers || []), ...sketch.manifest.sceneryMovers];
    // a course's touch (scene/channels/controllable/touch.js): its lanes and its hero's sideways push, for a screen's swipes
    if (sketch.manifest.courseTouch) payload.courseTouch = sketch.manifest.courseTouch;
    // the level's in-play HUD on mana-ui (scene/channels/mana-hud.js): its spec, its theme, what it reads. Absent ⇒ not a byte
    if (sketch.manifest.manaHud) payload.manaHud = sketch.manifest.manaHud;
    // a planned map's own map (gameworld/city-map.js planMap, levels.js `mapUi`): its radar and its map on M, mana-ui's in
    // the game's look. Absent ⇒ not a byte
    if (sketch.manifest.kind === 'map' && sketch.manifest.mapUi && !payload.cityMap) {
      const { theme, ...mapUi } = sketch.manifest.mapUi, M = (await import('@/lib/graph/gameworld/city-map.js')).planMap(sketch.manifest.level, mapUi);
      if (M) payload.cityMap = { ...M, ...(theme !== undefined ? { theme } : { theme: null }) };
    }
    // hangar: the non-combat suit-stepper menu — an ordered list of
    // display-entity suits { id, name } the emitted controllable runtime cycles (◀/▶). Opt-in; absent
    // ⇒ no menu emitted (byte-identical).
    if (sketch.manifest.hangar && typeof sketch.manifest.hangar === 'object') payload.hangar = sketch.manifest.hangar;
    // match: the scored-bout layer — kills credited, respawns, first
    // to killTarget wins (scoreboard + result HUD in the emitted runtime). Opt-in; absent ⇒ byte-identical.
    if (sketch.manifest.match && typeof sketch.manifest.match === 'object') payload.match = sketch.manifest.match;
    // target lock: `lock: true | { range, cone, release, aimRate, los, pitch }`
    // — the pilot locks onto a hittable and is steered to face it; `camera.lockTrack` frames the
    // pair. Opt-in; absent ⇒ byte-identical.
    if (sketch.manifest.lock === true || (sketch.manifest.lock && typeof sketch.manifest.lock === 'object')) payload.lock = sketch.manifest.lock;
    // projectile smoke: pooled billow-sprite puffs on the bazooka/grenade fire trail + a seeded
    // rolling cloud at each detonation, read off the engine's projectiles/bursts records. `true`
    // or a tuning object { max, spacing, alpha, burstCount, trailTint, burstTint }. Opt-in;
    // absent ⇒ byte-identical (the smoke-test experiment map is the first consumer).
    if (sketch.manifest.smoke) payload.smoke = sketch.manifest.smoke;
    // wreck finisher (dev-rules sequence): a destroyed suit's death burst is DEFERRED until its
    // topple fall settles, then the wreck DETONATES (staggering + smoking) and VANISHES — fall →
    // boom → gone, instead of the instant blast that leaves a persistent wreck. `true` or a tuning
    // object { delay } (seconds the settled wreck lingers before it blows). Non-match worlds only
    // (a match owns its own corpse-window → respawn lifecycle). Opt-in; absent ⇒ byte-identical.
    if (sketch.manifest.wreckExplodes) payload.wreckExplodes = sketch.manifest.wreckExplodes;
    // breakability (playscape/destruct/breakability.js): how much the game lets break, a convention by degree
    // (`destruction` on the level; a game's degree is copied onto its levels when they are composed); the breakable
    // things become the runtime's blocks, their faces their own render group, their colliders the blocks'; each is
    // pre-cut into the pieces the page swaps in when it breaks. Absent or
    // 'none' ⇒ nothing breaks, byte-identical.
    const destruction = readDegree(sketch.manifest.destruction, 'destruction');
    // under `physical`, a world painted by a geocube breaks by the cube's matter (era/geocube.js cubeMatter: read off its skins)
    // (a physical geocity's near ring, geocity/scene.js: its nearest buildings as shell houses, each its eave, its own face
    // groups and its finish's word, coarse panels for a city's masses; rupa/shell-blocks.js makes them walls and a roof)
    if (destruction === 'physical' && Array.isArray(payload.physicalRing) && payload.physicalRing.length) {
      payload.colliders = [...(payload.colliders || []), ...payload.physicalRing.map((b) => ({ min: b.min, max: b.max, of: `${b.id}:house`, eave: b.eave, group: b.group, coarse: true, ...(b.word ? { word: b.word } : {}), ...(b.flat ? { flat: true } : {}) }))];
    }
    const cubeMatterOf = destruction === 'physical' ? geocubeMatterOf(sketch.manifest) : null;
    // (a town's houses break as the settlement they were built from: its style's words, era/geocube.js settlementMatter)
    const townMatterOf = destruction === 'physical' ? geocubeTownMatterOf(sketch.manifest, payload) : null;
    // (a room's debris heaps, era/skandart.js, as LOOSE things under any degree: each its own faces and a walk-through
    // breakable, worlds/controllable/loose.js; struck, it is gone. No heaps, nothing changes)
    const looseSk = destruction && destruction !== 'none' ? skandartLoose(payload.repeats || []) : null;
    if (looseSk) { payload.faces = [...(payload.faces || []), ...looseSk.faces]; payload.repeats = looseSk.repeats; payload.loose = looseSk.loose; }
    // (and a land's: a trail's rockfall, its trees' fallen wood, its drifts, a cave's heaps, each named on its faces)
    const looseLand = destruction && destruction !== 'none' ? landLoose(payload.faces || []) : null;
    if (looseLand) { payload.faces = looseLand.faces; payload.loose = [...(payload.loose || []), ...looseLand.loose]; }
    // (A TAKEN CAR'S DRIVERS, worlds/controllable/drivers.js: the level's pool of them, its world's own)
    if (sketch.manifest.drivers) payload.drivers = sketch.manifest.drivers;
    // A MOVER'S HOUSE (worlds/controllable/heave.js, a stage's `heave`): every piece of its rooms liftable, each its
    // collider's box and its faces a render group of its own (`heave:<id>`, the page moves it as the runtime carries it);
    // `pieces: 'props'` every solid prop the stage stood (but its plot's own: a find, a prize, a sign), else the ids named.
    // Absent, nothing changes
    if (sketch.manifest.heave) {
      const H = sketch.manifest.heave, props = new Set((payload.anchors ?? []).filter((a) => a && a.kind === 'prop' && a.solid && !/\/(find|prize|sign)(@\d+)?$/.test(a.id)).map((a) => a.id));
      const want = H.pieces === 'props' || H.pieces === undefined ? props : new Set(H.pieces);
      const boxes = new Map((payload.colliders ?? []).filter((c) => c && typeof c.of === 'string' && want.has(c.of)).map((c) => [c.of, c]));
      const forms = new Map((payload.anchors ?? []).filter((a) => a && boxes.has(a.id)).map((a) => [a.id, a]));
      const pieces = [...boxes.keys()].sort().map((id) => ({ id, min: [...boxes.get(id).min], max: [...boxes.get(id).max], name: H.names?.[id] ?? heaveName(id, forms.get(id)) }));
      if (pieces.length) {
        payload.faces = payload.faces.map((f) => (f && boxes.has(f.node) ? { ...f, group: `heave:${f.node}` } : f));
        payload.heave = { pieces, ...(H.drop ? { drop: H.drop } : {}) };
      }
    }
    const broken = breakablesOf(payload, destruction, destruction === 'physical' ? { matterOf: cubeMatterOf } : {});
    // under `physical`, the big things too (rupa/shell-blocks.js): a structure's tiers in courses, its rings in wall-thick
    // cells, a town's shell houses as walls and a roof, each on a footing; and the load at minute zero (rupa loadAudit)
    const shells = destruction === 'physical'
      ? shellBlocks({ faces: broken ? broken.faces : payload.faces, colliders: broken ? broken.colliders : payload.colliders }, { rings: structureRings, matterOf: cubeMatterOf || townMatterOf ? { ...(cubeMatterOf || {}), ...(townMatterOf ? { town: townMatterOf } : {}) } : null })
      : null;
    // and its trees (rupa/tree-blocks.js): each built near the trail a trunk in courses and a crown, breaking, burning and
    // thrown by a storm (the stage's `physicalTrees`, carried only under physical, then taken off the payload)
    const facesSoFar = shells ? shells.faces : broken ? broken.faces : payload.faces;
    const treeSet = destruction === 'physical' && Array.isArray(payload.physicalTrees) ? treeBlocks(payload.physicalTrees, facesSoFar, { matterOf: cubeMatterOf }) : null;
    if (payload.physicalTrees !== undefined) delete payload.physicalTrees;
    // and a space map's fleet (fleet/build.js: capital ships and stations, each a block a piece, welded back to its
    // anchor and weightless: `matter.g` 0); not under physical, its faces stand and its blocks are plain colliders
    const fleetSet = Array.isArray(payload.physicalFleet) ? fleetPayload(payload.physicalFleet, { physical: destruction === 'physical' }) : null;
    if (payload.physicalFleet !== undefined) delete payload.physicalFleet;
    if (fleetSet && destruction !== 'physical') { payload.faces = [...(payload.faces || []), ...fleetSet.faces]; payload.colliders = [...(payload.colliders || []), ...fleetSet.colliders]; }
    const fleetOn = fleetSet && destruction === 'physical' ? fleetSet : null;
    // (its plating's kibble: each block's level, drawn by the page's hull-kibble channel)
    if (fleetSet && fleetSet.kibble) payload.kibble = fleetSet.kibble;
    if ((broken && broken.breakables.length) || shells || treeSet || fleetOn) {
      const faces = [...(treeSet ? treeSet.faces : facesSoFar || []), ...(fleetOn ? fleetOn.faces : [])], colliders = [...(shells ? shells.colliders : broken ? broken.colliders : payload.colliders || []), ...(treeSet ? treeSet.footings : [])];
      const breakables = [...(broken ? broken.breakables : []), ...(shells ? shells.breakables : []), ...(treeSet ? treeSet.breakables : []), ...(fleetOn ? fleetOn.breakables : [])];
      payload.faces = faces; payload.colliders = colliders; payload.breakables = breakables; payload.breakPieces = piecesOf(breakables, faces, shells || treeSet || fleetOn ? { share: true } : {});
      // (payload metadata, not drawn: what was built stands by itself, or what falls at once, is crushed, or sags)
      if (destruction === 'physical') payload.rupaAudit = { ...loadAudit(breakables, { colliders }), ...(shells ? { shells: shells.groups } : {}), ...(treeSet ? { trees: treeSet.trees.length } : {}) };
    }
    // (the loose things' pieces, pre-cut as a block's are, in their own colour: what the page scatters as one dissipates)
    if (payload.loose) payload.breakPieces = { ...(payload.breakPieces || {}), ...piecesOf(payload.loose, payload.faces) };
    // destructible physics (rupa/, `destruction: 'physical'`): the blocks carry their matter (breakablesOf), and the
    // level's `matter` says how hard the world's blows land ({ power?, swing?, shot?, blastZ? }); the page composes the
    // opt-in rupa builder. Any other degree ⇒ no key, byte-identical.
    // (an object's metal panels, rupa/panels.js: resolved to their plates and their metal's numbers; refused by name if not)
    const panelled = destruction === 'physical' && Array.isArray(payload.entities) && payload.entities.some((e) => e && e.panels != null && e.panels !== false);
    if (panelled) payload.entities = payload.entities.map((e) => (e && e.panels != null && e.panels !== false ? { ...e, panels: readPanels(e) } : e));
    if (destruction === 'physical' && (payload.breakables || payload.physicalGround || panelled)) {
      payload.rupa = readMatterSpec(sketch.manifest.matter, 'matter');
      // (its land as a soil grid the page digs, rupa/ground-grid.js, from the stage's landform and substrate)
      const ground = groundGrid(payload.physicalGround);
      if (ground) {
        // (and its still water, the stage's lake and sea: on the grid, and as pools what falls in floats or sinks in)
        const water = waterBodies(payload.anchors);
        if (water.length) {
          ground.water = water;
          payload.rupa.pools = [...(payload.rupa.pools || []), ...readMatterSpec({ pools: water.map((w) => ({ min: w.min, max: [w.max[0], w.max[1], w.level], liquid: 'water' })) }, 'water').pools];
        }
        payload.rupa.ground = ground;
      }
      // one wind (rupa/one-wind.js): the level's own `wind`, the one its plants, grass and cloth sway in, is the air its
      // blocks, dust, smoke and leaves feel, matched at 2 m and 10 m; the level's `matter.wind` overrides it for the physics
      if (!payload.rupa.wind && sketch.manifest.wind) { const w = physicsWind(sketch.manifest.wind); if (w) payload.rupa.wind = w; }
      // (its trees: each its blocks and the wind that snaps it, for the runtime's storm)
      if (treeSet && treeSet.trees.length) payload.rupa.trees = treeSet.trees;
      // what each striker strikes with (a tool word on its rule): checked here, read by the page as given
      for (const e of payload.entities || []) if (e && e.rule && e.rule.strikeTool !== undefined) readTool(e.rule.strikeTool, `${e.id || 'entity'}.rule.strikeTool`);
      // what can burn carries its own flame (fire/fire.js blockFires), off until it catches; added to the level's fire
      if ((payload.breakables || []).some((b) => b.burnRate > 0)) {
        const { blockFires, firePageChannel } = await import('@/lib/graph/fire/fire.js');
        const had = payload.fire && Array.isArray(payload.fire.sources) ? payload.fire.sources : [], more = blockFires(payload.breakables, { from: had.length });
        if (more.length) payload.fire = payload.fire ? { ...payload.fire, sources: [...had, ...more] }
          : firePageChannel({ embers: true, smoke: true, light: 1, sources: more }, { terrainAir: !!payload.terrain, day: payload.sky && Number.isFinite(payload.sky.day) ? payload.sky.day : 0 });
      }
    }
    // on the flow (rupa-vayo), a blast's air reaches the world's fires: it fans them or blows them out
    // (worlds/controllable/vayo-air.js; the fire channel's `gusts`). A world not on the flow, or with no fires, keeps its bytes
    { const fxs = sketch.manifest.fxStyle;
      if (payload && payload.fire && Array.isArray(payload.fire.sources) && payload.fire.sources.length && fxs && typeof fxs === 'object' && fxs.flow) payload.fire = { ...payload.fire, gusts: true }; }
    // knockback apart from damage (worlds/controllable/knock.js): the level's own (`knockback`); the attacks that carry
    // their own kinetic or impact are found where the page is emitted (scene-three.js). Neither ⇒ no byte of it
    if (payload && sketch.manifest.knockback !== undefined && sketch.manifest.knockback !== false) {
      const { readKnockback } = await import('@/lib/graph/rupa/knock.js');
      payload.knock = readKnockback(sketch.manifest.knockback);
    }
    // a hero's vayo moves (special abilities on its own air, rupa/vayo-move.js): checked here, moved by the page
    if ((payload?.entities || []).some((e) => e && e.rule && e.rule.vayo !== undefined)) {
      const { readVayo } = await import('@/lib/graph/rupa/vayo-move.js');
      for (const e of payload.entities) if (e && e.rule && e.rule.vayo !== undefined) readVayo(e.rule.vayo, `${e.id || 'entity'}.rule.vayo`);
    }
    // scars (cosmetic damage): a map that may not change still shows what blows would do to it (rupa/index.js
    // readScarsSpec: its ground's soil and its walls' matter, from the world's cube unless named). Absent ⇒ no byte
    // (outdoors, the ground a crater is painted in is the land's own: its commonest ground off the path, the cube's readout,
    // era/substrate.js; a cube that names its ground keeps it)
    const scarCube = () => { const C = geocubeMatterOf(sketch.manifest), land = groundOfShares(payload.geocube?.substrate); return land && !(C?.ground?.why === 'the cube says so') ? { ...(C || {}), ground: land } : C; };
    const scars = sketch.manifest.scars ? readScarsSpec(sketch.manifest.scars, { cube: scarCube() }) : null;
    if (scars) payload.rupa = { ...(payload.rupa || readMatterSpec(sketch.manifest.matter, 'matter')), scars };
    // tutorial: the scripted teaching layer — ordered prompt+goal steps
    // the engine director advances by edge-detecting the sim; the director is the level terminal
    // (tutorial levels run no match). Opt-in; absent ⇒ byte-identical.
    if (sketch.manifest.tutorial && typeof sketch.manifest.tutorial === 'object') payload.tutorial = sketch.manifest.tutorial;
    // aiDifficulty: mint-time tier seed ('easy' | 'medium' | 'max') for worlds whose difficulty is
    // authored rather than shell-picked (tutorial levels); the game-params seam still overrides.
    if (typeof sketch.manifest.aiDifficulty === 'string') payload.aiDifficulty = sketch.manifest.aiDifficulty;
    // commander: who drives the bodies marked `rule.commanded` ({ port, period, url, hook };
    // worlds/controllable/commander.js). Page-only; no commanded body ⇒ byte-identical.
    if (sketch.manifest.commander && typeof sketch.manifest.commander === 'object') payload.commander = sketch.manifest.commander;
    payload.nonBakeable = true;
    const figs = sketch.manifest.figures;
    // A MACHINE'S JUICE AT ITS FIDELITY (car-designer/juice.js rigFidelity): the world's composed floor's (at the read's
    // era), else the venue's drawing (a voxel kit or venue its blocks, an anime venue its cel discs), else the read's era
    // (gen-7 its bloom). The sixth generation's paint is the page's own: the juice as it was
    const atRigFidelity = async (fig) => {
      if (!fig || !fig.juice) return fig;
      const m = sketch.manifest, { rigFidelity } = await import('@/lib/graph/car-designer/juice.js');
      const fxs = m.fxStyle && typeof m.fxStyle === 'object' ? m.fxStyle : null;
      const floor = fxs && fxs.fidelity ? (await import('@/lib/graph/scene/juice-style.js')).fidelityOfRead(fxs.fidelity, era) : undefined;
      const v = m.scape && m.scape.venue, { STADIUM_PRESETS } = await import('@/lib/graph/stadium/stadium-words.js');
      const venueLook = typeof v === 'string' ? STADIUM_PRESETS[v]?.look : v && typeof v === 'object' ? v.look ?? STADIUM_PRESETS[v.preset]?.look : undefined;
      const f = rigFidelity({ floor, pole: m.kit && m.kit.pole, venueLook, era });
      return f === 'paint' ? fig : { ...fig, juice: { ...fig.juice, fidelity: f } };
    };
    if (figs && typeof figs === 'object') {
      // (the kind's own ambient walkers keep their rigs, a played district's people: world-kinds.js attachCityWalkers;
      // a scene with none starts empty, as it always did)
      const ambient = Array.isArray(payload.walkers) && payload.figures ? Object.fromEntries(Object.entries(payload.figures).filter(([k]) => payload.walkers.some((w) => w && w.figure === k))) : {};
      payload.figures = { ...ambient };
      let poseNames = null;
      // THE SCENES' TAKES (playscape/ui/scene-takes.js): a page whose scenes are written as scripts gives each figure that
      // plays in them its acts and face takes, blocked on the stage the scripts are lowered on below (lowerPlay). None ⇒
      // nothing is computed, byte-identical
      const { hasScripts } = await import('@/lib/graph/playscape/ui/scene-script.js');
      const takesOf = hasScripts(sketch.manifest.play) || sketch.manifest.play?.scenes?.some(s => s?.performance) ? (await import('@/lib/graph/playscape/ui/scene-takes.js')).sceneTakes(sketch.manifest, { anchors: mapAnchors, player: Array.isArray(sketch.manifest.entities) ? deriveLevelPlayer(sketch.manifest).player : null }) : null;
      // THE TALKING FACES (playscape/ui/talk-lines.js): a page whose scenes have lines said by a hero with a talking face
      // (realistic or anime) gives that figure each line's face take, read off the same program the page plays (lowerPlay's).
      // None ⇒ nothing is computed, byte-identical
      const { talkHeadOf, talkLines } = await import('@/lib/graph/playscape/ui/talk-lines.js');
      const talksOf = Array.isArray(sketch.manifest.play?.scenes) && Object.values(figs).some((f) => f && talkHeadOf(f.hero))
        ? talkLines(sketch.manifest, (await import('@/lib/graph/playscape/ui/scenes.js')).sceneProgram((await import('@/lib/graph/playscape/ui/direction.js')).lowerablePlay(sketch.manifest, { anchors: mapAnchors, player: Array.isArray(sketch.manifest.entities) ? deriveLevelPlayer(sketch.manifest).player : null }))).byFigure
        : null;
      // (a body that WEARS figures to come, a wear reaction's: gameworld/hero-wardrobe.js wearOpening, the cast's `wear`, a
      // cloak cast off mid-level: counted again as it will be dressed, its figures through that reaction's own map, so a
      // figure it is dressed in later bakes what the one it replaces bakes, its swings and its moves. None ⇒ as it was)
      const wornAs = (payload.entities || []).some((e) => e && Array.isArray(e.wears)) ? (await import('@/lib/graph/gameworld/hero-wardrobe.js')).dressedLater(payload.entities, sketch.manifest.events?.reactions) : [];
      const dressed = wornAs.length ? [...(payload.entities || []), ...wornAs] : null;
      const sceneClips = exchangeTakes(sketch.manifest);
      for (const [name, rawSpec] of Object.entries(figs)) {
        if (!rawSpec || typeof rawSpec !== 'object') continue;
        // meshRef entries were consumed by the bind-back block above (static
        // scenery lowered into payload.faces — not an entity body).
        if (typeof rawSpec.meshRef === 'string') continue;
        // (a realistic person already made from these words, figures/crowd-kept.js: its two crowd figures off the disk,
        // never baked again)
        if (rawSpec.crowd === 'real') { const { realCrowdRead } = await import('@/lib/graph/figures/crowd-kept.js'); const kept = realCrowdRead(name, rawSpec); if (kept) { Object.assign(payload.figures, kept); continue; } }
        // HERO bodies (playscape/player.js): a figures-map entry may be a HERO, inline (`hero`: the hero door's spec, as
        // mint_solid({ kind: 'layered', via: 'hero', spec }) takes it) or STORED (`heroRef`: a layered hero sketch). It
        // resolves through the layered kind and hands over the packed rig the World page already plays as a
        // `figure-rig` body (station-loft-rig.js packLayeredRig: the same keys and blend as every rig body), without
        // the static solid or the clip preview. `clips` names which of the hero's clips plays each runtime state
        // ({ forward: 'run', idle: 'idleRelaxed', leap: 'leap' }): the body plays the hero's own clip under the
        // runtime's name. `library` names an outside animation library (figures/library: Quaternius's CC0 one ships)
        // whose clips, retargeted onto its rig, play the states `clips` hands to them (playerStates, when the world was
        // written: the library's for the states it names, the hero's own door gaits where it carries them). Absent ⇒
        // no hero is resolved, byte-identical.
        // (and a MODEL made elsewhere, `modelRef`: a rigged humanoid .glb bound onto a sketch, worn as a hero's pack is)
        // (and an INLINE one, `layered`: a layered recipe carried in the world, a mascot's plan or a hero, never stored)
        if (rawSpec.hero || typeof rawSpec.heroRef === 'string' || typeof rawSpec.modelRef === 'string' || (rawSpec.layered && typeof rawSpec.layered === 'object')) {
          // (a composed juice floor's game type times the hero's swing: hero-swing.js swingTiming; the floor or none ⇒ its own)
          const fxs = sketch.manifest.fxStyle, swing = fxs && typeof fxs === 'object' ? (await import('@/lib/graph/scene/juice-style.js')).readJuiceStyle(fxs).flavor : null;
          // THE HELD STRIKE: a platform body playing this hero whose rule carries a feel's string (its contact window,
          // gameworld/feel/lower.js) and no strike of its own strikes with what the hero holds in its right hand: the
          // hero's swings as the runtime's swing directions (world-kinds.js), the rule armed with the item's reach, the
          // class's seconds and damage (any the rule names stand). Nothing held ⇒ the body as it was.
          // (an action hero sheathed out of combat plays `<hero>-sheathed` and draws this hero in a fight: held-strike.js)
          const wields = (e) => wieldsFigure(e, name);
          const wielder = (dressed || payload.entities || []).find(wields);
          // (a moveset's hero, whichever figure it plays now: its moves bake on every figure its weapons show, the
          // sheathed hero's fist as the drawn hero's blade, whatever the blade's bake has armed on it since)
          const mover = (dressed || payload.entities || []).find((e) => e && e.rule && e.rule.moveset && e.body && (e.body.figure === name || (e.rule.combat && (e.rule.combat.drawn === name || e.rule.combat.sheathed === name))));
          // (a FOE whose blow is an attack card's held swing, foes/attacks.js: the slot's `swing` baked on this figure with
          // what its right hand holds, at the slot's window, every swing direction that one; absent, as it was)
          const cardSlot = wielder || mover ? null : (payload.entities || []).map((e) => e && e.rule && e.rule.type === 'ai' && e.body && e.body.figure === name && Array.isArray(e.rule.loadout) ? e.rule.loadout.find((l) => l && l.swing && Array.isArray(l.strikeContact)) : null).find(Boolean) ?? null;
          // (and its SECOND attack thrown with its feet, foes/resolve.js `fireFoot`: a stomp, baked as its `fire` clip)
          const fireFoot = cardSlot ? (payload.entities || []).map((e) => e && e.rule && e.rule.type === 'ai' && e.body && e.body.figure === name && Array.isArray(e.rule.loadout) ? e.rule.loadout.find((l) => l && typeof l.fireFoot === 'string') : null).find(Boolean)?.fireFoot ?? null : null;
          // THE RIDER (a world with `mounts`, worlds/mount-units.js): the pilot playing this hero learns to ride its horses, its
          // riding clips solved on its own rig in the pack (world-kinds.js ctx.ride). No mounts ⇒ the hero as it was
          const rider = mountsSpec && !mountRide ? (payload.entities || []).find((e) => e && e.pilotable && e.body && e.body.figure === name) : null;
          let ride = null;
          if (rider) {
            const { mountRiderSync } = await import('@/lib/graph/worlds/mount-units.js'), { mountRide: solve } = await import('@/lib/graph/mount/game.js');
            ride = (R, dz) => { mountRide = { sol: mountRiderSync(mountsSpec, { R, dz }, solve), riderId: rider.id }; return mountRide.sol.clips; };
          }
          // (a world a headset plays, its own `xr` or the page's `?xr=`: the hero's hands ride its figure, hero-xr-hands.js)
          const takes = takesOf?.[name] ?? null, talks = talksOf?.[name] ?? null;
          // THE CAST RIG ON THE HERO (color-theorist/cast-rig.js; the page's kit: scene/channels/cast-rig.js): on a page whose
          // land is drawn as form, every body an entity wears (the hero a player pilots, a foe, a walker, one that stands
          // still) is read lit (its colour under no light, its normals) and carries the rig solved from the land's own cube
          // at its hour, so the page lights the whole cast by the land's one sun; its clips and its playback are as they
          // were. A figure no entity wears, and every page without a form land, as it was: nothing added
          // (the one a player pilots among them plays the engagement run's body: heroFigure's `pilot`)
          const piloted = (dressed || payload.entities || []).some((e) => e && e.pilotable && e.body && (e.body.figure === name || (e.rule && e.rule.combat && (e.rule.combat.drawn === name || e.rule.combat.sheathed === name))));
          // (a model made elsewhere only where its figure asks, `castLit`, a routed rail's foe, gameworld/foe-families.js)
          const castFig = !!formCast && (typeof rawSpec.modelRef !== 'string' || rawSpec.castLit === true) && (payload.entities || []).some((e) => e && e.body && (e.body.figure === name || (Array.isArray(e.body.modes) && e.body.modes.some((m) => m && m.figure === name)) || (e.rule && e.rule.combat && (e.rule.combat.drawn === name || e.rule.combat.sheathed === name)) || (e.rule && e.rule.boss && Array.isArray(e.rule.boss.figures) && e.rule.boss.figures.includes(name))));
          // (a party battle's fighter holding a weapon, its moves naming the held swings, egocube/moves.js ARMED_ATTACKS: the
          // swings baked on its own rig at a blow's window, no rule armed with them)
          const battleSwings = !(wielder || mover) && rawSpec.moves && typeof rawSpec.moves === 'object' && Object.values(rawSpec.moves).some((c) => typeof c === 'string' && c.startsWith('swing_')) ? { swings: { contact: BATTLE_SWING_CONTACT } } : {};
          // (a figure whose `arms` is 'swing', a hero that goes on foot as a person, gameworld/foot.js: its run as minted, both
          // arms swinging with the stride, never the engagement run's carried right arm; absent, the pilot's run as it was)
          if (rawSpec.arms !== undefined && rawSpec.arms !== 'swing') throw new Error(`figures.${name}.arms is 'swing' (both arms swing with the run), or absent`);
          const heroOpts = { exchange: sceneClips.get(name), swing, ...(piloted && rawSpec.arms !== 'swing' ? { pilot: true } : {}), ...(piloted && sketch.manifest.styleMeter && typeof sketch.manifest.styleMeter === 'object' && sketch.manifest.styleMeter.halo ? { marks: HALO_MARKS } : {}), ...(sketch.manifest.figureGrade ? { grade: sketch.manifest.figureGrade } : {}), ...battleSwings, ...(cardSlot ? { swings: { contact: cardSlot.strikeContact, word: cardSlot.swing, ...(fireFoot ? { fire: fireFoot } : {}), body: true, ...(cardSlot.art ? { style: cardSlot.art } : {}), ...(cardSlot.words ? { words: cardSlot.words } : {}), ...(cardSlot.aim ? { aim: cardSlot.aim } : {}) } } : {}), ...(wielder || mover ? { swings: { contact: (wielder || mover).rule.strikeContact, ...((wielder || mover).rule.moveset ? { body: true, ...movesOf((wielder || mover).rule, name) } : {}) } } : {}), ...(sketch.manifest.xr || viewOpts.xr ? { hands: true } : {}), ...(ride ? { ride } : {}), ...(takes ? { takes } : {}), ...(talks ? { talks } : {}), ...(castFig ? { lit: true } : {}), ...(rawSpec.light === 'cel' && !castFig ? { cel: true } : {}) };
          const fig0 = await heroFigure(name, rawSpec, heroOpts);
          // A SABER DRAWN ONLY TO CUT (the rule's `sheathe`, feel/saber.js: a light saber's hero): what the hero holds marked
          // corner by corner (`heldM`), the corners the hand's part has past its own with nothing held (the same hero baked
          // bare: the held piece's are laid after the hand's), so the page shows them only through a cut. A part the bare
          // bake does not open the same, unmarked: the saber shown as it was
          // (a STORED hero, `heroRef` (a game's adopted hero or co-star): its recipe read and its bare twin baked from it, inline)
          const storedHero = !rawSpec.hero && typeof rawSpec.heroRef === 'string' ? await (async () => { const { SketchRepository } = await import('@/lib/db/repositories/sketches'); return SketchRepository.getByRef(rawSpec.heroRef)?.manifest ?? null; })() : null;
          const heldHero = rawSpec.hero ?? storedHero?.hero ?? null;
          if (heldHero && heldHero.gear && Array.isArray(fig0?.parts) && (payload.entities || []).some((e) => e && e.body && e.body.figure === name && e.rule && e.rule.sheathe)) {
            const { gear: _held, ...bare } = heldHero, { heroRef: _ref, ...rest } = rawSpec;
            const figB = await heroFigure(name, rawSpec.hero ? { ...rawSpec, hero: bare } : { ...rest, layered: { ...storedHero, hero: bare } }, heroOpts);
            fig0.parts = fig0.parts.map((p, i) => {
              const q = figB?.parts?.[i];
              if (!p || !q || typeof p.pos !== 'string' || typeof q.pos !== 'string' || p.pos === q.pos) return p;
              const a = Buffer.from(p.pos, 'base64'), b = Buffer.from(q.pos, 'base64');
              if (a.length <= b.length || !a.subarray(0, b.length).equals(b)) return p;
              const m = Buffer.alloc(a.length / 12); m.fill(255, b.length / 12);
              return { ...p, heldM: m.toString('base64') };
            });
          }
          // A TAUR (`taur`: a lower body's own figure spec, a beast's, figures/taur.js): this hero's torso, arms and head
          // stood on that body's withers, one skeleton and one skin, its swings on the beast's gaits. Absent, as it was
          const fig = rawSpec.taur && typeof rawSpec.taur === 'object' ? await (async () => {
            const { taurFigure, taurFit } = await import('@/lib/graph/figures/taur.js');
            const { held: _h, ...lower } = await heroFigure(`${name}@taur`, rawSpec.taur, { ...(castFig ? { lit: true } : {}), ...(sketch.manifest.figureGrade ? { grade: sketch.manifest.figureGrade } : {}) });
            const T = taurFit(fig0, lower), W = fig0.bones.find((b) => b.id === T.waist).head;
            // (a swing AIMED at a height, a foe's zone: the height on the body as it stands on the withers, the upper's own
            // waist lifted to `at` and grown `scale`, so its swing is aimed again on its own rig at the height that lands there)
            const A = heroOpts.swings?.aim;
            const up = A && Number.isFinite(A.height) ? await heroFigure(name, rawSpec, { ...heroOpts, swings: { ...heroOpts.swings, aim: { ...A, height: W[2] + (A.height - T.at[2]) / T.scale } } }) : fig0;
            return taurFigure(up, lower, { ...T, rest: 'idle' });
          })() : fig0;
          const { held, ...figure } = fig;
          if (castFig) {
            const { castRig, CAST_REGISTERS } = await import('@/lib/graph/color-theorist/cast-rig.js'), { castRigInput } = await import('@/lib/graph/scene/channels/cast-rig.js');
            const reg = sketch.manifest.fxStyle && CAST_REGISTERS.includes(sketch.manifest.fxStyle.register) ? sketch.manifest.fxStyle.register : 'western';
            // (read as the body it is, its palette: a dark suit's shade side lifted off black, cast-rig.js value)
            figure.cast = await castOf(formCast, { register: reg, ...(fig.palette ? { palette: fig.palette } : {}) });
          }
          // (a body destroyed in it, `vanish.die` a dismantle or a cleave: each bone's parent rides the figure, the joints the
          // page's wreck cuts: figures/rig-tpose.js humanoidParents, read off the rest bones; a rig not a humanoid's, none)
          // (and one CLEAVED in it: its parts cut in two by a slash, scene/rig-cleave.js, seeded by the figure's name, the
          // cut capped in the inside its body names)
          const wrecked = (payload.entities || []).filter((e) => e && e.body && (e.body.figure === name || (Array.isArray(e.body.modes) && e.body.modes.some((m) => m && m.figure === name))) && wrecks(e));
          if (wrecked.length) {
            const { humanoidParents } = await import('@/lib/graph/figures/rig-tpose.js');
            try { figure.wreck = { parent: humanoidParents(figure.bones) }; } catch { figure.wreck = {}; }
            const cleaved = wrecked.find((e) => e.body.vanish && (e.body.vanish.die === 'cleave' || (e.body.vanish.die === 'destroy' && Object.values(e.body.vanish.by || {}).some((D) => D && D.die === 'cleave'))));
            if (cleaved) {
              const { slashPlane, cleaveFigure } = await import('@/lib/graph/scene/rig-cleave.js');
              let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 999983;
              figure.wreck.cleave = cleaveFigure(figure, { plane: slashPlane(figure.figH, { seed: h }), ...(cleaved.body.vanish.inside ? { inside: cleaved.body.vanish.inside } : {}) });
            }
          }
          // (the same game type's movement juice, a platformer's or pinball's: gameworld/feel/hero-juice.js, at the
          // fidelity a machine's takes; any other game type's hero as it was)
          const moves = swing ? (await import('@/lib/graph/gameworld/feel/hero-juice.js')).heroJuice(swing, figure) : null;
          // THE CROWD GRADE (figures/crowd-figure.js, a figure's `crowd: true`): a made character sampled again to a
          // crowd's budget, the walkers' own format: a street's people, each the hero door's person. Absent: as it was
          // (a REALISTIC person, `crowd: 'real'` (gameworld/people.js, a level's realistic people): baked once, drawn at
          // the realistic crowd grade twice, its far figure under its own name and its near one as `<name>:near` (the
          // walkers draw it within their near reach), kept on disk by what it was made from (realCrowdKept))
          if (rawSpec.crowd === 'real') { const { realCrowdKept } = await import('@/lib/graph/figures/crowd-kept.js'); Object.assign(payload.figures, await realCrowdKept(name, rawSpec, figure)); continue; }
          if (rawSpec.crowd === true) { const { crowdFigure } = await import('@/lib/graph/figures/crowd-figure.js'); payload.figures[name] = crowdFigure(figure, { ...(Number.isFinite(rawSpec.budget) ? { budget: rawSpec.budget } : {}), ...(rawSpec.stand === true ? { stand: true } : {}) }); continue; }
          payload.figures[name] = moves ? await atRigFidelity({ ...figure, juice: moves }) : figure;
          // (a hero's GALAXY TINT, its gear's galaxy in its own colours, gameworld/herobots.js GALAXY_TINTS: the figure carries
          // it, the page's galaxy reads it; none, the galaxy's own)
          if (rawSpec.galaxy && typeof rawSpec.galaxy === 'object') payload.figures[name] = { ...payload.figures[name], galaxy: rawSpec.galaxy };
          // THE PLAY GRADE HELD (figures/figure-lod.js): a play-grade world's figure that bakes over its budget (a hero on a
          // head that does not lower its own sampling: the realistic body, its garments, its gear) is simplified part by part
          // under it: a figure no player pilots to a foe's budget, its face's morphs dropped (never framed close at this
          // grade); the one a player pilots to the hero's, its face kept whole. Bones, clips and height as they were. Every
          // other grade as it was
          if (sketch.manifest.figureGrade === 'play' && !rawSpec.grade) {
            const { gradeBudget } = await import('@/lib/graph/figures/figure-grades.js'), { lodFigure } = await import('@/lib/graph/figures/figure-lod.js');
            // (the one a player pilots to the hero's budget, its face kept whole: it is seen, and its expressions with it)
            const held = lodFigure(payload.figures[name], gradeBudget('play', piloted ? 'hero' : 'foe'), { face: piloted });
            if (held.fig !== payload.figures[name]) payload.figures[name] = held.fig;
            // (and drawn in one call a pass, not one a part: controllable/merged-figure.js oneDrawFigure)
            const { oneDrawFigure } = await import('@/lib/graph/scene/channels/controllable/merged-figure.js');
            if (oneDrawFigure(payload.figures[name])) payload.figures[name] = { ...payload.figures[name], oneDraw: true };
            // FAR FIGURES (a world's `farFigures: { at?, budget? }`): a figure no player pilots baked again coarse, its face
            // dropped (figures/figure-lod.js to `budget` triangles, 4000 unless said), `<name>@far`, the page drawing it past
            // `at` metres from the eye (24 unless said: controllable/merged-figure.js farFigureScript). Absent, not a byte
            const FF = sketch.manifest.farFigures;
            if (FF && typeof FF === 'object' && !piloted) {
              const at = Number.isFinite(FF.at) && FF.at > 0 ? FF.at : 24, budget = Number.isFinite(FF.budget) && FF.budget > 0 ? FF.budget : 4000;
              const far = lodFigure(payload.figures[name], budget, { face: false, loose: true, floor: 0.05 });
              if (far.fig !== payload.figures[name]) {
                const { oneDraw: _o, pose: _p, far: _f, farAt: _a, ...ff } = far.fig;
                payload.figures[`${name}@far`] = oneDrawFigure(ff) ? { ...ff, oneDraw: true } : ff;
                payload.figures[name] = { ...payload.figures[name], far: `${name}@far`, farAt: at };
              }
            }
          }
          // THE POSE GRADE CUT IN (figure-grades.js): a play-grade world bakes the figures its close shots reach again at
          // the pose grade, `<name>@pose`, the page cutting it in while a close shot is on; two bakes that are not one
          // character (bones, clips, height) keep the play grade alone. Any other world: nothing more
          if (sketch.manifest.figureGrade === 'play' && !rawSpec.grade && (poseNames ??= (await import('@/lib/graph/figures/figure-grades.js')).poseCast(sketch.manifest)).has(name)) {
            const { held: _held, ...pose } = await heroFigure(name, { ...rawSpec, grade: 'pose' }, { swing, ...(piloted ? { pilot: true } : {}), ...battleSwings, ...(cardSlot ? { swings: { contact: cardSlot.strikeContact, word: cardSlot.swing, ...(fireFoot ? { fire: fireFoot } : {}), body: true, ...(cardSlot.art ? { style: cardSlot.art } : {}), ...(cardSlot.words ? { words: cardSlot.words } : {}), ...(cardSlot.aim ? { aim: cardSlot.aim } : {}) } } : {}), ...(wielder || mover ? { swings: { contact: (wielder || mover).rule.strikeContact, ...((wielder || mover).rule.moveset ? { body: true, ...movesOf((wielder || mover).rule, name) } : {}) } } : {}), ...(takes ? { takes } : {}), ...(castFig ? { lit: true } : {}) });
            const { crossGradeErrors } = await import('@/lib/graph/figures/figure-grades.js');
            if (!crossGradeErrors(pose, payload.figures[name]).length) { payload.figures[`${name}@pose`] = figure.cast ? { ...pose, cast: figure.cast } : pose; payload.figures[name] = { ...payload.figures[name], pose: `${name}@pose` }; }
          }
          // (a moveset's hero whose figure carries its moves' own clips plays them: combat-melee.js `moveClips`)
          const moveClips = !!(figure.clips && Object.keys(figure.clips).some((k) => k.startsWith('mv_')));
          if (held) payload.entities = payload.entities.map((e) => (wields(e) ? armHeld(e, held, moveClips) : e));
          // (BARE HANDS, gameworld/arsenal.js FISTS: a moveset's hero that holds nothing and carries only its fists
          // strikes with them, the fist's reach, a light blow's seconds; held-strike.js FIST)
          else payload.entities = payload.entities.map((e) => (wields(e) && Array.isArray(e.rule.weapons) && e.rule.weapons.length && e.rule.weapons.every((W) => W && W.id === 'fist') ? armHeld(e, FIST, moveClips) : e));
          // (and a moveset's hero whose rule names its strike already, a feel's own: the saber's, feel/saber.js, its reach
          // and its damage its own; its figure's clips are played all the same)
          if (moveClips && mover && mover.rule.strike === 'melee' && !mover.rule.moveClips) payload.entities = payload.entities.map((e) => (e === mover ? { ...e, rule: { ...e.rule, moveClips: true } } : e));
          // (the BUSTER's MUZZLE, where its figure carries the cannon on a bone, polygonizer/hero-buster-rig.js: the end of
          // its arm raised level along the facing, measured off the rest rig as shares of the figure's height (its side
          // from the middle, its height, its reach ahead; a right arm's side +), so the runtime fires from it at the body's own height:
          // worlds/controllable/buster.js; the page raises that arm as it fires)
          // THE WALL SLIDE'S HUG (a card's `jumps.wall`, rules-platform.js `takes.wall`): the body is held off a wall at its
          // collider's radius, its shoulders' half-width, but slides with its back to it, a body far thinner front to back;
          // measured off the slide's held pose (the furthest back of its feet and hands, and the flesh of a heel past its
          // ankle), the page draws it that much nearer the wall while it clings, so the sole and the palm meet it. No wall
          // clip ⇒ as it was
          const wc = figure.clips && figure.clips.wall;
          if (wc && wc.b && wc.k > 0 && figure.figH > 0) {
            const nb = figure.bones.length, i = wc.once ? Math.round(0.5 * (wc.k - 1)) : Math.floor(0.5 * wc.k) % wc.k;
            let back = 0;
            figure.bones.forEach((b, j) => { if (/^(foot|toes|hand)[LR]$/.test(b.id) && Number.isFinite(wc.b[(i * nb + j) * 7 + 5])) back = Math.min(back, wc.b[(i * nb + j) * 7 + 5]); });
            const share = (WALL_HEEL - back) / figure.figH;
            payload.entities = payload.entities.map((e) => {
              if (!(e.rule && e.rule.cling && e.rule.takes && e.rule.takes.wall && e.body && e.body.figure === name)) return e;
              const hug = Math.round(((e.rule.collideRadius ?? 0) - share * (e.rule.collideHeight || 1.7)) * 1e4) / 1e4;
              return hug > 0 ? { ...e, rule: { ...e.rule, cling: { ...e.rule.cling, hug } } } : e;
            });
          }
          const cb = (figure.bones || []).find((b) => /^buster[LR]$/.test(b.id)), H = figure.figH;
          if (cb && H > 0) {
            const S = cb.id.slice(-1), bone = (n) => figure.bones.find((b) => b.id === n), U = bone(`upperArm${S}`), F = bone(`foreArm${S}`);
            const len = (b) => Math.hypot(b.tail[0] - b.head[0], b.tail[1] - b.head[1], b.tail[2] - b.head[2]);
            if (U && F) {
              const r4 = (v) => Math.round(v * 1e4) / 1e4, reach = len(U) + len(F) + len(cb);
              const at = (sh) => ({ right: r4(sh[0] / H), up: r4(sh[2] / H), ahead: r4((sh[1] + reach) / H) });
              // (and by what the body plays when it fires: the shoulder where the move's own clip holds it mid-move, a
              // dash's lean and sink, a jump's held pose; the runtime fires from the one its locomotion names)
              const ui = figure.bones.indexOf(U), nb = figure.bones.length, moves = {};
              for (const st of ['dash', 'jump_up', 'jump_fwd', 'wall']) {
                const C = figure.clips && figure.clips[st];
                if (!C || !C.b || !(C.k > 0)) continue;
                const i = C.once ? Math.round(0.5 * (C.k - 1)) : Math.floor(0.5 * C.k) % C.k, o = (i * nb + ui) * 7 + 4;
                if (Number.isFinite(C.b[o + 2])) moves[st] = at([C.b[o], C.b[o + 1], C.b[o + 2]]);
              }
              const muzzle = { ...at(U.head), ...(Object.keys(moves).length ? { moves } : {}) };
              // (on the wall, the muzzle drawn nearer it by the hug, as the body is)
              const hugged = (e) => (muzzle.moves && muzzle.moves.wall && e.rule.cling && e.rule.cling.hug > 0 ? { ...muzzle, moves: { ...muzzle.moves, wall: { ...muzzle.moves.wall, ahead: r4(muzzle.moves.wall.ahead - e.rule.cling.hug / (e.rule.collideHeight || 1.7)) } } } : muzzle);
              payload.entities = payload.entities.map((e) => (e.rule && e.rule.buster && e.body && e.body.figure === name ? { ...e, rule: { ...e.rule, buster: { ...e.rule.buster, muzzle: hugged(e) } } } : e));
            }
          }
          // A FOE'S BLADE (a card's held swing baked on this figure, `cardSlot`, gameworld/foe-blade.js): its blow's reach and
          // cone taken from where its weapon's tip goes through the contact window, at the body's scale, so a hit lands
          // where the weapon passes. No card's swing ⇒ as it was
          if (cardSlot) {
            const { bladeFit } = await import('@/lib/graph/gameworld/foe-blade.js'), F = payload.figures[name] ?? figure;
            payload.entities = payload.entities.map((e) => {
              if (!(e && e.rule && Array.isArray(e.rule.loadout) && e.body && e.body.figure === name)) return e;
              const fit = bladeFit(F, ['swing_neutral', 'swing_left', 'swing_right', 'swing_back'], e.body.scale ?? 1);
              return fit ? { ...e, rule: { ...e.rule, loadout: e.rule.loadout.map((l) => (l && l.swing ? { ...l, strikeReach: fit.strikeReach, strikeCone: fit.strikeCone, blade: fit.blade } : l)) } } : e;
            });
          }
          // A BEAST'S BITE (`slot.bite`: its head's bone, a routed rail's beast at its strike zone, gameworld/foes.js): its
          // reach and cone measured off its snout (the head bone's tip) through the blow's window, as a weapon's are off its
          // tip, so a bite lands where the jaws go. None asks ⇒ as it was
          if (!cardSlot && (payload.entities || []).some((e) => e && e.body && e.body.figure === name && e.rule && (e.rule.loadout || []).some((l) => l && l.bite))) {
            const { bladeFit } = await import('@/lib/graph/gameworld/foe-blade.js'), F = payload.figures[name] ?? figure;
            payload.entities = payload.entities.map((e) => {
              if (!(e && e.body && e.body.figure === name && e.rule && Array.isArray(e.rule.loadout))) return e;
              return { ...e, rule: { ...e.rule, loadout: e.rule.loadout.map((l) => {
                if (!(l && l.bite)) return l;
                const B = (F.bones || []).find((b) => b.id === l.bite), fit = B ? bladeFit(F, 'swing_neutral', e.body.scale ?? 1, { tip: { bone: l.bite, at: B.tail }, window: l.strikeContact }) : null;
                return fit ? { ...l, strikeReach: fit.strikeReach, strikeCone: fit.strikeCone, blade: fit.blade } : l;
              }) } };
            });
          }
          // A FOE'S THROW (`weapon.throw.ai`, a card's thrown round, foes/attacks.js): its round loosed at the share of the
          // throw this figure's own baked throw releases at (hero-throw.js, the clip's `held.release.t`), so the round and
          // the hand part where the page shows them part. None thrown ⇒ as it was
          {
            const T = (payload.figures[name] ?? figure).clips?.throw?.held?.release?.t;
            if (Number.isFinite(T) && (payload.entities || []).some((e) => e && e.body && e.body.figure === name && e.weapon && e.weapon.throw && e.weapon.throw.ai))
              payload.entities = payload.entities.map((e) => (e && e.body && e.body.figure === name && e.weapon && e.weapon.throw && e.weapon.throw.ai ? { ...e, weapon: { ...e.weapon, throw: { ...e.weapon.throw, release: Math.round(Math.min(0.95, Math.max(0.05, T)) * 1e4) / 1e4 } } } : e));
          }
          // A FOE'S GAIT FITTED TO ITS BODY (`rule.gaitFit`, a routed rail's foes, gameworld/foe-families.js): its run and
          // its walk measured off the clips this figure plays them with (figures/clip-travel.js) at the body's scale, so its
          // feet plant where the clip plants them, walking or running. A HERO'S (`rule.gaitFit: { reach }`, playerWorld's
          // `fit`): its run, walk and sprint so (playscape/player.js heroGaitFit). (`'run'`, a hero on foot,
          // gameworld/levels.js: its run and its sprint measured, the walk the library's own.) None asks ⇒ as it was
          if ((payload.entities || []).some((e) => e && e.rule && e.rule.gaitFit && e.body && e.body.figure === name)) {
            const [{ gaitFit }, { heroGaitFit, traversalKeys }] = await Promise.all([import('@/lib/graph/gameworld/foe-families.js'), import('@/lib/graph/playscape/player.js')]), F = payload.figures[name] ?? figure;
            for (const e of payload.entities) if (e?.body?.figure === name && e.rule?.gaitFit) traversalKeys(F, e.rule, e.body.scale ?? 1);
            const fitOf = (e) => (typeof e.rule.gaitFit === 'object' ? heroGaitFit(F, e.body.scale ?? 1, e.rule) : gaitFit(F, e.body.scale ?? 1, e.rule.gaitFit === 'run' ? { walks: false, sprints: true } : undefined));
            payload.entities = payload.entities.map((e) => (e && e.rule && e.rule.gaitFit && e.body && e.body.figure === name ? { ...e, rule: { ...e.rule, ...fitOf(e) } } : e));
          }
          continue;
        }
        // RACER bodies (car-designer/roster.js): a figures-map entry may be a cartoon racer's recipe (`racer`: { facets,
        // brief?, seed, parts?, shade? }, what a quick race's field writes): the driver read off its Egocube sheet, its machine
        // solved from the parts library, delivered as the vehicle rig it bakes (its live overlay and juice with it).
        // Absent ⇒ no racer is resolved, byte-identical.
        if (rawSpec.racer && typeof rawSpec.racer === 'object') {
          const { racerOf } = await import('@/lib/graph/car-designer/roster.js');
          // (read in the form render, gen-7, a finished racer carries its materials for the page to light)
          payload.figures[name] = await atRigFidelity(racerOf(rawSpec.racer, { form: ERAS[era]?.surface === 'form' }).S.figure);
          continue;
        }
        // SUPERCAR bodies (car-designer/supercar-figure.js): a figures-map entry may be a composed supercar's recipe
        // (`supercar`: { preset?, seed?, surface?, mood? }, what a quick race's field of supercars writes), delivered as
        // its vehicle rig (live overlay and juice with it), lit in the race's mood when it names one.
        // Absent ⇒ no supercar is resolved, byte-identical.
        if (rawSpec.supercar && typeof rawSpec.supercar === 'object') {
          const { supercarFigure } = await import('@/lib/graph/car-designer/supercar-figure.js');
          // (read in the form render, gen-7, its body and wheels carry their materials for the page to light)
          payload.figures[name] = await atRigFidelity(supercarFigure(rawSpec.supercar, { form: ERAS[era]?.surface === 'form' }));
          continue;
        }
        // LOFT bodies (car-designer/realistic.js, the vehicle registry's realistic build): a figures-map entry may be a
        // road class's realistic loft (`loft`: { class, era?, brief?, seed?, light?, livery?, wear? }, what a quick ride at the realistic tier
        // writes), at its class's true numbers in metres, delivered as its vehicle rig (the hull the root, each wheel its
        // own bone). Absent ⇒ no loft is resolved, byte-identical.
        if (rawSpec.loft && typeof rawSpec.loft === 'object') {
          const { loftFigure } = await import('@/lib/graph/car-designer/race-families.js');
          // (read in the form render, gen-7, or asked for it by its light: its faces carry their materials for the page)
          // (a field vehicle lit as its world is: its sky, and wet when its weather is the wet family's; car-designer/military.js)
          const { STATES } = await import('@/lib/graph/weather/weather.js');
          const W = sketch.manifest.weather, wet = typeof W === 'string' && STATES[W]?.family === 'wet';
          payload.figures[name] = await atRigFidelity(loftFigure(rawSpec.loft, { form: ERAS[era]?.surface === 'form', setting: { sky: payload.sky ?? null, wet } }));
          continue;
        }
        // CRAFT bodies (craft-shelf/craft-form.js): a figures-map entry may be a craft off the shelf standing on its gear
        // (`craft`: { archetype, look?, livery?, wear?, fold?, pad?, made? }, what a parked helicopter, aircraft or drone
        // writes), in the form render, made unless `made: false`, lit by its world's sky, its rotors still; `pad` a
        // helipad under it. Absent ⇒ no craft is resolved, byte-identical.
        // A FLYING craft (`flying: true`, a flight level's pilot: skyscape/craft.js craftPilot) is drawn level, its gear
        // `up` or `down` (where it starts: aloft or on the runway), and marked as a form that flies (`forms`), so the page
        // banks and pitches it as its rule tilts it, as the artillery range's aircraft are.
        if (rawSpec.craft && typeof rawSpec.craft === 'object') {
          const { craftFormFigure } = await import('@/lib/graph/craft-shelf/craft-form.js');
          const K = rawSpec.craft;
          const opts = Object.fromEntries(['look', 'livery', 'wear', 'fold', 'pad'].filter((k) => K[k] !== undefined && K[k] !== false).map((k) => [k, K[k]]));
          if (K.flying) {
            // (its drives' exhaust on it, a spacecraft's: the page's thrusters, burning as hard as it is driven)
            const fig = craftFormFigure(K.archetype, { setting: { sky: payload.sky ?? null }, pose: { gear: K.gear === 'down' ? 0 : 1 }, attitude: 'level', made: K.made !== false, drives: true, ...opts });
            payload.figures[name] = await atRigFidelity({ ...fig, forms: { base: 'air' } });
            continue;
          }
          payload.figures[name] = await atRigFidelity(craftFormFigure(K.archetype, { setting: { sky: payload.sky ?? null }, pose: { gear: 0 }, attitude: 'ground', made: K.made !== false, ...opts }));
          continue;
        }
        // MECHA bodies (mecha-shelf/mecha-figure.js): a figures-map entry may be a mecha shelf frame standing at its stance
        // (`mecha`: { archetype, role?, palette?, livery?, wear? }, what a parked walker writes), delivered as its rig (the
        // frame the root). Absent ⇒ none is resolved, byte-identical.
        if (rawSpec.mecha && typeof rawSpec.mecha === 'object') {
          const { mechaFigure } = await import('@/lib/graph/mecha-shelf/mecha-figure.js');
          // (read in the form render, its faces carry their materials and it is lit as its world is: its sky, and wet
          // when its weather is the wet family's, as a field vehicle is)
          const { STATES } = await import('@/lib/graph/weather/weather.js');
          const W = sketch.manifest.weather, wet = typeof W === 'string' && STATES[W]?.family === 'wet';
          payload.figures[name] = await atRigFidelity(mechaFigure(rawSpec.mecha, { form: ERAS[era]?.surface === 'form', setting: { sky: payload.sky ?? null, wet } }));
          continue;
        }
        // A FRAME TO RIDE (gameworld/combat/frames.js, gameworld/ride-machine.js): a figures-map entry may be a mecha shelf
        // frame rigged as the artillery range rigs it (`frame`: { frame, stance?, palette? }: its bodies on its bones, its
        // walk, its tank form and the fold between, its steered wheels, its gun mounts' bones), what a machine parked to be
        // ridden writes. Absent ⇒ none is resolved, byte-identical.
        if (rawSpec.frame && typeof rawSpec.frame === 'object') {
          const { frameBase } = await import('@/lib/graph/gameworld/combat/frames.js');
          payload.figures[name] = frameBase(rawSpec.frame).figure;
          continue;
        }
        // AN ASSAULT FRAME (assault-frame/: a mech of parts, its core, head, arms, legs, booster and four weapons, in the
        // realistic military register, chrome and painted plate): a figures-map entry may be a frame's build (`assault`: {
        // build, palette? }), drawn in the form render under the world's sky, its boosters' exhaust on it. Absent ⇒ none
        // is resolved, byte-identical.
        if (rawSpec.assault && typeof rawSpec.assault === 'object') {
          const { frameFigure } = await import('@/lib/graph/assault-frame/figure.js');
          payload.figures[name] = await atRigFidelity(frameFigure(rawSpec.assault, { setting: { sky: payload.sky ?? null } }));
          continue;
        }
        // WORKER BOTS (workbots/: a toy world's worker bots, their own low-poly language, a face on each): a figures-map
        // entry may be a worker bot's card (`workbot`: { card, palette? }), delivered as its rig (a bone a part, its light
        // baked in its own cel). Absent ⇒ none is resolved, byte-identical.
        if (rawSpec.workbot && typeof rawSpec.workbot === 'object') {
          const { workbotFigure } = await import('@/lib/graph/workbots/index.js');
          payload.figures[name] = workbotFigure(rawSpec.workbot);
          continue;
        }
        // A BEAST BOSS (gameworld/beast-boss.js: the boss shelf's hydra, a vehicle boss drawn as a beast): a figures-map entry
        // `beastBoss: <its row>`, built here from the fauna it is grown from, never stored. Absent ⇒ none
        if (typeof rawSpec.beastBoss === 'string') {
          const { beastBossFigure, beastPalette } = await import('@/lib/graph/gameworld/beast-boss.js');
          // (under the level's own light where the page casts its bodies, as a dragon is)
          const F = await beastBossFigure(rawSpec.beastBoss, formCast ? { lit: true } : {});
          if (formCast) { const { CAST_REGISTERS } = await import('@/lib/graph/color-theorist/cast-rig.js'); F.cast = await castOf(formCast, { register: sketch.manifest.fxStyle && CAST_REGISTERS.includes(sketch.manifest.fxStyle.register) ? sketch.manifest.fxStyle.register : 'western', palette: beastPalette(rawSpec.beastBoss) }); }
          payload.figures[name] = F;
          continue;
        }
        // A DRAGON (boss/dragons.js, gameworld/beast-boss.js): a figures-map entry `dragon: { id, form }`, its 'primary' form
        // on four legs or its 'risen' one it rises into, built here, never stored. Absent ⇒ none
        // (under the level's own light where the page casts its bodies (`castLight`): built lit, its colour under no light
        // and its normals, the rig solved for its colours)
        if (rawSpec.dragon && typeof rawSpec.dragon === 'object') {
          const { dragonFormFigure, dragonPalette } = await import('@/lib/graph/gameworld/beast-boss.js');
          const F = await dragonFormFigure(rawSpec.dragon.id, rawSpec.dragon.form, formCast ? { lit: true } : {});
          if (formCast) { const { CAST_REGISTERS } = await import('@/lib/graph/color-theorist/cast-rig.js'); F.cast = await castOf(formCast, { register: sketch.manifest.fxStyle && CAST_REGISTERS.includes(sketch.manifest.fxStyle.register) ? sketch.manifest.fxStyle.register : 'western', palette: dragonPalette(rawSpec.dragon.id) }); }
          payload.figures[name] = F;
          continue;
        }
        // A CASTLE'S BELL (gameworld/metroidvania/bell.js: a boss no door makes): a figures-map entry `bell: { card }`,
        // delivered as its rig (its chains the root, the bell on its axle, the clapper), its moves its clips. Absent ⇒ none
        if (rawSpec.bell && typeof rawSpec.bell === 'object') {
          const { bellFigure } = await import('@/lib/graph/gameworld/metroidvania/bell.js');
          payload.figures[name] = bellFigure(rawSpec.bell);
          continue;
        }
        // GROUND FORCE bodies (groundforce/): a figures-map entry may be a sci-fi ground unit (`unit`: { kind }: a gun
        // emplacement, a hover tank, a personnel walker), what an arcade stage's ground targets write; its rig, one bone.
        // Absent ⇒ none is resolved, byte-identical.
        if (rawSpec.unit && typeof rawSpec.unit === 'object') {
          const { unitFigure } = await import('@/lib/graph/groundforce/index.js');
          // (`cel`: in a side map's cel, at its `span`, in its `palette`, a foe's drone, gameworld/bot-spec.js droneUnit)
          const U = rawSpec.unit;
          const unitOptions = U.cel === true ? { cel: true, ...(U.span !== undefined ? { span: U.span } : {}), ...(U.palette ? { palette: U.palette } : {}) } : U.form === true ? { form: true, setting: { sky: payload.sky ?? null } } : {};
          if (U.livery !== undefined) unitOptions.livery = U.livery;
          payload.figures[name] = unitFigure(U.kind, unitOptions);
          continue;
        }
        // CYCLE bodies (cycle-shelf/: the vehicle registry's realistic build of a machine ridden astride): a figures-map
        // entry may be a cycle shelf machine (`cycle`: { archetype, look?, pose?, addons? }, what a parked cycle writes), at
        // its class's true numbers in metres, parked on its stand, delivered as its rig (the machine the root, each wheel
        // a bone); or ridden (`ride: true`, rider?, posture?: what a quick game's ride writes), its rider astride and its
        // live overlay with it (its front steered, its lean). Absent ⇒ none is resolved, byte-identical.
        if (rawSpec.cycle && typeof rawSpec.cycle === 'object') {
          const { cycleFigure, cycleRideFigure } = await import('@/lib/graph/cycle-shelf/cycle-figure.js');
          payload.figures[name] = rawSpec.cycle.ride ? await cycleRideFigure(rawSpec.cycle) : cycleFigure(rawSpec.cycle);
          continue;
        }
        // CONSTRUCTION bodies (construction-shelf/: the vehicle registry's realistic build of a site machine): a figures-map
        // entry may be a construction shelf machine (`construction`: { archetype, pose?, tool?, carrier?, height?,
        // palette? }, what a parked site machine writes), at its class's true numbers in metres, at its pose (its rest
        // unless it says), centred on its spot, delivered as its rig (the machine the root). Absent ⇒ none is resolved,
        // byte-identical.
        if (rawSpec.construction && typeof rawSpec.construction === 'object') {
          const { conFigure } = await import('@/lib/graph/construction-shelf/con-figure.js');
          payload.figures[name] = conFigure(rawSpec.construction);
          continue;
        }
        // TRANSFORMER bodies (transformation/: more-than-meets): a figures-map entry may be a body in two forms
        // (`transformer`: { robot?, vehicle?, scheme?, fold?, legs?, height? }): the robot a VARIABLE SUIT (`robot.variable`:
        // { palette?, build? }, a suit drawn to fold into its own waverider), an ALIEN BODY (`robot.alien`, pointed shells
        // folding into a hover jetski), a stored suit (`robot.unitRef`, baked as
        // a unitRef is, its `targetH`/`aim`/`aimArms`/`swings`/`dodges` with it) or the inner frame made to the vehicle;
        // the vehicle a stored build (`vehicle.vehicleRef`), a ride, a racer, a supercar or a craft off the shelf, or
        // none (the suit's own flight form). Delivered as one rig figure carrying `forms`: the robot's clips, the
        // vehicle's, and the transformation between them. Absent ⇒ none is resolved, byte-identical.
        if (rawSpec.transformer && typeof rawSpec.transformer === 'object') {
          const T = rawSpec.transformer;
          const { bakeTransformer } = await import('@/lib/graph/transformation/index.js');
          let robot = T.robot && T.robot.variable ? { variable: T.robot.variable } : T.robot && T.robot.alien ? { alien: T.robot.alien } : { frame: (T.robot && T.robot.frame) || {} };
          if (T.robot && typeof T.robot.unitRef === 'string') {
            const { SketchRepository } = await import('@/lib/db/repositories/sketches');
            const src = SketchRepository.getByRef(T.robot.unitRef);
            if (!src || src.manifest?.kind !== 'assembler') throw new Error(`figures.${name}: transformer robot unitRef '${T.robot.unitRef}' is not a stored assembler unit`);
            const { bakeUnitRig } = await import('@/lib/graph/worlds/unit-rig.js');
            const R = T.robot;
            robot = { figure: bakeUnitRig(src.manifest, {
              keys: 12,
              targetH: Number.isFinite(R.targetH) ? R.targetH : null,
              aim: R.aim && typeof R.aim === 'object' ? R.aim : null,
              aimArms: (R.aimArms && typeof R.aimArms === 'object') || typeof R.aimArms === 'string' ? R.aimArms : null,
              swings: Array.isArray(R.swings) ? R.swings : null,
              dodges: Array.isArray(R.dodges) ? R.dodges : null,
            }) };
          }
          let vehicle = T.vehicle && typeof T.vehicle === 'object' ? T.vehicle : null;
          if (vehicle && typeof vehicle.vehicleRef === 'string') {
            const { SketchRepository } = await import('@/lib/db/repositories/sketches');
            const src = SketchRepository.getByRef(vehicle.vehicleRef);
            if (!src || src.manifest?.kind !== 'assembler') throw new Error(`figures.${name}: transformer vehicleRef '${vehicle.vehicleRef}' is not a stored assembler build`);
            const { bakeVehicleRig } = await import('@/lib/graph/vehicle-designer/vehicle-rig.js');
            vehicle = { figure: bakeVehicleRig(src.manifest, { keys: 12, targetH: 1.5 }) };
          }
          const { figure } = await bakeTransformer({ robot, vehicle, scheme: T.scheme, fold: T.fold, legs: T.legs, height: T.height });
          payload.figures[name] = figure;
          continue;
        }
        // figureRef: a figures-map entry may reference a STORED
        // kind:'figure' sketch instead of re-declaring the body — the entry inherits the
        // recipe's pose/proto/garment/motion and its own fields override. This is how a
        // figure minted once via create_figure is re-used across scenes; the world manifest
        // stays a tiny recipe (only the ref persists — resolution happens here at bake time).
        // vehicleRef: a figures-map entry may reference a stored
        // ASSEMBLER vehicle build — the vehicle rig derives from its veh-* garage blocks
        // (vehicle-designer/vehicle-rig.js: root + four wheel bones classified against the
        // chassis's axle sockets) and bakes as rig delivery with the single distance-true `roll`
        // clip, so the existing figure-rig body path renders it unchanged. EXPLICIT beside
        // unitRef — a car is not a biped; unitRef stays biped-only.
        if (typeof rawSpec.vehicleRef === 'string') {
          const { SketchRepository } = await import('@/lib/db/repositories/sketches');
          const src = SketchRepository.getByRef(rawSpec.vehicleRef);
          if (!src || src.manifest?.kind !== 'assembler') {
            throw new Error(`figures.${name}: vehicleRef '${rawSpec.vehicleRef}' is not a stored assembler build`);
          }
          const { bakeVehicleRig } = await import('@/lib/graph/vehicle-designer/vehicle-rig.js');
          payload.figures[name] = bakeVehicleRig(src.manifest, {
            keys: rawSpec.keys || 12,
            targetH: Number.isFinite(rawSpec.targetH) ? rawSpec.targetH : null,
          });
          continue;
        }
        // unitRef: a figures-map entry may
        // reference a stored ASSEMBLER unit — the biped rig derives from its
        // stations (unit-pose.js) and the body bakes as rig delivery only
        // (unit-rig.js): a suit is rigid parts by construction, and frame
        // stacks at unit face counts would dwarf the payload ceiling.
        if (typeof rawSpec.unitRef === 'string') {
          const { SketchRepository } = await import('@/lib/db/repositories/sketches');
          const src = SketchRepository.getByRef(rawSpec.unitRef);
          if (!src || src.manifest?.kind !== 'assembler') {
            throw new Error(`figures.${name}: unitRef '${rawSpec.unitRef}' is not a stored assembler unit`);
          }
          const { bakeUnitRig } = await import('@/lib/graph/worlds/unit-rig.js');
          // prelit: a unitRef figure may carry `prelit: '<ref>'`
          // naming a mesh-store binding whose GLB is a GI-baked TRANSFER bake of THIS suit's
          // rest faces (offline, via the mobile-suit pack's scripts/spike-prelit-suit.mjs --bind). We read it, build the
          // quantised position->colour map, and hand bakeUnitRig a recolour step that swaps the
          // rig's rest-face vexar colours for the baked GI colours before packing — so a
          // premium-lit suit WALKS (the moving twin of the meshRef statue). Colours come from the
          // binding, not the recipe (bound-derived-artifact posture, same as meshRef/giBake).
          // Absent → prelitFn is null and the bake is byte-identical (null skips the hook + keys the cache).
          let prelitFn = null, prelitKey = null;
          if (typeof rawSpec.prelit === 'string') {
            const { latestBoundMesh } = await import('@/lib/graph/scene/mesh-store.js');
            const bound = latestBoundMesh(rawSpec.prelit);
            if (!bound) throw new Error(`figures.${name}: prelit '${rawSpec.prelit}' has no bound mesh — bake+bind one first (spike-prelit-suit.mjs --bind)`);
            const { readBoundMeshFaces } = await import('@/lib/graph/scene/scene-gltf-read.js');
            const { buildPosMap, recolourNormFaces } = await import('@/lib/graph/worlds/prelit-transfer.js');
            // prelitKey lets bakeUnitRig CACHE this bake (bind slots are append-only, so the
            // path names the bake content — a re-bind mints mesh-<n+1>.glb and re-keys). The
            // posMap build is LAZY (a rig-cache hit never touches the GLB) and memoized per
            // path, so a cache miss under different bake opts (space clips, a preview card)
            // re-reads nothing.
            prelitKey = bound.path;
            prelitFn = (normFaces, _boneList, scale) => { recolourNormFaces(normFaces, posMapFor(bound.path, readBoundMeshFaces, buildPosMap), scale); };
          }
          const baked = bakeUnitRig(src.manifest, {
            prelit: prelitFn,
            prelitKey,
            keys: rawSpec.keys || 12,
            targetH: Number.isFinite(rawSpec.targetH) ? rawSpec.targetH : null,
            frame: rawSpec.frame === true || (rawSpec.frame && typeof rawSpec.frame === 'object') ? rawSpec.frame : false,
            // frameOnly (skinless read): bake JUST the generated inner frame — the
            // stick figure of the derived rig — with none of the suit's armor, so
            // the walk (and every clip) can be examined without any livery. Same
            // bones/clips/grounding as a full bake; only the skin is stripped.
            frameOnly: rawSpec.frameOnly === true || (rawSpec.frameOnly && typeof rawSpec.frameOnly === 'object') ? rawSpec.frameOnly : false,
            // pose (posing studio): hold one authored DOF static instead of the gait, so a
            // clock world freezes the suit in it — the clean surface for posing from scratch.
            pose: rawSpec.pose && typeof rawSpec.pose === 'object' ? rawSpec.pose : null,
            // aim (armed walkers): an arm-dof object locks the arms — and any
            // weapon station rigid with them — into a stabilized hold through
            // every clip (unit-rig.js aimLockClips).
            aim: rawSpec.aim && typeof rawSpec.aim === 'object' ? rawSpec.aim : null,
            // aimArms (per-arm lock mode): hold ONE arm on the aim while the other
            // swings with the gait (geof: left vulcan hand held, right sword hand
            // free). A string or { L, R } of 'lock'|'hold'|'free'; absent → both lock.
            aimArms: (rawSpec.aimArms && typeof rawSpec.aimArms === 'object') || typeof rawSpec.aimArms === 'string' ? rawSpec.aimArms : null,
            // swings (melee): pack swing-shelf names (mobile-suit/unit-swings.js) baked as unlocked swing_<name>
            // clips beside the aim-locked gait — the strike verbs.
            swings: Array.isArray(rawSpec.swings) ? rawSpec.swings : null,
            // dodges (acrobatic dodge): DODGE_POSES names baked as unlocked
            // maneuver clips beside the gait — the tuck/pike/spin tumble shapes.
            dodges: Array.isArray(rawSpec.dodges) ? rawSpec.dodges : null,
            // space (R18, the second play mode): swap the ground gait clips for
            // thrust poses + add ascend/descend, so a floating suit thrusts
            // instead of walking (pairs with the platform rule's `space:true`).
            space: rawSpec.space === true,
            // weldOffHand (left-arm control spike): weld the LEFT (off-hand) arm to
            // the chest so it holds a constant shape and turns only with the torso,
            // instead of being posed by shL/elbowL/aim/injection.
            weldOffHand: rawSpec.weldOffHand === true,
            // noWeapons (skin/livery previews): drop the weapon + shield riders so the
            // bake reads as the bare suit — the paint, not the gun. Body/prelit untouched.
            noWeapons: rawSpec.noWeapons === true,
            // material (specular finish): a uniform clear-coat over every body panel so
            // the suit catches a live highlight (material-response specular channel). A
            // material-shelf ref (preset name / '#hex' / object). Diffuse-preserving, so
            // only the highlight is added; absent → byte-identical. Role-differentiated
            // finishes come from re-minting through the g/z livery `material:true`.
            material: rawSpec.material != null ? rawSpec.material : null,
            // contrast: opt-in role-based material-contrast
            // treatment (value separation + finishes + rim). No game world sets this
            // until the treatment passes its eyes gate; absent → byte-identical.
            contrast: rawSpec.contrast != null ? rawSpec.contrast : null,
            // ao (covered-parts shading): opt-in rest-pose ambient-occlusion bake over the
            // whole body (unit-rig.js), darkening sections armor covers — bicep under
            // pauldron, thigh under skirt. `true` or { radius, strength, minAo, steps };
            // absent → byte-identical bake.
            ao: rawSpec.ao != null ? rawSpec.ao : null,
            // shade (manual covered-parts shading): the hand-authored, near-zero-cost
            // sibling of `ao` — fixed per-bone gradient bands (bicep/thigh tops, abdomen).
            // `true` or { strength, bands }; absent → byte-identical bake.
            shade: rawSpec.shade != null ? rawSpec.shade : null,
            // UNSHADED (flat-albedo export): FLAT_LIGHT threads through the rig's own
            // lowerAssemblerBuild bake (unit-rig → workbench-assembler), and every baked
            // darkening pass is forced OFF, so the suit exports at raw livery albedo. The
            // keys are added ONLY when unshaded, so the default-path opts object — and thus
            // the RIG_CACHE key — is byte-identical.
            ...(unshaded ? { light: ctx.light, ao: false, shade: false, contrast: null, material: null } : {}),
          });
          // previewClip (eyes-gate): alias a baked maneuver clip onto `forward`
          // so an ambient clock world HOLDS that pose — the dodge shapes are
          // static, so the clock just displays them. Resolve-time only; the
          // emitted page bytes are unchanged (no char re-pin), and worlds that
          // don't set it are byte-identical.
          if (typeof rawSpec.previewClip === 'string' && baked.clips[rawSpec.previewClip]) {
            baked.clips = { ...baked.clips, forward: baked.clips[rawSpec.previewClip] };
          }
          payload.figures[name] = baked;
          continue;
        }
        // polygomerRef: a figures-map entry may reference a stored
        // kind:'manji-tree' POLYGOMER (a dreamed creature/object). It bakes to a STATIC face mesh —
        // no gait clips: a polygomer has no rig and animates by squash/stretch (driven in the
        // renderer off the platform rule's grounded/jumped/landed edges). This is how a round,
        // Kirby-style dreamed hero becomes a walking entity body. The world manifest stays a ref.
        if (typeof rawSpec.polygomerRef === 'string') {
          const { SketchRepository } = await import('@/lib/db/repositories/sketches');
          const src = SketchRepository.getByRef(rawSpec.polygomerRef);
          if (!src || src.manifest?.kind !== 'manji-tree') {
            throw new Error(`figures.${name}: polygomerRef '${rawSpec.polygomerRef}' is not a stored manji-tree polygomer`);
          }
          const { resolveManjiTreeLathes } = await import('@/lib/graph/worlds/polygomer-world.js');
          const { lowerObjectFaces, WORKBENCH_LIGHT } = await import('@/lib/graph/worlds/workbench.js');
          payload.figures[name] = { polygomer: true, faces: lowerObjectFaces({ lathes: resolveManjiTreeLathes(src.manifest) }, WORKBENCH_LIGHT) };
          continue;
        }
        let spec = rawSpec;
        if (typeof rawSpec.figureRef === 'string') {
          const { SketchRepository } = await import('@/lib/db/repositories/sketches');
          const src = SketchRepository.getByRef(rawSpec.figureRef);
          if (!src || src.manifest?.kind !== 'figure') {
            throw new Error(`figures.${name}: figureRef '${rawSpec.figureRef}' is not a stored figure sketch`);
          }
          const { figureRef, ...own } = rawSpec;
          const m = src.manifest;
          spec = {
            ...(m.pose ? { pose: m.pose } : {}),
            ...(m.proto ? { proto: m.proto } : {}),
            ...(m.garment ? { garment: m.garment } : m.outfit ? { garment: manifestGarment(m) } : {}),   // an `outfit` figure hands the world its lowered garments
            ...(m.motion ? { motion: m.motion } : {}),
            ...own,
          };
        }
        // RIG delivery (renderer-ladder P2 rung 2): `delivery:'rig'` bakes pose CURVES + rigid
        // parts (rig-bake.js) instead of frame stacks — orders of magnitude smaller, continuous
        // poses, head-look-at capable. `asset:'megaboy'` routes to the FK builder; anything
        // else is the protoform pipeline. Default (no delivery field) stays figure-frames.
        if (spec.delivery === 'rig') {
          const { bakeMegaBoyRig, bakeProtoformRig } = await import('@/lib/graph/figures/rig-bake.js');
          payload.figures[name] = spec.asset === 'megaboy'
            ? await bakeMegaBoyRig({ keys: spec.keys || 8 })
            : await bakeProtoformRig({ proto: spec.proto, garment: spec.garment, keys: spec.keys || 8, motion: spec.motion || 'walk' });
        } else {
          payload.figures[name] = renderFigureWorldFrames(spec, spec.frames || 24).frames;
        }
      }
      // (a city's realistic people paced by their own walks, figures/walker-pace.js: each group of a six at its members' mean
      // natural pace, each stepping by the stride its walk measures, so no one skates; a page without them as it was)
      if (Array.isArray(payload.walkers) && payload.figures && payload.walkers.some((w) => w && w.near && payload.figures[w.figure]?.clips?.forward?.stride > 0)) {
        const [{ paceWalkers }, { SIX_WALK }] = await Promise.all([import('@/lib/graph/figures/walker-pace.js'), import('@/lib/graph/geocity/crowd.js')]);
        payload.walkers = paceWalkers(payload.walkers, payload.figures, { base: SIX_WALK });
      }
      // I4: record each figures-map entry's manifest-level body
      // source so the GLB export can stamp `moj:body` extras on entity nodes. Payload-only
      // metadata — emitThreeWorld destructures known keys and ignores this, so no emitted
      // page changes; no ref-sourced figures ⇒ field absent.
      const figureSources = {};
      for (const [name, rawSpec] of Object.entries(figs)) {
        if (!rawSpec || typeof rawSpec !== 'object') continue;
        const refKey = ['unitRef', 'figureRef', 'vehicleRef', 'polygomerRef', 'meshRef', 'heroRef', 'modelRef']
          .find((k) => typeof rawSpec[k] === 'string');
        if (refKey) figureSources[name] = `${refKey}:${rawSpec[refKey]}`;
      }
      if (Object.keys(figureSources).length) payload.figureSources = figureSources;
      // MODES (a body's `modes`, worlds/controllable/vanish.js): each mode's figure carries what it SHEDS when defeated into
      // the next (scene/rig-shed.js: its triangles the next lacks, bone by bone). None ⇒ the figures as they were
      const moded = (payload.entities || []).filter((e) => e && e.body && Array.isArray(e.body.modes) && e.body.modes.length > 1);
      if (moded.length) {
        const { shedParts } = await import('@/lib/graph/scene/rig-shed.js');
        for (const e of moded) e.body.modes.slice(0, -1).forEach((m, i) => {
          const A = payload.figures[m.figure], B = payload.figures[e.body.modes[i + 1].figure];
          if (A && B && A.rig && B.rig && !(A.shed && A.shed[e.body.modes[i + 1].figure])) A.shed = { ...(A.shed || {}), [e.body.modes[i + 1].figure]: shedParts(A, B) };
        });
      }
      // FIT (a body's `fit: { least, from? }`, a side map's foes, gameworld/side-map/cast.js): a body drawn at least `least` m tall
      // by its figure's own bounds, its scale, hit egg and collider grown together; a figure the order could not see (a
      // beast's skeleton is shorter than its flesh and its head). None ⇒ the bodies as they were
      // (a MODE's own size, `modes[k].body.fit`: the form it becomes stood at `least` m by its own figure's bounds, its
      // scale its own (grown or shrunk), the page building that form at it: a boss's second form of another size)
      for (const e of payload.entities || []) for (const M of (e && e.body && Array.isArray(e.body.modes) ? e.body.modes : [])) {
        const F = M && M.body && M.body.fit && payload.figures[M.figure], b = F ? rigBounds(F) : null;
        if (!M || !M.body || !M.body.fit) continue;
        const { fit, ...mb } = M.body;
        M.body = b && b.h > 0 ? { ...mb, scale: Math.round((fit.least / b.h) * 1000) / 1000 } : mb;
      }
      const fitted = (payload.entities || []).filter((e) => e && e.body && e.body.fit && payload.figures[e.body.figure]);
      for (const e of fitted) {
        const b = rigBounds(payload.figures[e.body.figure]), { fit, ...body } = e.body;
        e.body = body;
        if (!b) continue;
        // (from the scale it was stood at before any guess of the order's, `from`, never under it)
        const s0 = fit.from ?? body.scale ?? 1, k = Math.max(1, fit.least / (b.h * s0)), s = s0 * k, r3 = (v) => Math.round(v * 1000) / 1000, H = b.h * s, ext = b.ext * s;
        e.body = { ...body, scale: r3(s), radius: r3(Math.max(0.15, ext * 0.25)), egg: { a: r3(Math.max(0.2, ext * 0.35)), c: r3(H / 2), cz: r3(H / 2) } };
        e.rule = { ...e.rule, collideHeight: r3(H), collideRadius: r3(Math.max(0.15, ext * 0.25)) };
      }
    }
    // GLYPH bodies (U1): body:{type:'glyph', form, tint?, scale?}
    // lowers here to a single-frame figure-frames body + a generated `glyph:<form>` clip — the
    // form shelf addressable by name, no emitter changes. No glyph bodies ⇒ payload untouched.
    const glyphLowered = lowerGlyphBodies(payload.entities, payload.figures);
    if (glyphLowered) {
      payload.entities = glyphLowered.entities;
      payload.figures = glyphLowered.figures;
    }
  }
  // a stage's HERDS (era/biocube-fauna.js placeHerds, a biocube's `fauna.herds`): its animals laid after the world's own
  // entities, each species' rig built once (worlds/fauna-units.js). None ⇒ payload untouched.
  if (payload && 'faunaUnits' in payload) await lowerFaunaUnits(payload);
  // a world's MOUNTS (worlds/mount-units.js: its `mounts`): the horses laid after its entities, their coats' figures, the
  // hero who rides them marked (its riding clips packed above). None ⇒ payload untouched.
  if (payload && mountsSpec) await (await import('@/lib/graph/worlds/mount-units.js')).lowerMounts(payload, mountsSpec, mountRide?.sol ?? null, { riderId: mountRide?.riderId ?? null });

  // generic, opt-in figure WEATHERING (materials/procedural-material.js `weatherRigParts`): the suit
  // analog of the face `material` channel. `weathering: true` (or `{ amt, seed }`) modulates every rig
  // figure's baked per-vertex colour buffers by the rust/grime field — livery colours stay the base,
  // weathering reads on top. Runs AFTER figures are baked (parts exist). Absent ⇒ figures untouched.
  // UNSHADED skips this: weathering modulates baked figure colours by a rust/grime DARKENING
  // field — a flat-albedo export keeps the base livery.
  if (payload && !unshaded && sketch.manifest.weathering && payload.figures && typeof payload.figures === 'object') {
    const w = sketch.manifest.weathering;
    const opts = w && typeof w === 'object' ? w : {};
    for (const key of Object.keys(payload.figures)) {
      const fig = payload.figures[key];
      if (fig && Array.isArray(fig.parts)) weatherRigParts(fig.parts, opts);
    }
  }

  // fx channel (U2): standing states + one-shot gestures on entities by
  // id. The stored /world path threads it here (emitThreeWorld reads `fx` from `...payload`); absent
  // ⇒ untouched. Carries hand-authored fx AND the U5 mechanic decoration merged above.
  if (payload && sketch.manifest.fx && typeof sketch.manifest.fx === 'object') {
    payload.fx = sketch.manifest.fx;
    // (a HIGHLIGHT, game/highlight.js, wears the game's own rim: the juice floor's, the look's narrowness and band at the
    // game type's strength, as its characters' rim does. A world with no juice keeps the highlight's own soft rim)
    { const st = payload.fx && payload.fx.states, fxs = sketch.manifest.fxStyle;
      if (st && fxs && typeof fxs === 'object' && Object.values(st).some((x) => x && typeof x === 'object' && x.highlight !== undefined)) {
        const R = (await import('@/lib/graph/scene/juice-style.js')).juiceFloor(fxs).rim;
        if (R.k > 0) payload.fx = { ...payload.fx, rim: { k: R.k, p: R.p, band: R.band || 0 } };
      } }
  }

  // MECHANICS lowering (M1): if the level's `game` channel declares
  // `mechanics` (+ an optional `fall` policy), lower them ONCE here — into an events fragment
  // (zones/reactions/watches/timers/hud/vars, onto the M0-pre zone fact source) merged into the
  // manifest's own events, and into synthesized contract fragments (produces/on/consumes/audits)
  // merged into the game channel below. The author declares verbs; the plumbing is generated. The
  // store isn't known at level-resolve, so mechanics NAME their slices (into:'bag'); create_game
  // re-validates the synthesized contract against the game's actual store. Deterministic + pure.
  let mechEvents = null;
  if (payload && sketch.manifest.game && Array.isArray(sketch.manifest.game.mechanics) && sketch.manifest.game.mechanics.length) {
    const synth = synthesizeLevel(sketch.manifest);   // lower mechanics → events + synthesized contract
    mechEvents = synth.mechEvents;
    // U5 decoration: drop the box markers the glyphs replaced, and add the per-pickup burst signal
    // reactions — so the decoration's fx.on bindings (above) fire on collect.
    if (mechEvents && decorSuppress && decorSuppress.size && Array.isArray(mechEvents.entities)) {
      // A glyph replaces the visible marker. Guards still read its on/off state to take a pickup once.
      const guarded = new Set((mechEvents.reactions || []).map((r) => r.if?.entity).filter(Boolean));
      mechEvents.entities = mechEvents.entities.flatMap((e) => {
        if (!e || !decorSuppress.has(e.id)) return [e];
        return guarded.has(e.id) ? [{ ...e, marker: false }] : [];
      });
    }
    if (mechEvents && decorReactions && decorReactions.length) {
      mechEvents.reactions = [...(Array.isArray(mechEvents.reactions) ? mechEvents.reactions : []), ...decorReactions];
    }
    // stash the synthesized contract onto a working copy of the game channel for the block below
    sketch = { ...sketch, manifest: { ...sketch.manifest, game: synth.game } };
  }

  // generic, opt-in EVENTS channel: the in-world bus. A manifest may carry an
  // `events` block ({ sources, reactions, sequences, initial, entities }) — declarative reactions
  // that turn physics FACTS (contact/rest) and timers into meaning (spawn/toggle/move/emit), and
  // reach back into physics via the 5b bridge. It rides on top of any kind (typically alongside
  // `physics`), so it is gated on an existing payload. Present (reactions or sequences) ⇒ a LIVE
  // channel the static stills can't run, so `nonBakeable` (the /svg + /scene degrade to frame zero).
  // Mechanics-lowered events (mechEvents) merge in here so the one bus runs both.
  // A `play` block (playscape/ui/direction.js) lowers its parts (and its cues' words) to hud rows after the hand rows and
  // before the mechanics' (so a hand row still restyles either by naming its var), and brings its
  // direction's tokens and dials (the greybox while the direction waits on approval). A hand-written
  // events.style wins over the play block's. Its cues (playscape/ui/cues.js) bring their reactions, watches, zones
  // and sequences beside it. Absent `play` ⇒ not a byte changes.
  const playEv = payload && sketch.manifest.play ? lowerPlay(sketch.manifest, { anchors: mapAnchors, player: Array.isArray(sketch.manifest.entities) ? deriveLevelPlayer(sketch.manifest).player : null }) : null;
  const { style: _playStyle, register: _playRegister, menus: _playMenus, cast: _playCast, looks: _playLooks, scenes: _playScenes, speakers: _playSpeakers, quests: _playQuests, library: _playLibrary, rpg: _playRpg, minigames: _playMini, ...playBus } = playEv || {};
  // A PROGRAM FOR PLAY (opt-in `events.program`, game/events-program.js): run in the code realm here, its bus data joined
  // to the level's own rows; the program itself never reaches the page. Absent ⇒ the events block as it was.
  const ownEv = payload && sketch.manifest.events && sketch.manifest.events.program !== undefined
    ? lowerEventsProgram(sketch.manifest.events, { anchors: payload.anchors, entities: Array.isArray(sketch.manifest.entities) ? sketch.manifest.entities.map((e) => e && e.id).filter(Boolean) : [] })
    : sketch.manifest.events;
  let ev = payload && mergeEventManifests(mergeEventManifests(ownEv, Object.keys(playBus).length ? playBus : null), mechEvents);
  // (a level whose play is a library alone has no bus of its own yet: the shelf still needs the page's)
  if (!ev && payload && playEv && playEv.library) ev = {};
  if (ev && playEv) {
    if (playEv.style && ev.style === undefined) ev = { ...ev, style: playEv.style };
    if (playEv.register) ev = { ...ev, register: playEv.register };
    if (playEv.menus) ev = { ...ev, menus: playEv.menus };
    if (playEv.scenes) ev = { ...ev, scenes: playEv.scenes };   // the scene runner's program (playscape/ui/scenes.js)
    // (the RECORDED lines' audio, playscape/ui/talk-lines.js: each recording the program's lines name, carried in the page
    // as its bytes so a self-contained page speaks them; one this machine does not hold stays silent)
    const vox = playEv.scenes ? [...new Set(playEv.scenes.flatMap((sc) => (sc.beats || []).filter((b) => b && b.kind === 'line' && b.voice && b.voice.recording).map((b) => b.voice.recording)))] : [];
    if (vox.length) {
      const { readRecording } = await import('@/lib/graph/face-acting/recordings.js'), voices = {};
      for (const id of vox) { const bytes = readRecording(id); if (bytes) voices[id] = Buffer.from(bytes).toString('base64'); }
      if (Object.keys(voices).length) ev = { ...ev, voices };
    }
    if (playEv.speakers) ev = { ...ev, speakers: playEv.speakers };   // how each speaks in the talk box (talk-box.js)
    if (playEv.quests) ev = { ...ev, quests: playEv.quests };   // the quests' journal (playscape/ui/quests.js)
    if (playEv.library) ev = { ...ev, library: playEv.library };   // the library's shelf (playscape/ui/library.js)
    if (playEv.cast) ev = { ...ev, cast: true };
    if (playEv.looks) ev = { ...ev, looks: playEv.looks };
    // the stats kernel's cfg is not a channel the merge carries: a world with its own events (a player world's controls
    // legend) would otherwise lose it
    if (playEv.stats) ev = { ...ev, stats: playEv.stats };
    if (playEv.rpg) ev = { ...ev, rpg: playEv.rpg };   // the battle kernel's cfg (playscape/rpg), the same way
    // (a battle whose play names no UI guide wears the level's own look, its HUD's (a gameworld's `ui`, interface-look.js):
    // the battle, the talk box and the HUD one game's windows; with neither, the console RPG's as before)
    if (playEv.rpg && playEv.rpg.theme === undefined && sketch.manifest.manaHud?.theme !== undefined) ev = { ...ev, rpg: { ...playEv.rpg, theme: sketch.manifest.manaHud.theme } };
    if (playEv.minigames) ev = { ...ev, minigames: playEv.minigames };   // the games inside the game (playscape/ui/minigames.js)
  }
  // a mechanic that moves the cast (waves: spawn and walk on the ctrl verb) reaches the characters as a play's cues do
  const ctrlIn = (list) => Array.isArray(list) && list.some((r) => r && r.do === 'ctrl');
  if (ev && !ev.cast && mechEvents && (ctrlIn(mechEvents.reactions) || (mechEvents.sequences || []).some((q) => ctrlIn(q && q.steps)))) ev = { ...ev, cast: true };
  // A HUD-only block (a `legend` idiom: the controls hint) is a live channel too: it paints and fades on the page.
  // (So is a library alone: its shelf is the page's, with no rule of its own.)
  if (ev && ((Array.isArray(ev.menus) && ev.menus.length) || (Array.isArray(ev.reactions) && ev.reactions.length) || (Array.isArray(ev.sequences) && ev.sequences.length) || (Array.isArray(ev.hud) && ev.hud.length) || (Array.isArray(ev.library) && ev.library.length))) {
    // the HUD widget language (hud-widgets.js): rows are validated here so a bad slot / kind /
    // token fails the compose_world resolve gate with a teaching message instead of painting
    // wrong; the events channel normalizes again at emit (idempotent), so fixtures stay raw.
    if (Array.isArray(ev.hud) && ev.hud.length) {
      // a row's text may name a word in the world's language ('@fight': game/title-words.js, the dashboard's own
      // catalogs); the world's `locale` is read only when a row does, so a world without one is never gated on it
      if (hasTitleWords(ev.hud)) ev = { ...ev, hud: localizeHudRows(ev.hud, readTitleLocale(sketch.manifest.locale, 'locale')) };
      // a title row without a theme gets the one its game implies (hud-widgets.js titleThemeFor: the composed juice floor's
      // register and game type; none ⇒ the arcade announcer), written onto the row so the emitter reads the same
      if (ev.hud.some((r) => r && r.as === 'title' && r.theme === undefined)) {
        const fxs = sketch.manifest.fxStyle;
        const juice = fxs === true ? { register: 'anime', flavor: 'action' } : fxs && typeof fxs === 'object' ? (await import('@/lib/graph/scene/juice-style.js')).readJuiceStyle(fxs) : null;
        const theme = titleThemeFor(juice);
        ev = { ...ev, hud: ev.hud.map((r) => (r && r.as === 'title' && r.theme === undefined ? { ...r, theme } : r)) };
      }
      // the cascade: a settled play direction's register dresses the title rows (hud-widgets.js titleDials)
      const h = normalizeHud(ev.hud, { register: ev.register });
      if (h.errors.length) throw new Error(`events.hud is invalid — see get_game_vocab({ id: 'hud-guide' }):\n- ${h.errors.join('\n- ')}`);
      // the carved banners (`as: 'title'`, game/title-carve.js): their words carved here into the glyph atlas the page lays
      // out (events.titles); a title the host cannot carve (no font, a shaped script, a character no face covers) stays a
      // banner — the DOM spells it — and says why in events.titlesFallback. A world without a title row is untouched.
      const carved = carveTitles(h.widgets);
      if (carved) {
        const { fallback, ...atlas } = carved;
        const down = new Set(fallback.map((f) => `${f.on}\u0000${f.text}`));
        const hud = down.size ? ev.hud.map((r) => (r && r.as === 'title' && down.has(`${r.on}\u0000${r.text}`) ? { ...r, as: 'banner' } : r)) : ev.hud;
        // the look the letters are baked in: the composed juice floor's register (anime unless it says western)
        const fxs = sketch.manifest.fxStyle, register = fxs && typeof fxs === 'object' && fxs.register === 'western' ? 'western' : 'anime';
        ev = { ...ev, hud, ...(Object.keys(atlas.styles).length ? { titles: { ...atlas, register } } : {}), ...(fallback.length ? { titlesFallback: fallback } : {}) };
      }
    }
    if (ev.style !== undefined) {
      const se = validateHudStyle(ev.style, 'events.style');
      if (se.length) throw new Error(`events.style is invalid — see get_game_vocab({ id: 'hud-style' }):\n- ${se.join('\n- ')}`);
    }
    // the fades its downed bodies go by (a body's `vanish`, gameworld/vanish.js), played by the page's events. A world
    // with no events has no page to play them on, and its downed bodies simply go
    const vanish = Array.isArray(sketch.manifest.entities) ? [...new Set(sketch.manifest.entities.map((e) => e && e.body && e.body.vanish && e.body.vanish.is).filter((k) => typeof k === 'string'))] : [];
    if (vanish.length) ev = { ...ev, vanish };
    // and how a summoner's summons arrive (its call's transit, worlds/controllable/summon.js)
    const arrive = Array.isArray(sketch.manifest.entities) ? [...new Set(sketch.manifest.entities.map((e) => e && e.rule && e.rule.summon && e.rule.summon.with).filter((k) => typeof k === 'string'))] : [];
    if (arrive.length) ev = { ...ev, arrive };
    // and whether one of them is DESTROYED (its `vanish.die` a dismantle or a cleave): the page's wreck plays its pieces
    if (Array.isArray(sketch.manifest.entities) && sketch.manifest.entities.some(wrecks)) ev = { ...ev, wreck: true };
    // and whether it has LAYER-0 foes (a body with modes, or born under a state: docs/foes.md): a look laid on a foe is laid
    // on the body it wears now, given the normals a rig body lacks
    if (Array.isArray(sketch.manifest.entities) && sketch.manifest.entities.some((e) => e && ((e.body && ((Array.isArray(e.body.modes) && e.body.modes.length > 1) || e.body.born)) || (e.rule && e.rule.pair)))) {
      // (and each status a body is born under, its look drawn as a cue's would be: foes/states.js; and the power-up a
      // pair's survivor takes on when its partner falls: worlds/controllable/pair.js)
      const raged = sketch.manifest.entities.some((e) => e && e.rule && e.rule.pair && e.rule.pair.down === 'enrage') ? ['power-up'] : [];
      const born = [...new Set([...sketch.manifest.entities.flatMap((e) => (e && e.body && e.body.born && e.body.born.statuses ? Object.keys(e.body.born.statuses) : [])), ...raged])];
      const { LOOKS } = born.length ? await import('@/lib/graph/playscape/elements/elements.js') : { LOOKS: {} };
      // (a state may leave its look's coat off, `coat: false`: a foe's flaming, whose fire is its look)
      const coatless = (n) => sketch.manifest.entities.every((e) => !(e && e.body && e.body.born && e.body.born.statuses && e.body.born.statuses[n]) || e.body.born.statuses[n].coat === false);
      const bornLooks = Object.fromEntries(born.filter((n) => LOOKS[n] && !(ev.looks && ev.looks[n])).map((n) => [n, coatless(n) ? { ...LOOKS[n], coat: false } : LOOKS[n]]));
      ev = { ...ev, layer0: true, ...(born.length ? { born, looks: { ...(ev.looks || {}), ...bornLooks } } : {}) };
    }
    payload.events = await fxOnto(ev);   // (its effects' light and style, laid on the events the cues made)
    payload.nonBakeable = true;
  }

  // generic, opt-in WALK camera: any world may set `walk: true` (or a config object) to offer the
  // emitThreeWorld first-person Fly/Walk navigation (WASD + pointer-lock look, ground-snap, wall
  // collision against the scene `solids`). Needed by controllable game worlds you move THROUGH — e.g.
  // a laser range. Additive; absent ⇒ orbit only.
  // A kind whose resolver reads the manifest's walk itself (`ownsWalk`: the floorplan family) has already made
  // it the payload's, framed and in the world (its spawn reflected out of the plan frame); laying the raw
  // manifest value over it would put the spawn back in the plan.
  if (payload && sketch.manifest.walk && !desc.ownsWalk) payload.walk = sketch.manifest.walk;

  // generic, opt-in WebXR: `xr: true` (or { eye, speed, snap })
  // adds an immersive-vr entry to the live /world page — a headset walks the same scene, no engine.
  // Additive; absent ⇒ the emitted page is byte-identical. Stills ignore it.
  if (payload && sketch.manifest.xr) payload.xr = sketch.manifest.xr;

  // generic, opt-in volumetric FOG: an outdoor world may set
  // `fog: true` (or a tuning object: { density, height, color, maxDist, ... }) to composite a
  // ground-hugging volumetric fog over the rasterized mesh — a raymarched overlay that clips against
  // the world's solids via a grid-culled scene SDF (see composeVolumeFog + docs/raymarch-effects-layer.md).
  // Only kinds whose registry descriptor declares a `fogBoxes` extractor carry it; it renders ONLY on
  // the live /world (three.js) path — the /svg + /scene stills ignore `payload.fog`. Additive; absent
  // ⇒ no fog.
  if (payload && sketch.manifest.fog && typeof desc.fogBoxes === 'function') {
    const boxes = desc.fogBoxes(sketch.manifest);
    if (boxes && boxes.length) {
      const opts = (sketch.manifest.fog && typeof sketch.manifest.fog === 'object') ? sketch.manifest.fog : {};
      payload.fog = composeVolumeFog(boxes, { up: 'z', ...opts });
    }
  }

  // generic, opt-in CLOUD DECK (fog's sibling, salvaged from the smoke-and-cloud spike): an outdoor
  // world may set `clouds: true` (or a tuning object: { mode: 'undershot' | 'full', base, top,
  // coverage, sun, color, density, ... }) to composite a lit cloud deck over the rasterized mesh
  // through the effects[] overlay seam (see composeCloudDeck + docs/raymarch-effects-layer.md). The
  // gate is fog's, widened: kinds whose registry descriptor declares `fogBoxes` (the band defaults to
  // above their tallest box, and `full` mode clips behind the boxes that cross it) or `clouds: true`
  // (no solids: painted-landscape). Either way the band also clears the mesh's tallest vertex. The sun
  // follows the world's baked light when it has one above the horizon. Renders ONLY on the live /world
  // path; the layer publishes its band as `meta.base` / `meta.top`. Additive; absent ⇒ no layer,
  // byte-identical.
  if (payload && sketch.manifest.clouds && (typeof desc.fogBoxes === 'function' || desc.clouds === true)) {
    const boxes = typeof desc.fogBoxes === 'function' ? (desc.fogBoxes(sketch.manifest) || []) : [];
    const c = sketch.manifest.clouds;
    const opts = (c && typeof c === 'object' && !Array.isArray(c)) ? c : {};
    const toLight = payload.light && Array.isArray(payload.light.toLight) && payload.light.toLight.length === 3 && payload.light.toLight[2] > 0.05
      ? payload.light.toLight : null;
    let floor = 0;
    for (const face of (Array.isArray(payload.faces) ? payload.faces : [])) {
      for (const corner of (face && Array.isArray(face.corners) ? face.corners : [])) if (Number.isFinite(corner[2]) && corner[2] > floor) floor = corner[2];
    }
    const deck = composeCloudDeck(boxes, { up: 'z', floor, ...(toLight ? { sun: toLight } : {}), ...opts });
    payload.effects = [...(Array.isArray(payload.effects) ? payload.effects : []), deck];
  }

  // SFX channel (geometry sfx backend, 2026-07-08). A manifest
  // `sfx: [{ verb, at:[x,y,z] | on:'<entityId>', color?, rate?, size?, params? }]` renders the "juice"
  // verb shelf (sparkle / heal / ward / aura / beacon / …) as ADDITIVE SPRITES — one sprite per bead,
  // moved each frame along the verb's path — NOT a fullscreen raymarch overlay (the overlay was
  // retired for game sfx: perf drain too severe). An `on` id resolves to that entity's transform.pos;
  // Filaments share the playscape renderer. Kokusen remains deferred for manifest sprites. Absent ⇒ payload untouched.
  if (payload && Array.isArray(sketch.manifest.sfx) && sketch.manifest.sfx.length) {
    const { resolveSpriteSfxLayers } = await import('@/lib/graph/game/glyph-sfx-sprites');
    const layers = resolveSpriteSfxLayers(sketch.manifest.sfx, sketch.manifest.entities);
    if (layers.length) payload.spriteSfx = layers;
  }

  if (payload && sketch.manifest.taijiFields !== undefined) {
    const { readWorldTaiji } = await import('../effects/world-taiji.js');
    readWorldTaiji(sketch.manifest.taijiFields);
    payload.taijiFields = sketch.manifest.taijiFields;
  }
  // generic, opt-in WEATHER channel: the world's sky (weather/weather.js). A manifest may carry `weather` (a climate's
  // name, or { climate, dwell?, blend?, start?, surface? }): the page eases its fog, falls rain, snow, dust or petals
  // round the camera and lights the storms, every moment a pure function of the world clock and the seed (the
  // manifest's, else the sketch ref's). Live only (the stills ignore it, and are not degraded: no frame is missing).
  // Additive; absent ⇒ the emitted page is byte-identical.
  // A level with a CLOCK (the clock mechanic) has a sky that turns with it: night darkens it, and its seasons swap the
  // climate. It takes the weather even when the manifest names none (clear air).
  const clockMech = sketch.manifest.game && Array.isArray(sketch.manifest.game.mechanics) ? sketch.manifest.game.mechanics.find((m) => m && m.kind === 'clock') : null;
  // (a roadway in a wet mood brings its rain when the manifest names no weather: roads/race-mood.js)
  const moodWeather = sketch.manifest.kind === 'roadway' && typeof sketch.manifest.mood === 'string' && sketch.manifest.weather == null ? (await import('@/lib/graph/roads/race-mood.js')).RACE_MOODS[sketch.manifest.mood]?.weather ?? null : null;
  const weatherSpec = sketch.manifest.weather ?? moodWeather;
  if (payload && ((weatherSpec != null && weatherSpec !== false) || clockMech)) {
    const seed = Number.isFinite(Number(sketch.manifest.seed)) ? Number(sketch.manifest.seed) : seedOfRef(sketch.ref);
    const W = readWeather(weatherSpec != null && weatherSpec !== false ? weatherSpec : { climate: { clear: 1 } }, 'weather');
    // the air is the STYLE's (era/air.js: fog colour and body, the shade, what a state's air is): a kit's style card, or a
    // sixth-gen look's reference; a world with neither gets one made of its haze at emit. `weather.air` tunes either.
    const kit = sketch.manifest.kit ?? (sketch.manifest.stage && sketch.manifest.stage.kit);
    let air = null;
    if (kit) air = (await import('@/lib/graph/gameworld/style-guide')).airOfKit(kit, W.air);
    if (!air && sketch.manifest.look) {
      const ref = resolveLookSpec(sketch.manifest.look).ref;
      air = airCard({ air: ref.air, light: ref.light }, W.air);
    }
    // (one wind: a physical level's air, or the cube's wind, carries its rain and snow its way; any other world keeps the
    // seeded heading it always had)
    const wd = payload.rupa && payload.rupa.wind ? payload.rupa.wind.dir : (() => { const cw = geocubeWindOf(sketch.manifest); return cw ? (cw === true ? 0 : cw.dir ?? 0) : undefined; })();
    const heading = wd === undefined ? undefined : Array.isArray(wd) ? Math.atan2(wd[1], wd[0]) : (wd * Math.PI) / 180;
    payload.weather = { weather: W, seed, ...(air ? { air } : {}), ...(heading !== undefined ? { heading: Math.round(heading * 1e6) / 1e6 } : {}) };
    if (clockMech) {
      // the seasons' climates, in turn (spring, summer, autumn, winter unless the clock names its own)
      const climates = Number.isInteger(clockMech.seasons) && clockMech.seasons > 0 ? (Array.isArray(clockMech.climates) && clockMech.climates.length === 4 ? clockMech.climates : SEASON_CLIMATES) : null;
      payload.weather = { ...payload.weather, clock: true, ...(climates ? { seasons: climates.map((c, k) => readWeather(c, `game.mechanics.clock.climates[${k}]`)) } : {}) };
    }
  }

  // the PIXEL look (`pixel`: 2 to 8, how many screen pixels a drawn one covers): the page draws small and blows it up
  // without smoothing; or the pixel LENS (`pixel: { lines?, colors?, palette?, outline?, snap? }`, scene/pixel-lens.js):
  // whole-number scale, one palette, the bodies outlined, the camera in whole pixels. Absent: every byte as it was.
  if (payload && sketch.manifest.pixel !== undefined && sketch.manifest.pixel !== false) {
    const k = readPixelLook(sketch.manifest.pixel);
    payload.pixel = isPixelLens(k) ? { lens: k, scale: 4 } : { scale: k };
  }

  // the ENDLESS RUNNER (worlds/controllable/runner.js): the pilot runs on its own down lanes, the rows laid ahead of it
  // as it plays; the page carries the runner's engine and view only then. Absent: every byte as it was.
  if (payload && sketch.manifest.runner != null && sketch.manifest.runner !== false) payload.runner = readRunner(sketch.manifest.runner);

  // the GRADE (scene/channels/grade.js): the page's compositing stage, a word or dials; the frame pass carries it only then.
  // Absent: every byte as it was.
  if (payload && sketch.manifest.grade != null && sketch.manifest.grade !== false) { const G = readGrade(sketch.manifest.grade); if (G) payload.grade = G; }

  // the STYLE METER (worlds/controllable/style.js): how well the pilot fights, read off the world each step; the page
  // composes it only then. Absent: every byte as it was.
  if (payload && sketch.manifest.styleMeter != null && sketch.manifest.styleMeter !== false) payload.styleMeter = sketch.manifest.styleMeter === true ? {} : sketch.manifest.styleMeter;
  // the WORLD CLOCK (worlds/controllable/world-clock.js): moments that slow or hold a live world on what happens in it, the
  // camera keeping real time; the page composes the clock only then. Absent: every byte as it was.
  if (payload && sketch.manifest.tempo != null && sketch.manifest.tempo !== false) { const T = readTempo(sketch.manifest.tempo); if (T) payload.tempo = T; }
  // KEYING (worlds/controllable/keying.js): the animated bodies posed on twos or threes, each layer its own grain, the
  // world and the camera on ones; the page carries the key clock only then. Absent: every byte as it was.
  if (payload && sketch.manifest.keying != null && sketch.manifest.keying !== false) { const K = readKeying(sketch.manifest.keying); if (K) payload.keying = K; }
  // (and a scene's own moments, its script's slow motion and freezes, playscape/ui/scenes.js sceneMoments: the clock
  // composed for them, beside the world's own; none ⇒ as it was)
  if (payload && playEv?.scenes) {
    const { sceneMoments } = await import('@/lib/graph/playscape/ui/scenes.js'), own = sceneMoments(playEv.scenes);
    if (own.length) payload.tempo = { moments: [...(payload.tempo?.moments ?? []), ...own.filter((m) => !(payload.tempo?.moments ?? []).some((x) => x.on === m.on))] };
  }

  // the SCREEN a game is made for (game/screen.js): the page holds its frame, the least a player sees, and the cameras'
  // fov is derived at it. Absent: the page's own box, every byte as it was.
  if (payload && sketch.manifest.screen != null) {
    const S = readScreen(sketch.manifest.screen);
    payload.screen = screenPayload(S);
    payload.viewBox = screenFrame(S, 1120);
  }

  // generic, opt-in AUDIO channel: synthesized WebAudio presence — an ambient
  // soundtrack (inline recipe or a stored beats artifact by `beatsRef`, inlined here so the page
  // stays self-contained), bus-event SFX cues, gait footsteps, and wind shaped by the scene's
  // declared time. Renders ONLY on the live /world path (the audio channel is not emitted on
  // capture runs, so muted bakes stay byte-identical); the /svg + /scene stills ignore it.
  // Presentation, not simulation — it reads sim state and never feeds back. Additive; absent ⇒
  // untouched. NOT flagged nonBakeable: audio has no visual frame, so stills stay full-fidelity.
  // A kind may name its own defaults first (`desc.audio(manifest) → audio spec`: the historic kind's
  // `soundtrack: 'default'` is its culture's period music); a kind without one reads the manifest's as written.
  if (payload && sketch.manifest.audio && typeof sketch.manifest.audio === 'object') {
    const mechanics = Array.isArray(sketch.manifest.game?.mechanics) ? sketch.manifest.game.mechanics.map((m) => m && m.kind).filter(Boolean) : [];
    // (the sounds its play names by word, a cue's `sound`: voiced by its sound sheet)
    const sounds = playEv ? [...new Set((playEv.reactions ?? []).filter((r) => r && r.do === 'emit' && typeof r.type === 'string' && r.type.startsWith('sfx:')).map((r) => r.type.slice(4)))].sort() : [];
    // (and the music its play changes to by word, a cue's `music`: a piece each mood)
    const music = playEv ? [...new Set((playEv.reactions ?? []).filter((r) => r && r.do === 'emit' && typeof r.type === 'string' && r.type.startsWith('music:')).map((r) => r.type.slice(6)))].sort() : [];
    const resolvedAudio = resolveWorldAudio(desc.audio ? desc.audio(sketch.manifest) : sketch.manifest.audio, { time, ref: sketch.ref, mechanics, ...(sounds.length ? { sounds } : {}), ...(music.length ? { music } : {}) });
    if (resolvedAudio) payload.audio = resolvedAudio;
  }
  // a BOSS FIGHT and a metroidvania's HELD GATES heard (scene/channels/boss-audio.js, sfx-shelf/boss-sounds.js): each boss's
  // moves told and landing, its voice, its second form and its fall; a boss's room shut and opened, a gate broken by its
  // kind, a wall struck down. Joins the level's own audio (its style and flavor its sheet's, its game's `sound.bosses`);
  // a level with no audio hears none of it.
  if (payload && payload.audio && (payload.heldGates || (payload.entities || []).some((e) => e && e.rule && e.rule.boss && e.rule.boss.moves)) && !payload.audio.director && !payload.audio.gates) {
    const { bossAudio } = await import('@/lib/graph/scene/channels/boss-audio.js');
    const sh = sketch.manifest.audio?.sfx?.sheet;
    const ba = bossAudio(payload, { own: sh?.bosses ?? null, style: sh?.style === 'mouth' || !sh?.style ? 'realistic' : sh.style, flavor: sh?.flavor ?? null });
    if (ba) Object.assign(payload.audio, resolveWorldAudio(ba, { time, ref: sketch.ref }) ?? {});
  }
  // a biocube's FAUNA heard (era/fauna-audio.js): the field's kinds and its herds calling from where they live, as place
  // sounds joining the level's audio (its own cues win), only where the sound library records their voices. None ⇒ nothing.
  if (payload && (payload.fauna || (payload.entities || []).some((e) => e && e.fauna))) {
    const { faunaAudio } = await import('@/lib/graph/era/fauna-audio.js');
    const fa = faunaAudio({ fauna: payload.fauna ?? null, entities: payload.entities ?? [] });
    if (fa) {
      const A = resolveWorldAudio(fa, { time, ref: sketch.ref });
      payload.audio = payload.audio ? { ...payload.audio, cues: { ...A.cues, ...(payload.audio.cues ?? {}) }, emitters: [...(payload.audio.emitters ?? []), ...A.emitters].slice(0, 32) } : A;
    }
  }

  // generic, opt-in GAME channel: the level contract. A manifest may
  // carry `game` ({ levelRef, consumes, produces, presets, on? }) declaring the level's signature —
  // which store slices parameterize it and which typed events its outcome envelope may carry.
  // The emitted page gains the `__mojGame` bridge: params arrive from a hosting game SHELL via
  // versioned postMessage (or fall back to the contract's `presets.default`, so a level with no
  // shell stays playable standalone), and ONE outcome envelope leaves at level end. The store
  // itself lives in the shell/artifact, never here — play data never enters mojulo. Contract
  // faults are authoring errors: fail the mint loudly, not the player. Additive; absent ⇒
  // byte-identical HTML to today. NOT nonBakeable: the contract adds no visual frame, and capture
  // runs keep the bridge (preset-fed, messaging inert) so completability audits can read the
  // envelope from the probe stream.
  if (payload && sketch.manifest.game && typeof sketch.manifest.game === 'object') {
    const { validateLevelContract, normalizeLevelContract } = await import('@/lib/graph/game/level-contract.js');
    // chapters that carry add their setFlag rows (idempotent over a mechanics-synthesized contract)
    const { chapterContract } = await import('@/lib/graph/playscape/ui/chapters.js');
    const { sceneContract } = await import('@/lib/graph/playscape/ui/scenes.js');
    const game = sceneContract(chapterContract(sketch.manifest.game, sketch.manifest.play), sketch.manifest.play);
    const v = validateLevelContract(game);
    if (!v.ok) throw new Error(`game channel contract is invalid:\n- ${v.errors.join('\n- ')}`);
    payload.game = normalizeLevelContract(game);
  }
  // a side-view fight on the world (an arena, versus/versus-arena.js): the plane, the walls, the roster solved here,
  // the level wire's names; the page's versus channel fights on it. Absent ⇒ nothing (scene/channels/versus.js).
  if (payload && sketch.manifest.versus && typeof sketch.manifest.versus === 'object') {
    const { versusArenaData } = await import('@/lib/graph/versus/versus-page.js');
    const { withCharacters, characterBodies } = await import('@/lib/graph/versus/versus-character.js');
    const measured = await withCharacters(sketch.manifest.versus);
    // a character fights in its own body: its rig's parts, carried once per character (none: nothing added)
    payload.versus = versusArenaData({ ...measured, bodies: await characterBodies(measured.roster, { register: measured.register ?? null }) });
    // a fight game's bodies are drawn under the cast rig (versus/versus-cast.js: its card, in the game's register); an
    // arena made before the register carries none
    if (payload.versus.register) { const { fightCast } = await import('@/lib/graph/versus/versus-cast.js'); payload.versus.cast = fightCast(payload.versus.register); }
    // a fight game (one with a register) sounds its blows from the SFX shelf (versus/versus-sfx.js): its cues on the
    // page's audio channel, joining what audio the level already has (its own cues win); an arena made before the
    // register carries none and keeps its beeps
    const { fightAudio } = await import('@/lib/graph/versus/versus-sfx.js');
    const fa = fightAudio({ register: measured.register ?? null });
    if (fa) {
      const A = resolveWorldAudio(fa, { time, ref: sketch.ref });
      payload.audio = payload.audio ? { ...payload.audio, cues: { ...A.cues, ...(payload.audio.cues ?? {}) }, vary: payload.audio.vary ?? A.vary, mix: payload.audio.mix ?? A.mix } : A;
    }
  }
  // the damage ring (gameworld/damage-ring.js): where each hit the pilot takes came from, round the aim, on a page whose
  // HUD is its own (a quick shooter's level, a deathmatch). Absent ⇒ nothing (scene/channels/damage-ring.js).
  if (payload && sketch.manifest.damageRing) {
    const { readDamageRing } = await import('@/lib/graph/gameworld/damage-ring.js');
    payload.damageRing = readDamageRing(sketch.manifest.damageRing, 'damageRing');
  }
  // the arm itself in the hands (gameworld/arms-kit.js): a pilot's slot that asks (`gunplay.view.detail: 'arm'`) is handed
  // the arm as the arms library builds it, part by part; the recipe carries the ask and the build words, never the mesh.
  // No slot asks ⇒ nothing (the view draws each arm as its parts' boxes, as before).
  if (payload && Array.isArray(payload.entities) && payload.entities.some((e) => Array.isArray(e?.rule?.loadout) && e.rule.loadout.some((sl) => sl?.gunplay?.view?.detail === 'arm'))) {
    const { withArmMeshes } = await import('@/lib/graph/gameworld/arms-kit.js');
    payload.entities = withArmMeshes(payload.entities);
  }
  // a mission on the world (gameworld/mission-level.js): its plan, its tasks and its briefing; the page's mission channel
  // draws its briefing, HUD, pause and debrief on mana-ui from them. Absent ⇒ nothing (scene/channels/mission.js).
  if (payload && sketch.manifest.mission && typeof sketch.manifest.mission === 'object' && Array.isArray(sketch.manifest.mission.tasks)) payload.mission = sketch.manifest.mission;
  // a space mission's briefing over its cockpit level (campaign/: its design, read and drawn as the holo table); the
  // page's briefing channel holds the mission behind it until Launch. Absent ⇒ nothing (scene/channels/briefing.js).
  if (payload && sketch.manifest.kind === 'airspace' && sketch.manifest.briefing && typeof sketch.manifest.briefing === 'object') {
    const { readMission } = await import('@/lib/graph/campaign/mission.js');
    const { briefingData } = await import('@/lib/graph/campaign/briefing.js');
    // (an arcade stage's design, one that names its route, told on the same table: campaign/stage.js)
    // (a stage's: on its real ground when it is flown down a planet or a moon, campaign/stage-ground.js)
    if (sketch.manifest.briefing.route !== undefined) {
      const { readStage, stageBriefingData } = await import('@/lib/graph/campaign/stage.js');
      const { stageGround } = await import('@/lib/graph/campaign/stage-ground.js');
      payload.briefing = { data: stageBriefingData(readStage(sketch.manifest.briefing), { ground: stageGround(sketch.manifest, { seed: sketch.manifest.seed ?? 1 }) }) };
    }
    else payload.briefing = { data: briefingData(readMission(sketch.manifest.briefing)) };
  }
  // an assault frame's operation told on the holo table over its field (campaign/operation-brief.js): its level carries
  // the table's data whole, made as the level was. Absent ⇒ nothing
  else if (payload && sketch.manifest.kind === 'geocube' && sketch.manifest.briefing?.data && typeof sketch.manifest.briefing.data === 'object') payload.briefing = { data: sketch.manifest.briefing.data };
  // (a geocube level with a guide of its own, a frame's: the way to its tasks' places and what it teaches as it is played,
  // channels/guide.js)
  if (payload && sketch.manifest.kind === 'geocube' && sketch.manifest.guide && Array.isArray(sketch.manifest.guide.steps) && !payload.guide) payload.guide = sketch.manifest.guide;
  // (and its spoken lines, shown as they are said: gameworld/script.js, channels/comms.js)
  if (payload && sketch.manifest.comms && sketch.manifest.comms.lines && !payload.comms) payload.comms = sketch.manifest.comms;
  // (and its radio calls, the game held while each is on: gameworld/script.js `calls`, channels/calls.js)
  if (payload && sketch.manifest.calls && sketch.manifest.calls.calls && !payload.calls) payload.calls = sketch.manifest.calls;
  // (and the sea under a ship a level holds still, as if it made way: channels/controllable/boat-water.js)
  if (payload && sketch.manifest.shipSea && sketch.manifest.shipSea.sea && !payload.shipSea) payload.shipSea = sketch.manifest.shipSea;
  // (a moored ship's deck walked, a level's `moored`: its walk a static face a body stands on, its rails and house
  // colliders, gameworld/infiltration-level.js; on a land the geocube built, which knows nothing of the ship)
  if (payload && sketch.manifest.moored && Array.isArray(sketch.manifest.moored.faces)) {
    payload.faces = [...(payload.faces ?? []), ...sketch.manifest.moored.faces];
    payload.colliders = [...(payload.colliders ?? []), ...(sketch.manifest.moored.colliders ?? [])];
  }
  // (and a level's own distance haze, its sea's air: an open night's, gameworld/infiltration-level.js)
  if (payload && sketch.manifest.haze && typeof sketch.manifest.haze === 'object' && Number.isFinite(sketch.manifest.haze.density) && typeof sketch.manifest.haze.color === 'string' && !payload.haze) payload.haze = { color: sketch.manifest.haze.color, density: sketch.manifest.haze.density };
  // (and the groups of its stage no body stands on and no camera is lifted onto: a roof over the play, gameworld/sea-pen.js)
  if (payload && Array.isArray(sketch.manifest.footless) && sketch.manifest.footless.length && !payload.footless) payload.footless = sketch.manifest.footless.slice();
  // (and its finds, each scan's specimen revealed as it is met: channels/find-reveal.js)
  if (payload && sketch.manifest.kind === 'geocube' && Array.isArray(sketch.manifest.finds) && sketch.manifest.finds.length) payload.finds = sketch.manifest.finds;
  // (and its plumes, a prop's drive lit: channels/plume.js)
  if (payload && sketch.manifest.kind === 'geocube' && Array.isArray(sketch.manifest.plumes) && sketch.manifest.plumes.length) payload.plumes = sketch.manifest.plumes;
  // a flying lesson's brief over its level (gameworld/lesson-brief.js: the instructor's words, the sky, the tasks, the
  // medals); the page's lesson channel holds the lesson behind it until Start. Absent ⇒ nothing (scene/channels/lesson-brief.js).
  if (payload && sketch.manifest.kind === 'airspace' && sketch.manifest.lesson && typeof sketch.manifest.lesson === 'object') {
    const { lessonBriefData } = await import('@/lib/graph/gameworld/lesson-brief.js');
    payload.lesson = { data: lessonBriefData(sketch.manifest.lesson) };
  }
  // a flown craft's speed in the world round it (scene/channels/speed-fx.js): speed lines in the air, dust in space, from
  // its pilot's rule (a rail stage's, a cockpit's); a level nothing flies in carries none
  if (payload && sketch.manifest.kind === 'airspace' && Array.isArray(sketch.manifest.entities)) {
    const [{ speedFxConfig }, { isSpace }] = await Promise.all([import('@/lib/graph/scene/channels/speed-fx.js'), import('@/lib/graph/skyscape/airspace.js')]);
    const fx = speedFxConfig(sketch.manifest, { space: isSpace(sketch.manifest) });
    if (fx) payload.speedfx = fx;
  }
  // a flown craft's sounds (scene/channels/flight-audio.js: the kit by its pilot's rule, sfx-shelf/flight-sounds.js): its
  // engine, the air, its guns, its hits, its kills, the stall, the landing, the lock; the level's own audio over them (its
  // cues win), none where it says `audio: false`; a level nothing flies in carries none
  if (payload && sketch.manifest.kind === 'airspace' && Array.isArray(payload.entities) && !(payload.audio && payload.audio.flight)) {
    const { flightAudio } = await import('@/lib/graph/scene/channels/flight-audio.js');
    const fa = flightAudio(payload, sketch.manifest);
    if (fa) {
      const A = resolveWorldAudio(fa.spec, { time, ref: sketch.ref });
      const mix = { ...(payload.audio?.mix ?? A.mix ?? {}), reach: Math.max(payload.audio?.mix?.reach ?? 0, fa.reach) };
      payload.audio = payload.audio ? { ...payload.audio, flight: A.flight, cues: { ...(A.cues ?? {}), ...(payload.audio.cues ?? {}) }, mix: { distance: true, ...mix } } : { ...A, mix };
    }
  }

  // a brawl on the world (brawl/brawl-levels.js brawlLevel): its practice yard, the belt and the practice (who plays,
  // the dummies, the things); the page's brawl channel plays it, its blows sounded from the SFX shelf as a fight's are.
  // Absent (or a brawl block with no practice yet) ⇒ nothing (scene/channels/brawl.js).
  if (payload && sketch.manifest.brawl && typeof sketch.manifest.brawl === 'object' && (sketch.manifest.brawl.practice || sketch.manifest.brawl.street)) {
    const { brawlYardData } = await import('@/lib/graph/brawl/brawl-page.js');
    // its roster's characters measured from the store as a fight's are, each played in its own body with its own clips
    // (under a register, its lit export, for the yard to draw every body the register's one way), as a fight's arena does
    const { withCharacters, characterBodies } = await import('@/lib/graph/versus/versus-character.js');
    // (a STREET fought down, `brawl.street`, is read as the yard is: its roster's characters, its bodies)
    const isStreet = !sketch.manifest.brawl.practice;
    const practice = await withCharacters(isStreet ? sketch.manifest.brawl.street : sketch.manifest.brawl.practice);
    const bodies = Array.isArray(practice.roster) ? await characterBodies(practice.roster, { register: sketch.manifest.brawl.register ?? null }) : null;
    payload.brawl = brawlYardData({ ...sketch.manifest.brawl, ...(isStreet ? { street: practice } : { practice }) }, bodies);
    // (under a register its bodies are drawn under the cast rig, as a fight's are: versus/versus-cast.js)
    if (payload.brawl.register) { const { fightCast } = await import('@/lib/graph/versus/versus-cast.js'); payload.brawl.cast = fightCast(payload.brawl.register); }
    const { fightAudio } = await import('@/lib/graph/versus/versus-sfx.js');
    const fa = fightAudio({ register: sketch.manifest.brawl.register ?? 'western' });
    if (fa) {
      const A = resolveWorldAudio(fa, { time, ref: sketch.ref });
      payload.audio = payload.audio ? { ...payload.audio, cues: { ...A.cues, ...(payload.audio.cues ?? {}) }, vary: payload.audio.vary ?? A.vary, mix: payload.audio.mix ?? A.mix } : A;
    }
    // the run & gun's range: every gun's shot and landing (the shelf's and those passed in), the range's own sounds;
    // without one, the street's own (a mount's crash, a wreck's metal, the ground dug out of)
    const { gunAudio, streetAudio, brawlAudio } = await import('@/lib/graph/brawl/brawl-sfx.js');
    // the brawler's sound sheet (brawl-sfx.js BRAWL_SOUNDS): its blows thrown and landed and its bodies' voices, by shelf
    // word in the sheet's style (`brawl.sound.style`; the newest voices first), over the fight's family cues
    { const BA = resolveWorldAudio(brawlAudio({ ...(sketch.manifest.brawl.sound?.style ? { style: sketch.manifest.brawl.sound.style } : {}) }), { time, ref: sketch.ref });
      payload.audio = payload.audio ? { ...payload.audio, cues: { ...(payload.audio.cues ?? {}), ...BA.cues }, mix: BA.mix ?? payload.audio.mix } : BA; }
    if (!practice.range) {
      const A = resolveWorldAudio(streetAudio(), { time, ref: sketch.ref });
      payload.audio = payload.audio ? { ...payload.audio, cues: { ...(payload.audio.cues ?? {}), ...A.cues } } : A;
    }
    if (practice.range) {
      const { GUN_IDS, readGun } = await import('@/lib/graph/brawl/brawl-guns.js');
      const ga = gunAudio([...GUN_IDS.map((g) => readGun(g)), ...(practice.range.guns ?? []).map((g) => readGun(g))]);
      const A = resolveWorldAudio(ga, { time, ref: sketch.ref });
      payload.audio = payload.audio ? { ...payload.audio, cues: { ...(payload.audio.cues ?? {}), ...A.cues } } : A;
    }
  }
  // an athletic meet on a track (contest/meet-arena.js): the event, the lanes, the register, the contest compiled, the
  // level wire's names; the page's meet channel runs it. Absent ⇒ nothing (scene/channels/contest.js). Each sport's
  // athletes (characters by ref, contest/athletes.js) are packed here, so a sport follows its characters' edits
  if (payload && sketch.manifest.meet && typeof sketch.manifest.meet === 'object') {
    const { meetArenaData } = await import('@/lib/graph/contest/meet-arena.js');
    const { athleteBodies } = await import('@/lib/graph/contest/athletes.js');
    payload.meet = meetArenaData(sketch.manifest.meet, { bodies: await athleteBodies(sketch.manifest.meet.athletes) });
  }
  // a net game on a court (contest/match-arena.js): the sport, the players, the register, the contest compiled, the
  // level wire's names; the page's court channel plays it. Absent ⇒ nothing (scene/channels/contest.js).
  if (payload && sketch.manifest.court && typeof sketch.manifest.court === 'object') {
    const { matchArenaData } = await import('@/lib/graph/contest/match-arena.js');
    const { athleteBodies } = await import('@/lib/graph/contest/athletes.js');
    payload.court = matchArenaData(sketch.manifest.court, { bodies: await athleteBodies(sketch.manifest.court.athletes) });
  }
  // a turn sport on a course (contest/turn-arena.js): the sport, the seats, the register, the contest compiled, the
  // level wire's names; the page's turns channel plays it. Absent ⇒ nothing (scene/channels/contest.js).
  if (payload && sketch.manifest.turns && typeof sketch.manifest.turns === 'object') {
    const { turnsArenaData } = await import('@/lib/graph/contest/turn-arena.js');
    const { athleteBodies } = await import('@/lib/graph/contest/athletes.js');
    payload.turns = turnsArenaData(sketch.manifest.turns, { bodies: await athleteBodies(sketch.manifest.turns.athletes) });
  }
  // a team goal game on a pitch (contest/team-arena.js): the sport, the players, the register, the contest compiled,
  // the level wire's names; the page's pitch channel plays it. Absent ⇒ nothing (scene/channels/contest.js).
  if (payload && sketch.manifest.pitch && typeof sketch.manifest.pitch === 'object') {
    const { teamArenaData } = await import('@/lib/graph/contest/team-arena.js');
    const { athleteBodies } = await import('@/lib/graph/contest/athletes.js');
    payload.pitch = teamArenaData(sketch.manifest.pitch, { bodies: await athleteBodies(sketch.manifest.pitch.athletes) });
  }
  // a bat-and-ball game on a field (contest/innings-arena.js): the sport, the players, the register, the contest
  // compiled, the level wire's names; the page's innings channel plays it. Absent ⇒ nothing (scene/channels/contest.js).
  if (payload && sketch.manifest.innings && typeof sketch.manifest.innings === 'object') {
    const { inningsArenaData } = await import('@/lib/graph/contest/innings-arena.js');
    const { athleteBodies } = await import('@/lib/graph/contest/athletes.js');
    payload.innings = inningsArenaData(sketch.manifest.innings, { bodies: await athleteBodies(sketch.manifest.innings.athletes) });
  }
  // a persona's read on a SCREEN in the world (persona/screen.js: the news broadcast): each screen its read compiled, its
  // captions cued, the fidelity the world's era gives its hero; the page's broadcasts channel plays it. Absent ⇒ nothing.
  if (payload && sketch.manifest.broadcasts !== undefined) {
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const { broadcastScreens } = await import('@/lib/graph/persona/screen.js');
    payload.broadcasts = broadcastScreens(sketch.manifest.broadcasts, { era, lookup: (r) => SketchRepository.getByRef(r) });
  }

  // a board game lifted into a hologram arena (tabletop/holo-arena.js): the game dealt, its board on the stage, each
  // kind's body, the level wire's names; the page's holo channel plays it. Absent ⇒ nothing (scene/channels/holo.js).
  if (payload && sketch.manifest.holo && typeof sketch.manifest.holo === 'object') {
    const { holoArenaData } = await import('@/lib/graph/tabletop/holo-arena.js');
    const { athleteBodies } = await import('@/lib/graph/contest/athletes.js');
    payload.holo = holoArenaData(sketch.manifest.holo, { bodies: await athleteBodies(sketch.manifest.holo.characters) });
  }
  // a match-3 lifted onto a slab of minerals (match3/match3-stage.js): the level, the board on the stage, each stone's
  // body and its optics, the level wire's names; the page's match3 channel plays it. Absent ⇒ nothing (scene/channels/match3.js).
  if (payload && sketch.manifest.match3 && typeof sketch.manifest.match3 === 'object') {
    const { match3Data } = await import('@/lib/graph/match3/match3-stage.js');
    payload.match3 = match3Data(sketch.manifest.match3);
  }
  // a board over the world's own ground (board/board-scene.js boardOverWorld: a level played as a tactics battle): its
  // spots a layer over the stage, its battle and the figures of who fights it. Absent ⇒ nothing (scene/channels/board.js).
  // (a city's `board` is its plan's street grid, city/plan: never spots)
  if (payload && kind !== 'board' && kind !== 'city' && sketch.manifest.board && typeof sketch.manifest.board === 'object') {
    const [{ boardOverWorld }, { boardFigures }] = await Promise.all([import('@/lib/graph/board/board-scene.js'), import('@/lib/graph/board/board-figures.js')]);
    Object.assign(payload, boardOverWorld(payload, sketch.manifest.board, { play: sketch.manifest.play }));
    Object.assign(payload, await boardFigures(payload, { heroFigure, figures: sketch.manifest.board.battle?.figures }));
  }

  // UNSHADED honesty: FLAT_LIGHT only reaches the kinds that shade
  // through the ctx.light seam onto the vexar Lambert solve (workbench / assembler / manji-tree,
  // and unitRef rig figures inside a controllable world). Two families are NOT flattened: the
  // environment kinds (rooms / suites / cities / floorplans / dungeons) render through
  // scene-css3d's baked, camera-independent traced-diffusion model that FLAT_LIGHT can't touch;
  // and the other object studies (figure / carved-solid / css3d-turntable, science views) bake
  // their own lighting internally rather than through ctx.light. For all of these, unshaded is a
  // silent no-op (deliberately not chased — a separate, larger change, out of scope here), so
  // surface a non-fatal note. Payload-only metadata — emitThreeWorld destructures known keys and
  // ignores this, so no emitted page changes; absent unshaded ⇒ unset.
  if (unshaded && payload && !UNSHADED_LAMBERT_KINDS.has(kind)) {
    payload.unshadedWarning = `kind '${kind}' does not shade through the vexar FLAT_LIGHT seam (it bakes environment/self lighting), so unshaded export did not flatten it — the exported base still carries baked lighting.`;
  }

  // the LOOK lands last among the face passes: every face the world placed above (items, statues, figures) is baked
  // under one light
  if (payload && lookSpec) applyLook(payload, lookSpec, { bake: bakeLook });

  // A recipe-level unit declaration (`manifest.metersPerUnit`): a kind authored at another
  // scale (the fractal city's storey is 0.82 units — a town scale, not metres) says so on the
  // recipe, and the exporters' root scale + the engine score follow (scene-gltf, engine-score),
  // so a level reads at human scale beside an engine character. A kind that declares its own
  // (the floorplan: feet) wins; absent both ⇒ unset, byte-identical. Web render: untouched.
  if (payload && payload.metersPerUnit == null) {
    const mpu = Number(manifest?.metersPerUnit);
    if (Number.isFinite(mpu) && mpu > 0) payload.metersPerUnit = mpu;
  }
  // A recipe that carries its own `units` label (the workbench family: `units:'cm'`) is the
  // same declaration in a different spelling — the print scale, USD and the Blender pack already
  // read it through world-units.js; the glTF root and every engine leg now do too, so a 9 cm mug
  // imports 9 cm tall, not 9 m. Only the recipe's OWN label
  // counts here (source 'manifest'): a kind's authoring unit (the floorplan's feet) is the kind's
  // to declare on its payload, and a label-less recipe stays byte-identical — one rule with the
  // print path, which refuses to assume centimetres. Metres (mpu 1) leaves the key unset.
  if (payload && payload.metersPerUnit == null) {
    const declared = declaredUnits(manifest);
    if (declared && declared.source === 'manifest') {
      const mpu = metersPerUnitFor(declared.units);
      if (Number.isFinite(mpu) && mpu > 0 && mpu !== 1) payload.metersPerUnit = mpu;
    }
  }

  // generic, opt-in MARKS: a pointer at a world point — authored `marks`, and the rigidity sensor's weak spots when
  // the row stores a `strength` spec (`strength.show: false` keeps them off). Only its rings pulse; the part, the
  // arrow and the label stay still. It is not a face, so no mesh export carries it. Absent both ⇒ payload untouched.
  if (payload && ((Array.isArray(manifest.marks) && manifest.marks.length) || (manifest.strength && typeof manifest.strength === 'object' && manifest.strength.show !== false))) {
    const { worldMarks } = await import('@/lib/graph/strength/world-marks');
    const marks = worldMarks(payload, manifest, { mmPerUnit: (payload.metersPerUnit ?? 1) * 1000 });
    if (marks.length) payload.marks = marks;
  }

  // generic, opt-in SHOOT PLAN (lib/graph/shoot/): cameras keyed in After Effects terms and a cut list, drawn by the
  // World page as objects (frustum, point of interest, motion path, a dot per frame). Not a face, so no mesh export
  // carries it; renderers read the plan itself. A key may follow something that moves on a schedule (a walker, a car,
  // a mover), read off this payload. Absent, or nothing readable ⇒ payload untouched.
  if (payload && manifest.shoot && typeof manifest.shoot === 'object') {
    const { normalizeShoot, lowerShoot } = await import('@/lib/graph/shoot/plan');
    const { shootSubjects, worldIsLive } = await import('@/lib/graph/shoot/subjects');
    const subjects = shootSubjects(payload);
    const { plan } = normalizeShoot(manifest.shoot, { subjects });
    // a live world (entities, physics) plays as it goes: the page runs the plan on its clock instead of rewinding it
    if (plan) payload.shoot = lowerShoot(plan, { subjects, live: worldIsLive(payload) });
  }

  // generic, opt-in TOUR (lib/graph/exhibit/tour.js): an exhibit's stops stepped through on the World page, each a camera,
  // a caption and the groups it lights. Read against this payload (a named camera exists, a lit group is drawn) and
  // refused when it is not, so update_sketch says what is wrong before anything is stored. A shader world (raymarched)
  // has no groups and no page cameras to tour yet. Absent ⇒ payload untouched.
  // Its BRIEF, kept as `curation` (lib/graph/exhibit/brief.js: the aims, the audiences, the claims and the expert's sign-off) is read here
  // too, so update_sketch refuses a bad one; a stop that states the brief's claims takes their grade and sources. The
  // brief itself draws nothing on the page (its catalogue is /bible?book=exhibit).
  if (payload && (manifest.tour !== undefined || manifest.curation !== undefined)) {
    const { readBrief } = await import('@/lib/graph/exhibit/brief');
    const brief = manifest.curation !== undefined ? readBrief(manifest.curation) : null;
    if (manifest.tour !== undefined) {
      if (payload.raymarch) throw new Error('tour: a shader exhibit (raymarched) takes no tour yet; tour a mesh exhibit, or stand this one in a world (compose_world overrides.science)');
      const { readTour, tourGroups } = await import('@/lib/graph/exhibit/tour');
      payload.tour = readTour(manifest.tour, { cameras: payload.cameras || [], groups: tourGroups(payload), claims: brief?.claims ?? null });
      // its narration (exhibit/narration.js): each held recording inline for the page; one this machine lacks is quiet
      if (payload.tour.stops.some((s) => s.narration)) {
        const { attachVoices } = await import('@/lib/graph/exhibit/narration');
        payload.tour = attachVoices(payload.tour).tour;
      }
    }
  }

  // Authored puddles reuse the wet mask's shared pass, never the geometry or
  // physics. Leave inherited wet surfaces byte-for-byte alone when absent.
  if (payload && manifest.puddles !== undefined) {
    const { lowerPuddles } = await import('@/lib/graph/scene/channels/puddles.js');
    const wet = lowerPuddles(manifest.puddles, payload);
    if (wet) payload.wetRoad = wet;
    else delete payload.wetRoad;
  }

  // (a physical stage's tree records serve its blocks only: a world with no one in it, or no physics, never carries them)
  if (payload && payload.physicalTrees !== undefined) delete payload.physicalTrees;
  if (payload && payload.physicalGround !== undefined) delete payload.physicalGround;
  if (payload && payload.physicalRing !== undefined) delete payload.physicalRing;
  if (payload && ['meet','court','pitch','holo'].some(k=>directed(sketch.manifest?.[k]?.broadcast))) {
    const { worldProgramme } = await import('@/lib/graph/broadcast/world-programme.js');
    const { SketchRepository } = await import('@/lib/db/repositories/sketches');
    const programme = worldProgramme(sketch.manifest, payload, ref => SketchRepository.getByRef(ref));
    if (programme) payload[programme.type].programme = programme;
  }
  if (payload && !unshaded) Object.assign(payload, automaticHouse(sketch.manifest, viewOpts, payload));
  if (payload && vexar?.depiction && !viewOpts.unshaded && !viewOpts.handoff && !viewOpts.paint) {
    depictBakedWorld(payload, kind, vexar);
  }
  if(payload && sketch.manifest.earthMatter!==undefined){
    const {earthOnLevel}=await import('../materials/earth.js');
    payload.earthMatter=earthOnLevel(sketch.manifest);
  }
  return { payload, kind };
}

// The kinds whose faces shade through the ctx.light → vexar Lambert solve (lowerObjectFaces /
// bakeUnitRig), which FLAT_LIGHT genuinely neutralizes to raw albedo. Every other kind bakes its
// lighting elsewhere (scene-css3d traced diffusion, or an internal per-kind solve) that FLAT_LIGHT
// can't reach — see the unshadedWarning above. `fractal-city` honours `ctx.unshaded` in its own
// assembler (plain lighting + FLAT_LIGHT, no diffusion/moonlight/shadows), so it flattens too.
const UNSHADED_LAMBERT_KINDS = new Set(['workbench', 'scad', 'assembler', 'layered', 'manji-tree', 'controllable', 'fractal-city', 'dungeon']);
