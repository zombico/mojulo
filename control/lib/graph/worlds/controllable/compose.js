/**
 * compose.js — the controllable-world composition kernel (controllable-split.plan.md, S0).
 *
 * The engine is a set of BUILDER closures composed over a shared namespace: each builder is
 * import-free inside its function (the browser runs the exact same source via toString() — the
 * single-source-of-truth doctrine, now per-system), takes the namespace `E`, defines its functions
 * closing over it, and attaches its public pieces onto it. `composeControllable` runs them in
 * order and returns `E` — which ends up carrying the whole public API (createWorld, stepWorld,
 * RULES, …) exactly as the old monolithic buildControllable() return did.
 *
 * EMISSION is the one ordered list: registration order = array order = browser-emission order.
 * Core (currently `all.js`, the monolith wholesale) comes first; later builders may destructure
 * its helpers at build time; cross-SYSTEM calls at runtime go through `E.*` (late-binding), so
 * ordering between non-core builders never matters.
 *
 * The per-builder self-containment test (controllable-world.test.js, "single source of truth")
 * instantiates every EMISSION entry via `new Function` — the tripwire that catches an
 * accidentally-imported symbol before it ships a silently-broken browser copy.
 */

import { buildCore } from './core.js';
import { buildGait } from './gait.js';
import { buildRulesBasic } from './rules-basic.js';
import { buildCombatHit } from './combat-hit.js';
import { buildCombatMatch } from './combat-match.js';
import { buildCombatRanged } from './combat-ranged.js';
import { buildCombatMelee } from './combat-melee.js';
import { buildRulesPlatform } from './rules-platform.js';
import { buildWall } from './wall.js';
import { buildSwing } from './swing.js';
import { buildRulesDrive } from './rules-drive.js';
import { buildRulesFly } from './rules-fly.js';
import { buildLock } from './lock.js';
import { buildTutorial } from './tutorial.js';
import { buildCast } from './cast.js';
import { buildManeuvers } from './maneuvers.js';
import { buildForms } from './forms.js';
import { buildNav } from './nav.js';
import { buildMind } from './mind.js';
import { buildGroup } from './group.js';
import { buildRunner } from './runner.js';
import { buildHeave } from './heave.js';
import { buildDrivers } from './drivers.js';
import { buildHitstop } from './hitstop.js';
import { buildFoe } from './foe.js';
import { buildVanish } from './vanish.js';
import { buildSummon } from './summon.js';
import { buildRouteFind } from './route-find.js';
import { buildGlide } from './glide.js';
import { buildPair } from './pair.js';
import { buildRupa } from './rupa.js';
import { buildVayoAir } from './vayo-air.js';
import { buildVayoMove } from './vayo-move.js';
import { buildKnock } from './knock.js';
import { buildLoose } from './loose.js';
import { buildTrigger } from './trigger.js';
import { buildMount } from './mount.js';
import { buildSweep } from './sweep.js';
import { buildGunplay } from './gunplay.js';
import { buildThrow } from './throw.js';
import { buildAimView } from './aim-view.js';
import { buildFreeRun } from './free-run.js';
import { buildCarry } from './carry.js';
import { buildFlask } from './flask.js';
import { buildDive } from './dive.js';
import { buildBoard } from './board.js';
import { buildTakedown } from './takedown.js';
import { buildStartle } from './startle.js';
import { buildStance } from './stance.js';
import { buildMission } from './mission.js';
import { buildAlert } from './alert.js';
import { buildAlarm } from './alarm.js';
import { buildVeil } from './veil.js';
import { buildKnockout } from './knockout.js';
import { buildGhost } from './ghost.js';
import { buildBarrier } from './barrier.js';
import { buildHeldGates } from './held-gates.js';
import { buildTrees } from './trees.js';
import { buildExplore } from './explore.js';
import { buildMines } from './mines.js';
import { buildBoss, buildBossLibFrom } from './boss.js';
import { layPattern, hazardHit } from '../../boss/patterns.js';
// (the boss director's pattern functions, their own source the page runs: boss/patterns.js)
const buildBossLib = buildBossLibFrom(layPattern, hazardHit);
import { buildTurret } from './turret.js';
import { buildSteer } from './steer.js';
import { buildRulesHover } from './rules-hover.js';
import { buildRulesRail } from './rules-rail.js';
import { buildRulesFrame } from './rules-frame.js';
import { buildStarfighter } from './rules-starfighter.js';
import { buildRulesBoat } from './rules-boat.js';
import { buildWorldClock } from './world-clock.js';
import { buildBuster } from './buster.js';
import { buildSideMap } from './sidemap.js';
import { buildLedge } from './ledge.js';
import { buildScroll } from './scroll.js';
import { buildScrollPods } from './scroll-pods.js';
import { buildScrollFoes } from './scroll-foes.js';
import { buildRoll } from './roll.js';
import { buildStyle } from './style.js';
import { buildCrush } from './crush.js';
import { buildSaberArts } from './saber-arts.js';
import { buildHeldCharge } from './held-charge.js';

export function composeControllable(builders) {
  const E = {};
  for (const b of builders) b(E);
  return E;
}

