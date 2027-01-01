/**
 * THE RUNNER'S PLAN — what a run of a gameworld makes, pure. The book's orders (heroOrders, mechanicsOrders,
 * equipmentOrders) are the tool calls that realize its pages; a run (design_game's `run`, lib/mcp/tools/design-game.js)
 * makes the ones whose step is ready, through the same handlers an agent would call, at refs it derives from the
 * gameworld's own, and records what it made (made.js). This module says, for the world as it stands, which steps there
 * are and what to do with each; the door does it.
 *
 *   runSteps(world, { ref, lookup, composite? })   → [{ key, ref, ready, waiting?, order, print }]
 *     composite  the levels the game is made of (the ledger's accepted ones: composedStages); none given, every level
 *     hero       always ready once the world has a hero: the base must be made to be seen and pinned
 *     hero-equipped   when the adornment step is: the base holding what it carries at the last stage (a second
 *                sketch, a picture of the page; the base itself stays bare)
 *     systems    when the systems step is (characterReady): the player world with the stats and the HUD
 *     gear-<c>   when the equipment step is: one per filled class of the table
 *     stock-<id> when the equipment step is: one per starter item the world asks for (equipment.populate, world-gear.js)
 *     level-<level>-<n>   when the systems step is: each stage of each level, a world the hero pilots (levels.js)
 *     game       when the systems step is, after every level: create_game over them, the store from the book
 *     audit-level-<level>-<n>   after the game, when its every level is one the audit proves (auditSteps): that level
 *                walked in the headless browser by the door, its verdict kept in the record
 *   decide(step, record, storedNow, { force }) → what to do with one step:
 *     'waiting'  the step is not ready (its `waiting` says on what)
 *     'make'     nothing is at its ref
 *     'taken'    something the runner did not make is at its ref: left as it is (force: remade)
 *     'keep'     the book's order and what is stored are as the runner left them
 *     'edited'   the creator changed it by hand since: left as it is, even when the book moved (force: remade)
 *     'remake'   the book's order moved and the stored one is as the runner left it
 *   (an audit step: 'waiting' until its level and game are made, 'make' with no verdict, 'remake' when what it walked
 *   moved, else 'keep')
 *
 * Every run of the same world and the same store decides the same: no dice, no clock.
 */
import { deliveryRules } from './delivery-goal.js';
import { FRAME_TRACKS } from './frame-score.js';
import { deskCast } from './temp-agency.js';
import { CLERK_DESK } from './municipal.js';
import { readFlightGoal, defaultFlightGoal, flightGoalMechanics, flightGoalCast, flightLegend } from './flight-goal.js';
import { readOperation, operationMechanics, operationCast } from './frame-goal.js';
import { operationBriefingData } from '../campaign/operation-brief.js';
import { DRESS_THEMES, readDress } from './course-dress.js';
import { THEMES } from '../../mana-ui/theme.js';
import { menuSoundSet } from '../playscape/ui/interface-look.js';
import { hasUi } from '../sound-library/library.js';
import { fighterSpec } from '../versus/versus-sheet.js';
import { cardTheme } from '../playscape/ui/theme-cards/loader.js';
import { atlasOf, coreOf } from './megaworld.js';
import { ARMS_LEGEND } from './arms-kit.js';
import { railOfWord, gameBody, lowerBody, bookRail, bodyWords } from './game-bodies.js';
import { egocubeCreate, rollStored } from '../egocube/kind.js';
import { JUMP_WALK } from '../game/jump-witness.js';
import { readScreen } from '../game/screen.js';
import { fingerprint, reviewState } from './review.js';
import { readGameworld } from './world.js';
import { resolveBook, characterReady } from './character-review.js';
import { heroOrders, castOrders } from './hero-looks.js';
import { mechanicsOrders } from './mechanics.js';
import { equipmentOrders, equippedHero } from './equipment.js';
import { gearOrders } from './world-gear.js';
import { wardrobeLooks, lookKey, wearLooks } from './wardrobe.js';
import { SKINNED_STEP, skinSpec, skinStepKey, wearSkins, wearOpening, wardrobeMenu, wardrobeOf } from './hero-wardrobe.js';
import { readRpg } from '../playscape/rpg/rpg.js';
import { battleBase, battleNaming } from './battles.js';
import { battlePlan, battleCast as partyCast, roomOf, laidBattles, BATTLE_FOE, foeKindsOf, foeLookOf, foeGearOf, isPeopleLook, battlePeopleRoll, shopsOn, SHOP_KEEPER, hubCast, hubFolkShops } from './battles.js';
import { minigamePlan, minigameCast, MINIGAME_KEEPER } from './minigames.js';
import { composeExtras } from './stage-figures.js';
import { stageFolk, folkExtra, folkMintKey, placeSidequests } from './folk-cast.js';
import { boardLevelOrder, mapLevelOrder, tdLevelOrder, rtsLevelOrder, epochDots, skirmishStages, bookEpochs, epochDraw, MAP_DOTS } from './board-levels.js';
import { gauntletCast } from './gauntlet-cast.js';
import { carriedBlade, genreHero, rowGaits, rowRun } from './hero-rows.js';
import { layTasks, tasksCast } from './tasks.js';
import { PRAETORS } from './praetors.js';
import { praetorLook } from './ebon-levels.js';
import { styleMeterOfGame } from './style-meter.js';
import { gameStages, stageLevelOrder, gameStore, gameLevels, gameLinks, mapPlan, stageEnds, buildingEnds, buildingSpots, stageSpots, stageLane, stageTitle, sheathedSpec, heldSpecs } from './levels.js';
import { bindStory } from './story.js';
import { storyBriefs } from '../scenario/moment.js';
import { storyCinematics, flowToRefs } from './game-flow.js';
import { withSetup, setupArt } from './setup.js';
import { FIGHT_REGISTERS } from '../versus/versus-levels.js';
import { interfaceLook, railLook } from '../playscape/ui/interface-look.js';
import { MISSION_LOOK } from './mission-mana.js';
import { defaultFlow, startInPlay, FLOW_IN_PLAY } from '../game/flow.js';
import { castPlates } from '../game/flow-plates.js';
import { SIDE_KITS } from '../contest/team-arena.js';
import { sportTeams } from './sport-concept.js';
import { resolveSport } from '../contest/sports.js';
import { STADIUM_PRESETS } from '../stadium/stadium-words.js';
import { LANE_KITS } from '../broadcast/broadcast-package.js';
import { SPORT_KITS } from '../sportswear/kits.js';
import { houseBody } from './warriors-road.js';
import { quickGuns, LEVEL_GOAL, levelGoalMechanics, levelGoalCast, quickVersus, fightArenas, fightFighters, brawlStreets, brawlCrowd, brawlBody, brawlSetup, brawlGuns, BRAWL_SCENES, brawlArenas, brawlHeroes, readHeroes, heroFighters, heroAdvice, heroFront, powerLabel, castWaves, BRAWL_STREET, brawlByDesign, brawlAsStreets, withStreetScenes, sportArenas, sportSlots, sportKitOf, sportWords, sportConceptOf, tabletopArenas, match3Arenas, goalMechanics, goalAudio, guardPosts, defendCast, farmCast, workCast, battleCast, shootCast, deathmatchCast, deathmatchLegend, bagPlay, raceCast, quickRideRule, quickTransformer, quickRacers, quickSupercars, quickStore } from './quick.js';
import { sheetAudio, sheetBed, onSheet, levelSheet, citySounds, rideSound, rideEvents, rideTop } from './sound-sheet.js';
import { cueSheet, levelScore, onScore, cityScore } from './cue-sheet.js';
import { settingOfGame, quickFigure, CAST_POOL } from './cast-setting.js';
import { castingOf, laidCasting, laidJoins } from './casting.js';
import { feelRule } from './feel/lower.js';
import { REACT_MOTION, reactStatesOf, beastMovesOf, battleMovesOf, foeBattleMovesOf, ROLE_OF_CLASS, weaponOfClass } from '../egocube/moves.js';
import { beastLook } from './stage-figures.js';
import { kinWords, kinBare, isKin } from '../foes/packs.js';
import { brawlCast, brawlBodies, withBodies, brawlStreet, withStreetBodies } from './brawl-cast.js';
import { gaitRouted, foeGaitOf, foeWalkOf, familyOf } from './foe-families.js';
import { fieldedIds, bestiaryOf, foeLook, foeThrowOf, foePlacements, hostileCast, withFoeHits, withFoeWin, onBody, peopleRollOf, isPeople, isModel, isBot, isDrone, isDirected, isDressed, dressOf } from './foes.js';
import { rideBuild, rideRule } from './ride.js';
import { carsExtra } from './cars.js';
import { shiftRoles, issuedOf, operatedOf } from './jobsified.js';
import { peopleExtra } from './people.js';
import { crowdSets, peopleOf } from '../geocity/crowd.js';
import { rideOf, loftCamera } from '../vehicle-registry/ride.js';
import { vehicleRule, VEHICLES as PHYSICS } from '../roads/vehicles.js';
import { FLEET } from '../roads/fleet.js';
import { rollMascot } from '../egocube/mascot.js';
import { mascotPlanFromSheet } from '../egocube/mascot-form.js';
import { mascotKit } from '../sportswear/mascot-kit.js';
import { isMascotPlan, mascotPilot } from '../egocube/mascot-pilot.js';
import { seedOfRef } from '../beats/field-cue.js';
import { rollEgocube } from '../egocube/egocube.js';
import { beastOnTiered } from '../egocube/plan.js';
import { BEAST_KINS } from '../beast/cards.js';
import { fighterName } from '../versus/versus-sheet.js';
import { solvePalette } from '../color-theorist/solve.js';
import { gameTheme } from '../color-theorist/adapters.js';
import { BOSSES } from './bosses.js';
import { bossSpec } from './boss-spec.js';
import { botSpec } from './bot-spec.js';
import { sideMapOf } from './side-map/scene.js';
import { compileSideCampaign } from './side-map/campaign.js';
import { sideMapBossCast } from './side-map/boss-cast.js';
import { castleFigure, figuredBosses } from './metroidvania/bosses.js';
import { isCastle, layCastle } from './metroidvania/castle.js';
import { layBox } from './metroidvania/box.js';
import { stagedFront } from './front-stage.js';
import { creditedFront } from './credits.js';
// the saves a game with save points offers at its title (game-manifest.js `slots`)
const SAVE_SLOTS = 3;

const REF_MAX = 64;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** the rolled figures a quick game's body rail dresses as its henchmen (cast-setting.js QUICK_FIGURES) */
const HENCH_FIGURES = new Set(['foe', 'gunner', 'tower', 'guard']);
/** The henchman's words over a people foe's sheet (its person on the hero door, rolled as the sheet step will roll it):
 * what the rail changes, or null (a beast-kin or a mascot the sheet makes, or nothing changed). */
function henchOverSheet(manifest, R, setting, G) {
  const C = egocubeCreate(rollStored(manifest));
  if (C.create.as !== 'hero') return null;
  const base = C.create.spec, pole = typeof base.cast === 'string' ? base.cast : base.cast?.pole ?? 'male';
  const B = gameBody(R.rail, 'henchman', { tradition: setting.tradition, look: isObj(G.juice) ? G.juice.look ?? null : null, pixel: !!G.style?.pixel, pole, ...(R.style ? { style: R.style } : {}), ...(R.muscle !== undefined ? { muscle: R.muscle } : {}) });
  const words = bodyWords(base, lowerBody(base, B));
  return Object.keys(words).length ? words : null;
}

/** The character light in an order's print. Named `light` where an order carries one: the door now receives it (it
 * was dropped before), so the print of such an order moves and a run remakes the hero once, with its light. An order
 * with none prints as it always did. */
const lit = (toon) => (toon ? { light: toon } : { toon: null });

/** The ref of what a run makes for `part` of the gameworld at `ref`: `<ref>-<part>`, or, past the 64 characters a ref
 * may have, the ref cut short with its print to keep it apart. */
/** The game's HUD from the world's palette (color-theorist): one set of colours for the land and the shell. */
const paletteTheme = (G) => (G.style?.palette ? gameTheme(solvePalette(G.style.palette === 'auto' ? {} : G.style.palette)) : null);

/** The goals the completability audit proves today (game/game-audit.js compileMechanicAudit): a level won by moving to
 * its exit (reach-exit), by lasting out its clock (survive) or by the way out of an escape room, with no other mechanic in
 * it. A game whose every level is one is checked after it is made, a level at a time: one `audit-<level step>` step each (auditSteps), walked to its
 * exit or stood still past its clock in the headless browser by the door (design-game.js), its verdict kept in the
 * record beside the level's (made.js) and walked again only when the level or the game moved. A game with any other
 * goal (collect, sneak, rhythm, race, fight, defend, battle, farm, puzzle, shoot …) or a building played by ref has no
 * audit steps: the audit only walks to an exit or stands still, and cannot pick up, hide, keep a beat, drive a course
 * or win a fight yet. The game order keeps `allow_unaudited` alone: create_game makes it at once, and the audit, the
 * slow part of a run (a level's walk is tens of seconds), never rides one call whole.
 * (The game order used to carry `auto_audit`; dropping it moves its print, so a game made before is remade once on the
 * next run, in place and unaudited, and its audit steps follow.) */
// (an escape room's audit is a walk too: by its keys, then its locks, to its way out: game/escape-room.js)
const PROVABLE = new Set(['reach-exit', 'survive', 'escape-room']);
const provable = (order) => { const k = (order?.manifest?.game?.mechanics ?? []).map((m) => m?.kind); return k.length > 0 && k.every((x) => PROVABLE.has(x)); };
/** The wins the walk plays, and a level order's mechanics it does not (['none'] for an order with no mechanics): what
 * keeps a level from being proved, for the plan's readout (level-plan.js). */
export const WALKED_WINS = Object.freeze([...PROVABLE]);
export const unprovenKinds = (order) => { const k = (order?.manifest?.game?.mechanics ?? []).map((m) => m?.kind); return k.length ? [...new Set(k.filter((x) => !PROVABLE.has(x)))] : ['none']; };
// a realistic loft ridden (vehicle-registry/ride.js): its figure compiled by the world in place, in the form render (its
// materials lit by the page: car-designer/road-form.js), on its class's own physics (roads/vehicles.js; quick.vehicle,
// tuning and conditions still read as the ride's), chased at its length
function loftRide(Q, rode, seed) {
  const dims = FLEET[rode.class] ?? PHYSICS[rode.class];
  // (a field vehicle's livery as the world wrote it: its setting's camo, stamped at mint, or the operator's; its wear)
  // (a personal or family car is the car shelf's card at its class: car-shelf/, its own look)
  return { figure: { loft: { class: rode.class, ...(rode.car ? { car: rode.car } : {}), seed, light: 'form', ...(Q.livery !== undefined ? { livery: Q.livery } : {}), ...(Q.wear !== undefined ? { wear: Q.wear } : {}) } }, rule: quickRideRule(Q, vehicleRule(rode.class)), camera: loftCamera(dims) };
}

// a machine ridden astride (vehicle-registry/ride.js, the cycle shelf's): its figure compiled by the world in place, its
// rider seated on it (cycle-shelf/cycle-figure.js cycleRideFigure), on its archetype's class (roads/vehicles.js; quick.vehicle,
// tuning and conditions still read as the ride's), chased at its length and over its rider's head
const RIDER_H = 1.7;   // a seated rider's head over the road (m): the chase looks over it
function cycleRide(Q, rode) {
  const dims = PHYSICS[rode.class];
  return { figure: { cycle: { archetype: rode.archetype, ride: true, rider: true } }, rule: quickRideRule(Q, vehicleRule(rode.class)), camera: loftCamera({ ...dims, H: Math.max(dims.H, RIDER_H) }) };
}

export function auditOrder(steps, stages) {
  const levels = steps.filter((s) => s.key.startsWith('level-'));
  return levels.length && stages.every((s) => !s.building?.ref) && levels.every((s) => provable(s.order)) ? { auto_audit: true } : {};
}
/** The audit steps after the game (one per level step, at the level's ref, ready when the game is): none when the
 * audit cannot prove every level. The order names the level step and the game; what it audited is printed by the door
 * from the rows it walked (the level's and the game's), so a level remade is audited again. */
export const AUDIT_STEP = /^audit-level-/;
export function auditSteps(steps, stages) {
  const game = steps.find((s) => s.key === 'game');
  if (!game || !auditOrder(steps, stages).auto_audit) return [];
  return steps.filter((s) => s.key.startsWith('level-')).map((s) => {
    // (`walk`: how the door walks it; a new walk takes every level's walk again, once: 'climbs' follows a climb's way up)
    const islands = stages.some(t => t.section === 'islands' && s.key === `level-${t.level}-${t.index}`);
    const order = { level: s.key, game: game.ref, walk: islands ? JUMP_WALK : 'climbs' };
    return { key: `audit-${s.key}`, ref: s.ref, audit: true, ready: game.ready, ...(game.waiting ? { waiting: game.waiting } : {}), order, print: fingerprint(order) };
  });
}

/**
 * THE COMPOSITE — the game made of some of its levels: the levels the creator has accepted, one unit at a time
 * (design_game's ledger, gameworld/reqs.js), so the game is always playable up to its last accepted level. Their stages
 * in the book's order; the gates chained over them alone (gameLevels chains what it is given); a map's exits and the
 * links (a door into an inside) between kept stages only. `composite` undefined: every level, as before. An epoch's
 * board keeps its levels whole (its map is its order).
 */
export function composedStages(stages, refs, map, composite) {
  if (!Array.isArray(composite)) return { stages, refs, map };
  const keep = stages.map((_, i) => i).filter((i) => composite.includes(stages[i].level));
  const kept = new Set(keep.map((i) => refs[i]));
  const exits = (ws) => (ws ?? []).filter((w) => kept.has(w.to));
  return { stages: keep.map((i) => stages[i]), refs: keep.map((i) => refs[i]), map: map ? keep.map((i) => ({ ...map[i], on: exits(map[i].on), back: exits(map[i].back) })) : null };
}
/** A composite's audit steps: the kept levels' alone (the others are not in the game to be walked). */
const composedAudits = (audits, C, composite) => (Array.isArray(composite) ? audits.filter((a) => C.refs.includes(a.ref)) : audits);

