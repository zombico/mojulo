/**
 * THE FOE FAMILIES — the rails whose foes are routed onto the bestiary update, one row a rail. A routed rail's foes walk
 * as their bodies do (`gait`): each made with gaits of its own and measured on the page, so it stands in an idle, walks
 * at a walk and runs at a run, its feet planted (figures/clip-travel.js), and a flier flies. A rail not here, every
 * byte as it was; a rail is routed by its row, one at a time.
 *
 *   FOE_FAMILIES             { <rail id>: { name, gait: true, cards?: { file, lead }, roles?, walks? } } (`walks` how
 *                              each role walks, FOE_WALKS): `cards` the attack cards
 *                              a role's body throws by its topology (the rank and file's, the leaders': the elite and the
 *                              boss), each a list, the first its class's blow takes; `roles` the class a role is cast as
 *                              where the casting call would pick another; `extras` its own foes beside the roles
 *                              (an id, a class, a skin, a people's `arm` from the armory and its `off` hand's, its own blow
 *                              `attack` (foes/attacks.js), how it walks `walk` (FOE_WALKS), a second attack `also`
 *                              (foes/attacks.js SECOND_CARDS), how many to a fight), met
 *                              from the second level on (on a world map, one kind to each fight past the opening, in
 *                              order); `boss` its boss fight (`vehicle`: a boss of the boss shelf drawn as a beast, the
 *                              hydra; or `dragon`: one of boss/dragons.js, on four legs and then risen; fought by the
 *                              director in its boss's place); all written into the cast
 *                              (foe-casting.js)
 *   familyOf(G)              → the row (with its rail's id) a gameworld's foes are cast from, or null: the rail its feel's
 *                              template is (rails.js railOfPole)
 *   FOE_GAITS                the hero door's gaits a person or a kin foe is made with: a walk and a jog, solved on its
 *                              own rig (polygonizer/hero-motion.js), as the hero's are
 *   FOE_WALKS, foeWalkOf(e)  the walk styles a foe may be made with (its entry's `walk`: prowl, swagger, lumber, skitter,
 *                              march), each a walk and a jog in the hero door's dials; → the gaits its figure is made with
 *   WALK_OVER                a body walks under this share over its walk's own pace, and runs above it
 *   foeGaitOf(entry)         → { fly, brace? }: the gait words its figure is made with (a flier's flight, where its class
 *                              flies; its gathering, where its own move braces)
 *   gaitFit(figure, scale?, { walks?, sprints? }) → { stride?, sprintStride?, walkStride?, walkPace? }: a packed figure's run
 *                            and walk measured off their clips (and its sprint, `sprints`: a hero's on foot; `walks: false`
 *                            keeps the walk the rule has)
 *                              (figures/clip-travel.js) at its body's scale, the rule's words the runtime steps by
 *
 * Pure.
 */
import { railOfPole } from './rails.js';
import { FOE_CLASSES } from '../foes/index.js';
import { MOVES } from '../foes/vocab.js';
import { clipTravel } from '../figures/clip-travel.js';

const r4 = (v) => Math.round(v * 1e4) / 1e4;

