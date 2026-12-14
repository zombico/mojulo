/**
 * The player: a hero from the hero door, driven in a world. Scapeshift makes the place; the player is what makes it
 * played, so it lives here. A hero already carries a rig and its own clips (station-loft-rig.js packs them in the
 * keys the World page plays on every rig body); what the player adds is the MOVE SET: the clips a hero lacks for the
 * runtime's states (the jump's wind-up and its flight), and which of its clips plays each state.
 *
 * The moves start from an outside ANIMATION LIBRARY (figures/library: Quaternius's CC0 locomotion ships), retargeted
 * onto the hero's rig: most heroes are happy to start with a library's walk and jump. The hero's own clips and the
 * move set's fill the gaps the library leaves; `library: false` plays the hero's own and the move set's alone.
 *
 *   LIBRARY_STATES          per library, runtime state → library clip (a jog, an idle, the jump's start and loop)
 *   PLAYER_CLIPS            the clips the move set adds, in the hero door's pose words (validated by the rig at mint)
 *   playerHero(spec)        the hero's spec with the move set's clips beside its own (its own win on a name clash)
 *   STUNT_CLIPS, stuntStates(states, own?)  a set piece's traversal: the ledge's hang, shimmy and pull up and the
 *                           slide, and its states played by them (or, for a stored hero that cannot take them, by the
 *                           jump's flight and its wind-up)
 *   playerStates(clips, library?, gaits?)  runtime state → clip: the library's where it has one (its walk, its jog the
 *                           run, its idle and jump), else the hero's own clips (forward jogs,
 *                           runs or walks, idle idles relaxed, leap and boost the jump's flight, squat)
 *   HERO_WALK_RUN           the legend's words for a hero that walks and runs: W / S run · Z walk
 *   playerWorld({ hero, heroRef, gaits?, id?, library?, level?, controls?, title?, pilot?, walk? })
 *                           a controllable world manifest: the hero as the pilot (the platform rule: WASD and Space),
 *                           a follow camera, a test course, and the controls as a `legend` idiom on the HUD; `pilot` a
 *                           mascot's measures (egocube/mascot-pilot.js): its own clips, its capsule, stride and camera;
 *                           a hero on a library runs, and walks with Z held or a pad's stick tilted (`walk: false`: it
 *                           only runs, as a lane or a runner wants); `takes` (state → the hero's jump: a feel's TAKES)
 *                           plays the hero's own jumps on the platform rule's flight, compiled onto it by the figure
 *
 * The figures map takes the hero inline (`hero`) or stored (`heroRef`, world-scene.js), so the same manifest plays a
 * hero minted once at the door.
 */
import { lowerIdioms, compose } from '../worlds/game-idioms.js';
import { resolveObject } from './objects/index.js';
import { HERO_CHASE } from './hero-chase.js';
import { clipTravel } from '../figures/clip-travel.js';

/** The move set's own clips. A wind-up crouch (the platform rule plays it for `jumpWindup` seconds, its phase the
 *  depth) and the flight (held for the whole jump: legs tucked, arms thrown up). */
export const PLAYER_CLIPS = Object.freeze({
  squat: { seconds: 0.3, keys: [
    { crouch: 0.05, spine: { lean: ['forward', 0.1] }, armL: { x: -0.15, y: 0, z: -0.98 }, elbowL: 20, armR: { x: 0.15, y: 0, z: -0.98 }, elbowR: 20 },
    { crouch: 0.32, spine: { lean: ['forward', 0.35] }, head: { pitch: 8 }, kneeL: 70, kneeR: 70, armL: { x: -0.2, y: -0.55, z: -0.8 }, elbowL: 25, armR: { x: 0.2, y: -0.55, z: -0.8 }, elbowR: 25 },
  ] },
  leap: { seconds: 0.6, keys: [
    { spine: { arch: 0.15 }, head: { pitch: -6 }, legR: { x: 0.05, y: 0.55, z: -0.83 }, kneeR: 85, legL: { x: -0.05, y: -0.2, z: -0.98 }, kneeL: 35, armL: { x: -0.35, y: 0.3, z: 0.88 }, elbowL: 30, armR: { x: 0.35, y: 0.3, z: 0.88 }, elbowR: 30 },
    { spine: { arch: 0.18 }, head: { pitch: -8 }, legR: { x: 0.05, y: 0.6, z: -0.8 }, kneeR: 90, legL: { x: -0.05, y: -0.15, z: -0.99 }, kneeL: 40, armL: { x: -0.4, y: 0.25, z: 0.88 }, elbowL: 35, armR: { x: 0.4, y: 0.25, z: 0.88 }, elbowR: 35 },
  ] },
});