// the game's ui as the play shell takes it (game/play-shell-mana.js): the world's look resolved by the interface department
// (playscape/ui/interface-look.js), its languages; a world without `ui` gives none, its game's screens the shell's own
// (a world with a mission level and no `ui` of its own: the mission's look, so the game is on mana-ui end to end, its
// front and its result as its briefing and its HUD are: mission-mana.js MISSION_LOOK)
function shellUi(G) {
  const S = shellUiLook(G);
  if (G.ui?.menu && S.ui) S.ui.menu = G.ui.menu;
  if (G.ui?.art && S.ui) S.ui.art = G.ui.art;
  // (and its menus' sound where the recorded library voices that set: the set its rail, its genre or its look asks for,
  // interface-look.js menuSoundSet; without the library its menus are as they were, silent)
  const set = S.ui ? menuSoundSet(G, S.ui.theme) : null;
  return set && hasUi(set) ? { ...S, ui: { ...S.ui, sounds: { set } } } : S;
}
function shellUiLook(G) {
  // (a game of obstacle courses says no `ui` and still gets its screens from the game UI runtime, in its course's own
  // look: the dress's `ui`, course-dress.js. A running game's title, pause and result are part of how it reads)
  // (and a game whose every level is a STREET, a beat-em-up's or a run & gun's: the street's own look, brawl-street,
  // on its menus as on its screen)
  // (a game that carries the style meter, a stylish action game: its screens on the game UI runtime whether or not it
  // writes a `ui`, and drawn with no box, game/immersive-ui.js)
  if (styleMeterOfGame(G)) return { ui: { theme: interfaceLook(G).theme, ...(G.ui?.languages ? { languages: G.ui.languages } : {}), ...(G.ui?.language ? { language: G.ui.language } : {}), immersive: true } };
  // (a rail with a look of its own, Ebon Spirits': its title, pause and results in it, playscape/ui/interface-look.js POLE_LOOKS)
  if (G.ui === undefined && railLook(G)) return { ui: { theme: interfaceLook(G).theme } };
  if (G.ui === undefined) {
    const look = courseLook(G), ids = G.ids ?? [];
    if (look) return { ui: { theme: look } };
    return ids.length && ids.every((k) => G.levels[k]?.brawlStreet || G.levels[k]?.street) ? { ui: { theme: cardTheme('brawl-street') } } : ids.some((id) => G.levels[id]?.mission !== undefined) ? { ui: { theme: cardTheme(MISSION_LOOK) } } : {};
  }
  return { ui: { theme: interfaceLook(G).theme, ...(G.ui.languages ? { languages: G.ui.languages } : {}), ...(G.ui.language ? { language: G.ui.language } : {}) } };
}
// a level's sounds where the game is on the sound sheet (sound-sheet.js levelSheet): a game with a `sound` of its own
// hears it on every level it builds; one without builds its levels as it did
const sheetOf = (G, s, score = null) => {
  const sheet = levelSheet(G, { manifest: s.manifest ?? null });
  // (and its score where the game has a `music`: its place under it, its fights coming in: cue-sheet.js levelScore; a
  // stage that wrote its own soundtrack keeps it)
  const own = s.manifest?.audio, cue = score && own?.soundtrack === undefined ? levelScore(score.world, s.level, { sheet: score.sheet }) : null;
  const audio = sheet || cue ? { ...(sheet ?? own ?? {}), ...(cue ?? {}) } : null;
  // (a party battle's score: the fight's while one is up, the tension held by rpg.battle, however long the picks take)
  if (audio && audio.combat && G.battles && G.battles.on !== 'board' && audio.tension === undefined) audio.tension = { held: 'rpg.battle' };
  // (a played town or district: its cars heard, the engine only at the wheel, the door, the horn, a crash: sound-sheet.js citySounds)
  const city = sheet ? citySounds(G, { manifest: s.manifest ?? null }) : null;
  if (city && audio) { audio.engine = city.engine; audio.ambience = city.ambience; audio.sfx = { ...audio.sfx, sheet: { ...audio.sfx.sheet, cues: { ...(audio.sfx.sheet.cues ?? {}), ...city.cues } } }; }
  // (and its score: ambient beats under its streets, a chase when the law or a fight comes: cue-sheet.js cityScore; a
  // game that writes the level's cue walks to it with the chase still over it; a level the game silences, or a stage
  // with its own soundtrack, keeps its own)
  const tune = city && audio && score && own?.soundtrack === undefined && G.music?.cues?.[`level:${s.level}`] !== false ? cityScore(G, score.sheet, s.level) : null;
  if (tune) Object.assign(audio, tune);
  return audio ? { audio } : {};
};
// THE SCORE'S CUES A GAME NAMES BY REF (cue-sheet.js): a game's shell plays stored beats sketches, so each cue the game
// itself plays is a step of the run, a beats-composition minted from the sheet's answer at `<ref>-cue-<id>`, and the
// game names it: the outcomes' stingers (the shell's music.victory / music.defeat) and the score its screens play
// (music.menu: the sheet's title cue, else its menus'); a level's own cues ride its audio and are no step.
// → { steps, music } (music: null where the sheet answers none)
const GAME_CUES = Object.freeze({ victory: ['victory'], defeat: ['defeat'], menu: ['title', 'menu'] });
function gameCues(runScore, G, ref) {
  const steps = [], music = {};
  if (runScore) for (const [id, asks] of Object.entries(GAME_CUES)) {
    const R = asks.map((a) => runScore.sheet.requests.find((r) => r.id === a)).find((r) => r?.cue);
    if (!R?.cue) continue;
    const order = { kind: 'beats-composition', title: `${G.name ?? G.id} · ${id}`, score: R.cue.score };
    const at = childRef(ref, `cue-${id}`);
    steps.push({ key: `cue-${id}`, ref: at, ready: true, order, print: fingerprint(order) });
    music[id] = at;
  }
  // (a frame game, its levels fought on the frame rail, with no title cue of a sheet's: its screens play the hangar, the
  // frames' own score's room off the field, frame-score.js FRAME_TRACKS.hangar, minted whole as its recipe)
  if (!music.menu && Object.values(G.levels ?? {}).some((L) => L?.airspace?.frame !== undefined)) {
    const { kind, title: _t, ...composition } = FRAME_TRACKS.hangar, order = { kind, title: `${G.name ?? G.id} · menu`, composition }, at = childRef(ref, 'cue-menu');
    steps.push({ key: 'cue-menu', ref: at, ready: true, order, print: fingerprint(order) });
    music.menu = at;
  }
  return { steps, music: Object.keys(music).length ? music : null };
}
// (a game order with the run's cues named, their steps laid before it)
const withCues = (steps, game, runScore, G, ref) => { const C = gameCues(runScore, G, ref); steps.push(...C.steps); return C.music ? { ...game, music: { ...(game.music ?? {}), ...C.music } } : game; };
// a game's cue sheet for a run (cue-sheet.js), its identity the game's own from its ref; null for a game with no `music`
const scoreOfRun = (world, G, ref) => (onScore(G) ? { world, sheet: cueSheet(world, { game: seedOfRef(childRef(ref, 'game')) }) } : null);

/** The look a world's first obstacle course is dressed for (its dress's `ui`: a preset's name, or a card's theme), or null. */
function courseLook(G) {
  const id = (G.ids ?? []).find((k) => G.levels[k]?.obstacles);
  if (!id) return null;
  const named = DRESS_THEMES[readDress(G.levels[id].obstacles.dress).theme].ui;
  return !named ? null : THEMES[named] ? named : cardTheme(named);
}
export function childRef(ref, part) {
  const plain = `${ref}-${part}`;
  if (plain.length <= REF_MAX) return plain;
  return `${ref.slice(0, REF_MAX - part.length - 10)}-${fingerprint(ref)}-${part}`;
}

/** A hero a game plays runs on its own calibrated jog (a game's run speed is a jog's, not a walk's): `motion.jog`
 * unless it names its own. A figure that only walks about (a guard, the cast) keeps its walk alone. */
const playJog = (spec) => ((isObj(spec.motion) && 'jog' in spec.motion) || (isObj(spec.clips) && 'jog' in spec.clips) ? spec : { ...spec, motion: { ...(isObj(spec.motion) ? spec.motion : {}), jog: true } });
// the motion page sets /hero/motion whole: it keeps the jog the hero plays on
const keepJog = (patch) => patch && patch.map((op) => (op.op === 'set' && op.path === '/hero/motion' && isObj(op.value) && !('jog' in op.value) ? { ...op, value: { ...op.value, jog: true } } : op));
// a hero whose genre row runs it on the door's sprint (hero-rows.js rowRun) carries the sprint, minted and through the
// motion page; any other as it was
const playRun = (G, spec) => (rowRun(G) === 'sprint' && !(isObj(spec.motion) && 'sprint' in spec.motion) ? { ...spec, motion: { ...(isObj(spec.motion) ? spec.motion : {}), sprint: true } } : spec);
const keepRun = (G, patch) => (rowRun(G) === 'sprint' && patch ? patch.map((op) => (op.op === 'set' && op.path === '/hero/motion' && isObj(op.value) && !('sprint' in op.value) ? { ...op, value: { ...op.value, sprint: true } } : op)) : patch);
// a world's `moves`: every person the run makes carries its own reactions (a hit, a stagger, a fall and a rise), in the
// spec it is minted from and through the motion page (which sets /hero/motion whole); each figure standing for one plays
// them over the library's (levels.js stageLevelOrder `moves`, by the made ref)
const withReact = (on, spec) => (on ? { ...spec, motion: { ...(isObj(spec.motion) ? spec.motion : {}), ...REACT_MOTION } } : spec);
const keepReact = (on, patch) => (on && patch ? patch.map((op) => (op.op === 'set' && op.path === '/hero/motion' && isObj(op.value) ? { ...op, value: { ...op.value, ...REACT_MOTION } } : op)) : patch);
const REACT_STATES = reactStatesOf(Object.keys(REACT_MOTION));
// a figure that is a beast (a look naming a `species`): made through the animal door with its two gaits and its reactions
// (design-game.js realizes an `animal` order); it plays its own on the field (stage-figures.js foeFigure). A look may grow
// it (a bestiary's skin: `{ species, ooze?, stylism? }`, foes.js) and arm it (`strike`, its blow's timing: the strike
// clip its swing plays); a species alone orders as it always did. A party battle's beast (`battle`) is made with its
// other ways at a foe beside its strike (a snap, a maul, its roar: egocube/moves.js beastMovesOf)
const beastStep = (key, ref, look, title, { battle = false } = {}) => {
  const { strike, way, gait, also, ...L } = typeof look === 'string' ? { species: look } : look;
  const animal = { ...L, motion: beastMovesOf(L.species, { strike, ...(way ? { way } : {}), ...(gait ? { gait } : {}), ...(also ? { also } : {}), ...(battle ? { battle } : {}) }).motion };
  return { key, ref, ready: true, order: { animal, title }, print: fingerprint({ animal }) };
};
// a mascot's own one-shots (egocube/mascot-form.js `reactions`)
const MASCOT_REACT_STATES = Object.freeze({ stagger: 'flinch', topple: 'fall', getup: 'rise' });

// the door gaits a pilot carries (player.js plays its own jog and walk over the library's)
const gaitsOf = (spec) => (spec && isObj(spec.motion) ? Object.keys(spec.motion) : null);
// the row's own surface work beside its hero (layered.js HERO_DOOR_KEYS): its field paint (an emblem on its chest), its
// strokes, its bake, its rim and its hull's shade. An adopted or a hand-edited hero is built over its row, so the
// equipped hero wears them too; a hero the run makes has none of its own
const ROW_SURFACES = Object.freeze(['fieldPaint', 'strokes', 'bake', 'rim', 'hullShade']);
const rowSurfaces = (head) => (isObj(head) ? Object.fromEntries(ROW_SURFACES.filter((k) => head[k] !== undefined).map((k) => [k, head[k]])) : {});

/** The hero's ref: the one the world adopts (`characters.hero.ref`, or a quick game's `quick.hero.ref`, made with
 * create_character), else the one a run makes at `<ref>-hero`. */
export const heroRefOf = (world, ref) => world.characters?.hero?.ref ?? (typeof world.quick?.hero?.ref === 'string' ? world.quick.hero.ref : null) ?? childRef(ref, 'hero');