export const FOE_FAMILIES = Object.freeze({
  'fable-of-artesia': Object.freeze({ name: 'the goblin band and the monsters of the wilds', gait: true,
    // the cards its cast throws (foes/attacks.js), by role and by the body's topology: the rank and file chop, the
    // leaders maul; a beast snaps, its leader mauls. A role or a body with none keeps its class's own blow
    // (each body's cards in order of choice: the first its class's blow takes; a slinger throws, a cutter chops; a
    // beast's `zone`, the card its height against the hero's calls for, foes/zones.js: a wolf snaps at the legs)
    cards: Object.freeze({
      file: Object.freeze({ person: ['chop', 'throw'], kin: ['chop', 'throw'], quadruped: 'zone', biped: 'zone', limbless: ['snap'] }),
      lead: Object.freeze({ person: ['maul'], kin: ['maul'], quadruped: 'zone', biped: 'zone' }),
    }),
    // the roles its cast fields by class where its own casting would pick another (the goblin slinger, who keeps its
    // distance and throws: the band's ranged hand)
    roles: Object.freeze({ harrier: Object.freeze({ class: 'lobber' }) }),
    // HOW EACH ROLE WALKS (FOE_WALKS): the goblin rank and file skitter, the slinger prowls at its distance, the orc
    // captain marches, its boss lumbers
    walks: Object.freeze({ grunt: 'skitter', harrier: 'prowl', elite: 'march', boss: 'lumber' }),
    // its own foes beside the band: the MONSTERS of its wilds, never its small animals. The dead risen from its ruins
    // (skeletons that cut with a blade); a centaur of its woods (the forest folk on a horse's body, figures/taur.js) that
    // rides you down and cuts from above; a minotaur (the bull-kin, beast/cards.js, its bull's head creature-heads/derive.js)
    // that comes at you head down with a great axe and stamps the ground round it to stagger you; a manticore (a lion grafted with wings, horns and a dragon's tail,
    // mutagen/chimera.js) that bites and breathes fire; gloomwings over its roads (a bat grown dire and dark); a chimera
    // (a goat so grafted) that braces and charges; a crystal behemoth that charges (a rhino grown through with stone); a
    // venom drake lying in wait in the grass that spits venom from off; and a fire salamander that hunts and breathes
    // fire before it: each a real body grown into a monster (mutagen/oozes, its chimera grafts) or a people of the dead,
    // its card at its zone, a second attack beside its bite (`also`). Met in this order, one kind to a fight
    // its BOSS FIGHT: the hydra of the boss shelf (boss/vehicles.js), its heads struck in their turns in the order of its
    // seals, on the climax of its world map
    boss: Object.freeze({ vehicle: 'hydra' }),
    // ITS OWN FOES, met one kind to a fight past the opening, the band's VARIANTS between the monsters: each a member of
    // the band made to fight and walk its own way (its class's mind, its own blow, its walk: FOE_WALKS): the spearman
    // marching in to thrust, the brawler swaggering up to punch, the shieldbearer holding its post behind a shield and
    // bashing, the skulker prowling round cover with a dagger, the slinger skittering at its distance and lobbing
    // underhand, the orc stomper lumbering in to maul and stamp the ground round it
    extras: Object.freeze([
      Object.freeze({ id: 'goblin-spear', class: 'pursuer', skin: Object.freeze({ people: 'goblin', facets: Object.freeze({ build: 'stout' }), pack: Object.freeze({ style: 'raiders', colourway: 'bone' }) }), arm: 'broken-spear', attack: 'thrust', walk: 'march', count: 2 }),
      Object.freeze({ id: 'skeleton', class: 'pursuer', skin: Object.freeze({ people: 'skeleton' }), arm: 'rusted-sword', walk: 'march', count: 2 }),
      Object.freeze({ id: 'goblin-brawler', class: 'pursuer', skin: Object.freeze({ people: 'goblin', facets: Object.freeze({ build: 'stout' }), pack: Object.freeze({ style: 'raiders', colourway: 'bone' }), body: Object.freeze({ size: 'big' }) }), attack: 'punch', walk: 'swagger', count: 2 }),
      Object.freeze({ id: 'centaur', class: 'pursuer', skin: Object.freeze({ people: 'sylvan', taur: 'horse' }), arm: 'old-longsword', count: 1 }),
      Object.freeze({ id: 'goblin-shield', class: 'guard', skin: Object.freeze({ people: 'goblin', facets: Object.freeze({ build: 'stout' }), pack: Object.freeze({ style: 'raiders', colourway: 'bone' }) }), arm: 'cudgel', off: 'cracked-round', attack: 'bash', walk: 'march', count: 2 }),
      Object.freeze({ id: 'minotaur', class: 'brute', walk: 'lumber', skin: Object.freeze({ people: 'bovine', wears: Object.freeze([Object.freeze({ kind: 'chestPlate', colour: 'metal', width: 0.8 }), Object.freeze({ kind: 'bracers', colour: 'metal', pair: true }), Object.freeze({ kind: 'gloves' }), Object.freeze({ kind: 'belt', at: 'waist', width: 2.4, buckleColour: 'trim', buckleScale: 1.8 })]) }), arm: 'great-axe', also: 'stomp', count: 1 }),
      Object.freeze({ id: 'goblin-skulker', class: 'stalker', skin: Object.freeze({ people: 'goblin', facets: Object.freeze({ build: 'stout' }), pack: Object.freeze({ style: 'raiders', colourway: 'bone' }), body: Object.freeze({ size: 'lean' }) }), arm: 'grave-dagger', attack: 'thrust', walk: 'prowl', count: 2 }),
      Object.freeze({ id: 'manticore', class: 'brute', skin: Object.freeze({ species: 'lion', ooze: Object.freeze(['dire']), stylism: Object.freeze({ chimera: 'chimera', motif: 'flame' }) }), also: 'breath', count: 1 }),
      Object.freeze({ id: 'goblin-slinger', class: 'lobber', skin: Object.freeze({ people: 'goblin', facets: Object.freeze({ build: 'stout' }), pack: Object.freeze({ style: 'raiders', colourway: 'bone' }), body: Object.freeze({ size: 'lean' }) }), attack: 'toss', walk: 'skitter', count: 2 }),
      Object.freeze({ id: 'gloomwing', class: 'swooper', skin: Object.freeze({ species: 'fruitBat', ooze: Object.freeze(['dire', 'shadow']) }), count: 2 }),
      Object.freeze({ id: 'orc-stomper', class: 'brute', skin: Object.freeze({ people: 'orc', pack: Object.freeze({ style: 'raiders', colourway: 'bone' }), body: Object.freeze({ size: 'big' }) }), arm: 'war-hammer', attack: 'maul', also: 'stomp', walk: 'lumber', count: 1 }),
      Object.freeze({ id: 'chimera', class: 'charger', skin: Object.freeze({ species: 'goat', ooze: Object.freeze(['dire']), stylism: Object.freeze({ chimera: 'chimera', motif: 'flame' }) }), count: 1 }),
      Object.freeze({ id: 'behemoth', class: 'charger', skin: Object.freeze({ species: 'rhino', ooze: Object.freeze(['dire', 'crystal']) }), count: 1 }),
      Object.freeze({ id: 'drake', class: 'lurker', skin: Object.freeze({ species: 'crocodile', ooze: Object.freeze(['venom']) }), also: 'spit', count: 1 }),
      Object.freeze({ id: 'salamander', class: 'brute', skin: Object.freeze({ species: 'monitorLizard', ooze: Object.freeze(['fire']) }), also: 'breath', count: 1 }),
    ]) }),
});