/** THE STUNT HERO'S CLIPS: the traversal a set piece asks (the ledge, worlds/controllable/ledge.js; the slide,
 *  slide.js), in the same pose words. The ledge's: a body hung from a lip by its hands, facing
 *  the face (`hang`: the arms up and a little forward to the lip, the legs loose under it, the chin up to the hold), the
 *  shimmy along it (`shimmy`: one arm drawn in as the other reaches on, the hips and the legs swaying under them, a
 *  cycle the ledge's phase runs at the shimmy's pace; its arms keep near one direction, so a rig that carries a pose
 *  between keys as joint angles never swings them down through the level), and the pull up over it (`pullUp`: the elbows driven down, the chest over the
 *  lip, a knee brought up onto it; its phase the pull's). The slide's (`slide`): a surfer's crouch down the slope, the lead
 *  leg forward, the arms out for balance, the chest turned a little down it; its keys too keep near one direction. Given
 *  only to a set piece's hero (gameworld/stunt-room.js): a page without one carries none of them. */
const ARM_UP = (side, out, fwd, up = 0.93) => ({ x: side * out, y: fwd, z: up });
export const STUNT_CLIPS = Object.freeze({
  hang: { keys: [
    { spine: { arch: 0.08 }, head: { pitch: 10 }, armL: ARM_UP(-1, 0.2, 0.3), elbowL: 12, armR: ARM_UP(1, 0.2, 0.3), elbowR: 12, legL: { x: -0.04, y: 0.12, z: -0.99 }, kneeL: 18, legR: { x: 0.04, y: 0.04, z: -1 }, kneeR: 28 },
    { spine: { arch: 0.1 }, head: { pitch: 12 }, armL: ARM_UP(-1, 0.2, 0.3), elbowL: 16, armR: ARM_UP(1, 0.2, 0.3), elbowR: 16, legL: { x: -0.04, y: 0.08, z: -1 }, kneeL: 24, legR: { x: 0.04, y: 0.1, z: -0.99 }, kneeR: 20 },
  ] },
  shimmy: { keys: [
    { spine: { arch: 0.08, sideBend: ['right', 0.1] }, head: { pitch: 10 }, armL: ARM_UP(-1, 0.27, 0.3, 0.91), elbowL: 26, armR: ARM_UP(1, 0.27, 0.3, 0.91), elbowR: 8, legL: { x: -0.12, y: 0.08, z: -0.99 }, kneeL: 20, legR: { x: 0.1, y: 0.04, z: -0.99 }, kneeR: 30 },
    { spine: { arch: 0.1, sideBend: ['left', 0.1] }, head: { pitch: 12 }, armL: ARM_UP(-1, 0.17, 0.3, 0.94), elbowL: 8, armR: ARM_UP(1, 0.17, 0.3, 0.94), elbowR: 26, legL: { x: -0.02, y: 0.1, z: -0.99 }, kneeL: 28, legR: { x: 0.02, y: 0.08, z: -1 }, kneeR: 18 },
  ] },
  pullUp: { keys: [
    { spine: { arch: 0.05 }, head: { pitch: 12 }, armL: ARM_UP(-1, 0.2, 0.45, 0.85), elbowL: 95, armR: ARM_UP(1, 0.2, 0.45, 0.85), elbowR: 95, legL: { x: -0.04, y: 0.1, z: -0.99 }, kneeL: 30, legR: { x: 0.04, y: 0.1, z: -0.99 }, kneeR: 30 },
    { crouch: 0.15, spine: { lean: ['forward', 0.45] }, head: { pitch: -4 }, armL: { x: -0.25, y: 0.15, z: -0.95 }, elbowL: 25, armR: { x: 0.25, y: 0.15, z: -0.95 }, elbowR: 25, legR: { x: 0.05, y: 0.75, z: -0.65 }, kneeR: 110, legL: { x: -0.04, y: -0.1, z: -0.99 }, kneeL: 20 },
  ] },
  slide: { keys: [
    { crouch: 0.22, spine: { arch: 0.06, twist: ['left', 0.2] }, head: { pitch: 4 }, armL: { x: -0.85, y: 0.35, z: 0.3 }, elbowL: 25, armR: { x: 0.7, y: -0.4, z: -0.25 }, elbowR: 35, legL: { x: -0.1, y: 0.45, z: -0.88 }, kneeL: 25, legR: { x: 0.15, y: -0.2, z: -0.97 }, kneeR: 60 },
    { crouch: 0.26, spine: { arch: 0.08, twist: ['left', 0.24] }, head: { pitch: 6 }, armL: { x: -0.82, y: 0.38, z: 0.36 }, elbowL: 30, armR: { x: 0.7, y: -0.38, z: -0.18 }, elbowR: 40, legL: { x: -0.1, y: 0.42, z: -0.9 }, kneeL: 30, legR: { x: 0.15, y: -0.22, z: -0.96 }, kneeR: 66 },
  ] },
});
/** The stunt hero's states and the clip each plays: its own where the hero carries them, else the jump's flight (a body
 *  in the air, its arms thrown up) for a hang and a shimmy, and the wind-up's crouch for the pull and the slide, so no
 *  figure stands upright against a face or down a slope. */
