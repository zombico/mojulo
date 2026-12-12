/**
 * THE EBON PRAETORS — the knights who rose to corrupt the world, the Ebon Spirits rail's duels (the God of War Valkyries'
 * law: each one breaks a habit, every attack has an answer). Nine, then the tenth the final boss. 1 to 3 a progression
 * (each teaching what the next leans on), 4 to 8 fought in any order and each its own, 9 the hardest of them. Each
 * designed one at a time from the person's drawing: a new Praetor is a row.
 *
 * A Praetor fights as the boss director's human boss does (worlds/controllable/boss.js, boss/bosses.js): its NAMED MOVES
 * the shelf's patterns (boss/patterns.js) told in its own words, each with its tell and its opening, taken by weight at
 * its phase's tempo; and between them its class's own blows (mind.js), the swings the knight's guard blocks and its parry
 * meets. Its moves are held to the knight's body (KNIGHT_BODY: the knight's run and its roll, no jump) by the boss laws.
 *
 *   PRAETORS          { <id>: { order, name, title, reads, habit, arena, class, tier, arm?, moves, phases, lines, look, figure, summons?, finish?, states?, vanish?, stance?, poses?, walk?, drag? } }
 *                       habit   what its duel teaches the player out of (Gunnr's timing, Eir's waiting…)
 *                       arena   the Ebon level its duel is fought in (ebon-levels.js), its boss's room
 *                       tier    how much taller than the hero it stands
 *                       lines   { enter, phases: [<a line a phase crossed into>] }: its words (the HUD's boss bar says
 *                               its name and title; the phase lines are its script's, not said by the page yet)
 *                       look    its tells' and hazards' colours
 *                       figure  the character door's words its figure is minted from (the person's drawing, read)
 *                       summons a summoner's call (gameworld/foes.js): the cast's foe it calls, how many, bound to it
 *                       finish  its surfaces and its light: { materials? (its cube's: { age, <Group>: … }, the metals
 *                               worn; dress-materials.js), bake? (the door's painted finish per group, surface-bake.js),
 *                               rim? ([r, g, b, strength, power], the figure's rim light) }; its figure is baked in its
 *                               arena's light (ebon-levels.js praetorLook)
 *                       states  its body's states (foes/states.js: a flaming body, in its colour), its entry's
 *                       vanish  how it goes when it falls (worlds/controllable/vanish.js), its entry's
 *                       stance  the guard it stands in between its moves: a clip's keys (the hero door's pose words,
 *                               polygonizer/hero-gesture.js), its figure's `stance` clip, played for its idle; its wind-ups
 *                               start from it. None: PRAETOR_STANCE, in its weapon's hand
 *                       drag    its weapon's chain and ball DRAGGED (a flail's: its haft ending in an eye, equipment/heads.js
 *                               `eye`): the World page swings the chain from it, drags the ball on the floor behind it as it
 *                               walks and throws sparks where it scrapes (scene/channels/controllable/flail-drag.js
 *                               `figure.drag`: hand, ball, slack, links, iron, spark)
 *                       walk    its walk's dials over PRAETOR_WALK (the hero door's `motion.walk`: figure-posing.js
 *                               WALK_MINT's words, tilt, seconds)
 *                       poses   its own wind-ups and blows by pattern ({ <pattern>: { wound, struck } }, boss/looks.js
 *                               ATTACK_POSES' words, as it holds its weapon), over the shelf's
 *   PRAETOR_IDS
 *   KNIGHT_BODY       the body a Praetor's moves are measured for: the knight's run and its roll (feel/cards.js)
 *   praetorBoss(id)   → the director's boss words (boss/bosses.js readBoss reads it): name, title, reads, look, moves,
 *                       phases
 *   praetorEntry(id)  → its bestiary entry: its class at the boss's rank, its skin (a stand-in until its figure is minted)
 *   praetorFigure(id) → its figure's words for the hero door (the runner's `foes-<id>` step mints it), its hands sized
 *                       to its arms (handsOf: the forearm's tune, a vambrace over it), its moves' wind-up and strike
 *                       clips (praetorClips) beside them
 *   praetorClips(id)  → { wind_<p>, strike_<p>, blow, stance }: each move's pattern wound up and struck (boss/looks.js
 *                       windClips: its own poses, else the shelf's turned to its weapon's hand, weaponHand), from its
 *                       stance, and the stance itself; every key on its stance's planted base (its feet, legsOf)
 *   PRAETOR_STANCE    the guard a Praetor stands in when its row says none (weapon right): feet planted wide and
 *                       staggered, the rear heel up, the knees given, the weapon low and ready
 *   PRAETOR_WALK      the walk a Praetor stalks on (the hero door's walk dials): a wide base, the knees bent, slow
 *                       and heavy, the weight rolling over each foot, the body leaning in, the arms held
 *   PRAETOR_MOVES     the states its figure plays its own clips for in its duel: its stance standing, its walk on the
 *                       move (never the library's walk or jog)
 *   weaponHand(figure) → 'left' | 'right': the hand its weapon is in (its gear's), right where it holds none
 *   PRAETOR_STRIDE    the ground each Praetor's walk covers a cycle; praetorPace(id) → { speed, stride }: its pace on
 *                       the field its own walk's at its tier, never the class's speed over a walk that slides
 *   praetorDoor(id)   → its finish's door words (bake, rim) for the hero door, beside its figure's
 *   praetorLaws(id)   → boss/bosses.js bossLaws on the knight's body
 *
 * Pure: words in, a fight out.
 */
import { bossLaws } from '../boss/bosses.js';
import { windClips, mirrorPose } from '../boss/looks.js';