/** The steps of a run, in the order they are made (the hero first: the others name it, or wait on its pinned base). */
export function runSteps(world, { ref, lookup, composite } = {}) {
  if (typeof ref !== 'string' || !ref) throw new Error('runner: the steps are made at refs derived from the gameworld\'s own ref');
  if (world.quick) return quickSteps(world, readGameworld(world), ref, lookup);
  // a world before its people (no character book: a world composed from a prompt) makes its levels at once
  if (world.characters === undefined) return worldSteps(world, readGameworld(world), ref, composite);
  // a turn-based world is laid with its battles, written or not (battles.js)
  // (and its party joining one a level, when its book says nothing of when: casting.js laidJoins)
  // (one a CHAPTER where the world has a main quest: for each act's last quest, its dungeon; else one a level)
  const G0 = laidBattles(readGameworld(world)), levelsPlayed = [...new Set(gameStages(world).map((s) => s.level))];
  const { G, at: joinsAt } = laidJoins(G0, chapterLevels(world, levelsPlayed));
  const O = heroOrders(G);
  if (!O) return [];
  // an adopted hero (characters.hero.ref) is pinned, never made: the step says so (`adopt`), and it plays as it is
  const adopted = G.characters?.hero?.ref ?? null, heroRef = heroRefOf(world, ref);
  const react = !!G.moves;
  // (the hero of a world of battles carries a party battle's repertoire, by its class's role: moves.js battleMovesOf;
  // an adopted hero plays the moves it was made with)
  // (and holds its class's weapon where its spec holds nothing: moves.js WEAPON_OF_CLASS)
  const heroCls = G.battles && !adopted ? castingOf(G)?.anchor?.cls ?? null : null, heroGear = heroCls && !isObj(O.mint.args.spec.gear) ? weaponOfClass(heroCls) : null;
  // (its victory pose its class's, or the world's own for its class: moves.js WIN_OF_CLASS, battles.wins)
  const fightMoves = G.battles && !adopted ? battleMovesOf(ROLE_OF_CLASS[heroCls] ?? 'frontline', { armed: !!(heroGear?.right || O.mint.args.spec.gear?.right), cls: heroCls, win: (heroCls && G.battles.wins?.[heroCls]) || null }) : null;
  const withFight = (spec) => (fightMoves ? { ...spec, motion: { ...(isObj(spec.motion) ? spec.motion : {}), ...fightMoves.motion }, ...(heroGear ? { gear: heroGear } : {}) } : spec);
  const keepFight = (patch) => (fightMoves && patch ? patch.map((op) => (op.op === 'set' && op.path === '/hero/motion' && isObj(op.value) ? { ...op, value: { ...op.value, ...fightMoves.motion } } : op)) : patch);
  // (and its ROLL's own clip where its feel's roll names one, `dodge.clip` (feel/lower.js rollingHero): minted with it and
  // kept through the motion page, so a level plays it through the roll; any other hero as it was)
  const rollClip = (() => { try { return G.feel != null ? feelRule(G.feel).rollClip ?? null : null; } catch { return null; } })();
  const withRoll = (spec) => (rollClip && !(isObj(spec.motion) && rollClip in spec.motion) ? { ...spec, motion: { ...(isObj(spec.motion) ? spec.motion : {}), [rollClip]: true } } : spec);
  const keepRoll = (patch) => (rollClip && patch ? patch.map((op) => (op.op === 'set' && op.path === '/hero/motion' && isObj(op.value) && !(rollClip in op.value) ? { ...op, value: { ...op.value, [rollClip]: true } } : op)) : patch);
  const hero = { spec: withRoll(withFight(withReact(react, playRun(G, playJog(O.mint.args.spec))))), mint: { ...O.mint.args, spec: withRoll(withFight(withReact(react, playRun(G, playJog(O.mint.args.spec))))) }, motion: keepRoll(keepFight(keepReact(react, keepRun(G, keepJog(O.motion?.args.patch))))) ?? null };
  const steps = [adopted
    ? { key: 'hero', ref: heroRef, ready: true, adopt: true, order: { adopt: heroRef }, print: fingerprint({ adopt: heroRef }) }
    : { key: 'hero', ref: heroRef, ready: true, order: hero, print: fingerprint({ spec: hero.spec, motion: hero.motion, ...lit(hero.mint.toon) }) }];
  // THE CO-STAR (characters.costar): a second hero made on its own and adopted, as an adopted hero is, stood in each side
  // map beside the hero for the player to pick (side-map/level.js)
  const costar = G.characters?.costar ?? null;
  if (costar) steps.push({ key: 'costar', ref: costar.ref, ready: true, adopt: true, order: { adopt: costar.ref }, print: fingerprint({ adopt: costar.ref }) });
  const ready = characterReady(world, { lookup }), B = resolveBook(world);
  const waits = (r) => (r.ready ? {} : { waiting: r.waiting });
  // a hero edited by hand since the run is the one that plays: the equipped hero is built over it (its own motion
  // included), not over the book's base (`lookup.heroSpec` is HEAD in the door's words, design-game.js heroLookup)
  // (an adopted hero is its own throughout: its looks and its motion, never the book's)
  const edited = !!(adopted ? lookup?.heroSpec : world.made?.hero?.ref === heroRef && lookup?.heroSpec && lookup.head && fingerprint(lookup.head) !== world.made.hero.stored);
  const Q = equippedHero(G, { composed: { spec: edited ? lookup.heroSpec : hero.spec } });
  if (Q) {
    // the motion's gaits and clips ride; the stand that shows the gear (HOLD_STAND) wins over the motion's own
    const spec = { ...Q.spec, ...(hero.motion && !edited ? motionFields(hero.motion) : {}), ...(Q.spec.gesture ? { gesture: Q.spec.gesture } : {}), ...(edited ? rowSurfaces(lookup.head) : {}) };
    // (its genre's hero row's blade: hero-rows.js carriedBlade; an adopted hero's gear is its own)
    if (!adopted && spec.gear) spec.gear = carriedBlade(G, spec.gear);
    // an adopted hero's light is its own row's (create_character's `toon`), not the tradition's
    const toon = adopted ? lookup?.head?.toon : hero.mint.toon;
    const { toon: _t, ...mint } = hero.mint;
    steps.push({ key: 'hero-equipped', ref: childRef(ref, 'hero-equipped'), ready: ready.adornment.ready, ...waits(ready.adornment), order: { mint: { ...mint, ...(toon ? { toon } : {}), title: `${hero.mint.title} · equipped`, spec }, spec }, print: fingerprint({ spec, ...lit(toon) }) });
    // the SHEATHED hero (an action hero's: levels.js sheathedSpec): the same, its blade on its back, played out of combat
    const sheathed = sheathedSpec(G, spec);
    if (sheathed) steps.push({ key: 'hero-sheathed', ref: childRef(ref, 'hero-sheathed'), ready: ready.adornment.ready, ...waits(ready.adornment), order: { mint: { ...mint, ...(toon ? { toon } : {}), title: `${hero.mint.title} · sheathed`, spec: sheathed }, spec: sheathed }, print: fingerprint({ spec: sheathed, ...lit(toon) }) });
    // and a hero for each weapon HELD as its own item (levels.js heldSpecs: the sheathed hero, the item in its right hand),
    // shown in combat while that weapon is up
    for (const H of heldSpecs(G, spec)) steps.push({ key: `hero-held-${H.id}`, ref: childRef(ref, `hero-held-${H.id}`), ready: ready.adornment.ready, ...waits(ready.adornment), order: { mint: { ...mint, ...(toon ? { toon } : {}), title: `${hero.mint.title} · ${H.id}`, spec: H.spec }, spec: H.spec }, print: fingerprint({ spec: H.spec, ...lit(toon) }) });
  }
  // THE HERO'S WARDROBE (hero-wardrobe.js): each skin a copy of each hero the levels play (drawn, sheathed, each weapon
  // held), the skin's looks over the figure's own spec, so its body, rig, gear and motion are the hero's and every clip
  // plays on it; an adopted hero is its row, never remade
  const skinRefs = {};
  const skinBases = steps.filter((st) => SKINNED_STEP(st.key) && st.order?.mint && !st.adopt);
  // (none a slice puts out of reach: its key lies in a zone not built)
  for (const [id, S] of Object.entries(wardrobeOf(G) ?? {})) for (const base of skinBases) {
    const spec = skinSpec(base.order.spec ?? base.order.mint.spec, S), key = skinStepKey(base.key, id);
    (skinRefs[id] ??= {})[base.ref] = childRef(ref, key);
    steps.push({ key, ref: childRef(ref, key), ready: base.ready, ...(base.waiting ? { waiting: base.waiting } : {}), order: { ...base.order, mint: { ...base.order.mint, title: `${base.order.mint.title} · ${S.name}`, spec }, spec }, print: fingerprint({ of: base.print, skin: id, looks: S.looks }) });
  }
  // the cast: each made after the hero, as the hero is (a hero-door base, then its motion); it waits on nothing
  for (const id of Object.keys(G.characters?.cast ?? {})) {
    const C = castOrders(G, id), order = { spec: C.mint.args.spec, mint: C.mint.args, motion: C.motion?.args.patch ?? null };
    steps.push({ key: `cast-${id}`, ref: childRef(ref, `cast-${id}`), ready: true, order, print: fingerprint({ spec: order.spec, motion: order.motion, ...lit(order.mint.toon) }) });
  }
  // the casting page (casting.js): the cast rolled as one egocube row (the proposal: its members in a line), then each
  // member made from it by path; a journey cast's members wait on the page's approval (characters:cast)
  const CG = castingOf(G);
  if (CG) {
    const castRef = childRef(ref, 'casting'), manifest = { kind: 'egocube', cast: CG.request }, gate = CG.scale === 'journey' ? ready.cast : { ready: true };
    steps.push({ key: 'casting', ref: castRef, ready: true, order: { title: `${G.name ?? G.id} · cast`, manifest }, print: fingerprint(manifest) });
    for (const M of CG.members) {
      // (a party member of a world of battles made holding its class's weapon, casting.js `gear`)
      // (and minted with the world's own victory pose for its class, casting.js `win`: a motion word beside its own)
      const spec = { ...(M.gear ? { gear: M.gear } : {}), ...(M.win ? { motion: { [M.win]: true } } : {}) };
      const order = { egocube: castRef, member: M.path, title: `${G.name ?? G.id} · ${M.name}`, ...(Object.keys(spec).length ? { spec } : {}) };
      steps.push({ key: `cast-${M.id}`, ref: childRef(ref, `cast-${M.id}`), ready: gate.ready, ...waits(gate), order, print: fingerprint({ cast: manifest, member: M.path, ...(M.gear ? { gear: M.gear } : {}), ...(M.win ? { win: M.win } : {}) }) });
    }
  }
  // THE WARDROBE (wardrobe.js): each party member in each armour its class may wear, a figure apiece, its own order with
  // the armour laid over its words (an adopted hero is its row, never remade)
  // (each member's looks by armour, as the levels lay them: member → { item: ref })
  let looks = null;
  for (const L of G.battles?.wardrobe ? wardrobeLooks(G, readRpg({ rpg: battleBase(G) })) : []) {
    // (the hero's look is the pilot's own, holding what it carries where the adornment step made it)
    const base = steps.find((st) => st.key === (L.member === 'hero' ? 'hero-equipped' : `cast-${L.member}`)) ?? (L.member === 'hero' ? steps.find((st) => st.key === 'hero') : null);
    if (!base || base.adopt || !base.order) continue;
    const O = base.order, key = lookKey(L.member, L.item), dress = { adorn: L.adorn };
    const order = O.egocube ? { ...O, title: `${O.title} · ${L.item}`, spec: { ...(O.spec ?? {}), ...dress } }
      : O.mint ? { ...O, mint: { ...O.mint, title: `${O.mint.title ?? O.title ?? key} · ${L.item}`, spec: { ...O.mint.spec, ...dress } }, spec: { ...(O.spec ?? O.mint.spec), ...dress } } : null;
    if (order) ((looks ??= {})[L.member] ??= {})[L.item] = childRef(ref, key);
    if (order) steps.push({ key, ref: childRef(ref, key), ready: base.ready, ...(base.waiting ? { waiting: base.waiting } : {}), order, print: fingerprint({ of: base.print, look: L.item, ...dress }) });
  }
  const GL = laidCasting(G);   // the rolled members in the book's cast: the story places them, the field party carries them
  // party battles (battles.js): where the world writes its own foe look, one foe figure, minted as a hero is, standing for
  // every pack on the map (and for a level goal's boss, made at the same ref); else each foe kind its own figure (made
  // once the plan says which, below), the boss's at this ref as without battles
  const ownFoe = G.battles && G.battles.foe !== undefined, foeRef = G.battles ? childRef(ref, 'foe') : null;
  // (a party battle's foes, fought on the field, are made with a foe's repertoire: a beast its other ways at a foe, a
  // people's and a person's a member's strikes, recoils and stance and a roar, egocube/moves.js; on a board, as made)
  // (one who holds a weapon, its spec's gear or its kind's arms, battles.js FOE_ARMS: its attacks the held swings)
  const fieldFight = !!G.battles && G.battles.on !== 'board', peopleMoves = fieldFight ? 'battle' : true;
  const foeFightOf = (spec) => (fieldFight ? foeBattleMovesOf('frontline', { armed: !!spec?.gear?.right }) : null);
  const withFoeFight = (spec) => { const F = foeFightOf(spec); return F ? { ...spec, motion: { ...(isObj(spec.motion) ? spec.motion : {}), ...F.motion } } : spec; }, foeOwn = {};
  const geared = (gear) => (gear ? { spec: { gear } } : {});
  if (foeRef && !ownFoe) { if (bossed(G)) steps.push(bossStep(G, ref, { ready: true })); }
  else if (foeRef && beastLook(G.battles.foe)) steps.push(beastStep('foe', foeRef, G.battles.foe, `${G.name ?? G.id} foe`, { battle: fieldFight }));
  else if (foeRef && isPeopleLook(G.battles.foe)) {
    // (a people standing for every pack: its sheet, then the character from it, as each kind's is below)
    const roll = battlePeopleRoll(G, 'foe', G.battles.foe), manifest = { kind: 'egocube', roll, moves: peopleMoves }, sheetRef = childRef(ref, 'foe-sheet'), gear = fieldFight ? foeGearOf(G.battles.foe, 'foe') : null;
    steps.push({ key: 'foe-sheet', ref: sheetRef, ready: true, order: { title: `${G.name ?? G.id} foe (sheet)`, manifest }, print: fingerprint(manifest) });
    steps.push({ key: 'foe', ref: foeRef, ready: true, order: { egocube: sheetRef, title: `${G.name ?? G.id} foe`, ...geared(gear) }, print: fingerprint({ roll, moves: peopleMoves, ...(gear ? { gear } : {}) }) });
  }
  else if (foeRef) {
    const spec = withFoeFight(withReact(react, G.battles.foe ?? BATTLE_FOE)), mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} foe`, spec, ...(spec.head === 'anime' ? { toon: { light: true } } : {}) };
    if (fieldFight) foeOwn[foeRef] = foeFightOf(spec).states;
    steps.push({ key: 'foe', ref: foeRef, ready: true, order: { spec, mint, motion: null }, print: fingerprint({ spec, ...lit(mint.toon) }) });
  } else if (bossed(G)) steps.push(bossStep(G, ref, { ready: true }));
  if (guarded(G)) steps.push(guardStep(G, ref, { ready: true }));
  if (gunned(G)) steps.push(gunnerStep(G, ref, { ready: true }));
  // (the book's ride, a designed world's `ride`: minted beside the people, driven on every road and trail stage)
  const BR = bookRide(G, ref, { ready: true });
  steps.push(...BR.steps);
  // the bestiary's foes (foes.js): one beast for each entry a level stands, waiting on nothing
  steps.push(...foeSteps(G, ref, { ready: true }));
  const foeRefs = foeRefsOf(G, ref);
  // the side maps' bosses (bosses.js): one figure each, minted through the hero door at `<ref>-foe-<id>`
  steps.push(...sideMapBossSteps(G, ref, { ready: true }));
  const bossRefs = sideMapBossRefs(G, ref);
  // (a metroidvania's castle bosses, each its own figure: metroidvania/bosses.js)
  steps.push(...castleBossSteps(G, ref));
  const castleRefs = castleBossRefs(G, ref);
  // the minigames' keepers (minigames.js): one figure, minted as a hero is, standing at every stall
  // (and the shops' merchant and innkeeper on the battle stages, battles.js: the same figure where the minigames stand
  // one, else the shopkeeper's)
  // (none for the shops where a hub's folk keep them)
  const keeperRef = G.minigames || (shopsOn(G) && !(G.hub && G.characters?.folk)) ? childRef(ref, 'keeper') : null;
  if (keeperRef) {
    const spec = withReact(react, G.minigames ? MINIGAME_KEEPER : SHOP_KEEPER), mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} keeper`, spec };
    steps.push({ key: 'keeper', ref: keeperRef, ready: true, order: { spec, mint, motion: null }, print: fingerprint({ spec }) });
  }
  const MO = mechanicsOrders(G, B.mechanics, { heroRef });
  if (MO) steps.push({ key: 'systems', ref: childRef(ref, 'systems'), ready: ready.systems.ready, ...waits(ready.systems), order: MO.args, print: fingerprint(MO.args) });
  const EO = equipmentOrders(G, ready.equipment);
  for (const m of EO.mints.length ? EO.mints : EO.planned ?? []) {
    steps.push({ key: `gear-${m.class}`, ref: childRef(ref, `gear-${m.class}`), ready: ready.equipment.ready, ...waits(ready.equipment), order: m.args, print: fingerprint(m.args) });
  }
  // the starter gear a world asks for (`equipment.populate`, world-gear.js): made with the table, on the same readiness
  const GO = gearOrders(G, ready.equipment);
  for (const m of GO.mints.length ? GO.mints : GO.planned) {
    steps.push({ key: `stock-${m.id}`, ref: childRef(ref, `stock-${m.id}`), ready: ready.equipment.ready, ...waits(ready.equipment), order: m.args, print: fingerprint(m.args) });
  }
  // the levels: each stage a world the hero pilots (holding its gear when the equipped hero is made), with the systems'
  // play block; then the game over them in the play shell (play-shell.js), its store compiled from the book. Walkable by construction; beatability is
  // audited where the audit can prove it (auditOrder), else the creator's, in play (create_game records the levels as unaudited).
  const equipped = steps.find((s) => s.key === 'hero-equipped');
  const pilot = equipped ? childRef(ref, 'hero-equipped') : heroRef;
  // (the people this run makes with their own reactions: the hero (and equipped), the foe, the keeper; an adopted hero
  // plays the ones it was made with)
  const ownMoves = react ? Object.fromEntries([...(adopted ? [] : [heroRef]), ...(equipped ? [equipped.ref] : []), ...(foeRef && ownFoe && !beastLook(G.battles.foe) ? [foeRef] : []), ...(keeperRef ? [keeperRef] : [])].map((r) => [r, REACT_STATES])) : null;
  if (ownMoves && adopted) { const st = reactStatesOf(isObj(lookup?.heroSpec?.motion) ? Object.keys(lookup.heroSpec.motion) : []); if (st) ownMoves[heroRef] = st; }
  // (the hero's battle moves beside its reactions)
  const ownAll = fightMoves || fieldFight ? ownMoves ?? {} : ownMoves;
  for (const [r, st] of Object.entries(foeOwn)) ownAll[r] = { ...(ownAll[r] ?? {}), ...st };
  if (fightMoves) for (const r of [heroRef, ...(equipped ? [equipped.ref] : [])]) ownAll[r] = { ...(ownAll[r] ?? {}), ...fightMoves.states };
  const heroGaits = rowGaits(adopted ? null : G, gaitsOf(equipped ? equipped.order.spec : adopted ? lookup?.heroSpec : { ...hero.spec, ...(hero.motion ? motionFields(hero.motion) : {}) }));
  // (the hero's stature once it is made: its stored row's, the door's lookup; the levels' hero collides as tall as it stands)
  const heroStature = Number.isFinite(lookup?.stature) ? lookup.stature : null;
  // a building by ref is played as it was made: its ref is the level, and no step makes it
  const stages = gameStages(world), levelRefs = stages.map((s) => s.building?.ref ?? childRef(ref, `level-${s.level}-${s.index}`));
  const runScore = scoreOfRun(world, G, ref);
  // the towns' folk (characters.folk, folk-cast.js): each body a step, minted as a hero is, once per town however many
  // stages meet it; none when the world asks for none
  const folks = stages.map((s) => (s.building?.ref ? null : stageFolk(G, s))), folkRef = {};
  // each sidequest in the first town that holds its people (folk-cast.js)
  placeSidequests(folks);
  for (const F of folks) for (const m of F?.bodies.mints ?? []) {
    const key = folkMintKey(F, m);
    if (folkRef[key]) continue;
    folkRef[key] = childRef(ref, key);
    const spec = withReact(react, m.spec), mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} ${m.of}`, spec, ...(m.toon ? { toon: m.toon } : {}) };
    steps.push({ key, ref: folkRef[key], ready: true, order: { spec, mint, motion: null }, print: fingerprint({ spec, ...lit(mint.toon) }) });
    if (ownMoves) ownMoves[folkRef[key]] = REACT_STATES;
  }
  // a book fighting on boards is travelled from its epochs' maps (board-levels.js): each epoch's stages its map's dots, in
  // place of an interconnected world's ways
  const epochs = G.battles?.on === 'board' ? bookEpochs(G, stages) : [];
  const onBoard = epochs.length > 0 && epochs.every((e) => e.at.length <= MAP_DOTS);
  const map = !onBoard && G.topology === 'interconnected' ? mapPlan(G, stages, levelRefs) : null;
  // the story bound to the stages as laid: each stage its moments and people (none: nothing passed, nothing changes)
  const castRefs = Object.fromEntries(Object.keys(GL.characters?.cast ?? {}).map((id) => [id, childRef(ref, `cast-${id}`)]));
  const told = G.story ? bindStory(GL, stages, { castRefs, layout: { stageEnds, stageSpots, stageLane, buildingEnds, buildingSpots }, epochs: onBoard ? epochs : null }) : null;
  // where a scene's has and done read: the store's inventories, its campaign, each level by its last stage's ref
  const store = gameStore(world, B), last = {};
  stages.forEach((s, i) => { last[s.level] = levelRefs[i]; });
  const carryFrom = { items: store.slices.filter((x) => x.kind === 'inventory').map((x) => x.name), campaign: 'campaign', levels: last };
  // the cast who join the hero (characters.cast.<id>.joins): every stage carries them, asleep until they join
  // (a rolled member joining by the default walks the map only where the party does, battles.followers; its level
  // says so as it starts: joinsAt)
  const rolled = new Set(GL.characters?.rolled ?? []);
  const party = Object.entries(GL.characters?.cast ?? {}).filter(([, m]) => m.joins && !m.glow).map(([id, m]) => ({ id, ref: castRefs[id], joins: m.joins, name: m.name ?? id, ...(joinsAt[id] ? { joinsAt: joinsAt[id] } : {}), ...(rolled.has(id) && G.battles?.followers === false ? { walks: false } : {}), ...(m.leaves ? { leaves: m.leaves } : {}) }));
  // the COMPANION LIGHTS (characters.cast.<id>.glow, playscape/ui/lights.js): a solo hero's fairies, never a party: each at
  // the hero's shoulder as a light, from the start or from its joins flag, gone on its leaves flag
  const lights = Object.entries(GL.characters?.cast ?? {}).filter(([, m]) => m.glow).map(([id, m]) => ({ id, ref: castRefs[id], glow: m.glow, ...(m.joins ? { joins: m.joins } : {}), ...(m.leaves ? { leaves: m.leaves } : {}) }));
  // a casting page's people on the field (casting.js): each plays its own moves; its first party and the familiars walk
  // beside the hero from the start (one the page gives a joins flag joins on it, above); a body that does not walk the
  // field yet is left off it
  const castFigures = CG ? Object.fromEntries(CG.members.map((M) => [M.id, M.field])) : null;
  // (battles.followers false: the party fights beside the hero but does not walk the map: none of it stood as a follower)
  if (CG && G.battles?.followers !== false) for (const M of CG.members) if ((M.bond === 'party' || M.bond === 'familiar') && !M.joins && M.field) party.push({ id: M.id, ref: castRefs[M.id], joins: null });
  const lastOf = lastStages(stages);
  // the packs each stage meets, numbered across the game (battles.js)
  // (a building's rooms on the way to its goal room, the goal room its lair: levels.js buildingEnds)
  const ENDS = new Map(), endsOf = (i) => { if (!ENDS.has(i)) ENDS.set(i, stages[i].section === 'building' ? buildingEnds(stages[i]) : stageEnds(stages[i].manifest)); return ENDS.get(i); };
  const plan = G.battles ? battlePlan(G, stages, (i) => roomOf(endsOf(i)), (i) => stages[i].section === 'building') : null, packFrom = [];
  // (each foe kind the packs stand its own figure, in its own look: a beast through the animal door, a person through the
  // hero door with its own reactions where the world's people take blows)
  const kindRefs = {};
  if (plan && !ownFoe) for (const kind of foeKindsOf(G, plan)) {
    const kref = kindRefs[kind] = childRef(ref, `foe-${kind}`), look = foeLookOf(G, kind), title = `${G.name ?? G.id} ${kind}`;
    if (beastLook(look)) { steps.push(beastStep(`foe-${kind}`, kref, look, title, { battle: fieldFight })); continue; }
    // (a people, foes/people.js: a lineage, the beast-kin, the undead: its sheet rolled in the game's setting, then the
    // character the loop makes from it through its own door, its moves on it, as a bestiary people is made)
    if (isPeopleLook(look)) {
      const roll = battlePeopleRoll(G, kind, look), manifest = { kind: 'egocube', roll, moves: peopleMoves }, sheetRef = childRef(ref, `foe-${kind}-sheet`), gear = fieldFight ? foeGearOf(look, kind) : null;
      steps.push({ key: `foe-${kind}-sheet`, ref: sheetRef, ready: true, order: { title: `${title} (sheet)`, manifest }, print: fingerprint(manifest) });
      steps.push({ key: `foe-${kind}`, ref: kref, ready: true, order: { egocube: sheetRef, title, ...geared(gear) }, print: fingerprint({ roll, moves: peopleMoves, ...(gear ? { gear } : {}) }) });
      continue;
    }
    const spec = withFoeFight(withReact(react, look)), mint = { kind: 'layered', via: 'hero', title, spec, ...(spec.head === 'anime' ? { toon: { light: true } } : {}) };
    steps.push({ key: `foe-${kind}`, ref: kref, ready: true, order: { spec, mint, motion: null }, print: fingerprint({ spec, ...lit(mint.toon) }) });
    if (ownMoves) ownMoves[kref] = REACT_STATES;
    if (fieldFight) ownAll[kref] = { ...(ownAll[kref] ?? {}), ...foeFightOf(spec).states };
  }
  stages.reduce((n, _, i) => { packFrom[i] = n; return n + (plan?.[i]?.length ?? 0); }, 0);
  const games = G.minigames ? minigamePlan(G, stages) : null;
  // each area's skirmish (a battle on its first battle's ground, fought again as often as the party likes, drawing from
  // the packs its epoch has met), unless the book's board says none; then each epoch's map, its dots its stages'
  const skirmish = {}, drawOf = {};
  const maps = !onBoard ? [] : epochs.map((e, k) => {
    const local = e.at.map((i) => plan?.[i] ?? []);
    if (G.battles.board?.skirmish !== false) for (const j of skirmishStages(e.at.map((i) => stages[i]), local).slice(0, MAP_DOTS - e.at.length)) {
      const i = e.at[j];
      skirmish[i] = childRef(ref, `level-${stages[i].level}-skirmish`);
      drawOf[i] = epochDraw(G, stages, plan ?? [], e.at);
    }
    const sk = Object.fromEntries(e.at.map((i, j) => [j, skirmish[i]]).filter(([, r]) => r));
    return { ...e, ref: childRef(ref, `map-${k + 1}`), dots: epochDots(e.at.map((i) => stages[i]), e.at.map((i) => levelRefs[i]), local, sk) };
  });
  // the story's epoch slots: an epoch's begin on its map, its end after its last stage's own after
  const endOf = {};
  maps.forEach((m, k) => { const end = told?.byEpoch[k]?.end; if (end?.length) endOf[m.at[m.at.length - 1]] = end; });
  maps.forEach((m, k) => {
    const M = mapLevelOrder(G, { ref: m.ref, dots: m.dots, name: m.name, seed: `map-${k + 1}`, geocube: stages[m.at[0]].manifest?.geocube, scenes: told?.byEpoch[k]?.begin ?? [] });
    steps.push({ key: `map-${k + 1}`, ref: m.ref, ready: ready.systems.ready, ...waits(ready.systems), order: M.args, print: fingerprint(M.args) });
  });
  stages.forEach((s, i) => {
    if (s.building?.ref) return;
    const st = told?.byStage[`${s.level}/${s.node}`];
    // a book fighting on boards: a stage that meets packs is a tactics battle on its own ground, the whole level
    // (board-levels.js), its party standing as the hero and the cast themselves
    if (G.battles?.on === 'board' && plan?.[i]?.length) {
      const L = boardLevelOrder(G, s, { ref: levelRefs[i], packs: plan[i], seed: i + 1, ...(onBoard ? { exit: 'map' } : {}), scenes: [...(st?.scenes ?? []), ...(endOf[i] ?? [])], figures: { hero: pilot, ...Object.fromEntries(party.map((m) => [m.id, m.ref])) } });
      steps.push({ key: `level-${s.level}-${s.index}`, ref: levelRefs[i], ready: ready.systems.ready, ...waits(ready.systems), order: L.args, print: fingerprint(L.args) });
      if (skirmish[i]) {
        const W = boardLevelOrder(G, s, { ref: skirmish[i], title: `${G.name ?? G.id} · ${s.level} · wilds`, draw: drawOf[i], seed: `${s.level}-skirmish`, exit: 'map', figures: { hero: pilot, ...Object.fromEntries(party.map((m) => [m.id, m.ref])) } });
        steps.push({ key: `level-${s.level}-skirmish`, ref: skirmish[i], ready: ready.systems.ready, ...waits(ready.systems), order: W.args, print: fingerprint(W.args) });
      }
      return;
    }
    const fight = plan?.[i] ? (ends) => partyCast(G, s, ends, { ref: foeRef, keeper: keeperRef, ...(ownFoe ? {} : { refs: kindRefs }), packs: plan[i], from: packFrom[i], seed: (Number.isInteger(G.seed) ? G.seed : 1) * 101 + i }) : null;
    // its minigames' stalls beside its fights (the bag carried by the fights' when there are any)
    const stall = games?.[i] ? (ends) => minigameCast(G, s, ends, { ref: keeperRef, games: games[i], bag: !fight }) : null;
    // the hub's market: its merchant and inn on the hub's first stage (battles.js hubCast)
    const market = G.hub === s.level && shopsOn(G) && (keeperRef || folks[i]) && stages.findIndex((x) => x.level === s.level) === i ? (ends) => hubCast(G, s, ends, { keeper: keeperRef, folk: !!folks[i] }) : null;
    // its foes (foes.js) and its town's folk beside them; either alone keeps its goal's own cast beside it (an extra
    // stands in place of the goal's cast: levels.js)
    // (the hero's hp is its body's own where the systems bind the hp stat to it and no battle on the stage reads the
    // level's: fail-on-death and the hazards on the body, a touch's cost the same share of its hp; foes.js onBody)
    // (a world on lives, mechanics.lives, has no hp to bind: a touch costs a life, the level's lives mechanic's)
    // (a deathmatch keeps its own hp, its falls and its comebacks: frags', never the body's)
    const hpBase = !fight && !G.levels[s.level]?.goal?.boss && G.levels[s.level]?.deathmatch === undefined && G.levels[s.level]?.mash === undefined && G.levels[s.level]?.race === undefined && !G.mechanics?.lives ? bodyHpBase(B.mechanics) : null;
    const GA0 = goalArgs(G, s, lastOf, ref, { fought: !!fight, ride: BR.ride }), GA = hpBase && GA0.goal ? { ...GA0, goal: (ends) => onBody(GA0.goal(ends), hpBase).mechanics } : GA0;
    const hostile = hostileOf(G, s, foeRefs, true, lastOf[s.level] === s.index, hpBase ? onBody([{ kind: 'fail-on-death', hits: LEVEL_GOAL.hit }], hpBase).hurt : null);
    const mintOf = folks[i] ? new Map(folks[i].bodies.mints.map((m) => [m.key, m])) : null;
    const folk = folks[i] ? folkExtra(folks[i], (k) => folkRef[folkMintKey(folks[i], mintOf.get(k))], { shops: market ? hubFolkShops(G) : null, talk: G.ui !== undefined ? 'box' : 'menu' }) : null;
    // (the cars its town or district parks, its hero's to get into, cars.js: a walked town's and district's stage)
    // (and, where a driving job is given on it, its depot's vehicles of that job's fleet: jobsified.js)
    const cars = s.section === 'geotown' || s.section === 'geocity' ? carsExtra({ roles: shiftRoles(G.errands, s.level), issue: (ends) => issuedOf(ends, G.errands, s.level), operate: (ends) => operatedOf(ends, G.errands, s.level) }) : null;
    const goalCast = (hostile || folk || cars) && !fight && !stall && !market ? GA.goalCast : null;
    // (the people of its pavements, people.js: a district's; rolled by the world's keys, worn by its scene's walkers)
    // (as many sixes of different people as its crowd rolls, geocity/crowd.js: a busy downtown two, a packed one three)
    const geo = s.section === 'geocity' ? G.levels[s.level]?.geocity ?? {} : null;
    const people = geo ? peopleExtra(G, { sets: crowdSets(geo), realistic: peopleOf(geo) === 'realistic', locale: geo.mix ?? null }) : null;
    // (a side map's last boss or a mid-stage arena: side-map/boss-cast.js)
    const sideMap = s.section === 'sidemap' ? G.levels[s.level]?.sidemap : null;
    const sideBoss = sideMap && (sideMap.boss || sideMap.zones.some(z => z.mini)) ? (ends) => sideMapBossCast(G, ends, { refs: bossRefs, ...(heroStature ? { stature: heroStature } : {}) }) : null;
    // (an office tower's desk, temp-agency.js: its shift's round in the ground floor's office, reception's word)
    // (City Hall's clerk's desk the same, its shift work orders, municipal.js)
    const desk = s.desk ? (ends) => deskCast(G, s, ends) : s.clerk ? (ends) => deskCast(G, s, ends, CLERK_DESK) : null;
    const extra = composeExtras(fight, stall, market, goalCast, folk, hostile, cars, people, sideBoss, desk);
    // (a stage with cars says its key: the same press gets in and out)
    const fights = extra ? { extra, ...(fight ? { legend: 'P  party' } : cars ? { legend: 'E  car' } : {}) } : {};
    // a walked stage's story slots: its before at its start, its after (and its epoch's end) at its exit
    const sl = walkedSlots(st, endOf[i], s);
    const L = stageLevelOrder(G, s, { ref: levelRefs[i], heroRef: pilot, ...(BR.ride && drives(s) ? { ride: BR.ride } : {}), ...(costar ? { costar } : {}), ...(s.section === 'street' || G.factions || G.law ? { foeRefs } : {}), ...(steps.some((x) => x.key === 'hero-sheathed') ? { sheathRef: childRef(ref, 'hero-sheathed') } : {}), ...(steps.some((x) => x.key.startsWith('hero-held-')) ? { heldRefs: Object.fromEntries(steps.filter((x) => x.key.startsWith('hero-held-')).map((x) => [x.key.slice(10), x.ref])) } : {}), ...(ownAll ? { moves: ownAll } : {}), ...GA, ...(heroGaits ? { heroGaits } : {}), ...(heroStature ? { heroStature } : {}), mechanics: B.mechanics, carryFrom, ...(map ? { map: map[i] } : {}), ...(sl ? { story: sl } : {}), ...(party.length ? { party } : {}), ...(lights.length ? { lights } : {}), ...(castFigures ? { castFigures } : {}), ...cityRefsOf(stages, levelRefs, s), ...fights, ...sheetOf(G, s, runScore), ...gunnerRefOf(G, ref), ...(s.section === 'metroidvania' && Object.keys(castleRefs).length ? { castleBossRefs: castleRefs } : {}) });
    // (a party RPG marks no way out: no flag over its exits, the road or the door itself the way on)
    if (G.battles && G.battles.on !== 'board') L.args = unmarked(L.args);
    // (what each member wears, seen: its looks on its figure, the page showing the one its armour names: wardrobe.js)
    if (looks && L.args?.manifest) L.args = { ...L.args, manifest: wearLooks(L.args.manifest, looks) };
    // (and the hero's skins on its figures, the page swapping to the one the shell's wardrobe names: hero-wardrobe.js)
    if (Object.keys(skinRefs).length && L.args?.manifest) L.args = { ...L.args, manifest: wearSkins(L.args.manifest, skinRefs) };
    // (and the story's outfit, worn on its level from the start and cast off at its moment: hero-wardrobe.js `opening`)
    for (const [id, S] of Object.entries(wardrobeOf(G) ?? {})) if (S.opening?.level === s.level && skinRefs[id] && L.args?.manifest) L.args = { ...L.args, manifest: wearOpening(L.args.manifest, id, S.opening.until) };
    // on an epoch's map, a level won goes back to the map
    if (onBoard) L.args = toMap(L.args);
    steps.push({ key: `level-${s.level}-${s.index}`, ref: levelRefs[i], ready: ready.systems.ready, ...waits(ready.systems), order: levelInked(G, levelLit(G, levelBaked(G, L.args))), print: levelPrint(G, levelInked(G, levelLit(G, levelBaked(G, L.args))), hostile), ...(L.laws ? { laws: L.laws } : {}) });
  });
  // (the game made of the accepted levels only, when the ledger names them: composedStages; none accepted, no game yet)
  const C = composedStages(stages, levelRefs, map, onBoard ? undefined : composite);
  if (C.stages.length && (!G.campaign || C.stages.some(s => s.level === G.campaign.opening.id))) {
    const campaign = G.campaign ? compileSideCampaign(G.campaign, G.id, id => C.refs[C.stages.findIndex(s => s.level === id)]) : null;
    const links = onBoard ? [] : gameLinks(C.stages, C.refs);
    const theme = paletteTheme(G);
    // (a megaworld's core is the game's end, its rings the shell's atlas, as a world without a book has them below)
    const final = campaign?.fortress?.ref ?? (onBoard ? levelRefs[maps[maps.length - 1].at.slice(-1)[0]] : coreOf(G.megaworld, C.stages, C.refs));
    const atlas = !onBoard && G.megaworld ? atlasOf(G.megaworld, C.stages, C.refs) : null;
    // (a megaworld that keeps save points offers save slots at its title: game-manifest.js `slots`)
    const slots = atlas && G.megaworld.saves?.length ? SAVE_SLOTS : null;
    // (and a party RPG's round, its battles fought on the field and lost as a defeat, ends a lost fight in a GAME OVER:
    // never kept, continued from where the journey was last kept, game-manifest.js `gameOver`)
    const gameOver = !!atlas && !!G.battles && G.battles.on !== 'board' && (G.battles.rules?.defeat ?? 'fail') === 'fail';
    // (a world with a STORY told in missions, errand.js `mission`, and no front of its own: a title in the lower third,
    // continue (the level's own save), a new game, options and the credits, the last mission's win the end card)
    // (its credits, credits.js: the roll read from the recipe on its front, a front of their own where it has none)
    const front0 = creditedFront(world, stagedFront(world, G.front ?? (G.errands?.some((E) => E.mission) ? STORY_FRONT : null)));
    const front = campaign ? { ...front0, menu: [...new Set(['play', ...(front0?.menu ?? ['options'])])] } : front0;
    const game0 = { title: G.name ?? G.id, store: gameStore(world, B), levels: onBoard ? epochLevels(stages, levelRefs, maps, G) : campaign ? [campaign.opening, ...campaign.worlds, ...(campaign.fortress ? [campaign.fortress] : [])].filter(r => r.ref).map(r => ({ ref: r.ref, title: r.name ?? G.levels[r.id].name ?? r.id })) : gameLevels(C.stages, C.refs, C.map), ...(campaign ? { campaign } : {}), ...(atlas ? { atlas } : {}), ...(slots ? { slots } : {}), ...(gameOver ? { gameOver: true } : {}), ...(battleNaming(G) ? { naming: battleNaming(G) } : {}), ...(final ? { final } : {}), ...(links.length ? { links } : {}), allow_unaudited: true, ...(theme ? { theme } : {}), shell: 'play', ...shellUi(G), ...(G.screen ? { screen: G.screen } : {}), ...(front ? { front } : {}), ...(G.hud ? { hud: G.hud } : {}), ...(Object.keys(skinRefs).length ? { wardrobe: wardrobeMenu(G) } : {}) };
    // THE GAME'S FLOW (game-flow.js): the world's own, its levels the refs of their first stages and a story moment's
    // cinematic on the stage the moment is bound to; else the flow the game has always had, with the story's opening,
    // prologue and ending placed in it (story.js GAME_SLOTS; the main quest's ending, played as a moment, when the story
    // has none); nothing to say, no flow key
    const S0 = onBoard ? stages : C.stages, R0 = onBoard ? levelRefs : C.refs;
    const boundRef = (id) => { const b = (told?.bound ?? []).find((x) => x.id === id && x.level); const k = b ? S0.findIndex((st) => st.level === b.level && st.node === b.node) : -1; return k >= 0 ? R0[k] : null; };
    const firstRef = (level) => { const k = S0.findIndex((st) => st.level === level); return k >= 0 ? R0[k] : null; };
    const cinematics = Object.fromEntries(Object.entries(storyCinematics(G)).map(([slot, c]) => [slot, c.slides ? { slides: c.slides } : { scene: c.scene, stage: boundRef(c.scene) }]).filter(([, c]) => c.stage || c.slides));
    let flow = null;
    if (G.flow === FLOW_IN_PLAY) {
      // STARTED IN PLAY (flow.js startInPlay): the flow this game's own front, levels, links and map make, begun at an
      // opening cutscene (the story's opening moment where it has one, else the empty slot) and straight into the game
      const { opening, ...rest } = cinematics;
      // (a world that names its own front starts at that title, and its New Game plays the opening: title first)
      flow = startInPlay(defaultFlow({ ...game0, cinematics: rest }), opening ?? {}, { title: isObj(G.front) });
    } else if (G.flow) {
      const m = flowToRefs(G.flow, firstRef);
      // (a cutscene made of a directed scene is staged as a cinematic is: on the stage its moment is bound to)
      const staged = (st) => ((st.kind === 'cinematic' || st.kind === 'cutscene') && st.scene && boundRef(st.scene) ? { ...st, stage: boundRef(st.scene) } : st);
      if (!m.missing.length) flow = { ...m.flow, steps: Object.fromEntries(Object.entries(m.flow.steps).map(([id, st]) => [id, staged(st)])) };
    }
    if (!flow && (campaign || Object.keys(cinematics).length)) flow = defaultFlow({ ...game0, cinematics });
    // (a story slide's plate that names a character of the game, `who`, settled to the sketch the run makes of it: the
    // hero equipped (or as made), in a wardrobe skin it `wear`s, or a cast member; cut out of it when painted,
    // game/flow-plates.js castPlates)
    if (flow) flow = castPlates(flow, (who, wear) => {
      const base = steps.some((st) => st.key === 'hero-equipped') ? 'hero-equipped' : 'hero';
      const key = who === 'hero' ? (wear ? skinStepKey(base, wear) : base) : `cast-${who}`;
      return steps.find((st) => st.key === key)?.ref ?? (who === 'hero' && !wear ? heroRef : null);
    });
    // THE SET-UP (setup.js): what is asked before a level loads, on every level step that asks nothing of its own
    // (an option's picture naming one of the world's heroes, `art: 'hero'`, the ref it stands as)
    if (G.setup) flow = withSetup(flow ?? defaultFlow(game0), setupArt(G.setup, { hero: heroRef, costar: costar?.ref }));
    // (a world whose every level is a street with scenes: each level's turn calls them, arrive as play starts, leave
    // once it is won; quick.js withStreetScenes)
    if (C.stages.length && C.stages.every((s) => s.section === 'street' && s.manifest?.brawl?.practice?.street?.scenes)) flow = withStreetScenes(flow ?? defaultFlow(game0));
    const game = withCues(steps, flow ? { ...game0, flow } : game0, runScore, G, ref);
    steps.push({ key: 'game', ref: childRef(ref, 'game'), ready: ready.systems.ready, ...waits(ready.systems), order: game, print: fingerprint(game) });
    steps.push(...composedAudits(auditSteps(steps, stages), C, onBoard ? undefined : composite));
  }
  return steps;
}

// a level's exits unmarked (game/mechanic-decor.js): a trail's in its game, a building's on the level it lowers
function unmarked(args) {
  const m = args.manifest;
  if (Array.isArray(m?.game?.mechanics)) return { ...args, manifest: { ...m, game: { ...m.game, mechanics: m.game.mechanics.map((x) => (x.kind === 'reach-exit' ? { ...x, marker: false } : x)) } } };
  if (m?.level && typeof m.level === 'object') return { ...args, manifest: { ...m, level: { ...m.level, marker: false } } };
  return args;
}

// a walked stage's slots, as the walk plays them: before as it starts, after as the hero comes to its exit
export function walkedSlots(st, end, stage) {
  const scenes = [...(st?.scenes ?? []), ...(end ?? [])];
  if (!scenes.some((sc) => sc.when?.on === 'slot:before' || sc.when?.on === 'slot:after')) return st;
  const exit = stageEnds(stage.manifest).exit;
  const as = (sc) => (sc.when?.on === 'slot:before' ? { ...sc, when: { start: true } } : sc.when?.on === 'slot:after' ? { ...sc, when: { enter: { at: [exit[0], exit[1]], r: 4 } } } : sc);
  return { cast: [], ...(st ?? {}), scenes: scenes.map(as) };
}
// a level on an epoch's map is left, when its way out is reached, back to the map
const toMap = (args) => ({ ...args, manifest: { ...args.manifest, game: { ...args.manifest.game, mechanics: args.manifest.game.mechanics.map((m) => (m.kind === 'reach-exit' && !m.exit ? { ...m, exit: 'map' } : m)) } } });
// the epochs' levels: each epoch its map then its dots' levels, the first map where the game starts; a map's ways out its
// dots, a dot's opening when the story dot before it is won; each dot's level its one way back to its map, but an
// epoch's last stage's, which leads on to the next epoch's map (the final epoch's, back to its own: the map before the
// end, open for what is left)
function epochLevels(stages, refs, maps, G) {
  const titleOf = (d) => { const i = refs.indexOf(d.ref); return i >= 0 ? stageTitle(stages[i]) : d.name; };
  return maps.flatMap((m, k) => {
    const refOf = Object.fromEntries(m.dots.map((d) => [d.id, d.ref])), end = refs[m.at[m.at.length - 1]], on = maps[k + 1]?.ref ?? m.ref;
    const exits = m.dots.map((d) => ({ id: d.id, to: d.ref, ...(d.gate ? { gate: { completed: refOf[d.gate] } } : {}) }));
    return [{ ref: m.ref, title: `${G.name ?? G.id} · ${m.name}`, exits }, ...m.dots.map((d) => ({ ref: d.ref, title: titleOf(d), exits: [{ id: 'map', to: d.ref === end ? on : m.ref }] }))];
  });
}

// a city segment's neighbours' levels by segment id, so its portals lead to the levels made beside it
const cityRefsOf = (stages, refs, s) => (s.section === 'city' ? { cityRefs: Object.fromEntries(stages.map((x, j) => [x, refs[j]]).filter(([x]) => x.level === s.level).map(([x, r]) => [x.node, r])) } : {});

/** The story bound to the world as it lays now: { bound: [{ id, level, node, place? }], unplaced: [{ id, why }],
 * unset? (with quests: the steps whose flag nothing in the story sets), notes? (the director's notes on its scripts, as
 * each is blocked on its stage), open? (the moments still to write, placed and laid nowhere), write? and advice? (the
 * scenario doctor's, scenario/moment.js: the brief the next moment is written from, and what a written moment's block
 * says of it) }, or null when the world has no story and no quests. What design_game and the bible report. */
export function storyReport(world, { ref = 'gw' } = {}) {
  const G = laidCasting(readGameworld(world));
  if (!G.story && !G.quests) return null;
  const castRefs = Object.fromEntries(Object.keys(G.characters?.cast ?? {}).map((id) => [id, childRef(ref, `cast-${id}`)]));
  const stages = gameStages(world), epochs = G.battles?.on === 'board' ? bookEpochs(G, stages) : [];
  const { bound, unplaced, unset, notes, open, acted } = bindStory(G, stages, { castRefs, layout: { stageEnds, stageSpots, stageLane, buildingEnds, buildingSpots }, epochs: epochs.length && epochs.every((e) => e.at.length <= MAP_DOTS) ? epochs : null });
  // THE WRITING (scenario/moment.js): the moments still to write, the first with the brief it is written from, and what
  // a written moment's block says of it (its beats never agreed, its budget passed); none where no moment asks
  const writing = open || acted ? storyBriefs(G, { open, acted, order: (Array.isArray(world.story) ? world.story : []).map((m) => m?.id) }) : null;
  return { bound, unplaced, ...(unset ? { unset } : {}), ...(notes ? { notes } : {}), ...(open ? { open } : {}), ...(writing ?? {}) };
}

/** LEVEL GOALS (a level's `goal`, world.js): each stage its goal's mechanics and its cast (quick.js levelGoalMechanics,
 * levelGoalCast), the boss at the end of its level's last stage (`lastOf`: each level's last stage that takes a goal),
 * a sneak's guards on every stage's beats (quick.js guardPosts, one figure for them all at `<ref>-guard`); a level with
 * none passes nothing, so it lays as it always did (reach its exit). */
/** The level of each chapter's last quest, in the acts' (or chapters') order: its last built beat's level (`as: { level }`,
 * or the level a run laid from its words, named for the beat), where it is one played: a chapter's dungeon, the quest a
 * party member joins for (a town's quests to its plains and its woods walked solo first); a world with no main quest has
 * a chapter a level. */
function chapterLevels(world, played) {
  const Q = world.mainQuest, parts = Q && (Q.acts ?? Q.chapters);
  if (!Array.isArray(parts) || !parts.length) return played;
  const playedSet = new Set(played);
  return parts.map((A) => (A.beats ?? []).filter((B) => B && B.built !== false).map((B) => B.as?.level ?? B.id).filter((lv) => playedSet.has(lv)).at(-1)).filter(Boolean);
}
const bossed = (G) => G.ids.some((id) => G.levels[id].goal?.boss);
// the cameras that watch a hero (levels.js levelOrder refuses them without one)
const HERO_CAMERAS = Object.freeze(['top-down', 'side', 'third-person', 'fixed', 'follow', 'orbit']);
const guarded = (G) => G.ids.some((id) => G.levels[id].goal?.guards);
const lastStages = (stages) => { const out = {}; for (const s of stages) if (s.section !== 'interior' && !s.building?.ref) out[s.level] = s.index; return out; };
function goalArgs(G, s, lastOf, ref, { fought = false, ride = null } = {}) {
  // A DEATHMATCH (levels.<id>.deathmatch, a book level form): the quick door's match from the level's own words, its bots
  // the world's gunner (gunnerStep), its pilot armed as the quick deathmatch's
  // A RACE (levels.<id>.race, on a roadway): the quick door's race from the level's words and the world's ride, its laps and
  // checkpoints the roadway's, its rivals on the grid driving the ride's rule (raceCast)
  const RC = G.levels[s.level]?.race;
  if (RC !== undefined && ride) {
    const Q = { goal: 'race', ...G.ride, ...(RC === true ? { rivals: 3 } : { rivals: RC.rivals ?? 3, ...(RC.laps !== undefined ? { laps: RC.laps } : {}) }) };
    return { goal: (ends) => goalMechanics(Q, ends), goalCast: (ends) => raceCast(Q, ends, ride) };
  }
  // A PARTY ROUND (levels.<id>.mash): mechanics.js mash, its window (10 s) or its race the level's
  const MS = G.levels[s.level]?.mash;
  if (MS !== undefined) {
    const M = MS === true ? {} : MS;
    return { goal: () => [{ kind: 'mash', seconds: M.seconds ?? 10, ...(M.to !== undefined ? { to: M.to } : {}) }], legend: 'A / Space  mash' };
  }
  const DM = G.levels[s.level]?.deathmatch;
  if (DM !== undefined) {
    const D = { goal: 'deathmatch', ...(DM === true ? {} : DM), ...(G.camera ? { camera: G.camera } : {}) }, bots = childRef(ref, 'foe-gunner');
    return { goal: (ends) => goalMechanics(D, ends), goalCast: (ends) => deathmatchCast(D, ends, bots, { hero: !!G.characters?.hero, camera: G.camera }), legend: deathmatchLegend(D) };
  }
  // an airspace is flown for its flight goal (flight-goal.js), the one the quick door's flights read: its own, or what
  // the airspace has (its course, its trench); one with neither is flown to its exit, as before
  const A = G.levels[s.level]?.airspace;
  if (A !== undefined) {
    // (a frame's level is fought for its operation, frame-goal.js: its groups stood, its tasks on the objectives)
    if (A.frame !== undefined && G.levels[s.level].goal?.operation !== undefined) {
      const O = readOperation(G.levels[s.level].goal.operation, `levels.${s.level}.goal.operation`);
      // (told on the holo table before the drop, a frame's `briefing`: campaign/operation-brief.js, the field's own ground)
      const brief = A.frame.briefing ? operationBriefingData(G, s.level) : null;
      return { goal: (ends) => operationMechanics(O, ends), goalCast: (ends) => ({ ...operationCast(O, ends), ...(brief ? { briefing: brief } : {}) }) };
    }
    const F = G.levels[s.level].goal?.flight !== undefined ? readFlightGoal(G.levels[s.level].goal.flight, `levels.${s.level}.goal.flight`) : defaultFlightGoal(A);
    if (!F) return {};
    const legend = flightLegend(F);
    return { goal: (ends) => flightGoalMechanics(F, ends), goalCast: (ends) => flightGoalCast(F, ends), ...(legend ? { legend } : {}) };
  }
  const goal = G.levels[s.level]?.goal, foes = G.levels[s.level]?.foes !== undefined;
  if (goal?.deliver) return { goal: (ends) => deliveryRules(goal.deliver, ends) };
  if (!goal && !foes) return {};
  const last = lastOf[s.level] === s.index;
  let own = {};
  // its TASKS (tasks.js): its fights laid in its building's rooms, the wave gauntlet over them the level's end
  if (goal?.tasks) {
    const L = layTasks(G, s.level, s);
    return L.mechanic ? { goal: () => [{ ...L.mechanic, audit: L.audits[0] }], ...(L.start ? { start: L.start } : {}) } : {};
  }
  if (goal) {
    const boss = goal.boss ? childRef(ref, 'foe') : null;
    const guards = goal.guards ? { guards: { ref: childRef(ref, 'guard'), posts: (ends) => guardPosts({}, ends) } } : {};
    own = { goal: (ends) => levelGoalMechanics(goal, ends, { last }), goalCast: (ends) => levelGoalCast(goal, ends, { last, ref: boss, look: G.battles?.foe }), ...guards, ...(goal.collect ? { legend: 'I  bag' } : {}) };
  }
  if (!foes) return own;
  // a level's foes (foes.js): on a stage where they stand, the hero's hp takes their hits (the goal's own hp when it has
  // one); a stage they do not reach plays its goal as before. On a stage the party battles are fought on, the battle's
  // own fail-on-death is the level's end: the foes stand and are cleared, their hits taking no second hp
  const mech = (ends) => levelGoalMechanics(goal ?? {}, ends, { last });
  return { ...own, goal: (ends) => (foePlacements(G, s.level, { ...ends, node: s.node }).length ? withFoeWin(G, s.level, { ...ends, node: s.node }, fought ? mech(ends) : withFoeHits(mech(ends), { bar: !!genreHero(G) })) : mech(ends)) };
}
/** The bestiary's figures (foes.js): a beast for each entry some level stands, at `<ref>-foes-<id>`, made through the
 * animal door with its skin's oozes (a person dressed as a crew's through the hero door), in the WORLD'S LOOK (cast-setting.js settingOfGame: its tradition's light, and what
 * an ooze makes dressed from its kit's ramps, the colour theorist's when the world names a palette, and its own coat
 * taken to them: animal.js `coat: 'world'`), as its people are;
 * and the refs each stage's foes stand on. */
const foeSteps = (G, ref, ready, ids = null) => {
  // (its coat in the world's colours too, where the world has ramps: a foe belongs to its world's palette)
  const setting = settingOfGame(G), coat = setting.ramps?.length ? { coat: 'world' } : {}, hench = bookRail(G);
  return (ids ?? fieldedIds(G)).flatMap((id) => {
    const entry = bestiaryOf(G)[id], title = `${G.name ?? G.id} ${id}`;
    // (a model made elsewhere is made by no step: it stands on the sketch its model is bound onto)
    if (isModel(entry)) return [];
    // (nor a drone: its figure is its groundforce card, drawn on the page, bot-spec.js droneUnit)
    if (isDrone(entry)) return [];
    // a BOT (bots.js): the hero door's, made from its row (bot-spec.js botSpec), its reactions on it, as a dressed grunt is
    if (isBot(entry)) {
      const gaitsB = gaitRouted(G), thrownB = foeThrowOf(entry), spec0 = withReact(true, botSpec(entry.skin.bot));
      const spec = gaitsB || thrownB ? { ...spec0, motion: { ...(spec0.motion ?? {}), ...(gaitsB ? foeWalkOf(entry) : {}), ...(thrownB ? { [thrownB]: true } : {}) } } : spec0;
      return [{ key: `foes-${id}`, ref: childRef(ref, `foes-${id}`), ...ready, order: { spec, mint: { kind: 'layered', via: 'hero', title, spec }, motion: null }, print: fingerprint({ spec }) }];
    }
    // an EBON PRAETOR (praetors.js): its figure the hero door's, made from its row's words (the person's drawing, read),
    // its reactions on it, as a castle's boss is made (castleBossStep)
    // (baked in its arena's light, its finish's door words in its spec: ebon-levels.js praetorLook)
    if (PRAETORS[id]) { const spec = withReact(true, praetorLook(id).spec), mint = { kind: 'layered', via: 'hero', title, spec }; return [{ key: `foes-${id}`, ref: childRef(ref, `foes-${id}`), ...ready, order: { spec, mint, motion: null }, print: fingerprint({ spec }) }]; }
    // (nor a boss of the boss shelf: its figure is built on the page, gameworld/beast-boss.js)
    if (isDirected(entry)) return [];
    // (a routed rail's foe is made with gaits of its own: foe-families.js)
    const gaits = gaitRouted(G);
    if (!isPeople(entry)) return [{ ...beastStep(`foes-${id}`, childRef(ref, `foes-${id}`), { ...foeLook(entry), setting, ...coat, ...(gaits ? { gait: foeGaitOf(entry) } : {}) }, title), ...ready }];
    // a person dressed as a crew's (foes/dress.js): the hero door's grunt, its reactions on it, as a quick game's guard is
    // made (guardStep)
    if (isDressed(entry)) {
      const thrownD = foeThrowOf(entry), spec0 = withReact(true, dressOf(G, id, entry).mint.spec);
      const { mint: M } = dressOf(G, id, entry), spec = gaits || thrownD ? { ...spec0, motion: { ...(spec0.motion ?? {}), ...(gaits ? foeWalkOf(entry) : {}), ...(thrownD ? { [thrownD]: true } : {}) } } : spec0, mint = { ...M, spec };
      return [{ key: `foes-${id}`, ref: childRef(ref, `foes-${id}`), ...ready, order: { spec, mint, motion: null }, print: fingerprint({ spec, dress: entry.skin.dress }) }];
    }
    // a person or a people (foes/people.js): its sheet rolled in the game's setting, then the character the loop makes
    // from it through its own door, its moves on it (a fighter's two steps: the sheet, then the character)
    const roll = peopleRollOf(G, id, entry), manifest = { kind: 'egocube', roll, moves: true }, sheetRef = childRef(ref, `foes-${id}-sheet`);
    // (the body its game puts in its henchmen, where the book names one (game-bodies.js): the words it changes over the
    // sheet's person, laid over it when the character is made; a book that names none makes it as before)
    // (and what it carries, its skin's `gear`, foes/people.js: the hero door's words over the rolled person)
    // (and a KIN's dress and size, its skin's `pack`, `adorned` and `body`, foes/packs.js: a pack's adornment by the
    // frame-adorned principles at its rank, read off its own sheet, in the pack's cloth and colours; its size as its
    // tune. A kin the cube would adorn stands BARE where its skin names neither, the wild: its order says so, its print
    // as it was; one `adorned` is dressed as the cube dresses any kin, by its own sheet; one that `wears` pieces of its
    // own wears them on its bare frame, in its sheet's palette)
    const kinSheet = isKin(entry.skin && entry.skin.people) ? rollEgocube(roll) : null;
    // (a kin drawn on the beast's tiered body, egocube/plan.js beastOnTiered, has a body and a head of its own: the
    // henchman's, a person's, is never laid over it, or the tradition's head would meet the kin's skull and the door refuse)
    const onTiered = !!kinSheet && beastOnTiered(kinSheet);
    const body = hench && !onTiered ? henchOverSheet(manifest, hench, setting, G) : null, gear = entry.skin && entry.skin.gear, kin = kinWords(entry.skin, { rank: entry.rank, sheet: kinSheet });
    // (and a thrower's throw, its card's: the hero door's throw on its own rig, foes/attacks.js)
    const thrown = foeThrowOf(entry), motion = gaits || thrown ? { ...(gaits ? foeWalkOf(entry) : {}), ...(thrown ? { [thrown]: true } : {}) } : null;
    const words = body || gear || kin || motion ? { ...(body ?? {}), ...(kin ?? {}), ...(gear ? { gear: structuredClone(gear) } : {}), ...(motion ? { motion } : {}) } : null;
    const bare = kinBare(entry.skin, kinSheet) ? { dress: 'kit' } : {}, adorned = entry.skin && entry.skin.adorned ? { adorned: true } : {};
    // (a TAUR's beast, its skin's `taur`: the body its torso stands on, made as a routed beast is, beside it: figures/taur.js)
    const taur = entry.skin && entry.skin.taur ? [{ ...beastStep(`foes-${id}-taur`, `${childRef(ref, `foes-${id}`)}-taur`, { species: entry.skin.taur, setting, ...coat, gait: { fly: false } }, `${title} (body)`), ...ready }] : [];
    return [
      ...taur,
      { key: `foes-${id}-sheet`, ref: sheetRef, ...ready, order: { title: `${title} (sheet)`, manifest }, print: fingerprint(manifest) },
      { key: `foes-${id}`, ref: childRef(ref, `foes-${id}`), ...ready, order: { egocube: sheetRef, title, ...(words ? { spec: words } : {}), ...bare }, print: fingerprint({ roll, moves: true, ...(words ? { spec: words } : {}), ...adorned }) },
    ];
  });
};
// a routed rail's level LIT BY ITS OWN CUBE (gameworld/foe-families.js): a map page that is no form page asks the cast rig
// for its bodies all the same (`castLight`, world-scene.js), from the level's own cube, so the hero and its foes stand in
// the light and the palette of the level they are on, level by level; a form page's land lights them already. At the
// level's HOUR (its style's, `level.hour`), as its land is lit at it: the bodies at dusk or by night as the land is, never
// at the cube's noon (no hour: as before)
// a level INKED (characters.js `direction.outline`): its bodies drawn with a thin ink round their silhouettes (the page's
// toon ink, bodies only, the silhouette alone), the world's own faces as painted; a level that carries its own ink keeps it
export const levelInked = (G, args) => {
  const O = G?.characters?.direction?.outline, m = args?.manifest;
  return O && m && Array.isArray(m.entities) && !m.toon?.ink ? { ...args, manifest: { ...m, toon: { ...(m.toon ?? {}), ink: { only: 'bodies', lines: false, color: O.colour, widthAbs: O.width } } } } : args;
};
// a level whose characters keep their BAKED light (characters.js `direction.light: 'baked'`): its page lights none of
// its bodies with the form's cast rig (`castLight: false`, world-scene.js), so on a seventh-generation land they stand as
// the sixth draws them; a level that says its own castLight keeps it; on a painted land it changes nothing on the page
export const levelBaked = (G, args) => {
  const m = args?.manifest;
  return G?.characters?.direction?.light === 'baked' && m && Array.isArray(m.entities) && m.castLight === undefined ? { ...args, manifest: { ...m, castLight: false } } : args;
};
export const levelLit = (G, args) => {
  const m = args?.manifest;
  return familyOf(G) && m && m.kind === 'map' && m.level?.geocube !== undefined && m.castLight === undefined ? { ...args, manifest: { ...m, castLight: { cube: m.level.geocube, ...(m.level.hour !== undefined ? { hour: m.level.hour } : {}) } } } : args;
};
// a level's print: its args', and where foes stand its bestiary's (the cast is a function the args' JSON leaves out, so an
// entry's vanish, states or skin changed would leave the level as it was made); a level with none prints as before
const levelPrint = (G, args, hostile) => (hostile ? fingerprint({ args, foes: bestiaryOf(G) }) : fingerprint(args));
// the side maps' bosses: the roster ids their chains name, each minted through the hero door (bosses.js bossSpec)
// (a worker bot, a roster boss with a `workbot` body, is stood as its card's rig: nothing to mint)
const sideMapBossIds = (G) => [...new Set(G.ids.flatMap((id) => { const map = G.levels[id].sidemap; return map ? [map.boss, ...map.zones.map(z => z.mini)] : []; }).filter((id) => id && !BOSSES[id]?.workbot))];
const sideMapBossRefs = (G, ref) => Object.fromEntries(sideMapBossIds(G).map((id) => [id, childRef(ref, `foe-${id}`)]));
// a metroidvania's castle bosses (metroidvania/bosses.js CASTLE_FIGURES): each the box names, made by its door as
// `boss-<id>`, the level standing it in its room once its foes join
const castleBossIds = (G) => figuredBosses(G.ids.flatMap((id) => { const w = G.levels[id].metroidvania; if (!w) return []; const L = isCastle(w) ? layCastle(w) : layBox(w); return L.rooms.filter((r) => r.boss).map((r) => r.boss); }));
// (a boss of a second form, its row's `second`: that form's figure made beside it, `boss-<id>-second`, its ref `<id>:second`)
const castleBossRefs = (G, ref) => Object.fromEntries(castleBossIds(G).flatMap((id) => [[id, childRef(ref, `boss-${id}`)], ...(castleFigure(id, { second: true }) ? [[`${id}:second`, childRef(ref, `boss-${id}-second`)]] : [])]));
const castleBossStep = (key, ref, F, title) => {
  if (F.animal) return beastStep(key, childRef(ref, key), F.animal, title);
  const mint = { kind: 'layered', via: 'hero', title, spec: F.hero };
  return { key, ref: childRef(ref, key), ready: true, order: { spec: F.hero, mint, motion: null }, print: fingerprint({ spec: F.hero }) };
};
const castleBossSteps = (G, ref) => castleBossIds(G).flatMap((id) => {
  const title = `${G.name ?? G.id} ${id.replace(/-/g, ' ')}`, F2 = castleFigure(id, { second: true });
  return [castleBossStep(`boss-${id}`, ref, castleFigure(id), title), ...(F2 ? [castleBossStep(`boss-${id}-second`, ref, F2, `${title} unbound`)] : [])];
});
// (its identity hue the one its level's map holds back for its boss: the dress's, side-map/dress.js; the law that keeps it
// its own reads the map's zones, so the boss stands out of every one of them)
const sideMapBossHue = (G, id) => { const lv = G.ids.find((k) => G.levels[k].sidemap?.boss === id), s = gameStages(G).find((x) => x.level === lv && x.section === 'sidemap'); return s ? sideMapOf({ ...s.manifest, ...(G.feel ? { feel: G.feel } : {}) }).dress.palette.boss : null; };
const sideMapBossSteps = (G, ref, ready) => sideMapBossIds(G).map((id) => {
  const spec = bossSpec(id, { hue: sideMapBossHue(G, id) }), mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} ${BOSSES[id].name}`, spec };
  return { key: `foe-${id}`, ref: childRef(ref, `foe-${id}`), ...ready, order: { spec, mint, motion: null }, print: fingerprint({ spec }) };
});
// the front a story city has unless its world writes one (game/play-front.js): continue, play, options, credits
const STORY_FRONT = Object.freeze({ layout: 'lower-third', credits: Object.freeze({}) });
// the front a game carries where nothing else names one: the world's own, staged, with its credits read from the recipe
// (credits.js); a world with neither a front nor credits carries none, as it always did. `own: false`, a game that never
// carried the world's front (a quick arena's): its credits alone
const credited = (world, G, { own = true } = {}) => { const f = creditedFront(world, own && G.front ? stagedFront(world, G.front) : undefined); return f ? { front: f } : {}; };
const foeRefsOf = (G, ref) => Object.fromEntries(fieldedIds(G).map((id) => [id, isModel(bestiaryOf(G)[id]) ? bestiaryOf(G)[id].skin.meshRef : childRef(ref, `foes-${id}`)]));
// a stage's foes as its extra (foes.js hostileCast), or null when its level stands none
// (and on a level's last stage, its wave gauntlet's foes stood asleep: gauntlet-cast.js; `hurt` a touch's cost on the
// hero's body where the systems bind its hp, foes.js onBody)
const hostileOf = (G, s, refs, hero, last = false, hurt = null) => {
  // (on a side strip the foes fight on its rail, coming in to it from the land behind: foes.js RAIL)
  const rail = s.manifest?.kind === 'geocube' && s.manifest.show === 'side' ? { length: s.manifest.side.length } : null;
  const own = G.levels[s.level]?.foes !== undefined ? (ends) => hostileCast(G, s.level, { ...ends, node: s.node }, { refs, hero, ...(hurt ? { hurt } : {}), ...(rail ? { rail } : {}) }) : null;
  const gauntlet = last && G.levels[s.level]?.goal?.gauntlet ? (ends) => gauntletCast(G, s.level, ends, { refs, hero }) : null;
  const tasks = G.levels[s.level]?.goal?.tasks ? () => tasksCast(G, s.level, s, { refs, hero }) : null;
  return composeExtras(own, gauntlet, tasks);
};
// the base of the stat the systems bind to the hero's body's hp (mechanics.js: bodies.hpMax), or null where none is bound
const bodyHpBase = (M) => { const S = M?.play?.stats, id = S?.bodies?.hpMax; return id ? S.stats.find((x) => x.id === id)?.base ?? null : null; };
/** The boss's figure: a foe rolled in the game's setting as a quick battle's are (cast-setting.js), made through the
 * hero door at `<ref>-foe` (the door makes a `foe` step a figure: design-game.js), one for every boss in the world. */