export function stuntStates(states, own = true) {
  const crouch = states.squat ?? states.leap;
  return own
    ? { ...states, hang: 'hang', shimmy: 'shimmy', mantle: 'pullUp', slide: 'slide' }
    : { ...states, ...(states.leap ? { hang: states.leap, shimmy: states.leap } : {}), ...(crouch ? { mantle: crouch, slide: crouch } : {}) };
}

/** The hero's spec with the move set's clips added (the hero's own clip of the same name wins). */
export function playerHero(spec) {
  if (!spec || typeof spec !== 'object') throw new Error('player: give the hero as the hero door takes it ({ cast, head, … })');
  return { ...spec, clips: { ...PLAYER_CLIPS, ...(spec.clips || {}) } };
}

/** Per library, the clip each runtime state plays (a person: the jump's flight under boost too, no thrusters). */
export const LIBRARY_STATES = Object.freeze({
  'quaternius-ual': Object.freeze({ walk: 'Walk_Loop', forward: 'Jog_Fwd_Loop', idle: 'Idle_Loop', leap: 'Jump_Loop', boost: 'Jump_Loop', squat: 'Jump_Start', turn: 'Walk_Loop', strafe: 'Jog_Fwd_Loop', sprint: 'Sprint_Loop' }),
});
// per library, the run (`forward`) and the walk (`walk`), each its speed and its cycle's length at
// that speed, the stride that keeps the feet on the ground. The walk's: the library's Walk_Loop covers about 2 m a
// cycle (its hip swing, scaled as the jog's measured 3.3 m), so at 1.6 m/s it plays a little over its own tempo.
const LIBRARY_STRIDE = { 'quaternius-ual': { speed: 3.6, stride: 3.3 } };
const LIBRARY_WALK = { 'quaternius-ual': { speed: 1.6, stride: 2 } };
/** The hero door's own gaits a game plays (hero-motion.js), each its metres per cycle as calibrated, measured on the
 *  canonical adult heroes (male and female, landmark and anime, within 2 cm; the child build's within 3): the stride the
 *  platform rule needs to keep their feet planted. A jog is 2.45 m/s by its own clock; at a game's run speed it plays
 *  faster, never sliding. */
/** The legend's words for a hero on a library: the keys run, Z held walks (the platform rule's `walkSpeed`; a pad's
 *  stick walks tilted and runs pushed). */
