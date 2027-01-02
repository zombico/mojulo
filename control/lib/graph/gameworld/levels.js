import { fitSurveyKit } from '../assault-frame/survey-kit.js';
import { connectShops } from '../game/city-services.js';
/**
 * THE LEVELS MADE PLAYABLE — each stage of a gameworld's levels as a world the hero pilots. A level is laid as one walk
 * of stages (level/sequential.js), and a stage is already a walkable world kind (`stage`, era/stage.js): its ground,
 * its colliders, its first-person spawn, the beats of its trail or the tiers of its climb. This puts the hero on it as
 * the pilot (playscape/player.js, without the player test's floor), spawned where the stage spawns a walker, facing the
 * way out, with the systems' play block (the stats, the HUD, the powers on their keys) and the game's destruction degree,
 * and a `game` channel whose exit is the stage's own end: a trail's exit beat, a climb's top tier. One game level per
 * stage, in walking order; a level's stages are not joined into one world.
 *
 * WALKABLE, NOT BEATABLE. What a stage's construction gives is ground the hero stands on from the spawn; whether a level
 * can be beaten (the moves, the numbers, the obstacles, the timing) is the creator's to judge in play. Nothing here
 * claims it.
 *
 *   gameStages(G)                          → [{ level, node, section, index, manifest }] every stage, the start level first
 *   stageEnds(manifest)                    → { spawn, heading, exit, exitFrom } read off the laid stage
 *   roadwayEnds(manifest)                  → the same, read off a roadway's contract (roads/contract.js)
 *   airspaceEnds(manifest)                 → the same, read off an airspace's map and course (skyscape/)
 *   (a mission level's ends are its plan's: mission-level.js missionEnds)
 *   missionBuildingStage(G, R, level)      → a building level's stage with a mission laid in it (mission-building.js):
 *                                            the building under the mission's gen-7 cube, `mission` its placed phases
 *   stageLevelOrder(G, stage, { ref, heroRef, pilot?, mechanics, title, goal?, goalCast? }) → the create_sketch call
 *                               that makes it (`pilot` a mascot hero's measures, egocube/mascot-pilot.js; `goal` and
 *                               `goalCast` a goal's mechanics and what it stands, on a trail or in a building's rooms)
 *   gameStore(G, book)                     → the create_game store: the hero, the gear, the campaign
 *
 * Pure (the stage is assembled to read its ends; nothing is stored).
 */
import { WALKINS } from '../geocity/walkins.js';
import { planRailStage, RAIL } from '../skyscape/rail-stage.js';
import { starfighterPilot, cockpitCamera } from '../skyscape/starfighter.js';
import { frameEntity, frameMounts, frameGravity, FRAME_CAMERA, FRAME_WORLD } from '../assault-frame/pilot.js';
import { FRAME_FIELDS, frameField, frameFieldManifest } from '../assault-frame/field.js';
import { HANGAR_SLICE, PARTS_SLICE, WALLET_SLICE, garageOwned, partPrice } from '../assault-frame/hangar.js';
import { OPERATION_LEGEND, FRAME_LESSON_TASK } from './frame-goal.js';
import { landmarkOfPlace } from '../matte-paint/backdrop.js';
import { frameScore } from './frame-score.js';
import { frameAudio } from './frame-sound.js';
import { scriptSequences, readScript } from './script.js';
import { callsData } from '../scene/channels/calls.js';
import { commsData } from '../scene/channels/comms.js';
/** A space fight's blows against a fleet's matter (rupa power): a fighter's bolt about 2×10⁸ J, a torpedo 6×10¹⁰. */
const FLEET_POWER = 1e3;
import { facilityBuilding } from '../era/facilities.js';
import { raceHud, RACE_DIAL } from './race-hud.js';
import { levelHud } from '../game/hud-mana.js';
import { interfaceLook, railLook } from '../playscape/ui/interface-look.js';
import { ATLAS_SLICE, sliceOf } from './megaworld.js';
import { farSignatures } from './far-signature.js';
import { horizonOf, horizonLaws } from './far-horizon.js';
import { PLAY_GRADE } from '../figures/figure-grades.js';
import { PARTY_CHASE, STYLISED_FRAME, stylisedChase } from '../playscape/hero-chase.js';
import { errandLegs, layErrand } from './errand.js';
import { readGameworld, resolveLevel, looksOfKit } from './world.js';
import { assembleGeotownScene, GEOTOWN_KEYS } from '../geotown/scene.js';
import { assembleGeocityScene, GEOCITY_KEYS } from '../geocity/scene.js';
import { civilianFleet, fleetOf, pickOf } from '../geocity/fleets.js';
import { streamOf } from '../city/plan/dice.js';
import { SURFACE_IDS as GEOTOWN_SURFACES } from '../geotown/pattern.js';
import { rollArt, ART_KITS, ART_ITEMS } from '../era/art-direction.js';
import { solvePalette, fingerprint as printOf } from '../color-theorist/solve.js';
import { artPalette, natureColours } from '../color-theorist/adapters.js';
import { layLevel } from '../level/index.js';
import { readGrid } from '../level/grid.js';
import { assembleStageScene, planStage, stageKit } from '../era/stage.js';
import { ladderParams, climbSurface, LADDER, LADDER_VARIANTS } from '../playscape/objects/ladder.js';
import { withGeocube, readGeocube, geocubeFramesOf } from '../era/geocube.js';
import { playerWorld, traversalStates, HERO_WALK_RUN } from '../playscape/player.js';
import { resolveEquipment } from './equipment.js';
import { outTrailOf, outTrailStyle } from '../era/out-trail-board.js';
import { outTrailSpan } from '../era/out-trail.js';
import { SIDE_CUBE, sidePads, sideCameraWords } from '../era/geocube-side.js';
import { sideMapLevelOrder } from './side-map/level.js';
import { boxLevelOrder, JOURNEY_SLICE } from './metroidvania/level.js';
import { scrollHud } from './scroll-stage/hud.js';
import { TRAVERSAL_MOVES, HERO_MOVES } from './actions.js';
import { RIDE_H } from './ride.js';
import { fixedStations, uprightCamera, UPRIGHT, STEERED } from './cameras.js';
import { unlockGate, UNLOCK_SAY } from './unlocks.js';
import { SHOOT, PERSON, shoulderOf, STREET_LAY } from './quick.js';
import { kitchenLevel } from './kitchen-level.js';
import { HOLDER } from './mechanics.js';
import { readScreen, screenPayload } from '../game/screen.js';
import { cubeOfWorld } from './intent.js';
import { islandOrder } from './island-course.js';
import { genreHero, rowRun } from './hero-rows.js';
// (a game whose levels are one JOURNEY, its genre row's `journey`: no level's own end card, "level complete" (game-screens.js,
// `complete: false`); a level left by its way on goes straight to the next, and the game is complete only on its end card)
const journey = (G) => genreHero(G)?.journey === true;
import { solidOf, heroCollide } from './struck.js';
import { movesetLegend } from './input-map.js';
import { quickFigure } from './cast-setting.js';
import { jobQuests, contactName } from './city-guide.js';
import { taskApps, appTitle } from './phone-ui.js';
import { resolveMotion, GAIT_BASE } from './hero-vibe.js';
import { turfRect, actLine } from './factions.js';
import { policeCount, policeCars, LAW } from './law.js';
import { patrolCar, depotCabs, issuedCabs } from './cars.js';
import { shiftOf, SHIFT, YARD_NAMES, JOBSIFIED, issuedOf, issues, operatedOf, sweepRoute, SWEEP, lawnOf, MOW_ROUND } from './jobsified.js';
import { FORGED, PAPERS } from './shops.js';
import { MUNICIPAL, REQUEST_KINDS, requestSites } from './municipal.js';
import { moversMechanics } from './movers.js';
import { hiddenSpots } from './hidden-stars.js';
// (how near a hidden star is picked up from, m: a step or two, it is looked for)
const HIDDEN_PICK = 1.6;
// (the papers a driving or desk job asks for: its row's `papers`, or the licence a `licence` row asks for)
const paperOf = (S) => (S.papers ? PAPERS[S.papers] : S.licence ? FORGED : null);
import { levelGrammar, mapPlaces } from './hud-grammar.js';
import { rowInventory, bagStart } from './inventory.js';
import { concernIds } from './concerns.js';
import { rollOfLevel } from './roll-lower.js';
import { obstacleStage, obstacleEnds } from './roll-course.js';
import { courseCamera, COURSE_NEAR, COURSE_TALL_FOV } from './course-view.js';
import { SPACING, beatPosts, coverBlocks, blindBlocks, concernLaws, jumpHeight, raisePickups, loopOn, loopBlocks, arenaOn, arenaLayout } from './lay-concerns.js';
import { sceneFlags, sceneNeeds, FLAGS_READY, flagVar } from '../playscape/ui/scenes.js';
import { heldGear } from './carried.js';
import { storyScene, levelQuests, questRaises, storyActors, wonEvent } from './story.js';
import { withBuildingLevel, PROBE } from '../structure/level.js';
import { complexRoute, complexLaws } from '../network/complex.js';
import { withProgram, PROGRAMS } from '../era/programs.js';
import { buildNav } from '../worlds/controllable/nav.js';
import { inferCity } from '../city/plan/card.js';
import { designCity } from '../city/plan/design.js';
import { CITY_HERO } from '../city/plan/level.js';
import { planTrack, trackCensus, trackLaws } from '../roads/track.js';
import { planScapedTrack } from '../roads/trackscape-dress.js';
import { trackContract, trackSurface } from '../roads/contract.js';
import { airspaceOf } from '../skyscape/airspace.js';
import { scrollStageOf, scrollStagePlay } from './scroll-stage/stage-scene.js';
import { SCROLL_VIEWS } from './scroll-stage/frame.js';
import { planCourse } from '../skyscape/course.js';
import { mapLaws } from '../skyscape/map.js';
import { spaceLaws } from '../skyscape/space.js';
import { flyCourse } from '../skyscape/autopilot.js';
import { seatCraft, craftPilot } from '../skyscape/craft.js';
import { battleRoster, laidBattles, PARTY_SLICE, BAG_SLICE, BAG_START } from './battles.js';
import { chestsPer, CHEST_SLICE } from './chests.js';
import { mergeExtras, libraryFigure, fieldFigure, stand } from './stage-figures.js';
import { standFoe, foePlacements, readLevelFoes, bestiaryOf, stompOf, targetRimOf, bandFaces, withFoeHits, bossBlow, bossEntrance } from './foes.js';
import { LAIR, LAIR_RUN, lairBossOf, withoutLairBoss, lairStage, lairArena, readLairRun } from './lair.js';
import { streetLevel } from './brawl-cast.js';
import { readTheme } from '../../mana-ui/theme.js';
import { armLevel, heroStrikes, arsenalOfGame } from './arsenal.js';
import { readInfiltration, infiltrationStage, infiltrationEnds, infiltrationMechanics, infiltrationCast, reflexMoment } from './infiltration-level.js';
// the reflex's sting on a stealth level's sheet (sfx-shelf: the alarm's two notes), as its window opens
const REFLEX_STING = 'alarm';
import { missionPlan, missionStage, missionEnds, missionMechanics, missionCast, missionUi, missionBuildingCube, shooterHudUi } from './mission-level.js';
import { buildingMissionPlan } from './mission-building.js';

/** A sneak's guard: a guard in a person's skin (foes/classes/guard.js), and what the sneak plays it at: a watcher whose
 * sighting ends the run (the `unseen` mechanic reads its team), never fought, kept near its post. */
const SNEAK_GUARD = Object.freeze({ class: 'guard', skin: { people: 'human' } });
// THE BODY'S OWN BLOW (adornment.js BASIC_VERBS 'strike'): a hero carrying an item in its right hand for its strike
// swings it. The pilot's rule takes the runtime's own contact window (combat-melee.js meleeSwingSpec's: the downstroke of
// the swing clip) where no feel names one; the world's page arms the rule with what the figure holds, its reach, seconds
// and damage (world-scene.js, the held strike). A hero carrying nothing for it, as it was.
const HELD_CONTACT = Object.freeze([0.28, 0.62]);
const carriesStrike = heroStrikes;
const strikeWindow = (G, rule) => (carriesStrike(G) && !Array.isArray(rule?.strikeContact) ? { strikeContact: [...HELD_CONTACT] } : null);
const STRIKE_LEGEND = 'click  strike';
// AN ACTION HERO'S ORBIT (cameras.js `orbit` on a hero that strikes): the mouse turns it as a third-person action game's
// does (held, never dragged), and it locks on to a foe (lock.js), swinging round behind the hero to hold it ahead
// (rules-basic.js follow `lockTrack`)
const ACTION_ORBIT = Object.freeze({ mouseLook: true, lockTrack: true });
// A SHOULDER CARD'S ORBIT (feel/cards.js a pole's `view: { camera: 'shoulder', off }`): an action hero's chase stood `off` m
// to the right, as the card's camera stands, and never lifted by a tall room (rules-basic.js `tall`): the fight in front of
// the hero framed, not the hall's height over it (2026-12-02: lifted in a 16 m hall the eye stood 5.5 m up and the hero
// fell out of the bottom of the frame). Its distance and height stay a person's chase (hero-chase.js): the card's D and h
// were set in the feel lab's wider view, and in the page's 40° one they cut the hero's feet off. Another card's camera, or
// none → null: the chase as it was, a building's tall rooms lifting it.
export function shoulderOrbit(G) {
  const V = G.feel ? POLES[readFeel(G.feel).pole].view : null;
  return V?.camera === 'shoulder' ? (V.off ? { shoulder: V.off } : {}) : null;
}
// (a card whose view says `tall: false`, feel/cards.js: its chase is never lifted by a tall room either, the fight
// framed indoors as it is out of doors: Fallen Angel's town and its cathedral seen alike)
const keepsChase = (G) => (G.feel ? POLES[readFeel(G.feel).pole].view.tall === false : false);
const orbitChase = (G, cam0, tall) => { const S = shoulderOrbit(G); return { ...cam0, ...(S ?? {}), steer: 'orbit', ...ACTION_ORBIT, ...(tall && !S && !keepsChase(G) ? { tall: true } : {}) }; };
// THE BODY'S OWN SHOT (adornment.js BASIC_VERBS 'shoot'): a hero carrying a firearm in its right hand for its shot fires
// it as the quick shooter's player does (quick.js shootCast): a pistol the handgun's numbers, a long gun the rifle's,
// fired from the eye; its body hittable; played third person, over the shoulder (its rounds converging on the
// crosshair). A hero carrying nothing for it, as it was.
const shotItem = (G) => (G.characters?.hero?.adornment?.items ?? []).find((it) => it.slot === 'right' && (it.serves ?? []).includes('shoot')) ?? null;
const FIRE_LEGEND = 'click  fire';
// A STEP IN: a building's way in has the wall at its back, and the hero's chase is pulled in against it
// (follow-pull-in.js) until the hero's back fills the frame. The hero starts a few steps into the entry room, along its
// heading, where the room holds that point (half a metre clear of its walls); the level's own ends stay at the door
const STEP_IN = 2.5;
function steppedIn(plan, spawn, heading) {
  const r = plan.rooms.find((x) => x.id === plan._program.entry), q = [r3(spawn[0] + Math.cos(heading) * STEP_IN), r3(spawn[1] + Math.sin(heading) * STEP_IN), spawn[2]];
  return r && q[0] > r.x + 0.5 && q[0] < r.x + r.w - 0.5 && q[1] > r.y + 0.5 && q[1] < r.y + r.d - 0.5 ? q : spawn;
}
function armedPilot(G, entity, cam) {
  const it = shotItem(G);
  if (!it) return { entity, camera: null };
  const over = shoulderOf(cam ?? 'third-person', true), gun = it.build?.item === 'pistol' ? SHOOT.gun : SHOOT.rifle;
  return {
    entity: { ...entity, weapon: { ...gun, eye: 1.5, ...(over ? { converge: true } : {}) }, body: { ...entity.body, hittable: true, radius: 0.5, egg: { ...PERSON, cz: PERSON.c } } },
    camera: over ? { rule: 'follow', target: entity.id, ...over } : null,
  };
}
const SNEAK_TUNE = Object.freeze({ team: 'guards', rule: { guardRadius: 10, speed: 3, turnRate: 2.2 }, body: { hittable: false } });
import { feelRule, readFeel, takesOfCard, feelCard, lowerFeel, feelVayo, rollingHero } from './feel/lower.js';
import { POLES } from './feel/cards.js';
import { reachOf } from './feel/reach.js';
import { footRule } from './foot.js';
import { laidCasting, laidJoins } from './casting.js';
import { readCourse, courseAt, coursePlan, courseLaws, joinLaw, lowerCourse, slabOf } from './course.js';
import { courseCube, courseColours, skinCourse } from './course-skin.js';
import { juiceOfGame } from './juice.js';
import { tempoOfGame } from './tempo.js';
import { keyingOfGame } from './keying.js';
import { styleMeterOfGame, levelRankOf, vitalsOf, STYLISH } from './style-meter.js';
import { gradeOfGame } from './grade.js';
import { readGrade } from '../scene/channels/grade.js';
import { readBuildingParked, parkIn, paintOfDress } from '../vehicle-registry/parked.js';
import { industrialPlan, industrialManifest } from './mission-industrial.js';
import { roleOf } from '../era/stocking.js';
import { camoForSetting } from '../car-designer/livery-cut.js';
import { deliveryGuide } from './delivery-goal.js';
import { gridEnds } from '../level/grid-ends.js';
import { isPaged } from '../folk/pages.js';

// the world's juice (juice.js): its effects' floor, composed from its register and its game type, on every level; none
// written, nothing laid
const juiceOf = (G) => { const J = juiceOfGame(G); return J ? { fxStyle: J.fxStyle } : {}; };
// the world's clock (tempo.js): the moments that slow or hold its live levels, on every level; none written, nothing laid
const tempoOf = (G) => { const T = tempoOfGame(G); return T ? { tempo: T.tempo } : {}; };
// its keying (keying.js): its bodies drawn on twos or threes in play, on every level; none written, nothing laid
const keyingOf = (G) => { const K = keyingOfGame(G); return K ? { keying: K.keying } : {}; };
// the style meter (style-meter.js): how well the hero fights, on every level it strikes on; none written, nothing laid
// the way on (game/hud-mana.js `ways`): a gauntlet whose arenas are walked into (a level's tasks, tasks.js) names the
// one waiting in its arm var (game/wave-gauntlet.js); the arrow points to its ring
const waysOf = (mechanics) => { const g = (mechanics ?? []).find((m) => m && m.kind === 'wave-gauntlet' && Array.isArray(m.arenas) && m.arenas.some((a) => a.enter)); return g ? { var: `__wg_${g.id ?? 'gauntlet'}_arm`, at: g.arenas.map((a) => (a.enter ? a.enter.at.slice() : null)) } : null; };
// (the vitals are the HUD's, not the runtime's: kept off the page's meter)
const meterOf = (G) => { const M = styleMeterOfGame(G); if (!M) return {}; const { vitals: _v, ...styleMeter } = M.styleMeter; return { styleMeter }; };
// the world's grade (grade.js): the look over every frame of its levels; none written, nothing laid
// (a level that carries its own, a building's `grade`, keeps it: laid already with its stage)
const gradeOf = (G, own = null) => { if (own && own.grade !== undefined) return {}; const R = gradeOfGame(G); return R ? { grade: R.grade } : {}; };
// the grade its people are played at (figure-grades.js): a game's levels play the PLAY grade, the cinematics pose theirs
const figuresOf = () => ({ figureGrade: PLAY_GRADE });

const EYE_FALLBACK = 1.7;
// a person's eye over a hero whose position is its feet (playerWorld's pilot stands at eye 0)
const HERO_EYE = 1.6;
// the ¾ overhead camera: north up the screen, 60° below the horizon, far enough back to read a trail's next turn
// the flags slice a world's breaks are kept in (the aftermath mechanic)
// (a town's or a district's sky words, carried from its style onto its geocube: world.js skyOfStyle; its hour first, as
// it always was, so a level that names no other word is the manifest it was)
const skyWords = (R) => { const { spec, cube, enter, ...sky } = R; return sky; };

export const AFTERMATH_SLICE = 'aftermath';
const OVERHEAD = Object.freeze({ yaw: Math.PI / 2, tilt: Math.PI / 3, dist: 14, lookH: 1 });
const r3 = (v) => Math.round(v * 1000) / 1000;

/** Every stage of every level, the start level first, then the rest in the world's order. */
export function gameStages(world, { only = null } = {}) {
  const G = readGameworld(world), order = [G.start, ...G.ids.filter((id) => id !== G.start)], out = [], hours = {}, horizons = {};
  // (a megaworld's slice: only its zones built, the rest on the horizon only, megaworld.js)
  const cut = sliceOf(G.megaworld);
  for (const level of order) {
    if (only && level !== only) continue;
    if (cut && !cut.has(level)) continue;
    const R = resolveLevel(G, level);
    if (world.quick?.gaps) {
      const { cube } = cubeOfWorld(world);
      if (G.ids.length !== 1 || cube.space?.levelForm !== 'course' || cube.space?.camera !== 'follow' ||
          !cube.power?.rules?.includes('platform') || !cube.power?.mechanics?.includes('reach-exit'))
        throw new Error('Detached ground requires one platform course, a follow camera and a reach-exit goal.');
      out.push({level, index: 0, node: 'path', section: 'islands', label: R.name,
        gaps: world.quick.gaps, moves: world.intent?.cube?.power?.moves ?? [], course: G.levels[level].course, manifest: {kind: 'controllable'}});
      continue;
    }
    if (R.style?.hour !== undefined) hours[level] = R.style.hour;
    if ((R.style?.horizon ?? G.style?.horizon) !== undefined) horizons[level] = R.style?.horizon ?? G.style?.horizon;
    // a kitchen level is one stage: a kitchen room of its own (kitchen-level.js), never laid by a trail
    if (R.kitchen) { out.push({ level, node: 'kitchen', section: 'kitchen', index: 0, label: R.name, kitchen: R.kitchen, manifest: kitchenLevel(G, { ref: level, spec: R.kitchen }).manifest }); continue; }
    // a building level is one stage: its rooms laid from its program (or the building already made, by ref)
    // (a MISSION in it, mission-building.js: its phases placed in the building's rooms from its plan read as a fighting
    // map; the plan rides the stage for the order that lays its pilot, cast and tasks, the page's `mission` its manifest)
    if (R.building && R.mission) { out.push(missionBuildingStage(G, R, level)); continue; }
    // (a building level its name where it has one: the screens call it that, not '<id> · building')
    if (R.building) { out.push({ level, node: 'building', section: 'building', index: 0, ...(G.levels[level]?.name ? { label: G.levels[level].name } : {}), building: R.building, manifest: levelBuildingStage(G, R, level) }); continue; }
    // a glyph-map level is one stage: the whole level one world on one page (level/grid-scene.js), walked end to end
    // (a ZONED map, level/zones.js: a stage a segment, each its own page, its walk's first segment first and its last
    // last, the segments off the walk after; each crossed into at the plan's gates, mapPlan)
    if (R.glyphs?.zoned) {
      // (`zoned` a list of pages, each the segments walked as one, `[['A', 'B']]`: a segment no page names is a page of
      // its own; a page in the order of its first segment's)
      // (a climax whose boss is fought by the boss director, a beast of the boss shelf: taken off the climax, fought in its
      // own LAIR, a page more after the last, ./lair.js)
      // (and its lair's CAVE RUN, `lair`, lair.js readLairRun: the lair's alone, never the map pages')
      const { zoned, lair: lairRun, ...glyphs0 } = R.glyphs, lairBoss = lairBossOf(G, glyphs0), glyphs = lairBoss ? withoutLairBoss(glyphs0, lairBoss) : glyphs0, P = readGrid(glyphs.grid, 'glyphs').plan, order = [...P.route, ...Object.keys(P.segments).filter((S) => !P.route.includes(S))];
      const groups = Array.isArray(zoned) ? zoned : [], pageOf = (S) => groups.find((g) => g.includes(S)) ?? [S], pages = [];
      for (const S of order) { const g = pageOf(S); if (!pages.includes(g)) pages.push(g); }
      // (a page is titled by its places' names, the plan's key: 'The village', 'The meadow road and the old ruins'; a
      // place the key leaves unnamed, the page's letters as before)
      const named = (g) => { const ns = g.map((S) => (glyphs.grid?.plan?.key ?? P.key)?.[S]?.name); if (!ns.every((x) => typeof x === 'string' && x)) return null; const t = ns.length > 1 ? `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}` : ns[0]; return t[0].toUpperCase() + t.slice(1); };
      pages.forEach((g, index) => { const zone = g.length > 1 ? g : g[0], label = named(g); out.push({ level, node: g.join('+'), section: 'map', index, zone, ...(label ? { label } : {}), manifest: { kind: 'map', level: { ...glyphs, zone } } }); });
      if (lairBoss) out.push(lairStage(level, pages.length, lairBoss, G, lairRun ? readLairRun(lairRun, `levels.${level}.glyphs.lair`) : null));
      continue;
    }
    if (R.glyphs) { out.push({ level, node: 'map', section: 'map', index: 0, manifest: { kind: 'map', level: R.glyphs } }); continue; }
    // a side map level is one stage: the map on its cube (side-map/scene.js), laid for the hero its level order makes
    if (R.sidemap) { out.push({ level, node: 'map', section: 'sidemap', index: 0, label: G.levels[level]?.name ?? level, manifest: { kind: 'geocube', show: 'sidemap', cube: R.style?.geocube ?? G.style?.geocube ?? SIDE_CUBE, seed: R.seed, sidemap: R.sidemap } }); continue; }
    // a metroidvania level is one stage: its box built for the hero its level order makes (metroidvania/scene.js)
    if (R.metroidvania) { out.push({ level, node: 'box', section: 'metroidvania', index: 0, label: G.levels[level]?.name ?? level, manifest: { kind: 'geocube', show: 'metroidvania', cube: R.style?.geocube ?? G.style?.geocube ?? SIDE_CUBE, seed: R.seed, metroidvania: R.metroidvania, ...(R.segment !== undefined ? { segment: R.segment } : {}) } }); continue; }
    // a geocity level is one stage: the district on its cube (geocity/scene.js: an evocation), walked from its streets
    if (R.geocity) {
      out.push({ level, node: 'district', section: 'geocity', index: 0, label: G.levels[level]?.name ?? level, manifest: { kind: 'geocube', cube: R.geocity.cube, show: 'geocity', seed: R.seed, geocity: R.geocity.spec, ...skyWords(R.geocity) } });
      // (its museum and its office tower entered at their doors, geocity/museum.js and scene.js `office`: each a level of its
      // own after the district, linked by its door, and its other walk-ins' (geocity/walkins.js); the office's a desk's, deskwork's: gameworld/temp-agency.js)
      if (R.geocity.spec?.museum || R.geocity.spec?.office || R.geocity.spec?.cityhall || R.geocity.spec?.enter?.length) (stageEnds(out[out.length - 1].manifest).doors ?? []).forEach((d, k) => out.push({ level, node: `district-${d.id}`, section: 'interior', index: k + 1, outside: { node: 'district', index: 0, door: d.id }, building: { use: d.inside.use }, label: d.inside.name, ...(d.inside.desk ? { desk: true } : {}), ...(d.inside.clerk ? { clerk: true } : {}), manifest: interiorStage(d.inside) }));
      continue;
    }
    // a geotown level is one stage: the town on its cube (geotown/scene.js), walked from its streets
    if (R.geotown) {
      out.push({ level, node: 'town', section: 'geotown', index: 0, ...(G.levels[level]?.name ? { label: G.levels[level].name } : {}), manifest: { kind: 'geocube', cube: R.geotown.cube, show: 'geotown', seed: R.seed, geotown: R.geotown.spec, ...skyWords(R.geotown), ...(R.geotown.route ? { route: R.geotown.route } : {}), ...(R.geotown.enter?.length ? { enter: [...R.geotown.enter] } : {}) } });
      // (its houses entered at their doors, each a level of its own after the town, linked by its door)
      const st = out[out.length - 1];
      (stageEnds(st.manifest).doors ?? []).forEach((d, k) => out.push({ level, node: `town-${d.id}`, section: 'interior', index: k + 1, outside: { node: 'town', index: 0, door: d.id }, building: { use: d.inside.use }, manifest: inPalette(interiorStage(d.inside), R.style?.palette ?? G.style?.palette, `${level}/town-${d.id}`) }));
      continue;
    }
    // a city level is its segments: a line of them from its way in to its way out in a linear world, all of them in a map
    if (R.city) { out.push(...cityStages(level, R.city, G.topology === 'interconnected')); continue; }
    // an industrial level is one stage: the yard designed and the place's recipe (mission-industrial.js), its plan riding
    // the stage for the order that lays its cast and its tasks
    if (R.industrial) {
      const P = industrialPlan(G, R.industrial.I, { spec: R.industrial.spec, seed: R.industrial.seed });
      if (!P) throw new Error(`levels: ${level}.industrial is fought with the guns the world carries, and this world carries none`);
      out.push({ level, node: 'yard', section: 'industrial', index: 0, label: G.levels[level]?.name ?? level, manifest: P.recipe, mission: P }); continue;
    }
    // a mission level is one stage: the firing range stretched into sections (mission-level.js), its ground its own; its
    // plan (the composition, the brief, the laws) rides the stage for the order that lays its pilot, cast and tasks
    // an infiltration level is one stage: its floor, its cover, its guards and its tasks (infiltration-level.js), its
    // words riding the stage for the order that lays its operative and its guards
    if (R.infiltration) { const P = readInfiltration(R.infiltration, `${level}.infiltration`); out.push({ level, node: 'infiltration', section: 'infiltration', index: 0, label: G.levels[level]?.name ?? level, manifest: infiltrationStage(G, P), infiltration: P }); continue; }
    if (R.mission) { const P = missionPlan(G, R.mission); out.push({ level, node: 'mission', section: 'mission', index: 0, label: G.levels[level]?.name ?? level, manifest: missionStage(G, P), mission: P }); continue; }
    // a street level is one stage: the street (brawl-cast.js streetLevel), laid again on the game's hero and foes when
    // its level is made (levelOrder)
    if (R.brawlStreet) { out.push({ level, node: 'street', section: 'street', index: 0, street: R.brawlStreet, manifest: streetLevel(G, R.brawlStreet, { title: R.name, ...STREET_LAY }).manifest }); continue; }
    // a runner level is one stage: the run (worlds/controllable/runner.js), its ground a floor, its rows laid in play
    if (R.runner) { out.push({ level, node: 'runner', section: 'runner', index: 0, manifest: runnerStage(R.runner) }); continue; }
    // an obstacle course is one stage: the lane (roll-course.js), its slots filled by the level's roll, sized for the hero
    if (R.obstacles) { out.push({ level, node: 'obstacles', section: 'obstacles', index: 0, manifest: obstacleStage(G, R.obstacles) }); continue; }
    // a roadway level is one stage: the track (roads/track.js), its manifest the roadway kind's
    if (R.roadway) { out.push({ level, node: 'roadway', section: 'roadway', index: 0, manifest: { kind: 'roadway', ...R.roadway, seed: R.seed } }); continue; }
    // an airspace level is one stage: the flight map (skyscape/airspace.js), its manifest the airspace kind's, titled by
    // the level's name (a lesson's, a stage's)
    // manifest, coloured by the level's palette (the world's, or the world's moved by its script) where it has one
    // (an assault frame's level is fought on a geocube's own land, assault-frame/field.js: pure terrain in the seventh
    // generation's form render, no trail and no map of the flight's; the frame and its form ride on the stage)
    if (R.airspace?.frame) { out.push({ level, node: 'field', section: 'airspace', index: 0, label: G.levels[level]?.name ?? level, frame: R.airspace.frame, manifest: frameLevelManifest(R) }); continue; }
    if (R.airspace) { const pal = R.style?.palette ?? G.style?.palette; out.push({ level, node: 'airspace', section: 'airspace', index: 0, label: G.levels[level]?.name ?? level, manifest: { kind: 'airspace', ...R.airspace, seed: R.seed, ...(pal ? { palette: pal } : {}) } }); continue; }
    const laid = layLevel(R.level);
    // a level whose trails are all courses a side camera plays is ONE side strip: its trails its SEGMENTS, end to end
    // along one straight lane, each its own length and its own course (sideSegments, stripCourse), played on one page
    if (laid.stages.length > 1 && laid.stages.every((s) => sideCourse(G, level, s))) {
      const s0 = laid.stages[0], { seed } = outTrailStyle(s0.manifest), scenery = R.style?.scenery ?? G.style?.scenery, side = { ...sideSegments(G, level, laid.stages), ...(scenery !== undefined ? { scenery } : {}) };
      out.push({ level, node: s0.node, section: s0.section, index: 0, label: G.levels[level]?.name ?? level, manifest: { kind: 'geocube', show: 'side', cube: R.style?.geocube ?? G.style?.geocube ?? SIDE_CUBE, seed, side } });
      continue;
    }
    // the level's buildings stand on the section they name, or on its first trail
    const home = (b) => b.node ?? laid.stages.find((s) => s.section === 'trail')?.node;
    laid.stages.forEach((s, i) => {
      const here = (R.buildings ?? []).filter((b) => home(b) === s.node).map(({ node: _n, ...b }) => b);
      // the town's street stands on the first trail
      const street = R.street && s.node === laid.stages.find((x) => x.section === 'trail')?.node ? { ...R.street, seed: R.seed } : null;
      // the field its intent laid (lay-concerns.js), on the first trail it was flattened on
      const first = s.node === laid.stages.find((x) => x.section === 'trail')?.node;
      // a platformer's course seen from the side is a SIDE STRIP (era/geocube-side.js): the course skinned in the level's
      // geocube, its land behind it in layers, no valley round it; its lane the trail's length, straight
      if (sideCourse(G, level, s)) {
        const { st, seed } = outTrailStyle(s.manifest), span = outTrailSpan(st, s.manifest.trail === true ? {} : s.manifest.trail, seed);
        out.push({ level, node: s.node, section: s.section, index: i, manifest: { kind: 'geocube', show: 'side', cube: R.style?.geocube ?? G.style?.geocube ?? SIDE_CUBE, seed, side: { length: r3(span.D) } } });
        return;
      }
      // a loop's track: nothing grows on it (era/reserve.js)
      const keep = (R.loop || R.arena) && first ? { _keepOut: [...(R.loop?.keep ?? []), ...(R.arena?.keep ?? [])] } : {};
      // a stage drawn in a composed look carries the recipes that compose its kit (the look registry is the process's own)
      const looks = s.manifest?.kit ? looksOfKit(s.manifest.kit) : null;
      // a stage on a nature or jungle kit in a palette world carries the palette as its builder reads it
      const painted = paintedPalette(s.manifest, R.style?.palette ?? G.style?.palette);
      // (a level that builds is solid, era/solid.js: no flat building polygons)
      const manifest = here.length || street || keep._keepOut || looks || painted ? { ...s.manifest, ...(here.length ? { buildings: here } : {}), ...(street ? { town: street } : {}), ...(here.length || street ? { solid: true } : {}), ...keep, ...(looks ? { looks } : {}), ...(painted ? { palette: painted } : {}) } : s.manifest;
      const field = { ...(R.field && first ? { field: R.field } : {}), ...(R.board && first ? { board: R.board } : {}), ...(R.loop && first ? { loop: R.loop } : {}), ...(R.arena && first ? { arena: R.arena } : {}) };
      // (a painted backdrop the style's `horizon` asks for behind every trail, matte-paint/backdrop.js)
      const BD = s.section === 'trail' ? (R.style?.horizon ?? G.style?.horizon) : undefined;
      const manifestB = BD === undefined ? manifest : { ...manifest, trail: { ...(manifest.trail && typeof manifest.trail === 'object' ? manifest.trail : {}), backdrop: BD } };
      out.push({ level, node: s.node, section: s.section, index: i, manifest: withFormGrass(manifestB), ...field });
    });
    // the insides of the buildings whose scene changes at the door: each a level of its own, after the level's stages,
    // linked by its door (the outside's `door` ↔ the inside's `out`)
    let k = laid.stages.length;
    for (const st of out.filter((x) => x.level === level && (x.manifest?.buildings || x.manifest?.town))) {
      for (const d of stageEnds(st.manifest).doors ?? []) {
        out.push({ level, node: `${st.node}-${d.id}`, section: 'interior', index: k++, outside: { node: st.node, index: st.index, door: d.id }, building: { use: d.inside.use }, manifest: inPalette(interiorStage(d.inside), R.style?.palette ?? G.style?.palette, `${level}/${st.node}-${d.id}`) });
      }
    }
  }
  // (a world's painted horizon on its maps too, a map's own backdrop over it: level/grid-scene.js aims it at the map's
  // goal)
  for (const s of out) {
    if (s.section !== 'map' || s.manifest?.kind !== 'map' || s.manifest.level?.backdrop !== undefined) continue;
    const H = horizons[s.level];
    if (H !== undefined) s.manifest = { ...s.manifest, level: { ...s.manifest.level, backdrop: H } };
  }
  // (a trail whose painted backdrop asks for the place ahead, `landmark: 'ahead'` (matte-paint/backdrop.js): the next
  // place the walk leads to painted on its horizon past its exit, a keep for a castle, a tower, a ruin for a crypt)
  aheadLandmarks(out);
  // (a megaworld's horizon on each zone's painted backdrop: the rest of its world at their bearings, where geography
  // lets them be seen, gameworld/far-horizon.js)
  megaworldHorizons(world, out);
  // the style's hour lights the outside of a stage its level's geocube paints (world.js resolveLevel); an outside stage
  // no cube paints (a section in its own kit, a level with no cube, a building, a city, a track…) is lit as before, and
  // says so (`unlit`: stageLevelOrder's advice). An inside has no outside to light. No hour: every stage as it was
  if (!Object.keys(hours).length) return out;
  const lit = (s) => ((s.section === 'trail' || s.section === 'meru') && s.manifest?.geocube !== undefined) || s.section === 'geotown' || s.section === 'geocity' || (s.section === 'map' && s.manifest?.level?.geocube !== undefined);
  return out.map((s) => (hours[s.level] === undefined || s.section === 'interior' || lit(s) ? s : { ...s, unlit: hours[s.level] }));
}

/** A megaworld's horizon on every painted backdrop of its zones (a trail's `trail.backdrop`, a map's `level.backdrop`):
 *  each zone's slots, composed once (gameworld/far-horizon.js horizonOf: the rest of the world at their bearings from its
 *  way on, seen where they clear the land between), laid as the backdrop's `slots`, so the page stays a pure function
 *  of its manifest. A backdrop that brings its own slots keeps them; a world without a megaworld, or a page without a
 *  backdrop, is as it was. A map's frame is aimed at its goal, a trail's along its walk: each the zone's way on. The
 *  horizon's laws over its zone ride the stage (`horizonLaws`, stageLevelOrder's advice: they never refuse). */
function megaworldHorizons(world, out) {
  if (!world?.megaworld) return;
  const painted = (s) => (s.section === 'trail' ? s.manifest?.trail?.backdrop : s.section === 'map' ? s.manifest?.level?.backdrop : undefined) || null;
  const open = (s) => { const B = painted(s), words = B === true ? {} : B; return words && typeof words === 'object' && words.slots === undefined ? words : null; };
  if (!out.some(open)) return;
  const signatures = farSignatures(world, out), horizons = {};
  for (const z of Object.keys(signatures)) if (signatures[z]) { const H = horizonOf(world, out, z, { signatures }); if (H) horizons[z] = H; }
  const laws = horizonLaws(world, out, { signatures, horizons });
  for (const s of out) {
    const words = open(s), slots = words ? horizons[s.level]?.slots : null;
    if (!slots?.length) continue;
    s.manifest = s.section === 'trail' ? { ...s.manifest, trail: { ...s.manifest.trail, backdrop: { ...words, slots } } } : { ...s.manifest, level: { ...s.manifest.level, backdrop: { ...words, slots } } };
    s.horizonLaws = laws.filter((l) => l.zone === s.level).map(({ law, ok, says }) => ({ concern: 'horizon', law, holds: ok, says }));
  }
}

/** The place each trail stage leads to, painted on its backdrop's horizon where it asks (`landmark: 'ahead'`): the first
 *  stage after it that is a place (a building, a town, a city), seen as landmarkOfPlace says, straight past its exit. */
function aheadLandmarks(out) {
  out.forEach((s, i) => {
    const B = s.manifest?.trail?.backdrop;
    if (!B || typeof B !== 'object' || B.landmark !== 'ahead') return;
    const next = out.slice(i + 1).find((x) => x.section !== 'interior' && x.section !== 'trail') ?? null;
    const use = next?.building?.use ?? next?.manifest?.buildings?.[0]?.use ?? (next ? next.section : null) ?? s.manifest.buildings?.at(-1)?.use;
    s.manifest = { ...s.manifest, trail: { ...s.manifest.trail, backdrop: { ...B, landmark: { kind: landmarkOfPlace(use), at: 'exit' } } } };
  });
}

/**
 * A city level's stages: its plan laid (and cut into segments), entered at `from` (the segment holding the core, by
 * default) and left from `to` (the segment the most portals away, by default). In a line of levels, the segments along
 * the fewest portals between them, each opening only toward the one before and the one after; in a map, every segment,
 * the way in first and the way out last, each joined to its neighbours at their portals. Each stage's manifest is the
 * whole plan with its `level` (city/plan/level.js lowers it on every read).
 */
export function cityStages(level, C, map = false) {
  let recipe;
  try { recipe = inferCity({ ...C.plan, segments: C.plan.segments ?? true }).recipe; } catch (e) { throw new Error(`gameworld: levels.${level}.${e.message}`); }
  const d = designCity(recipe), segs = d.segments ?? [];
  const byId = new Map(segs.map((x) => [x.id, x])), name = (k) => `levels.${level}.city.${k}`;
  for (const k of ['from', 'to']) if (C[k] !== undefined && !byId.has(C[k])) throw new Error(`gameworld: ${name(k)} '${C[k]}' is not one of the city's segments (${segs.map((x) => x.id).join(', ')})`);
  const core = segs.find((x) => d.field.cx >= x.rect.x0 && d.field.cx < x.rect.x1 && d.field.cy >= x.rect.y0 && d.field.cy < x.rect.y1) ?? segs[0];
  const from = C.from ?? core.id;
  // the fewest portals from the way in to every segment
  const hops = new Map([[from, 0]]), prev = new Map(), queue = [from];
  while (queue.length) { const a = queue.shift(); for (const nb of byId.get(a).neighbours) if (!hops.has(nb.id)) { hops.set(nb.id, hops.get(a) + 1); prev.set(nb.id, a); queue.push(nb.id); } }
  const to = C.to ?? [...hops.keys()].reduce((b, id) => (hops.get(id) > hops.get(b) ? id : b), from);
  if (!hops.has(to)) throw new Error(`gameworld: ${name('to')} '${to}' cannot be reached from '${from}' through the city's portals`);
  const stage = (segment, i, lv) => ({ level, node: segment, section: 'city', index: i, city: { segment, neighbours: byId.get(segment).neighbours.map((n) => n.id), ...(C.stalker ? { stalker: true } : {}) }, manifest: { kind: 'city', ...recipe, level: { segment, ...lv } } });
  if (map) {
    const order = [from, ...segs.map((x) => x.id).filter((id) => id !== from && id !== to && hops.has(id)), ...(to !== from ? [to] : [])];
    return order.map((id, i) => stage(id, i, {}));
  }
  const path = [to]; while (path[0] !== from) path.unshift(prev.get(path[0]));
  return path.map((id, i) => stage(id, i, { route: { ...(i > 0 ? { from: path[i - 1] } : {}), ...(i + 1 < path.length ? { to: path[i + 1] } : {}) } }));
}

/** The moves the world's hero starts with (characters.hero.actions.moves, actions.js HERO_MOVES): the patch they make
 *  to its platform rule (null with none), and its player made over it: the rule, the traversal states' clips
 *  (player.js traversalStates: the wall's and the line's states play a clip every figure has), F named on the legend. */
function heroMoves(G) {
  const ids = G.characters?.hero?.actions?.moves ?? [];
  return ids.length ? Object.assign({}, ...ids.map((id) => HERO_MOVES[id].rule)) : null;
}
// THE POWERS' MOVES the hero starts with (actions.js TRAVERSAL_MOVES): a power with a `move` the hero gains at the early
// stage (or any, where the page lays no stages) is granted from the first level, every level it plays; one that keys a
// map's door is found there instead (game.powers), and one gained later waits on its stage. → the move ids, or []
function startingGrants(G) {
  const A = G.characters?.hero?.actions;
  if (!A?.powers?.length) return [];
  const keyed = new Set(powerKeys(G).map((p) => p.id)), staged = (A.progression ?? []).length > 0;
  const early = new Set(staged ? (A.progression.find((s) => s.stage === 'early')?.gains ?? []) : A.powers.map((p) => p.id));
  return A.powers.filter((p) => p.move && early.has(p.id) && !keyed.has(p.id)).map((p) => ({ move: p.move, ...(p.element ? { element: p.element } : {}), ...vayoTune(G, p.move) }));
}
// a vayo move's tuning by the game's feel card (feel/lower.js feelVayo): only a power that grants one reads it
const vayoTune = (G, move) => { if (!G.feel || !String(move).startsWith('vayo-')) return {}; const t = feelVayo(feelCard(G.feel)); return t ? { tune: t } : {}; };
// THE LATER POWERS' MOVES: a power with a `move` gained after the starting stage (not one that keys a map's door) is the
// hero's the moment its node is gained (the stats' `bought`), and from the start of a level where it already is
// (game.powers `bought`, scene/channels/game.js). → [{ id, move }]
function laterGrants(G) {
  const A = G.characters?.hero?.actions, prog = A?.progression ?? [];
  if (!A?.powers?.length || !prog.length) return [];
  const keyed = new Set(powerKeys(G).map((p) => p.id)), early = new Set(prog.find((s) => s.stage === 'early')?.gains ?? []);
  return A.powers.filter((p) => p.move && !early.has(p.id) && !keyed.has(p.id) && prog.some((s) => s.gains.includes(p.id))).map((p) => ({ id: p.id, move: p.move, ...(p.element ? { element: p.element } : {}), ...vayoTune(G, p.move) }));
}
function withMoves(P, moves, grants = []) {
  if (!moves && !grants.length) return P;
  const figures = moves ? Object.fromEntries(Object.entries(P.figures || {}).map(([k, f]) => [k, { ...f, ...(f.clips ? { clips: traversalStates(f.clips) } : {}) }])) : P.figures;
  // (each grant over the rule as it stands: a high jump the hero's own half as high again, a second jump at least one)
  const grant = (rule) => grants.reduce((r, m) => { const g = TRAVERSAL_MOVES[m.move ?? m].rule(r, m); return { ...r, ...g, ...(g.airJumps ? { airJumps: Math.max(r.airJumps ?? 0, g.airJumps) } : {}) }; }, rule);
  return { ...P, figures, entities: P.entities.map((e, i) => (i === 0 ? { ...e, rule: grant({ ...e.rule, ...(moves ?? {}) }) } : e)) };
}
// a hero runs and walks with Z held (player.js HERO_WALK_RUN); a mascot pilot runs on its own clips, and a hero with the
// gear (the swing and zip) runs as it did
const walkRun = (pilot, extra = '') => (pilot || /\bF\s/.test(extra ?? '') ? 'W / S  run' : HERO_WALK_RUN);
// (the air's own keys a feel gives: an air dash alone on F, `dash.ground: false`, and the glide held on the jump)
export const airKeys = (R) => `${R?.dash?.ground === false ? ' · F in the air  air dash' : ''}${R?.glideFall > 0 ? ` · Space held in the air  glide${R.glideSpent ? ' (once the air jumps are spent)' : ''}` : ''}`;
// THE WORLD'S FEEL ON ITS HERO (feel/lower.js), as every level that plays the hero lowers it, the field's, a lair's and a
// building's alike: its card's rule (`written`: its ground speeds, its sprint and stamina, its air) and its own jumps
// (`takes`, its card's where it names any); a world with no feel, neither. And the keys it adds to the hero's legend.
// (Before 2026-12-03 a lair and a building played the hero on the platform rule's defaults: a slower run, no sprint)
function heroFeel(G) {
  if (!G.feel) return { written: null, takes: null };
  return { written: feelRule(G.feel), takes: readFeel(G.feel).takes ? takesOfCard(feelCard(G.feel)) : null };
}
const feelKeys = (written, rule, footed = null) => `${written?.dash && written.dash.ground !== false ? ' · F  dash' : written?.sprint ? ' · F  run' : rule?.stamina ? ` · F  sprint (stamina)${rule.dodge ? ' · F F  dodge' : ''}` : ''}${written?.sprintSpeed || footed ? ' · Shift  sprint' : ''}${written?.buster ? ' · J  fire (hold: charge)' : ''}${airKeys(written)}`;
const movesLegend = (moves) => (moves && moves.gear ? ' · F  swing (in the air), zip (on the ground)' : '');

/** A city segment's create_sketch call: its manifest with the levels of its neighbours by ref, and in a map the world's
 *  ways out of the city (`map`: mapPlan's for this stage) at its start (back) or its farthest crossing (on). The
 *  segment's own first-person walker plays it: a city is in its own units, not the hero's metres. A stalker's city
 *  (`city.stalker`) is played by the world's hero instead (`level.hero`), turned into the city's units where it is
 *  lowered (city/plan/level.js); with no hero, a stand-in. */
function cityLevelOrder(G, stage, { title, map = null, cityRefs = {}, heroRef = null, heroGaits = null } = {}) {
  const name = title ?? `${G.name ?? G.id} · ${stage.level} · ${stage.node}`;
  // a map world's keys laid here go on the segment's tallest roof the hero reaches (city/plan/level.js cityFound); its
  // power keys' moves ride as grants in metres, turned into the city's units where it is lowered
  const found = map ? [...(map.keys ?? []).map((item) => ({ item, into: 'bag' })), ...(map.powers ?? []).map((item) => ({ item, into: 'powers' }))] : [];
  const pk = map ? powerKeys(G) : [];
  const powers = pk.length ? Object.fromEntries(pk.filter((p) => p.move).map((p) => [p.id, TRAVERSAL_MOVES[p.move].rule({ jumpSpeed: CITY_HERO.rule.jumpSpeed }, { ...p, ...vayoTune(G, p.move) })])) : null;
  const ways = map ? [...map.on.map((w) => ({ id: w.id, to: w.to, at: 'end', ...(w.gate ? { gate: w.gate } : {}) })), ...map.back.map((w) => ({ id: w.id, to: w.to, at: 'start' }))] : [];
  const refs = Object.fromEntries(Object.entries(cityRefs).filter(([id]) => id !== stage.node));
  const hero = stage.city.stalker ? { hero: { ...(heroRef ? { ref: heroRef } : {}), ...(heroRef && heroGaits ? { gaits: heroGaits } : {}) } } : {};
  const manifest = { ...stage.manifest, title: name, level: { ...stage.manifest.level, ...(Object.keys(refs).length ? { refs } : {}), ...(ways.length ? { ways } : {}), ...hero, ...(found.length ? { found } : {}), ...(powers ? { powers } : {}) } };
  return { tool: 'create_sketch', args: { title: name, manifest } };
}

/** An airspace stage's anchors, read off its map and its course (skyscape/): the first pad's threshold to start on,
 * looking down it, the course's finish (the runway's touchdown zone) to end at. Not data: the map, the ground, the
 * course and the laws (the map's and the course's) ride along for the pilot and the goal (as airMap, airField, course and
 * airLaws: a stage's `field` is its flattened ground, set per call). Drawn once per manifest. */
const AIR_ENDS = new Map();
export function airspaceEnds(manifest) {
  const key = JSON.stringify(manifest);
  if (AIR_ENDS.has(key)) return AIR_ENDS.get(key);
  if (AIR_ENDS.size > 8) AIR_ENDS.clear();
  // A SCROLL STAGE (scroll-stage/, Blaze Gunner's): no flight map; started where its ship stands on the screen, ended
  // at its track's last screen; its play is its own (scrollStagePlay), laid as the pilot's part
  if (manifest.scroll !== undefined) {
    const G = scrollStageOf(manifest), P = scrollStagePlay(manifest), e0 = P.entities[0], V = SCROLL_VIEWS[G.view];
    const end = [G.extent.u[1], G.extent.v[1]], exit = [0, 1, 2].map((k) => V.along[k] * end[0] + V.across[k] * end[1]);
    const out = { spawn: e0.transform.pos.slice(), heading: e0.transform.heading, exit, exitFrom: 'the stage\'s end', planar: false, beats: [], hazards: [], airLaws: [], ground: () => -1e4, scroll: { ...G, track: P.camera.track }, scrollPlay: P };
    AIR_ENDS.set(key, out);
    return out;
  }
  let map, field;
  try { ({ map, field } = airspaceOf(manifest)); } catch (e) { throw new Error(`levels: ${e.message}`); }
  const course = manifest.course ? planCourse(map, field, { ...(manifest.course === true ? {} : manifest.course), seed: manifest.seed ?? 1 }) : null;
  const F = map.rings.field, seat = seatCraft(map, field, course, { assist: manifest.assist }), [sx, sy] = seat.transform.pos;
  const exit = field.port ?? course?.finish?.at ?? course?.gates.at(-1).at ?? [0, F.hy, field.groundAt(0, F.hy)];
  const out = { spawn: [sx, sy, seat.ground], heading: seat.transform.heading, exit, exitFrom: course?.finish ? 'the runway' : 'the last gate', planar: false, beats: [], hazards: [] };
  // and the course flown by its own craft (skyscape/autopilot.js): the flight's walkability, a machine gate
  // (a trench run's proof is its line: down the middle, waypoints a little narrower than the trench, trench.js)
  // a rail stage (skyscape/rail-stage.js): its path, its hazards, its waves and its boss, laid on this map; started at
  // the way's head, ended in the boss's arena
  const rail = manifest.rail ? planRailStage(map, field, { seed: manifest.seed ?? 1, ...(manifest.rail === true ? {} : manifest.rail) }) : null;
  if (rail) { out.spawn = rail.path[0].slice(); out.heading = Math.atan2(rail.path[1][1] - rail.path[0][1], rail.path[1][0] - rail.path[0][0]); out.exit = rail.boss.at; out.exitFrom = 'the boss\'s arena'; }
  const run = rail ? null : course ?? (field.line?.length ? { gates: field.line.map((at) => ({ at, radius: field.trench.w / 2 - 5 })), laps: 1, finish: null } : null);
  const flown = run ? flyCourse(map, field, run, { rule: seat.rule }) : null;
  // a space map's own laws (space.js: turn room in three dimensions, the rocks clear of the course)
  const laws = [...(map.form === 'void' ? spaceLaws(map, field, course, seat.transform) : mapLaws(map)), ...(course ? course.laws : []), ...(rail ? rail.laws : []), ...(flown ? [{ law: 'flown', ok: flown.flown, note: flown.flown ? `flown by its own craft on its rule: every ${field.port ? 'waypoint down the trench' : 'gate'} in order${flown.landing ? `, then landed on the runway at ${flown.landing.sink} m/s and stopped` : ''}, in ${flown.time} s` : `not flown by its own craft: ${flown.reason}` }] : [])]
    .map((l) => ({ concern: 'airspace', law: l.law, holds: l.ok, says: l.note }));
  for (const [k, v] of Object.entries({ ground: (x, y) => field.groundAt(x, y), rocks: null, airMap: map, airField: field, course, seat, rail, cockpit: manifest.cockpit === true, airframe: manifest.airframe ?? null, airLaws: laws })) Object.defineProperty(out, k, { value: v, enumerable: false });
  AIR_ENDS.set(key, out);
  return out;
}

/** A frame level's field (assault-frame/field.js): its map's form (plain unless it names a field's form) on its ground's
 *  geocube (a massif field's own battlefield cube when it names none; Mars for the plain and the basin). */
export function frameLevelManifest(R) {
  const g = R.airspace.ground?.geocube, world = typeof g === 'string' ? g : g?.from ?? g?.id;
  return frameFieldManifest(FRAME_FIELDS[R.airspace.map?.form] ? R.airspace.map.form : 'plain', world ? { world } : {});
}

/** A frame's field's anchors (assault-frame/field.js): the frame stood south of the field's middle facing north on the
 * land's own ground, the field its bound, its exit the far side; the field's height its ground (as the page lays it).
 * Drawn once per manifest. */
const FIELD_ENDS = new Map();
const FRAME_INDOOR = Object.freeze({ probe: 3, collide: Object.freeze({ radius: 4, height: 9, step: 2 }) });
export function frameFieldEnds(stage) {
  const key = JSON.stringify([stage.manifest, stage.frame]);
  if (FIELD_ENDS.has(key)) return FIELD_ENDS.get(key);
  if (FIELD_ENDS.size > 8) FIELD_ENDS.clear();
  const F = frameField(stage.manifest.cube), [cx, cy] = F.centre, half = F.half, g = (x, y) => r3(F.heightAt(x, y));
  // (an airless field, the space ground's: no air to carry a sound or hold a boost's dust up, its dust the regolith's own)
  const C = readGeocube(stage.manifest.cube), airless = !!(C.light.heavens && C.light.heavens.void);
  const x = cx, y = r3(cy - half * 0.55), ex = cx, ey = r3(cy + half * 0.8);
  // (under a roof, a works' field: its ground looked for a step over a frame's feet, its works' solids stopping it)
  const frame = { half, centre: [cx, cy], spawn: [x, y, g(x, y)], heading: Math.PI / 2, bound: [r3(cx - half), r3(cy - half), r3(cx + half), r3(cy + half)], gravity: stage.frame.gravity === undefined ? FRAME_WORLD.gravity : frameGravity(stage.frame.gravity), build: stage.frame.build ?? 'vanguard', palette: stage.frame.palette ?? 'federation', ...(stage.frame.kit ? { kit: stage.frame.kit } : {}), ...(stage.frame.direction ? { direction: stage.frame.direction } : {}), ...(stage.frame.profile ? { profile: stage.frame.profile } : {}),
    ...(F.indoor ? { indoor: true, probe: FRAME_INDOOR.probe, collide: FRAME_INDOOR.collide } : {}), ...(stage.frame.garage ? { garage: true } : {}), ...(stage.frame.shop ? { shop: stage.frame.shop.slice() } : {}), ...(stage.frame.flavor ? { flavor: stage.frame.flavor } : {}), ...(airless ? { airless: true, dust: parseInt((C.colour.sand ?? C.colour.floor).slice(1), 16) } : {}) };
  const out = { spawn: frame.spawn.slice(), heading: frame.heading, exit: [ex, ey, g(ex, ey)], exitFrom: 'the field\'s far side', planar: false, beats: [], hazards: [] };
  for (const [k, v] of Object.entries({ ground: g, rocks: null, frame, airLaws: [], colliders: F.colliders ?? [] })) Object.defineProperty(out, k, { value: v, enumerable: false });
  FIELD_ENDS.set(key, out);
  return out;
}

/** A roadway stage's anchors, read off its contract (roads/contract.js): the pole of its grid to start on, facing the
 * way on, its finish line to end at; its surface (the car's ground), its barriers (colliders), the contract itself and
 * the track's laws (not data: a reader of the ends never sees them). Drawn once per manifest, as a stage's are. */
const ROAD_ENDS = new Map();
export function roadwayEnds(manifest) {
  const key = JSON.stringify(manifest);
  if (ROAD_ENDS.has(key)) return ROAD_ENDS.get(key);
  if (ROAD_ENDS.size > 16) ROAD_ENDS.clear();
  let plan;
  try { plan = manifest.scape ? planScapedTrack(manifest) : planTrack(manifest); } catch (e) { throw new Error(`levels: ${e.message}`); }
  // (a duel's player starts in lane one: its grid's second slot, lane two's the rival's)
  const T = trackContract(plan), surface = trackSurface(plan), pole = T.duel ? T.duel.grid[1] : T.grid[0];
  const out = { spawn: pole.at, heading: pole.heading, exit: T.finish.at, exitFrom: 'the finish line', planar: true, beats: [], hazards: [] };
  const at = (x, y) => surface([x, y, 1e4]);
  for (const [k, v] of Object.entries({ ground: at, surface: at, rocks: null, colliders: plan.colliders, roadway: T, roadLaws: [...trackLaws(trackCensus(plan)), ...(plan.language?.laws ?? []).map((l) => ({ concern: 'roadway', law: `language:${l.law}`, holds: false, says: l.detail })), ...(plan.scape?.laws ?? []).map((l) => ({ concern: 'roadway', law: `trackscape:${l.law}`, holds: false, says: l.detail }))] })) Object.defineProperty(out, k, { value: v, enumerable: false });
  ROAD_ENDS.set(key, out);
  return out;
}

/** A runner level's stage: the run alone (its lanes, posts and rows drawn by its page as it is played), on a floor the
 * whole way, in a sky; started at the origin facing +x. */
export const RUNNER_FLOOR = Object.freeze({ min: [-100000, -100000, -2], max: [100000, 100000, 0] });
function runnerStage(runner) {
  return { kind: 'controllable', title: 'run', bg: '#9cc4e4', faces: [], colliders: [RUNNER_FLOOR], runner, worldFraming: { cameraPosition: [-8, 0, 4], lookAt: [12, 0, 1], horizontalFov: 70 } };
}
/** A runner stage's anchors: the start, facing down the run, and an end it never reaches (its rows end it). */
export function runnerEnds() {
  const out = { spawn: [0, 0, 0], heading: 0, exit: [100000, 0, 0], exitFrom: 'the end of the run', planar: true, beats: [], hazards: [] };
  for (const [k, v] of Object.entries({ ground: () => 0, rocks: null, colliders: [RUNNER_FLOOR] })) Object.defineProperty(out, k, { value: v, enumerable: false });
  return out;
}
// a runner's chase camera: behind and above, looking well ahead (the rows come fast)
export const RUNNER_CAMERA = Object.freeze({ dist: 6, height: 3, lead: 8, lookH: 1.2 });

/** Where a stage spawns the hero and where it ends, read off the stage as it lays (drawn once per stage recipe: a
 * stage is pure, so the same recipe always ends the same). The memo keeps the last ENDS_KEPT stages (about 8 MB each,
 * its land's corners): enough for a world's run to read each stage once, bounded for a server that makes many. */
const ENDS = new Map(), ENDS_KEPT = 16;
// a stage's climbs (local-meru's climb sites: a tower's ladder, drawn by the meru as a stand-in) as the climbable
// surfaces playscape's ladder lowers: { anchor, p, S } each, the ladder's params and its surface (kept by manifest)
const CLIMBS = new Map();
function climbsOf(manifest) {
  const key = JSON.stringify(manifest);
  if (!CLIMBS.has(key)) {
    if (CLIMBS.size >= ENDS_KEPT) CLIMBS.delete(CLIMBS.keys().next().value);
    const sites = (assembleStageScene(manifest).anchors ?? []).filter((a) => a.kind === 'site' && a.site === 'climb' && Array.isArray(a.from) && Array.isArray(a.to));
    CLIMBS.set(key, sites.map((a) => {
      const p = ladderParams({ variant: LADDER_VARIANTS[a.link?.prefer] ? a.link.prefer : 'ladder', from: a.from, to: a.to, facing: a.N });
      return { anchor: a, p, S: climbSurface(p) };
    }));
  }
  return CLIMBS.get(key);
}

/**
 * A stage's climbs as the hero climbs them: the climbable entity playscape's ladder lowers for each climb site, so the
 * platform rule takes hold of the ladder the meru draws and mounts the tier above it (before this, the drawn ladder was
 * no surface, and a climb's top was out of the hero's reach). [] for a stage with no climb: its level as it was.
 */
export function climbLadders(manifest) {
  if (!manifest?.meru) return [];
  return climbsOf(manifest).map(({ anchor, p, S }) => LADDER.lower(p, S, `ladder-${anchor.id}`).entities[0]);
}

/**
 * The way up a climb as its builder laid it, for the audit's walk (create-game.js auditGameLevel): its rising sites by
 * height (each flight from its foot to its head), each climbable surface as a CLIMB leg: stood off its foot on the
 * climber's side, then walked into until the climb rule mounts its lip (motion/world-frames.js). The walker steers by
 * x,y, so a walk straight to a climb's top stands under it on a lower tier; this is the route that reaches it.
 * → waypoints ([x, y] | { climb: { face, top, seconds } }), [] when the stage lays no rising site.
 */
export function climbRoute(manifest) {
  if (!manifest?.meru && !manifest?.trail) return [];
  const anchors = assembleStageScene(manifest).anchors ?? [];
  const surfaces = new Map(climbsOf(manifest).map((c) => [c.anchor.id, c]));
  const rising = anchors.filter((a) => a.kind === 'site' && Array.isArray(a.from) && Array.isArray(a.to) && a.to[2] > a.from[2] + 0.2)
    .sort((a, b) => a.from[2] - b.from[2] || (a.s0 ?? 0) - (b.s0 ?? 0));
  const xy = (p) => [r3(p[0]), r3(p[1])];
  return rising.flatMap((x) => {
    const C = x.site === 'climb' ? surfaces.get(x.id) : null;
    if (!C) return [xy(x.from), xy(x.to)];
    // the climber's side is the surface's own (Nh): stand off its foot there, and face back through it
    const { S, p } = C, at = (k) => [S.base[0] + p.Nh[0] * k, S.base[1] + p.Nh[1] * k];
    return [xy(at(0.6)), { climb: { face: xy(at(-1)), top: r3(p.to[2]), seconds: r3(p.rise / (p.speed || 2) + 4) } }];
  });
}

export function stageEnds(manifest) {
  const key = JSON.stringify(manifest);
  if (!ENDS.has(key)) { if (ENDS.size >= ENDS_KEPT) ENDS.delete(ENDS.keys().next().value); ENDS.set(key, manifest.kind === 'map' && manifest.level?.grid ? mapEnds(manifest) : manifest.kind === 'geocube' && manifest.show === 'geotown' ? geotownEnds(manifest) : manifest.kind === 'geocube' && manifest.show === 'geocity' ? geocityEnds(manifest) : isStrip(manifest) ? sideEnds(manifest) : readEnds(manifest)); }
  return ENDS.get(key);
}
function readEnds(manifest) {
  const P = assembleStageScene(manifest), walk = P.walk ?? {};
  if (!Array.isArray(walk.spawn)) throw new Error(`levels: the stage '${manifest.trail?.id ?? manifest.meru?.id ?? '?'}' lays no spawn to put the hero at`);
  const eye = Number.isFinite(walk.minEye) ? walk.minEye : EYE_FALLBACK;
  const spawn = [r3(walk.spawn[0]), r3(walk.spawn[1]), r3(walk.spawn[2] - eye)];
  const anchors = P.anchors ?? [];
  let exit = null, exitFrom = null, via = null;
  // a building that holds the level's end: its goal room, reached through its door and doorways
  const holds = anchors.find((a) => a.kind === 'building' && a.isGoal);
  if (holds) {
    exit = [holds.goalAt[0], holds.goalAt[1], holds.goalAt[2]]; exitFrom = `the ${holds.use}'s ${holds.goal}`;
    // from the spawn up the trail (it climbs where the land does: a straight line would cross its cliffs) to the beat
    // nearest the door, then round what stands between (the street's other houses) to the door: the walkers' own
    // pathfinder, at the height of that beat
    const own0 = manifest.trail ? `out-trail:${manifest.trail.id}` : null;
    const line = anchors.filter((a) => a.kind === 'beat' && (!own0 || a.trail === own0) && Number.isFinite(a.s)).sort((a, b) => a.s - b.s);
    const door = holds.route[0], d2 = (a) => (a.at[0] - door[0]) ** 2 + (a.at[1] - door[1]) ** 2;
    const k = line.reduce((m, a, i) => (m < 0 || d2(a) < d2(line[m]) ? i : m), -1);
    const up = k >= 0 ? line.slice(0, k + 1).map((a) => [r3(a.at[0]), r3(a.at[1])]) : [];
    const from = k >= 0 ? line[k].at : spawn;
    const N = {}; buildNav(N);
    const path = N.navPath({ colliders: P.colliders ?? [] }, from, door, { radius: 0.7, height: 1.8, footZ: from[2], step: 0.35, cell: 0.5 });
    via = [...up, ...(path && path.length ? path.slice(0, -1).map((q) => q.map(r3)) : []), ...holds.route];
  }
  // a trail: the exit beat of its own trail (the pages after the first also carry the trail before it)
  const own = manifest.trail ? `out-trail:${manifest.trail.id}` : null;
  const beat = anchors.find((a) => a.kind === 'beat' && a.beat === 'exit' && (!own || a.trail === own));
  if (beat && !holds) { exit = beat.at; exitFrom = 'the trail\'s exit beat'; }
  // a climb: its highest tier (the top it is climbed for)
  if (!exit) {
    const tiers = anchors.filter((a) => a.kind === 'tier' && Array.isArray(a.at));
    const top = tiers.reduce((m, a) => (!m || a.at[2] > m.at[2] ? a : m), null);
    if (top) { exit = top.at; exitFrom = `the climb's top tier, ${top.id}`; }
  }
  if (!exit) throw new Error('levels: the stage lays neither a trail exit nor a climb\'s tiers to end at');
  exit = exit.map(r3);
  // facing the way on: a trail's next beat past where the hero stands (it winds), a climb's foot; else the exit itself
  const d2 = (a) => (a.at[0] - spawn[0]) ** 2 + (a.at[1] - spawn[1]) ** 2;
  const ahead = beat
    ? anchors.filter((a) => a.kind === 'beat' && a.trail === own && Number.isFinite(a.s) && d2(a) > 16).sort((a, b) => a.s - b.s)[0]
    : anchors.filter((a) => a.kind === 'tier' && Array.isArray(a.at) && d2(a) > 16).sort((a, b) => a.at[2] - b.at[2])[0];
  const toward = ahead?.at ?? exit;
  const heading = r3(Math.atan2(toward[1] - spawn[1], toward[0] - spawn[0]));
  // what lies along the way: the trail's own beats (in order) and its hazards, for a goal to be placed on
  const beats = beat ? anchors.filter((a) => a.kind === 'beat' && a.trail === own && Number.isFinite(a.s)).sort((a, b) => a.s - b.s).map((a) => ({ beat: a.beat, at: a.at.map(r3) })) : [];
  const hazards = anchors.filter((a) => a.kind === 'hazard' && Array.isArray(a.at) && (!own || a.trail === own)).map((a) => ({ id: a.id, at: a.at.map(r3) }));
  // a climb's top is reached by climbing, so its zone is a volume: standing beneath the top is not reaching it
  // the doors of its buildings whose scene changes there (stage-buildings.js): each a `door` mechanic, its inside a level
  const doors = anchors.filter((a) => a.door && a.enter === 'door').map((a) => ({ ...a.door, inside: a.inside }));
  const storeyed = anchors.some((a) => a.kind === 'building' && a.storeys);
  const out = { spawn, heading, exit, exitFrom, planar: !!beat && !holds, beats, hazards, ...(via ? { via } : {}), ...(doors.length ? { doors } : {}), ...(storeyed ? { storeyed } : {}) };
  // the land's height at a point (its top and ground faces, the highest there), for a goal laying things on it (a
  // puzzle's grid); not data: a reader of the ends never sees it
  Object.defineProperty(out, 'ground', { value: groundSampler(P.faces ?? []), enumerable: false });
  // the land with its walk (a kit whose trail is its own surface, not laid on the ground): what a vehicle drives on
  Object.defineProperty(out, 'surface', { value: groundSampler(P.faces ?? [], /:(top|ground|trail)$/), enumerable: false });
  // the rocks' tops over the land (a landmark, scree): what a wheel would climb
  Object.defineProperty(out, 'rocks', { value: groundSampler(P.faces ?? [], /:rock$/), enumerable: false });
  // what stands solid on it (boxes), for a law to keep a track clear; not data either
  Object.defineProperty(out, 'colliders', { value: P.colliders ?? [], enumerable: false });
  // the town's houses as they stand (stage-buildings.js `town-<use>-<n>`): each door, the way it faces out and, walked
  // into, its rooms; where the folk stand (folk-cast.js). Not data either: a house the street had no frontage for is
  // not here
  const townDoors = anchors.filter((a) => (a.kind === 'house' || a.kind === 'building') && /^(house|building)-town-/.test(a.id) && Array.isArray(a.at) && Array.isArray(a.N))
    .map((a) => ({ id: a.id.replace(/^(house|building)-/, ''), use: a.use, at: a.at, N: a.N, enter: a.enter ?? null, ...(Array.isArray(a.rooms) ? { rooms: a.rooms } : {}) }));
  Object.defineProperty(out, 'townDoors', { value: townDoors, enumerable: false });
  return out;
}

// A GLYPH MAP'S ENDS (a glyph-map level, level/grid-ends.js): read from its grid and its land, the page not built; its
// places' doors the town's (what the folk stand by)
function mapEnds(manifest) {
  const E = gridEnds(manifest.level), ground = E.ground;
  const out = { ...E };
  Object.defineProperty(out, 'ground', { value: ground, enumerable: false });
  Object.defineProperty(out, 'surface', { value: ground, enumerable: false });
  Object.defineProperty(out, 'rocks', { value: () => null, enumerable: false });
  Object.defineProperty(out, 'colliders', { value: [], enumerable: false });
  Object.defineProperty(out, 'townDoors', { value: E.places.filter((p) => p.use).map((p) => ({ id: p.id, use: p.use, at: p.at, N: p.N, enter: null })), enumerable: false });
  return out;
}

// THE TOWN'S ENDS (a geotown level, geotown/scene.js): the hero set down at the start of the walk round its first block,
// facing along it, its exit the far side of that walk; beats along the way every dozen metres; its ground the town's
// ground faces (its streets, walks, yards, squares: never a roof), what stands on it its houses' and sites' boxes
// (and a shop's floor, where the town's shops are walked into: `geotown.shops`)
const TOWN_GROUND = new RegExp(`^geotown:(${[...GEOTOWN_SURFACES.filter((k) => k !== 'house'), 'floor'].join('|')})$`);
function geotownEnds(manifest) {
  const own = Object.fromEntries(Object.entries(manifest).filter(([k]) => GEOTOWN_KEYS.includes(k))), parked = [], P = assembleGeotownScene(own, { parked });
  const route = (P.route ?? []).map((p) => [p[0], p[1], p[2] ?? 0]);
  if (route.length < 2) throw new Error('levels: the town lays no walk round its first block to set the hero down on');
  const ground = groundSampler(P.faces ?? [], TOWN_GROUND), on = (p) => { const z = ground(p[0], p[1]); return [r3(p[0]), r3(p[1]), r3(z ?? p[2])]; };
  // (a town walked down its main street, `route: 'main'`: its exit the walk's end, the church's door where a square
  // fronts it, geotown/scene.js mainRoute)
  const main = manifest.route === 'main';
  const spawn = on(route[0]), far = main ? route.length - 1 : route.reduce((m, p, i) => (Math.hypot(p[0] - spawn[0], p[1] - spawn[1]) > Math.hypot(route[m][0] - spawn[0], route[m][1] - spawn[1]) ? i : m), 0);
  const exit = on(route[far]), heading = r3(Math.atan2(route[1][1] - route[0][1], route[1][0] - route[0][0]));
  const beats = [];
  let last = route[0];
  for (const p of route.slice(1, far)) if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 12) { beats.push({ beat: 'along', at: on(p) }); last = p; }
  const doors = geotownDoors(P, manifest.enter ?? [], route, ground, manifest.seed ?? 1);
  const out = { spawn, heading, exit, exitFrom: main ? 'the end of the walk down its main street' : 'the far side of the walk round its first block', planar: true, beats, hazards: [], via: route.slice(0, far + 1).map((p) => [r3(p[0]), r3(p[1])]), ...(doors.length ? { doors } : {}) };
  Object.defineProperty(out, 'ground', { value: ground, enumerable: false });
  Object.defineProperty(out, 'surface', { value: ground, enumerable: false });
  Object.defineProperty(out, 'rocks', { value: () => null, enumerable: false });
  Object.defineProperty(out, 'colliders', { value: P.colliders ?? [], enumerable: false });
  // (the town's houses as its folk stand by them, folk-cast.js: each anchor's door `town-<use>-<n>` in the town's own
  // order, the way it faces out; a shop walked into has its shop floor, where its keeper stands behind its counter
  // facing its till. Its lots, the same houses in the same order, root its people: folk/folk.js)
  const houses = (P.anchors ?? []).filter((a) => a.kind === 'house' && Array.isArray(a.at) && Array.isArray(a.N));
  Object.defineProperty(out, 'townDoors', { value: houses.map((a, n) => ({ id: `town-${a.use}-${n + 1}`, use: a.use, at: a.at, N: a.N, enter: a.store ? 'walk' : null,
    ...(a.store?.keeper ? { rooms: [{ id: 'shopfloor', box: a.store.inside, stand: { at: a.store.keeper.map(r3), face: a.store.till.map(r3) } }] } : {}) })), enumerable: false });
  // (the cars the town parks, cars.js: the ones its hero may get into)
  Object.defineProperty(out, 'parked', { value: parkedCars(parked), enumerable: false });
  Object.defineProperty(out, 'townLots', { value: houses.map((a, n) => ({ route: 'geotown', side: a.row ?? 'row', s: n, use: a.use })), enumerable: false });
  // (the tills of its shops walked into, geotown.shops: where an errand's trade had in a shop of that kind stands)
  Object.defineProperty(out, 'tills', { value: (P.anchors ?? []).filter((a) => a.store?.till).map((a) => ({ id: a.id.replace(/^house-/, ''), card: a.store.card, at: a.store.till.map(r3) })), enumerable: false });
  return out;
}

// THE DISTRICT'S ENDS (a geocity level, geocity/scene.js: an evocation): the hero set down at the start of the walk its
// metro lays (its evoked street's), facing along it, its exit the far side of that walk; beats along the way every dozen
// metres; its ground the district's ground faces (its walks, roads, pads, courts, stoops and its open shops' floors:
// never a roof, and never the highway carried over its streets: a level is set down on the street under it), what
// stands on it its boxes; the tills of its shops walked into (geocity.shops)
const CITY_GROUND = /^geocity:(walk|road|bike|crossing|ground|court|lot|pad|paving|site|park|field|yard|scrub|median|margin|planting|promenade|quay|sand|deck|stoop|floor|platform)$/;
// the lanes a kerb keeps out of: the traffic's, never a streetcar's tracks (geocity/flow.js `:tram`): its cars run past
// what is parked, as they did before the tracks were lanes, and a street a line runs down still parks at its kerbs
const kerbLanes = (P) => (P.flow?.lanes ?? []).filter((L) => !String(L.line ?? '').endsWith(':tram'));
// THE WIDEST STRETCH of a district's shops: of the two shops farthest apart, the one nearer `from` (each its door's `at`
// and its way out, `N`); none without two. Pure.
function widestEnd(shops, from) {
  let best = null, d = -1;
  for (let i = 0; i < shops.length; i++) for (let j = i + 1; j < shops.length; j++) {
    const h = Math.hypot(shops[i].at[0] - shops[j].at[0], shops[i].at[1] - shops[j].at[1]);
    if (h > d + 1e-9) { d = h; best = [shops[i], shops[j]]; }
  }
  if (!best) return null;
  const near = (a) => Math.hypot(a.at[0] - from[0], a.at[1] - from[1]);
  return near(best[0]) <= near(best[1]) ? best[0] : best[1];
}
function geocityEnds(manifest) {
  const own = Object.fromEntries(Object.entries(manifest).filter(([k]) => GEOCITY_KEYS.includes(k) && !CITY_PLAY_KEYS.includes(k))), parked = [], streets = [], shopfronts = [], yards = [], emptyLots = [], dumpAt = [], dockAt = [], rampsAt = [], parks = [], P = assembleGeocityScene(own, { play: true, parked, streets, shopfronts, yards, lots: emptyLots, dumpAt, dockAt, rampsAt, parks });
  const route = (P.route ?? []).map((p) => [p[0], p[1], p[2] ?? 0]);
  if (route.length < 2) throw new Error('levels: the district lays no walk to set the hero down on');
  const ground = groundSampler(P.faces ?? [], CITY_GROUND), on = (p) => { const z = ground(p[0], p[1]); return [r3(p[0]), r3(p[1]), r3(z ?? p[2])]; };
  const spawn0 = on(route[0]), far = route.reduce((m, p, i) => (Math.hypot(p[0] - spawn0[0], p[1] - spawn0[1]) > Math.hypot(route[m][0] - spawn0[0], route[m][1] - spawn0[1]) ? i : m), 0);
  const exit = on(route[far]);
  // (its START `far`, geocity/metro.js `start`: the hero set down before the shop at one end of the widest stretch between
  // two of its shops (of the pair, the end nearer the walk's own start), facing out to its street, so a contact met `far`
  // (errand.js `meet`) stands across the district from it; unsaid, the corner of the block it is evoked on)
  const shopsAt = () => { const w = (P.anchors ?? []).filter((a) => a.kind === 'shop' && Array.isArray(a.at) && Array.isArray(a.N) && a.store?.card); return w.length ? w : shopfronts; };
  const farStart = manifest.geocity?.start === 'far' ? widestEnd(shopsAt(), spawn0) : null;
  const spawn = farStart ? on([farStart.at[0] + farStart.N[0] * 2.4, farStart.at[1] + farStart.N[1] * 2.4, farStart.at[2]]) : spawn0;
  const heading = farStart ? r3(Math.atan2(farStart.N[1], farStart.N[0])) : r3(Math.atan2(route[1][1] - route[0][1], route[1][0] - route[0][0]));
  const beats = [];
  let last = route[0];
  for (const p of route.slice(1, far)) if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 12) { beats.push({ beat: 'along', at: on(p) }); last = p; }
  // (its MUSEUM's door, geocity/museum.js: the portico before its door, entered into the museum's building on a page of
  // its own; walked back out, the hero stands at the foot of its steps facing its street)
  const doors = [...(manifest.geocity?.museum ? (P.anchors ?? []).filter((a) => a.kind === 'museum').map((a) => museumDoor(a, manifest.geocity.museum, ground, manifest.seed ?? 1)) : []),
    // (its OFFICE tower's lobby, `office`: entered into the office's building, its desk where a temp's shift is worked)
    ...(manifest.geocity?.office ? (P.anchors ?? []).filter((a) => a.kind === 'office').map((a) => officeDoor(a, manifest.geocity.office, ground, manifest.seed ?? 1)) : []),
    // (its CITY HALL's door, `cityhall`: the museum's civic front, into a building of its own, a clerk's desk in it)
    ...(manifest.geocity?.cityhall ? (P.anchors ?? []).filter((a) => a.kind === 'cityhall').map((a) => cityhallDoor(a, manifest.geocity.cityhall, ground, manifest.seed ?? 1)) : []),
    // (and its other WALK-INS', geocity/walkins.js: an arcade's, a library's, each into its program laid in its own look)
    ...(manifest.geocity?.enter?.length ? (P.anchors ?? []).filter((a) => a.kind === 'walkin' && WALKINS[a.use]).map((a, k) => walkinDoor(a, ground, (manifest.seed ?? 1) + 2 + k)) : [])];
  const out = { spawn, heading, exit, exitFrom: 'the far side of the walk its street lays', planar: true, beats, hazards: [], via: route.slice(0, far + 1).map((p) => [r3(p[0]), r3(p[1])]), ...(doors.length ? { doors } : {}) };
  Object.defineProperty(out, 'ground', { value: ground, enumerable: false });
  Object.defineProperty(out, 'surface', { value: ground, enumerable: false });
  Object.defineProperty(out, 'rocks', { value: () => null, enumerable: false });
  Object.defineProperty(out, 'colliders', { value: P.colliders ?? [], enumerable: false });
  Object.defineProperty(out, 'townDoors', { value: [], enumerable: false });
  // (the cars its hero may get into, cars.js: the ones it parks, and where none stands within a few steps of the start
  // (KERB.walk: a downtown's kerbs park cars down every street), its own fleet's at the kerb there, in no bay a car of
  // the street's already stands in)
  const lots = parkedCars(parked), walk = lots.some((c) => Math.hypot(c.at[0] - spawn[0], c.at[1] - spawn[1]) <= KERB.walk);
  Object.defineProperty(out, 'parked', { value: walk ? lots : [...kerbCars(manifest.seed ?? 1, kerbSpots(route, groundSampler(P.faces ?? [], /^geocity:road$/), P.colliders ?? [], ground, kerbLanes(P), lots)), ...lots], enumerable: false });
  // (a KERB beside a place on its walk, `kerbAt(p, N)`, N the way out to its street: a bay on the road there, clear of
  // the cars parked, turned along the street; null where none. Where a job stands a vehicle of its own: jobsified.js)
  let roadAt = null;
  Object.defineProperty(out, 'kerbAt', { value: (p, N) => { roadAt ??= groundSampler(P.faces ?? [], /^geocity:road$/); return kerbSpots([[p[0], p[1]], [p[0] - N[1], p[1] + N[0]]], roadAt, P.colliders ?? [], ground, kerbLanes(P), lots)[0] ?? null; }, enumerable: false });
  // (its STREETS as a driver keeps to them: the middle line of each signalled street its traffic drives, cityRoads)
  Object.defineProperty(out, 'roads', { value: cityRoads(streets), enumerable: false });
  Object.defineProperty(out, 'tills', { value: (P.anchors ?? []).filter((a) => a.kind === 'shop' && a.store?.till).map((a) => ({ id: a.id.replace(/^shop-/, ''), card: a.store.card, at: a.store.till.map(r3) })), enumerable: false });
  // (its PLACES: each shop walked into as somewhere a job may send its hero, a stride out from its door on the walk or
  // the forecourt before it: where a pick-up or a hand-in stands, had from the kerb)
  // (a district with no shop walked into, a downtown's towers and podiums: each SHOPFRONT the same, the kerb before a shop
  // bay's door, its tenant's store named; never a till)
  const walkedIn = (P.anchors ?? []).filter((a) => a.kind === 'shop' && Array.isArray(a.at) && Array.isArray(a.N) && a.store?.card).map((a) => ({ id: a.id.replace(/^shop-/, ''), card: a.store.card, at: a.at, N: a.N }));
  // (a city played wide, `round` over 1: its shops walked into stand along a few of its streets, so its shopfronts are its
  // places as well, a job's stops laid over the whole of it rather than heaped on those few)
  const wide = (manifest.geocity?.round ?? 1) > 1;
  const shops = walkedIn.length ? (wide ? [...walkedIn, ...shopfronts] : walkedIn) : shopfronts;
  Object.defineProperty(out, 'places', { value: shops.map((a) => ({ id: a.id, card: a.card, at: on([a.at[0] + a.N[0] * 2.4, a.at[1] + a.N[1] * 2.4, a.at[2]]), N: [r3(a.N[0]), r3(a.N[1])] })), enumerable: false });
  // (its DEPOTS: each yard the district keeps vehicles in (geocity/fleets.js YARDS), its middle on the ground, how far it
  // reaches, and each of its vehicles a hero may get into (one of `parked`, the same entry) by its role: a driving job's
  // depot, gameworld/jobsified.js)
  const lotsOut = out.parked;
  Object.defineProperty(out, 'depots', { value: yards.map((Y) => {
    const cabs = Y.vehicles.map((v) => ({ role: v.role, car: lotsOut.find((c) => Math.abs(c.at[0] - v.at[0]) < 0.05 && Math.abs(c.at[1] - v.at[1]) < 0.05) ?? null })).filter((v) => v.car);
    const [x0, y0, x1, y1] = Y.rect;
    // (`half`: its box, the yard whole; `radius` the reach of a word about it, to its far corner)
    return { id: Y.id, yard: Y.yard, at: on([(x0 + x1) / 2, (y0 + y1) / 2, Y.z]), half: [r3((x1 - x0) / 2), r3((y1 - y0) / 2)], radius: r3(Math.hypot(x1 - x0, y1 - y0) / 2), cabs };
  }), enumerable: false });
  // (room to stand a vehicle in a yard, `yardAt(id)`: on the yard's lot, clear of its walls and kit and of every car
  // parked there, a few metres apart, nose along its long side, nearest its middle first; a job's issued vehicle is had
  // at its yard, jobsified.js issuedOf)
  Object.defineProperty(out, 'yardAt', { value: (id) => {
    const Y = yards.find((y) => y.id === id || y.yard === id);
    if (!Y) return [];
    const [x0, y0, x1, y1] = Y.rect, alongX = x1 - x0 >= y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, I = YARD_STAND.inset, out2 = [];
    const blocked = (x, y, z) => (P.colliders ?? []).some((c) => x > c.min[0] - KERB.clear && x < c.max[0] + KERB.clear && y > c.min[1] - KERB.clear && y < c.max[1] + KERB.clear && z + 0.7 > c.min[2] && z + 0.7 < c.max[2]);
    for (let x = x0 + I; x <= x1 - I + 1e-6; x += YARD_STAND.step) for (let y = y0 + I; y <= y1 - I + 1e-6; y += YARD_STAND.step) {
      const z = ground(x, y);
      if (z === null || z === undefined || Math.abs(z - Y.z) > YARD_STAND.level || blocked(x, y, z) || lotsOut.some((c) => Math.hypot(c.at[0] - x, c.at[1] - y) < KERB.bay)) continue;
      out2.push({ at: [r3(x), r3(y), r3(z)], heading: alongX ? 0 : r3(Math.PI / 2) });
    }
    return out2.sort((a, b) => Math.hypot(a.at[0] - cx, a.at[1] - cy) - Math.hypot(b.at[0] - cx, b.at[1] - cy) || a.at[0] - b.at[0] || a.at[1] - b.at[1]);
  }, enumerable: false });
  // (its LOTS near the eye: each empty lot and building site, its box and its middle on the ground, an empty lot's open
  // side: where a driving job builds its dump or sends a load, jobsified.js)
  Object.defineProperty(out, 'lots', { value: emptyLots.map((Q) => ({ id: Q.id, kind: Q.kind, rect: Q.rect, ...(Q.frame ? { frame: Q.frame } : {}), at: on([(Q.rect[0] + Q.rect[2]) / 2, (Q.rect[1] + Q.rect[3]) / 2, Q.z]), ...(Q.open ? { open: Q.open } : {}), ...(Q.digger ? { digger: Q.digger } : {}), ...(Q.truck ? { truck: Q.truck } : {}) })), enumerable: false });
  // (its parks near the eye, geocity/scene.js `ctx.parks`: a groundskeeper's lawns)
  Object.defineProperty(out, 'parks', { value: parks.map((Q) => ({ ...Q, at: on([(Q.rect[0] + Q.rect[2]) / 2, (Q.rect[1] + Q.rect[3]) / 2, Q.z]) })), enumerable: false });
  // (its DOCK, where it asks for one, `geocity.dock`: the port's yard, its middle and its truck bays; and its RAMPS, each
  // between a highway's deck and the street, its top and its foot: the highways driven)
  Object.defineProperty(out, 'dock', { value: dockAt[0] ? { id: dockAt[0].id, at: dockAt[0].at.map(r3), rect: dockAt[0].rect, bays: dockAt[0].bays.map((b) => ({ at: b.at.map(r3), heading: b.heading })), ...(dockAt[0].quay ? { quay: { at: dockAt[0].quay.at.map(r3), along: dockAt[0].quay.along, out: dockAt[0].quay.out } } : {}) } : null, enumerable: false });
  Object.defineProperty(out, 'ramps', { value: rampsAt.map((r) => ({ ...r })), enumerable: false });
  // (its DUMP, where it asks for one, `geocity.dump`: the tipping hall's middle on its floor and its box)
  Object.defineProperty(out, 'dump', { value: dumpAt[0] ? { id: dumpAt[0].id, at: on(dumpAt[0].at), half: dumpAt[0].half } : null, enumerable: false });
  // (what it weighs: its faces, its boxes, its repeats' templates and instances; said by the level's audit and its book)
  Object.defineProperty(out, 'weight', { value: { faces: (P.faces ?? []).length, colliders: (P.colliders ?? []).length, templates: (P.repeats ?? []).reduce((a, r) => a + r.template.length, 0), instances: (P.repeats ?? []).reduce((a, r) => a + r.transforms.length, 0), shops: P.geocity?.stores?.shops ?? 0 }, enumerable: false });
  return out;
}
// A DISTRICT'S STREETS for a driver who keeps to them (worlds/controllable rules-drive.js `chaser`, the law's police car):
// its arterials and its neighbourhoods' streets, run by run (geocity/scene.js `ctx.streets`), each once, along x (0) or
// y (1). → [[axis, cross, lo, hi], …]
function cityRoads(streets) {
  const seen = new Set(), r1 = (v) => Math.round(v * 10) / 10;
  return streets.filter((r) => r[3] - r[2] >= 4).map((r) => [r[0], r1(r[1]), r1(r[2]), r1(r[3])]).filter((r) => !seen.has(r.join()) && seen.add(r.join()));
}

// (what plays in a metro is the level's, layered over it by the page: never the district's own settings)
const CITY_PLAY_KEYS = ['level', 'game', 'entities', 'camera', 'pilot', 'play', 'destruction', 'matter', 'scars', 'wind'];

// THE CARS A LEVEL'S HERO MAY GET INTO (cars.js): the cars its town or district parks itself, each the car shelf's own
// model in its own paint where the scene stands it (its nose along +y at rotZ 0, a body's heading from +x). A
// vehicle with something on its roof (a taxi's sign, a light bar) stays scenery. → [{ at, heading, model, paint }]
const parkedCars = (list) => list.filter((c) => !c.extra).map((c) => ({ at: c.pos.map(r3), heading: r3((c.rotZ ?? 0) + Math.PI / 2), model: c.model, paint: c.paint }));

// WHERE A CAR MAY STAND where a district parks none by its start (its lots lie blocks away): the kerb beside the walk's start. From the spawn, out across the
// walk to the road on whichever side it lies nearer, a car's half width into it; then along the street, a car's length
// apart, each spot on the road and clear of every box, nose to tail; where a ground is given (`top`), the road is
// the ground there, never one running under a walk or a pad. → [{ at, heading }], none where no road lies beside the start
// room in a yard for an issued vehicle (m): how far in from its edge, the grid it is looked for on, how far off the yard's
// own level the ground may be
const YARD_STAND = Object.freeze({ inset: 3.5, step: 3, level: 0.4 });
const KERB = Object.freeze({ reach: 14, step: 0.5, into: 1.5, apart: 6.5, most: 3, clear: 1.2, walk: 20, lane: 2.4, bay: 5.5 });
function kerbSpots(route, road, colliders, top = null, lanes = [], taken = []) {
  if (route.length < 2) return [];
  const [x0, y0] = route[0], hd = Math.atan2(route[1][1] - y0, route[1][0] - x0), f = [Math.cos(hd), Math.sin(hd)], spots = [];
  const blocked = (x, y, z) => colliders.some((c) => x > c.min[0] - KERB.clear && x < c.max[0] + KERB.clear && y > c.min[1] - KERB.clear && y < c.max[1] + KERB.clear && z + 0.7 > c.min[2] && z + 0.7 < c.max[2]);
  // (never in a lane its traffic drives, geocity/flow.js: a car parked there would hold the lane for good)
  // (a lane at the road's own height: a highway's, carried over the street, is none of its)
  const laneZ = (g, u) => { let k = 0; while (k + 2 < g.length && g[k + 2] <= u) k += 2; const t = k + 2 < g.length ? Math.min(1, Math.max(0, (u - g[k]) / (g[k + 2] - g[k] || 1))) : 0; return g[k + 1] + ((g[k + 3] ?? g[k + 1]) - g[k + 1]) * t; };
  const driven = (x, y, z) => lanes.some((L) => { const u = L.axis === 'y' ? y : x, off = (L.axis === 'y' ? x : y) - L.cross; return u >= L.lo && u <= L.hi && Math.abs(off) < KERB.lane && Math.abs(laneZ(L.ground, u) - z) < 2.5; });
  const open = (x, y) => { const z = road(x, y); return z !== null && !driven(x, y, z) && (!top || Math.abs((top(x, y) ?? z) - z) < 0.1) && !blocked(x, y, z); };
  let side = null;
  for (let s = KERB.step; s <= KERB.reach && !side; s += KERB.step) for (const k of [1, -1]) { const n = [-f[1] * k, f[0] * k]; if (top ? open(x0 + n[0] * s, y0 + n[1] * s) && open(x0 + n[0] * (s + KERB.into), y0 + n[1] * (s + KERB.into)) : road(x0 + n[0] * s, y0 + n[1] * s) !== null && road(x0 + n[0] * (s + KERB.into), y0 + n[1] * (s + KERB.into)) !== null) { side = { n, s: s + KERB.into }; break; } }
  if (!side) return [];
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    if (spots.length >= KERB.most) break;
    const x = x0 + side.n[0] * side.s + f[0] * k * KERB.apart, y = y0 + side.n[1] * side.s + f[1] * k * KERB.apart, z = road(x, y);
    // (never in a bay the street already parks a car in: geocity/scene.js's kerbs, its lots)
    if (z === null || blocked(x, y, z) || taken.some((c) => Math.hypot(c.at[0] - x, c.at[1] - y) < KERB.bay) || (top && [-2.2, 2.2].some((d) => !open(x + f[0] * d, y + f[1] * d)))) continue;
    spots.push({ at: [r3(x), r3(y), r3(z)], heading: r3(hd) });
  }
  return spots;
}

// a driven errand's places (a stage with cars): how far along its walk the first stands, and a kerb's reach (m)
// (`weigh`: how much more the drive from the stop before counts than the gap to any other stop taken, when a stop is
// chosen: the drive matters most)
const ERRAND_DRIVE = Object.freeze({ from: 0.33, reach: 7, weigh: 0.6 });
// A CITY'S RUN: every hero in a played town or district runs at least this fast (m/s), the streets being long; a hero
// that does not reach it by its stride runs it on quicker legs (player.js `runSpeed`)
const CITY_RUN = 5.5;
const cityStage = (stage) => stage?.manifest?.kind === 'geocube' && (stage.manifest.show === 'geocity' || stage.manifest.show === 'geotown');
// A HERO'S REACH (hero-vibe.js, its motion's `reach`: an athletic run, its legs opened wide): how much more ground its
// run's stride takes than the gait as studied, so the level runs it that much faster at the same cadence (player.js
// `reach`). 1 for a hero that does not say it.
function heroReach(G) {
  const M = G?.characters?.hero?.motion;
  if (!M) return 1;
  try {
    const R = resolveMotion(M);
    if (!R.axes?.reach || !R.motion?.jog?.strideLength) return 1;
    return Math.round((R.motion.jog.strideLength / GAIT_BASE.jog.strideLength) * 1000) / 1000;
  } catch { return 1; }
}

// AN ENCOUNTER (a faction's posting that is a fight, factions.js `act.fight`; free roam): where its foes stand, out on
// the street before its place: how far out, how far apart, how near wakes them, and clear of anyone who stands
const ENCOUNTER = Object.freeze({ out: 4.5, apart: 1.7, reach: 10, clear: 30 });
/** An encounter's cast: the crew's bodies stood asleep where the stage laid them (foes.js standFoe: each its class, its
 * figure, its hp), woken by the posting's own mechanic (game/errand-mechanics.js lowerAct `fight`); and the pilot made
 * hittable, as a stage with foes makes it. */
function encounterCast(G, E, refs, hero) {
  const B = bestiaryOf(G), part = { figures: {}, entities: [] }, ctx = { rim: targetRimOf(G), sheets: {} };
  for (const f of E.foes) standFoe(G, part, { id: f.id, eid: E.eid, entry: B[E.eid], at: f.at, heading: f.heading }, { ref: refs?.[E.eid] ?? null, more: { dormant: true, modeRefs: refs ?? {} }, ctx });
  return { ...part, pilot: { ...(hero ? { rule: { stomp: stompOf(G) } } : {}), body: { hittable: true, radius: 0.5, egg: { ...PERSON, cz: hero ? PERSON.c : PERSON.c - 1.7 } } } };
}

/** The law's police: its bodies stood asleep and gone where the level starts (foes.js standFoe, each its class and its
 * figure), each with the posts it may be set down on; brought by the wanted level (game/law-mechanics.js lowerWanted). */
function policeCast(G, L, refs, hero) {
  const B = bestiaryOf(G), part = { figures: {}, entities: [] }, ctx = { rim: targetRimOf(G), sheets: {} };
  L.ids.forEach((id, k) => {
    // (from the `armed` star on, the tactical unit with its pistol: law.js LAW.gun, fired by the ai's own trigger)
    const armed = L.armed && Math.floor(k / L.armed.per) + 1 >= L.armed.from, eid = armed ? L.armed.eid : L.eid;
    const e = standFoe(G, part, { id, eid, entry: B[eid], at: L.at, heading: L.heading }, { ref: refs?.[eid] ?? null, more: { dormant: true, gone: true, posts: L.posts, modeRefs: refs ?? {} }, ctx });
    // (its pistol a loadout slot before its blow: a pursuer's weapons are its loadout's, the mind picking the gun at range)
    if (armed && e.rule) e.rule = { ...e.rule, loadout: [{ name: 'pistol', weapon: { ...LAW.gun } }, ...(e.rule.loadout ?? [])] };
    // (sent for the player, they know where to look and keep up: at least LAW.chase of a city's run, and a long sight)
    if (e.rule) e.rule = { ...e.rule, speed: Math.max(e.rule.speed ?? 0, r3(LAW.chase.run * CITY_RUN)), sightRange: Math.max(e.rule.sightRange ?? 0, LAW.chase.sight) };
  });
  // (its cars: the fleets' police car, asleep and gone at the start, after the hero on the streets: cars.js patrolCar)
  if (L.cars) {
    const V = fleetOf(LAW.car.fleet)[0];
    for (const id of L.cars.ids) part.entities.push(patrolCar({ id, at: L.at, heading: L.heading, model: V.model, paint: V.paints[0], target: 'hero', roads: L.cars.roads, posts: L.cars.posts }));
  }
  // (A TAKEN CAR'S DRIVERS, law.js `drivers`: people of the city asleep and gone at the start, some to get out with their
  // hands up and some to fight; worlds/controllable/drivers.js wakes one at a taken car's door)
  let drivers = null;
  if (L.drivers) {
    const D = L.drivers, ids = { flee: Array.from({ length: D.flee }, (_, k) => `driver-flee-${k + 1}`), fight: Array.from({ length: D.fight }, (_, k) => `driver-fight-${k + 1}`) };
    for (const id of [...ids.flee, ...ids.fight]) standFoe(G, part, { id, eid: D.eid, entry: B[D.eid], at: L.at, heading: L.heading }, { ref: refs?.[D.eid] ?? null, more: { dormant: true, gone: true, modeRefs: refs ?? {} }, ctx });
    // (those who get out at a gun: their hands up and their heads down, the page's pose layer, POSE_LAYERS.surrender)
    for (const e of part.entities) if (ids.flee.includes(e.id) && e.body) e.body = { ...e.body, layers: { ...(e.body.layers ?? {}), surrender: POSE_LAYERS.surrender.map((o) => ({ ...o, chain: [...o.chain], axis: [...o.axis] })) } };
    drivers = ids;
  }
  return { ...part, ...(drivers ? { drivers } : {}), pilot: { ...(hero ? { rule: { stomp: stompOf(G) } } : {}), body: { hittable: true, radius: 0.5, egg: { ...PERSON, cz: hero ? PERSON.c : PERSON.c - 1.7 } } } };
}

// a job's giver: how far from the start it stands at the least (a short drive), how far from another giver, what it
// says unsaid (m)
const GIVER = Object.freeze({ off: 120, apart: 14, says: 'I have a job for you.', budget: 8000, contact: 'contact' });

// The district's own cars stood at those spots: each one of its civilian fleet (geocity/fleets.js: the model and the
// paint the city's dice pick for a car parked there), where no car of its lots stands within a walk of the start.
function kerbCars(seed, spots) {
  const fleet = civilianFleet(seed)();
  return spots.map((k, i) => { const v = pickOf(fleet, streamOf(seed, 'fleet', `kerb:${i}`)); return { at: k.at, heading: k.heading, model: v.model, paint: v.paint }; }).filter((c) => !c.model.startsWith('site:'));
}

/** THE OFFICE TOWER'S DOOR (geocity/scene.js `office`): its zone just before its lobby's glass doors, the way back out on
 *  the walk before them, facing its street; its inside the office's building (era/programs.js `office`: a lobby, a stair
 *  core, office wings, meeting rooms, the boardroom at the top) in the everyday bay kit, its offices pods of desks
 *  (room-layouts.js `islands`), no goal (left by its door), a desk
 *  in it where a shift is worked (gameworld/temp-agency.js). */
export const OFFICE_IN = Object.freeze({ zone: 0.9, back: 4, kit: 'bay-everyday', layouts: Object.freeze({ office: 'islands' }), name: 'Synergetics Tower' });
function officeDoor(a, O0, ground, seed) {
  const [nx, ny] = a.N, z = (p) => ground(p[0], p[1]) ?? a.floor, O = O0 === true ? {} : O0;
  const zone = [a.at[0] + nx * OFFICE_IN.zone, a.at[1] + ny * OFFICE_IN.zone], back = [a.at[0] + nx * (OFFICE_IN.zone + OFFICE_IN.back), a.at[1] + ny * (OFFICE_IN.zone + OFFICE_IN.back)];
  return { id: 'office', at: [r3(zone[0]), r3(zone[1]), r3(a.floor)], half: Math.abs(nx) > Math.abs(ny) ? [0.8, 1.8, 2] : [1.8, 0.8, 2], spawn: [r3(back[0]), r3(back[1]), r3(z(back))], heading: r3(Math.atan2(ny, nx)),
    inside: { use: 'office', seed: seed + 2, kit: OFFICE_IN.kit, layouts: OFFICE_IN.layouts, exit: false, desk: true, name: O.name ?? OFFICE_IN.name } };
}

/** CITY HALL'S DOOR (geocity/scene.js `cityhall`, the museum's civic front): its zone on its portico before its door, the
 *  way back out at the foot of its steps; its inside the office program in the everyday kit (its offices in pods), no
 *  goal, a clerk's desk in it where work orders are made (gameworld/municipal.js CLERK_DESK). */
function cityhallDoor(a, O0, ground, seed) {
  const [nx, ny] = a.N, z = (p) => ground(p[0], p[1]) ?? a.floor, O = O0 === true ? {} : O0;
  const zone = [a.at[0] + nx * MUSEUM_IN.zone, a.at[1] + ny * MUSEUM_IN.zone], back = [a.at[0] + nx * (MUSEUM_IN.zone + MUSEUM_IN.back), a.at[1] + ny * (MUSEUM_IN.zone + MUSEUM_IN.back)];
  return { id: 'cityhall', at: [r3(zone[0]), r3(zone[1]), r3(a.floor)], half: Math.abs(nx) > Math.abs(ny) ? [0.8, 1.8, 2] : [1.8, 0.8, 2], spawn: [r3(back[0]), r3(back[1]), r3(z(back))], heading: r3(Math.atan2(ny, nx)),
    inside: { use: 'office', seed: seed + 3, kit: OFFICE_IN.kit, layouts: OFFICE_IN.layouts, exit: false, clerk: true, name: O.name ?? 'City Hall' } };
}

/** THE MUSEUM'S DOOR (geocity/museum.js): its zone on the portico just before its door, the way back out at the foot of
 *  its steps, facing its street; its inside the museum's building (era/programs.js `museum`) with the city's exhibits,
 *  laid larger for the follow camera, and no goal: it is looked round and left by its door. */
export const MUSEUM_IN = Object.freeze({ zone: 0.9, back: 6, scale: 1.5 });
function museumDoor(a, M, ground, seed) {
  const [nx, ny] = a.N, z = (p) => ground(p[0], p[1]) ?? a.floor;
  const zone = [a.at[0] + nx * MUSEUM_IN.zone, a.at[1] + ny * MUSEUM_IN.zone], back = [a.at[0] + nx * (MUSEUM_IN.zone + MUSEUM_IN.back), a.at[1] + ny * (MUSEUM_IN.zone + MUSEUM_IN.back)];
  const O = M === true ? {} : M;
  return { id: 'museum', at: [r3(zone[0]), r3(zone[1]), r3(a.floor)], half: Math.abs(nx) > Math.abs(ny) ? [0.8, 1.8, 2] : [1.8, 0.8, 2], spawn: [r3(back[0]), r3(back[1]), r3(z(back))], heading: r3(Math.atan2(ny, nx)),
    inside: { use: 'museum', seed: seed + 1, scale: O.scale ?? MUSEUM_IN.scale, exit: false, ...(O.name ? { name: O.name } : {}), ...(O.exhibits ? { exhibits: O.exhibits } : {}) } };
}

/** A WALK-IN'S DOOR (geocity/walkins.js), the museum's way: its zone before its door, the way back out a few steps into
 *  its forecourt facing its street; its inside its program in its kit and look, looked round and left by its door. */
function walkinDoor(a, ground, seed) {
  const [nx, ny] = a.N, W = WALKINS[a.use], z = (p) => ground(p[0], p[1]) ?? a.floor;
  const zone = [a.at[0] + nx * MUSEUM_IN.zone, a.at[1] + ny * MUSEUM_IN.zone], back = [a.at[0] + nx * (MUSEUM_IN.zone + 3), a.at[1] + ny * (MUSEUM_IN.zone + 3)];
  return { id: a.use, at: [r3(zone[0]), r3(zone[1]), r3(a.floor)], half: Math.abs(nx) > Math.abs(ny) ? [0.8, 1.8, 2] : [1.8, 0.8, 2], spawn: [r3(back[0]), r3(back[1]), r3(z(back))], heading: r3(Math.atan2(ny, nx)),
    inside: { use: W.program, seed, kit: W.kit, compose: W.compose === false ? false : { ...W.compose }, scale: W.scale ?? MUSEUM_IN.scale, exit: false, name: a.name ?? W.name, ...(W.reference ? { reference: W.reference } : {}), ...(W.tanks ? { tanks: JSON.parse(JSON.stringify(W.tanks)) } : {}), ...(W.pens ? { pens: JSON.parse(JSON.stringify(W.pens)) } : {}),
      // (a mover's house, gameworld/movers.js: its basement, and the move it is emptied by)
      ...(W.basement ? { basement: true } : {}), ...(W.movers ? { movers: { ...W.movers, reward: W.movers.reward.map((r) => ({ ...r })) } } : {}) } };
}

// THE TOWN'S DOORS: for each use the level opens (`enter`), the house of that use whose door stands nearest the walk the
// hero is set down on, entered at its door into a scene of its own (interiorStage): its zone on the walk before the door,
// where a walker coming back out stands a few steps out, facing away from it
function geotownDoors(P, enter, route, ground, seed) {
  // (a shop walked into where it stands, geotown.shops, is no door to a scene of its own)
  const houses = (P.anchors ?? []).filter((a) => a.kind === 'house' && Array.isArray(a.at) && Array.isArray(a.N) && !a.store);
  const off = (p) => { let m = Infinity; for (let i = 1; i < route.length; i++) { const a = route[i - 1], b = route[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); } return m; };
  const taken = new Set(), doors = [];
  for (const use of enter) {
    const h = houses.filter((a) => a.use === use && !taken.has(a.id)).map((a) => ({ a, d: off(a.at) })).sort((x, y) => x.d - y.d || (x.a.id < y.a.id ? -1 : 1))[0]?.a;
    if (!h) continue;
    taken.add(h.id);
    const [nx, ny] = h.N, zone = [h.at[0] + nx * 0.7, h.at[1] + ny * 0.7], back = [h.at[0] + nx * 2.6, h.at[1] + ny * 2.6], gz = (p) => ground(p[0], p[1]) ?? h.floor;
    const id = h.id.replace(/^house-/, '');
    doors.push({ id, at: [r3(zone[0]), r3(zone[1]), r3(h.floor)], half: Math.abs(nx) > Math.abs(ny) ? [0.75, 1.4, 2] : [1.4, 0.75, 2], spawn: [r3(back[0]), r3(back[1]), r3(gz(back))], heading: r3(Math.atan2(ny, nx)),
      inside: { use, seed: seed + doors.length + 1 } });
  }
  return doors;
}

// the stage's land as a height lookup: its walkable top faces bucketed by a 2 m grid, a point's height the highest face
// over it (two triangles a quad), or null off the land. It keeps only the matching faces' corners, never the stage's
// whole face list: a stage's ends are memoised, and the list is tens of MB.
function groundSampler(faces, groups = /:(top|ground)$/) {
  const kept = faces.filter((f) => groups.test(f.group || '') && Array.isArray(f.corners) && f.corners.length >= 3).map((f) => f.corners);
  let grid = null;
  const build = () => {
    grid = new Map();
    for (const corners of kept) {
      const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
      for (let gx = Math.floor(Math.min(...xs) / 2); gx <= Math.floor(Math.max(...xs) / 2); gx++) for (let gy = Math.floor(Math.min(...ys) / 2); gy <= Math.floor(Math.max(...ys) / 2); gy++) {
        const k = `${gx},${gy}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(corners);
      }
    }
  };
  const tri = (a, b, c, x, y) => {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(d) < 1e-12) return null;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, w = 1 - u - v;
    return u >= -1e-9 && v >= -1e-9 && w >= -1e-9 ? u * a[2] + v * b[2] + w * c[2] : null;
  };
  return (x, y) => {
    if (!grid) build();
    let best = null;
    for (const c of grid.get(`${Math.floor(x / 2)},${Math.floor(y / 2)}`) ?? []) {
      for (let k = 1; k + 1 < c.length; k++) { const z = tri(c[0], c[k], c[k + 1], x, y); if (z != null && (best == null || z > best)) best = z; }
    }
    return best == null ? null : r3(best);
  };
}

// a racer's chase camera: close and low behind a kart-sized machine (`standOff: 0`: the eye stands where these put it; a
// follow camera is otherwise drawn 3 m nearer its look point, scene/channels/controllable/follow-pull-in.js, which put
// the eye in the driver's helmet)
export const RACER_CAMERA = Object.freeze({ dist: 5.2, height: 2, lead: 1.5, lookH: 0.5, standOff: 0 });
// a supercar's chase: low and close behind, the road ahead filling the frame (a car's length and a half back)
export const SUPERCAR_CAMERA = Object.freeze({ dist: 8.5, height: 2.7, lead: 5, lookH: 0.9 });

/**
 * The call that makes one stage a game level: `create_sketch` of the stage with the hero as the pilot, the systems'
 * play block and inputs (when the world has systems), and `game: { levelRef, mechanics: [reach-exit], fall }`.
 * `mechanics` is resolveMechanics' result (or null); `ref` the level's own sketch ref (its levelRef).
 */
/**
 * (`moves`: { <ref>: states } the figures a run made with their own reactions, by the made ref they stand for (the
 * world's `moves`): each figure of the level standing for one, the pilot's included, plays them over the library's.)
 */
// a walked stage's climbs laid as the surfaces the hero climbs (climbLadders): after its other entities; a stage with no
// climb, and a city, a building or its inside (which lay their own ways up), as they were
const LAYS_OWN = new Set(['city', 'building', 'interior']);
function withClimbs(stage, L) {
  const m = L?.args?.manifest;
  // (a climb site is a local meru's: a trail, a roadway, an airspace or a run lays none, and is not asked)
  if (LAYS_OWN.has(stage.section) || !stage.manifest?.meru || !Array.isArray(m?.entities)) return L;
  const ladders = climbLadders(stage.manifest);
  return ladders.length ? { ...L, args: { ...L.args, manifest: { ...m, entities: [...m.entities, ...ladders] } } } : L;
}

// (the world's HORSES stand on a stage of open ground: on a map, only on a page whose blocks are RIDDEN, `ride: true`,
// level/grid.js: a region's plains; every other stage as it was)
// A page whose first block says `ride: 'up'` (an approach, world-map.js approachLevel) is come onto in the saddle: the
// world's first horse that comes when called (else its first) RIDDEN from the start (worlds/mount-units.js `ridden`)
function stageMounts(G, stage) {
  if (!G.mounts) return null;
  if (stage.section !== 'map') return G.mounts;
  const L = stage.manifest?.level, P = L?.grid?.plan;
  if (!P) return G.mounts;
  const segs = stage.zone !== undefined ? [].concat(stage.zone) : P.route ?? Object.keys(P.key ?? {});
  if (!segs.some((S) => P.key?.[S]?.ride === true || P.key?.[S]?.ride === 'up')) return null;
  if (P.key?.[segs[0]]?.ride !== 'up' || !Array.isArray(G.mounts)) return G.mounts;
  const i = Math.max(0, G.mounts.findIndex((m) => m?.call));
  return G.mounts.map((m, j) => (j === i ? { ...m, ridden: true } : m));
}
export function stageLevelOrder(G, stage, opts = {}) {
  const laid0 = withClimbs(stage, levelOrder(G, stage, opts));
  // a stage the style's hour does not reach (gameStages `unlit`): advice, never a refusal
  const laid = stage.unlit === undefined ? laid0 : { ...laid0, laws: [...(laid0.laws ?? []), { concern: 'hour', law: 'lit', holds: false, says: `style.hour '${stage.unlit}' lights a stage the level's geocube paints; this ${stage.section} stage is not on one, so it is lit as before` }] };
  // a megaworld page's horizon (gameStages megaworldHorizons, far-horizon.js horizonLaws): its laws ride along, advising
  const seen = stage.horizonLaws?.length ? { ...laid, laws: [...(laid.laws ?? []), ...stage.horizonLaws] } : laid;
  const L = opts.moves ? withOwnMoves(seen, opts.moves) : seen;
  // the screen the game is made for (game/screen.js): each level holds its frame. Absent: no key, every print as it was
  const S = G.screen ? screenLevel(G.screen, L) : L;
  // a game played in a headset (scene/channels/xr.js): each level's page opens a session that plays it. Absent: no key
  const X = G.xr ? { ...S, args: { ...S.args, manifest: { ...S.args.manifest, xr: G.xr } } } : S;
  return withScreens(G, stage, X);
}
// THE GAME'S SCREENS (scene/channels/game-screens.js) on a level's contract: the names its results say (the game's, the
// level's), its noun (a frame's operation is a Mission), the look they are painted in (the world's interface theme's
// colours, where it names one), and its opening (a level's `opening`: the title screen that loads it, a chapter's card)
function withScreens(G, stage, L) {
  const m = L.args?.manifest;
  if (!m?.game) return L;
  const lv = G.levels[stage.level] ?? {}, U = G.ui && typeof G.ui === 'object' ? G.ui : null;
  const theme = U && U.theme && U.theme !== 'world' ? (() => { try { return readTheme(U.theme); } catch { return null; } })() : null;
  const look = theme ? Object.fromEntries(['ink', 'panel', 'line', 'accent', 'accent2', 'harm'].filter((k) => typeof theme.tokens?.[k] === 'string').map((k) => [k, theme.tokens[k]])) : null;
  const name = typeof lv.name === 'string' ? lv.name : typeof m.title === 'string' ? m.title : null;
  const opening = lv.opening ? { title: lv.opening.title ?? G.name, ...(lv.opening.kicker ? { kicker: lv.opening.kicker } : {}), ...(lv.opening.press ? { press: lv.opening.press } : {}), ...(lv.opening.chapter ? { chapter: { ...(lv.opening.chapter.label ? { label: lv.opening.chapter.label } : {}), name: lv.opening.chapter.name ?? name } } : {}) } : null;
  const game = { ...m.game, title: G.name, ...(name ? { name } : {}), ...(lv.airspace?.frame ? { noun: 'Mission' } : {}), ...(look && Object.keys(look).length ? { look } : {}), ...(opening ? { opening } : {}) };
  return { ...L, args: { ...L.args, manifest: { ...m, game } } };
}
function withOwnMoves(L, byRef) {
  const m = L.args?.manifest;
  if (!m?.figures) return L;
  let changed = false;
  const figures = Object.fromEntries(Object.entries(m.figures).map(([id, f]) => {
    const st = f && !f.moves && f.heroRef ? byRef[f.heroRef] : null;
    if (!st) return [id, f];
    changed = true;
    return [id, { ...f, moves: st }];
  }));
  return changed ? { ...L, args: { ...L.args, manifest: { ...m, figures } } } : L;
}

/** A level order framed for its screen: the screen on its manifest; an UPRIGHT frame's camera from the table
 * (cameras.js uprightCamera: its width fov, a chase pulled back with its look raised), the creator's own fov winning;
 * a side camera across an upright frame advised (a law that does not hold: advice, never a refusal). */
function screenLevel(written, L) {
  const S = readScreen(written), m = L.args.manifest;
  if (S.orientation !== 'portrait') return { ...L, args: { ...L.args, manifest: { ...m, screen: written } } };
  // (an obstacle course's chase is solved for the frame, never pulled back by the table: its thirds are the frame's
  // own, course-view.js, so the camera is found again at the upright frame's vertical fov)
  if (m.obstacles?.camera && m.camera?.rule === 'follow' && (m.camera.dist ?? 6) >= 1) {
    const fov = S.fov ?? COURSE_TALL_FOV, cam = courseCamera({ react: m.obstacles.reactAt, vfov: screenPayload({ ...S, fov }).v0, near: COURSE_NEAR.tall });
    const screen = { ...(typeof written === 'string' ? { pole: written } : written), fov };
    return { ...L, args: { ...L.args, manifest: { ...m, camera: { ...m.camera, ...cam }, obstacles: { ...m.obstacles, camera: cam }, screen } } };
  }
  const U = uprightCamera(m.camera ?? null);
  const screen = { ...(typeof written === 'string' ? { pole: written } : written), fov: S.fov ?? U.fov };
  const manifest = { ...m, ...(U.camera ? { camera: U.camera } : {}), screen };
  const advice = U.lane !== undefined ? [{ concern: 'screen', law: 'frame-fits', holds: false, says: `a side camera across an upright ${S.pole === 'custom' ? 'frame' : S.pole} sees about ${U.lane} m of its lane (about ${U.laneWide} m on a monitor): a side-scroller reads better on a tablet or a screen` }] : [];
  return { ...L, args: { ...L.args, manifest }, ...(advice.length ? { laws: [...(L.laws ?? []), ...advice] } : {}) };
}

/** THE BOOK'S UI DIRECTION on every level that plays (its HUD, its menus, its party battles): the systems page's own
 * where it writes one, else proposed from one seed of the world's, so all of a game's levels roll the same guide (its
 * register, its tokens, its border) rather than each its own; 'auto' and a stored direction as the book has them. */
function withBookUi(G, play) {
  if (!play || typeof play !== 'object') return play;
  const u = play.ui === undefined ? G.mechanics?.ui ?? 'propose' : play.ui;
  if (u !== 'propose') return u === play.ui ? play : { ...play, ui: u };
  let h = 2166136261;
  for (const c of `${G.id}:${G.seed ?? 1}:ui`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return { ...play, ui: { seed: h % 2147483647 } };
}

// (what the game calls its hero, its HUD's label over the health: characters.hero.called)
const heroCalled = (G) => (G.characters?.hero?.called ? { heroName: G.characters.hero.called } : {});
// what Space does for the hero: its jump, or its roll where its feel has no jump and rolls (feel/lower.js `dive`)
const spaceWord = (G) => { try { return G.feel != null && feelRule(G.feel).dive ? 'roll' : 'jump'; } catch { return 'jump'; } };
// THE HUD'S LOOK on a level: the world's `hud`, else its rail's own look (Ebon Spirits' bare HUD:
// playscape/ui/interface-look.js POLE_LOOKS), laid as its events' look (scene/channels/events.js); a bare one drops the
// play's level badge (the level stays the status page's and its level-up banner's). Neither: as it was.
function withHudLook(G, pilotPart, play) {
  const look = G.hud ?? railLook(G);
  if (!look) return { pilotPart, play };
  const bare = readTheme(look).hud === 'bare';
  return {
    pilotPart: { ...pilotPart, events: { ...(pilotPart.events ?? {}), look } },
    play: bare && Array.isArray(play?.parts) ? { ...play, parts: play.parts.filter((p) => !(p.part === 'readout' && p.id === 'level')) } : play,
  };
}
/** A game whose bodies are SOLID (its feel's `ground.solid`, gameworld/struck.js): where a foe stands solid, the hero is
 * too, its own egg, so it is stopped against the foe (core.js stepBodyCollisions) and never walks through it. A hero that
 * already says its body's collision keeps it. */
export function solidHero(G, manifest) {
  const E = manifest?.entities;
  if (!Array.isArray(E) || !E.length || !solidOf(G)) return manifest;
  const i = E.findIndex((e) => e?.pilotable), h = E[i];
  if (!h || !h.body || h.body.type === 'none' || h.body.collide || !E.some((e, j) => j !== i && e?.body?.collide)) return manifest;
  return { ...manifest, entities: E.map((e, j) => (j === i ? { ...e, body: { ...e.body, collide: heroCollide() } } : e)) };
}

/** A game whose feel's roll names its own clip (`dodge.clip`, feel/lower.js rollingHero): the hero plays it through the roll,
 * on each figure it is drawn as (drawn and sheathed), where the run minted the hero with it (its door gaits carry the
 * clip); any other hero, or one made without it, keeps the page's tumble. */
export function rollingLevel(manifest, heroGaits) {
  const E = manifest?.entities, i = Array.isArray(E) ? E.findIndex((e) => e?.pilotable) : -1, h = i >= 0 ? E[i] : null;
  const clip = h?.rule?.rollClip;
  if (!clip || !Array.isArray(heroGaits) || !heroGaits.includes(clip)) return manifest;
  const { rule } = rollingHero(h.rule, null, true), C = rule.combat ?? {};
  const figs = new Set([h.body?.figure, C.drawn, C.sheathed].filter((f) => typeof f === 'string' && manifest.figures?.[f]));
  return { ...manifest, entities: E.map((e, j) => (j === i ? { ...e, rule } : e)),
    figures: Object.fromEntries(Object.entries(manifest.figures).map(([k, F]) => [k, figs.has(k) ? { ...F, clips: { ...(F.clips ?? {}), dodge_roll: clip } } : F])) };
}

function levelOrder(G, stage, { ref, heroRef, start = null, costar = null, heroGaits = null, heroStature = null, pilot = null, mechanics = null, title, goal, map = null, story = null, carryFrom = null, party = null, lights = null, castFigures = null, guards = null, audio = null, ride = null, extra = null, legend = null, goalCast = null, cityRefs = {}, sheathRef = null, heldRefs = null, foeRefs = null, gunnerRef = null, guardRefs = null, castMoves = null, castleBossRefs = null } = {}) {
  // a building level, or the inside of a building entered by its door: laid from its program (buildingLevelOrder)
  if (stage.section === 'islands') return islandOrder(stage, {ref, heroRef, pilot, title});
  if (stage.section === 'city') return cityLevelOrder(G, stage, { title, map, cityRefs, heroRef, heroGaits });
  // a side map (side-map/level.js): its hero on the lane, its camera on the zones, its falls out of the frame
  if (stage.section === 'metroidvania') return boxLevelOrder(G, stage, { ref, heroRef, map, heroGaits, heroStature, pilot, title, mechanics, audio, extra, ...(castleBossRefs ? { bossRefs: castleBossRefs } : {}), foeFrom: G.levels?.[stage.level]?.foes !== undefined ? readLevelFoes(G.levels[stage.level].foes, G.foes, `levels.${stage.level}`).from : [] });
  if (stage.section === 'sidemap') return sideMapLevelOrder(G, stage, { ref, heroRef, costar, heroGaits, heroStature, pilot, title, mechanics, extra, audio, foeFrom: G.levels?.[stage.level]?.foes !== undefined ? readLevelFoes(G.levels[stage.level].foes, G.foes, `levels.${stage.level}`).from : [] });
  // a street level (brawl-cast.js): its own simulation and its own contract, the game's hero and made foes its bodies
  if (stage.section === 'kitchen') { const KL = kitchenLevel(G, { ref, heroRef, spec: stage.kitchen ?? {}, ...(title ? { title } : {}) }); return { tool: 'create_sketch', args: { title: KL.manifest.title, manifest: KL.manifest }, laws: KL.laws }; }
  if (stage.section === 'street') { const S = streetLevel(G, stage.street, { title: title ?? stageTitle(stage), ref, heroRef, foeRefs, party, ...STREET_LAY }); return { tool: 'create_sketch', args: { title: S.manifest.title, manifest: S.manifest }, laws: S.laws }; }
  // (a mission in a building: the mission's cast, tasks, camera and page over the building's rooms)
  // (an industrial level: the place's recipe with the mission's cast on it; its ends the mission's own, on the land)
  if (stage.section === 'industrial') {
    const P = stage.mission, M = P.mission, manifest = industrialManifest(G, P, { refs: { foe: gunnerRef }, title: title ?? `${G.name ?? G.id} · ${stage.level}` });
    const laws = P.laws.map((l) => ({ concern: 'mission', law: l.law, holds: l.holds, says: l.says }));
    return { tool: 'create_sketch', args: { title: manifest.title, manifest: { ...manifest, game: { ...manifest.game, levelRef: ref } } },
      ends: { spawn: M.anchors.spawn.slice(), heading: M.heading, exit: M.anchors.exit.slice(), exitFrom: M.anchors.exit.slice(), beats: M.sections.map((S) => ({ beat: S.id, at: S.entry.slice() })), planar: true }, ...(laws.length ? { laws } : {}) };
  }
  if (stage.section === 'lair') return lairLevelOrder(G, stage, { ref, heroRef, heroGaits, heroStature, pilot, mechanics, title, sheathRef, heldRefs, audio, map, ...(stage.run ? { extra } : {}) });
  if (stage.section === 'building' && stage.mission) return buildingMissionOrder(G, stage, { ref, heroRef, heroGaits, pilot, title, gunnerRef });
  if (stage.section === 'building' || stage.section === 'interior') return buildingLevelOrder(G, stage, { ref, heroRef, start: stage.section === 'interior' ? null : start, heroGaits, heroStature, pilot, mechanics, title, sheathRef, heldRefs, goal: stage.section === 'interior' ? null : goal, goalCast: stage.section === 'interior' ? null : goalCast, extra, legend, story, carryFrom, party, castFigures, audio: stage.section === 'interior' ? null : audio });
  const ends = stage.section === 'infiltration' ? infiltrationEnds(stage.infiltration) : stage.section === 'roadway' ? roadwayEnds(stage.manifest) : stage.section === 'airspace' ? (stage.frame && stage.manifest.kind === 'geocube' ? frameFieldEnds(stage) : airspaceEnds(stage.manifest)) : stage.section === 'runner' ? runnerEnds() : stage.section === 'obstacles' ? obstacleEnds(stage.manifest) : stage.section === 'mission' ? missionEnds(stage.manifest) : stageEnds(stage.manifest);
  // what game it is (intent.js): the stage's share of its concerns (lay-concerns.js), on its anchors before any goal
  // reads them: the field the ground was flattened for, a race's checkpoint spacing; cover stands after the goal's cast
  const concerns = concernIds(cubeOfWorld(G).cube);
  // (set on every call, null when absent: a stage's anchors may be a cached object another stage read before)
  Object.defineProperty(ends, 'field', { value: stage.field ?? null, enumerable: false, configurable: true });
  // the level's platforming COURSE on this trail (course.js): floors and gaps sized by the hero's reach; its floors are the
  // stage's beats from here on, so what stands on the stage (foes, packs, pickups) stands on them, not under them
  const courseSpec = isStrip(stage.manifest) ? null : stage.manifest.trail !== undefined ? courseAt(G.levels[stage.level]?.course ? readCourse(G.levels[stage.level].course, 'course') : null, stage.node) : null;
  let course = courseSpec ? (() => {
    const lane = stageLane(stage), reach = reachOf(G.feel ? readFeel(G.feel) : null), length = lane.line.length - 1;
    const plan = coursePlan(reach, { teach: courseSpec.teach, verticality: courseSpec.verticality ?? 'flat', length });
    // (in the round a floor is a slab as thick as the hero's jump asks, course.js slabOf, not a column to the ground)
    const L = lowerCourse(plan, lane, { slab: slabOf(reach) }), at = (s, z) => { const i = Math.min(lane.line.length - 1, Math.max(0, Math.round(s))); return [lane.line[i][0], lane.line[i][1], r3(L.base + z)]; };
    // (its coins, where the world lays them: mechanics.coins, below; on the line itself, between its metres)
    const on = (s, z) => { const u = Math.min(lane.line.length - 1, Math.max(0, s)), i = Math.min(lane.line.length - 2, Math.floor(u)), t = u - i, A = lane.line[i], B = lane.line[i + 1] ?? A; return [r3(A[0] + (B[0] - A[0]) * t), r3(A[1] + (B[1] - A[1]) * t), r3(L.base + z)]; };
    return { plan, lowered: L, laws: courseLaws(plan, reach), beats: plan.floors.map((f, k) => ({ beat: `floor-${k + 1}`, at: at((f.s0 + f.s1) / 2, f.z) })), ...(G.mechanics?.coins ? { coins: trailCoins(plan, on) } : {}) };
  })() : null;
  const stripped = isStrip(stage.manifest) ? stripCourse(G, stage) : null;
  if (stripped) course = stripped;
  if (course) ends.beats = [...(ends.beats ?? []).filter((b) => b.beat === 'trailhead'), ...course.beats, ...(ends.beats ?? []).filter((b) => b.beat === 'exit')];
  Object.defineProperty(ends, 'board', { value: stage.board ?? null, enumerable: false, configurable: true });
  Object.defineProperty(ends, 'spacing', { value: concerns.includes('circuit') ? SPACING : null, enumerable: false, configurable: true });
  Object.defineProperty(ends, 'loop', { value: stage.loop ? loopOn(stage.loop, ends) : null, enumerable: false, configurable: true });
  // the arena (the intent's `arena` concern): its square on the land, laid from its plan (tunnel-arena.js) with its
  // walls, cover, spawns and supplies, before the goal reads them
  Object.defineProperty(ends, 'arena', { value: stage.arena ? (() => { const A = arenaOn(stage.arena, ends); return { ...A, ...arenaLayout(A) }; })() : null, enumerable: false, configurable: true });
  const name = title ?? `${G.name ?? G.id} · ${stageTitle(stage)}`;
  // the camera (the gameworld's `camera`, cosmos space.camera). Absent keeps every arg below as it was, so the steps'
  // fingerprints hold: third person with a hero, the old first-person walker without one.
  // (a mission with no hero is aimed from the eye, as a quick shooter's is: no camera named, first person)
  // (an obstacle course's hero is steered across its lanes in the camera's frame, and the camera stays behind the
  // lane: a chase that eased behind the hero, or a hero turned as a tank is, would swing the course off the screen at
  // every lane change, and the course is measured on a hero that slides across: the steered chase the player turns)
  const cam = G.camera ?? (stage.section === 'mission' && !heroRef ? 'first-person' : stage.section === 'obstacles' && heroRef ? 'orbit' : null);
  if (cam === 'top-down' && !heroRef) throw new Error('levels: a top-down camera watches a hero; give the world a hero (quick.hero, or its characters), or play it first-person');
  if (cam === 'side' && !heroRef) throw new Error('levels: a side camera watches a hero run its lane; give the world a hero, or play it first-person');
  if (cam === 'third-person' && !heroRef) throw new Error('levels: a third-person camera follows a hero; give the world a hero, or play it first-person');
  if (cam === 'fixed' && !heroRef) throw new Error('levels: fixed cameras watch a hero walk past them; give the world a hero, or play it first-person');
  if (STEERED[cam] && !heroRef) throw new Error(`levels: a ${cam} camera chases a hero; give the world a hero, or play it first-person`);
  const look = cam === 'first-person', top = cam === 'top-down', lane = cam === 'side' ? stageLane(stage) : null;
  // (a 3D platformer's chase, cameras.js STEERED: the hero moves the way the camera looks; orbit's look is the player's)
  const steered = STEERED[cam] ?? null;
  const actionOrbit = steered === 'orbit' && !!heroRef && carriesStrike(G);
  // what the goal stands beside the pilot (EXTRA, below), read first: a shooter over the shoulder is a hero the mouse
  // turns, as in first person (quick.js SHOULDER `mouseLook`); so is a hero carrying a gun (armedPilot). From the eye, a
  // pilot with a quick knife (arms-kit.js) cuts on V (the page's gunplay view reads it; the chase camera's V is its own)
  // (a mission stands its own cast: its foes asleep on their spots, the world's guns in the pilot's hands)
  const MX = stage.section === 'mission' ? missionCast(G, stage.mission.mission, { refs: { foe: gunnerRef }, hero: !!heroRef, camera: cam, quiet: true }) : null;
  // (a sneak's stage, one with guards: its foes stand on no guard's post and where the spawn is out of their sight, foes.js
  // foePlacements `sneak`, so the level is never lost before the first press)
  const castEnds = guards?.ref ? { ...ends, sneak: { posts: guards.posts(ends).map((p) => p.at) } } : ends;
  const X0 = MX ?? (extra ? extra(castEnds) : goalCast ? goalCast(castEnds) : null);
  if (MX) legend = legend ? `${MX.legend} · ${legend}` : MX.legend;
  const shoulder = !!heroRef && !look && (cam ?? 'third-person') === 'third-person' && !!(X0?.camera?.mouseLook || shotItem(G));
  const moveWords = stage.section === 'runner' ? 'A / D  change lane · S  slide' : lane ? 'A / D  run' : steered ? `W A S D  move${actionOrbit ? ' · mouse  look' : steered === 'orbit' ? ' · drag / right stick  look' : ''}` : top ? `W A S D  move${heroRef && !pilot && !heroMoves(G)?.gear ? ' · Z  walk' : ''}` : look || shoulder ? `${heroRef ? walkRun(pilot, heroMoves(G)?.gear ? 'F ' : legend) : 'W / S  walk'} · A / D  step aside · mouse  look` : `${heroRef ? walkRun(pilot, heroMoves(G)?.gear ? 'F ' : legend) : 'W / S  walk'} · A / D  turn`;
  const controls = `${moveWords}${heroRef ? ` · Space  ${spaceWord(G)}` : ''}${heroRef && carriesStrike(G) ? ` · ${kitLegend(G) ?? STRIKE_LEGEND}` : ''}${heroRef && shotItem(G) ? ` · ${FIRE_LEGEND}` : ''}${legend ? ` · ${legend}` : ''}${look && X0?.pilot?.rule?.knife ? ' · V  knife' : ''}${mechanics?.legend ? ` · ${mechanics.legend}` : ''}`;
  // (a runner's own goal is the run: a crash ends it, the score its result)
  // (a mission's own goal is its tasks: the objectives, the level's hp, what lies on its floor)
  // (an infiltration level's own goal is its tasks, the way on its last: infiltration-level.js)
  const placed0 = stage.section === 'infiltration' ? infiltrationMechanics(stage.infiltration) : stage.section === 'mission' ? missionMechanics(stage.mission.mission, { lift: heroRef ? 0 : EYE_FALLBACK }) : goal ? goal(ends) : stage.section === 'runner' ? [{ kind: 'runner' }] : [...(ends.coins ? [{ kind: 'coins', pickups: ends.coins.map((c) => ({ id: c.id, at: c.at, radius: 1.1 })) }, { kind: 'score', var: 'coins', label: 'Coins', best: 'high', points: [] }] : []), { kind: 'reach-exit', at: ends.exit, ...(ends.exitHalf ? { half: ends.exitHalf } : { radius: 2.5 }), ...(ends.planar ? {} : { planar: false }), ...(ends.via ? { via: ends.via } : {}) }];
  // the doors of its buildings whose scene changes there (stage-buildings.js): each a `door` mechanic, its inside a level
  const doorMechs = (ends.doors ?? []).map(({ inside: _i, ...d }) => ({ kind: 'door', ...d }));
  // a MAP world: the stage's one exit becomes its ways out (each a named reach-exit), and its arrivals move the pilot
  const ways = map ? stageWays(stage, ends, map, G.ui?.phone?.apps, G.factions, G.law ? { ...G.law, bag: !!G.errands?.length } : null, { bag: !!G.errands?.length || !!G.municipal || !!G.hidden, services: G.ui?.phone?.roles === true, shops: G.shops ?? null, errands: G.errands ?? null, municipal: G.municipal ?? null, hidden: G.hidden ?? null, unlocks: G.unlocks ?? null, seed: G.seed ?? 1 }) : null;
  // (a glyph map with no way on, a megaworld's core: its goal stays its own, reaching it the level's win, no exit taken)
  // (a zone holding the walk's goal keeps it too: reaching it is the game's end, its gates travel)
  // (but a zone that goes on into a boss's lair, ./lair.js, gives its goal up: its goal is the way in)
  const keepsGoal = ways && stage.section === 'map' && (!map.on.length || (!!ends.holdsGoal && !map.on.some((w) => w.zone === undefined)));
  // (a HELD page, map-sketch.js concept `hold`: its ways out wait on its foes' downs, leaving it its graduation; never the
  // way it was come in by)
  const held = ways ? heldWays(G, stage, ends, map, ways.mechanics) : null;
  // (a sketched map's finds, level/grid-ends.js: each picked up into the bag where its beat stands)
  const finds = stage.section === 'map' && ends.finds?.length ? [{ kind: 'collect', into: 'bag', pickups: ends.finds.map((f) => ({ item: f.item, at: f.at, radius: 1.6 })) }] : [];
  // (a held page's own goal waits on its fights too: the climax is won by its fight, never walked past)
  const hold = held?.hold, kept = (m) => (hold && m.kind === 'reach-exit' && !m.exit ? { ...m, holds: hold } : m);
  const placed = [...(ways ? [...placed0.filter((m) => m.kind !== 'reach-exit' || keepsGoal).map(kept), ...(held ?? ways.mechanics)] : placed0), ...finds];
  // what the game lets break stays broken (the aftermath mechanic: the breaks kept in the world's aftermath slice)
  const after = mechanics?.destruction && mechanics.destruction !== 'none' ? [{ kind: 'aftermath', slice: AFTERMATH_SLICE }] : [];
  const game = { levelRef: ref, mechanics: [...doorMechs, ...(lane ? placed.map((m) => onLane(m, lane)) : placed), ...after], fall: { mode: 'respawn' }, ...(ways && ways.arrive.length ? { arrive: ways.arrive.map((a) => a.from) } : {}), ...(stage.section === 'mission' || journey(G) ? { complete: false } : {}) };
  if (G.levels?.[stage.level]?.goal?.deliver?.before === 'dusk') game.on = { dusk: { end: 'fail' } };
  // THE LEVEL'S OWN SAVE (a played city with jobs: one long level, scene/channels/game.js `save`): what it keeps, and the
  // moments it is kept at; the game's shell holds it and hands it back on a continue
  if (ways?.save) game.save = ways.save;
  let pilotPart, seatable = false, crewable = false;
  if (stage.section === 'airspace' && ends.scroll) {
    // A SCROLL STAGE (scroll-stage/stage-scene.js scrollStagePlay): its ship on the d-pad, the scroll camera, its foes, a
    // hull on the play plane and the physics that breaks it; its HUD and menu in the game's look (scroll-stage/hud.js),
    // the level's own keys besides (another mechanic's) with the stage's, where the stage's play carries one, else the
    // keys as the level's line
    const H = ends.scrollPlay.manaHud;
    pilotPart = H
      ? { ...ends.scrollPlay, manaHud: scrollHud({ theme: interfaceLook(G).theme, hp: H.feed.scroll.hp, lives: H.feed.scroll.lives, boss: H.feed.scroll.boss ?? null, stage: name, more: mechanics?.legend ?? '' }), events: {} }
      : { ...ends.scrollPlay, events: playerWorld({ heroRef: 'none', id: 'player', title: name, controls: `arrows / WASD  fly${legend ? ` · ${legend}` : ''}${mechanics?.legend ? ` · ${mechanics.legend}` : ''}` }).events || {} };
  } else if (stage.section === 'infiltration') {
    // AN INFILTRATION LEVEL (infiltration-level.js): the yard's operative at its start, the world's own hero where made,
    // each guard on its round under the garrison's alarm, the backup asleep; the chase the player turns, the aim held
    // (and the hero's own moves where the hero was made with them, its crouch, its crawl, its climb: infiltrationCast `moves`)
    const C = infiltrationCast(G, stage.infiltration, { refs: { ...(heroRef ? { hero: heroRef } : {}), ...(gunnerRef ? { guard: gunnerRef } : {}), ...(guardRefs ? { guards: guardRefs } : {}) }, ...(heroRef && castMoves ? { moves: castMoves } : {}) });
    // (no keys written along the screen's foot: the yard's legend names every move, the takedown, the climb, the
    // weapon menu, before the level has taught one; its lessons, the Liaison's calls, say each key as it is needed)
    // (on a SITE, a geocube's recipe, infiltration-site.js: the cube lights the cast and draws its effects, so only the
    // keys the geocube kind takes ride with it)
    const onSite = stage.manifest?.kind === 'geocube';
    const ev = C.events ?? {}, unwritten = Array.isArray(ev.hud) ? { ...ev, hud: ev.hud.filter((h) => !(typeof h.text === 'string' && h.on === undefined && h.var === undefined && h.press === undefined && h.key === undefined)) } : ev;
    pilotPart = { figures: C.figures, entities: C.entities, camera: C.camera, events: unwritten, figureGrade: C.figureGrade,
      ...(onSite ? {} : { fxStyle: C.fxStyle }), ...(C.castLight ? { castLight: C.castLight } : {}) };
  } else if (stage.section === 'airspace' && !ends.airMap && ends.frame) {
    // AN ASSAULT FRAME (airspace.frame, assault-frame/, the frame rule) on its field (a geocube's land,
    // assault-frame/field.js): not a craft at all but a mech stood on the ground: the mouse turns and aims it, it walks,
    // boosts, quick-boosts and climbs on its thrusters, its four guns on their own triggers; followed from behind and over
    // its shoulder, the chase pitched with its aim
    const F = ends.frame, fig = `frame-${typeof F.build === 'string' ? F.build : 'own'}`;
    const e0 = frameEntity(F.build, { id: 'player', at: F.spawn, heading: F.heading, pilot: true, figure: fig, gravity: F.gravity, bound: F.bound, mounts: frameMounts(F.build), ...(F.probe ? { probe: F.probe, collide: F.collide } : {}) });
    if (F.kit === 'survey') fitSurveyKit(e0.rule);
    // (the hangar before the operation, frame-garage.js: the frame fitted from the parts the player has, its stock's
    // and the save's; the build it goes out in kept in the save)
    // (and a level that opens on a scene, a dock's arrival: the hangar opens once that scene is over, never under it)
    const opener = (G.scenes?.[stage.level] ?? []).find((sc) => sc.when?.start);
    if (F.garage) e0.rule.garage = { owned: garageOwned(F.build), ...(F.shop ? { shop: Object.fromEntries(F.shop.map((id) => [id, partPrice(id)])) } : {}), ...(opener ? { after: `scene-end:${opener.id}` } : {}) };
    pilotPart = {
      figures: { [fig]: { assault: { build: F.build, palette: F.palette, ...(F.profile ? { profile: F.profile } : {}) } } }, entities: [e0], ...(ends.colliders.length ? { colliders: ends.colliders } : {}),
      camera: { rule: 'follow', target: 'player', ...FRAME_CAMERA, ...(F.kit ? { frameKit: F.kit, scanTimes: (G.levels[stage.level].goal?.operation?.tasks || []).map(t => t.scan ? t.seconds : null) } : {}), ...(F.direction ? { frameDirection: 'cinematic', ...(F.direction === 'another-rock' ? { surveyIntro: true } : {}) } : {}) },
      events: playerWorld({ heroRef: 'none', id: 'player', title: name, controls: `${OPERATION_LEGEND}${legend ? ` · ${legend}` : ''}` }).events || {},
      // (the page's smoke, world-scene.js `smoke`: billows down a bazooka's, a mortar's and a missile's trail, a rolling
      // cloud where each bursts, the dust a boost raises off the land)
      smoke: { burstCount: 16, dust: { tint: F.dust ?? 0xb07a52 } },
    };
    // (the save's build, the hangar's: the page stands it in the frame's place, assault-frame/hangar.js; with a garage,
    // the parts the player has too, and the build it fits is kept)
    game.consumes = [...(game.consumes ?? []), { slice: HANGAR_SLICE }, ...(F.garage ? [{ slice: PARTS_SLICE }] : []), ...(F.shop ? [{ slice: WALLET_SLICE }] : [])];
    if (F.garage) game.produces = { ...(game.produces ?? {}), events: [...(game.produces?.events ?? []), { type: 'setFlag', slice: HANGAR_SLICE }] };
    // (a yard's shop, frame-garage.js: a part bought is its price out of the wallet and the part into the save's parts)
    if (F.shop) game.produces = { ...game.produces, events: [...game.produces.events, { type: 'consume', slice: WALLET_SLICE }, { type: 'grant', slice: PARTS_SLICE }] };
    // (told on the holo table before the drop, campaign/operation-brief.js: the briefing channel over the level)
    if (X0?.briefing) pilotPart = { ...pilotPart, briefing: { data: X0.briefing } };
    // (its guide, channels/guide.js: the way to each place a task names (a reach's, a scan's: a scan's with its ring, the
    // rings pulsing in while it is stood in), shown as its task begins,
    // an arrow and the metres under the objectives' own line, which says what it is (said once, not twice)
    // and passed as it is met, the objectives' task in hand its clock; and what it teaches as it is played, frame-goal.js
    // FRAME_LESSONS, each group as its task begins)
    const OB = game.mechanics.find((m) => m && m.kind === 'objectives');
    const ways = (OB?.tasks ?? []).map((t, k) => (Array.isArray(t.at) && (t.kind === 'reach' || t.kind === 'scan') ? { id: t.id, say: '', kind: 'reach', at: t.at, radius: t.radius ?? 2, ...(t.kind === 'scan' ? { ring: true } : {}), when: { var: FRAME_LESSON_TASK, gte: k + 1 }, from: { var: FRAME_LESSON_TASK, gte: k } } : null)).filter(Boolean);
    // (its script, gameworld/script.js: each line raised on the bus at its moment, shown on the page as comms)
    // (its finds, a scan's specimen revealed as it is met: scene/channels/find-reveal.js)
    if (X0?.finds?.length) pilotPart = { ...pilotPart, finds: X0.finds };
    // (its plumes, a prop's drive lit as the bus says: scene/channels/plume.js)
    if (X0?.plumes?.length) pilotPart = { ...pilotPart, plumes: X0.plumes };
    if (X0?.script) pilotPart = { ...pilotPart, events: { ...pilotPart.events, sequences: [...(pilotPart.events.sequences ?? []), ...scriptSequences(X0.script.lines)] }, comms: commsData(X0.script) };
    // (a frame level that teaches: each lesson waits for the pilot to do it, no count shown; and the keys' legend along
    // the bottom left off, the lessons saying each key as it comes: the screen is the game's)
    if (ways.length || X0?.lessons?.length) pilotPart = { ...pilotPart, guide: { steps: ways, ...(X0?.lessons?.length ? { lessons: X0.lessons, strict: true } : {}), done: '', top: 96 } };
    if (X0?.lessons?.length && Array.isArray(pilotPart.events?.hud)) pilotPart = { ...pilotPart, events: { ...pilotPart.events, hud: pilotPart.events.hud.filter((h) => !(h.slot === 'bottom' && h.ttl)) } };
    // (heard, gameworld/frame-sound.js: every frame by its parts, every unit by its kind, the objectives' stingers, the
    // field's air, the hangar's and the briefing's menus; a game on the sound sheet keeps its own)
    if (!audio) pilotPart = { ...pilotPart, audio: { ...frameScore({ ...(X0?.score ?? {}), briefing: !!X0?.briefing }), ...frameAudio({ units: (X0?.entities ?? []).map((x) => x.body?.figure).filter((f) => typeof f === 'string' && f.startsWith('unit-')).map((f) => f.slice(5)), indoor: !!F.indoor, airless: !!F.airless, flavor: F.flavor ?? null }) } };
    // (an operation's reward, frame-goal.js: the parts its win grants, the game channel's `wins`)
    // (and its pay, frame-goal.js: its dollars into the save's wallet, garage or none; a reward's parts only where a garage fits them)
    const wins = (X0?.wins ?? []).filter((w) => w.slice === WALLET_SLICE || F.garage);
    if (wins.length) {
      game.wins = wins;
      const into = [...new Set(wins.map((w) => w.slice))].filter((sl) => !(game.produces?.events ?? []).some((e) => e.type === 'grant' && e.slice === sl));
      game.produces = { ...(game.produces ?? {}), events: [...(game.produces?.events ?? []), ...into.map((sl) => ({ type: 'grant', slice: sl }))] };
    }
  } else if (stage.section === 'airspace') {
    // THE CRAFT (skyscape/craft.js): an airspace is flown, whoever the hero is: the map's craft on the fly rule its class
    // gives, the map's reach its bound, seated on the departure threshold (a craft with no engine launched aloft, high
    // enough to glide to the first gate), followed from behind by a chase camera that banks with it
    const aloft = ends.seat.rule.engine === false;
    const P = playerWorld({ heroRef: 'none', id: 'player', title: name, controls: `${aloft ? '' : 'W / S  throttle (it holds) · '}A / D  bank · Space / Shift  nose up / down · mouse  pitch${ride?.transformer ? ' · B  transform' : ''}${mechanics?.legend ? ` · ${mechanics.legend}` : ''}` });
    pilotPart = { ...craftPilot(ends.airMap, ends.seat, { airframe: stage.manifest?.airframe }), events: P.events || {} };
    // A RAIL STAGE (skyscape/rail-stage.js): the craft carried down the stage's path on the rail rule, seated at its head
    // facing along it; the stick steers it about the way, W boosts and S brakes, Q / E roll, and the ground is a floor
    if (ends.rail) {
      const e0 = pilotPart.entities[0], S = ends.rail, [a, b] = S.path;
      // (followed by the arcade's close chase, rail-stage.js RAIL.camera, not the free flier's long one)
      pilotPart = { ...pilotPart, entities: [{ ...e0, rule: { ...S.rule, eye: e0.rule.eye ?? 0 }, transform: { pos: a.slice(), heading: Math.atan2(b[1] - a[1], b[0] - a[0]), pitch: 0 } }, ...pilotPart.entities.slice(1)], camera: { ...pilotPart.camera, ...RAIL.camera, rollFollow: 0.35 } };
      pilotPart.events = playerWorld({ heroRef: 'none', id: 'player', title: name, controls: `A / D  steer · Space / Shift  up / down · W  boost · S  brake · Q / E  roll${legend ? ` · ${legend}` : ''}` }).events || {};
      // (flown in, never off a runway: its gear up)
      if (pilotPart.figures?.craft?.craft) pilotPart.figures = { ...pilotPart.figures, craft: { craft: { ...pilotPart.figures.craft.craft, gear: 'up' } } };
    }
    // A COCKPIT (airspace.cockpit, skyscape/starfighter.js): the craft flown from its seat on the starfighter rule, the
    // 90s space-combat sims' craft: the mouse flies it, the throttle a setting, its shields, power and cannons its own;
    // the view starts in the cockpit, C out to the chase
    if (ends.cockpit) {
      const frame = pilotPart.figures?.craft?.craft?.archetype, e0 = starfighterPilot(ends.airMap, pilotPart.entities[0], { airframe: frame });
      pilotPart = { ...pilotPart, entities: [e0, ...pilotPart.entities.slice(1)], camera: cockpitCamera(e0, pilotPart.camera, frame) };
      pilotPart.events = playerWorld({ heroRef: 'none', id: 'player', title: name, controls: `mouse  fly · A / D  roll · W / S  throttle · click  lasers · Space  warhead · R  nearest foe · T  next target · C  cockpit / chase${legend ? ` · ${legend}` : ''}` }).events || {};
    }
    if (ride?.transformer) {
      // A FLIER THAT TRANSFORMS (quick.transformer): seated as the craft is, in its vehicle form on the seat's rule, its
      // body the transformer; B drops it into its robot form (it falls, lands, walks) and back into the air
      const e0 = pilotPart.entities[0], { rule, ambient, body, ...seat } = e0;
      const { rule: _c, target: _t, ...chase } = pilotPart.camera;
      pilotPart = {
        ...pilotPart,
        figures: { ride: { transformer: ride.transformer } },
        entities: [{ ...seat, ambient, form: 'vehicle', forms: { vehicle: { rule, camera: chase }, robot: ride.forms.robot }, transformDur: 0.8, body: { type: 'figure-rig', figure: 'ride' } }],
      };
    }
  } else if (ride?.transformer) {
    // A HERO THAT TRANSFORMS (quick.transformer): a robot that runs and jumps and a car it folds into (B), one body
    // (transformation/), followed from behind at each form's own stand-off
    const P = playerWorld({ heroRef: 'none', id: 'hero', title: name, controls: `W / S  run · A / D  turn · Space  jump · B  transform (then W  throttle · S  brake)${mechanics?.legend ? ` · ${mechanics.legend}` : ''}` });
    pilotPart = {
      figures: { ride: { transformer: ride.transformer } },
      entities: [{ id: 'hero', pilotable: true, forms: ride.forms, transformDur: 0.8, body: { type: 'figure-rig', figure: 'ride' }, transform: { pos: ends.spawn, heading: ends.heading } }],
      camera: { rule: 'follow', target: 'hero', ...ride.forms.robot.camera },
      events: P.events || {},
    };
  } else if (ride?.ref || ride?.racer || ride?.figure) {
    // THE RIDE (ride.js): the hero is a vehicle, on the drive rule its build derived, followed from behind (a ride's own
    // chase when it brings one: a realistic loft's, scaled to its length); or a racer
    // (quick.racers): the first of the field, in the machine its driver reads as, followed close (a kart is small)
    const P = playerWorld({ heroRef: 'none', id: 'car', title: name, controls: `W  throttle · S  brake, hold to reverse · A / D  steer${mechanics?.legend ? ` · ${mechanics.legend}` : ''}` });
    pilotPart = {
      figures: { ride: ride.figure ?? (ride.racer ? { racer: ride.racer } : { vehicleRef: ride.ref, targetH: RIDE_H }) },
      entities: [{ id: 'car', pilotable: true, rule: ride.rule, body: { type: 'figure-rig', figure: 'ride' }, transform: { pos: ends.spawn, heading: ends.heading } }],
      camera: ride.camera ? { rule: 'follow', target: 'car', ...ride.camera } : ride.racer ? { rule: 'follow', target: 'car', ...RACER_CAMERA } : ride.figure ? { rule: 'follow', target: 'car', ...SUPERCAR_CAMERA } : { rule: 'follow', target: 'car', dist: 11, height: 4.5, lead: 5, lookH: 1.2 },
      events: P.events || {},
    };
    // (a ride two seats crew: soul.dependence=roles, crewPart below)
    crewable = !ride.racer;
  } else if (heroRef) {
    // first person rides the hero's eye in look mode, its body hidden; top-down moves it in the screen's frame
    const camRule = look || shoulder ? { turnMode: 'look' } : top ? { move: 'world', moveYaw: OVERHEAD.yaw } : lane ? { move: 'lane', lane: lane.line } : steered ? { move: 'camera' } : undefined;
    // the world's feel (feel/lower.js): its template's card lowered over the hero's platform rule, the camera's way of
    // moving kept; no feel, the hero's own rule as it was
    const { written, takes } = heroFeel(G);
    // (how the hero goes on foot, foot.js: a person's pace and weight laid over the feel's, its sprint on its own clip,
    // its run's and its sprint's strides measured off the clips the page packs, `gaitFit: 'run'` (worlds/world-scene.js),
    // so its feet plant where they land at any pace; none, the rule as it was)
    const footed = footRule(G.foot);
    const rule0 = footed ? { ...(written ?? {}), ...footed, sprintClip: true, gaitFit: 'run', ...(camRule ?? {}) } : written ? { ...written, ...(camRule ?? {}) } : camRule, struck = strikeWindow(G, rule0);
    // (a feel that asks for its takes: the hero plays its own jumps on the rule's flight, feel/lower.js TAKES)
    // (the card's own jumps over them where it names any: a run-and-gun hero's poised jump, feel/lower.js takesOfCard)
    const rule1 = struck ? { ...(rule0 ?? {}), ...struck } : rule0;
    // (the hero collides as tall as it stands, `heroStature`, the run's read of its made body; a mascot pilot keeps its
    // own capsule; none read, the person's 1.7 m as before)
    const rule = heroStature && !pilot ? { ...(rule1 ?? {}), collideHeight: heroStature } : rule1;
    // (a mascot pilot, egocube/mascot-pilot.js: its own clips, capsule, stride, camera and eye; any other hero's strides
    // measured on its own body once it is built, player.js `fit`)
    const moves = heroMoves(G);
    const P = withMoves(playerWorld({ heroRef, ...(heroGaits ? { gaits: heroGaits } : {}), ...(pilot ? { pilot } : {}), ...(lane || stage.section === 'runner' ? { walk: false } : {}), ...(heroReach(G) !== 1 ? { reach: heroReach(G) } : {}), ...(cityStage(stage) ? { runSpeed: CITY_RUN } : {}), fit: true, ...(rowRun(G) ? { run: rowRun(G) } : {}), id: 'hero', title: name, controls: G.mechanics?.legend === 'menu' ? '' : `${controls}${feelKeys(written, rule, footed)}${actionOrbit ? ' · C  lock on' : ''}${movesLegend(moves)}`, ...(rule ? { rule } : {}), ...(takes ? { takes } : {}) }), moves, startingGrants(G));
    const events = { ...(P.events || {}), ...(mechanics?.inputs?.length ? { inputs: [...(P.events?.inputs ?? []), ...mechanics.inputs] } : {}) };
    const camera0 = look ? { rule: 'eye', target: 'hero', height: pilot ? pilot.eye : HERO_EYE, mouseLook: true, hideTarget: true }
      : top ? { rule: 'overhead', target: 'hero', ...OVERHEAD }
        // (a strip drawn in a shape family, era/geocube-side.js: framed nearly level, so its sky and far rows are seen)
        : lane ? { rule: 'side', target: 'hero', ...(course ? { band: SIDE_BAND, ends: SIDE_ENDS } : {}), ...(isStrip(stage.manifest) ? sideCameraWords(stage.manifest.cube, stage.manifest.side?.shapes) : {}) }
        : cam === 'fixed' ? { rule: 'fixed', target: 'hero', stations: fixedStations(ends) }
        : steered ? (actionOrbit ? orbitChase(G, P.camera, false) : { ...P.camera, steer: steered })
        : stage.section === 'runner' ? { rule: 'follow', target: 'hero', ...RUNNER_CAMERA }
        : partyChase(G, P.camera);
    // (the cube's frames, era/geocube.js `frames`: its chase higher and farther, its opening vista nearer the ground)
    const F = levelFrames(G, stage), camera = framedChase(F, camera0);
    const A = armedPilot(G, { ...P.entities[0], transform: { pos: ends.spawn, heading: ends.heading } }, cam);
    // (an action hero's orbit locks on to a foe, lock.js: C, the middle mouse, a pad's right stick pressed)
    // (THE FIRST LOOK, a sketched map's start page, level/grid-ends.js `vista`: the chase opens high, on the place the level
    // is about, then eases down behind the hero)
    const cam0 = cam && cam !== 'third-person' ? camera : A.camera ?? camera, camOf = ends.vista && cam0?.rule === 'follow' ? { ...cam0, vista: framedVista(F, ends, cam0) } : cam0;
    // (AN ACTION HERO, the orbit and a blow: combat's guard and the run's stride, and its weapon sheathed out of combat
    // where the run made the sheathed hero, opts.sheathRef)
    const fighter = actionOrbit && A.entity.body?.type === 'figure-rig' ? actionHero(A.entity, P.figures, sheathRef, heldRefs, combatWays(G)) : null;
    // (a hero on foot as a person, foot.js: its run swings both arms, the figure it plays `arms: 'swing'`; none, as it was)
    const figs0 = fighter ? fighter.figures : P.figures, ent = fighter ? fighter.entity : A.entity, fn = ent.body?.figure;
    const figures = footed && fn && figs0?.[fn] ? { ...figs0, [fn]: { ...figs0[fn], arms: 'swing' } } : figs0;
    pilotPart = { figures, entities: [ent], camera: camOf, events, ...(actionOrbit ? { lock: true } : {}) };
    // (first person seats more than one only on a split screen: a view a seat, soul.frame=split)
    seatable = !look || cubeOfWorld(G).cube.soul?.frame === 'split';
  } else {
    // FIRST PERSON: no hero; you are the camera, a walker held at the stage's own eye height (with a body the walls of
    // the stage's buildings stop, when it has any). Asked for by name, it looks with the mouse (yaw and pitch) through
    // an `eye` camera; unnamed, it keeps the old tank-turn walker.
    // (a feel written: the platform rule its card is lowered onto, at the eye, so a hero-less first person runs, gathers,
    // jumps and stops as its card says; a person's walk, so F is no thrust and Z walks. No feel: the walker, as it was)
    const felt = G.feel ? feelRule(G.feel) : null;
    const P = playerWorld({ heroRef: 'none', id: 'player', title: name, controls: felt ? `${controls} · Space  jump${felt.sprintSpeed ? ' · Shift  sprint' : ''}` : controls });   // for its legend only: no figure is kept
    // (a building on storeys: it looks for its ground over its feet, so it climbs the treads, never onto the floor above)
    // (a mission on a fighting map is walked on the platform rule with or without a feel: its ramps, its drops, its ladders)
    const rule = felt || stage.mission?.mission?.on === 'map'
      ? { type: 'platform', speed: 4.5, walkSpeed: 1.6, turn: 2.4, eye: EYE_FALLBACK, collideRadius: 0.3, collideHeight: 1.7, step: 0.3, ...(felt ?? {}), ...(look ? { turnMode: 'look', lookPitch: true, strafe: 1 } : {}) }
      : { type: 'walk', speed: 4.5, turn: 2.4, eye: EYE_FALLBACK, ...(look ? { turnMode: 'look', lookPitch: true, strafe: 1 } : {}), ...(stage.manifest.buildings ? { collideRadius: 0.3 } : {}), ...(ends.storeyed ? { probe: PROBE } : {}) };
    pilotPart = {
      entities: [{ id: 'player', pilotable: true, rule, body: { type: 'none' }, transform: { pos: [ends.spawn[0], ends.spawn[1], ends.spawn[2] + EYE_FALLBACK], heading: ends.heading } }],
      camera: look ? { rule: 'eye', target: 'player', height: 0, mouseLook: true } : { rule: 'follow', target: 'player', dist: 0.05, height: 0, lookH: 0, lead: 2 },
      events: P.events || {},
    };
  }
  // GUARDS (a sneak, quick.js): watchers with sight at their posts, sweeping their gaze (`scan`); a sighting is the bus's
  // `seen`, which the `unseen` mechanic ends the level on. `guards`: { ref (their figure, or a pool cycled), posts(ends) → [{ id, at, heading }] }
  const watchers = guards?.ref ? guards.posts(ends) : null;
  if (guards?.ref) {
    const figures = { ...(pilotPart.figures ?? {}) }, entities = [...pilotPart.entities];
    // (each a GUARD, stood as every hostile is: foes.js standFoe, its narrow sweeping gaze the class's; the sneak's own:
    // watchers, never fought, a short way from their posts)
    const part = { figures, entities };
    for (const [k, g] of watchers.entries()) {
      // (a pool of guards' figures, each its own roll, cycled: quick.js refAt)
      const figure = libraryFigure(Array.isArray(guards.ref) ? guards.ref[k % guards.ref.length] : guards.ref);
      standFoe(G, part, { id: g.id, entry: SNEAK_GUARD, at: lane ? onLane({ at: g.at }, lane).at : g.at, heading: g.heading }, { figure, tune: SNEAK_TUNE });
    }
    pilotPart = { ...pilotPart, figures, entities };
  }
  // EXTRA: what a goal stands in the stage beside the pilot (a defence's foes and towers: quick.js), the play it
  // brings (its cues), the blocks it stands (a shooter's cover) and what it gives the pilot (a shooter's rifle).
  // `extra(ends)` → { figures?, entities?, play?, blocks?, pilot?: { rule?, body?, weapon? }, camera?, posts?, pads?, inputs? }
  // (`camera`: laid over the pilot's own: a shooter's over the shoulder, a dogfight's mouse look)
  // (a level's own goal, `goalCast`: quick.js levelGoalCast, the same shape, or null when it stands nothing; its play
  // laid beside the systems' own, never over it)
  let extraPlay = null, blocks = null, posts = null, pads = null;
  // (a job's GIVER stands where the stage laid it: the hero door's person, rolled by the world's keys on its job's own
  // path, at the crowd grade and standing; none without a hero to meet them; a world on foot draws them whole, at the play
  // grade the hero is, never resampled to a crowd's)
  const giverPart = heroRef && ways?.givers?.length ? ways.givers.reduce((part, g) => stand(part, g.id, { hero: quickFigure(G, null, 'farmhand', undefined, { path: `giver/${g.contact}` }).spec, grade: 'play', ...(G.foot ? {} : { crowd: true, budget: GIVER.budget }), stand: true }, g.at.slice(), g.heading), { figures: {}, entities: [] }) : null;
  // (AN ENCOUNTER's crew, stood asleep where the stage laid them: encounterCast)
  const encPart = ways?.encounter ? encounterCast(G, ways.encounter, foeRefs, !!heroRef) : null;
  // (THE LAW's police, stood asleep and away at the start: policeCast)
  const lawPart = ways?.police ? policeCast(G, ways.police, foeRefs, !!heroRef) : null;
  const X1 = giverPart ? mergeExtras(X0, giverPart) : X0, X2 = encPart ? mergeExtras(X1, encPart) : X1, X = lawPart ? mergeExtras(X2, lawPart) : X2;
  if (X) {
    const p0 = pilotPart.entities[0];
    // (a written feel wins over a goal's own feet: a deathmatch's shooter pole moves the pilot only where no feel is written)
    const feelOver = X.pilot?.rule && G.feel ? feelRule(G.feel) : null;
    const pilot = X.pilot ? { ...p0, ...X.pilot, rule: { ...p0.rule, ...(X.pilot.rule ?? {}), ...(feelOver ?? {}) }, body: { ...p0.body, ...(X.pilot.body ?? {}) } } : p0;
    const figures = { ...(pilotPart.figures ?? {}), ...(X.figures ?? {}) };
    pilotPart = { ...pilotPart, ...(Object.keys(figures).length ? { figures } : {}), entities: [pilot, ...pilotPart.entities.slice(1), ...(X.entities ?? [])], ...(X.camera && pilotPart.camera ? { camera: { ...pilotPart.camera, ...X.camera } } : {}) };
    extraPlay = X.play ?? null;
    blocks = X.blocks?.length ? X.blocks : null;
    posts = X.posts ?? null;
    // keys it brings (a bag on I): the pilot's inputs
    if (X.inputs?.length) pilotPart = { ...pilotPart, events: { ...(pilotPart.events ?? {}), inputs: [...(pilotPart.events?.inputs ?? []), ...X.inputs] } };
    pads = X.pads ?? null;
    // the game mechanics it brings (battles.js: the party carried, the defeat)
    if (X.mechanics?.length) game.mechanics = [...game.mechanics, ...X.mechanics];
  }
  // SEATS (the cube's soul.seats): a body per extra seat beside the hero, once the goal has dressed the hero
  let seats = null;
  if (seatable) ({ pilotPart, seats } = seatPart(G, pilotPart, ends, lane));
  else if (crewable) ({ pilotPart, seats } = crewPart(G, pilotPart));
  // (a match that brings its fallen back itself, frags': the world leaves a seat downed to it, never a seat's fall)
  if (seats && game.mechanics.some((m) => m.kind === 'frags')) seats = { ...seats, downs: 'level' };
  // LOOP (the intent's `loop` concern): a low wall down the oval's middle
  if (ends.loop) blocks = [...(blocks ?? []), ...loopBlocks(ends.loop, ends)];
  // ARENA (the intent's `arena` concern): its wall, lanes and cover; the arena is the fight's cover and sightlines, so
  // the trail's posts take none
  if (ends.arena) blocks = [...(blocks ?? []), ...ends.arena.blocks];
  // COVER (the intent's `cover` concern): by the goal's fighting posts, else by the trail's beats
  // (a world that ROLLS, roll-lower.js: the same cover laid for its roll when the concerns laid none, by the trail's beats)
  const rolls = G.roll && stage.section === 'trail' && !ends.arena ? G.roll : null;
  let cover = [];
  if ((concerns.includes('cover') || (rolls && rolls.cover)) && stage.section === 'trail' && !ends.arena) {
    posts ??= beatPosts(ends);
    cover = coverBlocks(posts, ends, { seed: Number.isInteger(G.seed) ? G.seed : 1 });
  }
  const coverFrom = (blocks ?? []).length;
  if (cover.length) blocks = [...(blocks ?? []), ...cover];
  // REACHABLE (the intent's `reachable` concern): with a pilot that jumps, every other pickup on steps a jump climbs
  const jump = concerns.includes('reachable') && stage.section === 'trail' ? jumpHeight(pilotPart.entities[0].rule) : 0;
  let raised = [];
  if (jump) {
    const R = raisePickups(game.mechanics, ends, jump);
    if (R.raised.length) { game.mechanics = R.mechanics; blocks = [...(blocks ?? []), ...R.blocks]; raised = R.raised; }
  }
  // WATCHERS (the intent's `watchers` concern): a wall on each watcher's approach, a place behind it out of its sight
  const watched = concerns.includes('watchers') && stage.section === 'trail' && !ends.arena ? (watchers ?? posts ?? beatPosts(ends)) : null;
  if (watched?.length) blocks = [...(blocks ?? []), ...blindBlocks(watched, ends)];
  // the course's floors and stairs, and its catch zones (a fall into a gap: back on the floor it left)
  // (on a side strip the course is the level: its boxes, and the ground before and after it, drawn by the strip in the
  // cube's layers, each run terrain or built, and standing as colliders; a floor after a wall and the stairs are built)
  let strip = null;
  if (course && isStrip(stage.manifest)) {
    const B = course.lowered.blocks[0].blocks, P = course.lowered.parts;
    const boxes = [...B.map((b, k) => ({ ...b, role: P[k].role })), ...course.ground];
    strip = { side: { ...stage.manifest.side, boxes }, colliders: boxes.map(({ min, max }) => ({ min, max, of: 'side:course' })) };
  }
  if (course) {
    // (a course in the round is SKINNED, course-skin.js: its floors the land it stands on lifted up, a turf cap over dirt
    // over rock in the stage's own colours; its stairs and the floors up a wall masonry in the level's geocube, the one
    // the level or the world names, else the one made for the kit it stands on)
    if (!strip) blocks = [...(blocks ?? []), ...((K) => skinCourse(course.lowered, course.plan, courseColours(stage, K.cube, K.from)))(courseCube(G, stage))];
    const ev = pilotPart.events ?? {}, C = course.lowered.events;
    pilotPart = { ...pilotPart, events: { ...ev, sources: [...(ev.sources ?? []), ...C.sources], reactions: [...(ev.reactions ?? []), ...C.reactions] } };
    // LIVES (the world's `mechanics.lives`): a hit or a fall into one of the course's pits costs one, none left loses;
    // no hp of its own beside them. COINS (`mechanics.coins`) along a strip's course: a row along each floor, an arc
    // over each gap, where the hero's feet pass
    const M = G.mechanics ?? {};
    if (M.lives) game.mechanics = [...game.mechanics.filter((m) => m.kind !== 'fail-on-death'), { kind: 'lives', start: M.lives, falls: C.sources.map((x) => x.zone).filter((z) => typeof z === 'string' && z.startsWith('__course-')) }];
    // (and along a trail's course, a 3D platformer's: the same rows and arcs on the trail's own line, trailCoins)
    const coins = M.coins ? (strip ? courseCoins(course.plan) : course.coins ?? []) : [];
    if (coins.length) game.mechanics = [...game.mechanics, { kind: 'coins', pickups: coins, ...(M.coins.oneup ? { oneup: M.coins.oneup } : {}) }];
  }
  if (ways && ways.arrive.length) {
    const pilot = pilotPart.entities[0].id, ev = pilotPart.events || {};
    const moves = ways.arrive.map((a) => ({ on: `arrive:${a.from}`, do: 'move', target: pilot, to: lane ? onLane({ at: a.at }, lane).at : a.at }));
    pilotPart = { ...pilotPart, events: { ...ev, reactions: [...(Array.isArray(ev.reactions) ? ev.reactions : []), ...moves] } };
  }
  // POWER KEYS (a map world): every stage hears what the hero holds, and a held power with a move changes the hero's rule
  const pk = map ? powerKeys(G) : [], later = heroRef ? laterGrants(G) : [];
  if (pk.length || later.length) {
    if (pk.length) game.consumes = [{ slice: 'powers' }];
    const base = heroRef ? pilotPart.entities[0].rule : null;
    const grants = Object.fromEntries(base ? [...pk, ...later].filter((p) => p.move).map((p) => [p.id, TRAVERSAL_MOVES[p.move].rule(base, { ...p, ...vayoTune(G, p.move) })]) : []);
    if (Object.keys(grants).length) game.powers = { ...(pk.length ? { slice: 'powers' } : {}), target: pilotPart.entities[0].id, grants, ...(later.length ? { bought: HOLDER } : {}) };
    // a power that gives the wall or the line: the pilot's figure plays their states' fallbacks from the start
    if (Object.values(grants).some((g) => g.wall || g.gear) && pilotPart.figures) pilotPart = { ...pilotPart, figures: Object.fromEntries(Object.entries(pilotPart.figures).map(([k, f]) => [k, f && f.clips ? { ...f, clips: traversalStates(f.clips) } : f])) };
  }
  // (its jobs kept in its journal: each errand a quest, its legs the steps, city-guide.js jobQuests)
  if (ways?.quests?.length) extraPlay = mergePlay(extraPlay, { quests: ways.quests });
  if (ways?.savePoint) extraPlay = mergePlay(extraPlay, ways.savePoint.play);
  let play;
  ({ pilotPart, play } = storyPart(G, stage, ends, lane, pilotPart, extraPlay ? mergePlay(mechanics?.play ?? {}, extraPlay) : mechanics?.play ?? null, { story, carryFrom, party, lights, castFigures }));
  // (a band's foes turned to the one the story stands among them, foes.js bandFaces: none named, as they stood)
  if (pilotPart.entities) { const faced = bandFaces(G, stage.level, pilotPart.entities); if (faced !== pilotPart.entities) pilotPart = { ...pilotPart, entities: faced }; }
  // (a level on lives shows them, not the hp bar, and no level badge: the lives and coins counters say the run; and the
  // hero's body takes no hp from the stats, so no health bar stands for it either)
  if (G.mechanics?.lives && play) {
    const { hpMax: _h, ...bodies } = play.stats?.bodies ?? {};
    play = { ...play, ...(Array.isArray(play.parts) ? { parts: play.parts.filter((p) => !(p.part === 'readout' && (p.id === 'hp' || p.id === 'level'))) } : {}), ...(play.stats?.bodies ? { stats: { ...play.stats, bodies } } : {}) };
  }
  // (a bare HUD look, the world's `hud` (mana-ui's adventure): no level badge on the play; the level stays the status page's
  // and its level-up banner's)
  // (an obstacle course is framed for where it is read, course-view.js: its hero followed by the course's own camera;
  // a walker's follow, with no hero to watch, stays the eye)
  if (stage.section === 'obstacles' && pilotPart.camera?.rule === 'follow' && (pilotPart.camera.dist ?? 6) >= 1) pilotPart = { ...pilotPart, camera: { ...pilotPart.camera, ...stage.manifest.obstacles.camera } };
  // (and its legend is said at the top: the bottom of a course's screen is the character's, course-view.js)
  // (the course's HUD says what to do in the device's own glyphs, course-hud.js: the text legend is not laid)
  if (stage.section === 'obstacles' && Array.isArray(pilotPart.events?.hud)) pilotPart = { ...pilotPart, events: { ...pilotPart.events, hud: stage.manifest.manaHud ? pilotPart.events.hud.filter((h) => !(h.slot === 'bottom' && h.ttl)) : pilotPart.events.hud.map((h) => (h.slot === 'bottom' && h.ttl ? { ...h, slot: 'top' } : h)) } };
  // ROLL (the world's `roll`, roll-lower.js): the level's cover and its pickups named, and a roll over them on its
  // recipe (game/roll.js): the seed its game sends picks which stand and which lie. A pilot with no body is given one
  let roll = null;
  if (rolls) {
    const p0 = pilotPart.entities[0], L = rollOfLevel(rolls, { cover, mechanics: game.mechanics, rule: p0.rule });
    if (L?.roll) {
      roll = L.roll; game.mechanics = L.mechanics;
      if (blocks) blocks = blocks.map((b, i) => (i >= coverFrom && i < coverFrom + cover.length ? L.cover[i - coverFrom] : b));
      if (L.rule !== p0.rule) pilotPart = { ...pilotPart, entities: [{ ...p0, rule: L.rule }, ...pilotPart.entities.slice(1)] };
    }
  }
  ({ pilotPart, play } = withHudLook(G, pilotPart, play));
  play = withBookUi(G, play);
  // (a level's own SCRIPT, gameworld/script.js: its lines raised on the bus at their moments and shown as comms over the
  // play, its radio calls raised so and shown on the call screen with the game held, scene/channels/calls.js)
  const ownScript = G.levels[stage.level]?.script;
  if (ownScript) {
    const T = stage.section === 'infiltration' ? stage.infiltration.tasks.length + (stage.infiltration.exit ? 1 : 0) : 0, S = readScript(ownScript, { tasks: T, at: `levels.${stage.level}.script` });
    pilotPart = { ...pilotPart, events: { ...(pilotPart.events ?? {}), sequences: [...(pilotPart.events?.sequences ?? []), ...scriptSequences(S.lines, S.calls)] },
      ...(S.lines.length ? { comms: commsData(S) } : {}), ...(S.calls.length ? { calls: callsData(S) } : {}) };
  }
  // (and the action-adventure's HUD where its genre's row asks: gameworld/hud-grammar.js; any other game, as it was)
  // (its items and its bag, inventory.js: the quick item on its key, the bag on its own, carried level to level)
  const inv = heroRef && !pilot ? rowInventory(G, game?.mechanics ?? []) : null;
  if (inv) {
    play = mergePlay(play, inv.play);
    pilotPart = { ...pilotPart, events: { ...(pilotPart.events ?? {}), inputs: [...(pilotPart.events?.inputs ?? []), ...inv.inputs] } };
    if (inv.mechanics.length) game.mechanics = [...game.mechanics, ...inv.mechanics];
  }
  const grammar = heroRef && !pilot ? levelGrammar(G, game?.mechanics ?? [], { places: stage.section === 'map' ? mapPlaces(stage.manifest?.level, stage.zone ?? null) : null, quick: inv?.quick ?? null, theme: interfaceLook(G).theme }) : null;
  if (grammar) pilotPart = { ...pilotPart, events: { ...(pilotPart.events ?? {}), grammar } };
  // (the world's arsenal on its hero that strikes and its foes, arsenal.js: none written, the level as it was)
  // THE DAMAGE RING (damage-ring.js): a quick shooter's level on foot and a deathmatch say where each hit came from, round
  // the aim (their HUD is the page's own; a mission draws it in its own HUD). Any other level, as it was
  const ringed = !MX && stage.section !== 'airspace' && (G.quick?.goal === 'deathmatch' || G.levels?.[stage.level]?.deathmatch !== undefined || (G.quick?.goal === 'shoot' && G.quick.craft === undefined)) && !!X0?.pilot?.weapon;
  if (G.levels?.[stage.level]?.goal?.deliver) {
    pilotPart = { ...pilotPart, guide: deliveryGuide(game.mechanics, game.on?.dusk?.end === 'fail') };
    if (pilotPart.camera?.rule === 'overhead') pilotPart.camera = { ...pilotPart.camera, dist: 31, tilt: 1.11 };
  }
  let manifest = armLevel(G, { ...stage.manifest, ...(strip ?? {}), title: name, ...pilotPart, ...(play ? { play } : {}), ...(blocks ? { blocks } : {}), ...(roll ? { roll } : {}), ...(ringed ? { damageRing: true, mission: shooterHudUi(G, ends.arena ? { rect: [ends.arena.centre[0] - ends.arena.plan.half, ends.arena.centre[1] - ends.arena.plan.half, ends.arena.centre[0] + ends.arena.plan.half, ends.arena.centre[1] + ends.arena.plan.half] } : {}) } : {}), ...(mechanics?.destruction ? { destruction: mechanics.destruction } : {}), ...(mechanics?.scars ? { scars: mechanics.scars } : {}), ...(audio ? { audio } : {}), ...(G.style?.pixel ? { pixel: G.style.pixel } : {}), ...juiceOf(G), ...tempoOf(G), ...keyingOf(G), ...meterOf(G), ...gradeOf(G, stage.manifest), ...figuresOf(), ...(seats ? { seats } : {}), ...(stageMounts(G, stage) ? { mounts: stageMounts(G, stage) } : {}), game });
  // A FLEET in it (a sortie's capital ships and stations, fleet/): its blocks the airspace's to draw, the level under
  // destructible physics, weightless (matter.g 0), its blows at a space fight's power (FLEET_POWER: a fighter's bolt
  // dents armour and holes a hull's thin plate, a torpedo breaches a reactor's casing)
  if (X?.fleet?.length) manifest = { ...manifest, fleet: X.fleet, destruction: 'physical', matter: { ...(manifest.matter ?? {}), g: 0, power: FLEET_POWER } };
  // THE REFLEX (alarm.js `reflex`, infiltration-level.js reflexMoment): a stealth level whose guards give the hero seconds
  // when they see it up close lays the world clock's `spotted` moment beside the game's own, and its sting on its sheet
  const reflex = stage.section === 'infiltration' ? reflexMoment(stage.infiltration) : null;
  if (reflex) {
    manifest = { ...manifest, tempo: { moments: [...(manifest.tempo?.moments ?? []).filter((m) => m.on !== 'spotted'), reflex] } };
    const sheet = manifest.audio?.sfx?.sheet;
    if (sheet) manifest = { ...manifest, audio: { ...manifest.audio, sfx: { ...manifest.audio.sfx, sheet: { ...sheet, events: { ...(sheet.events ?? {}), 'alarm:reflex': REFLEX_STING } } } } };
  }
  // ONE HUD (game/hud-mana.js): a world whose screens are the game UI runtime's (its `ui`) has its levels' own rows
  // drawn there too, in the same look, by the page's HUD host; a course's HUD is already its own (course-hud.js), and
  // a mission's is its own channel's (mission-mana.js)
  // (a level with a HUD grammar, hud-grammar.js, has its HUD: its hearts, its compass and its actions stand in for the
  // rows, so they are not drawn a second time)
  // (a level that carries the style meter is ranked on its results, game/rank.js)
  if (manifest.styleMeter && manifest.game) manifest = { ...manifest, game: { ...manifest.game, rank: levelRankOf(G, stage.level) ?? {} } };
  // A RACE (race-hud.js): a roadway raced by laps wears its own HUD, the race read at a glance (place, laps, times, the
  // map, the speed, the lights), in its track's look unless the world names a theme of its own
  if (stage.section === 'roadway' && !manifest.manaHud) {
    const mi = (game?.mechanics ?? []).findIndex((x) => x && x.kind === 'laps');
    if (mi >= 0) {
      const Lm = game.mechanics[mi], top = pilotPart.entities?.[0]?.rule?.topSpeed, c = stage.manifest.course;
      const named = G.ui && typeof G.ui === 'object' && G.ui.theme && G.ui.theme !== 'world' ? interfaceLook(G).theme : null;
      manifest = { ...manifest, manaHud: raceHud({ mech: mi, laps: Lm.laps ?? 1, racers: 1 + (Array.isArray(Lm.rivals) ? Lm.rivals.length : 0), outline: ends.roadway?.line ?? null,
        language: typeof stage.manifest.language === 'string' ? stage.manifest.language : null, items: !!stage.manifest.items, cls: c && typeof c === 'object' ? c.class : typeof c === 'string' && /^kart/.test(c) ? 'kart' : 'circuit',
        speedMax: Number.isFinite(top) && top > 0 ? Math.ceil((top * 3.6 * 1.15) / 10) * 10 : RACE_DIAL[c && typeof c === 'object' ? c.class : typeof c === 'string' && /^kart/.test(c) ? 'kart' : 'circuit'] ?? 120 }, { theme: named, screen: G.screen ?? null }) };
    }
  }
  // (a level that carries the style meter, style-meter.js, shows it there, whether or not the world writes a `ui`)
  // (a rail with a look of its own draws its HUD on the game UI runtime as a `ui` would: Ebon Spirits' vitals and boss bar)
  if ((G.ui !== undefined || manifest.styleMeter || railLook(G)) && !manifest.manaHud && !MX && !manifest.events?.grammar) {
    const U = G.ui && typeof G.ui === 'object' ? G.ui : {};
    // (a frame's level: its pilot's armour and generator are the frame's own HUD's, scene/channels/controllable/frame-hud.js;
    // the mana HUD keeps the pilot, so the page's own default panels stay down, but draws no health strip of its own)
    const frameHero = pilotPart.entities?.[0]?.rule?.type === 'frame';
    manifest = { ...manifest, manaHud: { ...levelHud(interfaceLook(G).theme, { screen: G.screen ?? null, ...heroCalled(G), ...(G.ui?.radar ? { radar: G.ui.radar } : {}), ...(manifest.styleMeter ? { style: true, vitals: vitalsOf(G) } : {}), ...((manifest.game?.mechanics ?? []).some((m) => m?.kind === 'shift') ? { count: true } : {}) }), ...(U.map !== undefined ? { map: U.map } : {}), ...(U.inventory !== undefined ? { inventory: U.inventory } : {}), ...(U.phone !== undefined ? { phone: U.phone } : {}), ...(frameHero ? { heroBar: false } : {}) } };
  }
  // A PLANNED MAP's own map (gameworld/city-map.js planMap): a world map's page in a game with an interface (`ui`) has
  // its radar and its map on M, in the game's look, unless its `ui.map` says false; none on a page that already has one
  // (and the player's PINS on it, its region's: the pins mechanic keeps them in the store's pins slice, game/mechanics.js)
  if (stage.section === 'map' && manifest.level?.grid?.plan && mapsPinned(G) && !manifest.manaHud?.map) {
    manifest = { ...manifest, mapUi: { ...(G.ui?.map && typeof G.ui.map === 'object' ? G.ui.map : {}), theme: interfaceLook(G).theme ?? null, pins: stage.level } };
    if (manifest.game) manifest = { ...manifest, game: { ...manifest.game, mechanics: [...(manifest.game.mechanics ?? []), { kind: 'pins', slice: PINS_SLICE }] } };
  }
  // the concerns' laws over what was laid (lay-concerns.js): advisory, for the run's readout
  // a roadway's laws are its own (its census: roads/track.js trackLaws); a trail's, its concerns'
  const laws = stage.section === 'roadway' ? ends.roadLaws : stage.section === 'airspace' ? ends.airLaws : stage.section === 'runner' ? [] : stage.section === 'mission' ? stage.mission.laws.map((l) => ({ concern: 'mission', law: l.law, holds: l.holds, says: l.says })) : concerns.length ? concernLaws(concerns, { ends, blocks: blocks ?? [], posts: posts ?? [], watchers: watched ?? [], pads: pads ?? [], raised, jump, mechanics: game.mechanics, loop: ends.loop, arena: ends.arena }) : [];
  // (a course with no hero to follow is run from the eye: said, since its tells and its thirds are laid for a chase)
  const eyed = stage.section === 'obstacles' && !((pilotPart.camera?.dist ?? 6) >= 1) ? [{ concern: 'obstacles', law: 'followed', holds: false, says: 'an obstacle course is read from behind its hero (the far end, the way coming, the figure: thirds of the screen); this world names no hero, so it is run from the eye. Name a hero and the camera follows it' }] : [];
  const allLaws = [...(course ? [...laws, ...course.laws.map((x) => ({ ...x, id: `course:${x.id}` }))] : laws), ...eyed];
  // (a taken car's drivers, the law's: worlds/controllable/drivers.js reads them off the world)
  if (lawPart?.drivers) manifest = { ...manifest, drivers: lawPart.drivers };
  manifest = rollingLevel(solidHero(G, manifest), heroGaits);
  return { tool: 'create_sketch', args: { title: name, manifest }, ends, ...(allLaws.length ? { laws: allLaws } : {}), ...(course ? { course: course.plan } : {}) };
}

/** SEATS (docs/local-multiplayer-principles.md): a world whose cube says soul.seats two or four lays,
 * beside the hero's spawn, a body per extra seat (`hero-2`…): the hero itself, dressed as the goal dressed it, on the
 * hero's rule, its seat's ring its colour. While its seat is empty it follows the hero on the party's escort motive (the
 * seat's `drop: 'ai'`); all of them on the hero's side. The manifest's `seats` names them for the page (soul.join: drop-in
 * or lobby) and, when the cube says soul.pool, the lives a fall costs (each seat's own, or one count shared). One seat,
 * or none said, lays nothing. */
const SEAT_COUNT = Object.freeze({ two: 2, four: 4 }), SEAT_LIVES = 3;
function seatPart(G, pilotPart, ends, lane) {
  const soul = cubeOfWorld(G).cube.soul ?? {}, n = SEAT_COUNT[soul.seats];
  if (!n) return { pilotPart, seats: null };
  // (soul.input=turns: the alternating game, the seats taking turns at the hero itself, each its own lives: no bodies)
  if (soul.input === 'turns') return { pilotPart, seats: { bodies: [], turns: {}, max: n, join: soul.join === 'lobby' ? 'lobby' : 'drop-in', lives: SEAT_LIVES, pool: 'own' } };
  const entities = [...pilotPart.entities], p0 = entities[0], h = ends.heading, s = ends.spawn, side = p0.team ?? 'party';
  // (soul.contest: co-op, every seat on the hero's side; versus and free-for-all, each seat a side of its own, `seat-<n>`,
  // so none spares another and the minds hunt each; teams, the odd seats and the even, `seats-a` and `seats-b`. On a level
  // of two sides already (a team deathmatch's red and blue), seats against each other take them: the odd the hero's)
  const rival = soul.contest === 'versus' || soul.contest === 'free-for-all', teams = soul.contest === 'teams';
  const others = [...new Set(entities.map((e) => e.team).filter((t) => t && t !== p0.team))], sided = !!p0.team && others.length === 1;
  const sideOf = (k) => (!rival && !teams ? side : sided ? (k % 2 ? p0.team : others[0]) : teams ? (k % 2 ? 'seats-a' : 'seats-b') : `seat-${k}`);
  entities[0] = { ...p0, team: sideOf(1) };
  const ambient = { type: 'ai', mind: { motivation: 'escort' }, escort: p0.id, followDist: 2.5, eye: 0, stride: 1.6, collideRadius: 0.3, collideHeight: 1.7, step: 0.3, ...(Number.isFinite(p0.rule?.speed) ? { speed: p0.rule.speed } : {}) };
  // (an empty seat against the hero hunts it, the minds' own motive, never escorting it)
  const { escort: _e, followDist: _f, ...free } = ambient, hunting = { ...free, mind: { motivation: 'hunt' } };
  const bodies = [];
  for (let k = 2; k <= n; k++) {
    // behind the hero and to either side; run side on, a step ahead each along the lane (behind its start is off it)
    const back = lane ? -(k - 1) : (k - 1) * 1.2, aside = lane ? 0 : (k % 2 ? -1 : 1) * 0.9;
    const at0 = [r3(s[0] - Math.cos(h) * back - Math.sin(h) * aside), r3(s[1] - Math.sin(h) * back + Math.cos(h) * aside), s[2]];
    const id = `${p0.id}-${k}`;
    entities.push({ ...p0, id, team: sideOf(k), ambient: sideOf(k) !== sideOf(1) ? hunting : ambient, transform: { pos: lane ? onLane({ at: at0 }, lane).at : at0, heading: h } });
    bodies.push(id);
  }
  // lives (soul.pool): each seat three of its own, or three a seat in one count the seats share; a fall costs one
  const lives = soul.pool === 'own' ? { lives: SEAT_LIVES, pool: 'own' } : soul.pool === 'shared' ? { lives: SEAT_LIVES * n, pool: 'shared' } : {};
  return { pilotPart: { ...pilotPart, entities }, seats: { bodies, max: n, join: soul.join === 'lobby' ? 'lobby' : 'drop-in', ...lives, ...(rival || teams ? { contest: soul.contest } : {}), ...(soul.frame === 'split' ? { frame: 'split' } : {}) } };
}

/** ROLES (soul.dependence=roles, docs/local-multiplayer-principles.md principle 8: each job needed): a ride two seats
 * crew. Seat 1 drives it on its rule; seat 2 is its gunner, a gun on a turret on its roof (worlds/controllable/turret.js:
 * the gunner's right stick slews it, its trigger fires; the driver's stick drives), a seat with no body of its own. With
 * nobody in seat 2 the driver's hand has the gun. Shared lives where the cube says soul.pool shared. Any other ride, or
 * none said, lays the level as it was. */
// (the one screen is the driver's: the chase behind the hull, the gun's aim a pip in the gunner's colour, turret-view.js)
const CREW_TURRET = Object.freeze({ mount: { at: [0, 0, 1.7], look: 0.1, stabilized: true, traverse: { rate: 140, accel: 700 }, elevation: { rate: 60, accel: 300, min: -6, max: 30 } }, gun: { barrel: 1.3 }, look: { view: 'chase', size: 2 } });
const CREW_GUN = Object.freeze({ ...SHOOT.gun, auto: true, cooldown: 0.15, magazine: 40, reload: 2.5, range: 40 });
function crewPart(G, pilotPart) {
  const soul = cubeOfWorld(G).cube.soul ?? {}, n = SEAT_COUNT[soul.seats];
  if (!n || soul.dependence !== 'roles') return { pilotPart, seats: null };
  const [car, ...rest] = pilotPart.entities;
  const armed = { ...car, turret: JSON.parse(JSON.stringify(CREW_TURRET)), weapon: car.weapon ?? { ...CREW_GUN } };
  const lives = soul.pool === 'shared' ? { lives: SEAT_LIVES * 2, pool: 'shared' } : {};
  return { pilotPart: { ...pilotPart, entities: [armed, ...rest] }, seats: { bodies: [], crew: { 2: { body: car.id, as: 'gunner' } }, max: 2, join: soul.join === 'lobby' ? 'lobby' : 'drop-in', ...lives } };
}

// the systems' play and what a goal or the battles bring: the lists (cues, menus, parts, spots, routines) one after the
// other, the items together, the rest the extra's (a quick goal has no systems, so its play is the extra's own, as it was)
const PLAY_LISTS = ['cues', 'menus', 'parts', 'spots', 'routines', 'quests', 'scenes'];
// A NEW LEVEL'S GRASS (era/isekai.js `grass.form`): a trail stage on an isekai land (its kit, or a geocube's) is made with
// its field drawn as the form render's grass near and the raised ground beyond, in its own ramp (channels/stage-grass.js),
// in place of the spiky tufts and cards. Written here, as the level is made, so a stage already stored keeps what it drew;
// it says only how its grass is drawn: a stage that grows none stays bare. A recipe's own `grass` is kept
const withFormGrass = (m) => (m && m.kind === 'stage' && m.trail !== undefined && m.grass === undefined && (m.geocube !== undefined || /^isekai-/.test(m.kit ?? ''))
  ? { ...m, grass: { form: true } } : m);

function mergePlay(base, extra) {
  if (!base) return extra;
  const out = { ...base, ...extra };
  for (const k of PLAY_LISTS) if (Array.isArray(base[k]) && Array.isArray(extra[k])) out[k] = [...base[k], ...extra[k]];
  if (base.items && extra.items) out.items = { ...base.items, ...extra.items };
  return out;
}

/** The story's share of a stage, on its pilot and its play: the level's scenes and the story's moments (with their
 * places as spots), the cast who stand in them, the party who join, the quests' journal. Nothing to add: the same
 * pilot part and play back. */
// (a cast member's figure on the field: stage-figures.js fieldFigure, its own moves over the library's, or a body the
// library does not fit on its own clips)

/** A GLOW member on the field (characters.js `glow`, a fairy): how it follows the hero (`back` behind on the trail, `side`
 * off to one shoulder, at `eye` over the ground, turning at `turn` rad/s), and its body, an orb of its colour */
export const GLOW_FOLLOW = Object.freeze({ back: 0.7, side: 0.45, eye: 1.35, turn: 6 });
export const glowBody = (glow) => ({ type: 'mesh', orb: true, color: glow.colour, radius: glow.size, marker: false });
function storyPart(G, stage, ends, lane, pilotPart, basePlay, { story = null, carryFrom = null, party = null, lights = null, castFigures = null } = {}) {
  // SCENES (the level's, playscape/ui/scenes.js): the ones this stage plays, its places as spots to frame and walk to,
  // and the story slice carried when the world's scenes use flags
  const scenes = [...(G.scenes?.[stage.level] ?? []).filter((s) => (s.stage ?? (stage.index === 0 ? stage.node : null)) === stage.node).map(({ stage: _, ...s }) => s), ...(story?.scenes ?? [])];
  // THE STORY's people in this stage (story.js bindStory): each a made cast figure standing at its place, after the
  // pilot (entities[0] stays the pilot)
  if (story?.cast?.length) {
    const figures = { ...(pilotPart.figures ?? {}) }, entities = [...pilotPart.entities];
    for (const c of story.cast) {
      // (a rolled body that does not walk the field yet, a beast or a mascot, is not stood in it)
      if (!c.ref || castFigures?.[c.id] === null) continue;
      // (a GLOW member, a fairy, stands as its light: an orb at a shoulder's height over its place, no figure)
      const glow = G.characters?.cast?.[c.id]?.glow;
      if (glow) { const q = c.at; entities.push({ id: c.id, rule: { type: 'static' }, body: glowBody(glow), transform: { pos: [q[0], q[1], r3((q[2] ?? 0) + GLOW_FOLLOW.eye)], heading: c.heading ?? 0 } }); continue; }
      stand({ figures, entities }, c.id, fieldFigure(c.ref, castFigures?.[c.id]), c.at, c.heading);
    }
    pilotPart = { ...pilotPart, figures, entities };
  }
  // THE PARTY (playscape/ui/party.js): each cast member who joins on a flag, in every stage, on the escort motive. One
  // the story stands here waits at its stand until it joins; elsewhere it is minted asleep behind the start and wakes
  // when the flag is set or carried in.
  const joiners = (party ?? []).filter((p) => p.ref && castFigures?.[p.id] !== null && p.walks !== false), members = [], stands = [];
  // (one who joins but does not walk the map, battles.followers false: in the party for its flag, no figure; and one who
  // joins by the default, on its level, as the level starts: its flag set, said)
  const arrivals = [];
  for (const p of party ?? []) {
    if (p.walks === false && p.joins) members.push({ who: p.id, joins: p.joins });
    // (once the carried flags are in, and only if the member has not joined already: one the story joins earlier, as
    // its quest is given, is not said twice)
    if (p.joinsAt === stage.level && (stage.index ?? 0) === 0 && p.joins) arrivals.push({ id: `party-${p.id}-arrives`, when: { on: FLAGS_READY }, if: [{ var: flagVar(p.joins), eq: 0 }], then: [{ emit: `flag:${p.joins}` }, { say: `${p.name ?? p.id} joins the party`, as: 'toast' }] });
  }
  if (joiners.length) {
    const figures = { ...(pilotPart.figures ?? {}) }, entities = [...pilotPart.entities], pilot = entities[0], h = ends.heading;
    // (on the pilot's own side when it has one: a team game's; else a side of their own)
    const side = pilot.team ?? 'party', fights = laidBattles(G).battles, partyBattles = !!(fights && fights.on !== 'board');
    joiners.forEach((p, i) => {
      figures[p.id] ??= fieldFigure(p.ref, castFigures?.[p.id]);
      // (a PARTY RPG's party, its fights the arena's: each member walks the map in the hero's footsteps and never fights
      // on it, at its slot of the party's formation, PARTY_FORMATION; the bodies pass through each other, none holding
      // another up. Any other escort keeps its fight and its one distance)
      const slot = PARTY_FORMATION[i % PARTY_FORMATION.length], deeper = Math.floor(i / PARTY_FORMATION.length) * 2.4;
      const rule = partyBattles
        ? { type: 'ai', mind: { motivation: 'escort', aggressiveness: 'passive' }, trail: true, escort: pilot.id, followDist: r3(slot[0] + deeper), flank: slot[1], eye: 0, stride: 1.6, collideRadius: 0.3, collideHeight: 1.7, step: 0.3, ...(Number.isFinite(pilot.rule?.speed) ? { speed: pilot.rule.speed } : {}) }
        : { type: 'ai', mind: { motivation: 'escort' }, escort: pilot.id, followDist: 2.5, eye: 0, stride: 1.6, collideRadius: 0.3, collideHeight: 1.7, step: 0.3, ...(Number.isFinite(pilot.rule?.speed) ? { speed: pilot.rule.speed } : {}) };
      const k = entities.findIndex((e) => e.id === p.id);
      if (k >= 0) {
        // one the story stands here: waits at its stand until it joins, or (with the pilot from the start) follows at once
        entities[k] = { ...entities[k], rule, team: side };
        if (p.joins) {
          stands.push({ id: `stand-${p.id}`, at: entities[k].transform.pos.slice(0, 2) });
          members.push({ who: p.id, joins: p.joins, at: `stand-${p.id}`, ...(p.leaves ? { leaves: p.leaves } : {}) });
        } else members.push({ who: p.id, ...(p.leaves ? { leaves: p.leaves } : {}) });
      } else {
        const back = 2 + i * 1.2, aside = (i % 2 ? -1 : 1) * 1.2, s = ends.spawn;
        const at = [r3(s[0] - Math.cos(h) * back - Math.sin(h) * aside), r3(s[1] - Math.sin(h) * back + Math.cos(h) * aside), s[2]];
        entities.push({ id: p.id, rule, team: side, dormant: true, body: { type: 'figure-rig', figure: p.id }, transform: { pos: at, heading: h } });
        members.push({ who: p.id, ...(p.joins ? { joins: p.joins } : {}), ...(p.leaves ? { leaves: p.leaves } : {}) });
      }
    });
    pilotPart = { ...pilotPart, figures, entities };
  }
  // THE COMPANION LIGHTS (playscape/ui/lights.js, characters.js `glow`): a solo hero's fairies, never a party. Each follows
  // as its light, an orb at the hero's shoulder, close behind and to one side (the next at the other), passing through what
  // it meets, never fighting, never a target, no figure stood for it; one the story stands here waits there until it comes,
  // elsewhere it is minted asleep behind the start and wakes on its flag (or at the start), and goes out on its leave flag
  const shining = [], lightStands = [];
  if (lights?.length) {
    const entities = [...pilotPart.entities], pilot = entities[0], h = ends.heading, s = ends.spawn, side = pilot.team ?? 'party';
    lights.forEach((p, i) => {
      const lr = i % 2 ? -1 : 1, rule = { type: 'ai', mind: { motivation: 'escort', aggressiveness: 'passive' }, trail: true, escort: pilot.id, followDist: GLOW_FOLLOW.back, flank: lr * GLOW_FOLLOW.side, eye: GLOW_FOLLOW.eye, stride: 1, collideRadius: 0.02, collideHeight: 0.02, step: 0.3, turn: GLOW_FOLLOW.turn, ...(Number.isFinite(pilot.rule?.speed) ? { speed: pilot.rule.speed } : {}) };
      const leaves = p.leaves ? { leaves: p.leaves } : {}, k = entities.findIndex((e) => e.id === p.id);
      if (k >= 0) {
        entities[k] = { ...entities[k], rule, team: side };
        if (p.joins) { lightStands.push({ id: `stand-${p.id}`, at: entities[k].transform.pos.slice(0, 2) }); shining.push({ who: p.id, joins: p.joins, at: `stand-${p.id}`, ...leaves }); } else shining.push({ who: p.id, ...leaves });
      } else {
        const at = [r3(s[0] - Math.cos(h) * GLOW_FOLLOW.back - Math.sin(h) * lr * GLOW_FOLLOW.side), r3(s[1] - Math.sin(h) * GLOW_FOLLOW.back + Math.cos(h) * lr * GLOW_FOLLOW.side), r3(s[2] + GLOW_FOLLOW.eye)];
        entities.push({ id: p.id, rule, team: side, dormant: true, body: glowBody(p.glow), transform: { pos: at, heading: h } });
        shining.push({ who: p.id, ...(p.joins ? { joins: p.joins } : {}), ...leaves });
      }
    });
    pilotPart = { ...pilotPart, entities };
  }
  let play = basePlay;
  if (shining.length) play = { ...(play ?? {}), lights: shining, ...(lightStands.length ? { spots: [...(play?.spots ?? []), ...lightStands] } : {}), ...(shining.some((m) => m.joins || m.leaves) ? { carry: STORY_SLICE } : {}) };
  if (arrivals.length) play = { ...(play ?? {}), cues: [...(play?.cues ?? []), ...arrivals] };
  // A FIGHT WON (a moment's `when: { won }`, story.js): each fall of that beat's foes counted, its event raised at the last
  const wins = [...new Set((story?.scenes ?? []).map((sc) => sc.when?.on).filter((on) => typeof on === 'string' && on.startsWith(wonEvent(''))))];
  if (wins.length) {
    const P = foePlacements(G, stage.level, { ...ends, node: stage.node });
    const cues = wins.flatMap((on) => {
      const beat = on.slice(wonEvent('').length), mine = P.filter((p) => p.beat === beat), v = `__won_${beat.replace(/[^a-z0-9]+/gi, '_')}`;
      return mine.length ? [...mine.map((p) => ({ id: `won-${p.id}`, when: { down: p.id }, once: true, then: { add: v, by: 1 } })), { id: `won-${beat}`, when: { var: v, gte: mine.length }, once: true, then: { emit: on } }] : [];
    });
    if (cues.length) play = { ...(play ?? {}), cues: [...(play?.cues ?? []), ...cues] };
  }
  // (a party all with the pilot from the start carries no flag between levels)
  if (members.length) play = { ...(play ?? {}), party: members, ...(stands.length ? { spots: [...(play?.spots ?? []), ...stands] } : {}), ...(members.some((m) => m.joins || m.leaves) ? { carry: STORY_SLICE } : {}) };
  // THE QUESTS (story.js, playscape/ui/quests.js): every stage keeps the journal, its flags carried in the story slice
  // (beside a stage's own: a town's sidequests, folk-cast.js)
  // (and a step raised by what happens on this stage's level: its cue, story.js questRaises)
  if (G.quests?.length) { const raise = questRaises(G.quests, stage.level); play = { ...(play ?? {}), quests: [...(play?.quests ?? []), ...levelQuests(G.quests)], carry: STORY_SLICE, ...(raise.length ? { cues: [...(play?.cues ?? []), ...raise] } : {}) }; }
  if (scenes.length) {
    const spots = stageSpots(ends, lane);
    // where a scene's has and done read: the game's inventories and its campaign (only when its scenes ask)
    // (the story's scenes and the play's own, a townsperson's pages that read the bag: what either asks is carried in)
    const asks = sceneNeeds({ scenes: [...scenes, ...(play?.scenes ?? [])] }), from = carryFrom && (asks.items.length || asks.done.length) ? carryFrom : null;
    // (and how each acts a script: the cast's and the hero's `actor`, playscape/ui/scene-script.js; none said, none carried)
    const actors = storyActors(G);
    play = { ...(play ?? {}), spots: [...(play?.spots ?? []), ...spots], scenes: [...(play?.scenes ?? []), ...scenes], ...(storyCarried(G) ? { carry: STORY_SLICE } : {}), ...(from ? { carryFrom: from } : {}), ...(actors ? { actors } : {}) };
  }
  // (the play's own scenes that read the store, a townsperson's pages, folk/pages.js: carried and read as the story's are)
  else if (play?.scenes?.length) {
    const asks = sceneNeeds({ scenes: play.scenes });
    if (asks.flags.length || asks.items.length || asks.done.length) play = { ...play, ...(storyCarried(G) ? { carry: STORY_SLICE } : {}), ...(carryFrom && (asks.items.length || asks.done.length) ? { carryFrom } : {}) };
  }
  return withHeldGear(G, pilotPart, play);
}

/**
 * THE GEAR HELD BACK (carried.js `loadout.held`): the hero's guard waits on its flag, a var the page reads as she acts
 * (the pilot's `rule.guardHeld`: the guard's press heard only once it is set, controllable/index.js), the flag a var of
 * the play's (`held`) carried in with the story's. A hero with no guard, or a world that holds nothing back: as it was.
 * → { pilotPart, play }
 */
export function withHeldGear(G, pilotPart, play) {
  const held = heldGear(G), pilot0 = pilotPart?.entities?.[0];
  if (!held?.guard || !pilot0?.rule?.guard) return { pilotPart, play };
  // (the guard is GIVEN by whoever joins on its flag: a light of the cast's, its glow the ward's light, Ramba's blue)
  const giver = Object.values(G.characters?.cast ?? {}).find((m) => m?.joins === held.guard && m.glow?.colour);
  return {
    pilotPart: { ...pilotPart, entities: [{ ...pilot0, rule: { ...pilot0.rule, guardHeld: flagVar(held.guard), ...(giver ? { guardTint: giver.glow.colour } : {}) } }, ...pilotPart.entities.slice(1)] },
    play: { ...(play ?? {}), held: [...new Set([...(play?.held ?? []), held.guard])], carry: STORY_SLICE },
  };
}

/** A stage's places by name: its start (the spawn), its exit, its pockets and landmarks in trail order (pocket,
 * pocket-2…), a planned map's scenario beats by their ids, each on the lane when the stage is run side on. */
/**
 * A BUILDING's places, as a story binds to them (story.js bindStory): its way in (start), its goal room (exit and goal,
 * at its floor), where its boss stands (boss), and each room on the way: by its order (room, room-2 …) and by its own
 * name (the program's: hall, cell-1 …). Each at its floor. → [{ id, at }]
 */
export function buildingSpots(ends) {
  const floor = ends.bossAt ?? [ends.exit[0], ends.exit[1], ends.spawn[2] ?? 0], seen = new Set(['start', 'exit', 'goal', 'boss']);
  const rooms = ends.beats.flatMap((b, i) => {
    const out = [{ id: i ? `room-${i + 1}` : 'room', at: b.at }], own = String(b.beat).replace(/^.*\//, '');
    if (/^[a-z][a-z0-9-]*$/.test(own) && !seen.has(own)) { seen.add(own); out.push({ id: own, at: b.at }); }
    return out;
  });
  return [{ id: 'start', at: ends.spawn }, { id: 'exit', at: floor }, { id: 'goal', at: floor }, { id: 'boss', at: floor }, ...rooms];
}
export function stageSpots(ends, lane = null) {
  const at = (p) => (lane ? onLane({ at: p }, lane).at : p);
  const named = (kind) => ends.beats.filter((b) => b.beat === kind).map((b, i) => ({ id: i ? `${kind}-${i + 1}` : kind, at: at(b.at) }));
  // (and the stage's own named places, an infiltration level's marks: infiltration-level.js)
  // (a planned map's scenario beats, by their ids: where each fight and each find stands, level/grid-ends.js; a story
  // stands its people at one, an ambush's victim at the ambush)
  const taken = new Set(['start', 'exit']), byBeat = [...(ends.encounters ?? []), ...(ends.finds ?? [])].filter((x) => x.beat && !taken.has(x.beat) && taken.add(x.beat)).map((x) => ({ id: x.beat, at: at(x.at) }));
  return [{ id: 'start', at: at(ends.spawn) }, { id: 'exit', at: at(ends.exit) }, ...named('pocket'), ...named('landmark'), ...byBeat, ...(ends.marks ?? []).map((m) => ({ id: m.id, at: at(m.at) }))];
}

/** The flags slice a world's scenes ride between levels, when any of them reads or sets a flag. */
export const STORY_SLICE = 'story';
/** The flags slice the player's pins on a world map ride in (game/mechanics.js `pins`), and whether a world has them: a
 * game with an interface whose map is not said off, and a planned map among its levels (city-map.js planMap). */
export const PINS_SLICE = 'pins';
export const mapsPinned = (G) => G.ui !== undefined && G.ui?.map !== false && (G.ids ?? Object.keys(G.levels ?? {})).some((id) => !!G.levels?.[id]?.glyphs?.plan);
export const storyCarried = (G) => Object.values(G.scenes ?? {}).some((list) => sceneFlags({ scenes: list.map(({ stage: _, ...s }) => s) }).length > 0)
  || sceneFlags({ scenes: (G.story ?? []).filter((m) => m.slides === undefined).map((m) => storyScene(m)) }).length > 0 || !!G.quests?.length
  // (a megaworld's zones are gone back to: what was won in one stays won, rpg.js wonFlag)
  || !!G.megaworld
  // (a townsperson's pages read the story's flags, folk/pages.js)
  || Object.values((G.characters?.folk && typeof G.characters.folk === 'object' && G.characters.folk.say) || {}).some(isPaged)
  || Object.values(G.characters?.cast ?? {}).some((m) => m.joins || m.leaves);

/**
 * A side-scroller's lane on a stage: the trail's own spine, one point a metre on the ground plane, the way the trail
 * runs (spawn to exit), and the ground under it. A climb has no spine to run, so a side camera refuses it by name.
 */
export function stageLane(stage) {
  // a side strip's lane is straight, along +y at x 0, over no ground of its own (the course is its ground)
  if (isStrip(stage.manifest)) { const line = []; for (let y = 0; y <= stage.manifest.side.length + 1e-9; y += 1) line.push([0, r3(y)]); return { line, ground: () => 0 }; }
  if (stage.manifest.trail === undefined) throw new Error(`levels: a side camera runs a trail's lane, and the stage '${stage.level}/${stage.node}' is a climb with no trail to run; play this world top-down or third-person, or leave the climb out`);
  const { site } = outTrailOf(stage.manifest), line = [];
  for (let y = 0; y <= site.D + 1e-9; y += 1) line.push([r3(site.trailX(y)), r3(y)]);
  return { line, ground: (x, y) => site.ground(x, y) };
}

/** A side strip's stage (era/geocube-side.js). */
export const isStrip = (m) => m?.kind === 'geocube' && m.show === 'side';
/** A stage a side camera plays a course on: built as a side strip. */
function sideCourse(G, level, s) {
  return G.camera === 'side' && s.manifest?.trail !== undefined && !!courseAt(G.levels?.[level]?.course ? readCourse(G.levels[level].course, 'course') : null, s.node);
}
/** A side strip's ends, read off its recipe (nothing is built for them): the hero set down on the ground before the
 * first step, facing along the lane, the exit on the ground after the last; the course's floors become its beats. */
function sideEnds(manifest) {
  const D = manifest.side.length, spawn = [0, 1.75, 0], exit = [0, r3(D - 2), 0];
  const out = { spawn, heading: r3(Math.PI / 2), exit, exitFrom: 'the strip\'s far end', planar: true, beats: [{ beat: 'trailhead', at: spawn }, { beat: 'exit', at: exit }], hazards: [] };
  const flat = () => 0;
  Object.defineProperty(out, 'ground', { value: flat, enumerable: false });
  Object.defineProperty(out, 'surface', { value: flat, enumerable: false });
  Object.defineProperty(out, 'rocks', { value: () => null, enumerable: false });
  return out;
}
/** A strip's segments: its stages' trails end to end along its lane, each COMPRESSED to its course: the least line its
 * gaps and floors fit on (course.js), and STRIP_SLACK more, so a beat comes every couple of seconds; a trail's own run
 * is the walk's, too long for a side-scroller's pace. */
function sideSegments(G, level, stages) {
  const reach = reachOf(G.feel ? readFeel(G.feel) : null), spec = G.levels[level]?.course ? readCourse(G.levels[level].course, 'course') : null;
  let at = 0;
  const segments = stages.map((s) => {
    const C = courseAt(spec, s.node);
    let D = 12;
    while (D < 400) { try { coursePlan(reach, { teach: C.teach, verticality: C.verticality ?? 'flat', length: D, lift: 0, end: STRIP_END, floor: 0, down: true }); break; } catch { D += 1; } }
    D = Math.ceil(D * STRIP_SLACK);
    const seg = { node: s.node, s0: r3(at), length: r3(D) };
    at += D;
    return seg;
  });
  return { length: r3(at), segments };
}
/**
 * A STRIP'S COURSE: each segment its node's course (course.js), laid over its own stretch of the lane, its stairs up
 * from the ground and down to it again, the ground between segments the strip's; its catch zones named for their
 * segment, its floors the stage's beats (each naming its node, so a node's foes stand at its density), its laws each
 * naming its node. A strip of one trail is one segment. Each block says its role: a floor up a wall and the stairs
 * are built, the rest terrain. → { plan, lowered: { blocks, events, parts }, laws, beats, ground }
 */
function stripCourse(G, stage) {
  const S = stage.manifest.side, reach = reachOf(G.feel ? readFeel(G.feel) : null);
  const spec = G.levels[stage.level]?.course ? readCourse(G.levels[stage.level].course, 'course') : null;
  const segs = S.segments ?? [{ node: stage.node, s0: 0, length: S.length }];
  const blocks = [], parts = [], sources = [], reactions = [], laws = [], beats = [], floors = [], gaps = [], spans = [];
  for (const [j, seg] of segs.entries()) {
    const C = courseAt(spec, seg.node);
    if (!C) continue;
    // (on a strip the course stands on the ground: no stairs up to it, the hero on its first floor at once)
    // (a floor never stands under the strip's ground, `floor: 0`: a rolling trail rolls, it does not sink)
    const plan = coursePlan(reach, { teach: C.teach, verticality: C.verticality ?? 'flat', length: Math.floor(seg.length), lift: 0, end: STRIP_END, floor: 0, down: true });
    const line = Array.from({ length: Math.floor(seg.length) + 1 }, (_, k) => [0, r3(seg.s0 + k)]);
    const L = lowerCourse(plan, { line, ground: () => 0 }), B = L.blocks[0].blocks;
    B.forEach((b, k) => { const p = L.parts[k]; blocks.push(b); parts.push({ ...p, role: p.stair || (p.floor > 0 && plan.gaps[p.floor - 1]?.kind === 'wall') ? 'built' : 'terrain', node: seg.node }); });
    // (a segment's catch zones named for it: two segments' first gaps are two zones)
    const name = (z) => z.replace(/^__course-/, `__course-${j + 1}-`);
    sources.push(...L.events.sources.map((x) => ({ ...x, zone: name(x.zone) })));
    reactions.push(...L.events.reactions.map((x) => ({ ...x, match: { ...x.match, zone: name(x.match.zone) } })));
    const lawId = (id) => (segs.length > 1 ? `${seg.node}:${id}` : id);
    laws.push(...courseLaws(plan, reach).map((x) => ({ ...x, id: lawId(x.id) })));
    // (its JOINS: on from the strip's ground onto its first floor, and off its last floor back down to it)
    laws.push(joinLaw(lawId('join-in'), plan.floors[0].z, reach), joinLaw(lawId('join-out'), -plan.floors.at(-1).z, reach));
    const at = (s, z) => [0, r3(seg.s0 + s), r3(L.base + z)];
    // (the floor the hero is set down on is no beat: nothing stands on it, the first foe a jump or two in)
    beats.push(...plan.floors.map((f, k) => ({ beat: `floor-${k + 1}`, at: at((f.s0 + f.s1) / 2, f.z), ...(segs.length > 1 ? { node: seg.node } : {}) })).filter((_, k) => j > 0 || k > 0));
    floors.push(...plan.floors.map((f) => ({ ...f, s0: r3(f.s0 + seg.s0), s1: r3(f.s1 + seg.s0), top: r3(L.base + f.z), node: seg.node })));
    gaps.push(...plan.gaps.map((g, k) => ({ ...g, s0: r3(g.s0 + seg.s0), s1: r3(g.s1 + seg.s0), from: r3(L.base + plan.floors[k].z), to: r3(L.base + plan.floors[k + 1].z), node: seg.node })));
    spans.push([Math.min(...B.map((b) => b.min[1])), Math.max(...B.map((b) => b.max[1]))]);
  }
  // (the ground before the first step, between one segment's last step and the next one's first, and after the last)
  const pad = (y0, y1) => ({ min: [-1.5, r3(y0), -0.5], max: [1.5, r3(y1), 0], role: 'terrain' });
  const ground = spans.length ? [pad(-16, spans[0][0]), ...spans.slice(1).map((sp, k) => pad(spans[k][1], sp[0])), pad(spans[spans.length - 1][1], S.length + 16)] : sidePads(blocks, S.length);
  const teach = segs.length > 1 ? 'level' : courseAt(spec, segs[0].node)?.teach;
  return { plan: { teach, segments: segs, floors, gaps }, lowered: { blocks: [{ blocks, course: false, value: 0.58 }], events: { sources, reactions }, parts }, laws, beats, ground };
}
/** A STRIP COURSE'S COINS (game/mechanics.js coins): along each floor a row of three every COIN_ROW metres, at the
 * height the hero's feet pass walking; over each gap an arc of three where a running jump carries its feet. */
/** A strip segment's ground before its first floor and after its last (metres), and how much past its course's least
 * line a segment runs. */
const STRIP_END = 1.5, STRIP_SLACK = 1.2;
const COIN = Object.freeze({ row: 7, gap: 1.2, walk: 0.6, arc: [0.8, 1.3] });
export function courseCoins(plan) {
  const out = [], at = (s, z) => ({ at: [0, r3(s), r3(z)] });
  for (const f of plan.floors) {
    if (f.top === undefined || f.s1 - f.s0 < 3) continue;
    for (let s = f.s0 + 2; s + 2 * COIN.gap <= f.s1 - 1; s += COIN.row) for (let k = 0; k < 3; k++) out.push(at(s + k * COIN.gap, f.top + COIN.walk));
  }
  for (const g of plan.gaps) {
    if (g.kind === 'wall' || !(g.w > 0) || g.from === undefined) continue;
    const z = Math.max(g.from, g.to);
    out.push(at(g.s0 + 0.2 * g.w, z + COIN.arc[0]), at((g.s0 + g.s1) / 2, z + COIN.arc[1]), at(g.s1 - 0.2 * g.w, z + COIN.arc[0]));
  }
  return out.sort((a, b) => a.at[1] - b.at[1]);
}
/** A TRAIL COURSE'S COINS (a 3D platformer's: the course over a trail's own line, course.js coursePlan): the strip's
 * rows and arcs, a row of three along each floor at the height the feet pass, an arc of three over each gap, placed by
 * `at(station, height over the course's base) → [x, y, z]` on the trail's line. In the order they are run past. */
export function trailCoins(plan, at) {
  const out = [], put = (s, z) => out.push({ s, at: at(s, z) });
  for (const f of plan.floors) {
    if (f.s1 - f.s0 < 3) continue;
    for (let s = f.s0 + 2; s + 2 * COIN.gap <= f.s1 - 1; s += COIN.row) for (let k = 0; k < 3; k++) put(s + k * COIN.gap, f.z + COIN.walk);
  }
  plan.gaps.forEach((g, k) => {
    if (g.kind === 'wall' || !(g.w > 0)) return;
    const z = Math.max(plan.floors[k].z, plan.floors[k + 1].z);
    put(g.s0 + 0.2 * g.w, z + COIN.arc[0]); put((g.s0 + g.s1) / 2, z + COIN.arc[1]); put(g.s1 - 0.2 * g.w, z + COIN.arc[0]);
  });
  return out.sort((a, b) => a.s - b.s).map((c) => ({ at: c.at }));
}
/** The side camera's height on a course: eased while the hero stands (a stair's risers), held through a jump inside it. */
export const SIDE_BAND = Object.freeze([1, 2]);
/** …and held this far in from the lane's ends, about half the frame's width at its distance (a 16:9 frame's 55° across
 *  at 10.8 m), so it does not look past the strip's ends and the spawn stays in the frame. */
export const SIDE_ENDS = 5.5;

/** A goal's placed points moved onto the lane (pockets and landmarks sit off the trail, where a lane cannot reach), each
 * at the height it stood above its own ground. */
function onLane(m, lane) {
  const move = (at) => {
    let best = Infinity, q = at;
    for (let i = 1; i < lane.line.length; i++) {
      const [ax, ay] = lane.line[i - 1], dx = lane.line[i][0] - ax, dy = lane.line[i][1] - ay, L2 = dx * dx + dy * dy || 1e-12;
      const u = Math.max(0, Math.min(1, ((at[0] - ax) * dx + (at[1] - ay) * dy) / L2)), x = ax + dx * u, y = ay + dy * u;
      const d2 = (at[0] - x) ** 2 + (at[1] - y) ** 2;
      if (d2 < best) { best = d2; q = [x, y]; }
    }
    return [r3(q[0]), r3(q[1]), r3(lane.ground(q[0], q[1]) + (at[2] - lane.ground(at[0], at[1])))];
  };
  return {
    ...m,
    ...(Array.isArray(m.at) ? { at: move(m.at) } : {}),
    ...(Array.isArray(m.pickups) ? { pickups: m.pickups.map((pk) => ({ ...pk, at: move(pk.at) })) } : {}),
    ...(Array.isArray(m.hazards) ? { hazards: m.hazards.map((h) => ({ ...h, at: move(h.at) })) } : {}),
  };
}

/**
 * THE MAP of an interconnected world: for each stage (in gameStages order), the ways out of it and where they lead. The
 * stages of one level join both ways; a link joins its `from` level's last stage and its `to` level's first, both ways;
 * a keyed link locks the way from `from` to `to` with `{ has: key }`, and lays the key on `keyAt`'s last stage.
 *   mapPlan(G, stages, refs) → [{ on: [way], back: [way], keys: [item] }]   way: { id, to: ref, gate? }
 */
/** A map world's keys that are the hero's powers (picked up into `powers`, not the bag), each with its move, or null. */
export function powerKeys(G) {
  if (G.topology !== 'interconnected') return [];
  const powers = G.characters?.hero?.actions?.powers ?? [];
  const keyed = new Set(G.links.filter((l) => l.key).map((l) => l.key));
  return powers.filter((p) => keyed.has(p.id)).map((p) => ({ id: p.id, move: p.move ?? null, ...(p.element ? { element: p.element } : {}) }));
}

export function mapPlan(G, stages, refs) {
  const plan = stages.map(() => ({ on: [], back: [], keys: [], powers: [] }));
  const isPower = new Set(powerKeys(G).map((p) => p.id));
  // (a building's inside is joined to its outside by its door, levels.js gameStages: no way of the map's)
  const of = (lvl) => stages.map((s, i) => (s.level === lvl && s.section !== 'interior' ? i : -1)).filter((i) => i >= 0);
  for (const id of G.ids) {
    const ix = of(id);
    // a city's segments join each other at their own portals (cityStages), not one after another
    if (ix.length && stages[ix[0]].section === 'city') continue;
    // a zoned map's segments join at the plan's gates (level/zones.js): each way named for its side, toward the zone
    // across it; arrival there is keyed by that zone, one gate a pair of neighbours
    if (ix.length && stages[ix[0]].zone !== undefined) {
      const P = readGrid(stages[ix[0]].manifest.level.grid, 'glyphs').plan, at = (S) => ix.find((i) => [stages[i].zone].flat().includes(S));
      for (const g of P.gates) {
        const a = at(g.from), b = at(g.to);
        // (a gate inside one page is road on it, never a way)
        if (a === b) continue;
        // (named by its side; on a page of several segments, by its segment and side, two of its gates may face one way)
        // (an exit id is lower-case: an upper-case segment its lower case, a lower-case one with a mark, so A and a differ)
        const seg = (S) => (S === S.toUpperCase() ? S.toLowerCase() : `${S}_`);
        const name = (i, S, side) => (Array.isArray(stages[i].zone) ? `gate-${seg(S)}-${side}` : `gate-${side}`);
        plan[a].on.push({ to: refs[b], zone: g.to, side: g.side, id: name(a, g.from, g.side) });
        plan[b].on.push({ to: refs[a], zone: g.from, side: OPP_SIDE[g.side], id: name(b, g.to, OPP_SIDE[g.side]) });
      }
      // (a boss's LAIR, ./lair.js: the walk's last page goes on into it, at its goal, and it back)
      const lair = ix.find((i) => stages[i].section === 'lair');
      if (lair !== undefined) { const last = at(P.route[P.route.length - 1]); if (last !== undefined) { plan[last].on.push({ to: refs[lair] }); plan[lair].back.push({ to: refs[last] }); } }
      continue;
    }
    for (let k = 0; k + 1 < ix.length; k++) { plan[ix[k]].on.push({ to: refs[ix[k + 1]] }); plan[ix[k + 1]].back.push({ to: refs[ix[k]] }); }
  }
  for (const l of G.links) {
    const a = of(l.from), b = of(l.to);
    const slice = isPower.has(l.key) ? 'powers' : 'bag';
    // (a way to a zone not built, a megaworld slice's horizon: no way on its page, but the key that would open it is
    // still found where it lies, the reward it is)
    if ((!a.length || !b.length) && l.key && sliceOf(G.megaworld) && !(sliceOf(G.megaworld).has(l.from) && sliceOf(G.megaworld).has(l.to))) { const at = of(l.keyAt); if (at.length) plan[at[at.length - 1]][slice === 'powers' ? 'powers' : 'keys'].push(l.key); continue; }
    if (!a.length || !b.length) continue;
    const last = a[a.length - 1], first = b[0];
    // (a way the story opens, needs: shut on its page and in the shell until the quest's flag is set)
    // (a crossing, by: its way, out and back, taken aboard: the shell shows the trip)
    const aboard = l.by ? { crossing: { by: l.by } } : {};
    plan[last].on.push({ to: refs[first], ...(l.key ? { gate: { has: l.key, slice } } : l.needs ? { gate: { flag: l.needs, slice: STORY_SLICE }, needs: l.needs } : {}), ...aboard });
    plan[first].back.push({ to: refs[last], ...aboard });
    if (l.key) { const at = of(l.keyAt); plan[at[at.length - 1]][slice === 'powers' ? 'powers' : 'keys'].push(l.key); }
  }
  // (a megaworld's SAVE POINTS: a saving zone's first stage keeps one where the party comes in, a way to itself)
  for (const id of G.megaworld?.saves ?? []) { const ix = of(id); if (ix.length) plan[ix[0]].savePoint = refs[ix[0]]; }
  // the errands' legs on each level's last stage (errand.js): its trades and bounties, the giver's hand-in, the cargo
  for (const id of G.ids) { const ix = of(id); if (ix.length) plan[ix[ix.length - 1]].errand = errandLegs(G.errands, id); }
  // (a zone's gate keeps its side's name; the rest are counted, on and back)
  for (const p of plan) {
    let k = 0;
    p.on.forEach((w) => { if (w.zone === undefined) { w.id = k ? `on-${k + 1}` : 'on'; k++; } });
    p.back.forEach((w, j) => { w.id = j ? `back-${j + 1}` : 'back'; });
    // (a way into a castle's segment names it, metroidvania/castle.js segmentsOf: the door it crosses by is its own)
    for (const w of [...p.on, ...p.back]) { const i = refs.indexOf(w.to), sg = i >= 0 ? stages[i].manifest?.segment : undefined; if (sg !== undefined) w.segment = sg; }
  }
  return plan;
}

const OPP_SIDE = Object.freeze({ n: 's', s: 'n', e: 'w', w: 'e' });
/** A stage's ways out laid on its own ground: the first way on at the trail's exit, the first way back just behind
 * the spawn, any more at its pockets then its landmarks; a key on a beat of its own; and for each way, the point a pilot
 * coming in by it arrives at, a few metres inside (the way back's arrival is the spawn itself). */
// AN ACTION HERO's combat (rules-platform.js `combat`, the page's pose layers): in combat the deliberate guard (its own
// walk at COMBAT.speed), leaning in, its weapon arm up and forward, its feet wide. Its run out of combat lays nothing
// over the clip: it is the engagement run's body (the pilot's run, world-kinds.js ctx.pilot), the legs as the gait sets
// them (a layer that set them 6° apart read as a mincing run). Figure-local turns: right +x, forward +y, up +z; each op
// turns its pivot and carries its chain round the pivot's head
export const COMBAT = Object.freeze({ near: 10, far: 15, linger: 3, speed: 2.4, stride: 1.6 });
const FINGERS = (s) => ['thumb', 'index', 'middle', 'ring', 'little'].flatMap((f) => [1, 2, 3].map((k) => `${f}${k}${s}`));
const ARM = (s) => [`foreArm${s}`, `hand${s}`, ...FINGERS(s), `elbowFold${s}`];
const LEG = (s) => [`shank${s}`, `kneeFold${s}`, `foot${s}`, `toes${s}`];
export const POSE_LAYERS = Object.freeze({
  combat: [
    { pivot: 'lumbar', chain: ['torso', 'neck', 'head', 'jaw', ...['R', 'L'].flatMap((s) => [`clavicle${s}`, `upperArm${s}`, ...ARM(s), `shoulderFold${s}`])], axis: [1, 0, 0], deg: -8 },
    { pivot: 'upperArmR', chain: ARM('R'), axis: [1, 0, 0], deg: 40 }, { pivot: 'foreArmR', chain: [`handR`, ...FINGERS('R')], axis: [1, 0, 0], deg: 45 },
    { pivot: 'upperArmL', chain: ARM('L'), axis: [1, 0, 0], deg: 25 }, { pivot: 'foreArmL', chain: [`handL`, ...FINGERS('L')], axis: [1, 0, 0], deg: 30 },
    { pivot: 'thighR', chain: LEG('R'), axis: [0, 1, 0], deg: -9 }, { pivot: 'thighL', chain: LEG('L'), axis: [0, 1, 0], deg: 9 },
  ],
  // HANDS UP, HEAD DOWN (a taken car's driver at a gun, worlds/controllable/drivers.js `surrender`): each upper arm out to
  // its side, its forearm up, so the hands stand over the shoulders; the head bowed
  surrender: [
    { pivot: 'upperArmR', chain: ARM('R'), axis: [0, 1, 0], deg: -80 }, { pivot: 'foreArmR', chain: [`handR`, ...FINGERS('R')], axis: [0, 1, 0], deg: -85 },
    { pivot: 'upperArmL', chain: ARM('L'), axis: [0, 1, 0], deg: 80 }, { pivot: 'foreArmL', chain: [`handL`, ...FINGERS('L')], axis: [0, 1, 0], deg: 85 },
    { pivot: 'neck', chain: ['head', 'jaw'], axis: [1, 0, 0], deg: -28 },
  ],
});
/** The SHEATHED HERO an action hero's world makes beside the equipped one (gameworld/runner.js `hero-sheathed`): its spec
 * with the right hand's blade on its back (polygonizer/hero-gear.js `back`: hilt up over the right shoulder; at the
 * hip where its genre's hero row says so), played out
 * of combat; null where the world has no action hero (the orbit and a blow) or the hand holds no blade. */
export function sheathedSpec(G, spec) {
  const R = spec?.gear?.right, BLADES = ['dagger', 'sword', 'greatsword', 'knife'];
  if (G.camera !== 'orbit' || !carriesStrike(G) || !R || !BLADES.includes(R.item) || spec.gear.back) return null;
  const { right: _r, ...rest } = spec.gear, { gesture: _g, ...bare } = spec;
  // (where it is worn: the back, or the slot its genre's hero row names: hero-rows.js `carry.sheath`)
  const slot = genreHero(G)?.carry?.sheath ?? 'back';
  if (spec.gear[slot]) return null;
  return { ...bare, gear: { ...rest, [slot]: R } };
}
/** The heroes a world's HELD weapons are shown by (combos.js weapon `held`, gameworld/runner.js `hero-held-<weapon>`): each
 * the sheathed hero, its blade on its back, with the weapon's item in its right hand. → [{ id, spec }]; none where there is
 * no sheathed hero or no weapon is held. */
export function heldSpecs(G, spec) {
  const S = sheathedSpec(G, spec), A = arsenalOfGame(G)?.arsenal;
  if (!S || !A) return [];
  return A.weapons.filter((W) => W.held).map((W) => ({ id: W.id, spec: { ...S, gear: { ...S.gear, right: W.held } } }));
}
// AN ACTION HERO'S WALL (a hero that starts with `wall` or is granted it): walking into a wall, a house's or a rock's,
// never climbs it; a jump at it takes hold (worlds/controllable/wall.js `ground: false`), as an open world's climb is a
// choice and never a stumble. A city stalker's wall, taken from the ground, is its own
// (a hero with an ARSENAL says its attacks, its sidearm, its specials and its guard, by the scheme's keys: input-map.js;
// null for a world with none, whose hero has the one blow)
const kitLegend = (G) => { const A = arsenalOfGame(G)?.arsenal; return A ? movesetLegend({ sidearm: A.ranged?.[0]?.name?.toLowerCase() ?? null }) : null; };
export const actionWall = (rule) => (rule && rule.wall ? { wall: { ...(rule.wall === true ? {} : rule.wall), ground: false } } : {});
/** a stylish game's hero runs in combat with nothing held (combat.run): the trigger is its sprint, never its run */
const RUNS_IN_COMBAT = Object.freeze([...STYLISH]);
// THE GUARD HELD (the knight's, Ebon Spirits): always in combat (`combat.always`, rules-platform.js), the sword drawn and
// the shield up, moving in his guard with nothing held, at its own pace (m/s, over its stride); the run (F) held runs
const HOLDS_GUARD = Object.freeze({ 'ebon-spirits': Object.freeze({ speed: 3, stride: 2 }) });
const poleOf = (G) => { const f = G?.feel; return typeof f === 'string' ? f : f?.pole; };
export const holdsGuard = (G) => HOLDS_GUARD[poleOf(G)] ?? null;
// (and a hero on the held run, its row's `run: 'held'`, runs in a fight as out of one)
export const combatWays = (G) => (holdsGuard(G) ? { stance: holdsGuard(G) } : { run: RUNS_IN_COMBAT.includes(poleOf(G)) || rowRun(G) === 'held' });
function actionHero(entity, figures, sheathRef, heldRefs = null, { run = false, stance = null } = {}) {
  const fig = entity.body.figure, sheathed = sheathRef ? `${fig}-sheathed` : null;
  // (each weapon HELD as its own item, its own hero: runner.js `hero-held-<weapon>`, shown in combat while it is up)
  const held = sheathed && heldRefs ? Object.fromEntries(Object.keys(heldRefs).map((w) => [w, `${fig}-${w}`])) : null;
  const own = figures[fig];
  // (the guard walks on the hero's own walk, its clip `walk`, where the figure keeps one)
  const clipped = own && own.clips ? { ...own, clips: { ...own.clips, guard: 'walk' } } : own;
  return {
    figures: { ...figures, [fig]: clipped, ...(sheathed ? { [sheathed]: { ...clipped, heroRef: sheathRef } } : {}), ...(held ? Object.fromEntries(Object.entries(held).map(([w, n]) => [n, { ...clipped, heroRef: heldRefs[w] }])) : {}) },
    entity: { ...entity, body: { ...entity.body, ...(sheathed ? { figure: sheathed } : {}), layers: POSE_LAYERS }, rule: { ...entity.rule, ...actionWall(entity.rule), combat: { ...COMBAT, ...(run ? { run: true } : {}), ...(stance ? { ...stance, always: true } : {}), ...(sheathed ? { drawn: fig, sheathed } : {}), ...(held && Object.keys(held).length ? { held } : {}) } } },
  };
}

/** A held page's ways out (map-sketch.js concept `hold`, or a scenario beat that `opens`, a zone of a sketched map): each reach-exit but the way come in
 * by waits on the downs of the foes standing on the page (game/mechanics.js `holds`); null where
 * nothing holds. */
function heldWays(G, stage, ends, plan, mechanics) {
  // (a scenario holds only the page whose beat `opens` it, and the page whose climax it is (its win): an optional fight
  // elsewhere holds nothing; a concept's `hold` every page that fights)
  const sk = stage.manifest.level?.sketch, segs = [].concat(stage.zone ?? []), beats = sk?.scenario?.beats ?? null;
  const holds = beats ? beats.some((b) => (b.opens || (b.kind === 'climax' && b.foes)) && segs.includes(b.at)) : sk?.concept?.hold === true;
  if (stage.section !== 'map' || !holds || !ends.zone) return null;
  const waysToo = beats ? beats.some((b) => b.opens && segs.includes(b.at)) : true;
  const count = foePlacements(G, stage.level, { ...ends, node: stage.node }).length;
  if (!count) return null;
  const inWay = ends.zone.in ?? null;
  const cameIn = (m) => { const w = plan.on.find((x) => x.id === m.exit); return !!(inWay && w && w.zone === inWay.to && w.side === inWay.side); };
  // (a climax page holds its win alone: its ways stay open, the fight is the goal's)
  const hold = { who: 'foe-*', count }, out = mechanics.map((m) => (m.kind === 'reach-exit' && !cameIn(m) && (waysToo || !m.exit) ? { ...m, holds: hold } : m));
  return Object.assign(out, { hold });
}

// a save point's way and its words: its exit's id on the game's exits, the event its yes raises, how far it stands from
// where the party comes in, its reach, and how far from it one who saved is set down again
export const SAVE_POINT = Object.freeze({ exit: 'save', event: 'save-here', aside: 3, reach: 2, back: 2.5, ask: 'Save your journey here?' });
function stageWays(stage, ends, plan, fus = undefined, factions = undefined, law = null, city = {}) {
  // (the open world's beats, unlocks.js: the flag that opens a thing, by its own word first, null for one open from the start)
  const gate = unlockGate(city.unlocks), opensOn = (...w) => { const f = gate(...w); return f ? { open: f } : {}; };
  // (a glyph map's ends carry its ways as a trail's do, level/grid-ends.js: a zone of a megaworld)
  // (a town's and a district's walk carries them too: its far end the way on, its start the way back, levels.js geotownEnds)
  if (stage.manifest.trail === undefined && !['map', 'geotown', 'geocity'].includes(stage.section)) throw new Error(`levels: a map world's stages are trails, glyph maps, towns or districts, whose ends and pockets carry its ways; '${stage.level}/${stage.node}' is a climb`);
  const side = ends.beats.filter((b) => b.beat === 'pocket').concat(ends.beats.filter((b) => b.beat === 'landmark'));
  const h = ends.heading, behind = [r3(ends.spawn[0] - 2.4 * Math.cos(h)), r3(ends.spawn[1] - 2.4 * Math.sin(h)), ends.spawn[2]];
  const toward = (p, q, d) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(1, d / L); return [r3(p[0] + (q[0] - p[0]) * t), r3(p[1] + (q[1] - p[1]) * t), r3(p[2] + (q[2] - p[2]) * t + 1)]; };
  // (a zone's gates, level/zones.js: each at its own border, never on a beat; the rest of its ways as any stage's)
  // (the gates that lead ON along the region's route first, the nearest first, then the ways back: the walk that proves
  // a zone page (game/game-audit.js: its first way out) takes the way on, never the gate it was entered by)
  const route = stage.manifest.level?.grid?.plan?.route ?? [], here = Math.max(-1, ...[].concat(stage.zone ?? []).map((z) => route.indexOf(z)));
  const ahead = (w) => route.indexOf(w.zone) > here;
  const gated0 = plan.on.filter((w) => w.zone !== undefined), on = plan.on.filter((w) => w.zone === undefined);
  const gated = [...gated0.filter(ahead).sort((x, y) => route.indexOf(x.zone) - route.indexOf(y.zone)), ...gated0.filter((w) => !ahead(w))];
  plan = { ...plan, on };
  const extra = [...plan.on.slice(1), ...plan.back.slice(1)];
  if (extra.length > side.length) throw new Error(`levels: '${stage.level}/${stage.node}' has ${extra.length + 2} ways out and room for ${side.length + 2} (its exit, its start, ${side.length} pocket or landmark beat${side.length === 1 ? '' : 's'}): link fewer levels to it`);
  const spot = new Map();
  if (plan.on[0]) spot.set(plan.on[0], { at: ends.exit, arrive: toward(ends.exit, ends.spawn, 4) });
  if (plan.back[0]) spot.set(plan.back[0], { at: behind, arrive: null });
  extra.forEach((w, j) => spot.set(w, { at: side[j].at, arrive: toward(side[j].at, ends.spawn, 3) }));
  for (const w of gated) {
    const z = ends.zone?.ways.find((x) => x.to === w.zone && x.side === w.side);
    if (!z) throw new Error(`levels: '${stage.level}/${stage.node}' has no gate on its ${w.side} side toward '${w.zone}' (its zone's ways: ${(ends.zone?.ways ?? []).map((x) => `${x.side} to ${x.to}`).join(', ') || 'none'})`);
    spot.set(w, { at: z.exit, arrive: [z.arrive[0], z.arrive[1], r3(z.arrive[2] + 1)] });
  }
  const mechanics = [], arrive = [];
  let quests = [], stoodGivers = [], encounter = null;
  for (const w of [...gated, ...plan.on, ...plan.back]) {
    const s = spot.get(w);
    mechanics.push({ kind: 'reach-exit', exit: w.id, at: s.at, radius: w === plan.back[0] ? 1.2 : 2.5, ...(ends.planar ? {} : { planar: false }), ...(w.needs ? { needs: w.needs } : {}) });
    if (s.arrive) arrive.push({ from: w.to, at: s.arrive });
  }
  // the keys found here, on a beat of their own: items into the bag, powers into `powers` (one row of pickups)
  const found = [...plan.keys.map((item) => ({ item, into: 'bag' })), ...(plan.powers ?? []).map((item) => ({ item, into: 'powers' }))];
  if (found.length) {
    const free = ends.beats.filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead' && !extra.some((_, j) => side[j] === b));
    const beat = free[Math.floor(free.length / 2)] ?? ends.beats[Math.floor(ends.beats.length / 2)];
    const at = (j) => [beat.at[0] + j * 1.5, beat.at[1], beat.at[2]];
    for (const into of ['bag', 'powers']) {
      const row = found.map((f, j) => ({ ...f, j })).filter((f) => f.into === into);
      if (row.length) mechanics.push({ kind: 'collect', into, pickups: row.map((f) => ({ item: f.item, at: at(f.j), radius: 1.6 })) });
    }
  }
  // the errands' legs (errand.js), each on a beat of its own, past the ways' and the keys'
  if (plan.errand?.length) {
    const free = ends.beats.filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead' && !extra.some((_, j) => side[j] === b));
    const taken = new Set([...extra.map((_, j) => side[j]), ...(found.length ? [free[Math.floor(free.length / 2)]] : [])]);
    const open = free.filter((b) => !taken.has(b)).map((b) => b.at);
    // (a stage with cars to get into, cars.js: a town's, a district's. Its errand is driven: its places stand apart
    // along its streets, from a third of the way to the far end and never side by side, each had from the kerb: a
    // car pulled up beside the walk is in reach)
    const driven = (ends.parked?.length ?? 0) > 0, need = plan.errand.filter((l) => l.kind === 'trade' || l.kind === 'deliver').length;
    // (its places: the stage's own, ends.places, a district's shops, where it has enough of them: each the one farthest
    // from the start and from every place already taken, so a job crosses the district; else along its walk, from a
    // third of the way to its far end)
    const named = new Map(), givers = [];
    let spots = open;
    if (driven && need > 0 && (ends.places?.length ?? 0) >= need) {
      const pool = ends.places.slice(), d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      // THE GIVERS: each job is TAKEN from someone, who stands before a shop a short drive from the start (the nearest
      // at least GIVER.off away, off each other), looking out from its door; coming to them takes the job
      const near = (p) => d2(p.at, ends.spawn), stood = [];
      // (one giver a CONTACT, errand.js `contact`: the jobs of one contact share them. The first is taken where they
      // stand; they are on the phone after, and each next job is offered by a call when the one before it is done)
      for (const J of plan.errand.filter((l) => l.kind === 'deliver')) {
        if (taskApps(J, fus).length) continue;   // (a phone app's task: no one stands for it)
        const who = J.contact ?? GIVER.contact, id = J.id ?? 'errand', had = givers.find((g) => g.contact === who);
        if (had) { had.jobs.push({ id, says: J.offer ?? GIVER.says, repeat: J.repeat === true }); continue; }
        const ok = (p) => stood.every((q) => d2(p.at, q) >= GIVER.apart);
        // (a short drive off: the nearest that far; where the district has none so far, the farthest it has; a contact met
        // `far`, errand.js `meet`, the farthest it has, across the district from the start)
        const farthest = () => pool.filter(ok).reduce((m, p) => (!m || near(p) > near(m) + 1e-9 ? p : m), null);
        const far = J.meet === 'far' ? [] : pool.filter((p) => near(p) >= GIVER.off && ok(p)), at = far.length ? far.reduce((m, p) => (near(p) < near(m) - 1e-9 ? p : m)) : farthest();
        if (!at) continue;
        pool.splice(pool.indexOf(at), 1); stood.push(at.at);
        givers.push({ id: `giver-${who}`, contact: who, at: at.at.slice(), heading: r3(Math.atan2(at.N[1], at.N[0])), place: at.card, jobs: [{ id, says: J.offer ?? GIVER.says, repeat: J.repeat === true }] });
      }
      // THE STOPS, in the order they are driven (each job: its giver, its pick-ups, its hand-in): every stop a drive
      // from the one before it (ERRAND_DRIVE.apart) and from the one after it where that one is fixed (a till, a
      // giver's door), each the place that keeps the nearest of those and of every stop already taken farthest, so a
      // job crosses the district, never a shop to the shop next door
      const tillsLeft = (ends.tills ?? []).map((t) => ({ ...t })), tillAt = (l) => { const k = l.shop ? tillsLeft.findIndex((t) => t.card === l.shop && !t.taken) : -1; if (k < 0) return null; tillsLeft[k].taken = true; return tillsLeft[k].at; };
      const homeOf = (l) => { if (l.kind !== 'deliver' || l.repeat === true) return null; const g = givers.find((x) => x.jobs.some((J) => J.id === (l.id ?? 'errand'))); return g ? g.at : null; };
      const legs0 = plan.errand.filter((l) => l.kind === 'trade' || l.kind === 'deliver'), fixed = legs0.map((l) => (l.kind === 'trade' ? tillAt(l) : homeOf(l)));
      const taken2 = [ends.spawn, ...stood];
      let prev = givers[0]?.at ?? ends.spawn;
      spots = [];
      legs0.forEach((l, k) => {
        const id = l.kind === 'trade' ? l.job : l.id ?? 'errand', g = givers.find((x) => x.jobs[0]?.id === id);
        if (g) prev = l.kind === 'trade' && legs0.findIndex((x) => (x.kind === 'trade' ? x.job : x.id ?? 'errand') === id) === k ? g.at : prev;
        // (a till's or a giver's door stands where it stands; a stop on a spot of its own is chosen)
        if (fixed[k] && l.kind === 'trade') { prev = fixed[k]; return; }
        const next = fixed[k + 1] ?? null;
        const score = (p) => Math.min(d2(p.at, prev) * ERRAND_DRIVE.weigh, next ? d2(p.at, next) * ERRAND_DRIVE.weigh : Infinity, ...taken2.map((q) => d2(p.at, q)));
        const best = pool.reduce((m, p) => (!m || score(p) > score(m) + 1e-9 ? p : m), null);
        pool.splice(pool.indexOf(best), 1); taken2.push(best.at); spots.push(best.at); named.set(best.at, best.card);
        prev = fixed[k] ?? best.at;
      });
    } else if (driven && need > 0 && open.length > need) {
      const along = Array.from({ length: need }, (_, k) => open[Math.min(open.length - 1, Math.round(open.length * ERRAND_DRIVE.from + ((open.length - 1 - open.length * ERRAND_DRIVE.from) * k) / Math.max(1, need - 1)))]).filter((p, k, arr) => arr.indexOf(p) === k);
      if (along.length >= need) spots = along;
    }
    const tills = ends.tills ?? [], laid = layErrand(plan.errand, spots, tills), placeOf = (l) => { const hit = spots.find((p) => named.has(p) && p[0] === l.at?.[0] && p[1] === l.at?.[1]); return l.till ? tills.find((t) => t.id === l.till)?.card : hit ? named.get(hit) : null; };
    // (each leg says where it is, `place`: the kind of shop it stands at or in, for the page's guide)
    // (and the flag it sets when it is done, `flag`: its job's step in the journal, city-guide.js jobQuests)
    const giverOf = new Map(givers.flatMap((g) => g.jobs.map((J) => [J.id, g])));
    // (the phone apps' tasks, errand.js `app`: taken on the phone, where the level is driven; never on foot alone, since
    // the givers are laid only there too)
    const appJobs = driven ? plan.errand.filter((l) => l.kind === 'deliver' && taskApps(l, fus).length) : [], appOf = new Map(appJobs.map((J) => [J.id ?? 'errand', taskApps(J, fus)]));
    const legs = laid.map((l) => {
      if (l.kind !== 'trade' && l.kind !== 'deliver') return l;
      const place = placeOf(l), id = l.kind === 'trade' ? l.job : l.id ?? 'errand', g = giverOf.get(id);
      // (a one-off is brought HOME: handed in where its giver stands, who pays; a standing job's is where it was laid)
      const home = l.kind === 'deliver' && g && l.repeat !== true;
      return { ...l, ...(home ? { at: g.at.slice(), home: true } : {}), ...(driven && !l.till ? { radius: ERRAND_DRIVE.reach } : {}), ...(home ? { place: g.place } : place ? { place } : {}),
        flag: l.kind === 'trade' ? `had-${l.item}` : `done-${id}`, ...(g || appOf.has(id) ? { after: `took-${id}` } : {}) };
    });
    // (each giver's offer: where its first job is taken, errand-mechanics.js lowerOffer; each job after it a call, on the
    // one before it done, lowerCall; a job's legs are had after it is taken)
    const offers = givers.flatMap((g) => g.jobs.map((J, k) => (k === 0
      ? { kind: 'offer', id: J.id, at: g.at.slice(), flag: `took-${J.id}`, says: J.says, radius: ERRAND_DRIVE.reach, place: g.place, contact: g.contact }
      : { kind: 'call', id: J.id, flag: `took-${J.id}`, on: `errand:done:${g.jobs[k - 1].id}`, from: contactName(g.contact), says: J.says, contact: g.contact })));
    // (a task is on each app its tags put it on, phone-ui.js taskApps; the first task of an app carries its subscribing)
    const subbed = new Set(), tasks = appJobs.map((J) => {
      const on = taskApps(J, fus), subs = on.filter((a) => !subbed.has(a)); subs.forEach((a) => subbed.add(a));
      return { kind: 'task', id: J.id ?? 'errand', app: on[0], flag: `took-${J.id ?? 'errand'}`, name: appTitle(on[0], fus), ...(on.length > 1 ? { apps: on } : {}), ...(J.tags ? { tags: J.tags } : {}), ...opensOn(J.id ?? 'errand', ...on),
        ...(subs.length === 1 && subs[0] === on[0] ? { subscribe: true } : subs.length ? { subscribe: subs.map((a) => ({ app: a, name: appTitle(a, fus) })) } : {}) };
    });
    offers.push(...tasks);
    // THE SHIFTS (jobsified.js): each a driving job taken on its app, by its mode. A collect or a route is driven in a
    // vehicle of its fleet from the depot nearest the start that keeps one (its vehicles cabs: cars.js levelCars
    // `roles`), round its stops or piles (places of the district's, each about a hop from the one before); a collect is
    // emptied at the district's dump (the depot where it has none), a route brought back to the depot. A haul's truck is
    // issued at the kerb by its yard (issuedOf; a cab after all others, cars.js levelCars `issue`) and driven to a
    // building site at least SHIFT.haul off (a far place where none is). A stage with no such depot, or no cars, or no
    // place to send it lays none of it (advised, never refused: the errand proof says it was not laid)
    const shiftAt = legs.map((l, k) => (l.kind === 'shift' ? k : -1)).filter((k) => k >= 0), unlaid = new Set(driven ? [] : shiftAt), atHq = [];
    if (shiftAt.length && driven) {
      const roles = [...new Set(shiftAt.map((k) => legs[k].vehicle).filter((w) => !issues(shiftOf(w)) && !shiftOf(w).foot))], d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const issue = issuedOf(ends, city.errands ?? [], stage.level), issuedIds = issuedCabs(ends, issue, { roles });
      // (nothing stood within a stop's reach of the dump: a pile in its yard would be emptied as it is taken)
      const used = [...givers.map((g) => g.at), ...legs.filter((l) => Array.isArray(l.at)).map((l) => l.at), ...(ends.dump ? [ends.dump.at] : [])];
      for (const k of shiftAt) {
        const L = legs[k], S = shiftOf(L.vehicle), yard = YARD_NAMES[S.yard];
        const task = () => {
          // (given at a faction's HQ, `given`: taken by checking in there, once its call has come, after the factions
          // are laid below; told by a call when the errand it waits on pays)
          if (S.given) { atHq.push({ L, S }); return; }
          const on = taskApps(L, fus).length ? taskApps(L, fus) : [JOBSIFIED], subs = on.filter((a) => !subbed.has(a)); subs.forEach((a) => subbed.add(a));
          offers.push({ kind: 'task', id: L.id, app: on[0], flag: `took-${L.id}`, name: appTitle(on[0], fus), ...(on.length > 1 ? { apps: on } : {}), ...(L.tags ? { tags: L.tags } : {}), ...opensOn(L.id, ...on),
            // (a job that asks for a licence, where the world's forger sells one: taken only with it)
            ...(paperOf(S) && city.shops?.forger ? { needs: { item: paperOf(S).item, name: paperOf(S).name } } : {}),
            ...(subs.length === 1 && subs[0] === on[0] ? { subscribe: true } : subs.length ? { subscribe: subs.map((a) => ({ app: a, name: appTitle(a, fus) })) } : {}) });
        };
        const base = { kind: 'shift', mode: S.mode,
          ...(city.services && ['garbage','bus','courier','heavy'].includes(L.vehicle) ? { service: L.vehicle } : {}), id: L.id, name: L.name ?? S.name, item: L.item, ...(L.reward ? { reward: L.reward } : {}), ...(L.repeat ? { repeat: true } : {}), after: `took-${L.id}`, done: S.done, ...(S.pitch ? { pitch: !city.shops?.forger && S.mode === 'desk' ? 'Placeholder Staffing needs cover at Synergetics Tower. Check in at the lobby.' :
          !city.shops?.forger && S.mode === 'mow' ? 'Parks needs an extra pair of hands. Pick up the mower at the park shed.' : S.pitch } : {}) };
        // A DESK: on foot, clocked in at the office tower's lobby door (geocity `office`, officeDoor), its shift the tower's
        // own page (temp-agency.js deskCast); a row's `door` another's (the movers' house, its truck issued at its yard)
        if (S.mode === 'desk') {
          const door = (ends.doors ?? []).find((x) => x.id === (S.door ?? 'office'));
          if (!door) { unlaid.add(k); continue; }
          used.push(door.at);
          // (its vehicle, where the row issues one: the movers' truck had at its yard and driven to the door)
          const js = issues(S) ? issue.map((x, j) => (x.id === L.id ? j : -1)).filter((j) => j >= 0) : [], I = js.length ? issue[js[0]] : null;
          legs[k] = { ...base, depot: door.at.slice(), radius: ERRAND_DRIVE.reach, vehicle: S.vehicle, yard: door.inside.name ?? yard, ...(S.says ? { says: { ...S.says } } : {}),
            ...(I ? { cabs: js.map((j) => issuedIds[j]), back: I.at.slice(), ...(I.place ? { place: I.place } : {}) } : {}) };
          task();
          continue;
        }
        // A DIG: its machine operated where a building site stages its excavator, its pile and its tipper beside it
        // (jobsified.js operatedOf; the machine a cab after every car, cars.js carsExtra `operate`)
        if (S.mode === 'dig') {
          const O = operatedOf(ends, city.errands ?? [], stage.level).find((x) => x.id === L.id);
          if (!O) { unlaid.add(k); continue; }
          used.push(O.at, O.pile.at, O.truck.at);
          legs[k] = { ...base, depot: O.at.slice(), radius: ERRAND_DRIVE.reach, cabs: [O.cab], vehicle: S.vehicle, yard: 'building site', site: O.site, machine: O.archetype, pile: O.pile, bed: O.bed, truck: O.truckCab, loads: S.loads };
          task();
          continue;
        }
        // ITS VEHICLE: issued at the kerb by its yard (a row with a fleet: a haul's truck, a route's bus), or one of the
        // depot's own nearest the start (a collect's garbage trucks)
        let from;
        if (issues(S)) {
          // (each vehicle it is issued, a heavy call's in turn: the first its own spot and words)
          const js = issue.map((x, j) => (x.id === L.id ? j : -1)).filter((j) => j >= 0);
          if (!js.length) { unlaid.add(k); continue; }
          const I = issue[js[0]];
          from = { at: I.at, cabs: js.map((j) => issuedIds[j]), depot: { depot: I.at.slice(), radius: ERRAND_DRIVE.reach }, vehicle: I.word, ...(I.place ? { place: I.place } : {}), back: I.at.slice(), issued: js.map((j) => ({ ...issue[j], cab: issuedIds[j] })) };
        } else {
          const found = depotCabs(ends, L.vehicle, { roles });
          if (!found.length) { unlaid.add(k); continue; }
          const { depot: D, ids } = found.reduce((m, x) => (d2(x.depot.at, ends.spawn) < d2(m.depot.at, ends.spawn) - 1e-9 ? x : m));
          from = { at: D.at, cabs: ids, depot: { depot: D.at.slice(), radius: r3(Math.max(SHIFT.reach, D.radius)), ...(D.half ? { half: D.half.map((h) => r3(Math.max(SHIFT.reach, h))) } : {}) }, vehicle: S.vehicle };
        }
        const who = { ...base, ...from.depot, cabs: from.cabs, vehicle: from.vehicle, yard: yard ?? 'yard', ...(from.place ? { place: from.place } : {}) };
        if (S.mode === 'mow') {
          // (a round on its park's own lawn: its mower in the shed, its cells of long grass, jobsified.js lawnOf; got
          // off, the mower goes back in the shed)
          const lawn = lawnOf(ends);
          if (!lawn || lawn.cells.length < 8) { unlaid.add(k); continue; }
          used.push(lawn.spot.at);
          legs[k] = { ...who, yard: 'park', stops: lawn.cells.map((q) => ({ at: q.at, half: q.half })), shed: lawn.shed, back: from.back, time: MOW_ROUND.time, goal: MOW_ROUND.goal };
          task();
          continue;
        }
        if (S.mode === 'sweep') {
          // (its litter: along the streets nearest its yard, jobsified.js sweepRoute)
          const D = (ends.depots ?? []).find((x) => x.yard === S.yard), heaps = sweepRoute(ends, D ? D.at : from.at);
          if (heaps.length < 4) { unlaid.add(k); continue; }
          legs[k] = { ...who, stops: heaps.map((q) => ({ at: q.at, radius: SWEEP.reach })) };
          task();
          continue;
        }
        if (S.mode === 'haul') {
          // (its sites: the building sites past SHIFT.haul, farthest first, a call each in turn; else far places)
          const far = (q) => d2(q.at, from.at), sites = (ends.lots ?? []).filter((q) => q.kind === 'construction' && far(q) >= SHIFT.haul).sort((a, b) => far(b) - far(a) || a.id.localeCompare(b.id));
          const places = sites.length ? [] : (ends.places ?? []).filter((q) => far(q) >= SHIFT.haul && used.every((u) => d2(q.at, u) >= SHIFT.apart)).sort((a, b) => far(b) - far(a) || a.at[0] - b.at[0]).slice(0, from.issued.length);
          if (!sites.length && !places.length) { unlaid.add(k); continue; }
          const siteOf = (j) => { if (sites.length) { const lot = sites[j % sites.length]; return { at: lot.at.slice(), ...(base.service && lot.frame ? { frame: lot.frame } : {}), half: [r3((lot.rect[2] - lot.rect[0]) / 2 + SHIFT.site), r3((lot.rect[3] - lot.rect[1]) / 2 + SHIFT.site)], to: S.to }; } const q = places[j % places.length]; return { at: q.at.slice(), radius: ERRAND_DRIVE.reach, place: q.card }; };
          const calls = from.issued.map((I, j) => ({ cab: I.cab, site: siteOf(j), back: I.at.slice(), vehicle: I.word, ...(I.place ? { place: I.place } : {}) }));
          used.push(...calls.flatMap((c) => [c.back, c.site.at]));
          legs[k] = { ...who, site: calls[0].site, back: from.back, ...(calls.length > 1 ? { calls } : {}) };
          task();
          continue;
        }
        // ITS STOPS (a route's, in order) OR PILES (a collect's): places of the district's, each about a hop from the one
        // before, apart from the rest
        const stops = [];
        let prev = from.at;
        for (let j = 0; j < L.stops; j++) {
          const free = (ends.places ?? []).filter((q) => d2(q.at, from.at) >= SHIFT.apart && used.every((u) => d2(q.at, u) >= SHIFT.apart) && stops.every((u) => d2(q.at, u.at) >= SHIFT.apart));
          if (!free.length) break;
          const q = free.reduce((m, x) => (Math.abs(d2(x.at, prev) - SHIFT.hop) < Math.abs(d2(m.at, prev) - SHIFT.hop) - 1e-9 ? x : m));
          // (a route's stop: how many wait there, the row's few to many by the stop's own number)
          // (a drop-off's last stop: nobody waits there, its riders only get off; a round of none, a fire's or a parcel's)
          const riders = S.riders ? (S.dropoff && j === L.stops - 1 ? 0 : S.riders[0] + (((j + 1) * 7 + L.id.length * 3) % (S.riders[1] - S.riders[0] + 1))) : null;
          stops.push({ at: q.at.slice(), radius: ERRAND_DRIVE.reach, place: q.card, ...(riders || (riders === 0 && (S.dropoff || S.riders[1] === 0)) ? { riders } : {}), ...(S.mode === 'route' ? { N: q.N.slice() } : {}) });
          prev = q.at;
        }
        if (stops.length < (S.mode === 'collect' ? S.load : 2)) { unlaid.add(k); continue; }
        used.push(from.at, ...stops.map((q) => q.at));
        legs[k] = { ...who, stops, stop: S.stop, ...(S.hold ? { hold: S.hold } : {}),
          ...(S.mode === 'collect' ? { load: S.load, ...(ends.dump && S.unload !== 'yard' ? { unload: { at: ends.dump.at.slice(), half: ends.dump.half.slice() } } : {}) } : {}),
          // (what stands at its stops and the words it is said in: jobsified.js `marker`, `says`)
          ...(S.marker ? { marker: S.marker } : {}), ...(S.says ? { says: { ...S.says } } : {}) };
        task();
      }
    }
    for (const k of [...unlaid].sort((a, b) => b - a)) legs.splice(k, 1);
    if (city.services) connectShops(legs);
    // THE FACTIONS (factions.js): each on its turf, a part of the district its shops stand in. Its contact stands at a
    // shop on its turf, and coming to them is joining it (lowerJoin: one faction at a time). Its board's postings are
    // acts (lowerAct), each with the zone it is done in: its target's turf, a rival's when it names one.
    if (driven && factions?.length && (ends.places?.length ?? 0) > 0) {
      const P = ends.places, box = [Math.min(...P.map((p) => p.at[0])), Math.min(...P.map((p) => p.at[1])), Math.max(...P.map((p) => p.at[0])), Math.max(...P.map((p) => p.at[1]))];
      const key = (p) => `${p.at[0]},${p.at[1]}`, used = new Set([...givers.map((g) => `${g.at[0]},${g.at[1]}`), ...legs.filter((l) => l.at).map((l) => `${l.at[0]},${l.at[1]}`)]);
      const inside = (r) => (p) => p.at[0] >= r[0] && p.at[0] <= r[2] && p.at[1] >= r[1] && p.at[1] <= r[3];
      const nearest = (c, ok) => P.filter(ok).reduce((m, p) => (!m || Math.hypot(p.at[0] - c[0], p.at[1] - c[1]) < Math.hypot(m.at[0] - c[0], m.at[1] - c[1]) - 1e-9 ? p : m), null);
      for (const F of factions) {
        const r = turfRect(F, box), c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], free = (p) => !used.has(key(p));
        const at = nearest(c, (p) => free(p) && inside(r)(p)) ?? nearest(c, free);
        if (!at) continue;
        used.add(key(at));
        givers.push({ id: `giver-${F.id}`, contact: F.id, faction: F.id, at: at.at.slice(), heading: r3(Math.atan2(at.N[1], at.N[0])), place: at.card, jobs: [] });
        // (opened by the level's first job done, a contact's or an app's: a side is offered to someone who has worked, and
        // taken only by the player's say: errand-mechanics.js lowerJoin)
        const first = givers[0]?.jobs[0]?.id ?? appJobs[0]?.id ?? null;
        // (a faction a beat opens, unlocks.js: its contact opened by that beat's call instead)
        offers.push({ kind: 'join', faction: F.id, at: at.at.slice(), radius: ERRAND_DRIVE.reach, name: F.name, says: F.says, ...(gate(F.id) ? { after: gate(F.id) } : first ? { after: `done-${first}` } : {}), others: factions.filter((o) => o.id !== F.id).map((o) => o.id), colour: F.colour, turf: r, place: at.card });
      }
      // (the acts after every contact stands: an act's place is never where someone stands, and clear of them)
      for (const F of factions) {
        const r = turfRect(F, box), free = (p) => !used.has(key(p)) && givers.every((g) => Math.hypot(g.at[0] - p.at[0], g.at[1] - p.at[1]) > ENCOUNTER.clear);
        if (!givers.some((g) => g.faction === F.id)) continue;
        for (const Pn of F.board) {
          const tr = Pn.act.on ? turfRect(factions.find((o) => o.id === Pn.act.on), box) : r, tc = [(tr[0] + tr[2]) / 2, (tr[1] + tr[3]) / 2], spot = nearest(tc, (p) => free(p) && inside(tr)(p)) ?? nearest(tc, free) ?? nearest(tc, () => true);
          // (a posting that is a FIGHT, factions.js `act.fight`: the crew of the faction it is done on stood out on the
          // street before its place, in a row along the fronts, facing out; one a level for now)
          let fight = null;
          if (Pn.act.fight && !encounter) {
            const T = factions.find((o) => o.id === Pn.act.on), nn = Math.hypot(spot.N[0], spot.N[1]) || 1, N = [spot.N[0] / nn, spot.N[1] / nn], along = [-N[1], N[0]], n = Pn.act.fight.crowd;
            const mid = [spot.at[0] + N[0] * ENCOUNTER.out, spot.at[1] + N[1] * ENCOUNTER.out], home = givers.find((g) => g.faction === F.id);
            const foes = Array.from({ length: n }, (_, k) => { const o = (k - (n - 1) / 2) * ENCOUNTER.apart; return { id: `foe-${T.crew}-${Pn.id}-${k + 1}`, at: [r3(mid[0] + along[0] * o), r3(mid[1] + along[1] * o), r3(spot.at[2])], heading: r3(Math.atan2(N[1], N[0])) }; });
            encounter = { id: Pn.id, eid: T.crew, foes };
            // (lost when the player is wasted: the street's own health, VITALS below)
            fight = { foes: foes.map((f) => f.id), at: [r3(mid[0]), r3(mid[1]), r3(spot.at[2])], radius: ENCOUNTER.reach, ...(home ? { back: home.at.slice() } : {}), wasted: 'wasted' };
          }
          offers.push({ kind: 'act', id: Pn.id, faction: F.id, verb: Pn.act.verb, ...(Pn.act.target ? { target: Pn.act.target } : {}), flag: `took-${Pn.id}`, done: `done-${Pn.id}`, at: spot.at.slice(), radius: r3(Math.max(ERRAND_DRIVE.reach, Math.min(tr[2] - tr[0], tr[3] - tr[1]) / 2)),
            ...(Pn.reward.length ? { reward: Pn.reward } : {}), standing: Pn.standing, rank: Pn.rank, name: F.name, title: Pn.name, line: actLine(Pn, factions), ...(Pn.says ? { says: Pn.says } : {}), ...(fight ? { fight } : {}) });
        }
      }
    }
    // THE HQ'S ORDERS (a shift `given` at a faction's HQ, jobsified.js: the Dockers' delivery orders): its call, on the
    // errand it waits on paid (the foreman's), and its check-in where the faction's contact stands, open once the call
    // has come; a faction not laid here, its task on the app as any shift's
    for (const { L, S } of atHq) {
      const hq = offers.find((o) => o.kind === 'join' && o.faction === S.given), told = `told-${L.id}`, story = S.story ?? {};
      if (L.waits) offers.push({ kind: 'call', id: L.id, flag: told, on: `errand:done:${L.waits}`, from: story.from ?? 'Foreman', says: story.says ?? 'There is work for you.' });
      if (hq) offers.push({ kind: 'offer', id: L.id, at: hq.at.slice(), flag: `took-${L.id}`, ...(L.waits ? { after: told } : {}), says: story.hq ?? `${hq.name ?? S.given}: orders come to your phone.`, radius: ERRAND_DRIVE.reach, place: hq.place, hq: S.given, name: hq.name ?? S.given });
      else offers.push({ kind: 'task', id: L.id, app: JOBSIFIED, flag: `took-${L.id}`, name: appTitle(JOBSIFIED, fus), ...(subbed.has(JOBSIFIED) ? {} : { subscribe: true }) });
    }
    // (the legs before the offers: a hand-in where its giver stands is not tried on the step that takes the job)
    mechanics.push(...legs, ...offers);
    // (each job told as a STORY MISSION, errand.js `mission`: started as it is taken, its heat as its goods are had,
    // failed and started again; game/mission-mechanics.js)
    for (const E of city.errands ?? []) {
      if (!E.mission || !legs.some((l) => l.id === E.id || l.job === E.id)) continue;
      mechanics.push({ kind: 'mission', id: E.id, flag: `took-${E.id}`, ...(E.name ? { name: E.name } : {}), ...(E.mission.time ? { time: E.mission.time } : {}),
        ...(E.mission.heat ? { heat: E.mission.heat, hot: `had-${E.roots[0]}` } : {}), ...(E.mission.final ? { final: true } : {}) });
    }
    quests = jobQuests([...offers, ...legs]);
    stoodGivers = givers;
  }
  // THE LAW (law.js): a driven city a world's law watches. Its police stand asleep at the start, out of sight (policeCast),
  // each with the posts it may be set down on (its walk's, its shops' fronts); the wanted level brings them star by star
  // (game/law-mechanics.js lowerWanted), a street fight started raising one too
  let police = null;
  if (law && cityStage(stage) && (ends.parked?.length ?? 0) > 0) {
    const ids = Array.from({ length: policeCount(law) }, (_, k) => `police-${k + 1}`);
    // (its cars: one a star while the law has them, kept to the district's streets, set down at their junctions)
    const roads = ends.roads ?? [], nc = roads.length >= 2 ? policeCars(law) : 0, cars = Array.from({ length: nc }, (_, k) => `police-car-${k + 1}`);
    police = { eid: law.police, ids, at: ends.spawn.slice(), heading: ends.heading, posts: lawPosts(ends), ...(law.armed ? { armed: { from: law.armed, per: law.per, eid: law.armedId } } : {}), ...(nc ? { cars: { ids: cars, roads, posts: roadPosts(roads, ends) } } : {}), ...(law.drivers ? { drivers: { eid: law.drivers.id, flee: law.drivers.flee, fight: law.drivers.fight } } : {}) };
    mechanics.push({ kind: 'wanted', police: ids, ...(nc ? { cars } : {}), per: law.per, stars: law.stars, calm: law.calm, busted: law.busted, ...(law.bag && law.fine ? { fine: law.fine } : {}), back: ends.spawn.slice(), ...(encounter ? { mayhem: [`encounter:${encounter.id}`] } : {}) });
  }
  // THE CITY'S SHOPS (shops.js, game/shop-mechanics.js), on a driven city with a bag to pay from: the gun shop at a shop
  // front a short walk off that no one stands at and no job sends the player to; the respray at a street's junction a
  // drive off, clear of the cars parked there
  // THE CITY'S HIDDEN STARS (hidden-stars.js, a world's `hidden`): tucked in its out-of-the-way places, far apart, each
  // picked up into the bag where it stands; nothing won by them
  if (city.hidden && cityStage(stage)) {
    const spots = hiddenSpots(ends, city.hidden, (city.seed ?? 1) * 7919 + (stage.index ?? 0));
    if (spots.length) mechanics.push({ kind: 'collect', into: 'bag', pickups: spots.map((q) => ({ item: city.hidden.item, at: q.at.slice(), radius: HIDDEN_PICK })) });
  }
  // THE MUNICIPAL OFFICE'S REQUESTS (municipal.js), before the shops (the forger deals in the papers its tasks ask for):
  // each placed where it is fixed, its material at the works yard, City
  // Hall's door where its work order is made; taken on the 311 app, asking for a city worker's ID where the forger deals
  // in papers; a request the district has no place for left out
  if (city.municipal && cityStage(stage)) {
    const hall = (ends.doors ?? []).find((x) => x.id === 'cityhall');
    requestSites(ends, city.municipal.requests).forEach((S, k) => {
      const Q = city.municipal.requests.find((r) => r.id === S.id), K = REQUEST_KINDS[Q.kind];
      mechanics.push({ kind: 'request', id: Q.id, job: Q.kind, name: K.thing, title: K.name, from: Q.from, says: Q.says.replace('{where}', S.where), thanks: K.thanks, where: S.where, done: K.done, spots: S.spots, yard: S.yard,
        material: { ...K.material }, order: { ...MUNICIPAL.order }, reward: [{ item: 'coin', n: Q.reward }], after: `took-${Q.id}`, fix: { hold: { ...K.hold }, tap: { ...K.tap } }, ...(hall ? { hall: hall.at.slice() } : {}) });
      mechanics.push({ kind: 'task', id: Q.id, app: MUNICIPAL.app, flag: `took-${Q.id}`, name: MUNICIPAL.appName, ...(k === 0 ? { subscribe: true } : {}), ...opensOn(Q.id, MUNICIPAL.app), ...(city.shops?.forger ? { needs: { item: PAPERS[MUNICIPAL.papers].item, name: PAPERS[MUNICIPAL.papers].name } } : {}) });
    });
  }
  if (city.shops && city.bag && cityStage(stage) && (ends.parked?.length ?? 0) > 0) {
    const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), taken = mechanics.filter((m) => Array.isArray(m.at)).map((m) => m.at);
    const pick = (list, lo) => list.filter((q) => d2(q, ends.spawn) >= lo).sort((a, b) => d2(a, ends.spawn) - d2(b, ends.spawn) || a[0] - b[0] || a[1] - b[1])[0] ?? null;
    if (city.shops.guns) {
      const at = pick((ends.places ?? []).map((q) => q.at).filter((q) => taken.every((t) => d2(t, q) > SHOP_AT.apart)), SHOP_AT.guns);
      if (at) mechanics.push({ kind: 'gunshop', at: at.slice(), price: city.shops.guns.price, rounds: city.shops.guns.rounds, ...opensOn('guns') });
    }
    // (the forger, shops.js: a shop front a drive off, no one standing at it and no job sending the player there, its
    // papers a licence a driving job may ask for, PAPERS)
    if (city.shops.forger) {
      const near = mechanics.filter((m) => Array.isArray(m.at)).map((m) => m.at), at = pick((ends.places ?? []).map((q) => q.at).filter((q) => near.every((t) => d2(t, q) > SHOP_AT.apart)), SHOP_AT.forger);
      // (where a job asks for papers other than the licence, an office badge: every paper the level's jobs ask for, each
      // job's paper the one it sells to whoever that job turned away, shop-mechanics.js lowerForgerPapers)
      const asked = mechanics.filter((m) => m.kind === 'task' && m.needs), kinds = Object.keys(PAPERS).filter((k) => asked.some((m) => m.needs.item === PAPERS[k].item));
      const several = kinds.some((k) => k !== 'licence');
      const paper = (k) => ({ item: PAPERS[k].item, name: PAPERS[k].name, price: k === 'licence' ? city.shops.forger.price : PAPERS[k].price, ...(PAPERS[k].says ? { says: PAPERS[k].says } : {}) });
      if (at && several) mechanics.push({ kind: 'forger', at: at.slice(), papers: kinds.map(paper), asks: Object.fromEntries(asked.map((m) => [m.id, kinds.findIndex((k) => PAPERS[k].item === m.needs.item)])), ...opensOn('forger') });
      else if (at) mechanics.push({ kind: 'forger', at: at.slice(), price: city.shops.forger.price, item: FORGED.item, name: FORGED.name, ...opensOn('forger') });
    }
    if (city.shops.respray) {
      const parked = ends.parked ?? [], at = pick(roadPosts(ends.roads ?? [], ends).filter((q) => parked.every((c) => d2(c.at, q) > SHOP_AT.clear) && taken.every((t) => d2(t, q) > SHOP_AT.apart)), SHOP_AT.respray);
      if (at) mechanics.push({ kind: 'respray', at: at.slice(), price: city.shops.respray.price, ...opensOn('respray') });
    }
  }
  // THE OPEN WORLD'S BEATS (unlocks.js): each a call as its errand pays, its words said, its flag what the things it opens
  // wait on (the phone's apps and tasks, the map's marks: phone-ui.js, city-map.js); laid where its errand is
  for (const B of city.unlocks ?? []) {
    if (!mechanics.some((m) => m.id === B.after && ['offer', 'call', 'task', 'shift', 'deliver'].includes(m.kind))) continue;
    mechanics.push({ kind: 'call', id: B.flag, flag: B.flag, on: `errand:done:${B.after}`, ...(B.from ? { from: B.from } : {}), ...(B.says ? { says: B.says, ttl: UNLOCK_SAY } : {}), opens: B.open.slice() });
  }
  // THE STREET'S HEALTH (game/vitals-mechanics.js): a driven city where something can hurt the player (its law, a
  // faction's fight): blows cost it, quiet mends it, and at none the player is wasted, billed and set down at the start
  if (cityStage(stage) && (ends.parked?.length ?? 0) > 0 && (police || encounter)) mechanics.push({ kind: 'vitals', ...VITALS_CITY, ...(city.bag ? { bill: VITALS_BILL } : {}), back: ends.spawn.slice() });
  const save = cityStage(stage) && (ends.parked?.length ?? 0) > 0 && (stoodGivers.length || mechanics.some((m) => m.kind === 'task' || m.kind === 'join')) ? CITY_SAVE : null;
  // THE SAVE POINT (a megaworld's saves): beside where the party comes in, a press there asks, and yes steps out by a
  // way to this same map (the store written as at any crossing), arriving a step from it
  let savePoint = null;
  if (plan.savePoint) {
    const h2 = h + Math.PI / 2, at = [r3(ends.spawn[0] + SAVE_POINT.aside * Math.cos(h2)), r3(ends.spawn[1] + SAVE_POINT.aside * Math.sin(h2)), ends.spawn[2]];
    mechanics.push({ kind: 'reach-exit', exit: SAVE_POINT.exit, by: SAVE_POINT.event, at });
    arrive.push({ from: plan.savePoint, at: toward(at, ends.spawn, SAVE_POINT.back) });
    savePoint = { at, play: { cues: [{ id: 'save-point', when: { use: { at: [at[0], at[1]], r: SAVE_POINT.reach }, prompt: 'Save' }, then: { open: 'save-point' } }],
      menus: [{ id: 'save-point', kind: 'confirm', ask: SAVE_POINT.ask, yes: [{ emit: SAVE_POINT.event }] }] } };
  }
  return { mechanics, arrive, exits: [...plan.on, ...plan.back].map((w) => ({ id: w.id, to: w.to, ...(w.gate ? { gate: w.gate } : {}) })), ...(quests.length ? { quests } : {}), ...(stoodGivers.length ? { givers: stoodGivers } : {}), ...(encounter ? { encounter } : {}), ...(police ? { police } : {}), ...(save ? { save } : {}), ...(savePoint ? { savePoint } : {}) };
}

// A PLAYED CITY'S SAVE (scene/channels/game.js `save`): the bus vars that hold its progress (the jobs' and factions'
// flags, the bag, standing, a faction's contact opened, a one-off handed in, a mission passed), and the moments it is
// kept (a job taken or done, a mission passed, a side joined, an app subscribed, a gun's rounds bought, a respray)
const CITY_SAVE = Object.freeze({ vars: Object.freeze(['flag-', 'held:bag:', 'standing-', 'join-open-', 'delivered-', 'mission-done-']), on: Object.freeze(['flag:took-', 'errand:done:', 'mission-passed:', 'join:', 'app:sub:', 'act:', 'gunshop:bought', 'respray:done']) });
// where a city's shops stand (m): the gun shop at least this far from the start, the respray this far; apart from any
// place a job uses, and the respray clear of a parked car
const SHOP_AT = Object.freeze({ guns: 60, respray: 90, forger: 140, apart: 20, clear: 9 });
// the street's health in a played city (game/vitals-mechanics.js): a blow's cost, the mending, and the hospital's bill
const VITALS_CITY = Object.freeze({ hp: 100, hit: 10, mend: 3, after: 5 }), VITALS_BILL = 25;

// WHERE A POLICE CAR MAY BE SET DOWN: the junctions of the district's streets, on the ground there; at the most
// POLICE_POSTS.most of them, taken evenly
// (a street's run stops at the kerb of the street it meets: they join within this much of its end, m)
const ROAD_JOIN = 14;
function roadPosts(roads, ends) {
  const g = ends.ground ?? (() => null), out = [];
  for (const x of roads) for (const y of roads) {
    if (x[0] !== 1 || y[0] !== 0 || y[1] < x[2] - ROAD_JOIN || y[1] > x[3] + ROAD_JOIN || x[1] < y[2] - ROAD_JOIN || x[1] > y[3] + ROAD_JOIN) continue;
    const z = g(x[1], y[1]);
    if (z !== null && z !== undefined) out.push([x[1], y[1], z]);
  }
  const pick = out.length <= POLICE_POSTS.cars ? out : Array.from({ length: POLICE_POSTS.cars }, (_, k) => out[Math.floor((k * out.length) / POLICE_POSTS.cars)]);
  return pick.map((p) => p.map((v) => Math.round(v * 10) / 10));
}

// WHERE THE POLICE MAY BE SET DOWN (the cast's spawn `near`): along the walk the district lays, every POLICE_POSTS.step m,
// and before its shops' fronts; at the most POLICE_POSTS.most of them, taken evenly
const POLICE_POSTS = Object.freeze({ step: 20, most: 32, cars: 48 });
function lawPosts(ends) {
  const out = [], via = ends.via ?? [], g = ends.ground ?? (() => null);
  let last = null;
  for (const p of via) if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= POLICE_POSTS.step) { last = p; const z = g(p[0], p[1]); out.push([p[0], p[1], z ?? ends.spawn[2]]); }
  for (const P of ends.places ?? []) out.push(P.at.slice());
  const pick = out.length <= POLICE_POSTS.most ? out : Array.from({ length: POLICE_POSTS.most }, (_, k) => out[Math.floor((k * out.length) / POLICE_POSTS.most)]);
  return pick.map((p) => p.map((v) => Math.round(v * 10) / 10));
}

/**
 * The game's store, from the book: the hero (a character slice, started at the systems' base numbers), the gear (an
 * inventory slice, when the table has a filled class), the campaign (a progression slice: each level unlocks the next).
 * `book` is resolveBook's.
 */
export function gameStore(world, book) {
  const G = laidBattles(readGameworld(world)), S = book?.mechanics?.play.stats;
  const stats = S ? Object.fromEntries(S.stats.filter((x) => Number.isFinite(x.base ?? x.value)).map((x) => [x.id, x.base ?? x.value])) : {};
  const slices = [{ name: 'hero', kind: 'character', ...(Object.keys(stats).length ? { init: { stats } } : {}) }];
  if (resolveEquipment(G).rows.some((r) => r.build)) slices.push({ name: 'gear', kind: 'inventory' });
  slices.push({ name: 'campaign', kind: 'progression' });
  // a map world whose doors are keyed carries the items in a bag and the hero's powers in `powers`
  const pk = new Set(powerKeys(G).map((p) => p.id));
  if (G.topology === 'interconnected' && G.links.some((l) => l.key && !pk.has(l.key))) slices.push({ name: 'bag', kind: 'inventory' });
  // a world with errands carries what they fetch in the bag (errand.js)
  else if (G.errands?.length || G.hidden) slices.push({ name: 'bag', kind: 'inventory' });
  else if (G.levels[G.ids[0]]?.goal?.deliver) slices.push({ name: 'bag', kind: 'inventory', init: { items: { parcel: Object.keys(G.levels[G.ids[0]].goal.deliver.stops).length } } });
  // a level whose goal collects picks up into the bag (its own goal: quick.js levelGoalMechanics)
  else if (G.ids.some((id) => G.levels[id].goal?.collect)) slices.push({ name: 'bag', kind: 'inventory' });
  // a sketched map whose scenario finds things picks them up into the bag (level/map-sketch.js scenario `find`)
  else if (G.ids.some((id) => (G.levels[id].glyphs?.sketch?.scenario?.beats ?? []).some((b) => b.item))) slices.push({ name: 'bag', kind: 'inventory' });
  if (pk.size) slices.push({ name: 'powers', kind: 'inventory' });
  if (G.campaign?.worlds.some(w => w.ability)) slices.push({ name: 'campaign-rewards', kind: 'inventory' });
  // the world's scenes read and set flags: a story slice carries them from level to level
  // (and the party's flags the run lays when the book gives none, casting.js laidJoins: a member joining on its level
  // carries the story slice, so the store declares it)
  if (storyCarried(G) || storyCarried(laidCasting(laidJoins(G).G))) slices.push({ name: STORY_SLICE, kind: 'flags' });
  // a world with frame levels: the build its hangar keeps (assault-frame/hangar.js), every frame level standing it
  if (G.ids.some((id) => G.levels[id].airspace?.frame)) slices.push({ name: HANGAR_SLICE, kind: 'flags' });
  // (and, a world whose frame is fitted in a garage, the parts it has won: an inventory)
  if (G.ids.some((id) => G.levels[id].airspace?.frame?.garage)) slices.push({ name: PARTS_SLICE, kind: 'inventory' });
  // (and a world whose operations pay, or whose garage has a shop, the player's money: an inventory, its dollars a count)
  if (G.ids.some((id) => G.levels[id].goal?.operation?.pay || G.levels[id].airspace?.frame?.shop)) slices.push({ name: WALLET_SLICE, kind: 'inventory' });
  // a megaworld's current map (game/play-shell.js atlas): where the player is and where they have been
  if (G.megaworld) slices.push({ name: ATLAS_SLICE, kind: 'flags' });
  // the player's pins on a world map's own map (game/mechanics.js `pins`): every region's, carried page to page
  if (mapsPinned(G)) slices.push({ name: PINS_SLICE, kind: 'flags' });
  // the world remembers what broke (a game that lets things break): each level keeps its breaks here
  if (book?.mechanics?.destruction && book.mechanics.destruction !== 'none') slices.push({ name: AFTERMATH_SLICE, kind: 'flags' });
  // a castle cut into segments on a map (metroidvania/castle.js segmentsOf): what the hero gains goes on with her
  if ((G.topology === 'interconnected' || G.megaworld) && G.ids.some((id) => G.levels[id].segment !== undefined)) slices.push({ name: JOURNEY_SLICE, kind: 'flags' });
  // party battles (battles.js): the party, its levels, classes and skills, carried from level to level
  if (G.battles) {
    slices.push({ name: PARTY_SLICE, kind: 'party', init: { roster: battleRoster(G) } });
    // (and the treasure its stages keep: what each chest still holds, chests.js)
    if (chestsPer(G)) slices.push({ name: CHEST_SLICE, kind: 'flags' });
    // and its bag: items, the gear not worn, gold (a keyed map's bag is the same slice, its keys beside them)
    const bag = slices.findIndex((x) => x.name === BAG_SLICE), init = { items: { ...BAG_START } };
    if (bag < 0) slices.push({ name: BAG_SLICE, kind: 'inventory', init }); else slices[bag] = { ...slices[bag], init };
  }
  // a genre hero's items (inventory.js): its bag carried from level to level, holding what a new game starts with
  if (bagStart(G)) { const bag = slices.findIndex((x) => x.name === BAG_SLICE), init = { items: bagStart(G) }; if (bag < 0) slices.push({ name: BAG_SLICE, kind: 'inventory', init }); else slices[bag] = { ...slices[bag], init: { ...(slices[bag].init ?? {}), items: { ...(slices[bag].init?.items ?? {}), ...bagStart(G) } } }; }
  // the minigames' winnings (minigames.js): gold in a bag carried from level to level
  if (G.minigames && !slices.some((x) => x.name === BAG_SLICE)) slices.push({ name: BAG_SLICE, kind: 'inventory' });
  return { slices };
}

/** A stage's title: its level's and its node's, or its own `label` (a level played as one strip: its level's name). */
export const stageTitle = (s) => s.label ?? `${s.level} · ${s.node}`;

/** The create_game `levels` list: the stages' level refs in walking order, each after the first unlocked by the one
 * before it (`refs` in the order of gameStages). */
export function gameLevels(stages, refs, plan = null) {
  // a map world (`plan`: mapPlan's): no chain of gates; each level lists its exits, and the first level is where it starts
  if (plan) {
    return stages.map((s, i) => {
      // a city's segment leaves by its portals too, each named for the neighbour it leads to
      const portals = s.section === 'city' ? s.city.neighbours.map((id) => ({ id, to: refs[stages.findIndex((x) => x.level === s.level && x.node === id)] })).filter((x) => x.to) : [];
      const exits = [...plan[i].on, ...plan[i].back].map((w) => ({ id: w.id, to: w.to, ...(w.gate ? { gate: w.gate } : {}), ...(w.crossing ? { crossing: { ...w.crossing } } : {}) })).concat(portals, plan[i].savePoint ? [{ id: SAVE_POINT.exit, to: plan[i].savePoint }] : []);
      return { ref: refs[i], title: stageTitle(s), ...(exits.length ? { exits } : {}) };
    });
  }
  // an inside is entered by its door, never gated; the walk's stages unlock each other in order, skipping insides
  const prev = (i) => { for (let j = i - 1; j >= 0; j--) if (stages[j].section !== 'interior') return j; return -1; };
  return stages.map((s, i) => ({ ref: refs[i], title: stageTitle(s), ...(s.section !== 'interior' && prev(i) >= 0 ? { gate: { completed: refs[prev(i)] } } : {}) }));
}

/** A nature or jungle stage's palette data (color-theorist/recolour.js reads it), from the world's palette spec; null
 * for any other kit, or no palette. */
function paintedPalette(manifest, spec) {
  if (!spec || !manifest?.kit || !['nature', 'jungle'].includes(stageKit(manifest.kit)?.shell)) return null;
  const K = solvePalette(spec === 'auto' ? {} : spec);
  return { from: K.spec, ...natureColours(K) };
}

/**
 * A building's rooms in the world's palette (color-theorist): a room kit that takes an art direction is given one,
 * rolled from a seed the palette and the stage decide (so the same world lays the same rooms on every run), its
 * palette the level's (the world's, or the world's moved by its script). A world with no palette, a kit with no art direction, or a stage with its own `art` or `tone`
 * is left as it was.
 */
function inPalette(manifest, P, at) {
  if (!P || !manifest || manifest.art !== undefined || manifest.tone !== undefined || !ART_KITS.includes(manifest.kit)) return manifest;
  const K = solvePalette(P === 'auto' ? {} : P), seed = (parseInt(printOf([K.id, at]), 16) % 2147483646) + 1;
  const status = Object.fromEntries(ART_ITEMS.map((k) => [k, 'auto']));
  return { ...manifest, art: { seed, ...rollArt(manifest.kit, seed), palette: { seed: K.spec.seed, from: K.spec, ...artPalette(K) }, status } };
}

/** The stage a building level is built as (its program on its kit, in its palette): what a run makes and what the book
 *  shows its finishes from (finishes.js); null for a building by ref, played as it was made. */
export const levelBuildingStage = (G, R, level) => (R.building.ref ? null : R.building.complex ? complexStage(R.building) : R.mission ? missionBuilding(G, R.building) : inPalette(buildingStage(partyScaled(G, R.building)), R.style?.palette ?? G.style?.palette, `${level}/building`));

/** A building a mission is laid in: its program as a building level's, read under the mission's cube (mission-level.js
 *  missionBuildingCube: the world's, gen-7, its bones the building's own kit), so the form render draws it. */
function missionBuilding(G, B) {
  const { kit, geocube: _g, ...rest } = B, bones = kit ?? PROGRAMS[B.use]?.kit ?? roomKitFor(B.anchor);
  return buildingStage({ ...rest, geocube: missionBuildingCube(G, B, bones) });
}

/** A building level's stage with a mission laid in it: the building (missionBuilding), the phases placed in its rooms
 *  from its way in (mission-building.js), the page's `mission` from them. */
export function missionBuildingStage(G, R, level) {
  // (its rooms' ceilings laid as colliders, era/anchors.js: a storey's floor stops a sight and a round, so a foe under
  // the pilot neither sees nor shoots it through the slab and comes up by the stair)
  const manifest0 = { ...missionBuilding(G, R.building), ceilings: true }, stage = { level, node: 'building', section: 'building', index: 0, building: R.building, manifest: manifest0 };
  const ends = buildingEnds(stage), P = buildingMissionPlan(G, manifest0, { spec: R.mission.spec, seed: R.mission.seed, spawn: ends.spawn, heading: ends.heading });
  if (!P) throw new Error(`levels: ${level}.mission is laid from the guns the world carries, and this world carries none`);
  return { ...stage, label: G.levels[level]?.name ?? level, mission: P, manifest: { ...manifest0, mission: missionUi(G, P.mission, P.brief, { laws: P.laws }) } };
}

/** A building level with a mission in it (levelOrder): the building's own lowering (its walls, its storeys, its way in),
 *  its goal the mission's tasks (`level.exit: false`, its result card put away: the debrief is the mission channel's),
 *  the mission's cast (missionCast: the armed pilot, the foes asleep on their spots), and the pilot on the platform rule
 *  at the eye with no hero (it climbs the storeys' treads: a step of 0.3 m over the stair's 0.2 m risers), aimed from
 *  the eye unless the world names a camera; with a hero, the hero armed. Its laws: the phases' and the placing's. */
function buildingMissionOrder(G, stage, { ref, heroRef, heroGaits = null, pilot = null, title, gunnerRef = null }) {
  const name = title ?? `${G.name ?? G.id} · ${stage.level}`, P = stage.mission, M = P.mission;
  const cam = G.camera ?? (heroRef ? null : 'first-person');
  if (!heroRef && cam !== 'first-person') throw new Error(`levels: a ${cam} camera watches a hero; give the world a hero, or play its mission first-person`);
  if (cam === 'side') throw new Error(`levels: a side camera runs a trail's lane, and '${stage.level}' is a building with none; play it first-person or third-person`);
  const MX = missionCast(G, M, { refs: { foe: gunnerRef }, hero: !!heroRef, camera: cam, quiet: true });
  const base = { ...stage.manifest, title: name, level: { ...stage.manifest.level, exit: false, complete: false, mechanics: missionMechanics(M, { lift: heroRef ? 0 : EYE_FALLBACK }) }, ...(MX.audio ? { audio: MX.audio } : {}) };
  const lowered = withBuildingLevel(base, ref), walker = lowered.entities[0], spawn = M.anchors.spawn, heading = M.heading;
  const felt = G.feel != null ? feelRule(G.feel) : null;
  let pilotPart;
  if (!heroRef) {
    // FIRST PERSON: the platform rule at the eye (a feel written, its card lowered onto it), the mouse looking through an
    // eye camera, the walls the building's colliders; its probe from the feet, its step over a tread
    const controls = `W / S  walk · A / D  step aside · mouse  look · ${MX.legend}${felt ? ` · Space  jump${felt.sprintSpeed ? ' · Shift  sprint' : ''}` : ''}${MX.pilot.rule.knife ? ' · V  knife' : ''}`;
    const PW = playerWorld({ heroRef: 'none', id: 'player', title: name, controls });
    const rule = { type: 'platform', speed: 4.5, walkSpeed: 1.6, turn: 2.4, eye: EYE_FALLBACK, collideRadius: 0.3, collideHeight: 1.7, step: 0.3, ...(felt ?? {}), turnMode: 'look', lookPitch: true, strafe: 1, ...MX.pilot.rule };
    const me = { ...walker, ...(MX.pilot.team ? { team: MX.pilot.team } : {}), rule, ...(MX.pilot.weapon ? { weapon: MX.pilot.weapon } : {}), body: { ...walker.body, ...MX.pilot.body }, transform: { pos: [spawn[0], spawn[1], r3(spawn[2] + EYE_FALLBACK)], heading } };
    pilotPart = { figures: MX.figures, entities: [me, ...MX.entities], camera: { rule: 'eye', target: 'player', height: 0, mouseLook: true }, events: PW.events || {} };
  } else {
    // A HERO: its own walker armed with the mission's guns, over its shoulder where the camera says
    const controls = `${walkRun(pilot, '')} · A / D  turn · Space  jump · ${MX.legend}`;
    const PW = playerWorld({ heroRef, ...(heroGaits ? { gaits: heroGaits } : {}), ...(pilot ? { pilot } : {}), fit: true, ...(rowRun(G) ? { run: rowRun(G) } : {}), id: 'hero', title: name, controls });
    const plan = withProgram(stage.manifest), A = armedPilot(G, { ...PW.entities[0], transform: { pos: steppedIn(plan, spawn, heading), heading } }, cam);
    const p0 = A.entity, me = { ...p0, ...MX.pilot, rule: { ...p0.rule, ...MX.pilot.rule, ...(felt ?? {}) }, body: { ...p0.body, ...MX.pilot.body } };
    const camera = A.camera ?? PW.camera;
    pilotPart = { figures: { ...PW.figures, ...MX.figures }, entities: [me, ...MX.entities], camera: MX.camera && camera ? { ...camera, ...MX.camera } : camera, events: PW.events || {} };
  }
  const manifest = armLevel(G, { ...base, ...pilotPart, ...juiceOf(G), ...tempoOf(G), ...keyingOf(G), ...gradeOf(G), ...figuresOf() });
  const laws = P.laws.map((l) => ({ concern: 'mission', law: l.law, holds: l.holds, says: l.says }));
  // (its ends the building's own, read with its goal room: what a story or a link reads of a building level)
  return { tool: 'create_sketch', args: { title: name, manifest }, ends: buildingEnds(stage), ...(laws.length ? { laws } : {}) };
}

/** THE PARTY'S DUNGEON IS LAID LARGER (a principle): a world that fights in party battles on its levels lays its
 * building levels' rooms DUNGEON_SCALE times a walker's, so a party and its foes stand in a room with room to spare and
 * the fight's camera stands back inside it (rpg-channel.js's arena) rather than being cut away to; a building on a
 * core plan (an office, a base) keeps its own, as does a building that writes its rooms' sizes. */
export const DUNGEON_SCALE = 2;
/** A PARTY RPG's FORMATION on the map: each member's slot, [back along the hero's steps, aside (+ right)] in metres, the
 * hero a corner of a parallelogram the next three stand at the other corners of (u = 1.8 back 1.2 right, v = 1.2 back
 * 1.4 left, and u + v): a group walking together, slanted, never a file and never a box; a fifth and more stand in the
 * same slots a parallelogram deeper. */
export const PARTY_FORMATION = Object.freeze([[1.8, 1.2], [1.2, -1.4], [3, -0.2]].map((q) => Object.freeze(q)));
/** A party RPG's chase (hero-chase.js PARTY_CHASE): a world that fights in party battles plays its people at the play
 * grade, small on screen, from a chase pulled back and up; any other world's chase as it was. */
/** The FRAMES a level is played through, its cube's (era/geocube.js `frames`): the stage's own cube, else the world
 * style's; null when neither names any. */
export function levelFrames(G, stage) {
  const own = geocubeFramesOf(stage?.manifest ?? {});
  return own ?? (G?.style?.geocube !== undefined ? geocubeFramesOf({ kind: 'geocube', cube: G.style.geocube }) : null);
}
/** A follow camera on the hero laid as the cube's chase (playscape/hero-chase.js stylisedChase), at the subject's own
 * look height (a mascot's centre, a person's chest), its other words kept (its steering, its lock); any other camera,
 * and a walker's follow (you are the camera), as it was. */
export function framedChase(F, camera) {
  if (!F?.chase || camera?.rule !== 'follow' || camera.target !== 'hero' || (camera.dist ?? 6) < 1) return camera;
  return { ...camera, ...stylisedChase(camera.lookH ?? STYLISED_FRAME.lookH, { ...STYLISED_FRAME, ...F.chase }) };
}
/** A level's FIRST LOOK (the follow rule's `vista`): at the place the level is about, as it was; under the cube's frames
 * (`frames.vista`), its rise the cube's and, level, its look laid toward the place at the vista eye's own height (the
 * spawn's ground, the chase's height and the rise), so the land runs out to a horizon under the sky. */
export function framedVista(F, ends, camera) {
  const V = F?.vista;
  if (!V) return { at: ends.vista };
  const eyeZ = (ends.spawn?.[2] ?? 0) + (camera?.height ?? 3) + V.rise, r3 = (v) => Math.round(v * 1000) / 1000;
  return { at: V.level ? [ends.vista[0], ends.vista[1], r3(eyeZ)] : ends.vista, rise: V.rise };
}
function partyChase(G, camera) {
  const fights = laidBattles(G).battles;
  return fights && fights.on !== 'board' && camera?.rule === 'follow' && camera.target === 'hero' ? { ...camera, ...PARTY_CHASE } : camera;
}
function partyScaled(G, B) {
  const fights = laidBattles(G).battles, shape = PROGRAMS[B.use]?.shape;
  return fights && fights.on !== 'board' && shape && shape !== 'core' && B.look === undefined && !PROGRAMS[B.use]?.base ? { ...B, scale: DUNGEON_SCALE } : B;
}

/** What a world's complex levels advise (network/complex.js complexLaws): each law that does not hold, by level, and
 *  what it measured and wants. A level its world cannot resolve says so elsewhere; here it says nothing. */
export function complexAdvice(world) {
  const out = [];
  for (const [id, L] of Object.entries(world?.levels ?? {})) {
    if (L?.building?.complex === undefined) continue;
    try {
      const R = resolveLevel(world, id);
      for (const l of complexLaws(complexStage(R.building))) if (!l.ok) out.push(`${id}: ${l.law}: ${l.value} (wants ${l.want})`);
    } catch { /* refused where it is read */ }
  }
  return out;
}

/** A complex level's stage recipe (network/complex.js): its buildings on their yard, played from one's front door to
 *  another's goal room through the passages (structure/level.js lowers its `level`). */
export const complexStage = (B) => ({ kind: 'stage', complex: B.complex, level: { from: B.from, to: B.to } });

/** The inside of a building entered by its door: its program on its room kit, played from its door `out` (which
 *  leads back out) to its goal room. */
export function interiorStage(inside) {
  const anchor = typeof inside.civilization === 'string' ? inside.civilization : undefined;
  // (a base's building, or one given a look, is composed as a building level is: its bay kit, its rooms stocked)
  if (PROGRAMS[inside.use]?.base || inside.look !== undefined) {
    const { level: _l, ...S } = buildingStage({ use: inside.use, seed: inside.seed ?? 1, rooms: inside.rooms, add: inside.add, kit: inside.kit, anchor, look: inside.look, tone: inside.tone });
    return { ...S, level: { door: 'out' } };
  }
  return {
    // (a use with a look of its own is laid in its kit and composed to it, its things its own: a museum's white panels
    // under warm light and its plinths alone, programs.js)
    kind: 'stage', kit: inside.kit ?? (PROGRAMS[inside.use]?.look ? PROGRAMS[inside.use].kit : undefined) ?? roomKitFor(anchor),
    // (a look given by the door, a walk-in's own, geocity/walkins.js, over its program's)
    // (`compose: false`: none, a kit not of the bay's, the zoo's open plaza)
    // (a home's rooms keep their furniture, a mover's house: stocking.js HOME_STOCK)
    ...(inside.compose !== false && (inside.compose ?? PROGRAMS[inside.use]?.look) ? { compose: { ...(inside.compose ?? PROGRAMS[inside.use].look) }, ...(inside.exhibits === undefined && !PROGRAMS[inside.use]?.home ? { props: false } : {}) } : {}),
    ...(inside.reference ? { reference: inside.reference } : {}),
    program: { use: inside.use, seed: inside.seed ?? 1, ...(inside.rooms ? { rooms: inside.rooms } : {}), ...(inside.add ? { add: inside.add } : {}), ...(inside.layouts ? { layouts: inside.layouts } : {}), ...(inside.basement ? { basement: true } : {}), ...(inside.civilization !== undefined ? { civilization: inside.civilization } : {}), ...(inside.scale !== undefined ? { scale: inside.scale } : {}) },
    // (its pieces on their plinths, era/exhibits.js; a building looked round and left by its door has no goal room)
    ...(inside.exhibits !== undefined ? { exhibits: inside.exhibits } : {}),
    // (an aquarium's tanks, era/aquarium.js)
    ...(inside.tanks !== undefined ? { tanks: inside.tanks } : {}),
    ...(inside.pens !== undefined ? { pens: inside.pens } : {}),
    // (a MOVER'S HOUSE, gameworld/movers.js: every piece of its rooms lifted and carried out, worlds/controllable/heave.js;
    // the truck filled by the move, game/movers-mechanics.js, its pay into the bag)
    ...(inside.movers ? { heave: { pieces: 'props' } } : {}),
    level: { door: 'out', ...(inside.exit === false ? { exit: false, mechanics: [{ ...LOOKED_ROUND }, ...(inside.movers ? moversMechanics(inside.movers) : [])] } : {}) },
  };
}

/** A building only looked round (a museum): no goal room, and a level still needs a way it could be won, so a win on a
 *  count nothing raises; it is never won, only left by its door (game/mechanic-cards/win-when.md). */
export const LOOKED_ROUND = Object.freeze({ kind: 'win-when', when: Object.freeze({ var: 'looked-round', gte: 1 }) });

/** The game's door links: each inside's `out` paired with its building's door on the stage outside. */
export function gameLinks(stages, refs) {
  return stages.flatMap((s, i) => {
    if (s.section !== 'interior') return [];
    const o = stages.findIndex((x) => x.level === s.level && x.index === s.outside.index);
    return o < 0 ? [] : [{ from: { ref: refs[o], door: s.outside.door }, to: { ref: refs[i], door: 'out' } }];
  });
}

/** The room kit a building is laid in when it names none: a lab's for a shell language, else the stone. */
const roomKitFor = (anchor) => (anchor === 'shell' ? 'research-lab' : 'gothic-stone');

/** A building level's stage recipe: its program in its civilization's language, dressed by its kit or cube. */
export function buildingStage(B0) {
  // (a facility, era/facilities.js: its use, plan dials, rooms' layouts and look, the recipe's own over them)
  const B = B0.facility !== undefined ? facilityBuilding(B0.facility, B0) : B0;
  const { use, seed, rooms, add, kit, geocube, goal, from, anchor, look, tone } = B;
  // (a military base's building is composed, so its rooms are stocked by their uses (era/stocking.js): by the look of the
  // walled-core dungeon's space it is, else by its kit's own register; its space's tone colours it)
  const composed = look || PROGRAMS[use]?.base ? { compose: look ? { construction: look.construction, palette: look.palette } : {} } : {};
  // (a building's use names its bay kit, whatever the world's language, and takes its plan's settings: era/programs.js)
  const plan = Object.fromEntries(['storeys', 'wings', 'loading', 'bays', 'scale', 'fight', 'layouts', 'vents', 'windows'].filter((k) => B[k] !== undefined).map((k) => [k, B[k]]));
  return {
    kind: 'stage',
    ...(geocube !== undefined ? { geocube } : { kit: kit ?? PROGRAMS[use]?.kit ?? roomKitFor(anchor) }),
    program: { use, seed, ...(rooms ? { rooms } : {}), ...(add ? { add } : {}), ...(anchor !== undefined ? { civilization: anchor } : {}), ...plan },
    level: { ...(goal !== undefined ? { goal } : {}), ...(from !== undefined ? { from } : {}) },
    ...composed, ...(tone !== undefined ? { tone } : {}),
    // (its highest floor stood taller, era/stage.js withCeilings: a played building's top storey clear of the follow camera)
    ...(B.headroom !== undefined ? { headroom: B.headroom } : {}),
    // (its rooms' light designed, `plot`: era/stage.js)
    ...(B.plot !== undefined ? { plot: B.plot } : {}),
    // (its air, `atmosphere`, and its torches burning live, `fire`: era/stage.js, fire/fire.js)
    ...(B.atmosphere !== undefined ? { atmosphere: B.atmosphere } : {}),
    ...(B.fire !== undefined ? { fire: B.fire } : {}),
    // (its own grade, over the world's on this level: gradeOf)
    ...(B.grade !== undefined ? { grade: readGrade(B.grade) } : {}),
  };
}

/**
 * A building level's create_sketch call: the stage laid from its program, with `level` (lowered on every read into
 * its game channel: the goal room, the route through its doorways). With a hero, the hero pilots it from the way in
 * (the stage is metres, as the hero is); without one, the level's own first-person walker. A building by ref is not
 * made here: the game plays it as it was made.
 */
function parkedOf(G, word, rooms) {
  const P = readBuildingParked(word);
  const room = rooms.find((r) => roleOf(r.id) === 'hangar') ?? rooms.reduce((a, r) => (r.w * r.d > a.w * a.d ? r : a));
  const dress = Object.values(G.foes ?? {}).map((f) => f?.skin?.dress).find((d) => d?.colourway);
  const livery = P.livery ?? paintOfDress(dress) ?? camoForSetting({ kit: typeof G.style?.kit === 'string' ? G.style.kit : null }) ?? undefined;
  return parkIn(room, P.vehicles, { seed: Number.isInteger(G.seed) ? G.seed : 1, livery, wear: P.wear });
}

/**
 * A building level's ends, as a trail's are (stageEnds): its way in, the rooms between it and the goal room standing in
 * for a trail's beats, its exit the goal room; `bossAt` (the goal room's floor), `rooms`, `use` and `via` beside them,
 * not data. `lowered`: the stage's level as withBuildingLevel lowers it (else lowered here, for a plan to read its room).
 */
export function buildingEnds(stage, lowered = withBuildingLevel({ ...stage.manifest }, 'ends')) {
  const walker = lowered.entities[0], eye = walker.rule.eye ?? EYE_FALLBACK;
  const spawn = [walker.transform.pos[0], walker.transform.pos[1], r3(walker.transform.pos[2] - eye)], heading = walker.transform.heading;
  // the rooms between the way in and the goal stand in for a trail's beats: a quick goal's pickups lie in them
  // (on storeys, each at its room's floor; a complex's, every building's, its own name before each room's)
  const cx = stage.manifest.complex !== undefined ? complexRoute(stage.manifest) : null;
  const plan = cx ? null : withProgram(stage.manifest), floors = plan?.rooms.some((r) => r.storey) ? new Map(planStage(plan.geocube !== undefined ? withGeocube(plan) : plan).rooms.map((r) => [r.id, r.z0])) : null;
  const rooms0 = cx ? cx.rooms.map((r) => ({ id: `${r.building}/${r.id}`, x: r.box.min[0], y: r.box.min[1], w: r3(r.box.max[0] - r.box.min[0]), d: r3(r.box.max[1] - r.box.min[1]), z: r.box.min[2] }))
    : plan.rooms.map((r) => ({ id: r.id, x: r.x, y: r.y, w: r.w, d: r.d, z: floors ? floors.get(r.id) : 0 }));
  const skip = cx ? new Set([`${cx.from}/lobby`, `${cx.goal.building}/${cx.goal.room}`]) : new Set([plan._program.entry, plan._program.goal]);
  const mid = cx ? r3 : (v) => v, beats = rooms0.filter((r) => !skip.has(r.id)).map((r) => ({ beat: r.id, at: [mid(r.x + r.w / 2), mid(r.y + r.d / 2), r.z] }));
  const ends = { spawn, heading, exit: lowered.game.mechanics.at(-1).at, exitFrom: `the ${stage.building.use}'s goal room`, beats, planar: false };
  // (the goal room's floor, under the exit at the walker's eye: where a level goal's boss stands)
  const exit0 = ends.exit;
  Object.defineProperty(ends, 'bossAt', { value: [exit0[0], exit0[1], r3(exit0[2] - eye)], enumerable: false });
  // its rooms (each its box and floor) and its use, for a stage's extra to stand things in (a minigame's stall)
  Object.defineProperty(ends, 'rooms', { value: rooms0, enumerable: false });
  Object.defineProperty(ends, 'use', { value: stage.building.use, enumerable: false });
  // (its route to the goal room, through the doorways and up the flights: an escape room's keys lie on it, escape.js)
  Object.defineProperty(ends, 'via', { value: lowered.game.mechanics.at(-1).via ?? null, enumerable: false });
  return ends;
}

/**
 * A BOSS'S LAIR (./lair.js), its own page: the cave chamber its stage carries, the hero come in at its mouth with the
 * world's own fighting pilot (its orbit and its blow, sheathed out of combat as on a trail), the boss of the boss shelf
 * stood toward its back wall (foes.js standFoe: the director's), the chase held behind the hero on the line from it,
 * low, its look lifted toward it (`face`); won by bringing the boss down.
 */
function lairLevelOrder(G, stage, { ref, heroRef, heroGaits = null, heroStature = null, pilot = null, mechanics = null, title, sheathRef = null, heldRefs = null, audio = null, map = null, extra = null } = {}) {
  const name = title ?? stage.label ?? `${G.name ?? G.id} · ${stage.level}`, B = bestiaryOf(G);
  // (a CAVE RUN, lair.js LAIR_RUN: she comes in at its mouth, the boss at the lair's south facing the way in)
  const run = stage.run ?? null, L = run ? { ...LAIR, hero: LAIR_RUN.hero, boss: LAIR_RUN.boss } : LAIR;
  const spawn = [L.hero[0], L.hero[1], L.drop], heading = Math.atan2(L.boss[1] - L.hero[1], L.boss[0] - L.hero[0]);
  // the boss, as the director stands it (its figure built on the page from its row), each of its blows that lands a hit
  // on the hero (`counts`: the level's hp takes it, as a foe's touch); on a cave run kept to the lair, its room: no move
  // till she comes in, and its name and health on the HUD only from then (`meet`)
  const part = { figures: {}, entities: [] };
  const boss = standFoe(G, part, { id: 'foe-boss-1', eid: stage.boss, entry: B[stage.boss], at: [...L.boss], heading: Math.atan2(L.hero[1] - L.boss[1], L.hero[0] - L.boss[0]) }, { more: { arena: lairArena(), counts: true, ...(run ? { room: [...LAIR_RUN.room], guard: LAIR_RUN.guard, meet: true } : {}) } });
  // (the run's band in its hall, stood as a map's fight is, foes.js hostileCast: its band, its waves, the hero hittable)
  const X = run && extra ? extra({ spawn, heading, encounters: Object.entries(run.run).map(([kind, count]) => ({ kind, count, at: [...LAIR_RUN.hall, L.drop], segment: 'hall', beat: 'lair-hall' })) }) : null;
  // the hero: the world's own pilot, armed as on a trail (an action hero's orbit and blow)
  const moves = heroMoves(G), cam = G.camera ?? null, actionOrbit = cam === 'orbit' && carriesStrike(G);
  // (the world's feel on the hero, as in the field: heroFeel)
  const { written, takes } = heroFeel(G);
  const brule = { ...(written ?? {}), ...(actionOrbit ? { move: 'camera' } : {}), ...(strikeWindow(G, written) ?? {}), ...(heroStature && !pilot ? { collideHeight: heroStature } : {}) };
  const controls = `${walkRun(pilot, '')} · A / D  turn · Space  jump${feelKeys(written, brule)}${carriesStrike(G) ? ` · ${STRIKE_LEGEND}` : ''}`;
  const P = withMoves(playerWorld({ heroRef, ...(heroGaits ? { gaits: heroGaits } : {}), ...(pilot ? { pilot } : {}), fit: true, ...(rowRun(G) ? { run: rowRun(G) } : {}), id: 'hero', title: name, controls, ...(Object.keys(brule).length ? { rule: brule } : {}), ...(takes ? { takes } : {}) }), moves, startingGrants(G));
  // (she is hit where she stands, the boss's blows landing on her body as a foe's do: hostileCast's pilot's on a run, its
  // body alone where she fights the boss by itself)
  const XP = X?.pilot ?? { body: { hittable: true, radius: 0.5, egg: { ...PERSON, cz: PERSON.c } } };
  const P0 = P.entities[0], A = armedPilot(G, { ...P0, rule: { ...P0.rule, ...(XP.rule ?? {}) }, body: { ...P0.body, ...(XP.body ?? {}) }, transform: { pos: spawn, heading } }, cam);
  const fighter = actionOrbit && A.entity.body?.type === 'figure-rig' ? actionHero(A.entity, P.figures, sheathRef, heldRefs, combatWays(G)) : null;
  // the chase faced on the boss: behind the hero on the line from it, low, its look lifted toward it
  // (on a cave run, only while she stands in the lair, `faceIn`: scene/channels/controllable/face-in.js)
  const camera = { ...P.camera, ...(actionOrbit ? { steer: 'orbit', ...ACTION_ORBIT } : {}), ...L.camera, ...(run ? { faceIn: { id: boss.id, y: LAIR_RUN.room.slice(0, 2) } } : { face: boss.id }) };
  // (its blows weighed, twice a foe's touch, foes.js bossBlow; met down a cave run, its name a banner as she comes in)
  const hero = fighter ? fighter.entity : A.entity;
  // (won by the boss down: on a cave run its band in the hall is not the page's to clear; its niche's find picked up into
  // the bag. Lost as a fight in the field is, foes.js withFoeHits: the level's hp, each hit she takes its share)
  const game = { levelRef: ref, mechanics: withFoeHits([{ kind: 'defeat-all', who: run ? 'foe-boss-*' : 'foe-*', count: 1, label: 'Down' }, ...(run?.find ? [{ kind: 'collect', into: 'bag', pickups: [{ item: run.find, at: [...LAIR_RUN.niche, 0], radius: 1.6 }] }] : [])], { bar: !!genreHero(G) }), fall: { mode: 'respawn' }, ...(journey(G) ? { complete: false } : {}) };
  // (her items and her HUD as on the way here, a field level's: the quick item on its key and the bag, inventory.js, so
  // a draught is drunk mid-fight; her hearts, hud-grammar.js, where her genre's row asks, and the boss's bar with them)
  const inv = heroRef && !pilot ? rowInventory(G, game.mechanics) : null;
  if (inv?.mechanics.length) game.mechanics = [...game.mechanics, ...inv.mechanics];
  const grammar = heroRef && !pilot ? levelGrammar(G, game.mechanics, { quick: inv?.quick ?? null, theme: interfaceLook(G).theme, boss: true }) : null;
  const inputs = [...(P.events?.inputs ?? []), ...(mechanics?.inputs ?? []), ...(inv?.inputs ?? [])];
  const events = { ...(P.events || {}), ...(inputs.length ? { inputs } : {}), ...(grammar ? { grammar } : {}),
    reactions: [...(P.events?.reactions ?? []), bossBlow(hero.id, boss)], ...(run ? { hud: [...(P.events?.hud ?? []), bossEntrance(boss)] } : {}) };
  // (the keys its world's ways keep here, levels.js mapPlan: GRANTED as the boss is brought down, the game channel's
  // `wins`, into the bag; a freed dragon's shard, the next region's way in: artesia.js. A lair that keeps none, as before)
  const keys = map?.keys ?? [];
  if (keys.length) Object.assign(game, { wins: keys.map((item) => ({ type: 'grant', slice: 'bag', item, count: 1 })), produces: { events: [{ type: 'grant', slice: 'bag' }] } });
  const play0 = X?.play ? mergePlay(mechanics?.play, X.play) : mechanics?.play, inventoryPlay = inv ? mergePlay(play0, inv.play) : play0;
  // A direct lair entry must honor the same story restriction as the approach.
  const { pilotPart, play } = withHeldGear(G, { entities: [hero] }, inventoryPlay);
  let manifest = armLevel(G, { ...stage.manifest, title: name, ...(play ? { play } : {}), ...(audio ? { audio } : {}),
    figures: { ...(fighter ? fighter.figures : P.figures), ...part.figures, ...(X?.figures ?? {}) }, entities: [...pilotPart.entities, ...part.entities, ...(X?.entities ?? [])], camera, events, ...(actionOrbit ? { lock: true } : {}),
    game, ...juiceOf(G), ...tempoOf(G), ...keyingOf(G), ...meterOf(G), ...gradeOf(G), ...figuresOf() });
  if (!manifest.manaHud && !manifest.events?.grammar) manifest = { ...manifest, manaHud: levelHud(interfaceLook(G).theme, { screen: G.screen ?? null, vitals: vitalsOf(G) }) };
  return { tool: 'create_sketch', args: { title: name, manifest }, ends: { spawn, heading, exit: spawn.slice() } };
}

function buildingLevelOrder(G, stage, { ref, heroRef, start = null, heroGaits = null, heroStature = null, pilot = null, mechanics = null, title, sheathRef = null, heldRefs = null, goal = null, goalCast = null, extra = null, legend = null, story = null, carryFrom = null, party = null, castFigures = null, audio = null } = {}) {
  const name = title ?? `${G.name ?? G.id} · ${stage.level}`;
  // (its sounds and score, a game on the sound sheet and the cue sheet: runner.js sheetOf, as a trail's are)
  let base = { ...stage.manifest, title: name, ...(mechanics?.play ? { play: mechanics.play } : {}), ...(audio ? { audio } : {}) };
  const lowered = withBuildingLevel(base, ref), walker = lowered.entities[0];
  // (a mover's house: what it lifts and where it is loaded, at its front door, structure/level.js)
  if (lowered.heave) base = { ...base, heave: lowered.heave };
  const ends = buildingEnds(stage, lowered), { spawn, heading } = ends;
  const cx = stage.manifest.complex !== undefined ? complexRoute(stage.manifest) : null;
  const plan = cx ? null : withProgram(stage.manifest);
  // its parked vehicles (building.parked, vehicle-registry/parked.js): in its hangar, else its largest room, painted as its
  // foes' faction dresses, else in its setting's camo, stamped into the level's manifest. Absent ⇒ byte-identical
  if (stage.building?.parked !== undefined) {
    const parked = parkedOf(G, stage.building.parked, ends.rooms);
    if (parked.length) base = { ...base, parked };
  }
  // a quick goal: its mechanics beside the building's own goal (which keeps its route through the doorways)
  if (goal) {
    const own = goal(ends), extra = own.filter((x) => x.kind !== 'reach-exit');
    base = { ...base, level: { ...base.level, ...(extra.length ? { mechanics: extra } : {}), ...(own.some((x) => x.kind === 'reach-exit') ? {} : { exit: false }) } };
  }
  // a level's own goal's cast (quick.js levelGoalCast): its play beside the systems', its keys the walker's; a figure
  // it stands (a boss) beside the pilot, so the level's lowering keeps them (structure/level.js keeps a recipe's own
  // pilot): the stage's own first-person walker, when no hero pilots it
  // (and the stage's extra beside it: the minigames' stalls in its rooms, their mechanics the level's)
  const X = mergeExtras(goalCast ? goalCast(ends) : null, extra ? extra(ends) : null);
  // (what it gives whoever walks the rooms, as a trail's extra does: the foes' hits and the hero's stomp, foes.js
  // hostileCast's `pilot`; a written feel's feet over a goal's own)
  const feelOver = X?.pilot?.rule && G.feel ? feelRule(G.feel) : null;
  const piloted = (p) => (X?.pilot ? { ...p, ...X.pilot, rule: { ...p.rule, ...(X.pilot.rule ?? {}), ...(feelOver ?? {}) }, body: { ...p.body, ...(X.pilot.body ?? {}) } } : p);
  if (X?.play) base = { ...base, play: mergePlay(base.play, X.play) };
  // (a level's tasks' pieces, tasks.js: the fights' pillars, perches, urns, standing in its rooms as the stage's props)
  if (X?.props?.length) base = { ...base, props: [...(Array.isArray(base.props) ? base.props : []), ...X.props] };
  if (extra && X?.mechanics?.length) base = { ...base, level: { ...base.level, mechanics: [...(base.level?.mechanics ?? []), ...X.mechanics.filter((m) => !(base.level?.mechanics ?? []).some((x) => x.kind === m.kind && x.slice === m.slice))] } };
  if (!heroRef) {
    if (X?.entities?.length) base = { ...base, figures: { ...(base.figures ?? {}), ...X.figures }, entities: [piloted(walker), ...X.entities], camera: lowered.camera };
    if (X?.inputs?.length) base = { ...base, events: { ...(base.events ?? {}), inputs: [...(base.events?.inputs ?? []), ...X.inputs] } };
    return { tool: 'create_sketch', args: { title: name, manifest: { ...base, ...juiceOf(G), ...tempoOf(G), ...keyingOf(G), ...meterOf(G), ...gradeOf(G), ...figuresOf() } }, ends };
  }
  // a hero with the wall or the line (actions.moves) plays it under its rooms' ceilings, laid as colliders (era/anchors.js)
  const moves = heroMoves(G);
  if (moves) base = { ...base, ceilings: true };
  // the world's camera (cameras.js) over the rooms as over a trail: top-down moves the hero in the screen's frame under
  // the overhead camera, fixed cameras stand over the rooms in order; a side camera has no lane in a building; absent
  // (or third person), the hero's own chase, every arg as it was
  const cam = G.camera ?? null, top = cam === 'top-down';
  if (cam === 'side') throw new Error(`levels: a side camera runs a trail's lane, and '${stage.level}' is a building with none; play it top-down, fixed or third-person`);
  // (an action hero on the orbit camera moves by the camera, W A S D, and looks with the mouse or the right stick: never
  // the tank's A / D turn)
  const orbiting = cam === 'orbit' && carriesStrike(G);
  const controls = `${top || orbiting ? `W A S D  move${orbiting && holdsGuard(G) ? ' · F  run' : !pilot && !moves?.gear ? ' · Z  walk' : ''}${orbiting ? ' · mouse / right stick  look' : ''}` : `${walkRun(pilot, moves?.gear ? 'F ' : '')} · A / D  turn`} · Space  ${spaceWord(G)}${carriesStrike(G) ? ` · ${STRIKE_LEGEND}` : ''}${shotItem(G) ? ` · ${FIRE_LEGEND}` : ''}${movesLegend(moves)}${X?.legend ? ` · ${X.legend}` : ''}${legend ? ` · ${legend}` : ''}${mechanics?.legend ? ` · ${mechanics.legend}` : ''}`;
  // (AN ACTION HERO indoors, the orbit and a blow, as on a trail: it moves in the camera's frame under the orbit that
  // locks on, and where the run made its sheathed twin its blade goes to its back and the fist is in its hands)
  // (and in a tall room it stands back and looks up, so the height is seen: `tall`, controllable/rules-basic.js; a building
  // with no room over seven metres, as it was)
  const actionOrbit = cam === 'orbit' && carriesStrike(G);
  // (the world's feel on the hero, as in the field: heroFeel)
  const { written, takes } = heroFeel(G);
  const brule = { ...(written ?? {}), ...(top ? { move: 'world', moveYaw: OVERHEAD.yaw } : actionOrbit ? { move: 'camera' } : {}), ...(strikeWindow(G, written) ?? {}), ...(heroStature && !pilot ? { collideHeight: heroStature } : {}) };
  const P = withMoves(playerWorld({ heroRef, ...(heroGaits ? { gaits: heroGaits } : {}), ...(pilot ? { pilot } : {}), fit: true, ...(rowRun(G) ? { run: rowRun(G) } : {}), id: 'hero', title: name, controls: `${controls}${feelKeys(written, brule)}`, ...(Object.keys(brule).length ? { rule: brule } : {}), ...(takes ? { takes } : {}) }), moves, startingGrants(G));
  const inputs = [...(P.events?.inputs ?? []), ...(mechanics?.inputs ?? []), ...(X?.inputs ?? [])];
  const events = { ...(P.events || {}), ...(inputs.length > (P.events?.inputs?.length ?? 0) ? { inputs } : {}) };
  // (a level that opens in the pit it fights in starts the hero on its sand, tasks.js layTasks `start`)
  const A = armedPilot(G, { ...P.entities[0], transform: { pos: start ? start.slice() : cx ? spawn : steppedIn(plan, spawn, heading), heading } }, cam);
  const camera = top ? { rule: 'overhead', target: 'hero', ...OVERHEAD } : cam === 'fixed' ? { rule: 'fixed', target: 'hero', stations: fixedStations(ends) } : actionOrbit ? orbitChase(G, P.camera, true) : A.camera ?? partyChase(G, P.camera);
  const fighter = actionOrbit && A.entity.body?.type === 'figure-rig' ? actionHero(A.entity, P.figures, sheathRef, heldRefs, combatWays(G)) : null, figs0 = fighter ? fighter.figures : P.figures;
  const pilot0 = { figures: X?.figures ? { ...figs0, ...X.figures } : figs0, entities: [piloted(fighter ? fighter.entity : A.entity), ...(X?.entities ?? [])], camera, events, ...(actionOrbit ? { lock: true } : {}) };
  // the story's share (its quests, its party; its moments bind to a building's start and goal), as a stage's
  const play0 = base.play ?? null, told = storyPart(G, stage, ends, null, pilot0, play0, { story, carryFrom, party, castFigures });
  // (its HUD in the world's look, as on a trail: withHudLook; a world with neither a `hud` nor a rail's look, as it was)
  const { pilotPart, play } = G.hud ?? railLook(G) ? withHudLook(G, told.pilotPart, told.play) : told;
  let manifest = armLevel(G, { ...base, ...pilotPart, ...(play !== play0 ? { play: withBookUi(G, play) } : {}), ...juiceOf(G), ...tempoOf(G), ...keyingOf(G), ...meterOf(G), ...gradeOf(G), ...figuresOf() });
  // (and is ranked on its results, game/rank.js: its par counted from its tasks; a building's game is made from its
  // `level` as the page is resolved, so the rank is said there)
  if (manifest.styleMeter && manifest.level) manifest = { ...manifest, level: { ...manifest.level, rank: levelRankOf(G, stage.level) ?? {} } };
  // (a level that carries the style meter, style-meter.js, shows it: its HUD on the game UI runtime, in the game's look,
  // the level's own rows drawn there with it)
  if (manifest.styleMeter && !manifest.manaHud && !manifest.events?.grammar) manifest = { ...manifest, manaHud: levelHud(interfaceLook(G).theme, { screen: G.screen ?? null, style: true, vitals: vitalsOf(G), ways: waysOf(manifest.level?.mechanics) }) };
  // (the world's interface on a building's page too, as a walk's (stageLevelOrder): its HUD on mana-ui, and with it the
  // talk box its scenes are said in)
  if ((G.ui !== undefined || railLook(G)) && !manifest.manaHud && !manifest.events?.grammar) manifest = { ...manifest, manaHud: { ...levelHud(interfaceLook(G).theme, { screen: G.screen ?? null, ...heroCalled(G) }), ...(G.ui?.map !== undefined ? { map: G.ui.map } : {}), ...(G.ui?.inventory !== undefined ? { inventory: G.ui.inventory } : {}), ...(G.ui?.phone !== undefined ? { phone: G.ui.phone } : {}) } };
  return { tool: 'create_sketch', args: { title: name, manifest }, ends };
}