function bossStep(G, ref, ready) {
  const Q = { goal: 'battle' }, F = quickFigure(G, Q, 'foe', settingOfGame(G, Q));
  const mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} boss`, spec: F.spec, ...(F.toon ? { toon: F.toon } : {}) };
  return { key: 'foe', ref: childRef(ref, 'foe'), ...ready, order: { spec: F.spec, mint, motion: null }, print: fingerprint({ spec: F.spec, ...lit(mint.toon) }) };
}
/** THE BOOK'S RIDE (a designed world's `ride`, 11-28): its hero a vehicle, as the quick door's is (vehicle-registry/ride.js
 * rideOf: an assembled ride minted as its own sketch at `<ref>-ride`, a loft or a machine astride compiled in place); every
 * road and trail stage is driven in it (`drives`). { steps, ride }: no ride said, none. */
const drives = (s) => s.section === 'roadway' || s.section === 'trail';
function bookRide(G, ref, ready) {
  const R = G.ride;
  if (!R) return { steps: [], ride: null };
  const seed = Number.isInteger(G.seed) ? G.seed : 1, rode = rideOf(R);
  if (rode.kind === 'assembly') {
    const rideRef = childRef(ref, 'ride'), build = rideBuild(rode.ride, seed);
    return { steps: [{ key: 'ride', ref: rideRef, ...ready, order: { title: build.title, manifest: build }, print: fingerprint({ ride: R.ride, seed }) }], ride: { ref: rideRef, rule: quickRideRule(R, rideRule(rode.ride, seed)) } };
  }
  return { steps: [], ride: rode.kind === 'loft' ? loftRide(R, rode, seed) : rode.kind === 'cycle' ? cycleRide(R, rode) : null };
}

/** The guards' figure: a sneak's guard rolled in the game's setting, made as the boss is at `<ref>-guard`. */
function guardStep(G, ref, ready) {
  const Q = { goal: 'sneak' }, F = quickFigure(G, Q, 'guard', settingOfGame(G, Q));
  const mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} guard`, spec: F.spec, ...(F.toon ? { toon: F.toon } : {}) };
  return { key: 'guard', ref: childRef(ref, 'guard'), ...ready, order: { spec: F.spec, mint, motion: null }, print: fingerprint({ spec: F.spec, ...lit(mint.toon) }) };
}