export const HERO_WALK_RUN = 'W / S  run · Z  walk';
// (the sprint's 2.93 m a cycle as the door's sprint covers it, 0.55 s a cycle, on the canonical adult heroes)
export const HERO_GAIT_STRIDE = Object.freeze({ jog: 1.72, walk: 1.14, sprint: 2.93 });

/**
 * A HERO'S GAIT FITTED TO ITS BODY (`rule.gaitFit`, asked by `playerWorld({ fit: true })`; world-scene.js applies it
 * once the figure is built): the run (`forward`), the walk and the sprint its figure plays, each measured off the clip on
 * its own rig (figures/clip-travel.js), at its body's scale, so its planted foot keeps pace with the ground whatever its
 * legs. The library's strides above are one mannequin's guess; a heroine's legs carry its jog nearly 5 m a cycle. The
 * run's and the sprint's times the hero's `reach`; the walk only where the rule walks (`walkStride`), the sprint only
 * where it sprints. A clip whose feet never plant says nothing, and the rule keeps its own.
 */
export function heroGaitFit(figure, scale = 1, rule = {}) {
  const C = figure?.clips ?? {}, s = scale > 0 ? scale : 1, reach = rule.gaitFit?.reach > 0 ? rule.gaitFit.reach : 1;
  const r4 = (v) => Math.round(v * 1e4) / 1e4, m = (clip) => (clip && typeof clip === 'object' ? clipTravel(figure, clip) : null);
  const run = m(C.forward);
  const walk = rule.walkStride != null && C.walk !== C.forward ? m(C.walk) : null;
  const sprints = !!(rule.stamina || rule.sprintSpeed || rule.sprint || rule.runSprint);
  // (a sprint on the run's own clip, the held run's, strides as the run does)
  const sprint = sprints ? (C.sprint === C.forward ? run : m(C.sprint)) : null;
  return { ...(run ? { stride: r4(run * s * reach) } : {}), ...(walk ? { walkStride: r4(walk * s) } : {}), ...(sprint ? { sprintStride: r4(sprint * s * reach) } : {}) };
}

/**
 * Which clip plays each runtime state. Without a library, the hero's own by the clips it has (forward jogs, runs or
 * walks, idle idles relaxed, leap and boost hold the jump's flight, squat winds up; stagger, topple and getup its
 * reactions, a cast member's moves), its own door GAITS (`gaits`: its calibrated `jog` and `walk`, hero-motion.js) among
 * them. With one, the library's where it names one: its walk (Z held, a pad's stick tilted), its jog (the run), its
 * idle and its jump; the hero's own clips fill the states the library does not name (its reactions).
 */
export function playerStates(clipNames, library = null, gaits = [], run = null) {
  const has = new Set(clipNames), pick = (...xs) => xs.find((x) => has.has(x));
  const forward = pick('jog', 'run', 'walk'), idle = pick('idleRelaxed', 'idle'), leap = pick('leap');
  // a blow taken (hero-react.js and the knocked-out rest): the combat states play the hero's own reactions when it has them
  const hurt = { stagger: pick('stagger', 'hitHigh'), topple: pick('knockedOutDown'), getup: pick('knockedOutUp') };
  const own0 = Object.fromEntries(Object.entries({ forward, idle, leap, boost: leap, squat: pick('squat'), turn: pick('walk', 'run'), strafe: forward, ...hurt }).filter(([, v]) => v));
  // THE RUN ITS ROW ASKS (`run: 'sprint'`, gameworld/hero-rows.js rowRun): the hero door's sprint, its own gait, plays the
  // run (forward and strafe); a library's stamina sprint stays the library's, bound after the run (world-scene.js binds
  // the states in order, so the run keeps the door's clip though the state `sprint` names the library's)
  const runSprint = run === 'sprint' && (gaits ?? []).includes('sprint') && has.has('sprint');
  const own = runSprint ? { ...own0, forward: 'sprint', strafe: 'sprint' } : own0;
  if (!library) return own;
  if (!LIBRARY_STATES[library]) throw new Error(`player: no states for the library '${library}' (libraries: ${Object.keys(LIBRARY_STATES).join(', ')})`);
  // A RUN IS SMOOTH: the hero's own calibrated jog (its door's gait, its stride measured so the feet stay planted) wins
  // over a library's run whose hips drop further than a run's do (RUN_BOB: the Quaternius jog crouches a fifth of its hip
  // height each stride, and reads as a bounce); the library plays the rest (its walk, its idle, its jump)
  const L = LIBRARY_STATES[library], runOwn = (gaits ?? []).includes('jog') && has.has('jog') && libraryBob(library, L.forward) > RUN_BOB;
  // (and the hero's OWN SPRINT where its motion carries one, a vibe that moved it (gameworld/hero-vibe.js): its stride, its
  // reach and what its hands carry its own, over the library's)
  const sprintOwn = (gaits ?? []).includes('sprint') && has.has('sprint');
  if (runSprint) return { ...own, ...L, forward: 'sprint', strafe: 'sprint' };
  // THE HELD RUN (`run: 'held'`): the library's sprint plays the run, forward and aside, at the run's pace, and the
  // sprint held over it at the sprint's (its stamina's, where the card has one): one stride, two paces
  if (run === 'held') return { ...own0, ...L, forward: L.sprint, strafe: L.sprint };
  return { ...own, ...L, ...(runOwn ? { forward: 'jog', strafe: 'jog' } : {}), ...(sprintOwn ? { sprint: 'sprint' } : {}) };
}