const f = Object.freeze;
// On the tiered body the standard thigh plates stop short of the dark knee joint.
// Fit each half of the knee cup to the bridge instead, following the bend like Volgoth's.
const praetorKnees = (group) => ['R', 'L'].flatMap((leg) => [leg, leg === 'R' ? 'L' : 'R'].map((side) => {
  const outer = side === leg;
  return f({ id: `kneeBridge${leg}-cop${outer ? '' : 'M'}`, part: `kneeBridge${leg}`, mode: 'shell', side,
    over: f([`thigh${leg}`, `shank${leg}`]), s: f([0, 4]), t: f([0, outer ? 2.4 : 1.6]), nt: outer ? 6 : 4, ns: 4,
    mugen: 0.008, thick: 0.01, rad: 0.03, group, rigid: true,
    signature: outer ? f({ kind: 'facing', dir: f([0, 1, 0]), side, r: 0.017, h: 0.007, m: 8, rim: 0.6, group: 'Rivet' }) : f({ kind: 'studs', j: -1, count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) });
}));
// Raised seams in the same rest frame as the crescent, pinned to the chest.
// Use a single carrier per stroke so the neighbouring strips never inflate one another.
const chestStroke = (id, pts, r, group) => f({ id: `torso-${id}`, part: 'torso', mode: 'shell', share: true,
  s: f([0.4, 0.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group, ghost: true, stack: false,
  signature: f({ kind: 'polyline', pts: f(pts.map((p) => f(p))), r, sides: 8, group }) });
/** an arm's direction in its own frame (+y ahead, +x its right, +z up), the pose words' */
const A = (x, y, z) => f({ x, y, z });
/** the guard a Praetor stands in when its row says none, its weapon in its right hand (see the header): its FEET
 *  planted twice its hips apart, the left forward, the rear heel up; turned to its weapon's hand */
export const PRAETOR_STANCE = f([f({ support: 'both', stance: 2, stagger: 0.3, heelR: -14, crouch: 0.22, spine: f({ curl: 0.12, twist: f(['right', 0.2]) }), hinge: 8, head: f({ pitch: -4 }),
  armR: A(0.35, 0.35, -0.87), elbowR: 40, armL: A(-0.4, 0.45, -0.8), elbowL: 55 })]);
/** the walk a Praetor stalks on (the hero door's walk dials, figure-posing.js WALK_MINT's: see the header) */
export const PRAETOR_WALK = f({ stepWidth: 0.34, strideLength: 0.42, stanceKnee: 30, swingLift: 34, armSwing: 6, elbowBase: 30, elbowSwing: 6, hipSway: 0.12, pelvisRot: 8, shoulderRot: 14, weightShift: 0.7, headLevel: 4, lean: 0.2, tilt: 16, seconds: 1.5 });
/** the states a Praetor's figure plays its own clips for (see the header) */
// (and its BLOW, the plain one its mind throws between its named moves (its class's melee): every swing state its own
// `blow` clip, so a blow that lands on the knight is seen to be thrown, never a body that only stands close and hurts)
export const PRAETOR_MOVES = f({ idle: 'stance', walk: 'walk', forward: 'walk', strafe: 'walk', turn: 'walk',
  swing_neutral: 'blow', swing_forward: 'blow', swing_back: 'blow', swing_left: 'blow', swing_right: 'blow' });
/** the words that plant a body's feet (the hero door's: hero-gesture.js) */
const LEG_WORDS = ['support', 'stance', 'stagger', 'heelL', 'heelR'];
/** the knight's body as the boss laws measure it: its run, and its roll (40 frames, about 3.2 m, invincible 24 frames)
 *  as the dive a hazard is escaped through; no jump */
/** THE GROUND A PRAETOR'S WALK COVERS: its walk's metres a cycle at its tier's 1 (the hero door's walk on its row's dials,
 *  measured on its cast's body: hero-motion.js heroLocomotion, the stance foot's travel), so its pace on the field is
 *  its own walk's and its feet never slide (praetorPace). praetors.test.js measures one again; the deep sweep all */
export const PRAETOR_STRIDE = f({ svothrir: 0.784, volgoth: 0.781, caillus: 0.876, horthval: 0.794, hokkori: 0.805, nekros: 0.805, steelhead: 0.857, morguis: 0.691 });
/** a Praetor's pace on the field: { speed, stride } its own walk's at its tier (its cycle's ground over its seconds) */
export const praetorPace = (id) => {
  const P = rowOf(id), seconds = { ...PRAETOR_WALK, ...(P.walk ?? {}) }.seconds, stride = PRAETOR_STRIDE[id] * P.tier;
  return { speed: Math.round((stride / seconds) * 1000) / 1000, stride: Math.round(stride * 1000) / 1000 };
};
/** how far a Praetor's weapon reaches from its middle, metres, where its row says none (a row's `arm`: Svothrir's flail on
 *  its chain and Volgoth's spear 3, Caillus's greatsword 2.6, Horthval's warhammer 3): every blow it does not throw held to it (tasks.js) */
export const PRAETOR_ARM = 2.6;
export const KNIGHT_BODY = f({ speed: 4.2, reaction: 0.6, dive: f({ dist: 3.2, dur: 0.667, iframes: 0.4 }) });

/** a Praetor's SHIELD, the guard rule (worlds/controllable/combat-melee.js guardMeets) its row's `shield` gives it: a blow
 *  at its front blocked while it stands between its moves (worlds/controllable/boss.js raises it), never a parry (`parry`
 *  below none), half its pool a blow and back a tenth of it a second once a second has passed since the last, run dry a
 *  stagger four seconds long: the knight's second cut in a row breaks it, his third lands, and the break leaves him a whole
 *  string more. Fought face on, his blows land about five in six of what they would on a Praetor with none (2026-12-03: a
 *  third of the pool a blow, a fifth back a second and a 2.5 s break, two in three, every block a clang that took nothing) */
export const PRAETOR_SHIELD = f({ move: 0, push: 0.6, stun: 0.25, parry: -1, riposte: 0, stamina: f({ max: 100, cost: 50, regen: 10, break: 4 }) });

export const PRAETORS = f({
  // THE FIRST: a hulking brute in banded plate under a black hood, two amber eyes and no face; spiked pauldrons, the gold
  // crescent on his breast, a gold-fanged belt, a violet cloak torn to the floor; a flail on a chain in his left hand.
  // Slow and readable, every swing a long wind-up and a long recovery: he teaches the roll's timing (Gunnr's): wait for
  // the blow, roll through it, punish him while he hauls the chain back
  svothrir: f({ order: 1, name: 'Svothrir', title: 'the First Praetor', arena: 'fallen-keep', class: 'pursuer', tier: 1.35, arm: 3,
    reads: 'a hulking hooded knight in banded plate, amber eyes in the hood\'s dark, spiked pauldrons, a gold crescent on his breast, a violet cloak torn to the floor, a flail on a chain',
    habit: 'timing: wait for the blow, roll through it, punish the recovery',
    look: f({ tell: '#d9b44a', hazard: '#8a6ad0' }),
    moves: f({
      gravefall: f({ pattern: 'cleave', says: 'hauls the chain up over his hood; the ball hangs a breath, then falls', tune: f({ reach: 3 }) }),
      'iron-crescent': f({ pattern: 'scythe', says: 'draws the flail back low across his hip; the crescent on his breast catches the light' }),
      'chain-wheel': f({ pattern: 'ring', says: 'lets the chain run out and wheels it round his head' }),
      rampage: f({ pattern: 'charge', says: 'lowers his spiked shoulder; the cloak drags behind him as he comes' }),
    }),
    phases: f([
      f({ moves: f({ gravefall: 3, 'iron-crescent': 2 }), tempo: 3.2 }),
      f({ below: 0.5, moves: f({ gravefall: 2, 'iron-crescent': 2, 'chain-wheel': 2, rampage: 1 }), tempo: 2.5 }),
    ]),
    lines: f({ enter: 'Svothrir, the First Praetor', phases: f(['The chain runs out']) }),
    finish: f({
      materials: f({ age: 'worn', Plate: f({ preset: 'steel', base: '#a6b4a0' }), Iron: f({ preset: 'gunmetal', base: '#4a5248' }), Trim: f({ metal: 'gold', finish: 'polished' }), Rivet: f({ metal: 'gold', finish: 'polished' }) }),
      bake: f({ finish: f({ OutfitAccent: f({ sky: f([f([-1, 0.78]), f([0, 0.95]), f([1, 1.1])]), occlusion: 0.85, edge: 0.35, height: 0.3, rise: 0.2 }), OutfitSecond: 'cloth', Cloth: 'cloth', Socket: 'matte', Edge: 'cloth' }), strength: 0.9 }),
      rim: f([0.74, 0.8, 0.88, 0.6, 2.2]) }),
    vanish: f({ die: 'dismantle', sever: 'all', linger: 3 }),
    // HIS STANCE: stooped over a wide planted base, his right foot forward and the left heel up behind, the hood low,
    // the flail hung ready at his left knee and the right hand open before him
    stance: f([
      f({ support: 'both', stance: 2.2, stagger: -0.35, heelL: -16, crouch: 0.26, spine: f({ curl: 0.24, twist: f(['left', 0.15]) }), hinge: 10, head: f({ pitch: -4 }), armL: A(-0.42, 0.3, -0.86), elbowL: 30, armR: A(0.4, 0.42, -0.81), elbowR: 72 }),
    ]),
    // HIS BLOWS, the flail in his left hand: Gravefall's chain hauled straight up over the hood, the off hand out to aim,
    // then the ball brought down before him, the body folded after it; Iron Crescent's flail drawn back low behind his
    // left hip, the shoulders turned with it, then swept across at chest height; Chain Wheel's flail raised high to his
    // left and wheeled, then flung round flat; Rampage's right shoulder lowered ahead, its spikes first, the flail
    // trailing, then driven in behind it
    // HIS FLAIL DRAGGED: the chain run out from the haft's eye to the floor, the spiked ball dragged behind him as he
    // walks, scraping sparks off the stone; swung up off it when he hauls it
    drag: f({ hand: 'L', ball: 0.085, slack: 1.35, links: 10, iron: '#4a5248', spark: '#ffc870' }),
    // (his walk the heaviest: slower, wider, lower)
    walk: f({ stepWidth: 0.4, stanceKnee: 34, seconds: 1.7 }),
    poses: f({
      cleave: f({ wound: f({ crouch: 0.1, spine: f({ arch: 0.3, twist: f(['left', 0.2]) }), armL: A(-0.12, -0.55, 0.83), elbowL: 45, armR: A(0.38, 0.92, 0.05), elbowR: 25, kneeL: 20, kneeR: 20, head: f({ pitch: -10 }) }),
        struck: f({ crouch: 0.38, spine: f({ lean: f(['forward', 0.55]) }), armL: A(-0.05, 0.75, -0.66), elbowL: 5, armR: A(0.45, -0.3, -0.84), elbowR: 25, kneeL: 60, kneeR: 45, head: f({ pitch: 14 }) }) }),
      scythe: f({ wound: f({ crouch: 0.22, spine: f({ twist: f(['left', 0.55]), lean: f(['forward', 0.1]) }), armL: A(-0.55, -0.65, -0.52), elbowL: 15, armR: A(0.42, 0.87, 0.25), elbowR: 35, kneeL: 35, kneeR: 45, head: f({ pitch: -4 }) }),
        struck: f({ crouch: 0.25, spine: f({ twist: f(['right', 0.55]), lean: f(['forward', 0.2]) }), armL: A(0.4, 0.9, 0.17), elbowL: 5, armR: A(0.5, -0.45, -0.74), elbowR: 25, kneeL: 25, kneeR: 40, head: f({ pitch: 4 }) }) }),
      ring: f({ wound: f({ crouch: 0.18, spine: f({ arch: 0.08, twist: f(['right', 0.25]) }), armL: A(-0.5, 0.1, 0.86), elbowL: 20, armR: A(0.55, 0.45, -0.7), elbowR: 30, kneeL: 35, kneeR: 35, head: f({ pitch: -12 }) }),
        struck: f({ crouch: 0.3, spine: f({ twist: f(['right', 0.6]), lean: f(['forward', 0.15]) }), armL: A(0.3, 0.93, 0.2), elbowL: 0, armR: A(0.7, -0.5, -0.5), elbowR: 20, kneeL: 40, kneeR: 50, head: f({ pitch: 0 }) }) }),
      charge: f({ wound: f({ crouch: 0.35, spine: f({ lean: f(['forward', 0.45]), twist: f(['left', 0.35]) }), armR: A(0.2, 0.3, -0.93), elbowR: 70, armL: A(-0.2, -0.6, -0.77), elbowL: 20, kneeL: 70, kneeR: 55, head: f({ pitch: -18 }) }),
        struck: f({ crouch: 0.25, spine: f({ lean: f(['forward', 0.65]), twist: f(['left', 0.4]) }), armR: A(0.25, 0.5, -0.83), elbowR: 80, armL: A(-0.2, -0.7, -0.69), elbowL: 15, kneeL: 35, kneeR: 80, head: f({ pitch: -24 }) }) }),
    }),
    // (the character door's words, read off the drawing: a brute's frame tuned broad and stooped, pale grey-green plate
    // banded across the breast (the theme's ribs) under bell pauldrons crested with upright spikes; the cloak's violet hood worn up
    // over a black helm whose two lenses glow amber, so the face is shadow and eyes (the hood the cloak's own violet, the
    // operator's: the hood and the face inside it two colours); a gold crescent and its dot laid on
    // the breast and a gold belt set with square teeth (kit worn over the suit, `with`); a black tabard and torn strips
    // below it; a dark violet cloak torn to the floor, the tabard a violet-black to match it, the plate drawn close (a lower stylize and
    // mass, no tassets) so nothing hovers off him; the flail in his left hand. The gold belt runs across the front only, its
    // ends tucked at the torso's sides inside the arms (past them the fauld's flare lifted it over the arm plates); the hood's
    // face opening rimmed in a band of the plate's pale grey-green (Morguis's way: a with piece on the cranium, so the helm
    // and its lenses are said in `with` too, the theme's helm giving way to it))
    figure: f({ name: 'Svothrir', cast: f({ pole: 'male', build: 'brute' }), head: 'landmark',
      tune: f({ shoulders: 1.22, depth: 1.15, waist: 1.15, upperArm: 1.35, forearm: 1.3, thigh: 1.25, calf: 1.2, neck: 0.85 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0.22 }), hinge: 6, crouch: 0.08 })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'L' }), without: f(['tasset', 'poleyn']), dials: f({ stylize: 0.45, mass: 1.05, ornament: 1 }),
        theme: f({ dials: f({ stylize: 0.4, mass: 1.05, ornament: 1 }),
          edge: f([f({ motif: 'rim', group: 'Iron', on: f(['plates']) })]),
          crest: f({ motif: 'spikes', group: 'Plate', profile: 'even', count: 2 }),
          cloth: f({ tabard: f({ group: 'Cloth', len: 0.55, w: 0.3 }) }),
          helm: f({ n: 2.8, pad: 0.016, crown: 0.9, visor: 'lenses', visorGroup: 'Glow', group: 'Socket' }),
          tones: f({ Plate: '#a9b5a4', Iron: '#4a5248', Trim: '#c9a64a', Rivet: '#e6c25a', Leather: '#1a1414', Socket: '#050404', Glow: '#f0b030', Cloth: '#1c1226', Edge: '#a9b5a4' }),
          emissive: f(['Glow']) }),
        with: f([
          ...praetorKnees('Plate'),
          // The card's uneven ink strokes fan from the high shoulder down beneath the crescent.
          ...[1.045, 1.101, 1.157, 1.213].map((z, i) => chestStroke(`ribSweep${i}`, [
            [0.192, 0.129, z + 0.1], [0.146, 0.156, z + 0.052], [0.078, 0.176, z + 0.02],
            [0, 0.181, z], [-0.072, 0.176, z - 0.009], [-0.149, 0.145, z + 0.006],
          ], f([0.008, 0.012, 0.013, 0.011, 0.006]), 'Iron')),
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.009, rad: 0.01, group: 'Socket', rigid: true, stack: false,
            signature: f({ kind: 'helm', n: 2.8, pad: 0.0164, crown: 0.9, visor: 'lenses', visorGroup: 'Glow', group: 'Socket', muzzle: 0, flare: 0 }) }),
          f({ id: 'torso-crescent', mode: 'shell', part: 'torso', share: true, s: f([0.4, 0.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Trim', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.155, 0.285, 1.261], [-0.132, 0.285, 1.239], [-0.102, 0.285, 1.227], [-0.07, 0.285, 1.226], [-0.04, 0.285, 1.238], [-0.017, 0.285, 1.259], [-0.003, 0.285, 1.288], [-0.001, 0.285, 1.32], [-0.01, 0.285, 1.35], [-0.03, 0.285, 1.375], [-0.058, 0.285, 1.391], [-0.09, 0.285, 1.395], [-0.121, 0.285, 1.387]]), r: f([0.008, 0.012, 0.016, 0.019, 0.021, 0.022, 0.022, 0.021, 0.019, 0.016, 0.012, 0.008]), sides: 6, group: 'Trim' }) }),
          f({ id: 'torso-crescentDot', mode: 'shell', part: 'torso', share: true, s: f([0.4, 0.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Trim', ghost: true, stack: false,
            signature: f({ kind: 'disc', c: f([-0.1, 0.285, 1.315]), n: f([0, 1, 0.1]), r: 0.03, h: 0.014, m: 12, rim: 0.6, group: 'Trim' }) }),
          f({ id: 'torso-goldbelt', mode: 'strap', part: 'torso', path: f([f([0.88, 1.2, 'L']), f([0.88, 0.6, 'L']), f([0.88, 0, 'R']), f([0.88, 0.6, 'R']), f([0.88, 1.2, 'R'])]), width: 0.08, thick: 0.012, mugen: 0.001, rad: 0.05, group: 'Trim',
            signature: f({ kind: 'studs', count: 9, r: 0.03, h: 0.026, m: 4, rim: 0.9, group: 'Rivet' }) }),
          f({ id: 'cranium-edge', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Edge',
            signature: f({ kind: 'polyline', pts: f([f([0.092, 0.142, 1.42]), f([0.097, 0.147, 1.46]), f([0.097, 0.143, 1.5]), f([0.088, 0.145, 1.525]), f([0.066, 0.16, 1.541]), f([0.036, 0.174, 1.556]), f([0, 0.18, 1.564]), f([-0.036, 0.174, 1.556]), f([-0.066, 0.16, 1.541]), f([-0.088, 0.145, 1.525]), f([-0.097, 0.143, 1.5]), f([-0.097, 0.147, 1.46]), f([-0.092, 0.142, 1.42])]), r: f([0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013]), sides: 5, group: 'Edge' }) }),
        ]),
      }),
      outfit: f({ type: 'outfit', style: f({ id: 'praetor-shroud', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 1 }), language: f({ top: false, bottom: false, focal: 'collar' }),
        pieces: f([
          f({ kind: 'cloak', hang: 'hips', arms: false, hem: 'ankle', wrap: 0.4, material: 'wool', colour: '#2e1a40', torn: 0.45, tongues: 9, hood: f({ worn: 'up', point: 'short', depth: 'deep' }) }),
          f({ kind: 'rags', count: 7, len: 0.5, colour: '#1c1226' }),
        ]),
        tones: f({ OutfitSecond: '#1c1226', OutfitAccent: '#2e1a40', OutfitTrim: '#c9a64a' }) }) }),
      palette: f({ Skin: '#0a0808', Plate: '#a9b5a4', Iron: '#4a5248', Trim: '#c9a64a', Rivet: '#e6c25a', Accent: '#4a5248', Leather: '#1a1414', Glow: '#f0b030', Edge: '#a9b5a4' }),
      gear: f({ left: f({ item: 'staff', style: f({ id: 'svothrir', dials: f({ stylize: 0.15, mass: 1.05, focus: 'head', ornament: 0 }), lean: f({ W: 0.95 }), language: f({ blade: 'broad', guard: 'bar', pommel: 'cap', grip: 'cord', staff: f({ head: 'plain', focus: 'head', shaft: f(['matte', '#1e1a1c']) }) }), edge: f({ fuller: 0.2, bevel: 0.6, barbs: 3 }), roles: f({ blade: f({ metal: 'steel', finish: 'mill' }), fittings: f({ metal: 'steel', finish: 'mill' }), accent: f(['matte', '#c9a64a']), wrap: f(['matte', '#1a1414']) }) }), parts: f({ hilt: 'arm', end: 'eye', shaft: f(['matte', '#1e1a1c']) }) }) }) }) }),
  // THE SECOND: Volgoth, lither than the First but as imposing, a serpent cult's knight (Thulsa Doom's, Serpentor's): a
  // bear's head worn for a hood over a face of shadow and amber eyes, dark arms under silver plate, a chest banded in
  // bronze like a snake's belly, a black kilt of strips; a long spear in his right hand and a tall shield on his left arm. His spear outreaches the knight's sword and
  // his shield takes the blows at his front: he teaches the approach (Geirdriful's): never stand at the spear's length,
  // roll IN through the thrust and strike while it is drawn back, or come round the shield
  volgoth: f({ order: 2, name: 'Volgoth', title: 'the Second Praetor', arena: 'deep-hall', class: 'stalker', tier: 1.2, arm: 3,
    reads: 'a tall lean knight of a serpent cult: a bear\'s head for a hood, amber eyes in its maw, dark arms under silver plate, a chest banded in bronze, a black kilt of strips, a long spear and a tall shield',
    habit: 'the approach: close inside the spear after its thrust, or come round the shield',
    look: f({ tell: '#c9a64a', hazard: '#5aa05a' }),
    moves: f({
      'adder-thrust': f({ pattern: 'lunge', says: 'draws the spear back along his forearm, coiled low behind the shield' }),
      'hide-sweep': f({ pattern: 'scythe', says: 'swings the spear wide at chest height, the hide hood thrown back' }),
      'shield-drive': f({ pattern: 'charge', says: 'sets the shield and drives in behind it' }),
      'serpent-spit': f({ pattern: 'venom', says: 'the hide hood spreads like a cobra\'s; he spits, and where it lands is marked' }),
    }),
    phases: f([
      // (he presses: a breath between his moves where he waited two and a half (2026-12-03), the spit his from the first)
      f({ moves: f({ 'adder-thrust': 3, 'hide-sweep': 2, 'shield-drive': 1, 'serpent-spit': 1 }), tempo: 1.8 }),
      f({ below: 0.5, moves: f({ 'adder-thrust': 3, 'hide-sweep': 2, 'shield-drive': 2, 'serpent-spit': 2 }), tempo: 1.4 }),
    ]),
    lines: f({ enter: 'Volgoth, the Second Praetor', phases: f(['The serpent rears']) }),
    // (his SHIELD: a blow at his front is blocked while he stands between his moves, two blocked break it open, and he turns slowly behind it; struck
    // in a move's opening, from his side or from behind, it lands. tasks.js praetorFoe lays it as the guard rule)
    shield: true,
    // (his FINISH: the plate and its fittings painted a cool silver-grey with the drawing's touch of green, baked as metal
    // (measured silver read white in the barrow's light), the greaves and knee cops with them; the chest's bands and studs
    // bare bronze under the thinnest film, gold-brown as the drawing's; the bear's hide and its pelt painted as fur (dark in
    // the fold, its tips caught), the kilt's strips leather; a cold green-blue rim off the barrow's wight-light. He FALLS
    // where he is struck and the barrow takes him back: he sinks into its floor)
    finish: f({ materials: f({ age: 'worn', Plate: false, Accent: false, Trim: f({ metal: 'bronze', finish: 'turned', film: f({ nm: 8 }) }), Rivet: f({ metal: 'bronze', finish: 'polished', film: f({ nm: 8 }) }) }),
      bake: f({ finish: f({ Plate: 'metal', Accent: 'metal', Hide: f({ sky: f([f([-1, 0.6]), f([0, 0.9]), f([0.6, 1.14]), f([1, 1.2])]), occlusion: 0.9, edge: 0.45, height: 0.1, rise: 0.4, tint: f([1, 0.9, 0.78]) }), '#2c1d12': f({ sky: f([f([-1, 0.6]), f([0, 0.9]), f([0.6, 1.14]), f([1, 1.2])]), occlusion: 0.9, edge: 0.45, height: 0.1, rise: 0.4, tint: f([1, 0.9, 0.78]) }), Kilt: 'leather' }), strength: 1 }),
      rim: f([0.35, 0.8, 0.75, 0.6, 3]) }),
    vanish: f({ die: 'fall', is: 'sink', linger: 2 }),
    // HIS GUARD: a gladiator's, wide and low: his feet set three hips apart and split long, the left forward under the
    // shield and the right heel up behind, his hips sunk deep and the trunk hinged over them; low behind the tall shield,
    // stood upright before him (its long edge runs along his forearm: the arm reaches forward and down, the elbow nearly
    // straight, so it stands as a wall and is never laid flat), its edge before his chin; the spear couched at his right
    // hip, its point level past the shield's edge, as a cobra waits
    stance: f([
      f({ support: 'both', stance: 3, stagger: 0.6, heelR: -24, crouch: 0.58, spine: f({ lean: f(['forward', 0.2]), twist: f(['right', 0.22]) }), hinge: 20, head: f({ pitch: -10 }),
        armL: A(-0.25, 0.54, -0.805), elbowL: 30, armR: A(0.42, -0.38, -0.82), elbowR: 96 }),
    ]),
    // HIS BLOWS, the spear in his right hand (gripped as a blade, its head leading from the fist and rising a little off
    // the arm's line, so a level thrust is made with the arm reaching a little down) and the shield on his left arm: the Adder's Thrust coiled back low behind the
    // shield, the spear drawn along his forearm, then struck out flat and long, the shield swung aside; the Hide Sweep
    // drawn wide behind him, then swung across at chest height; the Shield Drive set low behind the shield, then driven in
    // with the whole body behind it; the Serpent's Spit reared back, the chin up, then the head struck forward. Every one
    // from the gladiator's sunk hips, never stood up out of them
    // (every key of them laid over his whole guard, `onStance`: what a key does not say, its hips' depth, its trunk's
    // hinge, its head, is his guard's, so no blow stands him up out of it)
    onStance: true,
    poses: f({
      lunge: f({ wound: f({ crouch: 0.6, spine: f({ lean: f(['forward', 0.2]), twist: f(['right', 0.42]) }), armR: A(0.5, -0.45, -0.74), elbowR: 70, armL: A(-0.28, 0.62, -0.73), elbowL: 20, head: f({ pitch: -6 }) }),
        struck: f({ crouch: 0.52, spine: f({ lean: f(['forward', 0.5]), twist: f(['left', 0.3]) }), armR: A(0.1, 0.72, -0.69), elbowR: 0, armL: A(-0.6, 0.25, -0.5), elbowL: 50, head: f({ pitch: -10 }) }) }),
      scythe: f({ wound: f({ crouch: 0.5, spine: f({ twist: f(['right', 0.55]) }), armR: A(0.8, -0.4, -0.45), elbowR: 20, armL: A(-0.3, 0.6, -0.74), elbowL: 22, head: f({ pitch: -12 }) }),
        struck: f({ crouch: 0.52, spine: f({ twist: f(['left', 0.5]), lean: f(['forward', 0.15]) }), armR: A(-0.42, 0.62, -0.66), elbowR: 6, armL: A(-0.6, -0.2, -0.6), elbowL: 40, head: f({ pitch: 0 }) }) }),
      charge: f({ wound: f({ crouch: 0.6, spine: f({ lean: f(['forward', 0.35]) }), armL: A(-0.15, 0.75, -0.64), elbowL: 15, armR: A(0.4, -0.6, -0.7), elbowR: 60, head: f({ pitch: -10 }) }),
        struck: f({ crouch: 0.52, spine: f({ lean: f(['forward', 0.6]) }), armL: A(-0.1, 0.85, -0.52), elbowL: 10, armR: A(0.45, -0.55, -0.7), elbowR: 70, head: f({ pitch: -14 }) }) }),
      venom: f({ wound: f({ crouch: 0.52, spine: f({ arch: 0.22 }), armR: A(0.45, 0.3, -0.84), elbowR: 40, armL: A(-0.4, 0.5, -0.77), elbowL: 20, head: f({ pitch: -24 }) }),
        struck: f({ crouch: 0.46, spine: f({ lean: f(['forward', 0.45]) }), armR: A(0.45, 0.35, -0.82), elbowR: 40, armL: A(-0.45, 0.55, -0.3), elbowL: 55, head: f({ pitch: 10 }) }) }),
    }),
    // (his walk a serpent's and a gladiator's: wide-based, the knees deep, low and long and smooth, the body carried level
    // and leaning in, no roll, no hurry)
    // (2026-12-03: lower, the knees deeper and the trunk further over them, the arms kept in to the shield and the spear,
    // where at 42° and 0.26 he walked tall between his crouches; a quicker cycle, so the shorter step keeps his pace)
    walk: f({ stepWidth: 0.42, stanceKnee: 56, strideLength: 0.5, swingLift: 24, armSwing: 2, elbowBase: 55, elbowSwing: 2, hipSway: 0.05, pelvisRot: 6, shoulderRot: 5, weightShift: 0.4, headLevel: 8, lean: 0.38, tilt: 18, seconds: 1.3 }),
    // (the character door's words, read off the drawing and the operator's notes: a lean frame drawn tall and upright, a
    // V of broad silver pauldrons; a bear's head worn over his own (its skull, snout, ears and the upper jaw's fangs over
    // his brow, laid as kit on the head: hand-placed, re-placed if the head's tune changes), the hood its pelt down the
    // back, his black face with amber eyes looking out of the maw; dark arms under silver plate; the chest banded in
    // bronze; a black kilt of strips; under it his shins in slim silver greaves, hand-placed (the suit's own leg pieces
    // stay off: they read bulky), a knee cop with a bronze boss over each knee, a bronze band chased with a serpent's
    // diamond scales at the top of each greave and two bronze straps binding it; the spear in his right hand, a tall
    // rectangular shield on his left arm: a tower of planks, banded and rimmed in bronze)
    figure: f({ name: 'Volgoth', cast: f({ pole: 'male', build: 'lithe' }), head: 'landmark',
      tune: f({ stature: 1.1, legs: 1.1, armLength: 1.08, shoulders: 1.18, waist: 0.88, depth: 0.95, upperArm: 1.1, forearm: 1.05, neck: 1.05 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0, arch: 0.12 }), hinge: 0, stance: 1.6 })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'R' }), without: f(['cuirass', 'gauntlet', 'gorget', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.45, mass: 1.4, ornament: 0 }),
        theme: f({ dials: f({ stylize: 0.45, mass: 1.1, ornament: 1 }),
          secondary: f({ motif: 'ribs', group: 'Trim', count: 6 }),
          tones: f({ Plate: '#b4c2a2', Iron: '#3a3d42', Trim: '#9c6f35', Rivet: '#c9a64a', Leather: '#141012', Socket: '#050404', Glow: '#f0b030', Kilt: '#0c0a0a', Hide: '#2c1d12', Crease: '#0e0906', Ember: '#5a1408', Fang: '#ddd2b4' }),
          emissive: f(['Glow']) }),
        with: f([
          // The card's crescent lames over bronze. Broader at the collar, narrower at the belt.
          ...[1.415, 1.487, 1.559, 1.635].flatMap((z, i) => [1, -1].map((d) => {
            const w = (0.133 + 0.021 * i) * d;
            return chestStroke(`lame${i}${d > 0 ? 'R' : 'L'}`, [
              [0, 0.121, z], [w * 0.37, 0.123, z - 0.011], [w * 0.76, 0.105, z], [w, 0.073, z + 0.043],
            ], f([0.023, 0.031, 0.027]), 'Plate');
          })),
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Socket', rigid: true, stack: false,
            signature: f({ kind: 'helm', n: 2.8, pad: 0.011, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', group: 'Socket' }) }),
          f({ id: 'cranium-beastSkull', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0, -0.12, 2.1], [0, -0.04, 2.135], [0, 0.06, 2.14], [0, 0.15, 2.115], [0, 0.2, 2.1]]), r: f([0.072, 0.098, 0.092, 0.072]), sides: 5, group: 'Hide' }) }),
          f({ id: 'cranium-beastSnout', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0, 0.14, 2.095], [0, 0.23, 2.075], [0, 0.31, 2.055], [0, 0.365, 2.042], [0, 0.385, 2.038]]), r: f([0.06, 0.051, 0.041, 0.032]), sides: 5, group: 'Hide' }) }),
          f({ id: 'cranium-beastNose', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Socket', ghost: true, stack: false,
            signature: f({ kind: 'disc', c: f([0, 0.372, 2.058]), n: f([0, 1, 0.5]), r: 0.02, h: 0.012, m: 6, rim: 0.5, group: 'Socket' }) }),
          f({ id: 'cranium-snarl0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.04, 0.214, 2.102], [0, 0.224, 2.118], [0.04, 0.214, 2.102]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-snarl1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.036, 0.249, 2.092], [0, 0.259, 2.108], [0.036, 0.249, 2.092]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-snarl2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.032, 0.284, 2.082], [0, 0.294, 2.098], [0.032, 0.284, 2.082]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-snarl3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.027, 0.314, 2.072], [0, 0.324, 2.088], [0.027, 0.314, 2.072]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-beastLip', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.155, 0.04, 1.87], [0.153, 0.12, 1.93], [0.125, 0.2, 1.985], [0.075, 0.29, 2.02], [0, 0.345, 2.03], [-0.075, 0.29, 2.02], [-0.125, 0.2, 1.985], [-0.153, 0.12, 1.93], [-0.155, 0.04, 1.87]]), r: f([0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014]), sides: 5, group: 'Crease' }) }),
          f({ id: 'cranium-fangCanineR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.098, 0.255, 2.012], [0.0952, 0.2606, 1.9603], [0.09, 0.271, 1.897]]), r: f([0.016, 0.0115]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncR0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.018, 0.338, 2.022], [0.018, 0.3415, 2.0085], [0.018, 0.348, 1.992]]), r: f([0.0065, 0.0047]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncR1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.042, 0.322, 2.02], [0.042, 0.3255, 2.0047], [0.042, 0.332, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncR2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.064, 0.302, 2.016], [0.064, 0.3055, 2.0025], [0.064, 0.312, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideR0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.122, 0.205, 1.985], [0.122, 0.2071, 1.9647], [0.122, 0.211, 1.94]]), r: f([0.009, 0.0065]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideR1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.14, 0.16, 1.955], [0.14, 0.1621, 1.937], [0.14, 0.166, 1.915]]), r: f([0.008, 0.0058]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideR2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.152, 0.115, 1.925], [0.152, 0.1164, 1.9106], [0.152, 0.119, 1.893]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-beastEarR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.06, 0, 2.2], [0.075, -0.045, 2.205], [0.085, -0.1, 2.195]]), r: f([0.022, 0.014]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-beastCheekR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.05, -0.03, 2.115], [0.07, 0.06, 2.11], [0.06, 0.15, 2.095], [0.035, 0.2, 2.085]]), r: f([0.055, 0.052, 0.04]), sides: 4, group: 'Hide' }) }),
          f({ id: 'cranium-beastBrowR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.1, 0.09, 2.2], [0.07, 0.14, 2.178], [0.03, 0.19, 2.145]]), r: f([0.024, 0.02]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-beastEyeR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Ember', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.088, 0.12, 2.17], [0.068, 0.15, 2.158], [0.046, 0.172, 2.143]]), r: f([0.0055, 0.0045]), sides: 4, group: 'Ember' }) }),
          f({ id: 'cranium-tuftCheekR0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.095, 0.06, 2.07], [0.125, 0.025, 2.04], [0.14, -0.01, 2.005]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-tuftCheekR1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.095, -0.01, 2.08], [0.125, -0.045, 2.05], [0.14, -0.08, 2.015]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-fangCanineL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.098, 0.255, 2.012], [-0.0952, 0.2606, 1.9603], [-0.09, 0.271, 1.897]]), r: f([0.016, 0.0115]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncL0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.018, 0.338, 2.022], [-0.018, 0.3415, 2.0085], [-0.018, 0.348, 1.992]]), r: f([0.0065, 0.0047]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncL1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.042, 0.322, 2.02], [-0.042, 0.3255, 2.0047], [-0.042, 0.332, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncL2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.064, 0.302, 2.016], [-0.064, 0.3055, 2.0025], [-0.064, 0.312, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideL0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.122, 0.205, 1.985], [-0.122, 0.2071, 1.9647], [-0.122, 0.211, 1.94]]), r: f([0.009, 0.0065]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideL1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.14, 0.16, 1.955], [-0.14, 0.1621, 1.937], [-0.14, 0.166, 1.915]]), r: f([0.008, 0.0058]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideL2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.152, 0.115, 1.925], [-0.152, 0.1164, 1.9106], [-0.152, 0.119, 1.893]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-beastEarL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.06, 0, 2.2], [-0.075, -0.045, 2.205], [-0.085, -0.1, 2.195]]), r: f([0.022, 0.014]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-beastCheekL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.05, -0.03, 2.115], [-0.07, 0.06, 2.11], [-0.06, 0.15, 2.095], [-0.035, 0.2, 2.085]]), r: f([0.055, 0.052, 0.04]), sides: 4, group: 'Hide' }) }),
          f({ id: 'cranium-beastBrowL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.1, 0.09, 2.2], [-0.07, 0.14, 2.178], [-0.03, 0.19, 2.145]]), r: f([0.024, 0.02]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-beastEyeL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Ember', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.088, 0.12, 2.17], [-0.068, 0.15, 2.158], [-0.046, 0.172, 2.143]]), r: f([0.0055, 0.0045]), sides: 4, group: 'Ember' }) }),
          f({ id: 'cranium-tuftCheekL0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.095, 0.06, 2.07], [-0.125, 0.025, 2.04], [-0.14, -0.01, 2.005]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-tuftCheekL1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.095, -0.01, 2.08], [-0.125, -0.045, 2.05], [-0.14, -0.08, 2.015]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-mane', mode: 'strap', part: 'cranium', path: f([f([5.6, 0, 'R']), f([6.0, 0, 'R']), f([6.4, 0, 'R']), f([6.8, 0, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.03, rad: 0.02, group: 'Hide',
            signature: f({ kind: 'spikes', count: 7, len: 0.06, r: 0.016, rise: 0.1, profile: 'fan', group: 'Hide' }) }),
          f({ id: 'torso-band0R', mode: 'strap', part: 'torso', path: f([f([0.45, 0.07, 'R']), f([0.45, 0.6, 'R']), f([0.45, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band0L', mode: 'strap', part: 'torso', path: f([f([0.45, 0.07, 'L']), f([0.45, 0.6, 'L']), f([0.45, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band1R', mode: 'strap', part: 'torso', path: f([f([0.9, 0.07, 'R']), f([0.9, 0.6, 'R']), f([0.9, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band1L', mode: 'strap', part: 'torso', path: f([f([0.9, 0.07, 'L']), f([0.9, 0.6, 'L']), f([0.9, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band2R', mode: 'strap', part: 'torso', path: f([f([1.35, 0.07, 'R']), f([1.35, 0.6, 'R']), f([1.35, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band2L', mode: 'strap', part: 'torso', path: f([f([1.35, 0.07, 'L']), f([1.35, 0.6, 'L']), f([1.35, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band3R', mode: 'strap', part: 'torso', path: f([f([1.8, 0.07, 'R']), f([1.8, 0.6, 'R']), f([1.8, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band3L', mode: 'strap', part: 'torso', path: f([f([1.8, 0.07, 'L']), f([1.8, 0.6, 'L']), f([1.8, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band4R', mode: 'strap', part: 'torso', path: f([f([2.25, 0.07, 'R']), f([2.25, 0.5, 'R']), f([2.25, 0.95, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band4L', mode: 'strap', part: 'torso', path: f([f([2.25, 0.07, 'L']), f([2.25, 0.5, 'L']), f([2.25, 0.95, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band5R', mode: 'strap', part: 'torso', path: f([f([2.7, 0.07, 'R']), f([2.7, 0.5, 'R']), f([2.7, 0.95, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band5L', mode: 'strap', part: 'torso', path: f([f([2.7, 0.07, 'L']), f([2.7, 0.5, 'L']), f([2.7, 0.95, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'kiltR0', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0, 'R']), f([0.3, 0.51, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.77, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR1', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.39, 'R']), f([0.3, 0.97, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.68, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR2', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.85, 'R']), f([0.3, 1.43, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.81, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR3', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.31, 'R']), f([0.3, 1.89, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.61, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR4', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.77, 'R']), f([0.3, 2.35, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.74, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR5', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.23, 'R']), f([0.3, 2.81, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.84, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR6', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.69, 'R']), f([0.3, 3.27, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.67, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR7', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 3.15, 'R']), f([0.3, 3.73, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.78, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL0', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0, 'L']), f([0.3, 0.51, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.61, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL1', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.39, 'L']), f([0.3, 0.97, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.74, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL2', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.85, 'L']), f([0.3, 1.43, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.84, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL3', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.31, 'L']), f([0.3, 1.89, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.67, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL4', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.77, 'L']), f([0.3, 2.35, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.78, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL5', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.23, 'L']), f([0.3, 2.81, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.77, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL6', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.69, 'L']), f([0.3, 3.27, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.68, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL7', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 3.15, 'L']), f([0.3, 3.73, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.81, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'torso-kiltbelt', mode: 'strap', part: 'torso', path: f([f([0.32, 3.9, 'L']), f([0.32, 2, 'L']), f([0.32, 0, 'R']), f([0.32, 2, 'R']), f([0.32, 3.9, 'R'])]), width: 0.06, thick: 0.01, mugen: 0.002, rad: 0.05, group: 'Leather',
            signature: f({ kind: 'studs', count: 7, r: 0.012, h: 0.008, m: 6, group: 'Trim' }) }),
          f({ id: 'shankR-greave', mode: 'shell', part: 'shankR', s: f([0.03, 1.8]), t: 'wrap', nt: 12, ns: 8, mugen: 0.006, thick: 0.008, rad: 0.03, support: 1.8, ramp: 0.6, group: 'Plate', rigid: true,
            signature: f({ kind: 'studs', j: -1, count: 2, r: 0.006, h: 0.0042, m: 4, group: 'Rivet' }) }),
          f({ id: 'shankR-serpent', mode: 'shell', part: 'shankR', s: f([0.05, 0.25]), t: 'wrap', nt: 12, ns: 2, mugen: 0.002, thick: 0.006, rad: 0.03, group: 'Trim', rigid: true,
            signature: f({ kind: 'motif', name: 'diamond', w: 0.003, group: 'Iron' }) }),
          f({ id: 'kneeBridgeR-cop', mode: 'shell', part: 'kneeBridgeR', over: f(['thighR', 'shankR']), side: 'R', s: f([0, 4]), t: f([0, 2.4]), nt: 6, ns: 4, mugen: 0.008, thick: 0.008, rad: 0.03, group: 'Plate', rigid: true,
            signature: f({ kind: 'facing', dir: f([0, 1, 0]), side: 'R', r: 0.02, h: 0.01, m: 10, rim: 0.5, group: 'Rivet' }) }),
          f({ id: 'kneeBridgeR-copM', mode: 'shell', part: 'kneeBridgeR', over: f(['thighR', 'shankR']), side: 'L', s: f([0, 4]), t: f([0, 1.6]), nt: 4, ns: 4, mugen: 0.008, thick: 0.008, rad: 0.03, group: 'Plate', rigid: true,
            signature: f({ kind: 'studs', j: -1, count: 1, r: 0.006, h: 0.0042, m: 4, group: 'Rivet' }) }),
          f({ id: 'shankR-strapHi', mode: 'shell', part: 'shankR', s: f([0.8, 0.92]), t: 'wrap', nt: 12, ns: 1, mugen: 0.002, thick: 0.005, rad: 0.03, group: 'Trim', rigid: true,
            signature: f({ kind: 'studs', count: 3, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'shankR-strapLo', mode: 'shell', part: 'shankR', s: f([1.45, 1.51]), t: 'wrap', nt: 12, ns: 1, mugen: 0.002, thick: 0.005, rad: 0.03, group: 'Trim', rigid: true,
            signature: f({ kind: 'studs', count: 3, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'shankL-greave', mode: 'shell', part: 'shankL', s: f([0.03, 1.8]), t: 'wrap', nt: 12, ns: 8, mugen: 0.006, thick: 0.008, rad: 0.03, support: 1.8, ramp: 0.6, group: 'Plate', rigid: true,
            signature: f({ kind: 'studs', j: -1, count: 2, r: 0.006, h: 0.0042, m: 4, group: 'Rivet' }) }),
          f({ id: 'shankL-serpent', mode: 'shell', part: 'shankL', s: f([0.05, 0.25]), t: 'wrap', nt: 12, ns: 2, mugen: 0.002, thick: 0.006, rad: 0.03, group: 'Trim', rigid: true,
            signature: f({ kind: 'motif', name: 'diamond', w: 0.003, group: 'Iron' }) }),
          f({ id: 'kneeBridgeL-cop', mode: 'shell', part: 'kneeBridgeL', over: f(['thighL', 'shankL']), side: 'L', s: f([0, 4]), t: f([0, 2.4]), nt: 6, ns: 4, mugen: 0.008, thick: 0.008, rad: 0.03, group: 'Plate', rigid: true,
            signature: f({ kind: 'facing', dir: f([0, 1, 0]), side: 'L', r: 0.02, h: 0.01, m: 10, rim: 0.5, group: 'Rivet' }) }),
          f({ id: 'kneeBridgeL-copM', mode: 'shell', part: 'kneeBridgeL', over: f(['thighL', 'shankL']), side: 'R', s: f([0, 4]), t: f([0, 1.6]), nt: 4, ns: 4, mugen: 0.008, thick: 0.008, rad: 0.03, group: 'Plate', rigid: true,
            signature: f({ kind: 'studs', j: -1, count: 1, r: 0.006, h: 0.0042, m: 4, group: 'Rivet' }) }),
          f({ id: 'shankL-strapHi', mode: 'shell', part: 'shankL', s: f([0.8, 0.92]), t: 'wrap', nt: 12, ns: 1, mugen: 0.002, thick: 0.005, rad: 0.03, group: 'Trim', rigid: true,
            signature: f({ kind: 'studs', count: 3, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'shankL-strapLo', mode: 'shell', part: 'shankL', s: f([1.45, 1.51]), t: 'wrap', nt: 12, ns: 1, mugen: 0.002, thick: 0.005, rad: 0.03, group: 'Trim', rigid: true,
            signature: f({ kind: 'studs', count: 3, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'volgoth-hide', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 1 }), language: f({ top: false, bottom: false, focal: 'collar' }),
        pieces: f([
          f({ kind: 'cloak', hang: 'hips', arms: false, hem: 'hip', wrap: 0.35, material: 'fur', colour: '#2c1d12', torn: 0.3, tongues: 9, hood: f({ worn: 'up', point: 'short', depth: 'deep' }) }),
        ]),
        tones: f({ OutfitSecond: '#121012', OutfitAccent: '#3a3428', OutfitTrim: '#9c6f35' }) }) }),
      palette: f({ Skin: '#1c1a1c', Top: '#1c1a1c', Bottom: '#1c1a1c', Shoes: '#141012', Kilt: '#0c0a0a', Hide: '#2c1d12', Crease: '#0e0906', Ember: '#5a1408', Fang: '#ddd2b4', Plate: '#b4c2a2', Iron: '#3a3d42', Trim: '#9c6f35', Rivet: '#c9a64a', Accent: '#b4c2a2', Leather: '#141012', Glow: '#f0b030' }),
      gear: f({ right: f({ hold: 'blade', item: 'staff', style: 'grave', parts: f({ hilt: 'pole', end: 'blade', blade: 'leaf', endLength: 42, shaft: f(['matte', '#b4bca6']) }) }), left: f({ item: 'shield', style: f({ id: 'volgoth', dials: f({ stylize: 0.15, mass: 1.05, focus: 'boss', ornament: 0 }), lean: f({ W: 0.95 }), language: f({ blade: 'broad', guard: 'bar', pommel: 'cap', grip: 'cord', shield: f({ outline: 'round', device: 'vine', focus: 'boss', board: f(['wood', '#4a3220']) }) }), edge: f({ fuller: 0.2, bevel: 0.6 }), roles: f({ blade: f({ metal: 'steel', finish: 'mill' }), fittings: f({ metal: 'bronze', finish: 'turned', film: f({ nm: 8 }) }), accent: f({ metal: 'silver', finish: 'brushed' }), wrap: f(['leather', '#2a1e16']) }) }), parts: f({ outline: 'tower', construction: 'planks', board: f(['wood', '#4a3220']) }) }) }) }) }),
  // THE THIRD: Caillus, the last of the three that teach, a knight in full plate and no cloak: a helm crowned with a spike
  // and a white mane streaming from it, a grilled faceplate with amber eyes behind it, great pale pauldrons, his arms
  // and breast in a violet-black plate; a greatsword with a toothed edge held across him in both hands. Heavy, and his
  // swings will not be hurried: some of them hang a breath longer than the eye expects. He teaches PATIENCE (Eir's, who
  // punishes the one who cannot wait): hold the roll until the blade falls, or take it on the guard
  caillus: f({ order: 3, name: 'Caillus', title: 'the Third Praetor', arena: 'barrow', class: 'brute', tier: 1.3, arm: 2.6,
    reads: 'a knight in full plate and no cloak: a spiked helm streaming a white mane, a grilled faceplate and amber eyes, great pale pauldrons, violet-black plate, a toothed greatsword in both hands',
    habit: 'patience: hold the roll until the blade falls; his held swing punishes the early one',
    look: f({ tell: '#e0d6c0', hazard: '#b04a3a' }),
    moves: f({
      hew: f({ pattern: 'cleave', says: 'lifts the greatsword over his helm in both hands', tune: f({ reach: 3.2 }) }),
      // (the same wind-up held: its blow lands six tenths of a second after the eye expects it, and its opening with it)
      'held-hew': f({ pattern: 'cleave', says: 'lifts the greatsword over his helm, and holds it there', tune: f({ reach: 3.2, at: 0.6 }) }),
      'reaping-arc': f({ pattern: 'sweep', says: 'draws the blade back low behind his hip; the arc it will reap is marked', tune: f({ reach: 6 }) }),
      'run-through': f({ pattern: 'lunge', says: 'sets the point at your chest and drops his weight back' }),
      'ground-splitter': f({ pattern: 'ring', says: 'reverses the greatsword and raises it point down over the floor' }),
    }),
    phases: f([
      // (the Run-Through his first phase's too, once in seven: a knight who keeps his distance is closed on, never waited for)
      f({ moves: f({ hew: 3, 'held-hew': 1, 'reaping-arc': 2, 'run-through': 1 }), tempo: 2.4 }),
      f({ below: 0.66, moves: f({ hew: 2, 'held-hew': 2, 'reaping-arc': 2, 'run-through': 2 }), tempo: 2 }),
      f({ below: 0.4, moves: f({ hew: 2, 'held-hew': 3, 'reaping-arc': 2, 'run-through': 2, 'ground-splitter': 2 }), tempo: 1.7, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Caillus, the Third Praetor', phases: f(['The blade will not be hurried', 'The hall splits']) }),
    finish: f({
      materials: f({ age: 'worn', Plate: f({ preset: 'steel', base: '#4c4060', specular: 0.5, shininess: 30 }), Iron: f({ preset: 'gunmetal', base: '#4a4052' }), Pale: f({ preset: 'steel', base: '#dcdad6' }), Trim: f({ metal: 'steel', finish: 'polished' }), Accent: f({ metal: 'steel', finish: 'polished' }) }),
      bake: f({ finish: f({ Mane: f({ sky: f([f([-1, 0.72]), f([0, 0.96]), f([1, 1.15])]), occlusion: 0.6, edge: 0.3, height: 0, rise: 0.45 }), Socket: f({ sky: f([f([-1, 0.5]), f([0, 0.9]), f([1, 1.3])]), occlusion: 0.25, edge: 0.7, height: 0, rise: 0.7 }), Plate: f({ sky: f([f([-1, 0.7]), f([0, 1]), f([0.6, 1.35]), f([1, 1.2])]), occlusion: 0.6, edge: 0.8, height: 0.1, rise: 0.5 }) }), strength: 0.9 }),
      rim: f([0.95, 0.56, 0.3, 0.8, 2.2]) }),
    vanish: f({ die: 'fall', is: 'sink', linger: 2.5 }),
    // HIS GUARD: the greatsword in both hands before him, low, its point raised to the knight's chest, his left foot
    // forward and the right heel up behind, square and patient
    stance: f([
      f({ support: 'both', stance: 2.2, stagger: 0.35, heelR: -16, crouch: 0.25, spine: f({ lean: f(['forward', 0.1]) }), hinge: 6, head: f({ pitch: -4 }),
        armR: A(-0.74, 0.22, -0.62), elbowR: 53, armL: A(0.6, 0.52, -0.61), elbowL: 38 }),
    ]),
    // HIS BLOWS, the greatsword two-handed (the left hand on the hilt below the right): the Hew (and the Held Hew, the
    // same wind-up held) lifted over his helm, then brought down before him; the Reaping Arc drawn back low behind his
    // right hip, then swept across at the knee; the Run-Through set at the chest with his weight back, then driven out
    // level; the Ground-Splitter raised high over his head, then driven down into the floor before him
    poses: f({
      cleave: f({ wound: f({ crouch: 0.12, spine: f({ arch: 0.16 }), armR: A(0.15, -0.25, 0.96), elbowR: 70, armL: A(-0.05, -0.25, 0.97), elbowL: 76, head: f({ pitch: -8 }) }),
        struck: f({ crouch: 0.38, spine: f({ lean: f(['forward', 0.5]) }), armR: A(0.1, 0.75, -0.66), elbowR: 5, armL: A(0, 0.75, -0.66), elbowL: 12, head: f({ pitch: 12 }) }) }),
      sweep: f({ wound: f({ crouch: 0.3, spine: f({ twist: f(['right', 0.55]) }), armR: A(0.6, -0.7, -0.4), elbowR: 20, armL: A(0.3, -0.4, -0.86), elbowL: 40, head: f({ pitch: -2 }) }),
        struck: f({ crouch: 0.36, spine: f({ twist: f(['left', 0.55]), lean: f(['forward', 0.2]) }), armR: A(-0.5, 0.6, -0.62), elbowR: 5, armL: A(-0.6, 0.5, -0.62), elbowL: 15, head: f({ pitch: 4 }) }) }),
      lunge: f({ wound: f({ crouch: 0.3, spine: f({ arch: 0.1 }), armR: A(0.2, 0.2, -0.96), elbowR: 50, armL: A(0.05, 0.2, -0.98), elbowL: 56, head: f({ pitch: -6 }) }),
        struck: f({ crouch: 0.3, spine: f({ lean: f(['forward', 0.5]) }), armR: A(0.1, 0.72, -0.69), elbowR: 0, armL: A(0, 0.7, -0.71), elbowL: 6, head: f({ pitch: -10 }) }) }),
      ring: f({ wound: f({ crouch: 0.1, spine: f({ arch: 0.2 }), armR: A(0.1, 0.15, 0.98), elbowR: 20, armL: A(-0.05, 0.15, 0.99), elbowL: 26, head: f({ pitch: -14 }) }),
        struck: f({ crouch: 0.5, spine: f({ lean: f(['forward', 0.55]) }), armR: A(0.1, 0.35, -0.93), elbowR: 0, armL: A(0, 0.35, -0.94), elbowL: 6, head: f({ pitch: 18 }) }) }),
    }),
    // (his walk a champion's: measured, upright, the weight set down on each foot, no hurry and no roll)
    walk: f({ stepWidth: 0.3, stanceKnee: 26, strideLength: 0.46, swingLift: 32, hipSway: 0.08, pelvisRot: 7, shoulderRot: 10, weightShift: 0.55, lean: 0.12, tilt: 8, seconds: 1.6 }),
    // (HIS TOUCH: the greatsword's point in the barrow's floor, kicking up grave dust where it is dragged and bursting it
    // where it is driven in: the page's, a figure's `drag` with its tip alone)
    drag: f({ hand: 'R', tip: true, dust: '#7d7668' }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Caillus', cast: f({ pole: 'male', build: 'heroic' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.08, shoulders: 1.18, waist: 1.06, depth: 1.12, upperArm: 1.12, forearm: 1.1, thigh: 1.1, calf: 1.05, neck: 1.1 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0 }), hinge: 0, stance: 1.9, shR: f({ yaw: 0, pitch: 20, roll: -55 }), elbowR: 115, shL: f({ yaw: 0, pitch: 20, roll: 55 }), elbowL: 115 })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'R' }), without: f(['pauldron', 'couter', 'poleyn']), dials: f({ stylize: 0.45, mass: 1.2, ornament: 1 }),
        theme: f({ tones: f({ Plate: '#4a3e5c', Iron: '#4a4052', Trim: '#bdbbc0', Rivet: '#d8d6d2', Accent: '#bdbbc0', Leather: '#1a1418', Pale: '#d8d6d2', Mane: '#efebe2', Socket: '#5a5066', Glow: '#f0b030' }), emissive: f(['Glow']) }),
        with: f([
          ...praetorKnees('Plate'),
          // A light yoke folded down the centre over the violet cuirass.
          ...[1, -1].map((d) => chestStroke(d > 0 ? 'mantleR' : 'mantleL', [
            [0, 0.174, 1.454], [0.074 * d, 0.159, 1.49], [0.153 * d, 0.133, 1.519],
            [0.23 * d, 0.106, 1.556], [0.275 * d, 0.085, 1.592],
          ], f([0.052, 0.069, 0.06, 0.035]), 'Pale')),
          f({ id: 'cranium-face', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Socket', rigid: true, stack: false, signature: f({ kind: 'helm', n: 2.8, pad: 0.011, crown: 0.75, muzzle: 0.014, visor: 'lenses', visorGroup: 'Glow', lens: 0.014, group: 'Socket' }) }),
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Pale', rigid: true, stack: false, signature: f({ kind: 'helm', n: 2.4, pad: 0.026, crown: 0.85, flare: 0.5, group: 'Pale', window: f({ w: 0.85, brow: 0.1, bottom: 0.12, thick: 0.006, nape: 0.2, jaw: f({ drop: 0.25, curl: 0.25, wrap: 0.5 }), back: f({ tuck: 0.2 }), rim: f({ group: 'Iron', w: 0.013, t: 0.004 }) }), brow: f({ group: 'Pale', t: 0.012 }), coronet: f({ count: 1, len: 0.22, r: 0.022, u: 0.96, arc: 0.01, lean: 0, profile: 'even', group: 'Pale' }), ponytail: f({ u: 0.86, len: 0.6, r: 0.036, n: 22, spread: 0.5, back: 0.85, wild: 0.9, flick: 0.3, group: 'Mane', tie: f({ group: 'Pale', r: 0.03 }) }) }) }),
          f({ id: 'cranium-crest', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Mane', signature: f({ kind: 'polyline', pts: f([f([0, 0.095, 1.967]), f([0, 0.06, 1.997]), f([0, 0, 2.012]), f([0, -0.06, 2.002]), f([0, -0.1, 1.972]), f([0, -0.122, 1.932])]), r: f([0.024, 0.03, 0.03, 0.028, 0.022]), sides: 4, group: 'Mane' }) }),
          f({ id: 'upperArmL-skirt', mode: 'shell', part: 'upperArmL', side: 'L', s: f([0.02, 0.9646]), t: f([0.24, 2.76]), nt: 5, ns: 2, mugen: 0.009, thick: 0.0097, rad: 0.0324, support: 0.02, ramp: 1.316, group: 'Pale', rigid: true, pin: f([3.5, 2, 'L', 'torso']), signature: f({ kind: 'studs', j: -1, count: 3, r: 0.0066, h: 0.0044, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-pauldronL', mode: 'shell', part: 'torso', over: f(['upperArmL']), side: 'L', s: f([2.6717, 3.45]), t: f([0.8624, 3.1376]), nt: 5, ns: 3, mugen: 0.0108, thick: 0.0097, rad: 0.054, support: 3.45, ramp: 0.929, group: 'Pale', rigid: true, signature: f({ kind: 'studs', j: 0, count: 2, r: 0.0066, h: 0.0044, m: 4, group: 'Rivet' }) }),
          f({ id: 'upperArmR-skirt', mode: 'shell', part: 'upperArmR', side: 'R', s: f([0.02, 1.0148]), t: f([0.24, 2.76]), nt: 5, ns: 2, mugen: 0.0129, thick: 0.0097, rad: 0.0324, support: 0.02, ramp: 1.88, group: 'Pale', rigid: true, pin: f([3.5, 2, 'R', 'torso']), signature: f({ kind: 'studs', j: -1, count: 3, r: 0.0066, h: 0.0044, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-pauldronR', mode: 'shell', part: 'torso', over: f(['upperArmR']), side: 'R', s: f([2.619, 3.45]), t: f([0.7706, 3.2294]), nt: 6, ns: 3, mugen: 0.0155, thick: 0.0097, rad: 0.054, support: 3.45, ramp: 1.07, group: 'Pale', rigid: true, signature: f({ kind: 'facing', dir: f([0.8, 0.5, 0.25]), r: 0.0499, h: 0.0234, m: 7, rim: 0.5, group: 'Pale' }) }),
          f({ id: 'torso-pauldronR-trim', mode: 'strap', part: 'torso', path: f([f([2.639, 0.8444, 'R']), f([2.639, 1.2296, 'R']), f([2.639, 1.6148, 'R']), f([2.639, 2, 'R']), f([2.639, 2.3852, 'R']), f([2.639, 2.7704, 'R']), f([2.639, 3.1556, 'R'])]), width: 0.0235, thick: 0.0214, mugen: 0.0005, rad: 0.0097, group: 'Trim', signature: f({ kind: 'studs', count: 1, r: 0.0049, h: 0.0029, m: 4, group: 'Trim' }), over: f([]) }),
        ]) }),
      palette: f({ Skin: '#1a1618', Plate: '#4a3e5c', Iron: '#4a4052', Trim: '#bdbbc0', Rivet: '#d8d6d2', Accent: '#bdbbc0', Leather: '#1a1418', Pale: '#d8d6d2', Mane: '#efebe2', Socket: '#5a5066', Glow: '#f0b030' }),
      gear: f({ right: f({ item: 'greatsword', style: f({ id: 'caillus', dials: f({ stylize: 0.5, mass: 1.35, focus: 'blade', ornament: 0 }), lean: f({ W: 1.2, L: 0.92, span: 0.9 }), language: f({ blade: 'cleaver', guard: 'spiked', pommel: 'spike', grip: 'cord' }), edge: f({ fuller: 0, bevel: 0.8, barbs: 6 }), roles: f({ blade: f(['satin', '#cfcec8']), fittings: f(['matte', '#30283a']), accent: f(['matte', '#c9c8c6']), wrap: f(['matte', '#1a1418']) }) }) }) }) }) }),
  // THE FOURTH (the first of the five fought in any order): Horthval, a warlord of the north on the watchtower's lookout:
  // a horned helm, its horns bronze, a dark mask with amber eyes; heavy pale plate under broad pauldrons, a fur skirt, a
  // black belt and its gold buckle; a great warhammer over his shoulder. His hammer breaks the floor: fronts rolling out
  // from its blows, stones brought down round the knight. He teaches THE GROUND (Gondul's, the arena's hazards): read
  // the floor, keep moving, never trade blows standing in one place
  horthval: f({ order: 4, name: 'Horthval', title: 'the Fourth Praetor', arena: 'watchtower', class: 'brute', tier: 1.4, arm: 3,
    reads: 'a horned warlord of the north: bronze horns, a dark mask and amber eyes, heavy pale plate and broad pauldrons, a fur skirt, a great warhammer over his shoulder',
    habit: 'the ground: read the floor, keep moving, never stand and trade',
    look: f({ tell: '#d9a84a', hazard: '#c8643a' }),
    moves: f({
      'thunder-blow': f({ pattern: 'quake', says: 'heaves the hammer off his shoulder and high over his horns; the floor shudders under him' }),
      'skull-splitter': f({ pattern: 'cleave', says: 'draws the hammer back over his shoulder in both hands', tune: f({ reach: 3.4, harm: 0.22 }) }),
      'broad-swing': f({ pattern: 'sweep', says: 'lets the hammer hang low and swings it round flat; the arc is marked', tune: f({ reach: 7 }) }),
      'mountain-fall': f({ pattern: 'rain', says: 'strikes the stone over him; the ceiling cracks, and where it falls is marked' }),
      'earth-breaker': f({ pattern: 'toll', says: 'raises the hammer in both hands and brings it down on the floor itself; the room rings before it breaks' }),
    }),
    phases: f([
      f({ moves: f({ 'thunder-blow': 2, 'skull-splitter': 3, 'broad-swing': 2 }), tempo: 2.4 }),
      f({ below: 0.6, moves: f({ 'thunder-blow': 2, 'skull-splitter': 2, 'broad-swing': 2, 'mountain-fall': 2 }), tempo: 2.1 }),
      f({ below: 0.3, moves: f({ 'thunder-blow': 2, 'skull-splitter': 2, 'mountain-fall': 2, 'earth-breaker': 2 }), tempo: 1.8, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Horthval, the Fourth Praetor', phases: f(['The stone answers the hammer', 'The tower breaks']) }),
    // (his FINISH: the plate painted the drawing's pale grey-green and baked as metal (measured steel read white in the
    // lookout's light); the horns and the trim bronze, warm under a thin film; the belt's buckle gold; the fur skirt and its
    // hem painted as fur, the cloak as wool; a low dusk-orange rim off the gloaming through the lookout's openings. He FALLS
    // like the tower he keeps, lies a long beat, and fades)
    finish: f({ materials: f({ age: 'old', Plate: false, Trim: f({ metal: 'bronze', finish: 'polished', film: f({ nm: 10 }) }), Accent: f({ metal: 'bronze', finish: 'polished', film: f({ nm: 10 }) }), Rivet: f({ metal: 'bronze', finish: 'turned', film: f({ nm: 10 }) }), Buckle: f({ metal: 'gold', finish: 'polished' }) }),
      bake: f({ finish: f({ Plate: 'metal', Fur: f({ sky: f([f([-1, 0.6]), f([0, 0.9]), f([0.6, 1.14]), f([1, 1.2])]), occlusion: 0.9, edge: 0.45, height: 0.1, rise: 0.4, tint: f([1, 0.9, 0.78]) }), '#6a5f50': f({ sky: f([f([-1, 0.6]), f([0, 0.9]), f([0.6, 1.14]), f([1, 1.2])]), occlusion: 0.9, edge: 0.45, height: 0.1, rise: 0.4, tint: f([1, 0.9, 0.78]) }), '#141214': f({ sky: f([f([-1, 0.8]), f([0, 0.95]), f([1, 1.04])]), occlusion: 0.85, edge: 0.02, height: 0.25, rise: 0.2, tint: f([1, 1, 1]) }) }), strength: 1 }),
      rim: f([1, 0.55, 0.25, 0.55, 3]) }),
    vanish: f({ die: 'fall', is: 'fade', linger: 2.5 }),
    // HIS GUARD: the warhammer in both hands before him, its haft across his body and its head up by his right shoulder,
    // feet planted wide and low, the weight down in the floor he means to break
    stance: f([
      f({ support: 'both', stance: 2.6, stagger: 0.3, heelR: -12, crouch: 0.32, spine: f({ lean: f(['forward', 0.14]), twist: f(['right', 0.15]) }), hinge: 10, head: f({ pitch: -6 }),
        armR: A(0.22, 0.5, -0.84), elbowR: 62, armL: A(0, 0.52, -0.85), elbowL: 40 }),
    ]),
    // HIS BLOWS, the warhammer two-handed: the Thunder-Blow heaved off his shoulder high over his horns, then beaten down
    // into the floor; the Skull-Splitter drawn back over his right shoulder, then brought down before him; the Broad Swing
    // hung low behind his right hip, then swung round flat; the Mountain-Fall gathered low, then driven straight up into the
    // stone over him; the Earth-Breaker raised at full stretch over his head, then brought down on the floor itself, his
    // knees bent under it
    poses: f({
      quake: f({ wound: f({ crouch: 0.16, spine: f({ arch: 0.3 }), armR: A(0.12, -0.3, 0.95), elbowR: 60, armL: A(-0.02, -0.3, 0.95), elbowL: 66, head: f({ pitch: -12 }) }),
        struck: f({ crouch: 0.5, spine: f({ lean: f(['forward', 0.6]) }), armR: A(0.08, 0.55, -0.83), elbowR: 4, armL: A(0, 0.55, -0.84), elbowL: 10, kneeL: 60, kneeR: 60, head: f({ pitch: 18 }) }) }),
      cleave: f({ wound: f({ crouch: 0.18, spine: f({ arch: 0.18, twist: f(['right', 0.35]) }), armR: A(0.4, -0.35, 0.85), elbowR: 80, armL: A(0.15, -0.1, 0.98), elbowL: 90, head: f({ pitch: -8 }) }),
        struck: f({ crouch: 0.4, spine: f({ lean: f(['forward', 0.5]), twist: f(['left', 0.2]) }), armR: A(0.1, 0.8, -0.59), elbowR: 6, armL: A(0, 0.8, -0.6), elbowL: 12, head: f({ pitch: 12 }) }) }),
      sweep: f({ wound: f({ crouch: 0.32, spine: f({ twist: f(['right', 0.6]) }), armR: A(0.65, -0.65, -0.4), elbowR: 20, armL: A(0.4, -0.45, -0.8), elbowL: 40, head: f({ pitch: -2 }) }),
        struck: f({ crouch: 0.38, spine: f({ twist: f(['left', 0.6]), lean: f(['forward', 0.2]) }), armR: A(-0.55, 0.6, -0.58), elbowR: 5, armL: A(-0.6, 0.5, -0.62), elbowL: 15, head: f({ pitch: 4 }) }) }),
      rain: f({ wound: f({ crouch: 0.34, spine: f({ lean: f(['forward', 0.2]) }), armR: A(0.15, 0.3, -0.94), elbowR: 50, armL: A(0.02, 0.3, -0.95), elbowL: 56, head: f({ pitch: -2 }) }),
        struck: f({ crouch: 0.16, spine: f({ arch: 0.3 }), armR: A(0.08, 0.1, 0.99), elbowR: 4, armL: A(-0.02, 0.1, 0.99), elbowL: 10, head: f({ pitch: -30 }) }) }),
      toll: f({ wound: f({ crouch: 0.16, spine: f({ arch: 0.34 }), armR: A(0.05, -0.15, 0.99), elbowR: 25, armL: A(-0.05, -0.15, 0.99), elbowL: 30, head: f({ pitch: -20 }) }),
        struck: f({ crouch: 0.55, spine: f({ lean: f(['forward', 0.6]) }), armR: A(0.05, 0.4, -0.92), elbowR: 0, armL: A(-0.02, 0.4, -0.92), elbowL: 6, kneeL: 70, kneeR: 70, head: f({ pitch: 20 }) }) }),
    }),
    // (his walk a warlord's under a weight: wide, the knees kept bent, each foot set down hard and the body rolled onto it)
    walk: f({ stepWidth: 0.42, stanceKnee: 36, strideLength: 0.44, swingLift: 28, hipSway: 0.14, pelvisRot: 8, shoulderRot: 12, weightShift: 0.75, lean: 0.16, tilt: 10, seconds: 1.75 }),
    // (HIS TOUCH: the hammer's head on the lookout's stone: dust where it drags and, where it is beaten down, a burst of
    // dust and embers thrown up out of it: a figure's `drag` with its tip alone, and its sparks)
    drag: f({ hand: 'R', tip: true, dust: '#8a8070', spark: '#ffb050' }),
    // (the character door's words, read off the drawing: stout bronze horns off a pale helm, the face a dark mask and two
    // amber lenses; the belt's buckle its own gold group; the fur skirt's hem a dense ring of tufts; the warhammer as drawn,
    // a massive two-hander: its maul head swelled by its mass and stylize, the haft thickened with it; gripped as a blade is,
    // its head leading from the fist, so his blows bring the head down and not the heel, and at rest it lies over his
    // shoulder as drawn, the wrist turned back under it)
    figure: f({ name: 'Horthval', cast: f({ pole: 'male', build: 'brute' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.08, shoulders: 1.2, depth: 1.12, waist: 1.12, upperArm: 1.3, forearm: 1.25, thigh: 1.2, calf: 1.15, neck: 1 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0 }), hinge: 0, stance: 1.7, shR: f({ yaw: 0, pitch: 20, roll: 40 }), elbowR: 100, wristR: f({ flex: 70, deviation: 20 }) })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'R' }), without: f(['tasset', 'cuisse']), dials: f({ stylize: 0.45, mass: 1.15, ornament: 1 }),
        theme: f({ tones: f({ Plate: '#bed596', Iron: '#3e443c', Trim: '#b07a3a', Rivet: '#c9a64a', Accent: '#b07a3a', Leather: '#141012', Socket: '#060505', Glow: '#f0b030', Fur: '#6e6658', Buckle: '#d8b25a' }), emissive: f(['Glow']) }),
        with: f([
          f({ id: 'cranium-face', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, rigid: true, stack: false, group: 'Socket', signature: f({ kind: 'helm', n: 2.8, pad: 0.011, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', lens: 0.019, group: 'Socket' }) }),
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, rigid: true, stack: false, group: 'Plate', signature: f({ kind: 'helm', n: 2.4, pad: 0.028, scale: 1.08, crown: 0.9, flare: 0.2, group: 'Plate', window: f({ w: 0.8, brow: 0.13, bottom: 0.12, thick: 0.006, nape: 0.12, jaw: f({ drop: 0.2, curl: 0.25, wrap: 0.45 }), back: f({ tuck: 0.2 }), rim: f({ group: 'Iron', w: 0.013, t: 0.004 }) }), horns: f({ u: 0.66, a: 1.5, len: 0.25, r: 0.06, out: 1.6, up: 0.25, back: 0.1, bend: 1, squash: f([1, 0.8]), group: 'Trim' }) }) }),
          f({ id: 'torso-belt', mode: 'strap', part: 'torso', path: f([f([0.95, 1.4, 'L']), f([0.95, 0.7, 'L']), f([0.95, 0, 'R']), f([0.95, 0.7, 'R']), f([0.95, 1.4, 'R'])]), width: 0.075, thick: 0.012, mugen: 0.002, rad: 0.05, group: 'Leather', signature: f({ kind: 'buckle', w: 0.045, h: 0.04, bar: 0.01, standoff: 0.012, group: 'Buckle' }) }),
          f({ id: 'thighR-fur', mode: 'strap', part: 'thighR', path: f([f([3.1, 0, 'R']), f([3.1, 1, 'R']), f([3.1, 2, 'R']), f([3.1, 3, 'R']), f([3.1, 4, 'R']), f([3.1, 3, 'L']), f([3.1, 2, 'L']), f([3.1, 1, 'L']), f([3.1, 0, 'L'])]), width: 0.03, thick: 0.006, mugen: 0.05, rad: 0.04, group: 'Fur', signature: f({ kind: 'fur', r: 0.038, tufts: 26, group: 'Fur' }) }),
          f({ id: 'thighL-fur', mode: 'strap', part: 'thighL', path: f([f([3.1, 0, 'R']), f([3.1, 1, 'R']), f([3.1, 2, 'R']), f([3.1, 3, 'R']), f([3.1, 4, 'R']), f([3.1, 3, 'L']), f([3.1, 2, 'L']), f([3.1, 1, 'L']), f([3.1, 0, 'L'])]), width: 0.03, thick: 0.006, mugen: 0.05, rad: 0.04, group: 'Fur', signature: f({ kind: 'fur', r: 0.038, tufts: 26, group: 'Fur' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'horthval-fur', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 1 }), language: f({ top: false, bottom: false, focal: 'collar' }), pieces: f([f({ kind: 'tunic', material: 'fur', sleeve: 'none', hem: 'knee', colour: '#6a5f50' }), f({ kind: 'cloak', hang: 'hips', arms: false, hem: 'calf', wrap: 0.45, material: 'wool', colour: '#141214', torn: 0.25, tongues: 7 })]), tones: f({ OutfitSecond: '#141214', OutfitAccent: '#6a5e4e', OutfitTrim: '#b07a3a' }) }) }),
      palette: f({ Skin: '#1a1618', Top: '#1a1618', Bottom: '#1a1618', Shoes: '#141012', Plate: '#bed596', Iron: '#3e443c', Trim: '#b07a3a', Rivet: '#c9a64a', Accent: '#b07a3a', Leather: '#141012', Socket: '#060505', Glow: '#f0b030', Fur: '#6e6658', Buckle: '#d8b25a' }),
      gear: f({ right: f({ hold: 'blade', item: 'staff', style: f({ id: 'horthval', dials: f({ stylize: 0.75, mass: 2, focus: 'head', ornament: 0 }), lean: f({ W: 0.95 }), language: f({ blade: 'broad', guard: 'bar', pommel: 'cap', grip: 'cord', staff: f({ head: 'plain', focus: 'head', shaft: f(['matte', '#c4c8bc']) }) }), edge: f({ fuller: 0.2, bevel: 0.6, barbs: 3 }), roles: f({ blade: f({ metal: 'steel', finish: 'mill' }), fittings: f(['matte', '#8f9a8a']), accent: f(['matte', '#b07a3a']), wrap: f(['matte', '#2a2420']) }) }), parts: f({ hilt: 'long', end: 'maul', shaft: f(['matte', '#c4c8bc']) }) }) }) }) }),
  // THE FIFTH: Hokkori, the mage among the knights, wiry and pale: a tall domed helm of metal drawn down over his eyes
  // so his face is a mouth, a grin of gold teeth; a black hood and robe rising high round his throat. He keeps his
  // distance and his spells land where the knight stands: a lock that follows and holds before it fires, a fan of gold
  // bolts, a checker of burning sigils; close in and a nova bursts from him. He teaches THE CHASE (Rota's, who will not
  // be pinned): close the gap under fire, roll his bolts, strike before he casts again, and never simply hug him
  hokkori: f({ order: 5, name: 'Hokkori', title: 'the Fifth Praetor', arena: 'elven-ruin', class: 'hunter', tier: 1.2,
    reads: 'a wiry pale mage: a tall domed helm of metal drawn down over his eyes, a grin of gold teeth, a black hood and robe high round his throat',
    habit: 'the chase: close the gap under fire, roll the bolts, strike before he casts again',
    look: f({ tell: '#e8c24a', hazard: '#9a7ae0' }),
    moves: f({
      'gilded-bolts': f({ pattern: 'fan', says: 'spreads his fingers; gold light gathers between his teeth, and the fan of bolts is drawn' }),
      'hex-lance': f({ pattern: 'lock', says: 'points one long finger; the hex follows you, holds, and fires' }),
      'sigil-field': f({ pattern: 'grid', says: 'murmurs through his teeth; the sigils on the floor round you hum and light' }),
      'grinning-nova': f({ pattern: 'ring', says: 'throws his head back, the gold teeth bared; the air round him crackles' }),
      'falling-stars': f({ pattern: 'rain', says: 'raises both hands to the dark; where the stars fall is marked' }),
    }),
    phases: f([
      f({ moves: f({ 'gilded-bolts': 3, 'hex-lance': 2, 'grinning-nova': 1 }), tempo: 2.3 }),
      f({ below: 0.6, moves: f({ 'gilded-bolts': 2, 'hex-lance': 2, 'sigil-field': 2, 'grinning-nova': 1 }), tempo: 2 }),
      f({ below: 0.3, moves: f({ 'gilded-bolts': 2, 'hex-lance': 2, 'sigil-field': 2, 'falling-stars': 2, 'grinning-nova': 1 }), tempo: 1.7, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Hokkori, the Fifth Praetor', phases: f(['The sigils wake', 'The stars come down']) }),
    finish: f({
      materials: f({ age: 'new', Steel: false, Gold: f({ metal: 'gold', finish: 'polished' }) }),
      bake: f({ finish: f({ Steel: 'metal', OutfitBase: 'cloth', OutfitSecond: 'cloth', OutfitAccent: 'cloth', Socket: 'matte', Crease: 'skin' }), strength: 1 }),
      rim: f([0.78, 0.84, 0.95, 0.55, 2.4]) }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Hokkori', cast: f({ pole: 'male', build: 'lithe' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.12, neck: 1.3, shoulders: 1, waist: 0.84, depth: 0.9, upperArm: 0.82, forearm: 0.82, thigh: 0.88, calf: 0.85, neckGirth: 0.85 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0 }), hinge: 0 })]),
      adorn: f({ type: 'armor', style: 'knight', without: f(['pauldron', 'cuirass', 'vambrace', 'gorget', 'rerebrace', 'couter', 'gauntlet', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.3, mass: 0.9, ornament: 0 }),
        theme: f({ tones: f({ Steel: '#b4bfb8', Band: '#18161a', Gold: '#d4a93a', Socket: '#0a0808', Crease: '#a8a398' }) }),
        with: f([
          f({ id: 'cranium-dome', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Steel', signature: f({ kind: 'polyline', pts: f([f([0, 0.016, 1.914]), f([0, 0.016, 1.969]), f([0, 0.016, 2.029]), f([0, 0.016, 2.089]), f([0, 0.016, 2.139]), f([0, 0.016, 2.174]), f([0, 0.016, 2.194]), f([0, 0.016, 2.202])]), r: f([0.128, 0.13, 0.127, 0.115, 0.092, 0.062, 0.03]), sides: 16, group: 'Steel' }) }),
          f({ id: 'cranium-band', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Band', signature: f({ kind: 'polyline', pts: f([f([0, 0.147, 2.024]), f([0.0339, 0.1425, 2.024]), f([0.0655, 0.1294, 2.024]), f([0.0926, 0.1086, 2.024]), f([0.1134, 0.0815, 2.024]), f([0.1265, 0.0499, 2.024]), f([0.131, 0.016, 2.024]), f([0.1265, -0.0179, 2.024]), f([0.1134, -0.0495, 2.024]), f([0.0926, -0.0766, 2.024]), f([0.0655, -0.0974, 2.024]), f([0.0339, -0.1105, 2.024]), f([0, -0.115, 2.024]), f([-0.0339, -0.1105, 2.024]), f([-0.0655, -0.0974, 2.024]), f([-0.0926, -0.0766, 2.024]), f([-0.1134, -0.0495, 2.024]), f([-0.1265, -0.0179, 2.024]), f([-0.131, 0.016, 2.024]), f([-0.1265, 0.0499, 2.024]), f([-0.1134, 0.0815, 2.024]), f([-0.0926, 0.1086, 2.024]), f([-0.0655, 0.1294, 2.024]), f([-0.0339, 0.1425, 2.024]), f([-0, 0.147, 2.024]), f([0.0339, 0.1425, 2.024])]), r: f([0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012]), sides: 4, group: 'Band' }) }),
          f({ id: 'cranium-mouth', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Socket', signature: f({ kind: 'polyline', pts: f([f([-0.052, 0.0716, 1.848]), f([-0.0416, 0.0832, 1.848]), f([-0.0312, 0.0923, 1.848]), f([-0.0208, 0.0988, 1.848]), f([-0.0104, 0.1027, 1.848]), f([0, 0.104, 1.848]), f([0.0104, 0.1027, 1.848]), f([0.0208, 0.0988, 1.848]), f([0.0312, 0.0923, 1.848]), f([0.0416, 0.0832, 1.848]), f([0.052, 0.0716, 1.848])]), r: f([0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013]), sides: 4, group: 'Socket' }) }),
          f({ id: 'cranium-toothU0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0419, 0.1, 1.863]), f([-0.0419, 0.1, 1.8515]), f([-0.0419, 0.1, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0299, 0.1103, 1.863]), f([-0.0299, 0.1103, 1.8515]), f([-0.0299, 0.1103, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0179, 0.1171, 1.863]), f([-0.0179, 0.1171, 1.8515]), f([-0.0179, 0.1171, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.006, 0.1206, 1.863]), f([-0.006, 0.1206, 1.8515]), f([-0.006, 0.1206, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.006, 0.1206, 1.863]), f([0.006, 0.1206, 1.8515]), f([0.006, 0.1206, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0179, 0.1171, 1.863]), f([0.0179, 0.1171, 1.8515]), f([0.0179, 0.1171, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0299, 0.1103, 1.863]), f([0.0299, 0.1103, 1.8515]), f([0.0299, 0.1103, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU7', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0419, 0.1, 1.863]), f([0.0419, 0.1, 1.8515]), f([0.0419, 0.1, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0419, 0.1, 1.833]), f([-0.0419, 0.1, 1.8445]), f([-0.0419, 0.1, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0299, 0.1103, 1.833]), f([-0.0299, 0.1103, 1.8445]), f([-0.0299, 0.1103, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0179, 0.1171, 1.833]), f([-0.0179, 0.1171, 1.8445]), f([-0.0179, 0.1171, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.006, 0.1206, 1.833]), f([-0.006, 0.1206, 1.8445]), f([-0.006, 0.1206, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.006, 0.1206, 1.833]), f([0.006, 0.1206, 1.8445]), f([0.006, 0.1206, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0179, 0.1171, 1.833]), f([0.0179, 0.1171, 1.8445]), f([0.0179, 0.1171, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0299, 0.1103, 1.833]), f([0.0299, 0.1103, 1.8445]), f([0.0299, 0.1103, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD7', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0419, 0.1, 1.833]), f([0.0419, 0.1, 1.8445]), f([0.0419, 0.1, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'neck-cordR0', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([0.048, 0.012, 1.789]), f([0.031, 0.03, 1.724]), f([0.014, 0.036, 1.659])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
          f({ id: 'neck-cordR1', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([0.022, 0.03, 1.789]), f([0.013, 0.042, 1.739]), f([0.004, 0.042, 1.689])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
          f({ id: 'neck-cordL0', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([-0.048, 0.012, 1.789]), f([-0.031, 0.03, 1.724]), f([-0.014, 0.036, 1.659])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
          f({ id: 'neck-cordL1', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([-0.022, 0.03, 1.789]), f([-0.013, 0.042, 1.739]), f([-0.004, 0.042, 1.689])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'hokkori-robe', dials: f({ stylize: 0.45, fit: 0.4, coverage: 1, ornament: 1 }), language: f({ top: f({ family: 'woven', sleeve: 'long', hem: 'hip' }), bottom: f({ family: 'woven', leg: 'long', cut: 'straight' }), feet: 'shoes', tuck: true, focal: 'belt' }), pieces: f([f({ kind: 'wizardRobe', material: 'silk', hood: f({ worn: 'up', point: 'short', depth: 'shallow' }), trim: f({ hem: 'embroidery', cuffs: 'binding', chest: 'emblem', motif: 'star' }) }), f({ kind: 'belt', id: 'girdle', at: 'waist' })]), tones: f({ Top: '#1a181e', Bottom: '#1a181e', Shoes: '#100e10', OutfitBase: '#1a181e', OutfitSecond: '#24222a', OutfitTrim: '#b8963e', OutfitAccent: '#2a2032', Leather: '#1a1418', Buckle: '#b8963e' }) }) }),
      palette: f({ Skin: '#d8d6cc', Steel: '#b4bfb8', Band: '#18161a', Gold: '#d4a93a', Socket: '#0a0808', Crease: '#a8a398' }),
      gear: f({ right: f({ item: 'staff', style: f({ id: 'hokkori', dials: f({ stylize: 0.15, mass: 1, focus: 'head', ornament: 0 }), lean: f({ W: 0.95 }), language: f({ blade: 'broad', guard: 'bar', pommel: 'cap', grip: 'cord', staff: f({ head: 'ringed', focus: 'head', shaft: f(['matte', '#1e1a20']) }) }), edge: f({ fuller: 0.2, bevel: 0.6, barbs: 3 }), roles: f({ blade: f({ metal: 'steel', finish: 'mill' }), fittings: f({ metal: 'gold', finish: 'polished' }), accent: f({ metal: 'gold', finish: 'polished' }), wrap: f(['matte', '#1a1418']) }) }), parts: f({ head: 'ringed', shaft: f(['matte', '#1e1a20']) }) }) }) }) }),
  // THE SIXTH: Nekros, the shadow mage, Hokkori's dark: a smooth flat-topped skull bare of any hood, bone spikes arching up
  // off his shoulders, a mass of shadow below the jaw, a closed gorget of bone plates and ribs of bone over his breast, robes
  // torn into black blades round him, gold smoke coiling up his side, a taloned
  // hand. Where Hokkori's spells come at the knight, Nekros's come from where the knight is not looking: he melts into
  // smoke and falls from above, and the dark rises out of the floor under the knight. He teaches SIGHT (Olrun's, the camera
  // and the quick turn): read where his shadow gathers, roll as the floor darkens, find him where he rises
  nekros: f({ order: 6, name: 'Nekros', title: 'the Sixth Praetor', arena: 'dead-temple', class: 'stalker', tier: 1.25,
    reads: 'a shadow mage: a bare smooth flat-topped skull, bone spikes arching up off his shoulders, a mass of shadow under the jaw, a gorget of bone plates closed round his throat and ribs of bone on his breast, robes torn into black blades, gold smoke coiling up his side, a taloned hand',
    habit: 'sight: read where his shadow gathers, roll as the floor darkens, find him where he rises',
    look: f({ tell: '#c9a64a', hazard: '#3a2a5a' }),
    moves: f({
      'shadow-fall': f({ pattern: 'dive', says: 'dissolves into black smoke and gathers over you; his shadow darkens the floor under you' }),
      'grasping-dark': f({ pattern: 'lances', says: 'sinks his taloned hand into the floor; the dark spreads from where you stand' }),
      'night-tide': f({ pattern: 'ring', says: 'spreads his torn robes wide; the dark round him draws in' }),
      'soul-tether': f({ pattern: 'lock', says: 'the gold smoke coils off him toward you, follows, holds, and strikes' }),
      'umbral-rain': f({ pattern: 'rain', says: 'raises the taloned hand; the dark overhead breaks where it is marked' }),
    }),
    phases: f([
      f({ moves: f({ 'shadow-fall': 2, 'grasping-dark': 2, 'night-tide': 1 }), tempo: 2.3 }),
      f({ below: 0.6, moves: f({ 'shadow-fall': 2, 'grasping-dark': 2, 'soul-tether': 2, 'night-tide': 1 }), tempo: 2 }),
      f({ below: 0.3, moves: f({ 'shadow-fall': 3, 'grasping-dark': 2, 'soul-tether': 2, 'umbral-rain': 2, 'night-tide': 1 }), tempo: 1.7, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Nekros, the Sixth Praetor', phases: f(['The dark is his', 'There is no light left']) }),
    finish: f({
      bake: f({ finish: f({
        Bone: f({ sky: f([f([-1, 0.7]), f([-0.2, 0.95]), f([0.4, 1.18]), f([1, 1.28])]), occlusion: 0.7, edge: 0.5, height: 0, rise: 0.25, tint: f([1, 0.88, 0.7]) }),
        BoneBrow: f({ sky: f([f([-1, 0.7]), f([-0.2, 0.95]), f([0.4, 1.18]), f([1, 1.28])]), occlusion: 0.7, edge: 0.5, height: 0, rise: 0.25, tint: f([1, 0.88, 0.7]) }),
        BoneCheek: f({ sky: f([f([-1, 0.7]), f([-0.2, 0.95]), f([0.4, 1.18]), f([1, 1.28])]), occlusion: 0.7, edge: 0.5, height: 0, rise: 0.25, tint: f([1, 0.88, 0.7]) }),
        BoneNose: f({ sky: f([f([-1, 0.7]), f([-0.2, 0.95]), f([0.4, 1.18]), f([1, 1.28])]), occlusion: 0.7, edge: 0.5, height: 0, rise: 0.25, tint: f([1, 0.88, 0.7]) }),
        BoneJaw: f({ sky: f([f([-1, 0.7]), f([-0.2, 0.95]), f([0.4, 1.18]), f([1, 1.28])]), occlusion: 0.7, edge: 0.5, height: 0, rise: 0.25, tint: f([1, 0.88, 0.7]) }),
        BoneTeeth: f({ sky: f([f([-1, 0.7]), f([-0.2, 0.95]), f([0.4, 1.18]), f([1, 1.28])]), occlusion: 0.7, edge: 0.5, height: 0, rise: 0.25, tint: f([1, 0.88, 0.7]) }),
        Blade: f({ sky: f([f([-1, 0.8]), f([1, 1.1])]), occlusion: 0.5, edge: 0.6, height: 0.1, tint: f([0.8, 0.7, 1]) }),
        OutfitBase: 'cloth', OutfitSecond: 'cloth', OutfitTrim: 'cloth', OutfitAccent: 'cloth', Shadow: 'matte', Socket: 'matte' }), strength: 1 }),
      rim: f([0.62, 0.5, 0.92, 0.6, 2.2]) }),
    vanish: f({ is: 'motes', die: 'fall', linger: 1.2 }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Nekros', cast: f({ pole: 'male', build: 'lithe' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.1, neck: 1.05, shoulders: 1.05, waist: 0.85, depth: 0.9, upperArm: 0.85, forearm: 0.85, thigh: 0.9, calf: 0.85 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0.05 }), hinge: 0, shL: f({ yaw: 0, pitch: 60, roll: 0 }), elbowL: 100 })]),
      adorn: f({ type: 'armor', style: 'knight', without: f(['pauldron', 'cuirass', 'vambrace', 'gauntlet', 'gorget', 'rerebrace', 'couter', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.6, mass: 0.8, ornament: 0 }),
        theme: f({ tones: f({ Bone: '#d6cfbc', BoneBrow: '#d8d0bc', BoneCheek: '#a49e90', BoneNose: '#c2b58e', BoneJaw: '#8f8674', BoneTeeth: '#b4aa92', Seam: '#0a0806', Socket: '#050406', Shadow: '#030203', Blade: '#070609', Gold: '#d9a83a', Ember: '#c88a1e', Plate: '#cdc4ae', Iron: '#4a4438', Rivet: '#8a8070', Trim: '#b8ad94', Accent: '#b8ad94' }), emissive: f(['Gold', 'Ember']) }),
        with: f([
          f({ id: 'cranium-orbitR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([0.0086, 0.1376, 1.8385]), f([0.0106, 0.1374, 1.857]), f([0.0293, 0.1337, 1.8677]), f([0.0475, 0.1267, 1.8651]), f([0.0601, 0.12, 1.8517]), f([0.0574, 0.1215, 1.835]), f([0.0387, 0.1305, 1.8243]), f([0.0166, 0.1366, 1.8291]), f([0.0079, 0.1377, 1.8403])]), r: f([0.007, 0.009, 0.01, 0.009, 0.007, 0.006, 0.006, 0.006]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-zygoR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.085, 0.0719, 1.841]), f([0.068, 0.1189, 1.823]), f([0.04, 0.138, 1.811]), f([0.026, 0.1406, 1.801])]), r: f([0.014, 0.012, 0.008]), sides: 3, group: 'BoneCheek' }) }),
          f({ id: 'cranium-jawR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneJaw', signature: f({ kind: 'polyline', pts: f([f([0.075, 0.0599, 1.818]), f([0.06, 0.094, 1.758]), f([0.03, 0.1195, 1.727]), f([0.004, 0.1259, 1.723])]), r: f([0.011, 0.01, 0.009]), sides: 3, group: 'BoneJaw' }) }),
          f({ id: 'cranium-nasalR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneNose', signature: f({ kind: 'polyline', pts: f([f([0.007, 0.1398, 1.85]), f([0.013, 0.1372, 1.824]), f([0.016, 0.1327, 1.81]), f([0.006, 0.1318, 1.804])]), r: f([0.006, 0.0055, 0.005]), sides: 3, group: 'BoneNose' }) }),
          f({ id: 'cranium-socketR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Socket', signature: f({ kind: 'disc', c: f([0.034, 0.1132, 1.846]), n: f([0, 1, 0.05]), r: 0.022, h: 0.003, m: 10, rim: 0.5, group: 'Socket' }) }),
          f({ id: 'cranium-emberR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Ember', signature: f({ kind: 'disc', c: f([0.034, 0.1182, 1.844]), n: f([0, 1, 0.1]), r: 0.009, h: 0.003, m: 8, rim: 0.5, group: 'Ember' }) }),
          f({ id: 'cranium-orbitL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.0086, 0.1376, 1.8385]), f([-0.0106, 0.1374, 1.857]), f([-0.0293, 0.1337, 1.8677]), f([-0.0475, 0.1267, 1.8651]), f([-0.0601, 0.12, 1.8517]), f([-0.0574, 0.1215, 1.835]), f([-0.0387, 0.1305, 1.8243]), f([-0.0166, 0.1366, 1.8291]), f([-0.0079, 0.1377, 1.8403])]), r: f([0.007, 0.009, 0.01, 0.009, 0.007, 0.006, 0.006, 0.006]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-zygoL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.085, 0.0719, 1.841]), f([-0.068, 0.1189, 1.823]), f([-0.04, 0.138, 1.811]), f([-0.026, 0.1406, 1.801])]), r: f([0.014, 0.012, 0.008]), sides: 3, group: 'BoneCheek' }) }),
          f({ id: 'cranium-jawL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneJaw', signature: f({ kind: 'polyline', pts: f([f([-0.075, 0.0599, 1.818]), f([-0.06, 0.094, 1.758]), f([-0.03, 0.1195, 1.727]), f([-0.004, 0.1259, 1.723])]), r: f([0.011, 0.01, 0.009]), sides: 3, group: 'BoneJaw' }) }),
          f({ id: 'cranium-nasalL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneNose', signature: f({ kind: 'polyline', pts: f([f([-0.007, 0.1398, 1.85]), f([-0.013, 0.1372, 1.824]), f([-0.016, 0.1327, 1.81]), f([-0.006, 0.1318, 1.804])]), r: f([0.006, 0.0055, 0.005]), sides: 3, group: 'BoneNose' }) }),
          f({ id: 'cranium-socketL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Socket', signature: f({ kind: 'disc', c: f([-0.034, 0.1132, 1.846]), n: f([0, 1, 0.05]), r: 0.022, h: 0.003, m: 10, rim: 0.5, group: 'Socket' }) }),
          f({ id: 'cranium-emberL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Ember', signature: f({ kind: 'disc', c: f([-0.034, 0.1182, 1.844]), n: f([0, 1, 0.1]), r: 0.009, h: 0.003, m: 8, rim: 0.5, group: 'Ember' }) }),
          f({ id: 'cranium-browridge', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.085, 0.1159, 1.869]), f([-0.06, 0.134, 1.875]), f([-0.035, 0.1459, 1.877]), f([-0.012, 0.1513, 1.871]), f([0, 0.152, 1.867]), f([0.012, 0.1513, 1.871]), f([0.035, 0.1459, 1.877]), f([0.06, 0.134, 1.875]), f([0.085, 0.1159, 1.869])]), r: f([0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-frontal0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.078, 0.1116, 1.885]), f([-0.0585, 0.1249, 1.885]), f([-0.039, 0.1344, 1.885]), f([-0.0195, 0.1401, 1.885]), f([0, 0.142, 1.885]), f([0.0195, 0.1401, 1.885]), f([0.039, 0.1344, 1.885]), f([0.0585, 0.1249, 1.885]), f([0.078, 0.1116, 1.885])]), r: f([0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-frontal1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.072, 0.1061, 1.901]), f([-0.054, 0.1174, 1.901]), f([-0.036, 0.1255, 1.901]), f([-0.018, 0.1304, 1.901]), f([0, 0.132, 1.901]), f([0.018, 0.1304, 1.901]), f([0.036, 0.1255, 1.901]), f([0.054, 0.1174, 1.901]), f([0.072, 0.1061, 1.901])]), r: f([0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-frontal2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.066, 0.1002, 1.917]), f([-0.0495, 0.1097, 1.917]), f([-0.033, 0.1166, 1.917]), f([-0.0165, 0.1206, 1.917]), f([0, 0.122, 1.917]), f([0.0165, 0.1206, 1.917]), f([0.033, 0.1166, 1.917]), f([0.0495, 0.1097, 1.917]), f([0.066, 0.1002, 1.917])]), r: f([0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-frontal3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.06, 0.094, 1.933]), f([-0.045, 0.1019, 1.933]), f([-0.03, 0.1075, 1.933]), f([-0.015, 0.1109, 1.933]), f([0, 0.112, 1.933]), f([0.015, 0.1109, 1.933]), f([0.03, 0.1075, 1.933]), f([0.045, 0.1019, 1.933]), f([0.06, 0.094, 1.933])]), r: f([0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-frontal4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.054, 0.0874, 1.948]), f([-0.0405, 0.0938, 1.948]), f([-0.027, 0.0984, 1.948]), f([-0.0135, 0.1011, 1.948]), f([0, 0.102, 1.948]), f([0.0135, 0.1011, 1.948]), f([0.027, 0.0984, 1.948]), f([0.0405, 0.0938, 1.948]), f([0.054, 0.0874, 1.948])]), r: f([0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011, 0.011]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-seam', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Seam', signature: f({ kind: 'polyline', pts: f([f([-0.085, 0.1079, 1.855]), f([-0.06, 0.126, 1.861]), f([-0.035, 0.1379, 1.863]), f([-0.012, 0.1433, 1.857]), f([0, 0.144, 1.853]), f([0.012, 0.1433, 1.857]), f([0.035, 0.1379, 1.863]), f([0.06, 0.126, 1.861]), f([0.085, 0.1079, 1.855])]), r: f([0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004]), sides: 4, group: 'Seam' }) }),
          f({ id: 'cranium-maxilla', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneNose', signature: f({ kind: 'polyline', pts: f([f([-0.04, 0.118, 1.8]), f([-0.03, 0.1215, 1.8]), f([-0.02, 0.124, 1.8]), f([-0.01, 0.1255, 1.8]), f([0, 0.126, 1.8]), f([0.01, 0.1255, 1.8]), f([0.02, 0.124, 1.8]), f([0.03, 0.1215, 1.8]), f([0.04, 0.118, 1.8])]), r: f([0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007]), sides: 4, group: 'BoneNose' }) }),
          f({ id: 'cranium-toothU0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0298, 0.1196, 1.796]), f([-0.0298, 0.1196, 1.78]), f([-0.0298, 0.1196, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0298, 0.1176, 1.75]), f([-0.0298, 0.1176, 1.769]), f([-0.0298, 0.1176, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothU1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0213, 0.1217, 1.796]), f([-0.0213, 0.1217, 1.78]), f([-0.0213, 0.1217, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0213, 0.1197, 1.75]), f([-0.0213, 0.1197, 1.769]), f([-0.0213, 0.1197, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothU2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0128, 0.1232, 1.796]), f([-0.0128, 0.1232, 1.78]), f([-0.0128, 0.1232, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0128, 0.1212, 1.75]), f([-0.0128, 0.1212, 1.769]), f([-0.0128, 0.1212, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothU3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0043, 0.1239, 1.796]), f([-0.0043, 0.1239, 1.78]), f([-0.0043, 0.1239, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([-0.0043, 0.1219, 1.75]), f([-0.0043, 0.1219, 1.769]), f([-0.0043, 0.1219, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothU4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0043, 0.1239, 1.796]), f([0.0043, 0.1239, 1.78]), f([0.0043, 0.1239, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0043, 0.1219, 1.75]), f([0.0043, 0.1219, 1.769]), f([0.0043, 0.1219, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothU5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0127, 0.1232, 1.796]), f([0.0127, 0.1232, 1.78]), f([0.0127, 0.1232, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0127, 0.1212, 1.75]), f([0.0127, 0.1212, 1.769]), f([0.0127, 0.1212, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothU6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0213, 0.1217, 1.796]), f([0.0213, 0.1217, 1.78]), f([0.0213, 0.1217, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0213, 0.1197, 1.75]), f([0.0213, 0.1197, 1.769]), f([0.0213, 0.1197, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothU7', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0297, 0.1196, 1.796]), f([0.0297, 0.1196, 1.78]), f([0.0297, 0.1196, 1.774])]), r: f([0.0042, 0.0042]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-toothD7', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneTeeth', signature: f({ kind: 'polyline', pts: f([f([0.0297, 0.1176, 1.75]), f([0.0297, 0.1176, 1.769]), f([0.0297, 0.1176, 1.773])]), r: f([0.004, 0.004]), sides: 4, group: 'BoneTeeth' }) }),
          f({ id: 'cranium-mandible', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneJaw', signature: f({ kind: 'polyline', pts: f([f([-0.04, 0.12, 1.748]), f([-0.03, 0.1235, 1.748]), f([-0.02, 0.126, 1.748]), f([-0.01, 0.1275, 1.748]), f([0, 0.128, 1.748]), f([0.01, 0.1275, 1.748]), f([0.02, 0.126, 1.748]), f([0.03, 0.1235, 1.748]), f([0.04, 0.12, 1.748])]), r: f([0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008]), sides: 4, group: 'BoneJaw' }) }),
          f({ id: 'cranium-beard0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.045, 0.0979, 1.743]), f([-0.06, 0.1004, 1.623]), f([-0.075, 0.0829, 1.503])]), r: f([0.026, 0.016]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.025, 0.1049, 1.743]), f([-0.03, 0.1074, 1.583]), f([-0.035, 0.0899, 1.423])]), r: f([0.026, 0.016]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0, 0.108, 1.743]), f([0, 0.1105, 1.563]), f([0, 0.093, 1.383])]), r: f([0.026, 0.016]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.025, 0.1049, 1.743]), f([0.03, 0.1074, 1.583]), f([0.035, 0.0899, 1.423])]), r: f([0.026, 0.016]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.045, 0.0979, 1.743]), f([0.06, 0.1004, 1.623]), f([0.075, 0.0829, 1.503])]), r: f([0.026, 0.016]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.06, 0.09, 1.743]), f([-0.085, 0.0925, 1.653]), f([-0.11, 0.075, 1.563])]), r: f([0.026, 0.016]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.06, 0.09, 1.743]), f([0.085, 0.0925, 1.653]), f([0.11, 0.075, 1.563])]), r: f([0.026, 0.016]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-vaultR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.03, -0.009, 1.812]), f([0.03, -0.0086, 1.835]), f([0.03, -0.008, 1.87]), f([0.03, -0.0063, 1.905]), f([0.03, 0.0011, 1.935]), f([0.03, 0.0064, 1.957]), f([0.03, 0.0097, 1.973]), f([0.03, 0.0099, 1.984]), f([0.03, 0.01, 1.99]), f([0.03, 0.01, 1.9915])]), r: f([0.066, 0.083, 0.093, 0.097, 0.096, 0.091, 0.083, 0.072, 0.059]), sides: 24, group: 'Bone' }) }),
          f({ id: 'cranium-vaultR1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.015, -0.009, 1.812]), f([0.015, -0.0086, 1.835]), f([0.015, -0.008, 1.87]), f([0.015, -0.0063, 1.905]), f([0.015, 0.0011, 1.935]), f([0.015, 0.0064, 1.957]), f([0.015, 0.0097, 1.973]), f([0.015, 0.0099, 1.984]), f([0.015, 0.01, 1.99]), f([0.015, 0.01, 1.9915])]), r: f([0.066, 0.083, 0.093, 0.097, 0.096, 0.091, 0.083, 0.072, 0.059]), sides: 24, group: 'Bone' }) }),
          f({ id: 'cranium-vaultC', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0, -0.009, 1.812]), f([0, -0.0086, 1.835]), f([0, -0.008, 1.87]), f([0, -0.0063, 1.905]), f([0, 0.0011, 1.935]), f([0, 0.0064, 1.957]), f([0, 0.0097, 1.973]), f([0, 0.0099, 1.984]), f([0, 0.01, 1.99]), f([0, 0.01, 1.9915])]), r: f([0.066, 0.083, 0.093, 0.097, 0.096, 0.091, 0.083, 0.072, 0.059]), sides: 24, group: 'Bone' }) }),
          f({ id: 'cranium-vaultL1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.015, -0.009, 1.812]), f([-0.015, -0.0086, 1.835]), f([-0.015, -0.008, 1.87]), f([-0.015, -0.0063, 1.905]), f([-0.015, 0.0011, 1.935]), f([-0.015, 0.0064, 1.957]), f([-0.015, 0.0097, 1.973]), f([-0.015, 0.0099, 1.984]), f([-0.015, 0.01, 1.99]), f([-0.015, 0.01, 1.9915])]), r: f([0.066, 0.083, 0.093, 0.097, 0.096, 0.091, 0.083, 0.072, 0.059]), sides: 24, group: 'Bone' }) }),
          f({ id: 'cranium-vaultL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.03, -0.009, 1.812]), f([-0.03, -0.0086, 1.835]), f([-0.03, -0.008, 1.87]), f([-0.03, -0.0063, 1.905]), f([-0.03, 0.0011, 1.935]), f([-0.03, 0.0064, 1.957]), f([-0.03, 0.0097, 1.973]), f([-0.03, 0.0099, 1.984]), f([-0.03, 0.01, 1.99]), f([-0.03, 0.01, 1.9915])]), r: f([0.066, 0.083, 0.093, 0.097, 0.096, 0.091, 0.083, 0.072, 0.059]), sides: 24, group: 'Bone' }) }),
          f({ id: 'cranium-temple0R', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([0.072, 0.1136, 1.885]), f([0.097, 0.0816, 1.885]), f([0.1178, 0.0277, 1.885]), f([0.1148, 0.0137, 1.885])]), r: f([0.009, 0.008, 0.006]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-temple0L', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.072, 0.1136, 1.885]), f([-0.097, 0.0816, 1.885]), f([-0.1178, 0.0277, 1.885]), f([-0.1148, 0.0137, 1.885])]), r: f([0.009, 0.008, 0.006]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-temple1R', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([0.06, 0.1022, 1.917]), f([0.0983, 0.0702, 1.917]), f([0.1196, 0.0328, 1.917]), f([0.1166, 0.0188, 1.917])]), r: f([0.009, 0.008, 0.006]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-temple1L', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.06, 0.1022, 1.917]), f([-0.0983, 0.0702, 1.917]), f([-0.1196, 0.0328, 1.917]), f([-0.1166, 0.0188, 1.917])]), r: f([0.009, 0.008, 0.006]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-archR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.082, 0.078, 1.842]), f([0.094, 0.04, 1.846]), f([0.099, 0, 1.85]), f([0.094, -0.035, 1.852])]), r: f([0.013, 0.013, 0.012]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'cranium-browR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([0.08, 0.112, 1.869]), f([0.094, 0.07, 1.868]), f([0.1, 0.03, 1.868]), f([0.098, 0.015, 1.868])]), r: f([0.013, 0.013, 0.012]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'cranium-archL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.082, 0.078, 1.842]), f([-0.094, 0.04, 1.846]), f([-0.099, 0, 1.85]), f([-0.094, -0.035, 1.852])]), r: f([0.013, 0.013, 0.012]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'cranium-browL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneBrow', signature: f({ kind: 'polyline', pts: f([f([-0.08, 0.112, 1.869]), f([-0.094, 0.07, 1.868]), f([-0.1, 0.03, 1.868]), f([-0.098, 0.015, 1.868])]), r: f([0.013, 0.013, 0.012]), sides: 4, group: 'BoneBrow' }) }),
          f({ id: 'torso-spikeShoulderR', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.167, -0.028, 1.61]), f([0.185, -0.05, 1.73]), f([0.21, -0.1, 1.84]), f([0.24, -0.19, 1.92]), f([0.26, -0.32, 1.96])]), r: f([0.036, 0.029, 0.02, 0.011]), sides: 6, group: 'Bone' }) }),
          f({ id: 'torso-spikeShoulderL', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.167, -0.028, 1.61]), f([-0.185, -0.05, 1.73]), f([-0.21, -0.1, 1.84]), f([-0.24, -0.19, 1.92]), f([-0.26, -0.32, 1.96])]), r: f([0.036, 0.029, 0.02, 0.011]), sides: 6, group: 'Bone' }) }),
          f({ id: 'torso-spikeBackR', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.077, -0.118, 1.58]), f([0.097, -0.155, 1.685]), f([0.115, -0.21, 1.765]), f([0.13, -0.3, 1.82]), f([0.14, -0.4, 1.835])]), r: f([0.029, 0.023, 0.016, 0.008]), sides: 6, group: 'Bone' }) }),
          f({ id: 'torso-spikeBackL', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.077, -0.118, 1.58]), f([-0.097, -0.155, 1.685]), f([-0.115, -0.21, 1.765]), f([-0.13, -0.3, 1.82]), f([-0.14, -0.4, 1.835])]), r: f([0.029, 0.023, 0.016, 0.008]), sides: 6, group: 'Bone' }) }),
          f({ id: 'torso-spikeBladeR', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.142, -0.118, 1.48]), f([0.165, -0.16, 1.56]), f([0.19, -0.205, 1.62]), f([0.22, -0.265, 1.655]), f([0.245, -0.33, 1.665])]), r: f([0.024, 0.019, 0.013, 0.007]), sides: 6, group: 'Bone' }) }),
          f({ id: 'torso-spikeBladeL', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.142, -0.118, 1.48]), f([-0.165, -0.16, 1.56]), f([-0.19, -0.205, 1.62]), f([-0.22, -0.265, 1.655]), f([-0.245, -0.33, 1.665])]), r: f([0.024, 0.019, 0.013, 0.007]), sides: 6, group: 'Bone' }) }),
          f({ id: 'neck-gorget00', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0535, 0.0382, 1.768]), f([0.0638, 0.0246, 1.7692]), f([0.0701, 0.009, 1.7706]), f([0.072, -0.0074, 1.7721]), f([0.0693, -0.0238, 1.7736]), f([0.0623, -0.0391, 1.775]), f([0.0514, -0.0523, 1.7762]), f([0.0501, -0.0538, 1.7763])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget01', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0486, -0.0547, 1.7764]), f([0.0342, -0.0641, 1.7773]), f([0.0176, -0.07, 1.7778]), f([0, -0.072, 1.778]), f([-0.0176, -0.07, 1.7778]), f([-0.0342, -0.0641, 1.7773]), f([-0.0486, -0.0547, 1.7764]), f([-0.0503, -0.0536, 1.7763])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget02', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0514, -0.0523, 1.7762]), f([-0.0623, -0.0391, 1.775]), f([-0.0693, -0.0238, 1.7736]), f([-0.072, -0.0074, 1.7721]), f([-0.0701, 0.009, 1.7706]), f([-0.0638, 0.0246, 1.7692]), f([-0.0535, 0.0382, 1.768]), f([-0.0523, 0.0398, 1.7678])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget0F', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0535, 0.0382, 1.768]), f([-0.0401, 0.0636, 1.7634]), f([-0.0268, 0.0773, 1.7595]), f([-0.0134, 0.0853, 1.7569]), f([0, 0.088, 1.756]), f([0.0134, 0.0853, 1.7569]), f([0.0268, 0.0773, 1.7595]), f([0.0401, 0.0636, 1.7634]), f([0.0535, 0.0382, 1.768]), f([0.0544, 0.0364, 1.7683])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget10', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.0595, 0.0422, 1.746]), f([0.0656, 0.0352, 1.7466]), f([0.0707, 0.0276, 1.7472]), f([0.0748, 0.0195, 1.7479]), f([0.0777, 0.011, 1.7486]), f([0.0795, 0.0023, 1.7493]), f([0.08, -0.0066, 1.7501]), f([0.0801, -0.0086, 1.7502])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget11', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.0799, -0.0104, 1.7504]), f([0.0762, -0.0279, 1.7518]), f([0.068, -0.044, 1.7532]), f([0.0556, -0.0578, 1.7543]), f([0.0398, -0.0685, 1.7552]), f([0.0216, -0.0753, 1.7558]), f([0.0021, -0.078, 1.756]), f([0.0001, -0.0782, 1.756])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget12', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.0021, -0.078, 1.756]), f([-0.0216, -0.0753, 1.7558]), f([-0.0398, -0.0685, 1.7552]), f([-0.0556, -0.0578, 1.7543]), f([-0.068, -0.044, 1.7532]), f([-0.0762, -0.0279, 1.7518]), f([-0.0799, -0.0104, 1.7504]), f([-0.0803, -0.0084, 1.7502])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget13', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.08, -0.0066, 1.7501]), f([-0.0795, 0.0023, 1.7493]), f([-0.0777, 0.011, 1.7486]), f([-0.0748, 0.0195, 1.7479]), f([-0.0707, 0.0276, 1.7472]), f([-0.0656, 0.0352, 1.7466]), f([-0.0595, 0.0422, 1.746]), f([-0.0581, 0.0437, 1.7459])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget1F', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.0595, 0.0422, 1.746]), f([-0.0446, 0.0707, 1.7414]), f([-0.0297, 0.086, 1.7375]), f([-0.0149, 0.095, 1.7349]), f([0, 0.098, 1.734]), f([0.0149, 0.095, 1.7349]), f([0.0297, 0.086, 1.7375]), f([0.0446, 0.0707, 1.7414]), f([0.0595, 0.0422, 1.746]), f([0.0604, 0.0404, 1.7463])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget20', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0661, 0.0469, 1.724]), f([0.0789, 0.0306, 1.7252]), f([0.0867, 0.012, 1.7266]), f([0.089, -0.0077, 1.7281]), f([0.0857, -0.0273, 1.7296]), f([0.077, -0.0456, 1.731]), f([0.0635, -0.0614, 1.7322]), f([0.0622, -0.0629, 1.7323])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget21', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0601, -0.0642, 1.7324]), f([0.0422, -0.0755, 1.7333]), f([0.0218, -0.0826, 1.7338]), f([0, -0.085, 1.734]), f([-0.0218, -0.0826, 1.7338]), f([-0.0422, -0.0755, 1.7333]), f([-0.0601, -0.0642, 1.7324]), f([-0.0618, -0.0632, 1.7323])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget22', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0635, -0.0614, 1.7322]), f([-0.077, -0.0456, 1.731]), f([-0.0857, -0.0273, 1.7296]), f([-0.089, -0.0077, 1.7281]), f([-0.0867, 0.012, 1.7266]), f([-0.0789, 0.0306, 1.7252]), f([-0.0661, 0.0469, 1.724]), f([-0.0649, 0.0484, 1.7239])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget2F', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0661, 0.0469, 1.724]), f([-0.0496, 0.0781, 1.7194]), f([-0.0331, 0.0948, 1.7155]), f([-0.0165, 0.1047, 1.7129]), f([0, 0.108, 1.712]), f([0.0165, 0.1047, 1.7129]), f([0.0331, 0.0948, 1.7155]), f([0.0496, 0.0781, 1.7194]), f([0.0661, 0.0469, 1.724]), f([0.0671, 0.0451, 1.7242])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'Bone' }) }),
          f({ id: 'neck-gorget30', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.0743, 0.0529, 1.704]), f([0.082, 0.0444, 1.7046]), f([0.0884, 0.0351, 1.7052]), f([0.0935, 0.0252, 1.7059]), f([0.0972, 0.0148, 1.7066]), f([0.0993, 0.0041, 1.7073]), f([0.1, -0.0068, 1.7081]), f([0.1001, -0.0088, 1.7082])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget31', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.0998, -0.0114, 1.7084]), f([0.0953, -0.0327, 1.7098]), f([0.085, -0.0524, 1.7112]), f([0.0695, -0.0693, 1.7123]), f([0.0497, -0.0823, 1.7132]), f([0.027, -0.0907, 1.7138]), f([0.0026, -0.094, 1.714]), f([0.0006, -0.0942, 1.714])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget32', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.0026, -0.094, 1.714]), f([-0.027, -0.0907, 1.7138]), f([-0.0497, -0.0823, 1.7132]), f([-0.0695, -0.0693, 1.7123]), f([-0.085, -0.0524, 1.7112]), f([-0.0953, -0.0327, 1.7098]), f([-0.0998, -0.0114, 1.7084]), f([-0.1002, -0.0094, 1.7082])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget33', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.1, -0.0068, 1.7081]), f([-0.0993, 0.0041, 1.7073]), f([-0.0972, 0.0148, 1.7066]), f([-0.0935, 0.0252, 1.7059]), f([-0.0884, 0.0351, 1.7052]), f([-0.082, 0.0444, 1.7046]), f([-0.0743, 0.0529, 1.704]), f([-0.073, 0.0544, 1.7039])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'neck-gorget3F', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.0743, 0.0529, 1.704]), f([-0.0557, 0.1014, 1.6994]), f([-0.0372, 0.1275, 1.6955]), f([-0.0186, 0.1429, 1.6929]), f([0, 0.148, 1.692]), f([0.0186, 0.1429, 1.6929]), f([0.0372, 0.1275, 1.6955]), f([0.0557, 0.1014, 1.6994]), f([0.0743, 0.0529, 1.704]), f([0.075, 0.051, 1.7042])]), r: f([0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155, 0.0155]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'torso-gorget40', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0902, 0.0763, 1.6995]), f([0.104, 0.0646, 1.6988]), f([0.1148, 0.0453, 1.7005]), f([0.1217, 0.0163, 1.7055]), f([0.1218, -0.0137, 1.7074]), f([0.115, -0.0448, 1.7064]), f([0.1028, -0.0669, 1.706]), f([0.1018, -0.0686, 1.7059])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-gorget41', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0996, -0.0698, 1.706]), f([0.0833, -0.0846, 1.706]), f([0.049, -0.0948, 1.7056]), f([0.0081, -0.1027, 1.7052]), f([-0.0329, -0.0982, 1.7054]), f([-0.0728, -0.0894, 1.7059]), f([-0.0932, -0.0757, 1.706]), f([-0.0949, -0.0746, 1.706])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-gorget42', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0964, -0.0728, 1.706]), f([-0.1121, -0.0568, 1.706]), f([-0.1192, -0.0258, 1.707]), f([-0.1242, 0.005, 1.7074]), f([-0.1176, 0.0341, 1.7025]), f([-0.1093, 0.06, 1.6985]), f([-0.0956, 0.0717, 1.6992]), f([-0.0941, 0.073, 1.6993])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-gorget4F', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0956, 0.0763, 1.6992]), f([-0.0724, 0.117, 1.6946]), f([-0.0491, 0.1388, 1.6908]), f([-0.0259, 0.1517, 1.6882]), f([-0.0027, 0.156, 1.6873]), f([0.0205, 0.1517, 1.6883]), f([0.0437, 0.1388, 1.6909]), f([0.0669, 0.117, 1.6949]), f([0.0902, 0.0763, 1.6995]), f([0.0912, 0.0745, 1.6997])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-gorget50', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.1025, 0.0875, 1.6917]), f([0.1087, 0.0799, 1.6921]), f([0.1148, 0.0723, 1.6926]), f([0.1209, 0.0647, 1.693]), f([0.1251, 0.0506, 1.6951]), f([0.1289, 0.0352, 1.6975]), f([0.1326, 0.0197, 1.6999]), f([0.133, 0.0178, 1.7002])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'torso-gorget51', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.1339, 0.0136, 1.7009]), f([0.1319, -0.0187, 1.702]), f([0.1241, -0.0517, 1.701]), f([0.1099, -0.0735, 1.7006]), f([0.0923, -0.0896, 1.7006]), f([0.0575, -0.101, 1.6998]), f([0.0133, -0.1093, 1.6987]), f([0.0113, -0.1097, 1.6986])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'torso-gorget52', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([0.0044, -0.1107, 1.6985]), f([-0.0402, -0.1045, 1.6994]), f([-0.0833, -0.0954, 1.7005]), f([-0.103, -0.0799, 1.7006]), f([-0.1204, -0.0637, 1.7006]), f([-0.1289, -0.0318, 1.7016]), f([-0.1362, 0.0013, 1.7026]), f([-0.1366, 0.0032, 1.7027])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'torso-gorget53', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.1353, 0.0075, 1.7019]), f([-0.1318, 0.023, 1.6994]), f([-0.1282, 0.0384, 1.697]), f([-0.1243, 0.0538, 1.6946]), f([-0.1196, 0.0663, 1.6929]), f([-0.1135, 0.0739, 1.6925]), f([-0.1074, 0.0815, 1.692]), f([-0.1061, 0.0831, 1.6919])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'torso-gorget5F', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneCheek', signature: f({ kind: 'polyline', pts: f([f([-0.1074, 0.0875, 1.692]), f([-0.0812, 0.1255, 1.6874]), f([-0.0549, 0.146, 1.6834]), f([-0.0287, 0.158, 1.6808]), f([-0.0025, 0.162, 1.6798]), f([0.0238, 0.158, 1.6807]), f([0.05, 0.146, 1.6833]), f([0.0762, 0.1255, 1.6871]), f([0.1025, 0.0875, 1.6917]), f([0.1036, 0.0859, 1.6918])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'BoneCheek' }) }),
          f({ id: 'torso-gorget60', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.1175, 0.1012, 1.682]), f([0.1284, 0.0811, 1.685]), f([0.1383, 0.0546, 1.6888]), f([0.1466, 0.0201, 1.6938]), f([0.1462, -0.0154, 1.6956]), f([0.1372, -0.052, 1.6945]), f([0.1222, -0.0781, 1.694]), f([0.1212, -0.0798, 1.694])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-gorget61', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.1184, -0.0816, 1.694]), f([0.099, -0.0992, 1.694]), f([0.0581, -0.1105, 1.6925]), f([0.0097, -0.1188, 1.6905]), f([-0.0391, -0.114, 1.6917]), f([-0.0865, -0.1047, 1.6937]), f([-0.1108, -0.0886, 1.694]), f([-0.1124, -0.0875, 1.694])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-gorget62', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.1146, -0.0851, 1.694]), f([-0.1334, -0.0661, 1.694]), f([-0.1428, -0.0297, 1.6952]), f([-0.1496, 0.0067, 1.6957]), f([-0.1416, 0.0412, 1.6908]), f([-0.1326, 0.0732, 1.6862]), f([-0.1217, 0.0934, 1.6832]), f([-0.1208, 0.0952, 1.6829])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-gorget6F', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.1217, 0.1012, 1.6832]), f([-0.0918, 0.1353, 1.6784]), f([-0.0619, 0.1536, 1.6744]), f([-0.032, 0.1644, 1.6716]), f([-0.0021, 0.168, 1.6706]), f([0.0278, 0.1644, 1.6714]), f([0.0577, 0.1536, 1.6738]), f([0.0876, 0.1353, 1.6776]), f([0.1175, 0.1012, 1.682]), f([0.1188, 0.0997, 1.6822])]), r: f([0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-sternum', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'BoneJaw', signature: f({ kind: 'polyline', pts: f([f([0, 0.1715, 1.5432]), f([0, 0.1762, 1.5257]), f([0, 0.1775, 1.5077]), f([0, 0.1765, 1.476]), f([0, 0.1745, 1.4369]), f([0, 0.1698, 1.3979])]), r: f([0.016, 0.015, 0.014, 0.013, 0.011]), sides: 4, group: 'BoneJaw' }) }),
          f({ id: 'torso-rib0R', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0494, 0.1716, 1.5403]), f([0.1037, 0.1665, 1.5417]), f([0.1563, 0.1606, 1.5412]), f([0.1864, 0.1439, 1.5395]), f([0.2144, 0.1261, 1.5363]), f([0.2422, 0.1083, 1.5319]), f([0.2524, 0.0771, 1.5268]), f([0.2613, 0.0457, 1.521]), f([0.2695, 0.0147, 1.5147])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib0L', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0494, 0.1716, 1.5403]), f([-0.1037, 0.1665, 1.5417]), f([-0.1563, 0.1606, 1.5412]), f([-0.1864, 0.1439, 1.5395]), f([-0.2144, 0.1261, 1.5363]), f([-0.2422, 0.1083, 1.5319]), f([-0.2524, 0.0771, 1.5268]), f([-0.2613, 0.0457, 1.521]), f([-0.2695, 0.0147, 1.5147])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib1R', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0483, 0.1737, 1.5179]), f([0.1015, 0.1661, 1.5168]), f([0.1527, 0.1575, 1.5145]), f([0.1813, 0.1398, 1.5114]), f([0.207, 0.1212, 1.5074]), f([0.2315, 0.1025, 1.5024]), f([0.24, 0.0719, 1.4942]), f([0.2472, 0.0407, 1.4851]), f([0.2537, 0.0097, 1.4755])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib1L', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0483, 0.1737, 1.5179]), f([-0.1015, 0.1661, 1.5168]), f([-0.1527, 0.1575, 1.5145]), f([-0.1813, 0.1398, 1.5114]), f([-0.207, 0.1212, 1.5074]), f([-0.2315, 0.1025, 1.5024]), f([-0.24, 0.0719, 1.4942]), f([-0.2472, 0.0407, 1.4851]), f([-0.2537, 0.0097, 1.4755])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib2R', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0464, 0.1721, 1.4909]), f([0.0974, 0.1623, 1.487]), f([0.1462, 0.1514, 1.4811]), f([0.1719, 0.1332, 1.4743]), f([0.1946, 0.1144, 1.4667]), f([0.2158, 0.0957, 1.4586]), f([0.2236, 0.0652, 1.4499]), f([0.2301, 0.0343, 1.4408]), f([0.2359, 0.0034, 1.4312])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib2L', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0464, 0.1721, 1.4909]), f([-0.0974, 0.1623, 1.487]), f([-0.1462, 0.1514, 1.4811]), f([-0.1719, 0.1332, 1.4743]), f([-0.1946, 0.1144, 1.4667]), f([-0.2158, 0.0957, 1.4586]), f([-0.2236, 0.0652, 1.4499]), f([-0.2301, 0.0343, 1.4408]), f([-0.2359, 0.0034, 1.4312])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib3R', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0436, 0.1681, 1.4467]), f([0.0918, 0.1564, 1.4427]), f([0.1379, 0.1434, 1.4369]), f([0.1611, 0.1254, 1.43]), f([0.1813, 0.1069, 1.4225]), f([0.2001, 0.0885, 1.4143]), f([0.2067, 0.0585, 1.4056]), f([0.2114, 0.0288, 1.3965]), f([0.2149, 0.0001, 1.3869])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib3L', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0436, 0.1681, 1.4467]), f([-0.0918, 0.1564, 1.4427]), f([-0.1379, 0.1434, 1.4369]), f([-0.1611, 0.1254, 1.43]), f([-0.1813, 0.1069, 1.4225]), f([-0.2001, 0.0885, 1.4143]), f([-0.2067, 0.0585, 1.4056]), f([-0.2114, 0.0288, 1.3965]), f([-0.2149, 0.0001, 1.3869])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib4R', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.0407, 0.1631, 1.4025]), f([0.0853, 0.1499, 1.3985]), f([0.1274, 0.1362, 1.3926]), f([0.1475, 0.1185, 1.3858]), f([0.1649, 0.1001, 1.3782]), f([0.1811, 0.0815, 1.37]), f([0.1862, 0.0537, 1.3613]), f([0.191, 0.0265, 1.3522]), f([0.1948, -0.0002, 1.3426])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-rib4L', mode: 'shell', part: 'torso', s: f([2.6, 3.4]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.0407, 0.1631, 1.4025]), f([-0.0853, 0.1499, 1.3985]), f([-0.1274, 0.1362, 1.3926]), f([-0.1475, 0.1185, 1.3858]), f([-0.1649, 0.1001, 1.3782]), f([-0.1811, 0.0815, 1.37]), f([-0.1862, 0.0537, 1.3613]), f([-0.191, 0.0265, 1.3522]), f([-0.1948, -0.0002, 1.3426])]), r: f([0.015, 0.0141, 0.0133, 0.0124, 0.0116, 0.0107, 0.0099, 0.009]), sides: 4, group: 'Bone' }) }),
          f({ id: 'handL-talon0', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, -0.03, 0.827]), f([-0.4, -0.022, 0.795]), f([-0.406, -0.008, 0.769])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'handL-talon1', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, -0.004, 0.827]), f([-0.4, 0.004, 0.795]), f([-0.406, 0.018, 0.769])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'handL-talon2', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, 0.02, 0.827]), f([-0.4, 0.028, 0.795]), f([-0.406, 0.042, 0.769])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'handL-talon3', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, 0.044, 0.827]), f([-0.4, 0.052, 0.795]), f([-0.406, 0.066, 0.769])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'handL-bone0', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.402, -0.024, 0.907]), f([-0.404, -0.0285, 0.867]), f([-0.401, -0.03, 0.832]), f([-0.4, -0.03, 0.825])]), r: f([0.0045, 0.004, 0.0035]), sides: 4, group: 'Bone' }) }),
          f({ id: 'handL-bone1', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.402, -0.0032, 0.907]), f([-0.404, -0.0038, 0.867]), f([-0.401, -0.004, 0.832]), f([-0.4, -0.004, 0.825])]), r: f([0.0045, 0.004, 0.0035]), sides: 4, group: 'Bone' }) }),
          f({ id: 'handL-bone2', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.402, 0.016, 0.907]), f([-0.404, 0.019, 0.867]), f([-0.401, 0.02, 0.832]), f([-0.4, 0.02, 0.825])]), r: f([0.0045, 0.004, 0.0035]), sides: 4, group: 'Bone' }) }),
          f({ id: 'handL-bone3', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.402, 0.0352, 0.907]), f([-0.404, 0.0418, 0.867]), f([-0.401, 0.044, 0.832]), f([-0.4, 0.044, 0.825])]), r: f([0.0045, 0.004, 0.0035]), sides: 4, group: 'Bone' }) }),
          f({ id: 'torso-blade0', mode: 'shell', part: 'torso', s: f([3, 3.4]), t: f([1.6, 2.4]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'R', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([0.16, -0.04, 0.06]), f([0.36, -0.08, -0.05]), f([0.55, -0.1, -0.3]), f([0.68, -0.1, -0.6])]), spread: f([1]), width: 0.12, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([0, 0, 1]), group: 'Blade' }) }),
          f({ id: 'torso-blade1', mode: 'shell', part: 'torso', s: f([3, 3.4]), t: f([1.6, 2.4]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'L', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([-0.16, -0.04, 0.06]), f([-0.36, -0.08, -0.05]), f([-0.55, -0.1, -0.3]), f([-0.68, -0.1, -0.6])]), spread: f([1]), width: 0.12, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([0, 0, 1]), group: 'Blade' }) }),
          f({ id: 'torso-blade2', mode: 'shell', part: 'torso', s: f([2.6, 3]), t: f([2.6, 3.2]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'R', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([0.12, -0.1, 0.1]), f([0.24, -0.18, 0]), f([0.36, -0.22, -0.25])]), spread: f([1]), width: 0.1, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([0, 0, 1]), group: 'Blade' }) }),
          f({ id: 'torso-blade3', mode: 'shell', part: 'torso', s: f([2.6, 3]), t: f([2.6, 3.2]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'L', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([-0.12, -0.1, 0.1]), f([-0.24, -0.18, 0]), f([-0.36, -0.22, -0.25])]), spread: f([1]), width: 0.1, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([0, 0, 1]), group: 'Blade' }) }),
          f({ id: 'torso-blade4', mode: 'shell', part: 'torso', s: f([0.8, 1.2]), t: f([1.6, 2.4]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'R', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([0.12, -0.02, -0.15]), f([0.28, -0.04, -0.4]), f([0.42, -0.04, -0.7]), f([0.5, -0.03, -0.85])]), spread: f([1]), width: 0.13, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([0.2, 1, 0]), group: 'Blade' }) }),
          f({ id: 'torso-blade5', mode: 'shell', part: 'torso', s: f([0.8, 1.2]), t: f([1.6, 2.4]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'L', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([-0.12, -0.02, -0.15]), f([-0.28, -0.04, -0.4]), f([-0.42, -0.04, -0.7]), f([-0.5, -0.03, -0.85])]), spread: f([1]), width: 0.13, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([0.2, 1, 0]), group: 'Blade' }) }),
          f({ id: 'torso-blade6', mode: 'shell', part: 'torso', s: f([0.8, 1.2]), t: f([3.2, 3.8]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'R', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([0.08, -0.1, -0.2]), f([0.16, -0.22, -0.5]), f([0.2, -0.3, -0.8])]), spread: f([1]), width: 0.12, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([1, 0, 0]), group: 'Blade' }) }),
          f({ id: 'torso-blade7', mode: 'shell', part: 'torso', s: f([0.8, 1.2]), t: f([3.2, 3.8]), nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, side: 'L', group: 'Blade', signature: f({ kind: 'ribbon', k: 0, j: 1, spine: f([f([0, 0, 0]), f([-0.08, -0.1, -0.2]), f([-0.16, -0.22, -0.5]), f([-0.2, -0.3, -0.8])]), spread: f([1]), width: 0.12, thick: 0.004, cols: 5, rows: 14, taper: 0.9, tip: 'point', notch: 0.5, twist: 0, across: f([1, 0, 0]), group: 'Blade' }) }),
          f({ id: 'torso-smoke0', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.3, 0.08, 0.55]), f([-0.3, 0.0965, 0.567]), f([-0.3026, 0.113, 0.584]), f([-0.3081, 0.129, 0.601]), f([-0.3162, 0.1442, 0.618]), f([-0.3268, 0.158, 0.635]), f([-0.3396, 0.17, 0.652]), f([-0.3545, 0.1799, 0.669]), f([-0.371, 0.1874, 0.686]), f([-0.3887, 0.192, 0.703]), f([-0.4072, 0.1938, 0.72]), f([-0.4259, 0.1925, 0.737]), f([-0.4444, 0.188, 0.754]), f([-0.4621, 0.1806, 0.771]), f([-0.4785, 0.1702, 0.788]), f([-0.4932, 0.1571, 0.805]), f([-0.5057, 0.1416, 0.822]), f([-0.5157, 0.1241, 0.839]), f([-0.5227, 0.105, 0.856]), f([-0.5265, 0.0848, 0.873]), f([-0.527, 0.064, 0.89]), f([-0.524, 0.0431, 0.907]), f([-0.5176, 0.0228, 0.924]), f([-0.5079, 0.0036, 0.941]), f([-0.4951, -0.0139, 0.958]), f([-0.4794, -0.0292, 0.975]), f([-0.4612, -0.0419, 0.992]), f([-0.4409, -0.0516, 1.009]), f([-0.4192, -0.0579, 1.026]), f([-0.3965, -0.0606, 1.043]), f([-0.3734, -0.0595, 1.06]), f([-0.3506, -0.0546, 1.077]), f([-0.3287, -0.046, 1.094]), f([-0.3082, -0.0338, 1.111]), f([-0.2899, -0.0183, 1.128]), f([-0.2742, 0.0002, 1.145]), f([-0.2616, 0.0211, 1.162]), f([-0.2525, 0.0441, 1.179]), f([-0.2472, 0.0685, 1.196]), f([-0.246, 0.0936, 1.213]), f([-0.2489, 0.1188, 1.23]), f([-0.2559, 0.1434, 1.247]), f([-0.267, 0.1668, 1.264]), f([-0.2819, 0.1882, 1.281]), f([-0.3002, 0.2071, 1.298]), f([-0.3215, 0.2228, 1.315]), f([-0.3453, 0.235, 1.332]), f([-0.371, 0.2432, 1.349]), f([-0.3979, 0.2472, 1.366]), f([-0.4253, 0.2467, 1.383]), f([-0.4525, 0.2417, 1.4]), f([-0.4788, 0.2322, 1.417]), f([-0.5033, 0.2185, 1.434]), f([-0.5255, 0.2008, 1.451]), f([-0.5446, 0.1796, 1.468]), f([-0.5602, 0.1554, 1.485]), f([-0.5716, 0.1287, 1.502]), f([-0.5787, 0.1003, 1.519]), f([-0.581, 0.0709, 1.536]), f([-0.5784, 0.0413, 1.553]), f([-0.5711, 0.0123, 1.57]), f([-0.559, -0.0154, 1.587]), f([-0.5424, -0.0409, 1.604]), f([-0.5218, -0.0635, 1.621]), f([-0.4975, -0.0826, 1.638]), f([-0.4703, -0.0976, 1.655]), f([-0.4408, -0.108, 1.672]), f([-0.4097, -0.1136, 1.689]), f([-0.378, -0.114, 1.706]), f([-0.3463, -0.1091, 1.723]), f([-0.3157, -0.0992, 1.74]), f([-0.2869, -0.0842, 1.757]), f([-0.2607, -0.0646, 1.774]), f([-0.2379, -0.0409, 1.791]), f([-0.2192, -0.0136, 1.808]), f([-0.205, 0.0167, 1.825]), f([-0.1959, 0.049, 1.842]), f([-0.1922, 0.0826, 1.859]), f([-0.194, 0.1166, 1.876]), f([-0.2014, 0.1501, 1.893]), f([-0.2142, 0.1821, 1.91]), f([-0.2322, 0.2119, 1.927]), f([-0.2549, 0.2384, 1.944]), f([-0.2819, 0.2611, 1.961]), f([-0.3123, 0.2792, 1.978]), f([-0.3455, 0.2921, 1.995]), f([-0.3806, 0.2995, 2.012]), f([-0.4167, 0.3012, 2.029]), f([-0.4528, 0.2969, 2.046]), f([-0.4879, 0.2867, 2.063]), f([-0.5211, 0.2708, 2.08]), f([-0.5515, 0.2496, 2.097]), f([-0.5781, 0.2236, 2.114]), f([-0.6003, 0.1934, 2.131]), f([-0.6174, 0.1598, 2.148]), f([-0.6289, 0.1237, 2.165]), f([-0.6343, 0.0859, 2.182]), f([-0.6336, 0.0475, 2.199]), f([-0.6265, 0.0095, 2.216]), f([-0.6133, -0.027, 2.233]), f([-0.5942, -0.0611, 2.25])]), r: f([0.004, 0.0042, 0.0043, 0.0045, 0.0046, 0.0048, 0.005, 0.0051, 0.0053, 0.0055, 0.0056, 0.0058, 0.0059, 0.0061, 0.0063, 0.0064, 0.0066, 0.0067, 0.0069, 0.0071, 0.0072, 0.0074, 0.0076, 0.0077, 0.0079, 0.008, 0.0082, 0.0084, 0.0085, 0.0087, 0.0088, 0.009, 0.0092, 0.0093, 0.0095, 0.0097, 0.0098, 0.01, 0.0101, 0.0103, 0.0105, 0.0106, 0.0108, 0.0109, 0.0111, 0.0113, 0.0114, 0.0116, 0.0118, 0.0119, 0.0121, 0.0122, 0.0124, 0.0126, 0.0127, 0.0129, 0.0131, 0.0132, 0.0134, 0.0135, 0.0137, 0.0139, 0.014, 0.0142, 0.0143, 0.0145, 0.0147, 0.0148, 0.015, 0.0152, 0.0153, 0.0155, 0.0156, 0.0158, 0.016, 0.0161, 0.0163, 0.0164, 0.0166, 0.0168, 0.0169, 0.0171, 0.0173, 0.0174, 0.0176, 0.0177, 0.0179, 0.0181, 0.0182, 0.0184, 0.0185, 0.0187, 0.0189, 0.019, 0.0192, 0.0194, 0.0195, 0.0197, 0.0198, 0.02]), sides: 6, group: 'Gold' }) }),
          f({ id: 'torso-smoke1', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.4153, 0.1604, 0.75]), f([-0.4261, 0.1545, 0.7669]), f([-0.4358, 0.1466, 0.7837]), f([-0.4442, 0.137, 0.8006]), f([-0.4509, 0.1259, 0.8175]), f([-0.4557, 0.1136, 0.8344]), f([-0.4582, 0.1004, 0.8513]), f([-0.4585, 0.0867, 0.8681]), f([-0.4563, 0.0729, 0.885]), f([-0.4518, 0.0595, 0.9019]), f([-0.4448, 0.0469, 0.9187]), f([-0.4356, 0.0355, 0.9356]), f([-0.4244, 0.0258, 0.9525]), f([-0.4115, 0.018, 0.9694]), f([-0.3972, 0.0124, 0.9862]), f([-0.3819, 0.0094, 1.0031]), f([-0.3661, 0.0091, 1.02]), f([-0.3502, 0.0115, 1.0369]), f([-0.3348, 0.0167, 1.0537]), f([-0.3203, 0.0247, 1.0706]), f([-0.3072, 0.0352, 1.0875]), f([-0.2959, 0.0479, 1.1044]), f([-0.287, 0.0626, 1.1213]), f([-0.2806, 0.0789, 1.1381]), f([-0.2771, 0.0963, 1.155]), f([-0.2766, 0.1142, 1.1719]), f([-0.2793, 0.1322, 1.1887]), f([-0.2851, 0.1497, 1.2056]), f([-0.2939, 0.1661, 1.2225]), f([-0.3057, 0.1809, 1.2394]), f([-0.3199, 0.1936, 1.2563]), f([-0.3364, 0.2038, 1.2731]), f([-0.3546, 0.2111, 1.29]), f([-0.374, 0.2152, 1.3069]), f([-0.3941, 0.2159, 1.3237]), f([-0.4142, 0.2131, 1.3406]), f([-0.4337, 0.2067, 1.3575]), f([-0.4521, 0.197, 1.3744]), f([-0.4687, 0.1841, 1.3912]), f([-0.483, 0.1684, 1.4081]), f([-0.4945, 0.1502, 1.425]), f([-0.5027, 0.1301, 1.4419]), f([-0.5075, 0.1086, 1.4588]), f([-0.5084, 0.0865, 1.4756]), f([-0.5055, 0.0642, 1.4925]), f([-0.4987, 0.0426, 1.5094]), f([-0.4882, 0.0222, 1.5263]), f([-0.4742, 0.0038, 1.5431]), f([-0.457, -0.0121, 1.56]), f([-0.4371, -0.0249, 1.5769]), f([-0.4152, -0.0342, 1.5938]), f([-0.3917, -0.0396, 1.6106]), f([-0.3674, -0.0409, 1.6275]), f([-0.343, -0.038, 1.6444]), f([-0.3192, -0.0308, 1.6613]), f([-0.2968, -0.0195, 1.6781]), f([-0.2766, -0.0044, 1.695]), f([-0.259, 0.0141, 1.7119]), f([-0.2448, 0.0356, 1.7288]), f([-0.2344, 0.0594, 1.7456]), f([-0.2282, 0.0849, 1.7625]), f([-0.2265, 0.1113, 1.7794]), f([-0.2294, 0.1379, 1.7963]), f([-0.2369, 0.1638, 1.8131]), f([-0.2489, 0.1882, 1.83]), f([-0.265, 0.2104, 1.8469]), f([-0.2849, 0.2296, 1.8638]), f([-0.308, 0.2452, 1.8806]), f([-0.3336, 0.2568, 1.8975]), f([-0.3611, 0.2638, 1.9144]), f([-0.3896, 0.266, 1.9313]), f([-0.4183, 0.2632, 1.9481]), f([-0.4464, 0.2554, 1.965]), f([-0.4728, 0.2429, 1.9819]), f([-0.497, 0.2258, 1.9988]), f([-0.5179, 0.2046, 2.0156]), f([-0.5351, 0.18, 2.0325]), f([-0.5478, 0.1525, 2.0494]), f([-0.5557, 0.1231, 2.0663]), f([-0.5585, 0.0925, 2.0831]), f([-0.5559, 0.0616, 2.1])]), r: f([0.003, 0.0031, 0.0033, 0.0034, 0.0036, 0.0037, 0.0038, 0.004, 0.0041, 0.0043, 0.0044, 0.0045, 0.0047, 0.0048, 0.0049, 0.0051, 0.0052, 0.0054, 0.0055, 0.0056, 0.0058, 0.0059, 0.0061, 0.0062, 0.0063, 0.0065, 0.0066, 0.0068, 0.0069, 0.007, 0.0072, 0.0073, 0.0075, 0.0076, 0.0077, 0.0079, 0.008, 0.0082, 0.0083, 0.0084, 0.0086, 0.0087, 0.0088, 0.009, 0.0091, 0.0093, 0.0094, 0.0095, 0.0097, 0.0098, 0.01, 0.0101, 0.0102, 0.0104, 0.0105, 0.0107, 0.0108, 0.0109, 0.0111, 0.0112, 0.0114, 0.0115, 0.0116, 0.0118, 0.0119, 0.0121, 0.0122, 0.0123, 0.0125, 0.0126, 0.0127, 0.0129, 0.013, 0.0132, 0.0133, 0.0134, 0.0136, 0.0137, 0.0139, 0.014]), sides: 6, group: 'Gold' }) }),
          f({ id: 'torso-smoke2', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.4445, 0.0164, 1]), f([-0.4377, 0.0117, 1.0186]), f([-0.4299, 0.0081, 1.0371]), f([-0.4215, 0.0057, 1.0557]), f([-0.4126, 0.0048, 1.0743]), f([-0.4034, 0.0053, 1.0929]), f([-0.3942, 0.0074, 1.1114]), f([-0.3852, 0.0111, 1.13]), f([-0.3768, 0.0163, 1.1486]), f([-0.3692, 0.023, 1.1671]), f([-0.3626, 0.031, 1.1857]), f([-0.3573, 0.0402, 1.2043]), f([-0.3536, 0.0503, 1.2229]), f([-0.3514, 0.0612, 1.2414]), f([-0.3511, 0.0724, 1.26]), f([-0.3527, 0.0838, 1.2786]), f([-0.3561, 0.0951, 1.2971]), f([-0.3615, 0.1057, 1.3157]), f([-0.3686, 0.1156, 1.3343]), f([-0.3775, 0.1243, 1.3529]), f([-0.3878, 0.1317, 1.3714]), f([-0.3994, 0.1373, 1.39]), f([-0.4119, 0.141, 1.4086]), f([-0.4251, 0.1427, 1.4271]), f([-0.4387, 0.1422, 1.4457]), f([-0.4522, 0.1394, 1.4643]), f([-0.4653, 0.1344, 1.4829]), f([-0.4776, 0.1273, 1.5014]), f([-0.4888, 0.118, 1.52]), f([-0.4985, 0.107, 1.5386]), f([-0.5063, 0.0942, 1.5571]), f([-0.5121, 0.0802, 1.5757]), f([-0.5156, 0.0652, 1.5943]), f([-0.5166, 0.0496, 1.6129]), f([-0.515, 0.0338, 1.6314]), f([-0.5109, 0.0183, 1.65]), f([-0.5042, 0.0034, 1.6686]), f([-0.495, -0.0104, 1.6871]), f([-0.4836, -0.0226, 1.7057]), f([-0.4702, -0.0331, 1.7243]), f([-0.455, -0.0413, 1.7429]), f([-0.4385, -0.047, 1.7614]), f([-0.4211, -0.05, 1.78]), f([-0.4031, -0.0501, 1.7986]), f([-0.3852, -0.0474, 1.8171]), f([-0.3677, -0.0416, 1.8357]), f([-0.3512, -0.0331, 1.8543]), f([-0.3361, -0.0218, 1.8729]), f([-0.3229, -0.008, 1.8914]), f([-0.3119, 0.0079, 1.91]), f([-0.3036, 0.0255, 1.9286]), f([-0.2981, 0.0445, 1.9471]), f([-0.2958, 0.0644, 1.9657]), f([-0.2967, 0.0846, 1.9843]), f([-0.3009, 0.1046, 2.0029]), f([-0.3084, 0.1239, 2.0214]), f([-0.319, 0.1419, 2.04]), f([-0.3326, 0.1581, 2.0586]), f([-0.3487, 0.1721, 2.0771]), f([-0.3671, 0.1834, 2.0957]), f([-0.3873, 0.1917, 2.1143]), f([-0.4088, 0.1967, 2.1329]), f([-0.4311, 0.1981, 2.1514]), f([-0.4535, 0.1959, 2.17]), f([-0.4755, 0.1901, 2.1886]), f([-0.4965, 0.1807, 2.2071]), f([-0.5158, 0.1679, 2.2257]), f([-0.533, 0.152, 2.2443]), f([-0.5476, 0.1333, 2.2629]), f([-0.5591, 0.1123, 2.2814]), f([-0.5671, 0.0895, 2.3])]), r: f([0.003, 0.0031, 0.0033, 0.0034, 0.0035, 0.0037, 0.0038, 0.0039, 0.004, 0.0042, 0.0043, 0.0044, 0.0046, 0.0047, 0.0048, 0.005, 0.0051, 0.0052, 0.0053, 0.0055, 0.0056, 0.0057, 0.0059, 0.006, 0.0061, 0.0063, 0.0064, 0.0065, 0.0067, 0.0068, 0.0069, 0.007, 0.0072, 0.0073, 0.0074, 0.0076, 0.0077, 0.0078, 0.008, 0.0081, 0.0082, 0.0083, 0.0085, 0.0086, 0.0087, 0.0089, 0.009, 0.0091, 0.0093, 0.0094, 0.0095, 0.0097, 0.0098, 0.0099, 0.01, 0.0102, 0.0103, 0.0104, 0.0106, 0.0107, 0.0108, 0.011, 0.0111, 0.0112, 0.0113, 0.0115, 0.0116, 0.0117, 0.0119, 0.012]), sides: 6, group: 'Gold' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'nekros-shadow', dials: f({ stylize: 0.6, fit: 0.4, coverage: 1, ornament: 1 }), language: f({ top: f({ family: 'woven', sleeve: 'long', hem: 'hip' }), bottom: f({ family: 'woven', leg: 'long', cut: 'straight' }), feet: 'shoes', tuck: true, focal: 'belt' }), pieces: f([f({ kind: 'wizardRobe', material: 'silk' })]), tones: f({ Top: '#1e1824', Bottom: '#1e1824', Shoes: '#0a080a', OutfitBase: '#1e1824', OutfitSecond: '#09080b', OutfitTrim: '#2a2232', OutfitAccent: '#2a2232', Leather: '#0e0c10', Buckle: '#c9a64a' }) }) }),
      palette: f({ Skin: '#08070a', Bone: '#d6cfbc', BoneBrow: '#d8d0bc', BoneCheek: '#a49e90', BoneNose: '#c2b58e', BoneJaw: '#8f8674', BoneTeeth: '#b4aa92', Seam: '#0a0806', Socket: '#050406', Shadow: '#030203', Blade: '#070609', Gold: '#d9a83a', Ember: '#c88a1e', Plate: '#cdc4ae', Iron: '#4a4438', Rivet: '#8a8070', Trim: '#b8ad94', Accent: '#b8ad94' }) }) }),
  // THE SEVENTH: Steelhead, the most capable duelist of the nine, at the frost hold's high court: a man of segmented steel,
  // his head a tall dome of banded plates with a slit to see by, his body the same bands; a black fur cloak heavy on his
  // shoulders, the beast it was skinned from still glaring amber out of the pelt; a katana. He fights as the swordsman
  // does: still, then gone. His draw is the same stance whether the blade comes at once or a beat later, the air opens
  // where the knight stands, and he is past the knight before the knight has moved. He teaches THE READ (Hildr's, the
  // duel's): watch the hand on the hilt and not the blade, hold the roll for the draw, close in when the blade is out
  steelhead: f({ order: 7, name: 'Steelhead', title: 'the Seventh Praetor', arena: 'frost-hold', class: 'stalker', tier: 1.15,
    reads: 'a duelist of segmented steel: a tall dome of banded plates for a head with a slit to see by, a body of the same bands, a black fur cloak with the beast\'s amber eyes still in the pelt, a katana',
    habit: 'the read: watch the hand on the hilt, hold the roll for the draw, close in when the blade is out',
    look: f({ tell: '#dfe8ec', hazard: '#7ab4d8' }),
    moves: f({
      'cold-draw': f({ pattern: 'scythe', says: 'sets his hand on the hilt and sinks into his stance', tune: f({ reach: 3.2 }) }),
      // (the same stance held: the blade leaves the scabbard half a second after the eye expects it, Caillus's held hew drawn faster)
      'still-draw': f({ pattern: 'scythe', says: 'sets his hand on the hilt and sinks into his stance, and is still', tune: f({ reach: 3.2, at: 0.5 }) }),
      'frost-step': f({ pattern: 'charge', says: 'sheathes the blade and leans; the lane he will cut through you lights' }),
      'riven-air': f({ pattern: 'lances', says: 'draws and sheathes too fast to see; the air opens where you stand, cut after cut' }),
      'steel-sleet': f({ pattern: 'fan', says: 'flicks the blade out level; a fan of steel shards leaves its edge' }),
      'white-silence': f({ pattern: 'rain', says: 'sheathes the blade slowly; the whole court is marked with the cuts to come' }),
    }),
    phases: f([
      f({ moves: f({ 'cold-draw': 3, 'still-draw': 1, 'frost-step': 2 }), tempo: 2 }),
      f({ below: 0.66, moves: f({ 'cold-draw': 2, 'still-draw': 2, 'frost-step': 2, 'riven-air': 2, 'steel-sleet': 1 }), tempo: 1.7 }),
      f({ below: 0.33, moves: f({ 'cold-draw': 2, 'still-draw': 2, 'frost-step': 2, 'riven-air': 2, 'steel-sleet': 2, 'white-silence': 1 }), tempo: 1.4, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Steelhead, the Seventh Praetor', phases: f(['The blade is already drawn', 'Silence']) }),
    finish: f({
      materials: f({ age: 'new', Helm: f({ metal: 'steel', finish: 'polished' }), Plate: false, Stripe: false, Trim: f({ metal: 'steel', finish: 'polished' }), Rivet: f({ metal: 'steel', finish: 'polished' }), Iron: f({ metal: 'steel', finish: 'blasted' }) }),
      bake: f({ finish: f({ Helm: 'metal', Plate: 'metal', Stripe: 'metal', Trim: 'metal', Iron: 'metal', Fur: f({ sky: f([f([-1, 0.6]), f([0, 0.9]), f([1, 1.2])]), occlusion: 0.9, edge: 0.6, height: 0.1, rise: 0.4, tint: f([1, 1, 1]) }), FurPale: f({ sky: f([f([-1, 0.62]), f([0, 0.9]), f([1, 1.12])]), occlusion: 0.85, edge: 0.45, height: 0.05, rise: 0.35, tint: f([1, 0.96, 0.9]) }) }), strength: 1 }),
      rim: f([0.85, 0.93, 1, 0.85, 2]) }),
    vanish: f({ die: 'dismantle', sever: 'all', linger: 3 }),
    // (his walk a duelist's: lighter and quicker on a narrower base, the knees soft, upright)
    walk: f({ stepWidth: 0.24, stanceKnee: 22, swingLift: 40, lean: 0.1, tilt: 8, seconds: 1.2 }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Steelhead', cast: f({ pole: 'male', build: 'heroic' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.08, shoulders: 1.06, waist: 0.9, depth: 0.95, upperArm: 0.98, forearm: 0.98, thigh: 0.98, calf: 0.98, neck: 1.05, legs: 1.05 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0 }), hinge: 0, stance: 1.5, shR: f({ yaw: 0, pitch: 15, roll: 10 }), elbowR: 20, wristR: f({ deviation: -30 }), head: f({ pitch: -3 }) })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'spaulder', focalSide: 'R' }), without: f(['pauldron', 'tasset', 'gauntlet', 'gorget']), dials: f({ stylize: 0.4, mass: 0.95, ornament: 1 }),
        theme: f({ dials: f({ stylize: 0.4, mass: 0.95, ornament: 1 }), secondary: f({ motif: 'ribs', group: 'Iron', count: 7 }), edge: f([f({ motif: 'rim', group: 'Iron', on: f(['plates']) })]), tones: f({ Plate: '#a2b597', Iron: '#3c423f', Trim: '#c8cfc6', Rivet: '#d8ddd6', Accent: '#4c5450', Leather: '#161414', Glow: '#f0a830', Seam: '#1a1d1c', Visor: '#0a0b0c', Fur: '#201c19', FurPale: '#c4bcaa', Helm: '#c9cec6', Stripe: '#86a07a' }), emissive: f(['Glow']) }),
        with: f([
          f({ id: 'cranium-capsule', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Helm', signature: f({ kind: 'polyline', pts: f([f([0, 0.012, 1.743]), f([0, 0.012, 1.763]), f([0, 0.012, 1.798]), f([0, 0.012, 1.858]), f([0, 0.012, 1.938]), f([0, 0.012, 2.018]), f([0, 0.012, 2.078]), f([0, 0.012, 2.128]), f([0, 0.012, 2.158]), f([0, 0.012, 2.171])]), r: f([0.078, 0.103, 0.114, 0.12, 0.136, 0.142, 0.135, 0.11, 0.062]), sides: 16, group: 'Helm' }) }),
          f({ id: 'cranium-seam0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Seam', signature: f({ kind: 'polyline', pts: f([f([0, 0.13, 1.818]), f([0.0305, 0.126, 1.818]), f([0.059, 0.1142, 1.818]), f([0.0834, 0.0954, 1.818]), f([0.1022, 0.071, 1.818]), f([0.114, 0.0425, 1.818]), f([0.118, 0.012, 1.818]), f([0.114, -0.0185, 1.818]), f([0.1022, -0.047, 1.818]), f([0.0834, -0.0714, 1.818]), f([0.059, -0.0902, 1.818]), f([0.0305, -0.102, 1.818]), f([0, -0.106, 1.818]), f([-0.0305, -0.102, 1.818]), f([-0.059, -0.0902, 1.818]), f([-0.0834, -0.0714, 1.818]), f([-0.1022, -0.047, 1.818]), f([-0.114, -0.0185, 1.818]), f([-0.118, 0.012, 1.818]), f([-0.114, 0.0425, 1.818]), f([-0.1022, 0.071, 1.818]), f([-0.0834, 0.0954, 1.818]), f([-0.059, 0.1142, 1.818]), f([-0.0305, 0.126, 1.818]), f([-0, 0.13, 1.818]), f([0.0305, 0.126, 1.818])]), r: f([0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055]), sides: 4, group: 'Seam' }) }),
          f({ id: 'cranium-seam1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Seam', signature: f({ kind: 'polyline', pts: f([f([0, 0.146, 1.918]), f([0.0347, 0.1414, 1.918]), f([0.067, 0.128, 1.918]), f([0.0948, 0.1068, 1.918]), f([0.116, 0.079, 1.918]), f([0.1294, 0.0467, 1.918]), f([0.134, 0.012, 1.918]), f([0.1294, -0.0227, 1.918]), f([0.116, -0.055, 1.918]), f([0.0948, -0.0828, 1.918]), f([0.067, -0.104, 1.918]), f([0.0347, -0.1174, 1.918]), f([0, -0.122, 1.918]), f([-0.0347, -0.1174, 1.918]), f([-0.067, -0.104, 1.918]), f([-0.0948, -0.0828, 1.918]), f([-0.116, -0.055, 1.918]), f([-0.1294, -0.0227, 1.918]), f([-0.134, 0.012, 1.918]), f([-0.1294, 0.0467, 1.918]), f([-0.116, 0.079, 1.918]), f([-0.0948, 0.1068, 1.918]), f([-0.067, 0.128, 1.918]), f([-0.0347, 0.1414, 1.918]), f([-0, 0.146, 1.918]), f([0.0347, 0.1414, 1.918])]), r: f([0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055]), sides: 4, group: 'Seam' }) }),
          f({ id: 'cranium-seam2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Seam', signature: f({ kind: 'polyline', pts: f([f([0, 0.1538, 1.988]), f([0.0367, 0.1489, 1.988]), f([0.0709, 0.1348, 1.988]), f([0.1002, 0.1122, 1.988]), f([0.1228, 0.0829, 1.988]), f([0.1369, 0.0487, 1.988]), f([0.1418, 0.012, 1.988]), f([0.1369, -0.0247, 1.988]), f([0.1228, -0.0589, 1.988]), f([0.1002, -0.0882, 1.988]), f([0.0709, -0.1108, 1.988]), f([0.0367, -0.1249, 1.988]), f([0, -0.1298, 1.988]), f([-0.0367, -0.1249, 1.988]), f([-0.0709, -0.1108, 1.988]), f([-0.1002, -0.0882, 1.988]), f([-0.1228, -0.0589, 1.988]), f([-0.1369, -0.0247, 1.988]), f([-0.1418, 0.012, 1.988]), f([-0.1369, 0.0487, 1.988]), f([-0.1228, 0.0829, 1.988]), f([-0.1002, 0.1122, 1.988]), f([-0.0709, 0.1348, 1.988]), f([-0.0367, 0.1489, 1.988]), f([-0, 0.1538, 1.988]), f([0.0367, 0.1489, 1.988])]), r: f([0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055]), sides: 4, group: 'Seam' }) }),
          f({ id: 'cranium-seam3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Seam', signature: f({ kind: 'polyline', pts: f([f([0, 0.1525, 2.048]), f([0.0364, 0.1477, 2.048]), f([0.0702, 0.1337, 2.048]), f([0.0993, 0.1113, 2.048]), f([0.1217, 0.0823, 2.048]), f([0.1357, 0.0484, 2.048]), f([0.1405, 0.012, 2.048]), f([0.1357, -0.0244, 2.048]), f([0.1217, -0.0582, 2.048]), f([0.0993, -0.0873, 2.048]), f([0.0702, -0.1097, 2.048]), f([0.0364, -0.1237, 2.048]), f([0, -0.1285, 2.048]), f([-0.0364, -0.1237, 2.048]), f([-0.0702, -0.1097, 2.048]), f([-0.0993, -0.0873, 2.048]), f([-0.1217, -0.0583, 2.048]), f([-0.1357, -0.0244, 2.048]), f([-0.1405, 0.012, 2.048]), f([-0.1357, 0.0484, 2.048]), f([-0.1217, 0.0823, 2.048]), f([-0.0993, 0.1113, 2.048]), f([-0.0703, 0.1337, 2.048]), f([-0.0364, 0.1477, 2.048]), f([-0, 0.1525, 2.048]), f([0.0364, 0.1477, 2.048])]), r: f([0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055]), sides: 4, group: 'Seam' }) }),
          f({ id: 'cranium-seam4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Seam', signature: f({ kind: 'polyline', pts: f([f([0, 0.139, 2.098]), f([0.0329, 0.1347, 2.098]), f([0.0635, 0.122, 2.098]), f([0.0898, 0.1018, 2.098]), f([0.11, 0.0755, 2.098]), f([0.1227, 0.0449, 2.098]), f([0.127, 0.012, 2.098]), f([0.1227, -0.0209, 2.098]), f([0.11, -0.0515, 2.098]), f([0.0898, -0.0778, 2.098]), f([0.0635, -0.098, 2.098]), f([0.0329, -0.1107, 2.098]), f([0, -0.115, 2.098]), f([-0.0329, -0.1107, 2.098]), f([-0.0635, -0.098, 2.098]), f([-0.0898, -0.0778, 2.098]), f([-0.11, -0.0515, 2.098]), f([-0.1227, -0.0209, 2.098]), f([-0.127, 0.012, 2.098]), f([-0.1227, 0.0449, 2.098]), f([-0.11, 0.0755, 2.098]), f([-0.0898, 0.1018, 2.098]), f([-0.0635, 0.122, 2.098]), f([-0.0329, 0.1347, 2.098]), f([-0, 0.139, 2.098]), f([0.0329, 0.1347, 2.098])]), r: f([0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055, 0.0055]), sides: 4, group: 'Seam' }) }),
          f({ id: 'cranium-visor', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Visor', signature: f({ kind: 'polyline', pts: f([f([-0.1193, 0.0554, 1.878]), f([-0.11, 0.0755, 1.878]), f([-0.0973, 0.0936, 1.878]), f([-0.0816, 0.1093, 1.878]), f([-0.0635, 0.122, 1.878]), f([-0.0434, 0.1313, 1.878]), f([-0.0221, 0.1371, 1.878]), f([0, 0.139, 1.878]), f([0.0221, 0.1371, 1.878]), f([0.0434, 0.1313, 1.878]), f([0.0635, 0.122, 1.878]), f([0.0816, 0.1093, 1.878]), f([0.0973, 0.0936, 1.878]), f([0.11, 0.0755, 1.878]), f([0.1193, 0.0554, 1.878])]), r: f([0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019, 0.019]), sides: 4, group: 'Visor' }) }),
          f({ id: 'cranium-stripe', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Stripe', signature: f({ kind: 'polyline', pts: f([f([0, 0.078, 2.158]), f([0, 0.126, 2.128]), f([0, 0.151, 2.078]), f([0, 0.158, 2.018]), f([0, 0.1535, 1.958]), f([0, 0.146, 1.908])]), r: f([0.018, 0.018, 0.018, 0.018, 0.018]), sides: 4, group: 'Stripe' }) }),
          f({ id: 'torso-fur0', mode: 'shell', part: 'torso', over: f([]), s: f([3.2, 3.5]), t: 'wrap', nt: 16, ns: 1, mugen: 0.025, thick: 0.002, rad: 0.06, ghost: true, stack: false, group: 'Fur', signature: f({ kind: 'fur', r: 0.06, tufts: 26, j: -1, group: 'Fur' }) }),
          f({ id: 'torso-fur1', mode: 'shell', part: 'torso', over: f([]), s: f([2.85, 3.1]), t: 'wrap', nt: 16, ns: 1, mugen: 0.03, thick: 0.002, rad: 0.06, ghost: true, stack: false, group: 'Fur', signature: f({ kind: 'fur', r: 0.055, tufts: 24, j: -1, group: 'Fur' }) }),
          f({ id: 'upperArmR-fur2', mode: 'shell', part: 'upperArmR', over: f([]), s: f([0.05, 0.4]), t: 'wrap', nt: 16, ns: 1, mugen: 0.02, thick: 0.002, rad: 0.06, ghost: true, stack: false, group: 'FurPale', signature: f({ kind: 'fur', r: 0.05, tufts: 14, j: 0, group: 'FurPale' }) }),
          f({ id: 'upperArmL-fur3', mode: 'shell', part: 'upperArmL', over: f([]), s: f([0.05, 0.4]), t: 'wrap', nt: 16, ns: 1, mugen: 0.02, thick: 0.002, rad: 0.06, ghost: true, stack: false, group: 'FurPale', signature: f({ kind: 'fur', r: 0.05, tufts: 14, j: 0, group: 'FurPale' }) }),
          f({ id: 'torso-eye0', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Glow', signature: f({ kind: 'disc', c: f([0.19, 0.178, 1.628]), n: f([0.35, 1, 0.3]), r: 0.024, h: 0.008, m: 12, rim: 0.55, group: 'Glow' }) }),
          f({ id: 'torso-eyeRing0', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Fur', signature: f({ kind: 'disc', c: f([0.19, 0.174, 1.628]), n: f([0.35, 1, 0.3]), r: 0.0384, h: 0.006, m: 12, rim: 0.55, group: 'Fur' }) }),
          f({ id: 'torso-eye1', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Glow', signature: f({ kind: 'disc', c: f([-0.19, 0.178, 1.628]), n: f([-0.35, 1, 0.3]), r: 0.024, h: 0.008, m: 12, rim: 0.55, group: 'Glow' }) }),
          f({ id: 'torso-eyeRing1', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Fur', signature: f({ kind: 'disc', c: f([-0.19, 0.174, 1.628]), n: f([-0.35, 1, 0.3]), r: 0.0384, h: 0.006, m: 12, rim: 0.55, group: 'Fur' }) }),
          f({ id: 'torso-brow0', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Fur', signature: f({ kind: 'polyline', pts: f([f([0.15, 0.17, 1.652]), f([0.1925, 0.17, 1.666]), f([0.235, 0.15, 1.668])]), r: f([0.02, 0.014]), sides: 4, group: 'Fur' }) }),
          f({ id: 'torso-brow1', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Fur', signature: f({ kind: 'polyline', pts: f([f([-0.15, 0.17, 1.652]), f([-0.1925, 0.17, 1.666]), f([-0.235, 0.15, 1.668])]), r: f([0.02, 0.014]), sides: 4, group: 'Fur' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'steelhead-pelt', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 0 }), language: f({ top: false, bottom: false, focal: 'collar' }), pieces: f([f({ kind: 'cloak', hang: 'hips', arms: false, hem: 'knee', wrap: 0.45, material: 'fur', colour: '#161412', torn: 0.35, tongues: 11 }), f({ kind: 'mantle', material: 'fur', colour: '#1a1816', drop: 0.3 })]), tones: f({ OutfitSecond: '#121110', OutfitAccent: '#1a1816', OutfitTrim: '#3a3632' }) }) }),
      palette: f({ Skin: '#14161a', Plate: '#a2b597', Iron: '#3c423f', Trim: '#c8cfc6', Rivet: '#d8ddd6', Accent: '#4c5450', Leather: '#161414', Glow: '#f0a830', Seam: '#1a1d1c', Visor: '#0a0b0c', Fur: '#201c19', FurPale: '#c4bcaa', Helm: '#c9cec6', Stripe: '#86a07a' }),
      gear: f({ right: f({ item: 'sword', style: f({ id: 'steelhead', dials: f({ stylize: 0.1, mass: 0.9, focus: 'guard', ornament: 0 }), lean: f({ W: 0.8, span: 0.5, grip: 1.35, pommel: 0.7 }), language: f({ blade: 'sabre', guard: 'disc', pommel: 'cap', grip: 'cord' }), edge: f({ fuller: 0, bevel: 0.35, single: true }), roles: f({ blade: f({ metal: 'steel', finish: 'polished' }), fittings: f(['matte', '#2a2e2c']), accent: f(['matte', '#a2b597']), wrap: f(['matte', '#141414']) }) }) }) }) }) }),
  // THE EIGHTH: Morguis, the reaper of the dead marsh, in its drowned abbey's chapter house: a towering shape all hood
  // and black robe, the hood's edge banded grey, nothing in it but two amber eyes; spikes along one shoulder, a grey
  // breast under the robe; a great scythe. He is slow and lumbering, every swing a long reap, and he calls the dead: the
  // barrow-wights rise round him two at a time and fall when he falls. He teaches THE CALLER: the dead are his shield and
  // his clock, so cut a way to him, never stand and fight what he calls
  morguis: f({ order: 8, name: 'Morguis', title: 'the Eighth Praetor', arena: 'drowned-abbey', class: 'summoner', tier: 1.45,
    summons: f({ foe: 'wight', count: 4, bound: true }),
    reads: 'a towering reaper: a deep black hood banded grey at its edge, nothing in it but two amber eyes, a black robe to the floor, spikes along one shoulder, a great scythe',
    habit: 'the caller: cut a way to him through the dead he calls; they fall when he falls',
    look: f({ tell: '#d9b44a', hazard: '#5a8a6a' }),
    moves: f({
      reap: f({ pattern: 'sweep', says: 'draws the scythe back behind him; the arc it will reap is marked', tune: f({ reach: 6 }) }),
      harvest: f({ pattern: 'scythe', says: 'lifts the scythe across his body, its blade at your chest' }),
      'drowned-hands': f({ pattern: 'grid', says: 'plants the scythe\'s heel; the black water round him stirs where the drowned will reach up' }),
      knell: f({ pattern: 'toll', says: 'swings the scythe back over his hood; the air tolls before it falls' }),
      'grave-wheel': f({ pattern: 'ring', says: 'turns the scythe round him in both hands; the floor round him cracks' }),
    }),
    phases: f([
      f({ moves: f({ reap: 3, harvest: 2 }), tempo: 3.4 }),
      f({ below: 0.66, moves: f({ reap: 2, harvest: 2, 'drowned-hands': 2, knell: 1 }), tempo: 3 }),
      f({ below: 0.33, moves: f({ reap: 2, harvest: 2, 'drowned-hands': 2, knell: 2, 'grave-wheel': 2 }), tempo: 2.5, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Morguis, the Eighth Praetor', phases: f(['The drowned answer', 'All is harvest']) }),
    finish: f({
      materials: f({ age: 'old', Plate: false, Spike: f({ metal: 'steel', finish: 'mill' }), Edge: false, Trim: false, Accent: false, Rivet: f({ metal: 'steel', finish: 'blasted' }), Iron: f({ metal: 'steel', finish: 'mill' }) }),
      bake: f({ finish: f({ Hood: 'cloth', Edge: 'cloth', Plate: 'metal', Spike: 'metal' }), strength: 1 }),
      rim: f([0.6, 0.9, 0.62, 0.9, 1.8]) }),
    vanish: f({ is: 'sink', die: 'fall', linger: 2.5 }),
    // (his walk the slowest: a lumbering drag, wide and low, the body hung forward over it)
    walk: f({ stepWidth: 0.4, stanceKnee: 34, strideLength: 0.36, lean: 0.28, tilt: 20, seconds: 2 }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Morguis', cast: f({ pole: 'male', build: 'brute' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.1, shoulders: 1.25, depth: 1.15, waist: 1.15, upperArm: 1.2, forearm: 1.15, thigh: 1.15, calf: 1.1, neck: 0.9 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0.3 }), hinge: 10, crouch: 0.06, stance: 1.6, head: f({ pitch: 10 }), shR: f({ yaw: 0, pitch: 45, roll: -30 }), elbowR: 45, wristR: f({ deviation: 30, twist: 50 }) })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'L' }), without: f(['pauldron', 'rerebrace', 'couter', 'vambrace', 'gauntlet', 'gorget', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.45, mass: 1, ornament: 0 }),
        theme: f({ dials: f({ stylize: 0.45, mass: 1, ornament: 0 }), tones: f({ Plate: '#7e807c', Iron: '#2a2a2a', Trim: '#8a8a86', Rivet: '#a6a6a0', Accent: '#2a2a2a', Leather: '#141214', Socket: '#050505', Glow: '#e0a830', Edge: '#8a8a86', Spike: '#8a8a86', Void: '#030303', Hood: '#121112' }), emissive: f(['Glow']), helm: f({ n: 2.8, pad: 0.016, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', group: 'Socket' }) }),
        with: f([
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Socket', rigid: true, stack: false, signature: f({ kind: 'helm', n: 2.8, pad: 0.016, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', group: 'Socket' }) }),
          f({ id: 'cranium-peak', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Hood', signature: f({ kind: 'polyline', pts: f([f([0, -0.02, 1.688]), f([0, -0.05, 1.808]), f([0, -0.09, 1.918]), f([0, -0.13, 1.988]), f([0, -0.16, 2.028])]), r: f([0.15, 0.12, 0.075, 0.035]), sides: 8, group: 'Hood' }) }),
          f({ id: 'cranium-edge', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Edge', signature: f({ kind: 'polyline', pts: f([f([0.15, 0.19, 1.488]), f([0.15, 0.195, 1.588]), f([0.13, 0.175, 1.678]), f([0.095, 0.145, 1.74]), f([0.05, 0.11, 1.775]), f([0, 0.095, 1.79]), f([-0.05, 0.11, 1.775]), f([-0.095, 0.145, 1.74]), f([-0.13, 0.175, 1.678]), f([-0.15, 0.195, 1.588]), f([-0.15, 0.19, 1.488])]), r: f([0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014]), sides: 5, group: 'Edge' }) }),
          f({ id: 'torso-spike0', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Spike', signature: f({ kind: 'polyline', pts: f([f([-0.3, 0.02, 1.508]), f([-0.36, 0.03, 1.578]), f([-0.42, 0.04, 1.648])]), r: f([0.028, 0.0126]), sides: 5, group: 'Spike' }) }),
          f({ id: 'torso-spike1', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Spike', signature: f({ kind: 'polyline', pts: f([f([-0.36, 0, 1.408]), f([-0.43, 0.01, 1.458]), f([-0.5, 0.02, 1.508])]), r: f([0.026, 0.0117]), sides: 5, group: 'Spike' }) }),
          f({ id: 'torso-spike2', mode: 'shell', part: 'torso', s: f([2.5, 3.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Spike', signature: f({ kind: 'polyline', pts: f([f([-0.4, -0.02, 1.288]), f([-0.47, -0.01, 1.318]), f([-0.54, 0, 1.348])]), r: f([0.024, 0.0108]), sides: 5, group: 'Spike' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'morguis-shroud', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 1 }), language: f({ top: false, bottom: false, focal: 'collar' }), pieces: f([f({ kind: 'wizardRobe', material: 'wool', colour: '#121112', trim: f({ hem: 'binding' }) }), f({ kind: 'cloak', hang: 'hips', arms: false, hem: 'ankle', wrap: 0.7, flare: 0.3, material: 'wool', colour: '#121112', lining: '#8a8a86', torn: 0.25, tongues: 9, hood: f({ worn: 'up', point: 'long', depth: 'deep' }) })]), tones: f({ OutfitBase: '#121112', OutfitSecond: '#0c0b0c', OutfitAccent: '#141214', OutfitTrim: '#8a8a86' }) }) }),
      palette: f({ Skin: '#0a0a0a', Top: '#121112', Bottom: '#121112', Shoes: '#0c0b0c', Plate: '#7e807c', Iron: '#2a2a2a', Trim: '#8a8a86', Rivet: '#a6a6a0', Accent: '#2a2a2a', Leather: '#141214', Socket: '#050505', Glow: '#e0a830', Edge: '#8a8a86', Spike: '#8a8a86', Void: '#030303', Hood: '#121112' }),
      gear: f({ right: f({ item: 'staff', style: f({ id: 'morguis', dials: f({ stylize: 0.15, mass: 1.6, focus: 'head', ornament: 0 }), lean: f({ W: 0.95 }), language: f({ blade: 'broad', guard: 'bar', pommel: 'cap', grip: 'cord', staff: f({ head: 'plain', focus: 'head', shaft: f(['matte', '#1a1818']) }) }), edge: f({ fuller: 0.2, bevel: 0.6, barbs: 3 }), roles: f({ blade: f({ metal: 'steel', finish: 'mill' }), fittings: f(['matte', '#6e6e6a']), accent: f(['matte', '#8a8a86']), wrap: f(['matte', '#141214']) }) }), parts: f({ hilt: 'long', end: 'scythe', hiltLength: 80, shaft: f(['matte', '#1a1818']) }) }) }) }) }),
});
export const PRAETOR_IDS = f(Object.keys(PRAETORS));

const copy = (v) => JSON.parse(JSON.stringify(v));
const rowOf = (id) => { const P = PRAETORS[id]; if (!P) throw new Error(`gameworld: no Ebon Praetor '${id}' (${PRAETOR_IDS.join(', ')})`); return P; };

/** the director's boss words (boss/bosses.js): its moves and its phases, its name and its title */
export function praetorBoss(id) {
  const P = rowOf(id);
  return { name: P.name, title: P.title, reads: P.reads, look: { ...P.look }, moves: copy(P.moves), phases: copy(P.phases) };
}
/** its bestiary entry (gameworld/foes.js): its class at the boss's rank; a stand-in's skin (a knight of the dead) until
 *  its figure is minted from its words; a summoner's `summons` (what it calls, another entry of the cast) */
export const praetorEntry = (id) => { const P = rowOf(id); return { class: P.class, rank: 'boss', skin: { people: 'revenant' }, ...(P.summons ? { summons: copy(P.summons) } : {}), ...(P.states ? { states: copy(P.states) } : {}), ...(P.vanish ? { vanish: copy(P.vanish) } : {}) }; };
/** its FINISH's door words (its row's `finish`: the hero door's `bake`, painted light per group, and `rim`, its rim
 *  light), passed beside its figure's words where the run mints it; none, nothing */
export const praetorDoor = (id) => { const F = rowOf(id).finish ?? {}; return { ...(F.bake !== undefined ? { bake: copy(F.bake) } : {}), ...(Array.isArray(F.rim) ? { rim: F.rim.slice() } : {}) }; };
/** a Praetor's HANDS sized to its arms: the hand grows with the forearm its tune thickened (a brute's, a warlord's),
 *  a little more under a vambrace (the plate the hand comes out of), never below the cast's own, at most the tune's
 *  limit (hero-form.js `hands`); a row that says its own `tune.hands` keeps it */
export const PRAETOR_HANDS = f({ vambrace: 1.12, min: 1, max: 1.4 });
export function handsOf(figure) {
  const T = figure.tune ?? {}, A = figure.adorn;
  if (T.hands !== undefined) return T.hands;
  const plated = !!A && A.type === 'armor' && !(A.without ?? []).includes('vambrace');
  const h = (T.forearm ?? 1) * (plated ? PRAETOR_HANDS.vambrace : 1);
  return Math.round(Math.min(PRAETOR_HANDS.max, Math.max(PRAETOR_HANDS.min, h)) * 100) / 100;
}
/** its figure's words for the hero door (the runner mints it as the Praetor's foe figure, gameworld/runner.js), its
 *  hands sized to its arms (handsOf) */
export const praetorFigure = (id) => {
  const P = rowOf(id), F = copy(P.figure), h = handsOf(F), C = praetorClips(id);
  const walk = { ...PRAETOR_WALK, ...(P.walk ?? {}) };
  return { ...F, ...(h === 1 ? {} : { tune: { ...(F.tune ?? {}), hands: h } }), clips: { ...C, ...(F.clips ?? {}) }, motion: { ...(F.motion ?? {}), walk } };
};
/** the hand a figure's weapon is in: its gear's right where it holds one there, else its left where it does, else right */
export const weaponHand = (figure) => (figure.gear?.right ? 'right' : figure.gear?.left ? 'left' : 'right');
/** its moves' wind-up and strike clips, and its stance (see the header) */
export function praetorClips(id) {
  const P = rowOf(id), pats = Object.values(P.moves).map((m) => m.pattern), hand = weaponHand(P.figure);
  const stance = P.stance ? copy(P.stance) : copy(PRAETOR_STANCE).map((k) => (hand === 'left' ? mirrorPose(k) : k));
  const C = windClips(pats, { hand, own: P.poses ? copy(P.poses) : null, rest: stance[0] });
  // (every key of its blows on its stance's feet, where the key does not plant its own)
  // (a row ON ITS STANCE, `onStance`: every key over its whole guard, what the key does not say the guard's, its spine's
  // words one by one, so a key that twists him keeps the guard's lean)
  const legs = legsOf(stance[0]), planted = (k) => (P.onStance ? { ...copy(stance[0]), ...k, spine: { ...copy(stance[0].spine ?? {}), ...(k.spine ?? {}) } } : LEG_WORDS.some((w) => w in k) ? k : { ...k, ...legs });
  // (its BLOW: its first blow's wind-up and strike through, from its stance and back to it, a swing state's one-shot:
  // wound by a third, struck by two thirds, where its mind's blow lands; the cleave's where it has one)
  const bp = pats.includes('cleave') && C.strike_cleave ? 'cleave' : pats.find((p) => C[`strike_${p}`]);
  const blow = bp ? [copy(stance[0]), ...copy(C[`strike_${bp}`]), copy(stance[0])] : null;
  return { ...Object.fromEntries(Object.entries(C).map(([n, keys]) => [n, keys.map(planted)])), ...(blow ? { blow: blow.map(planted) } : {}), stance };
}
/** the words a key plants its feet by (LEG_WORDS) */
export const legsOf = (key) => Object.fromEntries(LEG_WORDS.filter((w) => w in key).map((w) => [w, key[w]]));
/** its fight held to the boss laws on the knight's body */
export const praetorLaws = (id) => bossLaws(praetorBoss(id), KNIGHT_BODY);