/** A mission's foes' figure (mission-level.js): a gunner rolled in the game's setting as a quick shooter's are, made as the
 * guard is at `<ref>-foe-gunner`, one for every mission level in the world (a `foe-*` step: the foes chapter's). */
const missioned = (G) => G.ids.some((id) => G.levels[id].mission !== undefined);
// (a deathmatch level's bots are gunners too: the one figure, made once)
const gunned = (G) => missioned(G) || G.ids.some((id) => G.levels[id].deathmatch !== undefined);
const gunnerRefOf = (G, ref) => (missioned(G) ? { gunnerRef: childRef(ref, 'foe-gunner') } : {});
function gunnerStep(G, ref, ready) {
  const Q = { goal: 'shoot' }, F = quickFigure(G, Q, 'gunner', settingOfGame(G, Q));
  const mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} gunner`, spec: F.spec, ...(F.toon ? { toon: F.toon } : {}) };
  return { key: 'foe-gunner', ref: childRef(ref, 'foe-gunner'), ...ready, order: { spec: F.spec, mint, motion: null }, print: fingerprint({ spec: F.spec, ...lit(mint.toon) }) };
}

/** A world before its people's steps: no character book, so no hero and no systems. Each stage a level walked in first
 * person (the walker stageLevelOrder lays when no hero is named), then the game over them in the play shell. A level
 * waits on the world's own parts and its level's (review.js): settled at once in autonomous mode (a composed world),
 * by the creator's verdicts when gated. A world that gains a book is run by runSteps' own path, its levels remade. */
function worldSteps(world, G, ref, composite) {
  const stamps = reviewState(world), at = (id) => stamps.find((x) => x.id === id);
  const settled = (ids) => { const waiting = ids.filter(at).map((id) => ({ id, status: at(id).status })).filter((x) => !['approved', 'auto'].includes(x.status)); return waiting.length ? { ready: false, waiting } : { ready: true }; };
  const ground = ['world', 'nature', 'civilizations', 'key'];
  const steps = [], stages = gameStages(world), levelRefs = stages.map((s) => s.building?.ref ?? childRef(ref, `level-${s.level}-${s.index}`));
  const runScore = scoreOfRun(world, G, ref);
  const map = G.topology === 'interconnected' ? mapPlan(G, stages, levelRefs) : null;
  // a camera that watches a hero waits for one (the form's hero, resonance.js): before its people the world is walked
  // first person, its camera kept for the run that has its hero
  const W = HERO_CAMERAS.includes(G.camera) ? (({ camera: _c, ...g }) => g)(G) : G;
  // a level goal's boss and guards (levels.<id>.goal.boss, .guards): their figures made first, on the world's own parts
  if (bossed(G)) steps.push(bossStep(G, ref, settled(ground)));
  if (guarded(G)) steps.push(guardStep(G, ref, settled(ground)));
  if (gunned(G)) steps.push(gunnerStep(G, ref, settled(ground)));
  steps.push(...foeSteps(G, ref, settled(ground)));
  const BR = bookRide(G, ref, settled(ground));
  steps.push(...BR.steps);
  const foeRefs = foeRefsOf(G, ref);
  const lastOf = lastStages(stages);
  stages.forEach((s, i) => {
    if (s.building?.ref) return;
    // (its foes stand beside its goal's cast; the walker is first person, so it is hit under its eye)
    const GA = goalArgs(G, s, lastOf, ref, { ride: BR.ride }), hostile = hostileOf(G, s, foeRefs, false, lastOf[s.level] === s.index);
    const L = stageLevelOrder(W, s, { ref: levelRefs[i], heroRef: null, ...(BR.ride && drives(s) ? { ride: BR.ride } : {}), ...(s.section === 'street' ? { foeRefs } : {}), ...GA, ...(hostile ? { extra: composeExtras(GA.goalCast, hostile) } : {}), ...(map ? { map: map[i] } : {}), ...cityRefsOf(stages, levelRefs, s), ...sheetOf(G, s, runScore), ...gunnerRefOf(G, ref) });
    steps.push({ key: `level-${s.level}-${s.index}`, ref: levelRefs[i], ...settled([...ground, `level:${s.level}`]), order: levelInked(G, levelLit(G, levelBaked(G, L.args))), print: levelPrint(G, levelInked(G, levelLit(G, levelBaked(G, L.args))), hostile), ...(L.laws ? { laws: L.laws } : {}) });
  });
  const C = composedStages(stages, levelRefs, map, composite);
  if (C.stages.length) {
    const links = gameLinks(C.stages, C.refs), theme = paletteTheme(G);
    const gameBare = { title: G.name ?? G.id, store: gameStore(world, resolveBook(world)), levels: gameLevels(C.stages, C.refs, C.map), ...(G.megaworld ? { atlas: atlasOf(G.megaworld, C.stages, C.refs) } : {}), ...(coreOf(G.megaworld, C.stages, C.refs) ? { final: coreOf(G.megaworld, C.stages, C.refs) } : {}), ...(links.length ? { links } : {}), allow_unaudited: true, ...(theme ? { theme } : {}), shell: 'play', ...shellUi(G), ...(G.screen ? { screen: G.screen } : {}), ...credited(world, G), ...(G.hud ? { hud: G.hud } : {}) };
    // (a world that STARTS IN PLAY, as one laid from a sentence does: flow.js startInPlay over the flow its levels and
    // front make; it has no story yet, so its opening cutscene is the empty slot, passed at once)
    const game0 = withCues(steps, gameBare, runScore, G, ref);
    // (and a flow of its own, game-flow.js: its levels the refs of their first stages, as a world with a book carries it;
    // one that names a level this game has not got is left out, the game playing as it always has)
    const ownFlow = isObj(G.flow) ? flowToRefs(G.flow, (level) => { const k = C.stages.findIndex((st) => st.level === level); return k >= 0 ? C.refs[k] : null; }) : null;
    const flow0 = G.flow === FLOW_IN_PLAY ? startInPlay(defaultFlow(game0), {}, { title: isObj(G.front) }) : ownFlow && !ownFlow.missing.length ? ownFlow.flow : null;
    // (THE SET-UP, setup.js: what is asked before a level loads)
    const flowS = G.setup ? withSetup(flow0 ?? defaultFlow(game0), setupArt(G.setup, { hero: G.characters?.hero?.ref ?? heroRefOf(world, ref), costar: G.characters?.costar?.ref })) : flow0;
    const game = flowS ? { ...game0, flow: flowS } : game0;
    // (a composite's game waits on the levels in it, not on parts the creator is still working one at a time)
    steps.push({ key: 'game', ref: childRef(ref, 'game'), ...settled(Array.isArray(composite) ? stamps.map((x) => x.id).filter((id) => !id.startsWith('level:') || composite.includes(id.slice(6))) : stamps.map((x) => x.id)), order: game, print: fingerprint(game) });
    steps.push(...composedAudits(auditSteps(steps, stages), C, composite));
  }
  return steps;
}

/** The most people rolled for one sport's slots (a side's rank is CAST_POOL): more lanes or seats cycle over them. */
export const ATHLETE_POOL = 4;
/** A side's kit colours past its shirt (contest/team-arena.js SIDE_KITS is the shirt): the second (the shorts, a pattern)
 * and the trim; and the keeper's shirt, a colour neither side wears. */
const SIDE_SECOND = Object.freeze({ a: '#f2f2f2', b: '#1d2433' }), SIDE_TRIM = Object.freeze({ a: '#1d2433', b: '#f2f2f2' });
const KEEPER_SHIRT = Object.freeze({ a: '#2fb34a', b: '#f2c14e' });
/**
 * A sport's athletes (quick.athletes, contest/athletes.js): each slot's character ref in the sim's order, and the steps
 * that make the ones the run makes. Given, the list cycles over the slots: a `{ ref }` is adopted as it stands (never
 * made), a hero-door spec made through the hero door. Absent, they are ROLLED in the game's setting (cast-setting.js:
 * its tradition how a body is drawn, its era, its colours) in the sport's KIT (the hero door's `kit`,
 * sportswear/kits.js): a person per slot up to ATHLETE_POOL, cycled, each in their own colour; a team's sides each a rank
 * of up to CAST_POOL faces in one uniform, its shirt the side's colour, its keeper in a kit of its own. `quick.kits` (a
 * kit's words each, cycled over the sides or the athletes) over the card's. False: none (the arena's stick figures). → { refs: [ref] | null, steps, laws }
 */
/** A chibi athlete: the rolled person's spec on the hero door's chibi build (child-coded: no bust), its head an anime
 * head grown past the build's own, the super-deformed body of a sports cartoon; the kit as rolled. */
export const CHIBI_HEAD = 1.6;
function chibiSpec(spec) {
  const pole = typeof spec.cast === 'string' && ['female', 'male'].includes(spec.cast) ? spec.cast : isObj(spec.cast) && spec.cast.pole ? spec.cast.pole : 'male';
  const { expression: _e, hair, ...rest } = spec;
  return { ...rest, ...(hair ? { hair } : {}), cast: { pole, build: 'chibi' }, head: 'anime', headScale: CHIBI_HEAD };
}

function sportAthletes(G, Q, ref, tradition = null) {
  if (Q.athletes === false) return { refs: null, steps: [], laws: [] };
  // the setting's drawing tradition, the concept's when it names one (anime | western), the world's kit's otherwise
  const inSetting = () => (tradition ? { ...settingOfGame(G, Q), tradition } : settingOfGame(G, Q));
  const T = Q.teams ?? null;
  const slots = Q.goal === 'tabletop' ? { n: 2 } : sportSlots(Q), steps = [], name = G.name ?? G.id, seed = Number.isInteger(G.seed) ? G.seed : 1;
  let thesis = null;
  const stepOf = (key, F) => {
    const mint = { kind: 'layered', via: 'hero', title: `${name} ${key}`, spec: F.spec, ...(F.toon ? { toon: F.toon } : {}) };
    return { key, ref: childRef(ref, key), ready: true, order: { spec: F.spec, mint, motion: null }, print: fingerprint({ spec: F.spec, ...lit(mint.toon) }) };
  };
  // a mascot athlete: rolled from its words in the game's setting, its kit worn as far as its shape allows
  // (sportswear/mascot-kit.js), minted through the creature door as create_character { as: 'mascot' } mints one
  const mascotStep = (key, words, kit, setting, path) => {
    const P = mascotPlanFromSheet(rollMascot({ ...words, seed: words.seed ?? seed, ...(words.seed === undefined && path ? { path } : {}), setting }), { title: `${name} ${key}` });
    const dials = Object.fromEntries((P.after || []).filter((op) => op.op === 'set' && /^\/dials\/[^/]+$/.test(op.path)).map((op) => [op.path.slice(7), op.value]));
    const plan = kit ? mascotKit(P.create.spec.plan, kit) : P.create.spec.plan;
    const mint = { kind: 'layered', via: 'plan', title: P.create.title, spec: { ...P.create.spec, plan, ...(Object.keys(dials).length ? { dials } : {}) } };
    thesis ??= P.thesis;
    return { key, ref: childRef(ref, key), ready: true, order: { mascot: words, mint, motion: null }, print: fingerprint({ mascot: mint.spec }) };
  };
  const keyAt = (k) => (k ? `athlete-${k + 1}` : 'athlete');
  if (Array.isArray(Q.athletes)) {
    let made = 0;
    const setting = Q.athletes.some((e) => e.mascot !== undefined) ? inSetting() : null;
    const pool = Q.athletes.map((e) => {
      if (typeof e.ref === 'string') return e.ref;
      const key = keyAt(made++);
      const st = e.mascot !== undefined ? mascotStep(key, e.mascot === true ? {} : e.mascot, e.kit, setting, `quick/athlete/${made}`)
        : stepOf(key, { spec: e, ...(e.head === 'anime' ? { toon: { light: true } } : {}) });
      steps.push(st);
      return st.ref;
    });
    return { refs: Array.from({ length: slots.n }, (_, i) => pool[i % pool.length]), steps, laws: [] };
  }
  const setting = inSetting(), form = typeof Q.athletes === 'string' ? Q.athletes : null;
  let reads = null, pending = [];
  const roll = (k, opts) => {
    if (form === 'mascot' || opts.brief) {
      // (a rank's members each a mascot of their own in the rank's kit; a person's kit words are the mascot's; a team's
      // `mascot` the brief its side's are rolled from)
      const st = mascotStep(keyAt(k), opts.brief ? { brief: opts.brief } : {}, opts.kit, setting, k ? `quick/athlete/${k + 1}` : 'quick/athlete');
      reads ??= [thesis].filter(Boolean);
      steps.push(st);
      return { ref: st.ref, F: { spec: { kit: opts.kit } } };
    }
    const F = quickFigure(G, Q, 'athlete', setting, { variant: k, ...opts });
    reads ??= F.sheet.reads; pending = [...pending, ...F.pending];
    const G2 = form === 'chibi' ? { ...F, spec: chibiSpec(F.spec), toon: { light: true } } : F;
    const st = stepOf(keyAt(k), G2);
    steps.push(st);
    return { ref: st.ref, F: G2 };
  };
  let refs, says;
  const sport = sportKitOf(Q), own = (i) => (Q.kits ? Q.kits[i % Q.kits.length] : {});
  if (slots.sides && slots.n > 2) {
    // a team: each side a rank in its kit, its faces cycled over its outfield in their roles' order; its keeper (a role
    // named so) in a kit of its own, the soccer keeper's long sleeves and gloves, or its sport's kit in the keeper's colour
    const per = slots.n / 2, keeperAt = (slots.roles ?? []).indexOf('keeper'), field = per - (keeperAt >= 0 ? 1 : 0);
    const faces = Math.min(CAST_POOL, field);
    refs = [];
    let k = 0;
    ['a', 'b'].forEach((side, s) => {
      const kit = { sport, ...(!Q.kits && !SPORT_KITS[sport]?.whites ? { pattern: s ? 'yoke' : 'sides' } : {}), colours: [T?.[s]?.colour ?? SIDE_KITS[side], SIDE_SECOND[side], SIDE_TRIM[side]], ...own(s) }, rank = [], brief = T?.[s]?.mascot;
      for (let i = 0; i < faces; i++) rank.push(roll(k++, { kit, ...(brief ? { brief } : {}), ...(rank.length && form !== 'mascot' && !brief ? { uniform: rank[0].F.spec } : {}) }));
      const keeper = keeperAt >= 0 ? roll(k++, { kit: { sport: sport === 'soccer' ? 'keeper' : sport, colours: [KEEPER_SHIRT[side], SIDE_TRIM[side], SIDE_SECOND[side]] } }).ref : null;
      for (let i = 0, f = 0; i < per; i++) refs.push(i === keeperAt ? keeper : rank[f++ % rank.length].ref);
    });
    says = `two sides of ${faces} ${form === 'mascot' ? 'mascots' : form === 'chibi' ? 'chibi faces' : 'faces'} each, one ${sport} kit a side in its colour${keeperAt >= 0 ? ', a keeper each in a kit of its own' : ''}`;
  } else {
    // one each, the sport's kit in their own colour (or the kits' words, a court's two players one a side)
    // (two sides of one: each player in their side's colour, the graphics' (a team's own when it names one; a sport
    // played in whites wears them whoever plays, the side's colour its trim), its mascot brief for its player; lanes
    // and seats each in their own)
    const sideColour = (k) => (slots.sides ? T?.[k]?.colour ?? SIDE_KITS['ab'[k]] : null), whites = SPORT_KITS[sport]?.whites ? SPORT_KITS[sport].colours : null;
    const sideKit = (k) => (sport === 'track' && !Q.kits ? {
      colours: [Q.broadcast?.sides?.[k] ?? LANE_KITS[k % LANE_KITS.length], '#182238', '#f5f7ff'],
      pattern: k % 2 ? 'band' : 'sides', trim: ['hem', 'shortsStripe'],
    } : !sideColour(k) ? {} : { colours: whites ? [whites[0], whites[1], sideColour(k)] : [sideColour(k)] });
    const pool = Array.from({ length: Math.min(ATHLETE_POOL, slots.n) }, (_, k) => roll(k, { kit: { sport, ...sideKit(k), ...own(k) }, ...(T?.[k]?.mascot ? { brief: T[k].mascot } : {}) }).ref);
    refs = Array.from({ length: slots.n }, (_, i) => pool[i % pool.length]);
    says = `${pool.length} ${form ? `${form} ` : ''}${pool.length === 1 ? 'athlete' : 'athletes'} in ${sport} kit${slots.n > pool.length ? ` over ${slots.n} ${Q.goal === 'meet' ? 'lanes' : 'seats'}` : ''}`;
  }
  const laws = [{ concern: 'cast', law: 'setting', holds: !pending.length,
    says: `the athletes rolled in the game's setting (${[setting.tradition, setting.era, setting.genre].filter(Boolean).join(', ')}): ${says}${reads ? `; ${reads.slice(0, 2).join('; ')}` : ''}${pending.length ? ` (${[...new Set(pending)].join('; ')})` : ''}` }];
  return { refs, steps, laws };
}