/** How far a run's hips may rise and fall each stride, as a share of the hip height (a person's run: 6 to 10%). */
export const RUN_BOB = 0.12;
/** Each library's clips' hips rise and fall, a share of its own hip height, as measured off its hub (`hips`, x, y, z a
 *  frame; held here so a page that names no library never loads one: player.test.js measures them again). */
export const LIBRARY_BOB = Object.freeze({ 'quaternius-ual': Object.freeze({ Jog_Fwd_Loop: 0.2523, Sprint_Loop: 0.1444, Walk_Loop: 0.0559 }) });
/** A library clip's hips rise and fall (0 for one not measured). */
export const libraryBob = (library, clip) => LIBRARY_BOB[library]?.[clip] ?? 0;

/** The traversal states a model need not have (the city stalker's wall and gear, worlds/controllable/wall.js and
 *  swing.js; a vault out of the run, free-run.js; the crouch, stance.js): each falls back, in order, to a state every player already plays, so no figure is refused for a clip it
 *  lacks. */
export const TRAVERSAL_FALLBACK = Object.freeze({
  wall_crawl: ['climb', 'leap'],
  mantle: ['climb', 'squat', 'leap'],
  vault: ['stepVault', 'hurdle', 'leap'],
  crouch_idle: ['kneel', 'squat', 'idle'],
  crouch_walk: ['walk', 'forward'],
  prone_idle: ['crouch_idle', 'kneel', 'squat', 'idle'],
  prone_crawl: ['crouch_walk', 'walk', 'forward'],
  perch: ['kneel', 'squat', 'idle'],
  dive: ['leap'],
  swing: ['leap'],
  swing_release: ['leap'],
  zip: ['leap'],
});
/** A states map (runtime state → clip) with each traversal state it lacks played by its first fallback it has. */
export function traversalStates(states) {
  const out = { ...states };
  for (const [state, chain] of Object.entries(TRAVERSAL_FALLBACK)) {
    if (out[state]) continue;
    const to = chain.find((s) => out[s]);
    if (to) out[state] = out[to];
  }
  return out;
}

const hex = (v) => '#' + [v, v, v].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
// an axis-aligned box as faces (its top and sides) and its collider
function block(min, max, v = 0.62) {
  const [x0, y0, z0] = min, [x1, y1, z1] = max, fill = hex(v), side = hex(v * 0.82);
  const faces = [
    { corners: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], fill },
    { corners: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], fill: side },
    { corners: [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], fill: side },
    { corners: [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], fill: side },
    { corners: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], fill: side },
  ];
  return { faces, collider: { min, max } };
}