export const FOE_GAITS = Object.freeze({ walk: true, jog: true });
/** THE WALKS a foe may be made with (its entry's `walk`): each a walk and a jog in the hero door's own dials over its
 * studied gaits (polygonizer/hero-motion.js `motion`: a walk's figure-posing.js WALK_DEFAULTS, a jog's SPRINT_DEFAULTS,
 * `tilt` the body's lean into it, `seconds` its cycle), so two foes of one body read apart by how they come at you. */
export const FOE_WALKS = Object.freeze({
  // low and wary: knees bent, the body leaning in, short steps, the arms held in
  prowl: Object.freeze({ reads: 'low and wary, knees bent, creeping in on short steps',
    walk: Object.freeze({ strideLength: 0.24, stanceKnee: 26, swingLift: 40, armSwing: 10, elbowBase: 40, lean: 0.22, headTilt: 10, tilt: 8, seconds: 1.3 }),
    jog: Object.freeze({ strideLength: 0.42, lean: 0.18, armSwing: 26, elbowBend: 100, tilt: 18, seconds: 0.62 }) }),
  // cocky: the arms and the shoulders rolling wide, the hips with them, a long easy stride
  swagger: Object.freeze({ reads: 'cocky, shoulders and arms rolling wide on a long easy stride',
    walk: Object.freeze({ strideLength: 0.38, armSwing: 34, elbowBase: 10, shoulderRot: 12, pelvisRot: 9, hipSway: 0.09, weightShift: 0.5, seconds: 1.2 }),
    jog: Object.freeze({ strideLength: 0.52, armSwing: 48, tilt: 6, seconds: 0.72 }) }),
  // heavy: slow, swaying from foot to foot, the knees taking the weight, the head down
  lumber: Object.freeze({ reads: 'heavy and slow, swaying from foot to foot, head down',
    walk: Object.freeze({ strideLength: 0.28, stanceKnee: 24, swingLift: 38, hipSway: 0.16, weightShift: 0.85, armSwing: 12, elbowBase: 34, lean: 0.18, headTilt: 14, tilt: 6, seconds: 1.6 }),
    jog: Object.freeze({ strideLength: 0.44, dutyFactor: 0.52, armSwing: 30, lean: 0.12, tilt: 8, seconds: 0.85 }) }),
  // quick and jittery: short fast steps, the feet lifted high, the elbows tucked
  skitter: Object.freeze({ reads: 'quick and jittery, short fast steps with the elbows tucked',
    walk: Object.freeze({ strideLength: 0.22, swingLift: 58, stanceKnee: 18, armSwing: 12, elbowBase: 50, lean: 0.14, seconds: 0.8 }),
    jog: Object.freeze({ strideLength: 0.38, armSwing: 30, elbowBend: 100, lean: 0.2, tilt: 16, seconds: 0.5 }) }),
  // drilled: upright and brisk, the arms swung straight, the knees lifted
  march: Object.freeze({ reads: 'upright and brisk, arms swung straight, knees lifted',
    walk: Object.freeze({ strideLength: 0.36, armSwing: 32, elbowBase: 6, elbowSwing: 6, swingLift: 54, pelvisRot: 3, seconds: 1 }),
    jog: Object.freeze({ armSwing: 44, elbowBend: 90, lean: 0.04, tilt: 6, seconds: 0.66 }) }),
});
export const FOE_WALK_IDS = Object.freeze(Object.keys(FOE_WALKS));
/** The gaits a person or a kin foe is made with: the studied walk and jog, or its entry's `walk` style's (FOE_WALKS). */
export function foeWalkOf(entry) {
  const W = entry?.walk ? FOE_WALKS[entry.walk] : null;
  return W ? { walk: { ...W.walk }, jog: { ...W.jog } } : FOE_GAITS;
}
export const WALK_OVER = 1.3;