// The ordered builder lists — the SINGLE source of composition + emission order. Core FIRST
// (later builders destructure its helpers at build time). ENGINE is the pack-less composition
// (basic rules + platform + combat + maneuvers + pathfinding + the mind + groups — runs any world). EMISSION is the same list:
// the mobile-suit pack's two behavior modules were lifted into the engine whole (maneuvers.js, the
// pack's ms-maneuvers; mind.js, its ai brain), so no pack content composes in any more. Kept as its
// own export for the callers that name it. S4: all.js is dissolved.
export const EMISSION_ENGINE = [buildCore, buildGait, buildRulesBasic, buildRulesPlatform, buildWall, buildSwing, buildRulesDrive, buildRulesFly, buildCombatHit, buildCombatMatch, buildCombatRanged, buildCombatMelee, buildLock, buildTutorial, buildCast, buildManeuvers, buildForms, buildNav, buildMind, buildGroup];
export const EMISSION = [...EMISSION_ENGINE];
// OPT-IN builders: composed into a page only when its world asks for them (the endless runner, a mover's lifted pieces:
// heave.js, a taken car's driver: drivers.js, after the mount it reads, a melee hitstop, a foe's
// own moves and its touch: foe.js; a downed body's disposal: vanish.js; a summoner's summons: summon.js; a pair's shared fate: pair.js;
// a hit from a swing in a headset: sweep.js; a shooter's hands on its carried arms: gunplay.js; a grenade thrown: throw.js (inside the aim, so its trigger is the aim's); the aim held, over the shoulder and from the eye: aim-view.js (after gunplay, so it steps first); getting over things, a vault out of the run and a climb: free-run.js; what is in hand, from a held menu: carry.js; the heal that commits, a flask drunk: flask.js; the dive on a button: dive.js; a vehicle got into and ridden: board.js (inside the takedown and the knockout, so the action is theirs first); a watcher put down from behind: takedown.js; a watcher hurt looks round: startle.js; a watcher that has seen the pilot keeps it: alert.js; the crouch: stance.js; a horse to get on and ride: mount.js;
// blocks that break by their matter and fall by what holds them: rupa.js; what lies loose, struck and gone, walked through: loose.js;
// a world's triggered breaks: trigger.js; a walk that finds its way: route-find.js; a body carried: glide.js; what a level's seed picks on it: roll.js; a big gun
// aimed by hand on any base: turret.js; a body steered on its wheels: steer.js; a rotorcraft: rules-hover.js; an arcade flier down a stage's path: rules-rail.js; a starfighter flown from its cockpit and the ship's systems: rules-starfighter.js; an assault frame that boosts, climbs and fights with four guns: rules-frame.js; a boat: rules-boat.js; a run and gun's arm cannon: buster.js; the light held and let go, an action-adventure's spin attack: held-charge.js; a side map's zoned camera, its fall and its ladders: sidemap.js; a scroll stage's screen carried down its track and the ship moved about it on the d-pad: scroll.js; its arsenal, the pods and their hurtboxes: scroll-pods.js; its foes, their paths and their fire: scroll-foes.js; a metroidvania's gates held shut until what opens them is held: held-gates.js), so a page
// without one keeps every byte; the live Node instance carries them all (each is a no-op on a world without its spec).
// The world clock (a world's `tempo`: world-clock.js) comes last, so it wraps every other step, a hitstop's among them.
// (The style meter, a world's `styleMeter`: style.js, sits inside it: it reads each step on the world's own clock.)
export const EMISSION_OPT_IN = Object.freeze({ runner: buildRunner, heave: buildHeave, roll: buildRoll, hitstop: buildHitstop, foe: buildFoe, ghost: buildGhost, vanish: buildVanish, summon: buildSummon, pair: buildPair, sweep: buildSweep, gunplay: buildGunplay, throwing: buildThrow, mount: buildMount, drivers: buildDrivers, rupa: buildRupa, vayoAir: buildVayoAir, vayoMove: buildVayoMove, knock: buildKnock, loose: buildLoose, trigger: buildTrigger, hover: buildRulesHover, rail: buildRulesRail, starfighter: buildStarfighter, frame: buildRulesFrame, boat: buildRulesBoat, turret: buildTurret, steer: buildSteer, buster: buildBuster, crush: buildCrush, saberArts: buildSaberArts, heldCharge: buildHeldCharge, sidemap: buildSideMap, scroll: buildScroll, scrollPods: buildScrollPods, scrollFoes: buildScrollFoes, ledge: buildLedge, style: buildStyle, routeFind: buildRouteFind, glide: buildGlide, flask: buildFlask, clock: buildWorldClock, aimView: buildAimView, freeRun: buildFreeRun, carry: buildCarry, dive: buildDive, board: buildBoard, takedown: buildTakedown, startle: buildStartle, stance: buildStance, mission: buildMission, alert: buildAlert, alarm: buildAlarm, veil: buildVeil, knockout: buildKnockout, mines: buildMines, bossLib: buildBossLib, boss: buildBoss, barrier: buildBarrier, heldGates: buildHeldGates, trees: buildTrees, explore: buildExplore  });

// The live Node instance factory (the façade composes one; tests may compose their own).
export function composeLive() {
  return composeControllable([...EMISSION, ...Object.values(EMISSION_OPT_IN)]);
}

// The browser-emission source: the kernel + every builder, stringified. The emitter interpolates
// this ONE expression where it used to interpolate `(${buildControllable.toString()})()`. `opts` names the opt-in
// builders the page's world needs ({ runner: true }); absent, the source is as it was.
export function emissionSource(opts = {}) {
  const list = [...EMISSION, ...Object.keys(EMISSION_OPT_IN).filter((k) => opts[k]).map((k) => EMISSION_OPT_IN[k])];
  return `(${composeControllable.toString()})([\n${list.map((b) => b.toString()).join(',\n')}\n])`;
}