/** The test course: hop-up blocks in steps a jump clears, a flight of stairs onto a terrace, and a wall to walk into. */
export function testCourse() {
  const parts = [
    block([-1, 4, 0], [1, 6, 0.45], 0.7),        // a step a jump clears
    block([-1, 6, 0], [1, 8, 0.9], 0.64),        // the next, half a metre up again
    block([-1, 8, 0], [1, 10, 1.35], 0.58),      // the top of the hop-up
    block([4, 4, 0], [8, 9, 1.6], 0.5),          // the terrace the stairs reach
    block([-8, -2, 0], [-7.6, 6, 1.2], 0.45),    // a wall to walk into
  ];
  const stairs = resolveObject({ entry: 'stairs', variant: 'flight', from: [6, 0, 0], to: [6, 4, 1.6], width: 1.6 });
  return {
    faces: [...parts.flatMap((p) => p.faces), ...stairs.world.faces],
    colliders: [...parts.map((p) => p.collider), ...stairs.world.colliders],
  };
}

/** A controllable world with the hero as the pilot. */
export function playerWorld({ hero, heroRef, gaits, id = 'hero', library: lib = 'quaternius-ual', level, controls, title, clips: given, rule, pilot = null, walk: walks = true, takes = null, reach = 1, runSpeed = null, fit = false, run = null } = {}) {
  if (!hero && !heroRef) throw new Error('player: give a hero (inline, as the hero door takes it) or a heroRef');
  // a MASCOT pilot (egocube/mascot-pilot.js): its own clips (no library), its body's capsule, stride and camera
  const library = pilot ? null : lib, clips = pilot ? pilot.clips : given;
  const spec = hero ? playerHero(hero) : null;
  // the hero's own door gaits: given for a stored hero (`gaits`, its `motion` keys), read off an inline one
  const own = (gaits ?? (spec?.motion && typeof spec.motion === 'object' ? Object.keys(spec.motion) : [])).filter((g) => g in HERO_GAIT_STRIDE);
  const states0 = clips || playerStates(spec ? [...Object.keys(spec.clips), ...own, 'idle', 'walk', 'wave'] : [...own, 'idle', 'walk'], library || null, own, run);
  // the TAKES (a feel's, gameworld/feel/lower.js): the hero's own jumps, by the runtime's state, played on the platform
  // rule's flight; the figure compiles them onto the hero (world-scene.js heroFigure `jumps`). A mascot keeps its own
  const jumpTakes = takes && !pilot ? takes : null;
  const states = jumpTakes ? { ...states0, ...jumpTakes } : states0;
  // the game's run speed stands; the stride is the clip forward plays, so its feet keep pace with the ground
  const base = (library && LIBRARY_STRIDE[library]) || { speed: 4, stride: 3.2 };
  const pace0 = pilot ? { speed: base.speed, stride: pilot.rule.stride } : HERO_GAIT_STRIDE[states.forward] ? { speed: base.speed, stride: HERO_GAIT_STRIDE[states.forward] } : base;
  // (`reach`: a hero whose run opens its legs wider, a long stride: each stride covers that much more ground at the same
  // cadence, so it runs that much faster and its feet still keep pace with the ground; 1, as it was)
  const pace1 = reach !== 1 && !pilot ? { speed: Math.round(pace0.speed * reach * 100) / 100, stride: Math.round(pace0.stride * reach * 1000) / 1000 } : pace0;
  // (`runSpeed`: the least a place asks its runner to run, a city's: under it the run is quickened, its stride the clip's,
  // so the legs turn over faster and the feet still keep pace; a hero already that fast runs as it does)
  const pace = runSpeed > pace1.speed && !pilot ? { speed: runSpeed, stride: pace1.stride } : pace1;
  // (`fit`: the strides measured on the hero's own rig once its figure is built, heroGaitFit, these the fallback; and its
  // feet set on the ground under them as it is drawn, `body.plant`)
  // a hero on a library RUNS on the keys and WALKS with Z held, and on a pad walks with the stick tilted and runs with it
  // pushed (the platform rule's `walkSpeed`): the library's walk at its own pace, the run at the game's speed (a mascot
  // keeps its own clips and runs)
  const walk = walks && !pilot && library && LIBRARY_WALK[library] && states.walk === LIBRARY_STATES[library].walk ? LIBRARY_WALK[library] : null;
  const L = level || testCourse();
  const ground = { size: 40, cell: 2, colorA: '#8a8c90', colorB: '#94969a' };
  const floor = [];
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const x = -20 + i * 2, y = -20 + j * 2; floor.push({ corners: [[x, y, 0], [x + 2, y, 0], [x + 2, y + 2, 0], [x, y + 2, 0]], fill: (i + j) % 2 ? ground.colorA : ground.colorB, doubleSided: true }); }
  const legend = controls ?? `${walk ? HERO_WALK_RUN : 'W / S  run'} · A / D  turn · Space  jump`;
  return {
    kind: 'controllable',
    title: title || 'mojulo player test',
    bg: '#c9ccd2',
    faces: [...floor, ...L.faces],
    colliders: L.colliders,
    figures: { [id]: { ...(spec ? { hero: spec } : { heroRef }), ...(library ? { library } : {}), clips: states, ...(jumpTakes ? { jumps: [...new Set(Object.values(jumpTakes))] } : {}) } },
    entities: [{
      id, pilotable: true,
      // a person, not a suit: a jog of under 4 m/s, a hop of about a metre, a short wind-up; the stride is the run
      // cycle's length at that speed, so the feet keep pace with the ground
      rule: { type: 'platform', speed: pace.speed, ...(walk ? { walkSpeed: walk.speed, walkStride: walk.stride } : {}), turn: 2.6, jumpSpeed: 6.5, jumpWindup: library ? 0.15 : 0.08, stride: pace.stride, ...(states.sprint === 'sprint' ? { sprintStride: HERO_GAIT_STRIDE.sprint } : {}), ...(fit && !pilot ? { gaitFit: { reach } } : {}), eye: 0, collideRadius: pilot ? pilot.rule.collideRadius : 0.3, collideHeight: pilot ? pilot.rule.collideHeight : 1.7, step: 0.3, ...(rule || {}) },
      // (fitted, its feet set on the ground under them as it is drawn: scene/channels/controllable/foot-plant.js)
      body: { type: 'figure-rig', figure: id, ...(fit && !pilot ? { plant: true } : {}) },
      transform: { pos: [0, -4, 0], heading: Math.PI / 2 },
    }],
    camera: { rule: 'follow', target: id, ...(pilot ? pilot.camera : HERO_CHASE) },
    ...(legend ? { events: compose(...lowerIdioms([{ kind: 'legend', text: legend, slot: 'bottom', ttl: 12 }])) } : {}),
  };
}