/**
 * A sport game's ONE STYLE: its sides' colours (the teams', the broadcast's, else the side kits; a meet's lanes) are the
 * kits', the graphics' and the shell's, the shell's palette solved round them in the venue's light (night and dusk a low
 * key, noon a high one); its athletes drawn in one tradition with the stadium's look. → { theme, law }
 */
function sportStyle(G, Q, manifest, tradition) {
  const B = typeof Q.broadcast === 'object' && Q.broadcast ? Q.broadcast : {};
  const lanes = Q.goal === 'meet' || (() => { try { return resolveSport(Q.sport).shape === 'turns'; } catch { return false; } })();
  const sides = B.sides ?? (lanes ? LANE_KITS.slice(0, 2) : (Q.teams ?? [{}, {}]).map((t, i) => t.colour ?? SIDE_KITS['ab'[i]]));
  const v = manifest.kind === 'stadium' ? { preset: manifest.preset, look: manifest.look ?? STADIUM_PRESETS[manifest.preset]?.look, time: manifest.time ?? STADIUM_PRESETS[manifest.preset]?.time } : null;
  const key = !v ? 'mid' : v.time === 'night' || v.time === 'dusk' ? 'low' : v.time === 'day' ? 'high' : 'mid';
  const theme = gameTheme(solvePalette({ seed: 1, key, hues: { accent: sides[0], accent2: sides[1] ?? sides[0] } }));
  const drawn = tradition ?? settingOfGame(G, Q).tradition ?? null;
  const clash = v && ((v.look === 'anime' && drawn === 'western') || (tradition === 'anime' && v.look === 'shaded' && manifest.look === 'shaded'));
  const law = { concern: 'style', law: 'one-look', holds: !clash,
    says: `one palette: the ${lanes ? 'first lanes\' colours' : 'sides'} ${sides.slice(0, 2).join(' and ')} on ${lanes ? '' : 'the kits, '}the broadcast and the shell (a ${key} key${v ? `, ${v.time}` : ''}); the athletes drawn ${drawn ?? 'as the world draws'}${v ? ` in the ${v.preset} stadium (${v.look})` : ' on the stage'}${clash ? `: a ${drawn} cast in a ${v.look} stadium reads as two games (venue.look ${drawn === 'western' ? 'shaded' : 'anime'}, or the concept's words for both)` : ''}` };
  return { theme, law };
}
/** The arena and the cast, as the machine gate sees them: a dressed venue, and a character in every slot. */
function sportLaws(Q, A, manifest) {
  const slots = A.refs ? A.refs.length : 0, faces = A.refs ? new Set(A.refs).size : 0;
  const sided = Q.goal === 'contest' && (() => { try { return resolveSport(Q.sport).shape !== 'turns'; } catch { return false; } })();
  const place = Q.goal === 'meet' ? 'lane' : sided ? 'slot' : 'seat';
  const cast = A.refs
    ? { concern: 'cast', law: 'characters', holds: true, says: `${slots} ${place}${slots === 1 ? '' : 's'} played by ${faces} ${faces === 1 ? 'character' : 'characters'} in their own bodies${faces < slots ? (sided ? ' (a side\'s faces cycled over its places)' : ` (cycled over the ${place}s)`) : ''}` }
    : { concern: 'cast', law: 'characters', holds: false, says: 'athletes: false: the arena\'s stick figures play it, no characters (leave athletes out to roll them, or name them)' };
  const arena = manifest.kind === 'stadium'
    ? { concern: 'arena', law: 'venue', holds: true, says: `the arena stands in the ${manifest.preset} stadium${manifest.time ? ` at ${manifest.time}` : ''}: its bowl, its crowd and its sky round the play` }
    : { concern: 'arena', law: 'venue', holds: Q.goal === 'contest' && (() => { try { return resolveSport(Q.sport).shape === 'turns'; } catch { return false; } })(), says: `the arena on its stage (the ${manifest.kit} kit${manifest.stands ? ', its stands' : ''})${Q.venue === false ? ': venue false; a stadium preset puts a bowl and a crowd round it' : ''}` };
  return [cast, arena];
}

/** A quick game's steps: its hero if it has one (any hero-door spec, minted as given), each stage a level with the
 * goal placed on its anchors, piloted by the hero or in first person, then the game in the play shell (play-shell.js).
 * Nothing waits: a quick game has no book to review. */
function quickSteps(world, G, ref, lookup) {
  // (A BRAWL is written by its streets or at its street's design, quick.js brawlByDesign: by its streets, a `rungun` is
  // a brawl played with guns)
  const Q0 = world.quick, byDesign = brawlByDesign(Q0, !!(G.foes && Object.keys(G.foes).length)), Q = byDesign ? Q0 : brawlAsStreets(Q0), steps = [];
  // a fight is its own simulation (versus/): one game row, its roster solved where it plays
  // (a BRAWL's players are made the same way: the fight's roster; its levels its streets, in the play shell)
  if (Q.goal === 'fight' || (Q.goal === 'brawl' && !byDesign)) {
    // every fighter a character: a sheet (an egocube) made into one through the character loop, or one already made;
    // then each arena a stage world the fight runs on (a level), then the game that picks among them
    const title = G.name ?? G.id, seed = Number.isInteger(G.seed) ? G.seed : 1;
    // the game's setting (cast-setting.js), as every other quick goal's people are rolled in: its tradition how a
    // fighter's body is drawn (its own `tradition` is how it strikes), its era and the world's colours; the fight genre
    // leans the roll toward fighters and never to a mascot, and the roster's own facets win
    // (a fight made now names its one look, its register: its fighters are rolled in that tradition, drawn one way)
    const setting = Q.register ? { ...settingOfGame(G, Q), tradition: Q.register } : settingOfGame(G, Q);
    const roster = [];
    // (a boxer's own strikes, solved on its rig, when the fight strikes so: versus-hero.js, the one tradition a character
    // throws its own way; every other fighter keeps its style's or its tradition's moves, played on its own body as
    // well; its own `moves` win)
    const strikesOf = (m, over) => (m !== undefined ? { moves: m } : Q.strikes === 'own' && over?.tradition === 'boxing' ? { moves: 'hero' } : {});
    // (a HEROES brawl, quick.js readHeroes: the comic pack's team rolled from its members' sheets unless the brawl names
    // its own roster; each seat's power on its roster entry, the street's page plays it on the special)
    const heroes = Q.goal === 'brawl' ? readHeroes(Q.heroes) : null;
    const players = fightFighters(heroes && !Q.roster ? { ...Q, roster: heroFighters(heroes) } : Q, seed);
    // (who can be played: a brawl's turn asks which, quick.js brawlSetup)
    const playable = [];
    for (const { over, roll: own0, hero, moves, ...own } of players) {
      if (hero) { roster.push({ ...own, hero, ...over, ...strikesOf(moves, over) }); playable.push({ id: own.id, name: own.name ?? own.id, ...(over?.style ? { about: over.style } : {}) }); continue; }
      const roll = { ...own0, setting };
      const sheet = rollEgocube(roll);
      // a person takes the hero door, and so does any people below it (the tiered body, egocube/plan.js beastOnTiered:
      // a kin's preset, or one of the operator's own composed from its notes); an undead's form has its own
      if (sheet.ancestry.door !== 'hero' && !beastOnTiered(sheet)) throw new Error(`gameworld: quick.roster: '${own.id}' rolls a ${sheet.ancestry.id} body below the hero door with no tiered body: a fighter takes a person or a beast-kin (a preset, ${Object.keys(BEAST_KINS).join(', ')}, or a lineage of its own)`);
      const sheetKey = `fighter-${own.id}-sheet`, key = `fighter-${own.id}`, sheetRef = childRef(ref, sheetKey), charRef = childRef(ref, key);
      const manifest = { kind: 'egocube', roll }, name = own.name ?? fighterName(sheet);
      steps.push({ key: sheetKey, ref: sheetRef, ready: true, order: { title: `${title} · ${name} (sheet)`, manifest }, print: fingerprint(manifest) });
      // (a BRAWLER's body, quick.js brawlBody: the anime frame's muscular body under the western head, laid over the
      // sheet's person as a foe's body words are)
      // (a designed hero's look, its hair and what hangs loose on it, laid over the brawler's body: quick.js readHeroes)
      // (and its own words, the hero door's: create_character's spec over all of it)
      const seat = heroes && !Q.roster ? heroes.team[roster.length % heroes.team.length] : null;
      // (a HOUSE fight's body, warriors-road.js houseBody: a man's the realistic body jacked, a woman's the Saikyo body's
      // female under the realistic head)
      const bodyOf = Q.goal === 'brawl' ? brawlBody(egocubeCreate(rollStored(manifest)), false, seat?.look ?? null, seat?.spec ?? null)
        : Q.house !== undefined ? houseBody(Q.house, egocubeCreate(rollStored(manifest))) : null;
      steps.push({ key, ref: charRef, ready: true, order: { egocube: sheetRef, title: `${title} · ${name}`, ...(bodyOf ? { spec: bodyOf } : {}) }, print: fingerprint({ roll, ...(bodyOf ? { spec: bodyOf } : {}) }) });
      roster.push({ ...own, hero: { ref: charRef }, ...over, ...strikesOf(moves, over) });
      playable.push({ id: own.id, name, ...(over?.style ? { about: over.style } : {}) });
    }
    // (each seat its power, and the set-up's pick says it: the hero's name, its power's under it)
    if (heroes) roster.forEach((r, k) => { r.power = heroes.team[k % heroes.team.length].power; if (playable[k]) playable[k] = { ...playable[k], about: powerLabel(r.power) }; });
    if (Q.goal === 'brawl') {
      // each street a level the brawl is fought down (quick.js brawlStreets: a brawl level with its waves and the hosted
      // level's contract), then the game that runs them one after another in the play shell, its screens the game UI
      // runtime's in the brawler's look unless the world says its own
      // THE CROWD: a crew of the comic pack's (quick.js brawlCrowd), each grunt a character the hero door mints as a
      // dressed foe is, drawn many times over and never played; who draws what: a grunt's index under how it fights
      // (several of a type taken in turn, body by body), all of them under `*`, its boss under `boss`
      const crowd = brawlCrowd(Q, seed, title), cast = {}, types = [];
      for (const m of crowd.members) {
        const key = `foes-${m.id}`, charRef = childRef(ref, key), k = roster.length;
        // (a villain already made, create_character's, is drawn as made: no mint of its own)
        if (m.hero) roster.push({ id: m.id, name: m.name, hero: m.hero });
        else {
          steps.push({ key, ref: charRef, ready: true, order: { spec: m.mint.spec, mint: m.mint, motion: null }, print: fingerprint({ spec: m.mint.spec, crowd: crowd.faction }) });
          roster.push({ id: m.id, name: m.name, hero: { ref: charRef } });
        }
        (cast[m.as] ??= []).push(k);
        // (the boss, the villain and the drones are drawn only as what they are: never the wave's rank and file)
        if (m.as !== 'boss' && m.as !== 'villain' && m.as !== 'drone') { (cast['*'] ??= []).push(k); types.push(m.as); }
      }
      const streets = brawlStreets(Q, { title, roster, cast, types, colour: crowd.colour, holder: crowd.name }).map((s) => ({ ...s, key: `level-street-${s.id}`, ref: childRef(ref, `level-street-${s.id}`) }));
      const lv = streets.map((s) => ({ key: s.key, ref: s.ref, ready: true, order: { title: s.manifest.title, manifest: s.manifest }, print: fingerprint(s.manifest) }));
      const ui = shellUi(G).ui ?? { theme: cardTheme('brawl-street') };
      // (its FRONT: the world's own, else a heroes game's arcade front (quick.js heroFront): attract, title, the end card
      // once the villain falls, the roll; the streets one after another between them)
      const front = creditedFront(world, stagedFront(world, G.front ?? (heroes ? heroFront(heroes) : undefined)));
      // (a heroes CAMPAIGN: each street after the first opens once the one before it is cleared, the store's progression;
      // another brawl's streets are picked freely, as they were)
      const game0 = { title, store: quickStore(Q), levels: streets.map((s, i) => ({ ref: s.ref, title: s.name, ...(i && heroes ? { gate: { completed: streets[i - 1].ref } } : {}) })), allow_unaudited: true, shell: 'play', ui, ...(Q.theme || paletteTheme(G) ? { theme: Q.theme ?? paletteTheme(G) } : {}), ...(G.screen ? { screen: G.screen } : {}), ...(front ? { front } : {}) };
      // EACH STREET A TURN (game/turn.js): the game's flow, every street's step asking the brawl's set-up before it
      // loads (how hard, asked once; who plays, asked each time), so the shell stitches the streets: set up, load,
      // play, results, the next street. A world's own set-up is kept
      // (and its SCENES, quick.js defaultScenes or the street's own: each street step plays `arrive` as play starts
      // (every street its own: not once a save; never on a retry) and `leave` once it is won; a street that has no such scene plays none)
      const turned = withSetup(defaultFlow(game0), brawlSetup(G.setup, playable, brawlGuns(streets))), staged = streets.some((s) => s.manifest.brawl.street.scenes);
      const flow = staged ? { ...turned, steps: Object.fromEntries(Object.entries(turned.steps).map(([k, st]) => [k, st.kind === 'level' ? { ...st, ...(st.start ? {} : { start: { scene: BRAWL_SCENES.start, once: false } }), ...(st.end ? {} : { end: { scene: BRAWL_SCENES.end, when: 'won' } }) } : st])) } : turned;
      const game = { ...game0, flow };
      // (a heroes brawl's designed powers far from what its street was measured with: advised, never refused)
      const told = heroes ? heroAdvice(heroes) : [];
      const laws = told.length ? [{ concern: 'balance', law: 'power', holds: false, says: told.join('; ') }] : null;
      return [...steps, ...lv, { key: 'game', ref: childRef(ref, 'game'), ready: true, order: game, print: fingerprint(game), ...(laws ? { laws } : {}) }];
    }
    const arenas = fightArenas(Q, { title, roster }).map((a) => ({ ...a, key: `level-arena-${a.id}`, ref: childRef(ref, `level-arena-${a.id}`) }));
    const levels = arenas.map((a) => ({ key: a.key, ref: a.ref, ready: true, order: { title: a.manifest.title, manifest: a.manifest }, print: fingerprint(a.manifest) }));
    // (its credits: the world's derived roll (creditedFront), its fighters starring where the world names no cast)
    const starring = roster.map((r) => r.name ?? r.id).filter((n) => typeof n === 'string' && n.trim());
    const front = creditedFront(world, G.front ?? (Q.house !== undefined && starring.length ? { credits: { roll: [{ role: 'Starring', names: [...new Set(starring)] }] } } : undefined));
    const game = quickVersus(Q, { title, theme: Q.theme ?? paletteTheme(G), arenas: arenas.map((a) => ({ ref: a.ref, name: a.name, ...(a.lab ? { lab: true } : {}) })), roster, front });
    // (a side-view fight across an upright screen: advised, never refused)
    const upright = G.screen ? readScreen(G.screen).orientation === 'portrait' : false;
    const laws = upright ? [{ concern: 'screen', law: 'frame-fits', holds: false, says: 'a side-view fight across an upright screen leaves the two fighters a sliver of the stage: a fight reads better on a tablet or a screen' }] : null;
    return [...steps, ...levels, { key: 'game', ref: childRef(ref, 'game'), ready: true, order: game, print: fingerprint(game), ...(laws ? { laws } : {}) }];
  }
  // a sport is its own simulation on the World page (contest/): one level, the arena as a stage carrying the play and
  // the hosted level's contract; the game plays it in the shell. No hero, no trail: the arena's bodies are the play's,
  // each slot an athlete (a character in its own body) unless the quick spec says false
  if (Q.goal === 'meet' || Q.goal === 'contest') {
    const title = G.name ?? G.id, seed = Number.isInteger(G.seed) ? G.seed : 1;
    // the player's concept and the teams' own words laid under the creator's (quick.js sportWords)
    const Q1 = sportWords(Q), QS = Q1.teams ? { ...Q1, teams: sportTeams(Q1) } : Q1, concept = sportConceptOf(Q);
    const A = sportAthletes(G, QS, ref, concept?.tradition ?? null);
    const arenas = sportArenas(Q, { title, seed, athletes: A.refs }).map((a) => ({ ...a, key: `level-arena-${a.id}`, ref: childRef(ref, `level-arena-${a.id}`) }));
    const levels = arenas.map((a) => ({ key: a.key, ref: a.ref, ready: true, order: { title: a.manifest.title, manifest: a.manifest }, print: fingerprint(a.manifest) }));
    const style = sportStyle(G, QS, arenas[0].manifest, concept?.tradition ?? null);
    const game = { title, store: quickStore(Q), levels: arenas.map((a) => ({ ref: a.ref, title: a.name })), allow_unaudited: true, shell: 'play', theme: Q.theme ?? paletteTheme(G) ?? style.theme, ...(G.screen ? { screen: G.screen } : {}), ...credited(world, G, { own: false }) };
    const laws = [...A.laws, ...sportLaws(QS, A, arenas[0].manifest), style.law];
    return [...A.steps, ...levels, { key: 'game', ref: childRef(ref, 'game'), ready: true, order: game, print: fingerprint(game), laws }];
  }
  // a match-3 board (match3/match3-stage.js): one level, the slab as a stage carrying the board and the hosted level's
  // contract; the game plays it in the shell. No hero, no trail: the stones are the set's
  if (Q.goal === 'match3') {
    const title = G.name ?? G.id, seed = Number.isInteger(G.seed) ? G.seed : 1;
    const arenas = match3Arenas(Q, { title, seed }).map((a) => ({ ...a, key: `level-arena-${a.id}`, ref: childRef(ref, `level-arena-${a.id}`) }));
    const levels = arenas.map((a) => ({ key: a.key, ref: a.ref, ready: true, order: { title: a.manifest.title, manifest: a.manifest }, print: fingerprint(a.manifest) }));
    const game = { title, store: quickStore(Q), levels: arenas.map((a) => ({ ref: a.ref, title: a.name })), allow_unaudited: true, shell: 'play', ...(Q.theme || paletteTheme(G) ? { theme: Q.theme ?? paletteTheme(G) } : {}), ...(G.screen ? { screen: G.screen } : {}), ...credited(world, G, { own: false }) };
    return [...levels, { key: 'game', ref: childRef(ref, 'game'), ready: true, order: game, print: fingerprint(game) }];
  }
  // a board game lifted (tabletop/holo-arena.js): one level, the hologram arena as a stage carrying the game and the
  // hosted level's contract; the game plays it in the shell. No hero, no trail: the pieces are the game's
  if (Q.goal === 'tabletop') {
    const title = G.name ?? G.id, seed = Number.isInteger(G.seed) ? G.seed : 1;
    // Use the same creator jobs as the track. An adopted ref never re-mints its owner.
    const cast = Q.duelists ? sportAthletes(G, { ...Q, athletes: Q.duelists }, ref) : { refs: null, steps: [] };
    const arenas = tabletopArenas(Q, { title, seed, characters: cast.refs, ...shellUi(G) }).map((a) => ({ ...a, key: `level-arena-${a.id}`, ref: childRef(ref, `level-arena-${a.id}`) }));
    const levels = arenas.map((a) => ({ key: a.key, ref: a.ref, ready: true, order: { title: a.manifest.title, manifest: a.manifest }, print: fingerprint(a.manifest) }));
    const game = { title, store: quickStore(Q), levels: arenas.map((a) => ({ ref: a.ref, title: a.name })), allow_unaudited: true, shell: 'play', ...(Q.theme || paletteTheme(G) ? { theme: Q.theme ?? paletteTheme(G) } : {}), ...(G.screen ? { screen: G.screen } : {}), ...credited(world, G, { own: false }) };
    return [...cast.steps, ...levels, { key: 'game', ref: childRef(ref, 'game'), ready: true, order: game, print: fingerprint(game) }];
  }
  // a brawl (brawl/): one level, its street carrying the brawl and the hosted level's contract; the game plays it in the
  // shell. A beat-em-up and a run & gun are the one structure: what differs is in the level's room
  if (byDesign) {
    const title = G.name ?? G.id, seed = Number.isInteger(G.seed) ? G.seed : 1;
    // its heroes, every one a character made through the character loop as a fight's fighters are (a sheet rolled in the
    // game's setting, then the character; or one already made), drawn in its own body on the street
    const setting = Q.register ? { ...settingOfGame(G, Q), tradition: Q.register } : settingOfGame(G, Q);
    const heroSteps = [], roster = [];
    for (const { over, roll: own0, hero, moves: _m, ...own } of brawlHeroes(Q, seed)) {
      if (hero) { roster.push({ ...own, hero, ...over }); continue; }
      const roll = { ...own0, setting }, sheet = rollEgocube(roll);
      if (sheet.ancestry.door !== 'hero' && !beastOnTiered(sheet)) throw new Error(`gameworld: quick.roster: '${own.id}' rolls a ${sheet.ancestry.id} body below the hero door with no tiered body: a brawl's hero is a person or a beast-kin`);
      const sheetKey = `fighter-${own.id}-sheet`, key = `fighter-${own.id}`, sheetRef = childRef(ref, sheetKey), charRef = childRef(ref, key);
      const manifest = { kind: 'egocube', roll }, name = own.name ?? fighterName(sheet);
      heroSteps.push({ key: sheetKey, ref: sheetRef, ready: true, order: { title: `${title} · ${name} (sheet)`, manifest }, print: fingerprint(manifest) });
      heroSteps.push({ key, ref: charRef, ready: true, order: { egocube: sheetRef, title: `${title} · ${name}` }, print: fingerprint({ roll }) });
      roster.push({ ...own, hero: { ref: charRef }, ...over });
    }
    // THE FOES (gameworld/brawl-cast.js): a world that keeps a bestiary, or writes its waves by role, is met by its own
    // cast: each foe that comes made as the game's foes are (foeSteps), fighting as what it is, drawn in its own body
    // where it has one. A world with neither meets the street's stock bodies (the harness)
    let cast = null, castLaws = null;
    if (G.foes !== undefined || castWaves(Q.waves) || Q.street !== undefined) {
      // (THE LEVEL DESIGN, brawl-cast.js brawlStreet: a street of stops and a boss, the world's own or, where it keeps a
      // bestiary and writes no waves, the one that builds to its boss; role waves alone are a wave set on one screen)
      const gun = Q.goal === 'rungun', streetWords = Q.street ?? (castWaves(Q.waves) ? null : BRAWL_STREET);
      const C = streetWords ? brawlStreet(G, streetWords, { gun }) : brawlCast(G, Q.waves, { gun });
      const has = brawlBodies(G, C), bodied = C.foes.filter((id) => has[id]), heroes = roster.length;
      heroSteps.push(...foeSteps(G, ref, { ready: true }, bodied));
      const rosterAt = Object.fromEntries(bodied.map((id, k) => [id, heroes + k]));
      for (const id of bodied) roster.push({ id: `foe-${id}`, name: id, hero: { ref: childRef(ref, `foes-${id}`) } });
      cast = streetWords ? { street: { screens: C.screens, waves: withStreetBodies(C.waves, rosterAt) }, playable: heroes } : { waves: withBodies(C.waves, rosterAt), playable: heroes };
      castLaws = [{ concern: 'cast', law: 'foes', holds: !C.says.length, says: C.says.length ? C.says.join('; ') : `the street's crowd is the game's own cast (${C.foes.join(', ')}), each in its own body` }];
    }
    const arenas = brawlArenas(Q, { title, roster, cast }).map((a) => ({ ...a, key: `level-arena-${a.id}`, ref: childRef(ref, `level-arena-${a.id}`) }));
    const levels = arenas.map((a) => ({ key: a.key, ref: a.ref, ready: true, order: { title: a.manifest.title ?? a.name, manifest: a.manifest }, print: fingerprint(a.manifest) }));
    const game = { title, store: quickStore(Q), levels: arenas.map((a) => ({ ref: a.ref, title: a.name })), allow_unaudited: true, shell: 'play', ...(Q.theme || paletteTheme(G) ? { theme: Q.theme ?? paletteTheme(G) } : {}), ...(G.screen ? { screen: G.screen } : {}), ...credited(world, G, { own: false }) };
    return [...heroSteps, ...levels, { key: 'game', ref: childRef(ref, 'game'), ready: true, order: game, print: fingerprint(game), ...(castLaws ? { laws: castLaws } : {}) }];
  }
  // `hero: { ref }` adopts a hero made with create_character: pinned to nothing (a quick game has no book), never made
  const adopted = isObj(Q.hero) && typeof Q.hero.ref === 'string' ? Q.hero.ref : null;
  const heroRef = adopted ?? (Q.hero ? childRef(ref, 'hero') : null);
  const setting = settingOfGame(G, Q);
  // the body the game puts in its people (game-bodies.js, quick.body): the rail's hero under the hero spec's own words,
  // its henchman under each foe, guard, gunner and tower rolled; absent, every figure as before
  const bodyRail = railOfWord(Q.body, { goal: Q.goal, feel: typeof G.feel === 'string' ? G.feel : G.feel?.pole ?? null });
  const bodyOf = (role, spec) => (bodyRail ? lowerBody(spec, gameBody(bodyRail.rail, role, { tradition: setting.tradition, look: isObj(G.juice) ? G.juice.look ?? null : null, pixel: !!G.style?.pixel, pole: typeof spec?.cast === 'string' ? spec.cast : spec?.cast?.pole ?? 'male', ...(bodyRail.style ? { style: bodyRail.style } : {}), ...(bodyRail.muscle !== undefined ? { muscle: bodyRail.muscle } : {}) })) : spec);
  const quickHero = isObj(Q.hero) && Q.hero.ref === undefined && Q.hero.mascot === undefined ? bodyOf('hero', Q.hero) : Q.hero;
  // a MASCOT on foot (egocube/mascot-pilot.js): rolled from its words in the game's setting (its tradition its style),
  // minted through the creature door as create_character { as: 'mascot' } mints one, and piloted by its own body
  let pilot = adopted && isMascotPlan(lookup?.head?.plan) ? mascotPilot(lookup.head.plan) : null;
  if (adopted) steps.push({ key: 'hero', ref: heroRef, ready: true, adopt: true, order: { adopt: heroRef }, print: fingerprint({ adopt: heroRef }) });
  else if (isObj(Q.hero) && Q.hero.mascot !== undefined) {
    const words = Q.hero.mascot === true ? {} : Q.hero.mascot, seed = words.seed ?? (Number.isInteger(G.seed) ? G.seed : 1);
    const P = mascotPlanFromSheet(rollMascot({ ...words, seed, setting }), { title: `${G.name ?? G.id} hero`, ...(G.moves ? { reactions: true } : {}) });
    const dials = Object.fromEntries((P.after || []).filter((op) => op.op === 'set' && /^\/dials\/[^/]+$/.test(op.path)).map((op) => [op.path.slice(7), op.value]));
    const mint = { kind: 'layered', via: 'plan', title: P.create.title, spec: { ...P.create.spec, ...(Object.keys(dials).length ? { dials } : {}) } };
    steps.push({ key: 'hero', ref: heroRef, ready: true, order: { mascot: words, mint, motion: null }, print: fingerprint({ mascot: mint.spec }) });
    pilot = mascotPilot(P.create.spec.plan);
  } else if (Q.hero) {
    const spec = withReact(!!G.moves, playJog(quickHero)), mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} hero`, spec, ...(quickHero.head === 'anime' ? { toon: { light: true } } : {}) };
    steps.push({ key: 'hero', ref: heroRef, ready: true, order: { spec, mint, motion: null }, print: fingerprint({ spec, ...lit(mint.toon) }) });
  }
  const heroGaits = pilot ? null : gaitsOf(adopted ? lookup?.heroSpec : Q.hero ? playJog(quickHero) : null);
  const heroStature = !pilot && Number.isFinite(lookup?.stature) ? lookup.stature : null;
  // a ride (ride.js): the vehicle's build at the game's tier (vehicle-registry/ride.js): an assembled ride minted as its
  // own sketch, or a realistic loft or a machine ridden astride the world compiles in place (nothing to mint); every
  // stage drives it
  const rode = Q.ride ? rideOf(Q) : null;
  const rideRef = rode?.kind === 'assembly' ? childRef(ref, 'ride') : null;
  if (rideRef) {
    const seed = Number.isInteger(G.seed) ? G.seed : 1, build = rideBuild(rode.ride, seed);
    steps.push({ key: 'ride', ref: rideRef, ready: true, order: { title: build.title, manifest: build }, print: fingerprint({ ride: Q.ride, seed }) });
  }
  // a field of racers (quick.racers): solved here, each a recipe its figure resolves through (nothing to mint); yours first
  // the field rolled in the game's setting (cast-setting.js): its genre leans who races, its tradition how they are drawn
  const racers = Q.racers !== undefined ? quickRacers(Q, Number.isInteger(G.seed) ? G.seed : 1, setting) : null;
  // a field of supercars (quick.supercars): each a recipe its figure resolves through, its livery solved; yours first
  const supercars = Q.supercars !== undefined ? quickSupercars(Q, Number.isInteger(G.seed) ? G.seed : 1) : null;
  // a transformer (quick.transformer): its figure resolves through its recipe (nothing to mint), its forms the rules it
  // plays (a flier's vehicle form is the airspace seat's, levels.js)
  const ride = Q.transformer ? quickTransformer(Q)
    : rideRef ? { ref: rideRef, rule: quickRideRule(Q, rideRule(rode.ride, Number.isInteger(G.seed) ? G.seed : 1)) }
    : rode?.kind === 'loft' ? loftRide(Q, rode, Number.isInteger(G.seed) ? G.seed : 1)
    : rode?.kind === 'cycle' ? cycleRide(Q, rode)
    : racers ? { racer: racers.field[0].spec, rule: racers.field[0].rule, field: racers.field }
    : supercars ? { figure: supercars.field[0].figure, rule: supercars.field[0].rule, field: supercars.field } : null;
  // (the field's balance as a level law, in the concerns' shape: advice in the run's readout, never a refusal)
  const B = racers?.balance, nameOf = (i) => racers.field[i].archetype;
  const balance = racers ? { concern: 'racers', law: 'balance', holds: B.holds, says: B.holds ? `each of the ${racers.field.length} machines has something over every rival, none best at everything${racers.changes.length ? ` (leaned: ${racers.changes.map((c) => `the ${c.archetype}'s ${c.family} ${c.from} → ${c.to}`).join('; ')})` : ''}` : [...B.bettered.map((x) => `the ${nameOf(x.i)}'s machine bettered everywhere by the ${nameOf(x.by)}'s`), ...B.everything.map((i) => `the ${nameOf(i)}'s machine best at everything`)].join('; ') } : null;
  // the figures: each minted as a hero is, the game's own spec or, when it names none, one rolled in the game's setting
  // (cast-setting.js: its tradition, era, genre and colours), so a sakura farm and a moon arena stand up their own people
  const cast = [];
  const stepOf = (key, F) => {
    const spec = withReact(!!G.moves, F.spec), mint = { kind: 'layered', via: 'hero', title: `${G.name ?? G.id} ${key}`, spec, ...(F.toon ? { toon: F.toon } : {}) };
    return { key, ready: true, order: { spec, mint, motion: null }, print: fingerprint({ spec, ...lit(mint.toon) }) };
  };
  // a role's figures: the game's own spec (one figure for all), or a POOL rolled in its setting, each its own roll,
  // cycled over the members (quick.js refAt), the first at the role's own ref; a RANK (guards, archers, foot soldiers)
  // shares the first's uniform and keeps its own face, as affiliation echoes the lived channels (docs/egocube.md)
  const castOf = (key, own, { as = key, n = 1, rank = false } = {}) => {
    if (own && beastLook(own)) { const r = childRef(ref, key); steps.push(beastStep(key, r, own, `${G.name ?? G.id} ${key}`)); return r; }
    if (own) { const r = childRef(ref, key); steps.push({ ...stepOf(key, { spec: own, ...(own.head === 'anime' ? { toon: { light: true } } : {}) }), ref: r }); return r; }
    const refs = [];
    let first = null;
    for (let i = 0; i < Math.max(1, Math.min(CAST_POOL, n)); i++) {
      const k = i ? `${key}-${i + 1}` : key, F0 = quickFigure(G, Q, as, setting, { variant: i, ...(rank && first ? { uniform: first.spec } : {}) });
      // (a figure the game fights or is watched by takes the rail's henchman; a farmhand or an athlete stands as rolled)
      const F = bodyRail && HENCH_FIGURES.has(as) ? { ...F0, spec: bodyOf('henchman', F0.spec) } : F0;
      first ??= F;
      refs.push(childRef(ref, k));
      steps.push({ ...stepOf(k, F), ref: refs[i] });
    }
    cast.push({ key, n: refs.length, rank, reads: first.sheet.reads, pending: first.pending });
    return refs.length === 1 ? refs[0] : refs;
  };
  // a defence's foes and tower archers, a battle's foes, a shooter's gunners and a deathmatch's bots
  const figRefs = {};
  // (a dogfight's foes are fighters, not figures: skyscape/dogfight.js)
  // (a defence on a board: its foes and towers are the board's own, nobody minted)
  if (Q.goal === 'defend' && Q.board === undefined) {
    figRefs.foe = castOf('foe', Q.foe, { n: CAST_POOL, rank: true });
    figRefs.tower = castOf('tower', Q.tower, { n: Q.pads ?? 4, rank: true });
  } else if (Q.goal === 'battle') figRefs.foe = castOf('foe', Q.foe, { n: Q.foes ?? 3, rank: true });
  else if (Q.goal === 'shoot' && Q.craft === undefined) figRefs.foe = castOf('foe', Q.foe, { as: 'gunner', n: CAST_POOL, rank: true });
  // (a deathmatch's bots are each for themselves: no uniform)
  else if (Q.goal === 'deathmatch') figRefs.foe = castOf('foe', Q.foe, { as: 'gunner', n: Q.bots ?? CAST_POOL });
  // a farm's farmhands, each their own person
  if (Q.goal === 'farm' && (Q.folk ?? 2) > 0) figRefs.farmhand = castOf('farmhand', Q.farmhand, { n: Q.folk ?? 2 });
  // a sneak's guards, a rank
  const guardRef = Q.goal === 'sneak' ? castOf('guard', Q.guard, { n: Q.guards ?? 3, rank: true }) : null;
  // THE CAST (quick.js `cast`, casting.js): the people rolled for the game, one egocube row and each member made from it
  // by path, as the book's casting page makes them (a quick game has no review: none waits). Its party and familiars
  // walk beside the hero from the start and fight what it fights (the escort motive); a rival with a person's body is
  // the first foe where the goal has foes; the rest are made, and stand nowhere yet
  const CG = castingOf(G), party = [], castFigures = CG ? {} : null, placed = [];
  if (CG) {
    const castRef = childRef(ref, 'casting'), manifest = { kind: 'egocube', cast: CG.request };
    steps.push({ key: 'casting', ref: castRef, ready: true, order: { title: `${G.name ?? G.id} · cast`, manifest }, print: fingerprint(manifest) });
    for (const M of CG.members) {
      const r = childRef(ref, `cast-${M.id}`);
      steps.push({ key: `cast-${M.id}`, ref: r, ready: true, order: { egocube: castRef, member: M.path, title: `${G.name ?? G.id} · ${M.name}` }, print: fingerprint({ cast: manifest, member: M.path }) });
      castFigures[M.id] = M.field;
      if ((M.bond === 'party' || M.bond === 'familiar') && M.field) { party.push({ id: M.id, ref: r, joins: null }); placed.push(`${M.name} beside you`); }
      else if (M.relation === 'rival' && M.field && !M.field.own && figRefs.foe) { figRefs.foe = [r, ...[figRefs.foe].flat()]; placed.push(`${M.name} the first foe`); }
      else placed.push(`${M.name} made, standing nowhere in a ${Q.goal} yet`);
    }
  }
  // what the setting rolled, and an adopted hero drawn in another tradition, as advice in the run's readout (a level
  // law, in the concerns' shape), never a refusal
  const castLaws = [];
  if (cast.length) castLaws.push({ concern: 'cast', law: 'setting', holds: cast.every((c) => !c.pending.length),
    says: `rolled in the game's setting (${[setting.tradition, setting.era, setting.genre].filter(Boolean).join(', ')}): ${cast.map((c) => `the ${c.key}${c.n > 1 ? ` (${c.n} rolls${c.rank ? ', one uniform' : ''})` : ''}, ${c.reads.slice(0, 2).join('; ')}${c.pending.length ? ` (${c.pending.join('; ')})` : ''}`).join(' · ')}` });
  if (CG) castLaws.push({ concern: 'cast', law: 'placed', holds: placed.every((x) => !x.includes('nowhere')), says: `the cast (${CG.from}): ${placed.join('; ')}${Q.goal === 'battle' && party.length ? '; the fights turn by turn are the hero\'s alone' : ''}` });
  // (the people this run made with their own reactions: the hero, a mascot hero its own one-shots, and every figure;
  // an adopted hero plays the ones it was made with)
  const ownMoves = G.moves ? Object.fromEntries(steps.filter((st) => !st.adopt && !st.order.animal && /^(hero|guard|foe|tower|farmhand)(-\d+)?$/.test(st.key)).map((st) => [st.ref, st.order.mascot ? MASCOT_REACT_STATES : REACT_STATES])) : null;
  if (ownMoves && adopted) { const st = reactStatesOf(isObj(lookup?.heroSpec?.motion) ? Object.keys(lookup.heroSpec.motion) : []); if (st) ownMoves[heroRef] = st; }
  const adoptedTradition = adopted && lookup?.heroSpec ? (lookup.heroSpec.head === 'anime' ? 'anime' : 'western') : null;
  if (adoptedTradition && setting.tradition && adoptedTradition !== setting.tradition) castLaws.push({ concern: 'cast', law: 'tradition', holds: false,
    says: `the adopted hero is drawn ${adoptedTradition}; the game is ${setting.tradition}. It is kept as it is: update_character can move its head and proportions to the game's tradition` });
  const stages = gameStages(world), levelRefs = stages.map((s) => s.building?.ref ?? childRef(ref, `level-${s.level}-${s.index}`));
  const map = G.topology === 'interconnected' ? mapPlan(G, stages, levelRefs) : null;
  // (a sheet game's carried guns, each by what it is: quick.js quickGuns; laid on the kit by the casts, their cues in the level's audio)
  const guns = quickGuns(G, Q);
  const runScore = scoreOfRun(world, G, ref);
  // (and its ride's engine, by what is ridden and how fast it goes: sound-sheet.js rideSound; a transformer's forms are not on the sheet)
  const rideWords = [Q.ride, Q.vehicle, rode?.class, rode?.archetype, rode?.kind].filter((w) => typeof w === 'string').join(' ');
  const engine = ride && !Q.transformer && ride.rule ? rideSound(G, { quick: Q, words: rideWords, top: rideTop(ride.rule) }) : null;
  // (and its events where the recorded library voices them: its start, horn, brakes, gears, tyres: sound-sheet.js rideEvents)
  const rideEv = engine ? rideEvents(G, { quick: Q, words: rideWords, voice: engine.engine.voice }) : null;
  const gameRef = childRef(ref, 'game'), scoreOf = (s, i) => goalAudio(Q, { manifest: s.manifest ?? {}, final: stages.length > 1 && i === stages.length - 1, game: seedOfRef(gameRef),
    ...(onSheet(G, Q) ? { sheet: sheetAudio(G, { manifest: s.manifest ?? null }), bed: sheetBed(G, { manifest: s.manifest ?? null }), ...(guns || rideEv ? { cues: { ...(guns?.cues ?? {}), ...(rideEv?.cues ?? {}) } } : {}), ...(engine ? { engine: { ...engine.engine, ...(rideEv?.engine ?? {}) } } : {}) } : {}),
    ...(runScore ? { score: levelScore(world, s.level, { sheet: runScore.sheet }) } : {}) });
  stages.forEach((s, i) => {
    if (s.building?.ref) return;
    // a tower defence or a skirmish on the stage's spots (board-levels.js): no hero, the level the board's
    if ((Q.goal === 'defend' && Q.board !== undefined) || Q.goal === 'conquer') {
      const L = Q.goal === 'conquer' ? rtsLevelOrder(G, s, { ref: levelRefs[i], quick: Q, world }) : tdLevelOrder(G, s, { ref: levelRefs[i], quick: Q });
      steps.push({ key: `level-${s.level}-${s.index}`, ref: levelRefs[i], ready: true, order: L.args, print: fingerprint(L.args) });
      return;
    }
    const audio = scoreOf(s, i);
    const guards = guardRef ? { ref: guardRef, posts: (ends) => guardPosts(Q, ends) } : null;
    const L = stageLevelOrder(G, s, { ref: levelRefs[i], heroRef, ...((s.section === 'mission' || s.section === 'industrial') && figRefs.foe ? { gunnerRef: figRefs.foe } : {}), ...(ownMoves ? { moves: ownMoves } : {}), ...(heroGaits ? { heroGaits } : {}), ...(heroStature ? { heroStature } : {}), ...(pilot ? { pilot } : {}), goal: (ends) => goalMechanics(Q, ends), ...(map ? { map: map[i] } : {}), ...cityRefsOf(stages, levelRefs, s), ...(guards ? { guards } : {}), ...(party.length ? { party, castFigures } : {}), ...(audio ? { audio } : {}), ...(ride ? { ride } : {}), ...(Q.goal === 'defend' ? { extra: (ends) => defendCast(Q, ends, figRefs) } : Q.goal === 'battle' ? { extra: (ends) => battleCast(Q, ends, figRefs.foe) } : Q.goal === 'shoot' ? { extra: (ends) => shootCast(Q, ends, figRefs.foe, { hero: !!heroRef, camera: world.camera, G, ...(guns ? { guns } : {}) }), legend: Q.craft !== undefined ? 'click or Z  guns · R  missile · X  flare · F  boost · Q / E  roll' : Q.arms ? ARMS_LEGEND : 'click  fire' } : Q.goal === 'deathmatch' ? { extra: (ends) => deathmatchCast(Q, ends, figRefs.foe, { hero: !!heroRef, camera: world.camera, ...(guns ? { guns } : {}) }), legend: deathmatchLegend(Q) } : Q.goal === 'collect' ? { extra: () => bagPlay(Q), legend: 'I  bag' } : Q.goal === 'race' && ride ? { extra: (ends) => raceCast(Q, ends, ride) } : Q.goal === 'work' ? { extra: (ends) => workCast(Q, ends) } : figRefs.farmhand ? { extra: (ends) => farmCast(Q, ends, figRefs.farmhand) } : {}) });
    const extraLaws = [...(balance ? [balance] : []), ...castLaws], laws = extraLaws.length ? [...(L.laws ?? []), ...extraLaws] : L.laws;
    steps.push({ key: `level-${s.level}-${s.index}`, ref: levelRefs[i], ready: true, order: L.args, print: fingerprint(L.args), ...(laws ? { laws } : {}) });
  });
  const links = gameLinks(stages, levelRefs);
  // a run draws its levels: none waits on another
  const lvls = gameLevels(stages, levelRefs, map).map((l) => (Q.run ? (({ gate: _g, ...x }) => x)(l) : l));
  const gameBare = { title: G.name ?? G.id, store: quickStore(Q), levels: lvls, ...(links.length ? { links } : {}), allow_unaudited: true, ...(Q.theme || paletteTheme(G) ? { theme: Q.theme ?? paletteTheme(G) } : {}), shell: 'play', ...shellUi(G), ...(G.screen ? { screen: G.screen } : {}), ...(Q.run ? { run: { length: Q.run } } : {}), ...credited(world, G), ...(G.hud ? { hud: G.hud } : {}) };
  const game = withCues(steps, gameBare, runScore, G, ref);
  steps.push({ key: 'game', ref: gameRef, ready: true, order: game, print: fingerprint(game) });
  steps.push(...auditSteps(steps, stages));
  return steps;
}

/** The fields a motion page's patch sets on the hero (/hero/<field>), as a spec fragment. */
function motionFields(patch) {
  return Object.fromEntries(patch.filter((op) => op.op === 'set' && /^\/hero\/[a-zA-Z]+$/.test(op.path)).map((op) => [op.path.slice(6), op.value]));
}

/** What to do with one step. `record` is made[key], if any; `storedNow` the print of the manifest at its ref now, or
 * null when nothing is there. */
export function decide(step, record, storedNow, { force = false } = {}) {
  if (!step.ready) return 'waiting';
  // an audit step (auditSteps): `storedNow` is the print of what it would walk (the level's row and the game's), null
  // until both are made; walked when it has no verdict, again when what it walked moved; never 'taken' or 'edited'
  if (step.audit) {
    if (storedNow === null) return 'waiting';
    if (!record) return 'make';
    return force || record.order !== step.print || record.stored !== storedNow ? 'remake' : 'keep';
  }
  if (storedNow === null) return 'make';
  if (!record || record.ref !== step.ref) return force ? 'remake' : 'taken';
  const edited = storedNow !== record.stored, moved = record.order !== step.print;
  if (edited && !force) return 'edited';
  return moved || edited ? 'remake' : 'keep';
}