export function familyOf(G) {
  const pole = typeof G?.feel === 'string' ? G.feel : G?.feel?.pole ?? null;
  const rail = pole ? railOfPole(pole) : null;
  return rail && FOE_FAMILIES[rail.id] ? { rail: rail.id, ...FOE_FAMILIES[rail.id] } : null;
}

/** Does this gameworld's cast walk as its bodies do? */
export const gaitRouted = (G) => !!familyOf(G)?.gait;

export function foeGaitOf(entry) {
  const c = FOE_CLASSES[entry?.class], M = c ? MOVES[c.move] : null;
  // (and a BRACE where its own move gathers before it goes: a charge, a hop, worlds/controllable/foe.js)
  return { fly: !!(M?.rule?.flier || M?.needs?.includes('wings') || c?.fits?.wings === true), ...(['rush', 'hop'].includes(c?.move) ? { brace: true } : {}) };
}

export function gaitFit(figure, scale = 1, { walks = true, sprints = false } = {}) {
  const C = figure?.clips ?? {}, run = C.forward ? clipTravel(figure, C.forward) : null;
  const walk = walks && C.walk && C.walk !== C.forward ? clipTravel(figure, C.walk) : null, s = scale > 0 ? scale : 1;
  // (a hero's Shift sprint on its own clip, `sprints`: its stride measured too, the platform rule's sprintStride)
  const dash = sprints && C.sprint && C.sprint !== C.forward ? clipTravel(figure, C.sprint) : null;
  // (its walk's own pace: the walk's stride over its cycle's seconds; under WALK_OVER of it the body walks)
  const pace = walk ? (walk * s) / Math.max(0.2, C.walk.s ?? 1) : 0;
  return { ...(run ? { stride: r4(run * s) } : {}), ...(dash ? { sprintStride: r4(dash * s) } : {}), ...(walk ? { walkStride: r4(walk * s), walkPace: r4(WALK_OVER * pace) } : {}) };
}