// The two shimmy grips and six climbUp poses are cyclic hero keys. Baked
// intermediate Euler rotations can send both arms below the lip. Let the rig
// interpolate the authored bone positions and quaternions directly instead.
export function traversalKeys(figure, rule, scale = 1) {
  const clips = figure.clips;
  for (const [state, count] of [['shimmy', 2], ['mantle', 6]]) {
    if (!(state === 'shimmy' ? rule.ledge?.planted : rule.freeRun?.mantleEnd)) continue;
    const c = clips?.[state];
    if (!c || c.once || c.k <= count || c.k % count) continue;
    const width = figure.bones.length * 7, b = [];
    for (let i = 0; i < c.k; i += c.k / count) b.push(...c.b.slice(i * width, (i + 1) * width));
    clips[state] = { ...c, k: count, b };
  }
  // Fit the climb to the actor's wrist heights. Keep a small palm clearance.
  const c = clips?.mantle;
  if (!rule.freeRun?.mantleEnd || c?.k !== 6) return;
  const hands = ['handL','handR'].map(id => figure.bones.findIndex(b => b.id === id));
  if (hands.includes(-1)) return;
  const grip = Array.from({ length: 5 }, (_, i) => {
    const heights = hands.map(j => c.b[7 * (i * figure.bones.length + j) + 6]);
    return Math.round((Math.min(...heights) * scale - 0.045) * 1000) / 1000;
  });
  rule.freeRun = { ...rule.freeRun, grip };
}
