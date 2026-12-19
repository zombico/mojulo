/**
 * THE GAMEWORLD — a game is a series of levels, and a gameworld is what they share. The world carries the broad
 * strokes in two concerns:
 *
 *   STYLE           the ground: the kit it is drawn in (palette, tiles, light, flora), its character (how trails
 *                   rise and fall, how climbs are built), its LAND (era/out-land.js: each form's variant and where it
 *                   stands from little to many: its clouds, rocks, cliffs, landmarks), and which civilization builds
 *                   where no one else is named
 *   CIVILIZATIONS   who builds on it: each its building language, its fortification, how it lays out a town and
 *                   raises a castle, and its TECHNOLOGY: its machines, and what the crafter (tech-crafter.js) makes of
 *                   its words: the vehicles it goes in, the tech-structures it raises, the weapons it fights with. A
 *                   world keeps as many as it likes; a level is settled by one, and any town or castle on it may be
 *                   built by another (a conqueror's castle over an older town). Only what a civilization builds and
 *                   makes is here; its people are left open with the world's characters
 *   CHARACTERS      who walks it (characters.js): the character book, its direction and its hero; read here,
 *                   resolved there
 *   EQUIPMENT       what can be equipped (equipment.js): a row per class of gear, read here, resolved there
 *   MECHANICS       the game's systems (mechanics.js): the stats and the HUD, derived from the hero's actions
 *
 * Every level inherits both. A level is a local lord: it executes the world's style in place and interprets it, and
 * may override any part of it (its own kit, a steeper trail, another civilization); a section or a place may override
 * its level the same way. Every override is kept in a LEDGER beside the value it replaced.
 *
 *   gameworld: {
 *     id, name?, seed?,
 *     style?: { kit?, civilization?, trail?: {…}, meru?: {…}, weather?: '<climate>' | {…}, land?: { <form>: variant | many | { variant?, many? } },
 *               geocube?, terrain? | domain?, hour?, look?, pixel?, palette? },
 *                                         // hour: the geocube's outside lit at an hour (era/geocube-hours.js readHour:
 *                                         // dawn, morning, noon, afternoon, golden, dusk, night, or 0 to 24), lowered
 *                                         // onto each stage the level's geocube paints as its `hour` (a level's over
 *                                         // the world's); a stage no geocube paints is lit as before, said as advice
 *     civilizations?: { '<id>': { name?, anchor?, fort?, town?: {…}, castle?: {…}, builds?,
 *                                 technology?: { finish?, blocks?, things?, vehicles?, structures?, weapons? } } },
 *     levels: { '<id>': {
 *       name?, seed?,                     // the seed derives from the world's and the level's id unless named
 *       style?: { … },                    // the level's overrides, the style's shape
 *       walk: { layout?, root?, nodes, edges?, spawn? },   // the level graph (level/graph.js) less its kit and seed
 *       ground?: { cell?, tune?, edits? },   // the level's ground on a top-down grid of cells (level/ground.js)
 *       places?: { town?: true | { civilization?, … }, castle?: true | false | { civilization?, … } },
 *       goal?: { collect?: true | '<pickup>', boss?: true, health?: true, guards?: true, escape?: true | 1…4 },   // the level's own goal on
 *                                         // its walk or building (quick.js levelGoalMechanics): pickups along it, a boss
 *                                         // at its end fought turn by turn, hp on the HUD, guards who see to get past
 *                                         // unseen, its last stage an escape room (escape.js: its way out sealed
 *                                         // until its locks open, their keys along the way); none: reach the exit
 *                                         // on an AIRSPACE level the goal is { flight } alone (flight-goal.js: 'course',
 *                                         // 'dogfight', 'trench' or { tasks }: gates, a band held, a landing, nav points,
 *                                         // wings); none: its course, its trench, else its exit
 *       foes?: true | { from?, count? },  // the bestiary's foes on its trail stages (or a building's rooms), one a free beat (foes.js): hostile
 *                                         // classes in the hero's way; its hp then takes their hits
 *       building?: { use, seed?, rooms?, add?, kit? | geocube?, goal?, from?, civilization? } | { ref, goal? },
 *                                         // in place of `walk`: the level is a building (era/programs.js), laid by its
 *                                         // civilization's language, entered at its way in, played to its goal room
       city?: { grammar?, board?, sites?, segments?, cars?, …, civilization?, from?, to?, stalker? },
                                         // in place of `walk`: the level is a planned city (city/plan/) in its
                                         // civilization's language, painted by the level's geocube, played by its
                                         // segments from `from` (the core's) to `to` (the farthest): a line of them
                                         // along the way in a linear world, all of them joined at their portals in a map;
                                         // `stalker: true` plays each by the world's hero, third person (city/plan/level.js)
       roadway?: { form?: 'circuit' | 'stage', course?, dress?, kit?: true | '<kit id>', scape?: true | { set?, seed?, landmark?, surrounds? } },
                                         // in place of `walk`: the level is a roadway built for driving (roads/track.js)
                                         // — a lap or a stage, by preset name or course spec, on its own ground; a
                                         // race on it reads its contract (its checkpoints, grid and racing line)
       airspace?: { map?: { form?, field?, craft?, ceiling? }, ground?: { land?, heartbeat?, scale?, pads?, geocube? }, course?: true | { gates?, laps?, land? } },
       obstacles?: true | { slots?, rest? },   // in place of `walk`: the level is an obstacle course run at speed
                                         // (roll-course.js): a lane of slots a seed fills with a hurdle, a block or
                                         // posts, spaced by what its hero needs in seconds; every play another course
       runner?: true | { lanes?, laneW?, speed?, accel?, max?, seed?, palette?, … },
                                         // in place of `walk`: the level is an endless run down lanes (worlds/controllable/
                                         // runner.js): the hero runs on its own, its rows laid ahead as it is played
       industrial?: true | { use?, depth?, hour?, weather?, wet?, tower?, walker?, crew?, masked?, cube? },
                                         // an INDUSTRIAL level (mission-industrial.js): a yard before a base building,
                                         // its containers, barriers and floodlights stood under the arena's laws, built
                                         // by the geocube; its `mission` its play (the default one where none is named)
       mission?: true | { seed?, sections?, foes?, hold?, waves?, map?: true | <arena-map template> | { town, block?, size? } | { city, on?, size? } },
                                         // in place of `walk`: the level is a MISSION (mission-level.js, lib/graph/mission):
                                         // the firing range stretched into sections, each a band the world's guns are
                                         // for with a task in it (take, clear, hold, reach), the way on sealed until
                                         // it is met; laid from the guns the world carries (loadout.js), so a world
                                         // that carries none has no mission; briefed, played and debriefed on mana-ui.
                                         // `map`: fought on a fighting map grown under the arena laws in place of the
                                         // line (arena-map/: its phases placed from the map's own measures). Beside a
                                         // `building` (no map, no sections): the mission in that building, its plan
                                         // read as a fighting map and the phases placed in its rooms, the building's
                                         // `fight` true where it names none, read in the seventh generation
                                         // (mission-building.js)
                                         // in place of `walk`: the level is a flight map (skyscape/airspace.js) — its
                                         // rings, its ground laid by scapeshift, a runway (one by default) and a gate
                                         // course (by default); a flight on it flies the course and lands
 *     } },
 *     links?: [ { from, to, kind?: 'road' | 'gate' } ],
 *     start?: '<level id>',
 *     hub?: '<level id>',                 // the centre (a map world's: topology 'interconnected'): the town every way
 *                                         // leads back to; no battles there, the merchant and the inn stand in it
 *     characters?: { direction, hero? },  // the character book (characters.js)
 *     equipment?: { classes? },           // the gear classes, seeded by the hero's adornment (equipment.js)
 *     mechanics?: { stats?, scale?, hud?, ui?, gear? },   // the game's systems, numbered from the actions (mechanics.js)
 *     feel?: '<template>' | { pole, variant?, toward?, t?, set? },   // how the hero moves: an action-lab template's card,
 *                                         // lowered over the hero's platform rule (feel/lower.js); what the runtime does
 *                                         // not carry yet is said in design_game's readout
 *     trees?: { points?, movement?, techs? },   // the skill tree on how the hero moves and the tech tree on its spells
 *                                               // and attacks (trees/tree.js), learned as it plays
 *     arsenal?: 'auto' | false | '<template>' | { from, …edits } | an arsenal,   // its weapons and strings (arsenal.js,
 *                                         // combos.js): the practice room's, laid on every level's hero that strikes
 *     juice?: 'auto' | false | { register?, flavor?, …dials },   // how its effects are drawn and timed: the effects'
 *                                         // floor composed from its register (anime | western) and its game type
 *                                         // (juice.js), laid on every level as `fxStyle`; absent, none is laid
 *     tempo?: 'auto' | false | words | { moments },   // its world clock (tempo.js): moments that slow or hold its live
 *                                         // levels on what happens, the camera on real time; laid on every level as `tempo`
 *     keying?: 'auto' | false | a grain | { hero?, cast?, fps?, root? },   // its bodies drawn on twos or threes in play
 *                                         // (keying.js), the world and the camera on ones; laid on every level as `keying`
 *     grade?: 'auto' | false | a word | dials,   // its grade (grade.js): the look over every frame of its levels;
 *                                         // laid on every level as `grade`
 *     battles?: { party?, packs?, per?, boss?, foe?, … },   // party battles on the trails, the party carried (battles.js)
 *     minigames?: true | false | [{ game, … }],   // the games inside the game, kept on the trails (minigames.js)
 *     mounts?: 2 | [{ coat?, at?, heading? }],     // horses on each walking level, beside the spawn (or `at`): the hero gets on
 *                                                  // with interact, rides them (W/S, A/D, Space jumps) and gets off
 *                                                  // (worlds/mount-units.js; the runtime's worlds/controllable/mount.js)
 *     roll?: true | { cover?, items? },    // its levels roll: a seed picks what is on them each time (game/roll.js). Each
 *                                          // walking level on a trail takes a roll over its cover and its pickups
 *                                          // (roll-lower.js), and the world has the roll room (roll-room.js)
 *     foes?: { '<id>': { class, rank?, skill?, skin? } },   // the bestiary: the foe classes it fields (foes.js); a
 *                                         // level stands them with its own `foes`
 *     moves?: true,                       // every person the run makes (the hero, its foes, guards, keepers) is made
 *                                         // with its own hit, stagger, fall and rise, and plays them (egocube/moves.js)
 *     mode?, review?, brief?,             // the workflow's: gated or autonomous, the creator's verdicts, the prompt
 *     made?,                              // what a run made, and the prints it made it from (made.js; the runner writes it)
 *     quick?,                             // a quick game: one level, one goal, any hero or none (quick.js)
 *     front?,                             // the game's title over a cover, start menu, credits, end (game/play-front.js),
 *                                         // carried whole onto the game the run makes
 *     intent?: { from?, cube?, why? },    // what game it is, as a cosmos cube (intent.js): what the levels are laid for
 *     camera?, screen?,                   // the camera it plays through (cameras.js) and the screen it is made for
 *                                         // (game/screen.js): each level carries the screen, and the game
 *     xr?: true | { move?, turn?, … },    // played in a headset (scene/channels/xr.js): each stage level carries it, so
 *                                         // its page opens a session that plays the game, the hero's hands on the
 *                                         // controllers
 *   }
 *
 * `resolveLevel(world, id)` answers the level recipe `layLevel` reads, the town's recipe (its castle in it), the
 * level's whole style, who built what, and its ledger. Pure: the same world resolves the same levels.
 */
import { readDelivery } from './delivery-goal.js';
import { readLairRun } from './lair.js';
import { readBackdrop as readPaintedBackdrop } from '../matte-paint/backdrop.js';
import { readInfiltration } from './infiltration-words.js';
import { readScript } from './script.js';
import { readMission as readSpaceMission } from '../campaign/mission.js';
import { readStage } from '../campaign/stage.js';
import { readLessonBrief } from './lesson-brief.js';
import { withMissions } from '../campaign/designer.js';
import { readFlightGoal } from './flight-goal.js';
import { readOperation } from './frame-goal.js';
import { FACILITIES, FACILITY_IDS } from '../era/facilities.js';
import { readLayouts } from '../era/room-layouts.js';
import { readShift } from './kitchen-shifts.js';
import { readWorldRoll } from './roll-lower.js';
import { readObstacles } from './roll-course.js';
import { THEMES } from '../../mana-ui/theme.js';
import { STAGE_KITS, resolveKitId, stageKit, isGroundKit, GROUND_KITS, roomKitDoor } from '../era/stage.js';
import { readPlayer } from './player-profile.js';
import { directLevelScene } from '../shoot/exchange.js';
import { readScenes } from '../playscape/ui/scenes.js';
import { readStory, readGameQuests, toWrite } from './story.js';
// the story as the world holds it: the moments written (`story`: what is bound, laid and played) and, apart, the ones
// still to write (`toWrite`: placed for their brief, laid nowhere). A story with none to write is as it always read
const storyParts = (M) => { const open = M.filter(toWrite); return open.length ? { story: M.filter((m) => !toWrite(m)), toWrite: open } : { story: M }; };
import { readBattles } from './battles.js';
import { readOutTrail } from '../era/out-trail.js';
import { readLocalMeru } from '../local-meru/plan.js';
import { readTownPlan } from '../era/out-town.js';
import { readCastlePlan } from '../era/out-castle.js';
import { readLevel } from '../level/graph.js';
import { LAND_FORMS, LAND_FORM_IDS } from '../era/out-land.js';
import { landToLevel } from './nature.js';
import { tunnelBuilding } from './tunnel-buildings.js';
import { readWcd } from '../wcd/wcd.js';
import { readComplex } from '../network/complex.js';
import { readQow } from '../qow/qow.js';
import { readMainQuest, mainQuestContext } from './main-quest.js';
import { readGameBrief } from './gmn.js';
import { readBackdrop } from '../lorecube/backdrop.js';
import { readIntake } from './intake.js';
import { readCredits } from './credits.js';
import { readRail } from './rails.js';
import { readBox } from './metroidvania/box.js';
import { isCastle, readCastle, layCastle, segmentsOf } from './metroidvania/castle.js';
import { readMegaworld } from './megaworld.js';
import { deliveryLevel, readLoop } from './core-loop.js';
import { readBookSkin } from './book-skin.js';
import { tunnelTech } from './tunnel-tech.js';
import { craftTech } from './tech-crafter.js';
import { readTechDirection, USES_BY_LIST } from './tech-direction.js';
import { INTEREST } from '../playscape/objects/laws.js';
import { composeLook } from './tunnel-land.js';
import { readMapPaint } from '../level/map-paint.js';
import { readPaletteSpec, solvePalette, scriptShift } from '../color-theorist/solve.js';
import { paletteLook } from '../color-theorist/look.js';
import { pixelPalette } from '../color-theorist/adapters.js';
import { readPixelLook, isPixelLens } from '../scene/pixel-lens.js';
import { STARTER_BLOCKS } from '../era/tech-blocks.js';
import { readBlock, FINISHES } from '../era/blocks.js';
import { readCharacters } from './characters.js';
import { readScreen } from '../game/screen.js';
import { readRunner } from '../worlds/controllable/runner.js';
import { readEquipment } from './equipment.js';
import { readMade } from './made.js';
import { readQuick, LEVEL_GOAL_PARTS } from './quick.js';
import { rideRowOf } from '../vehicle-registry/ride.js';
import { readEscapeGoal } from './escape.js';
import { readErrands } from './errand.js';
import { readFactions } from './factions.js';
import { readLaw, lawBestiary } from './law.js';
import { readShops } from './shops.js';
import { readMunicipal } from './municipal.js';
import { readUnlocks } from './unlocks.js';
import { readFoot } from './foot.js';
import { readHidden } from './hidden-stars.js';
import { readGauntletGoal } from './gauntlet.js';
import { readBestiary, readLevelFoes, bestiaryOf } from './foes.js';
import { readLevelStreet, brawlStreet } from './brawl-cast.js';
import { readCourse } from './course.js';
import { readBossWin } from './first-level.js';
import { readIntent, cubeOfWorld } from './intent.js';
import { concernIds } from './concerns.js';
import { LAID, groundLays, fieldSite, boardSite, loopSite, arenaSite } from './lay-concerns.js';
import { tunnelArena } from './tunnel-arena.js';
import { WEAPON_ROLES } from './weapon-roles.js';
import { readFeel } from './feel/lower.js';
import { readJuiceStyle } from '../scene/juice-style.js';
import { readGameTempo } from './tempo.js';
import { readGameKeying } from './keying.js';
import { readGameArsenal, arsenalOfGame } from './arsenal.js';
import { readTrees } from './trees/tree.js';
import { readFights } from './fights.js';
import { readTasks } from './task-read.js';
import { readLoadout } from './carried.js';
import { readStyleMeter } from './style-meter.js';
import { readSound } from './sound-sheet.js';
import { readMusic } from './audio-direction.js';
import { readGameGrade } from './grade.js';
import { validateFire } from '../fire/fire.js';
import { levelFrame, GROUND_CELL } from '../level/ground.js';
import { sequentialOrder } from '../level/sequential.js';
import { CAMERAS } from './cameras.js';
import { readMechanics } from './mechanics.js';
import { readWeather } from '../weather/weather.js';
import { readHour } from '../era/geocube-hours.js';
import { readClouds } from '../matte-paint/sky.js';
import { readAtmosphere } from '../scene/channels/atmosphere.js';
import { readCone } from '../scene/channels/view-cone.js';
import { readFinish } from '../scene/page-light.js';
import { readGeocube, cubeStreetLook, cubeInEra } from '../era/geocube.js';
import { readEra } from '../era/eras.js';
import { PROGRAM_IDS } from '../era/programs.js';
import { STRUCTURE_RAILS, hasStructureRails } from '../era/out-structures.js';
import { civilizationGrammar } from '../city/plan/civilization.js';
import { TRACK_FORMS } from '../roads/track.js';
import { COURSE_PRESETS } from '../roads/course.js';
import { SETS, TRACK_BLOCKS } from '../roads/set-pieces.js';
import { readStands } from '../stadium/stand.js';
import { readVenue } from '../stadium/venue.js';
import { LANDS, SETTLEMENTS } from '../roads/surrounds.js';
import { RACE_MOOD_IDS } from '../roads/race-mood.js';
import { readLanguage } from '../roads/track-language.js';
import { readItems } from '../roads/kart-items.js';
import { readFront } from '../game/play-front.js';
import { readFlow, FLOW_IN_PLAY } from '../game/flow.js';
import { readSetup } from './setup.js';
import { readUi } from '../playscape/ui/interface-look.js';
import { readMinigameBook, minigamesOfWords } from './minigames.js';
import { readMounts } from '../worlds/mount-units.js';
import { validateAirspace, isSpace } from '../skyscape/airspace.js';
import { MAP_FORMS } from '../skyscape/map.js';
import { FRAME_FIELDS } from '../assault-frame/field.js';
import { readGeotown, GEOTOWN_ROUTES } from '../geotown/read.js';
import { TOWN_PLACES } from './task-read.js';
import { readGeocity } from '../geocity/metro.js';
import { campaignForWorld } from './side-map/campaign.js';
import { readSideMap } from './side-map/zones.js';
/** The uses a town level opens at their doors when it names none: a shop, the hall (an old town's church), a dwelling. */
export const GEOTOWN_ENTER = Object.freeze(['shop', 'hall', 'dwelling']);
// the evocations a geocity level may be (geocity/metro.js EVOKES): a district, never the metro or its skyline
export const GEOCITY_LEVEL_EVOKES = Object.freeze(['neighbourhood', 'corridor', 'segment']);
import { readBuildingParked } from '../vehicle-registry/parked.js';
import { readIndustrial } from './industrial-words.js';
import { readGrid } from '../level/grid.js';
import { readSketch } from '../level/map-sketch.js';
import { readPlay } from '../level/play-layer.js';
import { zoneOf } from '../level/zones.js';
import { DRESSES } from '../gameroom/dress.js';
import { readArea } from '../gameroom/area.js';
import { BOSS_IDS } from './bosses.js';
import { readMission } from '../mission/brief.js';
import { loadoutOf } from './loadout.js';
// (the flight map's forms: a frame level's map may name a field's own besides, assault-frame/field.js)
const SKY_MAP_FORMS = Object.keys(MAP_FORMS);

/** The style: the ground, and who builds on it unless a place says otherwise. */
export const WORLD_STYLE = Object.freeze({
  kit: 'the stage kit its open ground is drawn in: palette, tiles, light, flora',
  civilization: 'the civilization that builds where no other is named',
  trail: 'the ground\'s character on a trail: run, heartbeat, bumpiness',
  meru: 'how a climb is built: its preset',
  land: `the land's forms, each a variant and a step from little to many (${LAND_FORM_IDS.join(', ')}); the kit's own where left out`,
  weather: 'the sky: a climate\'s name or { climate, dwell?, blend?, start?, surface? }; a level or section may name its own',
  geocube: 'a geocube that paints the level once: its look on every section naming no kit; the level\'s keys win',
  terrain: 'which of the geocube\'s terrains (its heartbeat\'s when left out, else the cube\'s own)',
  domain: 'or one of the cube\'s levels (its domains)',
  hour: 'the cube lit at an hour: dawn, noon, dusk, night… or 0-24',
  // (a town's and a district's: the geocube's own words for its sky, its air, its finish and its view cone, carried as its hour is)
  clouds: 'a town\'s or a district\'s clouds: fair, overcast, storm…',
  air: 'its air: haze, mist, fog',
  finish: 'its finish: true (tone, sky in glass, bloom)',
  cone: 'its view cone: true or a reach (m)',
  look: 'the look in words ("a grounded frontier of rust plains…", or { intent, seed? }): tunnelled from the kit, the ground drawn in it',
  pixel: 'the pixel look: true (4) or 2 to 8 screen pixels a drawn one; or the lens { lines?, colors?, palette? (\'auto\' | \'world\' | colours), outline?, snap? } ({}: 320×180, 32 colours read from the level, bodies outlined, the camera in whole pixels)',
  horizon: 'a painted backdrop behind every trail (matte-paint/backdrop.js): true or { peaks, snow, trees, mist, landmark (\'ahead\': the place the walk leads to, on its horizon), falls, lake, planet }',
  scenery: 'the land behind a side strip\'s lane: one of era/geocube-side.js SCENERIES, or a list laid segment by segment',
  // (a spec recolours the kit or the look, and skins the game's HUD; false keeps the kit's own: color-theorist/)
  palette: 'pick_palette\'s spec, or false',
});
/** A civilization: what it builds, and how. */
export const CIVILIZATION = Object.freeze({
  name: 'what it is called',
  anchor: 'its building language (an anchor structure, or its elements); the kit\'s own when left out',
  fort: 'the fortification its castles raise (crenellated, battered, or its elements)',
  town: 'how it lays out a town: length, sway, branches, levels, back, farms, heartbeat, secondary',
  castle: 'how it raises a castle: size, wards, rise',
  builds: 'what it builds, in words ("a modular sci-fi habitat", or { intent, seed? }): tunnelled through its blocks into its building language, from its anchor when one is named',
  technology: 'its technology: { finish?, blocks?: { <id>: block }, direction?, things?, vehicles?, structures?, weapons? }, each list a { <id>: words | { intent, seed?, rank?, use? } }: its machines (things) tunnelled, its vehicles, tech-structures and weapons crafted, each into a block its library keeps; direction (tech-direction.js) the style, motif, elements, tone and team colour they share',
});
const GROUPS = Object.freeze({
  trail: ['run', 'heartbeat', 'bumpiness'],
  meru: ['preset'],
  town: ['length', 'sway', 'branches', 'levels', 'back', 'farms', 'heartbeat', 'secondary'],
  castle: ['size', 'wards', 'rise'],
});
// how a world's levels join in play (cosmos space.topology); absent: a line, each level after the one before it
export const TOPOLOGIES = Object.freeze({
  linear: 'a line: each level opens when the one before it is beaten, picked from the list',
  interconnected: 'a map: every link runs both ways, a level is left by one of its exits and the game travels on; a link can be locked by a key found in another level',
});
// how a crossing is made (a link's `by`): what carries the party, and what the trip shows (game/play-shell.js)
export const CROSSINGS = Object.freeze({ ship: 'by sea, aboard a ship', airship: 'by air, aboard an airship' });
export const LINK_KINDS = Object.freeze({ road: 'the walk goes on: the next level starts where this one leaves', gate: 'a door between them: a portal, a stair down, a boat' });
/** Not on the ground and not built yet: named so a world can say it, left open (none today). */
export const RESERVED = Object.freeze([]);
/** The slots a world's bible names open while the world leaves them out: its characters and its systems. */
export const OPEN_SLOTS = Object.freeze(['characters', 'mechanics', ...RESERVED]);
/** What a civilization's technology lists: its machines (the technology tunnel), then what the crafter makes, by kind. */
export const CRAFTED = Object.freeze({ vehicles: 'vehicle', structures: 'structure', weapons: 'weapon' });
const TECH_LISTS = ['things', ...Object.keys(CRAFTED)];
/** The civilization a world without any keeps: the kit's own language, crenellated. */
export const NATIVE = 'native';

const ID = /^[a-z][a-z0-9-]{0,47}$/;
// mode, review and brief are the workflow's (review.js, compose.js): read there, carried here
const KEYS = ['player', 'id', 'name', 'seed', 'mode', 'review', 'brief', 'gameBrief', 'backdrop', 'intake', 'credits', 'rail', 'megaworld', 'campaign', 'made', 'missions', 'quick', 'ride', 'intent', 'feel', 'foot', 'arsenal', 'juice', 'tempo', 'keying', 'grade', 'camera', 'screen', 'hud', 'topology', 'style', 'civilizations', 'levels', 'links', 'start', 'hub', 'characters', 'equipment', 'mechanics', 'battles', 'minigames', 'mounts', 'roll', 'moves', 'foes', 'story', 'quests', 'front', 'ui', 'flow', 'setup', 'wcd', 'qow', 'book', 'errands', 'factions', 'law', 'shops', 'municipal', 'hidden', 'unlocks', 'xr', 'mainQuest', 'loop', 'room', 'sound', 'music', 'fights', 'loadout', 'styleMeter', 'trees', ...RESERVED];
/** The recipe's own keys, read here (the chapter registry, chapters.js, gives each its chapter). */
export const GAMEWORLD_KEYS = Object.freeze([...KEYS]);
// THE HUD'S LOOK (`hud`): a mana-ui theme preset its levels' HUD wears (mana-ui/theme.js: a bare HUD's parts on the scene
// itself, no cards; adventure is an action game's), and the play shell beside it (its pause on Esc, no menu button under a
// mouse)
function readHudLook(v) {
  if (typeof v !== 'string' || !THEMES[v]) throw new Error(`gameworld: hud is the look its HUD wears, a mana-ui theme: ${Object.keys(THEMES).join(', ')}`);
  return v;
}
const LEVEL_KEYS = ['name', 'seed', 'style', 'walk', 'ground', 'places', 'scenes', 'opening', 'building', 'city', 'roadway', 'arena', 'deathmatch', 'mash', 'race', 'airspace', 'runner', 'goal', 'foes', 'geotown', 'geocity', 'glyphs', 'course', 'obstacles', 'street', 'mission', 'industrial', 'kitchen', 'sidemap', 'metroidvania', 'segment', 'infiltration', 'script'];
// a glyph-map level (level/grid.js, level/grid-scene.js): its grid and the stage's own words every tile takes
// a glyph-map level's grid (level/grid.js): its rows, key and regions, or its plan and segments (level/plan.js), and
// `cliffs` (its regions' steps stood as cliffs, level/map-cliffs.js)
export const GRID_OF_GLYPHS = Object.freeze(['tile', 'rows', 'key', 'regions', 'plan', 'segments', 'cliffs']);
export const gridOfGlyphs = (g) => Object.fromEntries(GRID_OF_GLYPHS.filter((k) => g[k] !== undefined).map((k) => [k, g[k]]));
// (`zoned`: a planned map built a segment a page, each segment a zone the player crosses into at the plan's gates:
// level/zones.js, the world map of linked maps)
// (`sketch`: the planned map decided in miniature before it is built, level/map-sketch.js: its concept, its segments'
// ground, heights and marks; read by the miniature, not yet by the build)
// (`far`: a zoned map's pages see the rest of the map far off, level/far-view.js)
// (`backdrop`: the map's painted backdrop, matte-paint/backdrop.js; a world's style.horizon lays it on every map too)
const GLYPHS_LEVEL_KEYS = ['paint', 'tile', 'rows', 'key', 'regions', 'plan', 'segments', 'cliffs', 'kit', 'biocube', 'grass', 'wind', 'shrubs', 'zoned', 'apron', 'sketch', 'far', 'play', 'ways', 'hats', 'backdrop', 'era', 'crowns', 'wet', 'lair'];
// an airspace level (skyscape/airspace.js): the map, its ground and its course, as the airspace kind takes them; its sky
// (skyscape/sky.js: the weather it is flown in)
// (its `lesson`: a flying lesson's brief, told before it is flown: gameworld/lesson-brief.js)
const AIRSPACE_LEVEL_KEYS = ['map', 'ground', 'space', 'course', 'assist', 'airframe', 'rail', 'cockpit', 'briefing', 'sky', 'lesson', 'scroll', 'frame'];
// a roadway level (roads/track.js): a lap or a stage, its course (a preset's name or a spec), the land dressed, and its
// kit (roads/track-kit.js): true, the world's (or the level's) look; a kit's id; a look in words ({ look }); absent,
// the roadway's own tiles; and
// its scape (roads/trackscape-dress.js): true, or { set?: 'gt' | 'kart', seed?, landmark?, surrounds? }, the track dressed
// where a driver looks (its surrounds: the land beyond the venue, roads/surrounds.js); and its mood
// (roads/race-mood.js: golden, dusk, night, rain, night-rain: the light it is raced in)
const ROADWAY_LEVEL_KEYS = ['form', 'course', 'dress', 'kit', 'scape', 'mood', 'language', 'items'];
// a city level (city/plan/): the plan's own settings, who builds it, and the segments it is entered at and left from
const CITY_LEVEL_KEYS = ['grammar', 'seed', 'board', 'spine', 'districts', 'sites', 'transit', 'lots', 'segments', 'cars', 'play', 'look', 'paint', 'civilization', 'from', 'to', 'stalker'];
// (a building use's plan, era/programs.js: storeys, wings, loading and bays for an office, a lab building, a warehouse)
const BUILDING_KEYS = ['use', 'facility', 'seed', 'rooms', 'add', 'kit', 'geocube', 'goal', 'from', 'civilization', 'ref', 'storeys', 'wings', 'loading', 'bays', 'parked', 'complex', 'plot', 'fight', 'layouts', 'scale', 'vents', 'windows', 'atmosphere', 'fire', 'grade', 'gate'];
// a building level that is several buildings (network/complex.js): its own, or its dungeon's spaces on it
const COMPLEX_LEVEL_KEYS = ['buildings', 'campus', 'network', 'yard', 'from', 'to'];
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** A level's seed from its world's and its own id: FNV-1a, folded to 1…9973. */
export function levelSeed(worldSeed, id) {
  let h = 2166136261;
  for (const c of `${worldSeed}:${id}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return (h % 9973) + 1;
}

const group = (k, v, at) => {
  if (!isObj(v)) throw new Error(`gameworld: ${at} is { ${GROUPS[k].join(', ')} }`);
  for (const g of Object.keys(v)) if (!GROUPS[k].includes(g)) throw new Error(`gameworld: ${at}.${g} is not a ${k} setting a world hands down (${GROUPS[k].join(', ')})`);
  return { ...v };
};
// the words a town's or a district's geocube takes from its level's style: its hour, its clouds, its air, its finish (the
// manifest's `light.finish`) and its view cone; a word the style leaves out is not carried (an absent one adds nothing)
export function skyOfStyle(style) {
  const out = {};
  for (const k of ['hour', 'clouds', 'air', 'cone']) if (style[k] !== undefined) out[k] = style[k];
  if (style.finish !== undefined) out.light = { finish: style.finish };
  return out;
}
// a style (the world's or a level's)
function readStyle(s, at) {
  if (s === undefined) return {};
  if (!isObj(s)) throw new Error(`gameworld: ${at} is { ${Object.keys(WORLD_STYLE).join(', ')} }`);
  const out = {};
  for (const [k, v] of Object.entries(s)) {
    if (!WORLD_STYLE[k]) throw new Error(`gameworld: ${at}.${k} is not part of the style (${Object.keys(WORLD_STYLE).join(', ')})${CIVILIZATION[k] ? `; ${k} belongs to a civilization` : ''}`);
    if (k === 'kit') {
      const id = resolveKitId(v);
      // one rule for open ground (era/stage.js isGroundKit): a room kit passed the old "has a shell" check and crashed the
      // natural world's reader on every readout
      if (!isGroundKit(id)) throw new Error(`gameworld: ${at}.kit ${stageKit(id) ? roomKitDoor(v) : `'${v}' is not a stage kit`} (open ground: ${GROUND_KITS.join(', ')})`);
      out.kit = id;
    } else if (k === 'land') out.land = readLand(v, `${at}.land`);
    else if (k === 'weather') { try { out.weather = readWeather(v, `${at}.weather`); } catch (e) { throw new Error(`gameworld: ${e.message}`); } }
    else if (k === 'look') out.look = intentOf(v, `${at}.look`);
    else if (k === 'hour') { try { readHour(v); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); } out.hour = v; }
    else if (k === 'clouds' || k === 'air' || k === 'finish' || k === 'cone') {
      try { k === 'clouds' ? readClouds(v) : k === 'air' ? readAtmosphere(v) : k === 'finish' ? readFinish({ finish: v }) : readCone(v); } catch (e) { throw new Error(`gameworld: ${at}.${e.message.replace(/^(light\.finish|clouds|air|cone)\b:?\s*/, `${k}: `)}`); }
      out[k] = v;
    }
    else if (k === 'horizon') { try { readPaintedBackdrop(v, `${at}.horizon`); } catch (e) { throw new Error(`gameworld: ${e.message.replace(/^stage: /, '')}`); } out.horizon = v; }
    else if (k === 'palette') { try { out.palette = readPaletteSpec(v, `${at}.palette`); } catch (e) { throw new Error(`gameworld: ${e.message}`); } }
    else if (k === 'pixel') { try { out.pixel = readPixelLook(v, `${at}.pixel`); } catch (e) { throw new Error(`gameworld: ${e.message}`); } }
    else if (GROUPS[k]) out[k] = group(k, v, `${at}.${k}`);
    else out[k] = v;
  }
  // the pixel lens drawn in the world's palette (`palette: 'world'`): the color theorist's ramps at the lens's size,
  // written here so the recipe holds the colours the page draws in (scene/pixel-lens.js)
  if (isPixelLens(out.pixel) && out.pixel.palette === 'world') {
    if (!isObj(out.palette)) throw new Error(`gameworld: ${at}.pixel.palette 'world' draws in the world's palette: give ${at}.palette (pick_palette's spec), or leave it 'auto'`);
    out.pixel = { ...out.pixel, palette: pixelPalette(solvePalette(out.palette), out.pixel.colors) };
  }
  return out;
}
// the land: each form a variant, a step from little to many (0…1), or both
function readLand(v, at) {
  if (!isObj(v)) throw new Error(`gameworld: ${at} is { ${LAND_FORM_IDS.join(', ')} }`);
  const out = {};
  for (const [f, x] of Object.entries(v)) {
    if (!LAND_FORMS[f]) throw new Error(`gameworld: ${at}.${f} is not a land form (${LAND_FORM_IDS.join(', ')})`);
    const o = typeof x === 'string' ? { variant: x } : typeof x === 'number' ? { many: x } : isObj(x) ? { ...x } : null;
    if (!o) throw new Error(`gameworld: ${at}.${f} is a variant, a step from little to many (0…1), or { variant, many }`);
    for (const k of Object.keys(o)) if (!['variant', 'many'].includes(k)) throw new Error(`gameworld: ${at}.${f}.${k} is not a land setting (variant, many)`);
    if (o.variant !== undefined && !LAND_FORMS[f].variants[o.variant]) throw new Error(`gameworld: ${at}.${f}.variant '${o.variant}' is not a ${f} (${Object.keys(LAND_FORMS[f].variants).join(', ')})`);
    if (o.many !== undefined && !(typeof o.many === 'number' && o.many >= 0 && o.many <= 1)) throw new Error(`gameworld: ${at}.${f}.many is a step from little (0) to many (1)`);
    out[f] = o;
  }
  return out;
}
// a civilization
function readCivilization(c, at) {
  if (!isObj(c)) throw new Error(`gameworld: ${at} is { ${Object.keys(CIVILIZATION).join(', ')} }`);
  const out = { fort: 'crenellated' };
  for (const [k, v] of Object.entries(c)) {
    if (!CIVILIZATION[k]) throw new Error(`gameworld: ${at}.${k} is not part of a civilization (${Object.keys(CIVILIZATION).join(', ')})${k === 'characters' || k === 'people' ? '; its people are left open for now' : ''}`);
    out[k] = GROUPS[k] ? group(k, v, `${at}.${k}`) : v;
  }
  if (out.builds !== undefined) out.builds = intentOf(out.builds, `${at}.builds`);
  if (out.technology !== undefined) {
    const T = out.technology;
    if (!isObj(T)) throw new Error(`gameworld: ${at}.technology is { finish?, blocks?, direction?, ${TECH_LISTS.join('?, ')}? }`);
    for (const k of Object.keys(T)) if (!['finish', 'blocks', 'direction', 'research', 'doctrines', ...TECH_LISTS].includes(k)) throw new Error(`gameworld: ${at}.technology.${k} is not a technology setting (finish, blocks, direction, research, doctrines, ${TECH_LISTS.join(', ')})`);
    if (T.doctrines !== undefined && !(Array.isArray(T.doctrines) && T.doctrines.length && T.doctrines.every((d) => typeof d === 'string' && ID.test(d)))) throw new Error(`gameworld: ${at}.technology.doctrines is a list of the doctrines it may choose before a skirmish (economy, aggression, fortress, science)`);
    if (T.research !== undefined) readResearch(T.research, `${at}.technology.research`);
    if (T.finish !== undefined && !FINISHES[T.finish]) throw new Error(`gameworld: ${at}.technology.finish '${T.finish}' is not a finish (${Object.keys(FINISHES).join(', ')})`);
    if (T.blocks !== undefined && !isObj(T.blocks)) throw new Error(`gameworld: ${at}.technology.blocks is { <id>: block }`);
    // every list is { <id>: words }: one library, so a crafted thing's id names it alone (things keep their old
    // standing: one may share a block's id and stand in for it)
    const named = new Map(Object.keys(T.blocks ?? {}).map((id) => [id, 'blocks']));
    const list = (k) => Object.fromEntries(Object.entries(T[k] ?? {}).map(([id, v]) => {
      if (!ID.test(id)) throw new Error(`gameworld: ${at}.technology.${k} '${id}': an id is a short lower-case name`);
      if (named.has(id) && (k !== 'things' || named.get(id) !== 'blocks')) throw new Error(`gameworld: ${at}.technology.${k} '${id}' is already named in ${named.get(id)}: an id names one thing in the civilization's library`);
      named.set(id, k);
      // a crafted thing may say how much it matters (its interest rank) and how it is met (its use); a machine is
      // words, as it always was
      if (k !== 'things' && isObj(v) && (v.rank !== undefined || v.use !== undefined)) {
        if (v.rank !== undefined && !INTEREST[v.rank]) throw new Error(`gameworld: ${at}.technology.${k}.${id}.rank '${v.rank}' is not an interest rank (${Object.keys(INTEREST).join(', ')})`);
        if (v.use !== undefined && !USES_BY_LIST[k].includes(v.use)) throw new Error(`gameworld: ${at}.technology.${k}.${id}.use '${v.use}' is not a use for its ${k} (${USES_BY_LIST[k].join(', ')})`);
        const { rank, use, ...rest } = v;
        return [id, { ...intentOf(rest, `${at}.technology.${k}.${id}`), ...(rank !== undefined ? { rank } : {}), ...(use !== undefined ? { use } : {}) }];
      }
      return [id, intentOf(v, `${at}.technology.${k}.${id}`)];
    }));
    for (const k of TECH_LISTS) if (T[k] !== undefined && !isObj(T[k])) throw new Error(`gameworld: ${at}.technology.${k} is { <id>: words | { intent, seed? } }`);
    out.technology = { finish: T.finish ?? 'alloy', blocks: { ...(T.blocks ?? {}) }, things: list('things'), ...Object.fromEntries(Object.keys(CRAFTED).filter((k) => T[k] !== undefined).map((k) => [k, list(k)])), ...(T.direction !== undefined ? { direction: readTechDirection(T.direction, `${at}.technology.direction`) } : {}), ...(T.research !== undefined ? { research: T.research } : {}), ...(T.doctrines !== undefined ? { doctrines: [...T.doctrines] } : {}) };
  }
  return out;
}
// a civilization's own research, its steps in a skirmish (board/board-rts-tech.js): shape only; what a step opens and
// follows is read against what it fields there
const RESEARCH_KEYS = ['name', 'after', 'opens', 'cost', 'time', 'buff'], BUFF_KEYS = ['who', 'atk', 'rate', 'speed', 'ward', 'range'];
function readResearch(R, at) {
  const shape = `${at} is { <id>: { name?, after?: <step or building> | [..], opens?: [<crafted id>, ..], cost?, time?, buff?: { who?, atk?, rate?, speed?, ward?, range? } } }`;
  if (!isObj(R)) throw new Error(`gameworld: ${shape}`);
  for (const [id, r] of Object.entries(R)) {
    if (!ID.test(id)) throw new Error(`gameworld: ${at} '${id}': an id is a short lower-case name`);
    if (!isObj(r)) throw new Error(`gameworld: ${shape}`);
    for (const k of Object.keys(r)) if (!RESEARCH_KEYS.includes(k)) throw new Error(`gameworld: ${at}.${id}.${k} is not part of a step (${RESEARCH_KEYS.join(', ')})`);
    if (r.name !== undefined && (typeof r.name !== 'string' || !r.name.trim())) throw new Error(`gameworld: ${at}.${id}.name is a few words`);
    for (const k of ['after', 'opens']) if (r[k] !== undefined && !([].concat(r[k]).length && [].concat(r[k]).every((x) => typeof x === 'string' && ID.test(x)))) throw new Error(`gameworld: ${at}.${id}.${k} is an id or a list of them`);
    for (const k of ['cost', 'time']) if (r[k] !== undefined && !(Number.isFinite(r[k]) && r[k] >= 0 && r[k] <= 2000)) throw new Error(`gameworld: ${at}.${id}.${k} is 0 to 2000`);
    if (r.buff !== undefined) {
      if (!isObj(r.buff)) throw new Error(`gameworld: ${at}.${id}.buff is { who?, atk?, rate?, speed?, ward?, range? }`);
      for (const k of Object.keys(r.buff)) if (!BUFF_KEYS.includes(k)) throw new Error(`gameworld: ${at}.${id}.buff.${k} is not part of a buff (${BUFF_KEYS.join(', ')})`);
      for (const k of BUFF_KEYS.slice(1)) if (r.buff[k] !== undefined && !(Number.isFinite(r.buff[k]) && r.buff[k] > 0 && r.buff[k] <= 4)) throw new Error(`gameworld: ${at}.${id}.buff.${k} is a factor (range: metres added), above 0 to 4`);
    }
  }
}
const intentOf = (v, at) => {
  const o = typeof v === 'string' ? { intent: v } : isObj(v) ? { ...v } : null;
  if (!o || typeof o.intent !== 'string' || !o.intent.trim()) throw new Error(`gameworld: ${at} is a few words, or { intent, seed? }`);
  for (const k of Object.keys(o)) if (!['intent', 'seed'].includes(k)) throw new Error(`gameworld: ${at}.${k} is not an intent setting (intent, seed)`);
  return o;
};
const slugOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').filter((w) => !['a', 'an', 'the', 'of', 'and', 'with'].includes(w)).slice(0, 4).join('-');
// the tunnels a world reads run once per what they are given: the same words, seed and blocks tunnel the same way
const TUNNELS = new Map();
const once = (key, fn) => { if (!TUNNELS.has(key)) { if (TUNNELS.size > 256) TUNNELS.clear(); TUNNELS.set(key, fn()); } return TUNNELS.get(key); };
/** A look from words, on a base kit: the kit id it registers under, and what its tunnel did. */
const lookFor = (look, base, seed, name) => {
  const L = once(JSON.stringify(['l', look, base, seed, name]), () => composeLook(look.intent, { seed: look.seed ?? seed, base, name }));
  composedFrom(L.id, base, { look: look.intent, seed: look.seed ?? seed, base, name });
  return { kit: L.id, look: { ...look, base: L.base, id: L.id, tunnel: logOf(L.record) } };
};
/** A level's cube in the level's palette (the world's, moved by the level's shift): the color theorist decides the
 * cube's colours from the same spec the HUD and the bible read, so the room, the land and the game are one solve. A
 * world with no palette (or `false`) leaves the cube as it is. */
export const cubeInPalette = (cube, palette) => {
  if (cube === undefined || !isObj(palette)) return cube;
  const { script: _s, ...p } = palette;
  return { ...(typeof cube === 'string' ? { from: cube } : cube), palette: p };
};

/** A palette on a kit (color-theorist/look.js): the kit id the recoloured look registers under, and what it read. */
const paletteFor = (spec, base, name) => {
  // a nature or jungle kit is painted by its card, not by ramps: its kit stays, and its stages carry the palette
  // (levels.js; color-theorist/recolour.js)
  if (['nature', 'jungle'].includes(stageKit(base)?.shell)) {
    const K = solvePalette(spec === 'auto' ? {} : spec);
    return { colours: { palette: K.id, base, scheme: K.read.scheme, key: K.read.key, painted: true } };
  }
  const P = once(JSON.stringify(['p', spec, base, name]), () => {
    try { return paletteLook(spec === 'auto' ? {} : spec, { base, name }); } catch (e) { throw new Error(`gameworld: ${e.message}`); }
  });
  composedFrom(P.id, base, { palette: spec === 'auto' ? {} : spec, base, name });
  return { kit: P.id, colours: { palette: P.contract.id, look: P.id, base: P.base, scheme: P.contract.read.scheme, key: P.contract.read.key, laws: P.laws.filter((l) => !l.ok).map((l) => l.law), tweaks: P.tweaks } };
};
// THE RECIPES of the looks a world composed, by the kit id each registers under: a stored stage names its kit by id, and
// the look registry is the process's own, so a stage drawn in a composed look (from words, a palette, or both) carries
// the chain that composes its kit again (`looks`, read by the scene: color-theorist/look.js ensureLooks).
// Content-addressed like the registry.
const COMPOSED = new Map();
function composedFrom(id, base, recipe) { if (!COMPOSED.has(id)) COMPOSED.set(id, [...(COMPOSED.get(base) ?? []), { id, ...recipe }]); }
/** The recipes that compose a kit id, base first, when the world composed it (else null: a written kit). */
export const looksOfKit = (id) => COMPOSED.get(id) ?? null;
/** What a tunnel did, for the bible and the graph: the traits it read, its passes, its gaps. */
const logOf = (r) => ({ intent: r.intent, seed: r.seed, traits: r.read.traits.map((t) => t.id), unread: r.read.unread, passes: r.passes.length, tweaks: r.passes.flatMap((p) => p.changed ?? []), gaps: r.gaps.map(({ trait, why, proposal }) => ({ trait, why, proposal })), held: r.held, complete: r.complete });
// a civilization's tunnels: its building language from its words, its things from theirs, in its library
/** A civilization's library: the starter blocks, then its own (each named by its key), checked against the rest. */
export function civLibrary(C) {
  const library = { ...STARTER_BLOCKS };
  for (const [id, B] of Object.entries(C.technology?.blocks ?? {})) { library[id] = { ...B, id }; readBlock(library[id], library); }
  return library;
}
function tunnelCivilization(C, cid, kit, seed) {
  const out = { ...C }, library = civLibrary(C);
  if (C.builds) {
    const b = C.builds, r = once(JSON.stringify(['b', b, C.anchor ?? null, kit, Object.keys(library)]), () => tunnelBuilding(b.intent, { seed: b.seed ?? seed, base: C.anchor, kitId: kit, library }));
    if (C.anchor !== undefined) out.from = C.anchor;
    // the language the tunnel made: named and read by its words, no longer the seed it may have started from
    const { seeded: _s, ...anchor } = r.plan.anchor;
    out.anchor = { ...anchor, id: slugOf(b.intent) || `${cid}-language`, read: `${b.intent}: ${r.plan.read}` };
    out.fittings = r.plan.mounts;
    out.tunnel = logOf(r);
  }
  if (C.technology) {
    const things = {};
    for (const [id, t] of Object.entries(C.technology.things)) {
      const r = once(JSON.stringify(['t', id, t, Object.keys(library)]), () => tunnelTech(t.intent, { seed: t.seed ?? seed, id, library }));
      things[id] = { ...t, block: r.plan.block, tunnel: logOf(r) };
      library[id] = r.plan.block;
    }
    out.technology = { ...C.technology, things };
    // what the crafter makes: each in its kind's grammar, kept in the same library
    for (const [list, kind] of Object.entries(CRAFTED)) {
      if (!C.technology[list]) continue;
      const made = {};
      for (const [id, t] of Object.entries(C.technology[list])) {
        const r = once(JSON.stringify(['c', kind, id, t, Object.keys(library)]), () => craftTech(kind, t.intent, { seed: t.seed ?? seed, id, library }));
        const { block, form, variant, dials, carries } = r.plan;
        made[id] = { ...t, block, form, variant, dials, ...(carries ? { carries } : {}), tunnel: logOf(r) };
        library[id] = block;
      }
      out.technology[list] = made;
    }
  }
  return out;
}
// one style laid over another: the scalars replaced, the groups merged key by key
const over = (base, top) => {
  const out = { ...base };
  for (const [k, v] of Object.entries(top)) out[k] = k === 'land' ? Object.fromEntries([...new Set([...Object.keys(base.land || {}), ...Object.keys(v)])].map((f) => [f, { ...(base.land?.[f] || {}), ...(v[f] || {}) }])) : GROUPS[k] ? { ...(base[k] || {}), ...v } : v;
  // a geocube's terrain and its domain are one choice: the nearer one says it
  if (top.domain !== undefined && top.terrain === undefined) delete out.terrain;
  if (top.terrain !== undefined && top.domain === undefined) delete out.domain;
  return out;
};
// what `top` changes of `base`, as ledger entries
function differences(base, top, scope, at) {
  const out = [];
  for (const [k, v] of Object.entries(top)) {
    if (k === 'land') { for (const [f, o] of Object.entries(v)) for (const [g, w] of Object.entries(o)) if (!same(base.land?.[f]?.[g], w)) out.push({ scope, at, key: `land.${f}.${g}`, world: base.land?.[f]?.[g] ?? null, local: w }); }
    else if (GROUPS[k]) { for (const [g, w] of Object.entries(v)) if (!same(base[k]?.[g], w)) out.push({ scope, at, key: `${k}.${g}`, world: base[k]?.[g] ?? null, local: w }); }
    else if (!same(base[k], v)) out.push({ scope, at, key: k, world: base[k] ?? null, local: v });
  }
  return out;
}

/**
 * A NEW glyph-map level is drawn in the seventh generation, as a new geocube scene and a new map sketch are
 * (era/geocube.js stampMapEra): its `glyphs.era` written `gen-7` where the style's geocube paints it (no kit) and it names
 * no era. New is a level the stored world (`prior`) does not hold, so a level already made keeps the render it was made
 * in (a world re-sent whole keeps each held level's era where the new one names none); `era: 'gen-6'` asks for the
 * painted render. Stamped by design_game when it makes a world or is sent one whole.
 */
export function stampGlyphEra(world, prior = null) {
  if (!isObj(world) || !isObj(world.levels)) return world;
  let levels = null;
  for (const [id, L] of Object.entries(world.levels)) {
    if (!isObj(L) || !isObj(L.glyphs) || L.glyphs.era !== undefined || L.glyphs.kit !== undefined) continue;
    if ((L.style?.geocube ?? world.style?.geocube) === undefined) continue;
    const held = isObj(prior?.levels) && Object.hasOwn(prior.levels, id), was = held ? prior.levels[id]?.glyphs?.era : undefined;
    if (held && was === undefined) continue;
    (levels ??= { ...world.levels })[id] = { ...L, glyphs: { ...L.glyphs, era: held ? was : 'gen-7' } };
  }
  return levels ? { ...world, levels } : world;
}

/** Read a gameworld and say what is wrong. → { id, name, seed, style, civilizations, civIds, levels, ids, links, start }. */
const READ = Symbol('read gameworld');
/**
 * Civilizations read and tunnelled on their own, outside a world (a skirmish's sides, board/board-rts-tech.js): each as
 * readGameworld reads it, on the kit and seed given. → { civilizations, civIds }, the shape tech-direction.js reads.
 */
export function readCivilizations(civs, { kit = 'isekai-meadow', seed = 1 } = {}) {
  if (!isObj(civs) || !Object.keys(civs).length) throw new Error('gameworld: civilizations is { <id>: { name?, builds?, technology? } }, at least one');
  const civilizations = {}, civIds = Object.keys(civs);
  for (const id of civIds) {
    if (!ID.test(id)) throw new Error(`gameworld: civilization '${id}': an id is a short lower-case name (letters, digits, hyphens)`);
    civilizations[id] = { name: id, ...readCivilization(civs[id], `civilizations.${id}`) };
    if (civilizations[id].builds || civilizations[id].technology) civilizations[id] = tunnelCivilization(civilizations[id], id, kit, seed);
  }
  return { civilizations, civIds };
}

export function readGameworld(W) {
  if (W && W[READ]) return W;
  if (!isObj(W)) throw new Error('gameworld: a world is { id, name?, seed?, style?, civilizations?, levels, links?, start? }');
  // a space game's missions designed whole (campaign/designer.js): each read, the approved ones laid as their levels
  if (W.missions !== undefined && W.missions !== null) W = withMissions(W);
  for (const k of Object.keys(W)) if (!KEYS.includes(k)) throw new Error(`gameworld: '${k}' is not a world setting (settings: ${KEYS.join(', ')})`);
  for (const k of RESERVED) if (W[k] !== undefined && W[k] !== null) throw new Error(`gameworld: ${k} are not on the ground: the world leaves them open for now (null, or leave it out)`);
  if (typeof W.id !== 'string' || !ID.test(W.id)) throw new Error('gameworld: id is a short lower-case name (letters, digits, hyphens)');
  if (W.seed !== undefined && !Number.isFinite(W.seed)) throw new Error('gameworld: seed is a number');
  const seed = W.seed ?? 1;
  if (W.topology !== undefined && !TOPOLOGIES[W.topology]) throw new Error(`gameworld: topology is one of ${Object.entries(TOPOLOGIES).map(([k, v]) => `${k} (${v})`).join('; ')}`);
  if (W.camera !== undefined && !CAMERAS[W.camera]) throw new Error(`gameworld: camera is one of ${Object.entries(CAMERAS).map(([k, v]) => `${k} (${v})`).join('; ')}`);
  const screen = readScreen(W.screen, 'gameworld: screen');   // the screen it is made for (game/screen.js); null: none
  // the game room's look (gameroom/: the practice door's rooms): its dress, a trade or false (the greybox), and its area,
  // a name, an object over one, or false (the conceptual plane)
  if (W.room !== undefined) {
    if (!isObj(W.room)) throw new Error('gameworld: room is { dress?, area? } (gameroom/dress.js, gameroom/area.js): how the game room looks');
    for (const k of Object.keys(W.room)) if (k !== 'dress' && k !== 'area') throw new Error(`gameworld: room has no '${k}' (dress, area)`);
    if (W.room.dress !== undefined && W.room.dress !== false && !DRESSES[W.room.dress]) throw new Error(`gameworld: room.dress is ${Object.keys(DRESSES).join(', ')}, or false (the greybox)`);
    if (W.room.area !== undefined) readArea(W.room.area);
  }
  if (W.xr !== undefined && W.xr !== true && W.xr !== false && !isObj(W.xr)) throw new Error('gameworld: xr is true or { move?, turn?, snap?, … } (scene/channels/xr.js): every level played in a headset');

  // CIVILIZATIONS: as many as the world keeps; the kit's own when it keeps none
  if (W.civilizations !== undefined && (!isObj(W.civilizations) || !Object.keys(W.civilizations).length)) throw new Error('gameworld: civilizations is { <id>: { name?, anchor?, fort?, town?, castle?, builds?, technology? } }, at least one (or leave it out)');
  const civilizations = {}, civIds = Object.keys(W.civilizations ?? { [NATIVE]: {} });
  for (const id of civIds) {
    if (!ID.test(id)) throw new Error(`gameworld: civilization '${id}': an id is a short lower-case name (letters, digits, hyphens)`);
    civilizations[id] = { name: id, ...readCivilization((W.civilizations ?? { [NATIVE]: { name: 'the kit\'s own' } })[id], `civilizations.${id}`) };
  }
  const civ = (v, at) => { if (!civilizations[v]) throw new Error(`gameworld: ${at} '${v}' is not a civilization (civilizations: ${civIds.join(', ')})`); return v; };

  const style = { kit: 'isekai-meadow', civilization: civIds[0], ...readStyle(W.style, 'style') };
  civ(style.civilization, 'style.civilization');
  // a look in words is tunnelled from the kit it names (or the meadow) into a look of its own, drawn as a kit is
  if (style.look) Object.assign(style, lookFor(style.look, style.kit, seed, W.id));
  // a palette recolours the kit the world is drawn in (or the look its words composed): the stock kit is its start
  if (style.palette) Object.assign(style, paletteFor(style.palette, style.kit, W.id));
  // what a civilization says in words is tunnelled through its blocks, on the world's kit
  for (const id of civIds) if (civilizations[id].builds || civilizations[id].technology) civilizations[id] = tunnelCivilization(civilizations[id], id, style.kit, seed);
  if (!isObj(W.levels) || !Object.keys(W.levels).length) throw new Error('gameworld: levels is { <id>: { walk, … } }, at least one');
  // the BESTIARY (foes.js): the foe classes the world fields, each resolved once so a bad word says so here
  const quickGame = W.quick !== undefined && W.quick !== null;
  // THE BOOK'S RIDE (11-28): the hero a vehicle, the quick door's ride words (vehicle-registry/ride.js rideOf); the road and
  // trail stages are driven in it (runner.js bookRide)
  if (W.ride !== undefined) {
    const R = W.ride;
    if (!isObj(R) || typeof R.ride !== 'string' || Object.keys(R).some((k) => !['ride', 'vehicle', 'tier', 'livery', 'wear'].includes(k))) throw new Error('gameworld: ride is { ride, vehicle?, tier?, livery?, wear? }: the hero a vehicle, as quick.ride words it');
    if (!rideRowOf(R.ride)) throw new Error(`gameworld: ride.ride '${R.ride}' is not a ride (a car, coupe or van, or a vehicle the registry drives)`);
    if (quickGame) throw new Error('gameworld: ride: a quick game rides by quick.ride');
  }
  // (a quick brawl's or run & gun's crowd IS the world's bestiary: gameworld/brawl-cast.js)
  const brawlGame = quickGame && isObj(W.quick) && (W.quick.goal === 'brawl' || W.quick.goal === 'rungun');
  if (W.foes !== undefined && W.foes !== null && quickGame && !brawlGame) throw new Error('gameworld: foes: a quick game\'s foes are its goal\'s (quick.foe)');
  const foes0 = W.foes === undefined || W.foes === null ? null : readBestiary(W.foes);
  // THE LAW (law.js): an open city the law watches; its police a bestiary entry, the maker's or the patrol added here
  const law = readLaw(W.law, foes0), foes = law && !law.own ? readBestiary(lawBestiary(law, W.foes ?? bestiaryOf({}))) : foes0;
  const ids = Object.keys(W.levels), levels = {}, sceneSets = {};
  for (const id of ids) {
    const L = W.levels[id], at = `levels.${id}`;
    if (!ID.test(id)) throw new Error(`gameworld: level '${id}': an id is a short lower-case name (letters, digits, hyphens)`);
    if (!isObj(L)) throw new Error(`gameworld: ${at} is { ${LEVEL_KEYS.join(', ')} }`);
    for (const k of Object.keys(L)) if (!LEVEL_KEYS.includes(k)) throw new Error(`gameworld: ${at}.${k} is not a level setting (settings: ${LEVEL_KEYS.join(', ')})`);
    // (its OPENING, scene/channels/game-screens.js: the title screen that loads it and waits for the player, a chapter's
    // card into the play)
    if (L.opening !== undefined) {
      const O = L.opening, str = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n;
      if (!isObj(O) || Object.keys(O).some((k) => !['title', 'kicker', 'chapter', 'press'].includes(k))) throw new Error(`gameworld: ${at}.opening is { title?, kicker?, chapter?: { label?, name? }, press? }: the title screen that loads the level, a chapter's card into it`);
      for (const k of ['title', 'kicker', 'press']) if (O[k] !== undefined && !str(O[k], 60)) throw new Error(`gameworld: ${at}.opening.${k} is words, up to 60 letters`);
      if (O.chapter !== undefined && !(isObj(O.chapter) && Object.keys(O.chapter).every((k) => ['label', 'name'].includes(k)) && ['label', 'name'].every((k) => O.chapter[k] === undefined || str(O.chapter[k], 60)))) throw new Error(`gameworld: ${at}.opening.chapter is { label?: 'Chapter 1', name? (the level's own, unsaid) }`);
    }
    // (its SCRIPT, gameworld/script.js: its lines said over the play and its radio calls, the game held while each is on;
    // its tasks numbered as its objectives number them: an infiltration level's, its tasks and its way on)
    if (L.script !== undefined) {
      const tasks = L.infiltration ? (Array.isArray(L.infiltration.tasks) ? L.infiltration.tasks.length : 0) + (L.infiltration.exit !== undefined ? 1 : 0) : 0;
      try { readScript(L.script, { tasks, at: 'script' }); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
    }
    if (L.segment !== undefined && L.metroidvania === undefined) throw new Error(`gameworld: ${at}.segment is a metroidvania castle's (beside its \`metroidvania\`): which of its boxes this level is the map of`);
    // the level's own goal (quick.js levelGoalMechanics): quick's goals laid together on a walk's stages or a building's
    // rooms; a quick game's goal is its own (quick.goal), and a building by ref is played as it was made
    // an airspace's goal is a flight's (flight-goal.js: a course, a dogfight, a trench, or a list of tasks), alone
    if (L.goal !== undefined && L.airspace !== undefined) {
      if (W.quick !== undefined && W.quick !== null) throw new Error(`gameworld: ${at}.goal: a quick game's goal is quick.goal`);
      // (a frame's level is fought for its operation, frame-goal.js: its groups and its tasks)
      if (L.airspace?.frame !== undefined) {
        if (!isObj(L.goal) || Object.keys(L.goal).length !== 1 || L.goal.operation === undefined) throw new Error(`gameworld: ${at}.goal on a frame's level is { operation }: the enemy's groups and the tasks done about them`);
        readOperation(L.goal.operation, `${at}.goal.operation`);
      } else {
        if (!isObj(L.goal) || Object.keys(L.goal).length !== 1 || L.goal.flight === undefined) throw new Error(`gameworld: ${at}.goal on an airspace is { flight }: what the level is flown for (a course, a dogfight, a trench, or { tasks })`);
        const fg = readFlightGoal(L.goal.flight, `${at}.goal.flight`);
        if (fg.kind === 'course' && !L.airspace?.course) throw new Error(`gameworld: ${at}.goal.flight: a course is flown on a course: give the airspace one (airspace.course: true)`);
        if (fg.kind === 'trench' && !L.airspace?.space?.trench) throw new Error(`gameworld: ${at}.goal.flight: a trench run needs a trench (airspace.space: { trench: true })`);
        if ((fg.kind === 'sortie') && !L.airspace?.cockpit) throw new Error(`gameworld: ${at}.goal.flight: a sortie is flown from a cockpit (airspace.cockpit: true, in space)`);
        if ((fg.kind === 'stage') !== !!L.airspace?.rail) throw new Error(`gameworld: ${at}.goal.flight: ${fg.kind === 'stage' ? 'a stage is flown down a rail (airspace.rail: true)' : 'an airspace with a rail is flown as a stage (goal.flight: \'stage\', or none)'}`);
        if (fg.kind === 'tasks' && fg.tasks.some((t) => t.gates !== undefined || t.reach?.gate !== undefined) && !L.airspace?.course) throw new Error(`gameworld: ${at}.goal.flight: gates are a course's: give the airspace one (airspace.course: true)`);
      }
    } else if (L.goal?.deliver !== undefined) {
      if (!isObj(L.glyphs) || !deliveryLevel(W)) {
        throw new Error(`gameworld: ${at}.goal.deliver needs one standalone glyph map without foes, errands, sketch or play layers`);
      }
      readDelivery(L.goal, readGrid(gridOfGlyphs(L.glyphs), 'glyphs'), at);
    } else if (L.goal !== undefined) {
      const Gl = L.goal, shape = `${at}.goal is { collect?: true | '<pickup word>', boss?: true | { win }, health?: true, guards?: true, escape?: true | 1…4, gauntlet?: { arenas } }, at least one`;
      if (W.quick !== undefined && W.quick !== null) throw new Error(`gameworld: ${at}.goal: a quick game's goal is quick.goal`);
      if (Gl.flight !== undefined) throw new Error(`gameworld: ${at}.goal.flight is an airspace level's goal (levels.<id>.airspace)`);
      // (a town walked down its main street takes its fights alone, `tasks`, laid at its places: town-places.js)
      const townTasks = L.geotown !== undefined && Gl?.tasks !== undefined;
      if (L.walk === undefined && !townTasks && (L.building === undefined || L.building?.ref !== undefined)) throw new Error(`gameworld: ${at}.goal is laid on a walk's stages or a building's rooms${L.geotown !== undefined ? ' (a town walked down its main street takes { tasks })' : ''}`);
      if (!isObj(Gl) || !Object.keys(Gl).length) throw new Error(`gameworld: ${shape}`);
      for (const k of Object.keys(Gl)) if (!LEVEL_GOAL_PARTS.includes(k)) throw new Error(`gameworld: ${at}.goal.${k} is not a level goal (${LEVEL_GOAL_PARTS.join(', ')})`);
      if (Gl.collect !== undefined && Gl.collect !== true && !(typeof Gl.collect === 'string' && /^[a-z][a-z-]{0,23}$/.test(Gl.collect))) throw new Error(`gameworld: ${at}.goal.collect is true (gems) or what lies along the way, one lower-case word (relic, coin, key…)`);
      for (const k of ['health', 'guards']) if (Gl[k] !== undefined && Gl[k] !== true) throw new Error(`gameworld: ${at}.goal.${k} is true`);
      // (a boss is true, or { win }: the kind of win its fall is, the story's record: first-level.js WINS)
      if (Gl.boss !== undefined) readBossWin(Gl.boss, at);
      // an escape room (escape.js): its way out the level's end, as a boss's fall is another; one or the other
      if (Gl.escape !== undefined) {
        try { readEscapeGoal(Gl.escape, id); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
        if (Gl.boss) throw new Error(`gameworld: ${at}.goal: an escape room's way out ends the level, and so does a boss's fall: one or the other`);
        if (Gl.gauntlet !== undefined) throw new Error(`gameworld: ${at}.goal: an escape room's way out ends the level, and so does a gauntlet's last wave: one or the other`);
      }
      // a wave gauntlet (gauntlet.js): its foes the bestiary's; it owns the hero's hp and ends the level itself
      if (Gl.gauntlet !== undefined) {
        try { readGauntletGoal(Gl.gauntlet, id, Object.keys(bestiaryOf({ foes }))); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
        if (Gl.boss || Gl.health) throw new Error(`gameworld: ${at}.goal: a gauntlet owns the hero's hp and ends the level when its last wave is down: no boss or health beside it`);
        if (L.walk === undefined) throw new Error(`gameworld: ${at}.goal.gauntlet stands on a walk's last stage (a building's arena is to come)`);
      }
    }
    // its TASKS (tasks.js): its fights in order, each a fight the world keeps, laid in a room of its building; they own
    // the hero's hp and the last one down ends the level
    if (L.goal?.tasks !== undefined) {
      const Gl = L.goal;
      // (or at a town's places, walked down its main street: town-places.js TOWN_PLACES)
      if (L.geotown !== undefined) {
        if (L.geotown.route !== 'main') throw new Error(`gameworld: ${at}.goal.tasks are laid in a town walked down its main street (geotown.route: 'main')`);
        for (const [k, T] of (Array.isArray(Gl.tasks) ? Gl.tasks : []).entries()) if (isObj(T) && typeof T.at === 'string' && !TOWN_PLACES[T.at]) throw new Error(`gameworld: ${at}.goal.tasks[${k}].at: a town's places are ${Object.keys(TOWN_PLACES).join(', ')} (not '${T.at}')`);
      } else if (L.building === undefined || L.building?.ref !== undefined || L.building?.complex !== undefined) throw new Error(`gameworld: ${at}.goal.tasks are laid in a building's rooms (building: { use }) or a town's places (geotown, route 'main')`);
      for (const k of ['boss', 'health', 'escape', 'gauntlet']) if (Gl[k] !== undefined) throw new Error(`gameworld: ${at}.goal: its tasks own the hero's hp and end the level when the last is down: no ${k} beside them`);
      try { readTasks(Gl.tasks, { fights: W.fights ?? {}, at: `${at}.goal.tasks` }); } catch (e) { throw new Error(`gameworld: ${e.message}`); }
    }
    // the level's platforming COURSE (course.js): floors and gaps over its trails, sized by the hero's reach
    if (L.course !== undefined) {
      if (L.walk === undefined) throw new Error(`gameworld: ${at}.course is laid over a walk's trails`);
      readCourse(L.course, `${at}.course`);
    }
    // the level's foes (foes.js): which of the bestiary stand on its trails, or in a building's rooms
    if (L.foes !== undefined) {
      if (quickGame) throw new Error(`gameworld: ${at}.foes: a quick game's foes are its goal's (quick.foe)`);
      // (a glyph map's: on its walk's beats, or where its approved sketch marks its fights: gameworld/foes.js)
      // (and on a side map's spawners and runs: side-map/cast.js)
      // (and in a metroidvania's rooms, region by region: metroidvania/cast.js)
      if (L.walk === undefined && L.glyphs === undefined && L.sidemap === undefined && L.metroidvania === undefined && (L.building === undefined || L.building?.ref !== undefined)) throw new Error(`gameworld: ${at}.foes stand on a walk's trails, a glyph map, a side map, a metroidvania's rooms or a building's rooms (a building made by ref, a city, a road or a run takes none yet)`);
      readLevelFoes(L.foes, foes, at);
    }
    // a match's arena in words (tunnel-arena.js), or { words, spawns }: laid where the world's cube asks for one
    if (L.arena !== undefined) {
      const A = L.arena, words = typeof A === 'string' ? A : A?.words;
      if (!(typeof words === 'string' && words.trim()) || (isObj(A) && Object.keys(A).some((k) => !['words', 'spawns', 'weapons', 'teams'].includes(k)))) throw new Error(`gameworld: ${at}.arena is the arena in a few words ("a tight three-lane arena with long sightlines"), or { words, spawns, weapons, teams }`);
      if (isObj(A) && A.teams !== undefined && A.teams !== 2) throw new Error(`gameworld: ${at}.arena.teams is 2: a team map, a base at each end`);
      if (isObj(A) && A.weapons !== undefined && !(Array.isArray(A.weapons) && A.weapons.every((w) => WEAPON_ROLES[w]))) throw new Error(`gameworld: ${at}.arena.weapons is the guns laid on its floor, roles of ${Object.keys(WEAPON_ROLES).join(', ')} (each laid where the arena's lines serve it)`);
      if (isObj(A) && A.spawns !== undefined && !(Number.isInteger(A.spawns) && A.spawns >= 2 && A.spawns <= 8)) throw new Error(`gameworld: ${at}.arena.spawns is how many spawns it lays, 2 to 8`);
      if (L.walk === undefined) throw new Error(`gameworld: ${at}.arena is laid on a walk's first trail`);
    }
    // A DEATHMATCH (a book level form, 11-27): the match on the level's arena, the quick door's (quick.js goalMechanics,
    // deathmatchCast) from the level's own words: its bots, its frag limit, its clock, its mode; laid on a walk's arena
    if (L.deathmatch !== undefined) {
      const D = L.deathmatch;
      if (D !== true && !(isObj(D) && Object.keys(D).every((k) => ['bots', 'frags', 'seconds', 'mode'].includes(k)))) throw new Error(`gameworld: ${at}.deathmatch is true or { bots?, frags?, seconds?, mode? }: a match on the level's arena`);
      if (isObj(D) && D.bots !== undefined && !(Number.isInteger(D.bots) && D.bots >= 1 && D.bots <= 7)) throw new Error(`gameworld: ${at}.deathmatch.bots is 1 to 7`);
      if (isObj(D) && D.frags !== undefined && !(Number.isInteger(D.frags) && D.frags >= 1 && D.frags <= 50)) throw new Error(`gameworld: ${at}.deathmatch.frags is the limit, 1 to 50`);
      if (isObj(D) && D.seconds !== undefined && !(Number.isInteger(D.seconds) && D.seconds >= 10 && D.seconds <= 600)) throw new Error(`gameworld: ${at}.deathmatch.seconds is the time limit, 10 to 600`);
      if (isObj(D) && D.mode !== undefined && !['free-for-all', 'team', 'control'].includes(D.mode)) throw new Error(`gameworld: ${at}.deathmatch.mode is free-for-all, team or control`);
      if (L.walk === undefined || L.arena === undefined) throw new Error(`gameworld: ${at}.deathmatch is fought on the level's arena: give it a walk and an arena`);
      if (L.goal !== undefined) throw new Error(`gameworld: ${at}.deathmatch is the level's goal: no goal beside it`);
    }
    // A RACE (a book level form, 11-28): the quick door's race on the level's roadway (quick.js goalMechanics('race'),
    // raceCast), the world's ride driven against its rivals for its laps
    if (L.race !== undefined) {
      const R = L.race;
      if (R !== true && !(isObj(R) && Object.keys(R).every((k) => ['laps', 'rivals'].includes(k)))) throw new Error(`gameworld: ${at}.race is true or { laps?, rivals? }: a race on the level's roadway`);
      if (isObj(R) && R.laps !== undefined && !(Number.isInteger(R.laps) && R.laps >= 1 && R.laps <= 9)) throw new Error(`gameworld: ${at}.race.laps is 1 to 9`);
      if (isObj(R) && R.rivals !== undefined && !(Number.isInteger(R.rivals) && R.rivals >= 0 && R.rivals <= 7)) throw new Error(`gameworld: ${at}.race.rivals is 0 to 7`);
      if (L.roadway === undefined) throw new Error(`gameworld: ${at}.race is run on the level's roadway: give it a roadway`);
      if (W.ride === undefined) throw new Error(`gameworld: ${at}.race is driven: give the world a ride (ride: { ride })`);
      if (L.goal !== undefined) throw new Error(`gameworld: ${at}.race is the level's goal: no goal beside it`);
    }
    // A PARTY ROUND (a book level form, 11-28): mechanics.js mash on the level's walk, its window or its race the level's
    if (L.mash !== undefined) {
      const M = L.mash;
      if (M !== true && !(isObj(M) && Object.keys(M).every((k) => ['seconds', 'to'].includes(k)))) throw new Error(`gameworld: ${at}.mash is true or { seconds?, to? }: a party round on the level`);
      if (isObj(M) && M.seconds !== undefined && !(Number.isInteger(M.seconds) && M.seconds >= 3 && M.seconds <= 120)) throw new Error(`gameworld: ${at}.mash.seconds is the window, 3 to 120`);
      if (isObj(M) && M.to !== undefined && !(Number.isInteger(M.to) && M.to >= 5 && M.to <= 200)) throw new Error(`gameworld: ${at}.mash.to is a race's count, 5 to 200`);
      if (L.walk === undefined) throw new Error(`gameworld: ${at}.mash is played on the level's ground: give it a walk`);
      if (L.goal !== undefined || L.deathmatch !== undefined) throw new Error(`gameworld: ${at}.mash is the level's goal: no goal or deathmatch beside it`);
    }
    if (L.kitchen !== undefined) {
      // a kitchen level (gameworld/kitchen-shifts.js, laid by kitchen-level.js): its own room, its layout, its menu, its
      // challenge and its map's variations; the work goal's places its own
      const beside = ['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'geotown', 'geocity', 'glyphs', 'obstacles', 'street', 'mission', 'industrial', 'places', 'ground', 'arena', 'course', 'foes', 'sidemap'].filter((k) => L[k] !== undefined);
      if (beside.length) throw new Error(`gameworld: ${at}: a kitchen level is the kitchen alone: no ${beside.join(', ')} beside it`);
      readShift(L.kitchen, `${at}.kitchen`);
    } else if (L.industrial !== undefined) {
      // an industrial level: a yard before a base building, designed under the arena's laws and built by the geocube
      // (mission-industrial.js); its mission is its play (the default one where it names none), its ground, its foes and
      // its tasks its own
      const beside = ['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'geotown', 'glyphs', 'places', 'ground', 'arena', 'goal', 'foes', 'course', 'obstacles', 'sidemap'].filter((k) => L[k] !== undefined);
      if (beside.length) throw new Error(`gameworld: ${at}: an industrial level is its yard and its mission alone: no ${beside.join(', ')} beside it`);
      readIndustrial(L.industrial, `${at}.industrial`);
      let M;
      try { M = readMission(L.mission ?? true, 'mission'); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
      for (const k of ['map', 'sections']) if (M[k] !== undefined) throw new Error(`gameworld: ${at}.mission.${k}: on an industrial level the yard is the map and its design places the phases; drop ${k}`);
      if (!loadoutOf(W)) throw new Error(`gameworld: ${at}.industrial is fought with the guns the world carries, and this world carries none: a quick shooter's arms, a gun in the hero's right hand (an item that serves 'shoot'), or a feel whose template shoots`);
    } else if (L.infiltration !== undefined) {
      // an INFILTRATION level (infiltration-level.js): a stealth action game's level, its ground, its cover, its guards on
      // their rounds and its tasks its own, the operative the infiltration yard's; being seen raises the alarm, never a loss
      const beside = ['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'geotown', 'geocity', 'glyphs', 'places', 'ground', 'arena', 'goal', 'foes', 'course', 'obstacles', 'street', 'mission', 'industrial', 'kitchen', 'sidemap', 'metroidvania'].filter((k) => L[k] !== undefined);
      if (beside.length) throw new Error(`gameworld: ${at}: an infiltration level is its ground, its guards and its tasks alone: no ${beside.join(', ')} beside it`);
      try { readInfiltration(L.infiltration, 'infiltration'); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
    } else if (L.mission !== undefined && L.building === undefined) {
      // a mission level: the firing range stretched into sections with tasks (lib/graph/mission), laid from the world's
      // guns; its foes, its tasks and its ground are its own (a mission in a building: the building's branch, below)
      const beside = ['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'geotown', 'glyphs', 'places', 'ground', 'arena', 'goal', 'foes', 'course', 'sidemap'].filter((k) => L[k] !== undefined);
      if (beside.length) throw new Error(`gameworld: ${at}: a mission level is the mission alone (its ground, its foes and its tasks are its own): no ${beside.join(', ')} beside it`);
      try { readMission(L.mission, 'mission'); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
      if (!loadoutOf(W)) throw new Error(`gameworld: ${at}.mission is laid from the guns the world carries, and this world carries none: a quick shooter's arms, a gun in the hero's right hand (an item that serves 'shoot'), or a feel whose template shoots`);
    } else if (L.sidemap !== undefined) {
      // a SIDE MAP level (side-map/zones.js): a traditional side-scroller's level as the camera's path, a chain of camera
      // zones laid in the hero's screens and reach, built as the geocube's `show: 'sidemap'`; the map is the whole level
      const other = ['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'geotown', 'geocity', 'glyphs', 'places', 'ground', 'arena', 'course', 'obstacles', 'street', 'mission', 'industrial', 'kitchen'].filter((k) => L[k] !== undefined);
      // (its foes beside it: stood on its spawners and its runs, side-map/cast.js)
      if (other.length) throw new Error(`gameworld: ${at}: a side map level is the map alone: no ${other.join(', ')} beside it`);
      if (W.camera !== 'side') throw new Error(`gameworld: ${at}.sidemap is seen from the side: set camera: 'side' (the side map's camera holds its zones)`);
      try { readSideMap(L.sidemap); } catch (e) { throw new Error(`gameworld: ${at}.${e.message.replace(/^side map:\s*sidemap\.?/, 'sidemap.').replace(/^side map:\s*/, '')}`); }
      // (its boss one of the roster's: gameworld/bosses.js)
      if (L.sidemap.boss !== undefined && !BOSS_IDS.includes(L.sidemap.boss)) throw new Error(`gameworld: ${at}.sidemap.boss is a boss of the roster (${BOSS_IDS.join(', ')})`);
      // (and each mini boss's: a room's `mini`)
      L.sidemap.zones.forEach((z, k) => { if (z?.mini !== undefined && !BOSS_IDS.includes(z.mini)) throw new Error(`gameworld: ${at}.sidemap.zones[${k}].mini is a boss of the roster (${BOSS_IDS.join(', ')})`); });
    } else if (L.metroidvania !== undefined) {
      // a METROIDVANIA level (metroidvania/box.js): one box of screens entered from the left, its walk spiralling ring by
      // ring to a core, its gates held until the hero holds what opens them; built as the geocube's `show: 'metroidvania'`
      const other = ['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'geotown', 'geocity', 'glyphs', 'places', 'ground', 'arena', 'course', 'obstacles', 'street', 'mission', 'industrial', 'kitchen', 'sidemap'].filter((k) => L[k] !== undefined);
      if (other.length) throw new Error(`gameworld: ${at}: a metroidvania level is the box alone: no ${other.join(', ')} beside it`);
      if (W.camera !== 'side') throw new Error(`gameworld: ${at}.metroidvania is seen from the side: set camera: 'side' (the side map's camera holds its rooms)`);
      // (a box, or a castle of boxes joined by their connectors: metroidvania/castle.js)
      try { (isCastle(L.metroidvania) ? readCastle : readBox)(L.metroidvania); } catch (e) { throw new Error(`gameworld: ${at}.metroidvania: ${e.message.replace(/^metroidvania:\s*/, '')}`); }
      // (a castle's SEGMENT: this level one map of it, its box and the connector out of it, the others its neighbours'
      // levels, joined by the megaworld: metroidvania/castle.js segmentsOf)
      if (L.segment !== undefined) {
        if (!isCastle(L.metroidvania)) throw new Error(`gameworld: ${at}.segment cuts a castle of boxes (its \`boxes\`) into its maps; this level is one box, a map already`);
        const ids = segmentsOf(layCastle(L.metroidvania)).map((g) => g.id);
        if (!ids.includes(L.segment)) throw new Error(`gameworld: ${at}.segment is one of the castle's boxes (${ids.join(', ')})`);
      }
    } else if (L.glyphs !== undefined) {
      // a glyph-map level: the whole level one world written as a glyph grid (its paths, its places, its regions), walked
      // end to end on one page; the map is its own ground
      if (['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'geotown', 'geocity', 'places', 'ground', 'arena'].some((k) => L[k] !== undefined)) throw new Error(`gameworld: ${at}: a glyph-map level is the map alone: no walk, building, city, roadway, airspace, runner, geotown, places, ground or arena beside it`);
      if (!isObj(L.glyphs)) throw new Error(`gameworld: ${at}.glyphs is { rows, key?, regions?, tile?, kit?, … } (a level written as a glyph grid: level/grid.js)`);
      for (const k of Object.keys(L.glyphs)) if (!GLYPHS_LEVEL_KEYS.includes(k)) throw new Error(`gameworld: ${at}.glyphs.${k} is not a glyph map's setting (settings: ${GLYPHS_LEVEL_KEYS.join(', ')})`);
      if (L.glyphs.paint !== undefined) readMapPaint(L.glyphs.paint, at + '.glyphs.paint');
      try { readGrid(gridOfGlyphs(L.glyphs), 'glyphs'); } catch (e) { throw new Error(`gameworld: ${at}.${e.message.replace(/^level: /, '')}`); }
      // (its era: the render its map is drawn in, the cube that paints it read in it; a kit's map has no cube to read)
      if (L.glyphs.era !== undefined) {
        try { readEra(L.glyphs.era); } catch (e) { throw new Error(`gameworld: ${at}.glyphs.${e.message}`); }
        if (L.glyphs.kit !== undefined || (L.style?.geocube ?? W.style?.geocube) === undefined) throw new Error(`gameworld: ${at}.glyphs.era reads the cube that paints the map in an era: a map built by ${L.glyphs.kit !== undefined ? `its kit ('${L.glyphs.kit}')` : 'the meadow kit'} has none (paint it with the style's geocube)`);
      }
      // (the play layer, level/play-layer.js: level design's pieces on each block; a foe of the level's bestiary)
      if (L.glyphs.play !== undefined) {
        const P0 = readGrid(gridOfGlyphs(L.glyphs), 'glyphs').plan;
        if (!P0) throw new Error(`gameworld: ${at}.glyphs.play places pieces on a planned map's blocks: write its plan`);
        let K = null, Y;
        try { K = L.glyphs.sketch !== undefined ? readSketch(L.glyphs.sketch, P0, 'glyphs.sketch') : null; Y = readPlay(L.glyphs.play, P0, 'glyphs.play', { beats: K?.concept?.journey ?? null }); } catch (e) { throw new Error(`gameworld: ${at}.${e.message.replace(/^level: /, '')}`); }
        const from = isObj(L.foes) && Array.isArray(L.foes.from) ? L.foes.from : [];
        for (const [S, v] of Object.entries(Y)) for (const p of v.pieces) if (p.kind === 'foe' && !from.includes(p.of)) throw new Error(`gameworld: ${at}.glyphs.play.${S}: the foe '${p.id}' is a '${p.of}', not one the level stands (foes.from: ${from.join(', ') || 'none'})`);
      }
      if (L.glyphs.sketch !== undefined) {
        try { readSketch(L.glyphs.sketch, readGrid(gridOfGlyphs(L.glyphs), 'glyphs').plan, 'glyphs.sketch'); } catch (e) { throw new Error(`gameworld: ${at}.${e.message.replace(/^level: /, '')}`); }
      }
      // (`lair`: its boss's lair reached through a short cave run, gameworld/lair.js readLairRun; a zoned map's, whose
      // climax a lair's boss holds)
      if (L.glyphs.lair !== undefined) {
        readLairRun(L.glyphs.lair, `${at}.glyphs.lair`);
        if (!L.glyphs.zoned) throw new Error(`gameworld: ${at}.glyphs.lair is a zoned map's (its lair a page after its last): zone it (glyphs.zoned)`);
      }
      if (L.glyphs.zoned !== undefined) {
        const Z = L.glyphs.zoned, groups = Z === true ? [] : Array.isArray(Z) && Z.every((g) => Array.isArray(g) && g.length > 1 && g.every((x) => typeof x === 'string')) ? Z : null;
        if (!groups) throw new Error(`gameworld: ${at}.glyphs.zoned is true (each segment of its plan its own page, a zone crossed into at the plan's gates), or a list of pages each the segments walked as one ([['A', 'B']]: the rest a page each), or left out`);
        const named = groups.flat(), segs = L.glyphs.plan ? Object.keys(readGrid(gridOfGlyphs(L.glyphs), 'glyphs').plan.segments) : [];
        for (const x of named) if (!segs.includes(x)) throw new Error(`gameworld: ${at}.glyphs.zoned: '${x}' is no segment of its plan (${segs.join(', ')})`);
        if (new Set(named).size !== named.length) throw new Error(`gameworld: ${at}.glyphs.zoned names a segment on two pages`);
        for (const g of groups) { try { zoneOf(readGrid(gridOfGlyphs(L.glyphs), 'glyphs'), g); } catch (e) { throw new Error(`gameworld: ${at}.glyphs.zoned: ${e.message.replace(/^level: /, '')}`); } }
        if (L.glyphs.plan === undefined) throw new Error(`gameworld: ${at}.glyphs.zoned builds a planned map a segment a page: write its plan (glyphs.plan)`);
        if (W.topology !== 'interconnected') throw new Error(`gameworld: ${at}.glyphs.zoned is a world map, travelled zone to zone: set topology: 'interconnected'`);
      } else if (L.glyphs.apron !== undefined) throw new Error(`gameworld: ${at}.glyphs.apron is a zoned map's (glyphs.zoned: true): how many tiles of a zone's neighbours its page shows`);
    } else if (L.geocity !== undefined) {
      // a geocity level: a DISTRICT of a metro (geocity/: an evocation, one neighbourhood, corridor or block at a
      // building's detail, the rest of the metro its skyline), drawn on the level's geocube and walked from its streets
      if (['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'places', 'ground', 'arena', 'geotown'].some((k) => L[k] !== undefined)) throw new Error(`gameworld: ${at}: a geocity level is the district alone: no walk, building, city, roadway, airspace, runner, places, ground, arena or geotown`);
      if (!isObj(L.geocity)) throw new Error(`gameworld: ${at}.geocity is { metro?, evoke: 'neighbourhood' | 'corridor' | 'segment', at?, along?, shops?, … } (the geocube kind's geocity)`);
      let Gc;
      try { Gc = readGeocity(L.geocity); } catch (e) { throw new Error(`gameworld: ${at}.geocity: ${e.message.replace(/^geocity:\s*/, '')}`); }
      if (!GEOCITY_LEVEL_EVOKES.includes(Gc.evoke)) throw new Error(`gameworld: ${at}.geocity.evoke is ${GEOCITY_LEVEL_EVOKES.join(', ')}: a level is a district of the metro, not the metro (nothing streams a metro yet: its build and its boxes are a district's several times over)`);
    } else if (L.geotown !== undefined) {
      // a geotown level: a neighbourhood (geotown/: its pattern, its streetscape, a segment or a neighbourhood), drawn on
      // the level's geocube and walked from its streets; the town is its own ground
      if (['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'places', 'ground', 'arena'].some((k) => L[k] !== undefined)) throw new Error(`gameworld: ${at}: a geotown level is the town alone: no walk, building, city, roadway, airspace, runner, places, ground or arena`);
      if (!isObj(L.geotown)) throw new Error(`gameworld: ${at}.geotown is { pattern?, streetscape?, segment? | neighbourhood?, evoke?, … } (the geocube kind's geotown)`);
      // (its `enter`: the uses whose doors open on a scene of their own, the nearest the walk of each; the town's own words
      // without it)
      const { enter: En, route: Ro, ...town } = L.geotown;
      if (En !== undefined && !(Array.isArray(En) && En.length <= 6 && En.every((u) => typeof u === 'string'))) throw new Error(`gameworld: ${at}.geotown.enter is the uses entered at their door (['shop', 'hall', 'dwelling'], the default: the nearest the walk of each), [] for none`);
      // (its `route`: how it is walked, geotown/scene.js GEOTOWN_ROUTES: 'main', down its main street; absent, round its
      // first block)
      if (Ro !== undefined && !GEOTOWN_ROUTES.includes(Ro)) throw new Error(`gameworld: ${at}.geotown.route is how the town is walked: ${GEOTOWN_ROUTES.map((r) => `'${r}'`).join(', ')} (absent: round its first block)`);
      if (Ro === 'main' && !(readGeotown(town).mains ?? []).length) throw new Error(`gameworld: ${at}.geotown.route 'main' walks the town down its main street: it has none (a neighbourhood that names one, or segment 'main-street')`);
      try { readGeotown(town); } catch (e) { throw new Error(`gameworld: ${at}.geotown: ${e.message.replace(/^geotown:\s*/, '')}`); }
    } else if (L.obstacles !== undefined) {
      // an obstacle course: a lane of slots a seed fills, run at speed (roll-course.js), sized for the world's hero
      if (['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'places', 'ground', 'arena'].some((k) => L[k] !== undefined)) throw new Error(`gameworld: ${at}: an obstacle course is the lane alone: no walk, building, city, roadway, airspace, runner, places, ground or arena beside it`);
      try { readObstacles(L.obstacles); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
    } else if (L.street !== undefined) {
      // a street level: a beat-em-up's or a run & gun's street (brawl-cast.js), its stops and its boss the level's design,
      // its crowd the world's bestiary
      if (['walk', 'building', 'city', 'roadway', 'airspace', 'runner', 'places', 'ground', 'arena', 'goal', 'foes'].some((k) => L[k] !== undefined)) throw new Error(`gameworld: ${at}: a street level is the street alone: no walk, building, city, roadway, airspace, runner, places, ground, arena, goal or foes beside it (its stops name who comes)`);
      try { readLevelStreet(L.street); brawlStreet({ foes: W.foes ?? undefined }, readLevelStreet(L.street).design); } catch (e) { throw new Error(`gameworld: ${at}${e.message.replace(/^gameworld: brawl/, '')}`); }
    } else if (L.runner !== undefined) {
      // a runner level: an endless run down lanes (worlds/controllable/runner.js), its rows laid as it is played
      if (['walk', 'building', 'city', 'roadway', 'airspace', 'places', 'ground', 'arena'].some((k) => L[k] !== undefined)) throw new Error(`gameworld: ${at}: a runner level is the run alone: no walk, building, city, roadway, airspace, places, ground or arena beside it`);
      try { readRunner(L.runner, 'runner'); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
    } else if (L.airspace !== undefined) {
      // an airspace level: a flight map on its own ground (skyscape/), checked as the kind checks it
      if (L.walk !== undefined || L.building !== undefined || L.city !== undefined || L.roadway !== undefined) throw new Error(`gameworld: ${at}: a level is a walk, a building, a city, a roadway or an airspace, one of them`);
      if (L.places !== undefined || L.ground !== undefined) throw new Error(`gameworld: ${at}: an airspace lays its own ground and holds no town`);
      const As = L.airspace;
      if (!isObj(As)) throw new Error(`gameworld: ${at}.airspace is { ${AIRSPACE_LEVEL_KEYS.join(', ')} } (every one optional)`);
      for (const k of Object.keys(As)) if (!AIRSPACE_LEVEL_KEYS.includes(k)) throw new Error(`gameworld: ${at}.airspace.${k} is not an airspace level setting (${AIRSPACE_LEVEL_KEYS.join(', ')})`);
      // (a frame's level is fought on its field, not flown over a map: its map's form may be a field's own, a massif
      // field's among them, assault-frame/field.js; the flight map checks the rest)
      const fieldForm = As.frame !== undefined && isObj(As.map) && typeof As.map.form === 'string' && FRAME_FIELDS[As.map.form] && !SKY_MAP_FORMS.includes(As.map.form);
      const errs = validateAirspace({ kind: 'airspace', ...As, ...(fieldForm ? { map: (({ form, ...m }) => m)(As.map) } : {}) });
      if (errs.length) throw new Error(`gameworld: ${at}.${errs[0]}`);
      // a cockpit mission's briefing: its design (campaign/mission.js), told on the holo table before it is flown
      // (or an arcade stage's, one that names its route (campaign/stage.js): told on the same table before it is flown)
      if (As.briefing !== undefined && isObj(As.briefing) && As.briefing.route !== undefined) {
        if (!As.rail) throw new Error(`gameworld: ${at}.airspace.briefing: a stage's briefing is a rail stage's (airspace.rail)`);
        try { readStage(As.briefing); } catch (e) { throw new Error(`gameworld: ${at}.airspace.briefing: ${e.message.replace(/^campaign: /, '')}`); }
      } else if (As.briefing !== undefined) {
        if (As.cockpit !== true) throw new Error(`gameworld: ${at}.airspace.briefing: a briefing is a cockpit mission's (airspace.cockpit: true) or a rail stage's (one that names its route)`);
        try { readSpaceMission(As.briefing); } catch (e) { throw new Error(`gameworld: ${at}.airspace.briefing: ${e.message.replace(/^campaign: /, '')}`); }
      }
      // a flying lesson's brief (gameworld/lesson-brief.js), told on mana-ui before the lesson is flown
      if (As.lesson !== undefined) {
        const le = readLessonBrief(As.lesson, `${at}.airspace.lesson`);
        if (le.length) throw new Error(`gameworld: ${le[0]}`);
      }
    } else if (L.roadway !== undefined) {
      // a roadway level: a track built for driving (roads/track.js), laid on its own ground
      if (L.walk !== undefined || L.building !== undefined || L.city !== undefined) throw new Error(`gameworld: ${at}: a level is a walk, a building, a city or a roadway, one of them`);
      if (L.places !== undefined || L.ground !== undefined) throw new Error(`gameworld: ${at}: a roadway lays its own ground and holds no town`);
      const Rw = L.roadway;
      if (!isObj(Rw)) throw new Error(`gameworld: ${at}.roadway is { ${ROADWAY_LEVEL_KEYS.join(', ')} } (every one optional)`);
      for (const k of Object.keys(Rw)) if (!ROADWAY_LEVEL_KEYS.includes(k)) throw new Error(`gameworld: ${at}.roadway.${k} is not a roadway level setting (${ROADWAY_LEVEL_KEYS.join(', ')})`);
      if (Rw.form !== undefined && !TRACK_FORMS.includes(Rw.form)) throw new Error(`gameworld: ${at}.roadway.form is ${TRACK_FORMS.join(' or ')} (a lap, or end to end)`);
      if (Rw.course !== undefined && !(isObj(Rw.course) || COURSE_PRESETS[Rw.course])) throw new Error(`gameworld: ${at}.roadway.course is a preset (${Object.keys(COURSE_PRESETS).join(', ')}) or a course spec ({ pis, … } or { class, length, … })`);
      if (Rw.dress !== undefined && Rw.dress !== true && Rw.dress !== false && !isObj(Rw.dress)) throw new Error(`gameworld: ${at}.roadway.dress is true, false or { trees?, rocks?, clear? }`);
      if (Rw.language !== undefined) { try { readLanguage(Rw.language); } catch (e) { throw new Error(`gameworld: ${at}.roadway.language: ${e.message.replace(/^roadway: /, '')}`); } }
      if (Rw.items !== undefined) { try { readItems(Rw.items); } catch (e) { throw new Error(`gameworld: ${at}.roadway.${e.message.replace(/^roadway: /, '')}`); } }
      if (Rw.mood !== undefined && !RACE_MOOD_IDS.includes(Rw.mood)) throw new Error(`gameworld: ${at}.roadway.mood is one of ${RACE_MOOD_IDS.join(', ')}`);
      if (Rw.kit !== undefined && Rw.kit !== true && Rw.kit !== false && typeof Rw.kit !== 'string' && !(isObj(Rw.kit) && typeof Rw.kit.look === 'string')) throw new Error(`gameworld: ${at}.roadway.kit is true (the world's look), a kit's id, or a look in words ({ look })`);
      const SU = Rw.scape?.surrounds, okSurrounds = SU === undefined || SU === true || SU === false || (isObj(SU) && Object.keys(SU).every((k) => ['land', 'settlement', 'seed'].includes(k)) && (SU.land === undefined || LANDS[SU.land]) && (SU.settlement === undefined || SETTLEMENTS.includes(SU.settlement)));
      if (Rw.scape !== undefined && Rw.scape !== true && Rw.scape !== false && !(isObj(Rw.scape) && Object.keys(Rw.scape).every((k) => ['set', 'seed', 'landmark', 'surrounds', 'stands', 'venue'].includes(k)) && (Rw.scape.set === undefined || SETS[Rw.scape.set]) && (Rw.scape.landmark === undefined || TRACK_BLOCKS[Rw.scape.landmark]) && okSurrounds)) throw new Error(`gameworld: ${at}.roadway.scape is true or { set?: ${Object.keys(SETS).join(' | ')}, seed?, landmark?, surrounds?: false | { land?: ${Object.keys(LANDS).join(' | ')}, settlement?: ${SETTLEMENTS.join(' | ')}, seed? }, stands?: block | bowl | { rows?, roof?, facade?, crowd?, screens?, livery? }, venue?: a stadium preset or its words }`);
      if (isObj(Rw.scape) && Rw.scape.venue !== undefined) readVenue(Rw.scape.venue, (m) => { throw new Error(`gameworld: ${at}.roadway.scape.${m}`); });
      // (the stands' words checked as the track reads them: stadium/stand.js)
      if (isObj(Rw.scape) && Rw.scape.stands !== undefined) { try { readStands(Rw.scape.stands); } catch (e) { throw new Error(`gameworld: ${at}.roadway.scape.${e.message.replace(/^trackscape: /, '')}`); } }
    } else if (L.city !== undefined) {
      // a city level: a planned city (city/plan/), built in its civilization's language, played by its segments
      if (L.walk !== undefined || L.building !== undefined) throw new Error(`gameworld: ${at}: a level is a walk, a building or a city, one of them`);
      if (L.places !== undefined) throw new Error(`gameworld: ${at}.places: a city level holds its own buildings (a town stands on a walk)`);
      const Cy = L.city;
      if (!isObj(Cy)) throw new Error(`gameworld: ${at}.city is { ${CITY_LEVEL_KEYS.join(', ')} } (every one optional)`);
      for (const k of Object.keys(Cy)) if (!CITY_LEVEL_KEYS.includes(k)) throw new Error(`gameworld: ${at}.city.${k} is not a city level setting (${CITY_LEVEL_KEYS.join(', ')})`);
      if (Cy.civilization !== undefined) civ(Cy.civilization, `${at}.city.civilization`);
      if (Cy.stalker !== undefined && typeof Cy.stalker !== 'boolean') throw new Error(`gameworld: ${at}.city.stalker is true or false: true plays each segment by the world's hero, third person, its roofs ground (city/plan/level.js), not by a first-person walker`);
      for (const k of ['from', 'to']) if (Cy[k] !== undefined && typeof Cy[k] !== 'string') throw new Error(`gameworld: ${at}.city.${k} names a segment ('r1c2': the city book's Segments sheet), where the level is ${k === 'from' ? 'entered' : 'left'}`);
      // the plan itself is held to the city card where it is laid (levels.js cityStages)
    } else if (L.building !== undefined) {
      // a building level: its rooms laid from a use (or a building already made, by ref), in place of a walk
      if (L.walk !== undefined) throw new Error(`gameworld: ${at}: a level is a walk or a building, not both`);
      if (L.places !== undefined) throw new Error(`gameworld: ${at}.places: a building level holds no town (a town stands on a walk)`);
      const B = L.building;
      if (!isObj(B)) throw new Error(`gameworld: ${at}.building is { use | facility, seed?, rooms?, add?, kit? | geocube?, goal?, civilization?, storeys?, wings?, loading?, bays?, scale?, layouts?, vents? } or { ref, goal? }`);
      for (const k of Object.keys(B)) if (!BUILDING_KEYS.includes(k)) throw new Error(`gameworld: ${at}.building.${k} is not a building setting (${BUILDING_KEYS.join(', ')})`);
      if (B.complex !== undefined) {
        // (a complex: its buildings its own, or the dungeon's spaces on this level; checked whole where it is resolved)
        if (B.complex !== true && !isObj(B.complex)) throw new Error(`gameworld: ${at}.building.complex is true (the dungeon's spaces on this level, each a building of its use) or { ${COMPLEX_LEVEL_KEYS.join(', ')} } (every one optional)`);
        if (isObj(B.complex)) for (const k of Object.keys(B.complex)) if (!COMPLEX_LEVEL_KEYS.includes(k)) throw new Error(`gameworld: ${at}.building.complex.${k} is not a complex setting (${COMPLEX_LEVEL_KEYS.join(', ')})`);
        const extra = Object.keys(B).filter((k) => !['complex', 'seed', 'civilization'].includes(k));
        if (extra.length) throw new Error(`gameworld: ${at}.building: a complex is its buildings' (complex.buildings, or the dungeon's spaces), not ${extra.join(', ')}`);
        if (L.foes !== undefined) throw new Error(`gameworld: ${at}.foes: a complex's rooms hold no foes yet (a building level's do)`);
      }
      // (a use: the building's own, else the use of the dungeon's space this level is)
      const spaceUse = isObj(W.wcd?.spaces) ? Object.values(W.wcd.spaces).map((sp) => (isObj(sp) && sp.use === undefined && FACILITIES[sp.facility] ? { ...sp, use: FACILITIES[sp.facility].use } : sp)).find((sp) => isObj(sp) && sp.level === id && typeof sp.use === 'string')?.use : undefined;
      // (a facility names its use: era/facilities.js)
      if (B.facility !== undefined && !FACILITIES[B.facility]) throw new Error(`gameworld: ${at}.building.facility '${B.facility}' is not one (${FACILITY_IDS.join(', ')})`);
      if (B.facility !== undefined && B.use !== undefined && B.use !== FACILITIES[B.facility].use) throw new Error(`gameworld: ${at}.building: facility '${B.facility}' is a ${FACILITIES[B.facility].use}; give its use or none`);
      if (B.layouts !== undefined) { try { readLayouts(B.layouts); } catch (e) { throw new Error(`gameworld: ${at}.building.${e.message.replace(/^program: /, '')}`); } }
      if (B.complex === undefined && (B.ref === undefined) === (B.use === undefined && B.facility === undefined && spaceUse === undefined)) throw new Error(`gameworld: ${at}.building names a use (${PROGRAM_IDS.join(', ')}) or the ref of a building already made, one of them`);
      if (B.ref !== undefined && typeof B.ref !== 'string') throw new Error(`gameworld: ${at}.building.ref is a sketch ref`);
      if (B.ref !== undefined && Object.keys(B).some((k) => !['ref', 'goal'].includes(k))) throw new Error(`gameworld: ${at}.building: a building by ref is played as it was made (ref, goal?)`);
      if (B.use !== undefined && !PROGRAM_IDS.includes(B.use)) throw new Error(`gameworld: ${at}.building.use '${B.use}' is not one (${PROGRAM_IDS.join(', ')})`);
      if (B.kit !== undefined && B.geocube !== undefined) throw new Error(`gameworld: ${at}.building: a kit or a geocube dresses it, not both`);
      if (B.kit !== undefined && !(STAGE_KITS[resolveKitId(B.kit)]?.grid)) throw new Error(`gameworld: ${at}.building.kit '${B.kit}' is not a room kit (${Object.keys(STAGE_KITS).filter((x) => STAGE_KITS[x].grid).join(', ')})`);
      if (B.civilization !== undefined) civ(B.civilization, `${at}.building.civilization`);
      if (B.parked !== undefined) readBuildingParked(B.parked, `${at}.building.parked`);
      // its AIR (era/stage.js `atmosphere`: the look's haze thickened or thinned, dust hung in the light, the flicker's
      // pace)
      if (B.atmosphere !== undefined) {
        const A = B.atmosphere;
        if (!isObj(A)) throw new Error(`gameworld: ${at}.building.atmosphere is { fog?: 0.3–3, dust?: 0–1, flicker?: 0.2–2 }`);
        for (const [k, lo, hi] of [['fog', 0.3, 3], ['dust', 0, 1], ['flicker', 0.2, 2]]) if (A[k] !== undefined && !(typeof A[k] === 'number' && A[k] >= lo && A[k] <= hi)) throw new Error(`gameworld: ${at}.building.atmosphere.${k} is a number from ${lo} to ${hi}`);
        const odd = Object.keys(A).filter((k) => !['fog', 'dust', 'flicker'].includes(k));
        if (odd.length) throw new Error(`gameworld: ${at}.building.atmosphere.${odd[0]} is not an air setting (fog, dust, flicker)`);
      }
      // its LIVE FIRE (fire/fire.js): its torches burning as fires, their flames, embers and smoke, their light flickering
      // (the rooms' own torches: no sources of its own)
      if (B.fire !== undefined && B.fire !== true) {
        if (!isObj(B.fire) || B.fire.sources !== undefined || B.fire.spread !== undefined) throw new Error(`gameworld: ${at}.building.fire is true or { embers?, smoke?, light?, color? }: its torches burning live (the rooms' own fires, none placed)`);
        const errs = validateFire(B.fire);
        if (errs.length) throw new Error(`gameworld: ${at}.building.${errs[0]}`);
      }
      // its FOG GATE (`gate`, '#rrggbb'): the colour of the seals its fights raise across their doorways (tasks.js)
      if (B.gate !== undefined && !(typeof B.gate === 'string' && /^#[0-9a-fA-F]{6}$/.test(B.gate))) throw new Error(`gameworld: ${at}.building.gate is '#rrggbb': the colour of the veil its fights seal their doorways with`);
      // its own GRADE (gameworld/grade.js words: a preset, dials, or { from, …dials }), over the world's on this level only
      if (B.grade !== undefined) { try { readGameGrade(B.grade); } catch (e) { throw new Error(`gameworld: ${at}.building.grade: ${e.message}`); } }
      if (L.mission !== undefined) {
        // A MISSION IN THE BUILDING (gameworld/mission-building.js): the firing range's rules, the building's rooms the
        // ground; its foes and its tasks the mission's, placed from the building's plan read as a fighting map
        const beside = ['goal', 'foes', 'course', 'arena', 'ground'].filter((k) => L[k] !== undefined);
        if (beside.length) throw new Error(`gameworld: ${at}: a mission in a building is the building and the mission (its foes and its tasks are the mission's): no ${beside.join(', ')} beside them`);
        if (B.complex !== undefined || B.ref !== undefined) throw new Error(`gameworld: ${at}.mission is laid in one building planned from its use: not in ${B.complex !== undefined ? 'a complex' : 'a building by ref'} (building: { use, fight? })`);
        let M;
        try { M = readMission(L.mission, 'mission'); } catch (e) { throw new Error(`gameworld: ${at}.${e.message}`); }
        for (const k of ['map', 'sections']) if (M[k] !== undefined) throw new Error(`gameworld: ${at}.mission.${k}: in a building the building is the map and its plan places the phases (arm up, a clear a band, the hold, the way out); drop ${k}, or lay the mission alone (no building) for ${k === 'map' ? 'a grown map' : 'sections down one line'}`);
        if (!loadoutOf(W)) throw new Error(`gameworld: ${at}.mission is laid from the guns the world carries, and this world carries none: a quick shooter's arms, a gun in the hero's right hand (an item that serves 'shoot'), or a feel whose template shoots`);
      }
    } else {
      if (!isObj(L.walk)) throw new Error(`gameworld: ${at}.walk is the level's graph { nodes, edges?, … } (or a building: ${at}.building)`);
      for (const k of ['kit', 'seed']) if (L.walk[k] !== undefined) throw new Error(`gameworld: ${at}.walk.${k}: a level's ${k} is its own (${k === 'kit' ? `${at}.style.kit` : `${at}.seed`}), handed to its sections`);
    }
    if (L.seed !== undefined && !Number.isFinite(L.seed)) throw new Error(`gameworld: ${at}.seed is a number`);
    const st = readStyle(L.style, `${at}.style`);
    if (st.look) Object.assign(st, lookFor(st.look, st.kit ?? style.kit, seed, `${W.id}-${id}`));
    // a level's palette: its own; the world's moved (`{ shift }`); or the world's script's shift for this level. It
    // recolours the kit the world started from (the level's own, else the world's base, not the world's recoloured kit)
    const own = st.palette, moved = isObj(own) && Object.keys(own).every((k) => k === 'shift');
    if ((moved || (own === undefined && style.palette?.script)) && !isObj(style.palette)) throw new Error(`gameworld: ${at}.style.palette { shift } moves the world's palette: give the world style.palette`);
    const shift = moved ? own.shift : own === undefined && style.palette?.script ? scriptShift(style.palette.script, ids.indexOf(id), ids.length) : null;
    if (shift) { const { script: _s, ...world } = style.palette; st.palette = { ...world, shift }; }
    if (st.palette) Object.assign(st, paletteFor(st.palette, st.kit ?? style.colours?.base ?? style.kit, `${W.id}-${id}`));
    if (st.civilization !== undefined) civ(st.civilization, `${at}.style.civilization`);
    if (L.places !== undefined) {
      if (!isObj(L.places)) throw new Error(`gameworld: ${at}.places is { town?, castle?, buildings? }`);
      for (const k of Object.keys(L.places)) {
        if (!['town', 'castle', 'buildings', 'street'].includes(k)) throw new Error(`gameworld: ${at}.places.${k} is not a place (town, castle, buildings, street)`);
        if (k === 'street') {
          // the town's street on the walk (era/stage-buildings.js): its first houses standing beside the trail
          const St = L.places.street;
          if (St !== true && !isObj(St)) throw new Error(`gameworld: ${at}.places.street is true or { houses?, enter?, goal?, doors?, walk? }`);
          if (isObj(St)) for (const kk of Object.keys(St)) if (!['houses', 'enter', 'goal', 'doors', 'walk', 'walls', 'inside'].includes(kk)) throw new Error(`gameworld: ${at}.places.street.${kk} is not a street setting (houses, enter, goal, doors, walk, walls, inside)`);
          if (isObj(St) && St.walls !== undefined && !(typeof St.walls === 'boolean' || typeof St.walls === 'string')) throw new Error(`gameworld: ${at}.places.street.walls is true (the town's own fortification, from its builders' language) or a fortification's id (crenellated, battered)`);
          if (isObj(St) && St.walk !== undefined && !(Array.isArray(St.walk) && St.walk.every((u) => typeof u === 'string'))) throw new Error(`gameworld: ${at}.places.street.walk is the uses walked into as part of the world ([\'shop\']), the rest of those entered at a door into a scene of their own`);
          if (isObj(St) && St.houses !== undefined && !(Number.isInteger(St.houses) && St.houses >= 1 && St.houses <= 12)) throw new Error(`gameworld: ${at}.places.street.houses is 1 to 12`);
          if (isObj(St) && St.enter !== undefined && !(Number.isInteger(St.enter) && St.enter >= 0 && St.enter <= 4) && !(Array.isArray(St.enter) && St.enter.length >= 1 && St.enter.length <= 4 && St.enter.every((u) => typeof u === 'string'))) throw new Error(`gameworld: ${at}.places.street.enter is 0 to 4 (the houses walked into), or the uses walked into (['shop', 'dwelling']: the first of each from the whole town)`);
          if (!L.places.town) throw new Error(`gameworld: ${at}.places.street is the town's street: give the level its town (places.town)`);
          continue;
        }
        if (k === 'buildings') {
          // buildings walked into as terrain (era/stage-buildings.js), each standing in a pocket of the walk
          const Bs = L.places.buildings;
          if (!Array.isArray(Bs) || !Bs.length) throw new Error(`gameworld: ${at}.places.buildings is [{ use, seed?, at?, node?, goal?, civilization?, kit? }], at least one`);
          Bs.forEach((b, i) => {
            if (!isObj(b) || !PROGRAM_IDS.includes(b.use)) throw new Error(`gameworld: ${at}.places.buildings[${i}].use is one of ${PROGRAM_IDS.join(', ')}`);
            for (const kk of Object.keys(b)) if (!['use', 'seed', 'at', 'node', 'goal', 'enter', 'civilization', 'kit', 'id', 'rooms', 'add'].includes(kk)) throw new Error(`gameworld: ${at}.places.buildings[${i}].${kk} is not a building setting`);
            if (b.enter !== undefined && !['walk', 'door'].includes(b.enter)) throw new Error(`gameworld: ${at}.places.buildings[${i}].enter is 'walk' (walked into as terrain) or 'door' (the scene changes at its door)`);
            if (b.node !== undefined && !L.walk?.nodes?.[b.node]) throw new Error(`gameworld: ${at}.places.buildings[${i}].node '${b.node}' is not a section of the walk`);
            if (b.civilization !== undefined) civ(b.civilization, `${at}.places.buildings[${i}].civilization`);
          });
          if (Bs.filter((b) => b.goal).length > 1) throw new Error(`gameworld: ${at}.places.buildings: one building holds the level's end (goal: true), at most`);
          continue;
        }
        if (isObj(L.places[k]) && L.places[k].civilization !== undefined) civ(L.places[k].civilization, `${at}.places.${k}.civilization`);
      }
    }
    // SCENES (playscape/ui/scenes.js): a level's directed moments, kept beside the level (the level itself lays without
    // them); each plays in one of the level's stages, its first unless `stage` names another
    const { scenes: sc, ...lv } = L;
    if (sc !== undefined) {
      if (!Array.isArray(sc)) throw new Error(`gameworld: ${at}.scenes is a list of scenes (get_play_vocab({ id: 'ui-scenes' })), each with stage?: '<node>'`);
      // (a level with no walk, an airspace's or a frame's, plays its scenes in its one stage)
      const nodes = Object.keys(L.walk?.nodes || {});
      const directed = sc.map(s => isObj(s) ? directLevelScene(s, L.seed ?? W.seed, W.levels) : s);
      const bare = directed.map((s, i) => {
        if (!isObj(s)) throw new Error(`gameworld: ${at}.scenes[${i}] is a scene { id, when, beats, if?, sets?, stage? }`);
        if (s.stage !== undefined && !nodes.includes(s.stage)) throw new Error(`gameworld: ${at}.scenes[${i}].stage names one of the level's stages (${nodes.join(', ')})`);
        const { stage: _, ...rest } = s;
        return rest;
      });
      try { readScenes({ scenes: bare }); } catch (e) { throw new Error(`gameworld: ${at}.${e.message.replace(/^play\./, '')}`); }
      sceneSets[id] = directed.map((s) => ({ ...s }));
    }
    // (an escape goal read to its locks and its room, a gauntlet to its arenas and its room: the level's id names their things)
    levels[id] = { ...lv, ...(lv.goal?.escape !== undefined || lv.goal?.gauntlet !== undefined ? { goal: { ...lv.goal, ...(lv.goal.escape !== undefined ? { escape: readEscapeGoal(lv.goal.escape, id) } : {}), ...(lv.goal.gauntlet !== undefined ? { gauntlet: readGauntletGoal(lv.goal.gauntlet, id, Object.keys(bestiaryOf({ foes }))) } : {}) } } : {}), style: st };
  }
  const links = (W.links ?? []).map((e, i) => {
    if (!isObj(e)) throw new Error(`gameworld: links[${i}] is { from, to, kind? }`);
    for (const k of Object.keys(e)) if (!['from', 'to', 'kind', 'key', 'keyAt', 'needs', 'by'].includes(k)) throw new Error(`gameworld: links[${i}].${k} is not a link setting (from, to, kind, key, keyAt, needs, by)`);
    // BY: a crossing (a megaworld's `crossings`): the way is taken aboard, its trip shown while the next map is built
    if (e.by !== undefined && !CROSSINGS[e.by]) throw new Error(`gameworld: links[${i}].by is how the way is crossed: ${Object.keys(CROSSINGS).join(', ')}`);
    for (const k of ['from', 'to']) if (!levels[e[k]]) throw new Error(`gameworld: links[${i}].${k} '${e[k]}' is not a level (levels: ${ids.join(', ')})`);
    if (e.from === e.to) throw new Error(`gameworld: links[${i}] leads '${e.from}' to itself`);
    const kind = e.kind ?? 'road';
    if (!LINK_KINDS[kind]) throw new Error(`gameworld: links[${i}].kind '${kind}' is not a link (${Object.keys(LINK_KINDS).join(', ')})`);
    // a KEY locks the way from `from` to `to` in a map world: an item or one of the hero's powers (levels.js tells them
    // apart), laid as a pickup in level `keyAt` (a level other
    // than `to`), carried in the bag; going back the other way is never locked
    if (e.key !== undefined || e.keyAt !== undefined) {
      if (W.topology !== 'interconnected') throw new Error(`gameworld: links[${i}].key locks a door in a map world: set topology: 'interconnected', or leave the key out`);
      if (typeof e.key !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(e.key)) throw new Error(`gameworld: links[${i}].key is one lower-case id, what opens it: an item (key, rune, lantern…) or one of the hero's powers`);
      if (!levels[e.keyAt]) throw new Error(`gameworld: links[${i}].keyAt names the level the ${e.key} is found in (levels: ${ids.join(', ')})`);
      if (e.keyAt === e.to) throw new Error(`gameworld: links[${i}].keyAt is behind its own door: lay the ${e.key} in a level reached without it`);
    }
    // NEEDS: the way from `from` to `to` stays shut until a quest's flag is set (the story opens it: a dungeon not entered
    // before its quest is given); the flag one a quest starts or completes on, so every level's journal carries it
    if (e.needs !== undefined) {
      if (W.topology !== 'interconnected') throw new Error(`gameworld: links[${i}].needs shuts a way in a map world: set topology: 'interconnected', or leave it out`);
      // (and the flag the boss's fall sets, battles.sets: a story flag as a quest's is)
      const QF = new Set([...(Array.isArray(W.quests) ? W.quests : []).flatMap((q) => [q?.starts, ...(Array.isArray(q?.steps) ? q.steps.map((st) => st?.done) : [])]), W.battles?.sets].filter((f) => typeof f === 'string'));
      if (typeof e.needs !== 'string' || !QF.has(e.needs)) throw new Error(`gameworld: links[${i}].needs is a quest's flag, one a quest starts or a step is done on (${[...QF].join(', ') || 'the world has no quests'}): the way opens with the story`);
    }
    return { from: e.from, to: e.to, kind, ...(e.key ? { key: e.key, keyAt: e.keyAt } : {}), ...(e.needs ? { needs: e.needs } : {}), ...(e.by ? { by: e.by } : {}) };
  });
  const campaign = W.campaign === undefined ? null : campaignForWorld(W.campaign, W);
  const start = W.start ?? campaign?.opening.id ?? ids[0];
  // the hub: a level of the world, in a map (where every way runs both ways, so each way out of it leads back)
  if (W.hub !== undefined) {
    if (typeof W.hub !== 'string' || !levels[W.hub]) throw new Error(`gameworld: hub names the level that is the world's centre (levels: ${ids.join(', ')})`);
    if (W.topology !== 'interconnected') throw new Error('gameworld: hub is a map world\'s centre: set topology: \'interconnected\' (every way runs both ways), with links from the hub to the levels around it');
  }
  if (!levels[start]) throw new Error(`gameworld: start '${start}' is not a level (levels: ${ids.join(', ')})`);
  // the errands (errand.js): sent out across the map with a list, home to a giver; malformed refused here, laws advise
  const errands = readErrands(W.errands, { levels, ids, links, start, topology: W.topology, foes });
  // the factions (factions.js): the sides of an open city, each its turf, its contact and its board; a posting's name is no errand's
  const factions = readFactions(W.factions);
  for (const F of factions ?? []) if (F.crew && !(foes && Object.hasOwn(foes, F.crew))) throw new Error(`gameworld.factions.${F.id}.crew: '${F.crew}' is not in the world's bestiary (foes: ${foes ? Object.keys(foes).join(', ') : 'none written'})`);
  for (const F of factions ?? []) for (const P of F.board) if ((errands ?? []).some((E) => E.id === P.id)) throw new Error(`gameworld.factions.${F.id}.board: '${P.id}' is an errand's name: a posting has its own`);
  // the open world's beats (unlocks.js): what an errand paid opens, the phone's apps, its jobs, the shops, the factions
  const unlocks = readUnlocks(W.unlocks, { errands, factions, shops: W.shops !== undefined ? readShops(W.shops) : null, municipal: W.municipal !== undefined ? readMunicipal(W.municipal) : null, apps: W.ui?.phone?.apps ?? null });
  // the character book, the equipment and the mechanics: read here, so a world says what is wrong with them at once; kept only when present
  const characters = W.characters === undefined || W.characters === null ? null : readCharacters(W.characters);
  const equipment = W.equipment === undefined || W.equipment === null ? null : readEquipment(W.equipment);
  const mechanics = W.mechanics === undefined || W.mechanics === null ? null : readMechanics(W.mechanics);
  if (W.made !== undefined && W.made !== null) readMade(W.made);   // the runner's record: read, never carried
  if (W.quick !== undefined && W.quick !== null) readQuick(W.quick);   // a quick game's goal (quick.js): read, never carried
  // the front: its shape read here (its menu against a game of several levels; the game's own check sees the count)
  if (W.front !== undefined) { const e = readFront(W.front, { levels: 2, run: !!(isObj(W.quick) && W.quick.run), where: 'gameworld: front' }); if (e.length) throw new Error(e.join('\n')); }
  // the interface's look (its theme, whose colours, its languages): the interface department's (interface-look.js)
  if (W.ui !== undefined) { const e = readUi(W.ui, 'gameworld: ui'); if (e.length) throw new Error(e.join('\n')); }
  // the game's flow (game/flow.js), the game director's: its levels by the world's level ids, its cinematics' scenes the
  // story's moments or the levels' own scenes
  // (or the one word 'play': the flow its front, levels and run make, started in play, flow.js FLOW_IN_PLAY)
  if (W.flow !== undefined && W.flow !== FLOW_IN_PLAY) {
    const scenes = [...(Array.isArray(W.story) ? W.story.map((m) => m && m.id) : []), ...Object.values(sceneSets).flat().map((sc) => sc.id)].filter(Boolean);
    const e = readFlow(W.flow, { levels: ids, scenes, where: 'gameworld: flow' });
    if (e.length) throw new Error(e.join('\n'));
  }
  // the game's set-up (setup.js): what the player chooses before a level loads, lowered into every level's turn
  if (W.setup !== undefined) { const e = readSetup(W.setup, 'gameworld: setup'); if (e.length) throw new Error(e.join('\n')); }
  if (W.intent !== undefined) readIntent(W.intent);   // what game it is (intent.js): read here, laid by the levels
  const feel = W.feel === undefined || W.feel === null ? null : readFeel(W.feel);   // how the hero moves (feel/lower.js)
  const foot = readFoot(W.foot);   // how the hero goes on foot, a person's pace and weight (foot.js)
  // how its effects are drawn and timed (juice.js): 'auto', false, or words over the game's own register and game type
  if (W.juice !== undefined && W.juice !== 'auto' && W.juice !== false) {
    if (!isObj(W.juice)) throw new Error('gameworld: juice is \'auto\' (the game\'s register and game type), false, or { register?, flavor?, …dials } (scene/juice-style.js)');
    try { readJuiceStyle(W.juice, 'juice'); } catch (e) { throw new Error(`gameworld: ${e.message}`); }
  }
  // its weapons and strings (arsenal.js): the practice room's arsenal, laid on every level's hero that strikes
  readGameArsenal(W.arsenal);
  // its trees (trees/tree.js): the skill tree on how the hero moves, the tech tree on its spells and attacks
  if (W.trees !== undefined) { try { readTrees(W.trees); } catch (e) { throw new Error(`gameworld: ${e.message}`); } }
  // its sound (sound-sheet.js): the sheet's style and any slot or cue it names by shelf word, over what the game solves
  readSound(W.sound);
  // its music (audio-direction.js): the audio direction every audio page reads, and the score's cue sheet
  readMusic(W.music);
  // the style meter (style-meter.js): how well the hero fights, on every level
  readStyleMeter(W.styleMeter);
  // what the hero carries of the arsenal (carried.js): its slots, the weapons it starts with, checked against the kit's
  if (W.loadout !== undefined) readLoadout(W.loadout, arsenalOfGame({ arsenal: W.arsenal, feel: W.feel })?.arsenal ?? null);
  // its fights, settled in the game room and kept by name (fights.js): each a kind, a seed, its waves read on the bestiary
  if (W.fights !== undefined) readFights(W.fights, { foes: foes ?? undefined });
  // its world clock (tempo.js): moments that slow or hold its live levels on what happens in play
  readGameTempo(W.tempo);
  // its keying (keying.js): its bodies drawn on twos or threes in play, each layer its own grain
  readGameKeying(W.keying);
  // its grade (grade.js): the look laid over every frame of its levels, the base its moments' looks push from
  readGameGrade(W.grade);
  // the games inside the game (minigames.js): as written, else what the prompt's words ask for
  // (the Game Brief, gmn.js: the workflow's, read here and carried)
  readGameBrief(W.gameBrief);
  // its backdrop (lorecube/backdrop.js): the setting's narrative lore, extracted: what happened before play, how the
  // world stands, what is open. Read here and carried; the book hands it to each chapter (chapterDigest). It lays
  // nothing on a level: a world without one is unchanged
  // what the creator brought, read before the first goalpost (intake.js): a record, never a page
  if (W.intake !== undefined) readIntake(W.intake);
  // who made the game (credits.js): read from the recipe, a record, never a page; a world without it rolls as it did
  if (W.credits !== undefined) readCredits(W.credits);
  // the pitch (rails.js): the template the game starts from and where it departs: a record, never a page
  if (W.rail !== undefined && W.rail !== null) readRail(W.rail);
  if (W.backdrop !== undefined && W.backdrop !== null) { try { readBackdrop(W.backdrop); } catch (e) { throw new Error(`gameworld: backdrop${e.message.replace(/^lorecube: backdrop/, '')}`); } }
  const megaworld = readMegaworld(W.megaworld, W.levels);
  const minigames = W.minigames !== undefined ? readMinigameBook(W.minigames) : typeof W.brief?.prompt === 'string' ? minigamesOfWords(W.brief.prompt)?.games ?? null : null;
  if (W.moves !== undefined && typeof W.moves !== 'boolean') throw new Error('gameworld: moves is true (every person the run makes takes a blow on its own rig: a hit, a stagger, a fall and a rise) or false');
  // the walled-core dungeon (wcd/wcd.js): its spaces, doors and critical path over the world's levels; its principles
  // advise (design_game's readout), a malformed one is refused here
  // the book's skin (book-skin.js): how the world's book looks, authored as data; none, the book as it was
  const book = (() => { try { return readBookSkin(W.book); } catch (e) { throw new Error(`gameworld: ${e.message}`); } })();
  const wcd = W.wcd === undefined || W.wcd === null ? null : (() => { try { return readWcd(W.wcd, { levels: ids, escapes: ids.filter((id) => W.levels[id]?.goal?.escape !== undefined) }); } catch (e) { throw new Error(`gameworld: ${e.message}`); } })();
  // the quest open world (qow/qow.js), the WCD's opposite pole: its regions a geocity's, joined sideways; its principles
  // advise (design_game's readout), a malformed one is refused here
  const qow = W.qow === undefined || W.qow === null ? null : (() => { try { return readQow(W.qow, { levels: ids }); } catch (e) { throw new Error(`gameworld: ${e.message}`); } })();
  // the main quest (main-quest.js): the game's acts, a beat at a time, each played as one of the book's structures; its
  // laws advise (design_game's readout), a malformed one is refused here. Its core loop (core-loop.js) is read the same
  const mainQuest = W.mainQuest === undefined || W.mainQuest === null ? null : (() => { try { return readMainQuest(W.mainQuest, mainQuestContext(W)); } catch (e) { throw new Error(`gameworld: ${e.message}`); } })();
  try { readLoop(W.loop); } catch (e) { throw new Error(`gameworld: ${e.message}`); }
  const player = W.player === undefined ? null : readPlayer(W.player);
  if (player && !Object.values(levels).some(l=>l.infiltration)) throw Error('gameworld: player profiles require an infiltration level');
  return { id: W.id, name: W.name ?? W.id, seed, style, civilizations, civIds, levels, ids, links, start, ...(player ? {player} : {}), ...(campaign ? { campaign } : {}), ...(megaworld ? { megaworld } : {}), ...(W.ride !== undefined ? { ride: JSON.parse(JSON.stringify(W.ride)) } : {}), ...(wcd ? { wcd } : {}), ...(qow ? { qow } : {}), ...(mainQuest ? { mainQuest } : {}), ...(errands ? { errands } : {}), ...(factions ? { factions } : {}), ...(law ? { law } : {}), ...(W.shops !== undefined && readShops(W.shops) ? { shops: readShops(W.shops) } : {}), ...(W.municipal !== undefined && readMunicipal(W.municipal) ? { municipal: readMunicipal(W.municipal) } : {}), ...(W.hidden !== undefined && readHidden(W.hidden) ? { hidden: readHidden(W.hidden) } : {}), ...(unlocks ? { unlocks } : {}), ...(book ? { book } : {}), ...(characters ? { characters } : {}), ...(equipment ? { equipment } : {}), ...(mechanics ? { mechanics } : {}), ...(feel ? { feel } : {}), ...(foot ? { foot } : {}), ...(W.juice !== undefined ? { juice: W.juice } : {}), ...(W.arsenal !== undefined ? { arsenal: W.arsenal } : {}), ...(W.sound !== undefined ? { sound: W.sound } : {}), ...(W.music !== undefined ? { music: W.music } : {}), ...(W.tempo !== undefined ? { tempo: W.tempo } : {}), ...(W.keying !== undefined ? { keying: W.keying } : {}), ...(W.trees !== undefined ? { trees: W.trees } : {}), ...(W.grade !== undefined ? { grade: W.grade } : {}), ...(W.battles !== undefined ? { battles: readBattles(W.battles, characters, ids) } : {}), ...(minigames ? { minigames } : {}), ...(W.mounts != null && W.mounts !== false ? { mounts: readMounts(W.mounts) } : {}), ...(W.roll != null && W.roll !== false ? { roll: readWorldRoll(W.roll) } : {}), ...(W.moves ? { moves: true } : {}), ...(foes ? { foes } : {}), ...(W.camera ? { camera: W.camera } : {}), ...(screen ? { screen: W.screen } : {}), ...(W.xr ? { xr: W.xr } : {}), ...(W.room !== undefined ? { room: W.room } : {}), ...(W.topology ? { topology: W.topology } : {}), ...(W.hub !== undefined ? { hub: W.hub } : {}), ...(W.quick ? { quick: W.quick } : {}), ...(W.front !== undefined ? { front: W.front } : {}), ...(W.hud !== undefined ? { hud: readHudLook(W.hud) } : {}), ...(W.ui !== undefined ? { ui: W.ui } : {}), ...(W.flow !== undefined ? { flow: W.flow } : {}), ...(W.setup !== undefined ? { setup: W.setup } : {}), ...(W.intent !== undefined ? { intent: W.intent } : {}), ...(typeof W.brief?.prompt === 'string' && characters?.casting ? { prompt: W.brief.prompt } : {}), ...(Object.keys(sceneSets).length ? { scenes: sceneSets } : {}), ...(W.story !== undefined ? storyParts(readStory(W.story, { characters })) : {}), ...(W.quests !== undefined ? { quests: readGameQuests(W.quests, readStory(W.story)) } : {}), ...(W.fights !== undefined ? { fights: W.fights } : {}), ...(W.loadout !== undefined ? { loadout: W.loadout } : {}), ...(W.styleMeter !== undefined ? { styleMeter: W.styleMeter } : {}), [READ]: true };
}

/**
 * A building level that is a COMPLEX (network/complex.js): its buildings its own (`complex.buildings`), or the dungeon's
 * spaces on the level, on the critical path's order (each a building of its use, in its look, stood beside the one
 * before it), or a campus's (network/campuses.js); its passages between the pairs a door of the dungeon joins (whatever
 * the door's via: a passage below grade, both ways), unless it names its own; played from the first space on the path
 * to the last (`from`, `to`), else from its first building to its last.
 * → { use, complex, from, to } (`use` the goal building's), refused by name.
 */
function complexOfLevel(G, id, B, spaces, seed) {
  const at = `levels.${id}.building.complex`, X = B.complex === true ? {} : B.complex;
  const rank = (sid) => { const i = G.wcd?.path?.indexOf(sid) ?? -1; return i < 0 ? Infinity : i; };
  const here = spaces.slice().sort((a, b) => rank(a.id) - rank(b.id) || a.depth - b.depth);
  let buildings = X.buildings;
  if (X.campus !== undefined) {
    // (a campus: its own buildings and network, network/campuses.js; a space named for one of its buildings plays it)
    const campus = { campus: X.campus, ...(X.network !== undefined ? { network: X.network } : {}), ...(X.yard !== undefined ? { yard: X.yard } : {}), seed };
    let read;
    try { read = readComplex(campus); } catch (e) { throw new Error(`gameworld: ${at}: ${e.message.replace(/^complex: /, '')}`); }
    const ids = read.buildings.map((b) => b.id), onPath = here.filter((sp) => ids.includes(sp.id) && rank(sp.id) < Infinity);
    const from = X.from ?? onPath[0]?.id ?? ids[0], to = X.to ?? onPath[onPath.length - 1]?.id ?? ids[ids.length - 1];
    for (const [k, v] of [['from', from], ['to', to]]) if (!ids.includes(v)) throw new Error(`gameworld: ${at}.${k} '${v}' is not one of its buildings (${ids.join(', ')})`);
    return { use: read.buildings.find((b) => b.id === to).use, complex: campus, from, to };
  }
  if (buildings === undefined) {
    if (!here.length) throw new Error(`gameworld: ${at} names no buildings and no space of the world's dungeon (wcd) stands on this level: give it buildings, or set spaces' level to '${id}'`);
    const bare = here.filter((sp) => !sp.use);
    if (bare.length) throw new Error(`gameworld: ${at}: the dungeon's space${bare.length > 1 ? 's' : ''} ${bare.map((sp) => `'${sp.id}'`).join(', ')} on this level name${bare.length > 1 ? '' : 's'} no use: a complex's building is one (its space's use)`);
    buildings = here.map((sp, i) => ({ id: sp.id, use: sp.use, at: i ? { beside: here[i - 1].id, side: '+x' } : [0, 0], ...(sp.look ? { look: sp.look } : {}), ...(sp.facility ? { layouts: { ...FACILITIES[sp.facility].layouts } } : {}) }));
  } else if (Array.isArray(buildings)) {
    // (a building named for a space wears its look when it names none)
    buildings = buildings.map((b) => { const sp = here.find((x) => x.id === b?.id); return sp?.look && b.look === undefined ? { ...b, look: sp.look } : b; });
  }
  const ids = new Set(Array.isArray(buildings) ? buildings.map((b) => b?.id) : []);
  const doors = G.wcd ? G.wcd.doors.filter((d) => ids.has(d.from) && ids.has(d.to)) : [];
  const network = { ...(X.network ?? {}), ...(X.network?.links === undefined && doors.length ? { links: doors.map((d) => [d.from, d.to]) } : {}) };
  const complex = { buildings, ...(Object.keys(network).length ? { network } : {}), ...(X.yard !== undefined ? { yard: X.yard } : {}), seed };
  try { readComplex(complex); } catch (e) { throw new Error(`gameworld: ${at}: ${e.message.replace(/^complex: /, '')}`); }
  const onPath = here.filter((sp) => ids.has(sp.id) && rank(sp.id) < Infinity);
  const from = X.from ?? onPath[0]?.id ?? buildings[0].id, to = X.to ?? onPath[onPath.length - 1]?.id ?? buildings[buildings.length - 1].id;
  for (const [k, v] of [['from', from], ['to', to]]) if (!ids.has(v)) throw new Error(`gameworld: ${at}.${k} '${v}' is not one of its buildings (${[...ids].join(', ')})`);
  return { use: buildings.find((b) => b.id === to).use, complex, from, to };
}

/**
 * A level as its world hands it down: `{ id, name, seed, style, built, ledger, level, town }`. `level` is the recipe
 * `layLevel` reads; `town` the town's recipe in its civilization's language, its castle raised by its own, or null;
 * `built` who built them ({ town, castle } civilization ids); `ledger` every override, the level's and its parts'.
 */
export function resolveLevel(world, id) {
  const G = readGameworld(world);
  const L = G.levels[id];
  if (!L) throw new Error(`gameworld: '${id}' is not a level (levels: ${G.ids.join(', ')})`);
  const style = over(G.style, L.style), seed = L.seed ?? levelSeed(G.seed, id);
  const ledger = differences(G.style, L.style, 'level', id);

  // a kitchen level (kitchen-shifts.js, laid by kitchen-level.js): its own room, its shift read as written
  if (L.kitchen) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, kitchen: { ...L.kitchen } };
  // an airspace level: its map, its ground (a runway when it names no pads) and its course (planned unless declined)
  // (a scroll stage, scroll-stage/: no flight map, no ground, no course; its scroll rides as written)
  if (L.airspace?.scroll !== undefined) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, airspace: { scroll: L.airspace.scroll } };
  if (L.airspace) {
    // (a space map has no ground: its rocks are `space`; its assist rides as on any airspace)
    // (a rail stage has its path and no course; its airframe, and its rail, ride as written)
    // (a cockpit's sortie has its flight groups and no gates, as a rail stage has its path)
    // (a cockpit mission's briefing, its design, rides as written: scene/channels/briefing.js tells it as the level loads)
    // (a flying lesson's brief rides as written: scene/channels/lesson-brief.js tells it as the lesson loads)
    // (an assault frame's field has no course and no runway: it is fought on its feet, frame-goal.js)
    const { map = {}, ground = {}, rail, cockpit, frame, course = !rail && !cockpit && !frame, space, assist, airframe, briefing, sky, lesson } = L.airspace, inSpace = isSpace(L.airspace);
    return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, airspace: { map, ...(inSpace ? (space ? { space } : {}) : { ground: { ...ground, pads: ground.pads ?? (frame ? [] : [{ kind: 'runway', at: [0.5, 0.25] }]) } }), ...(course ? { course } : {}), ...(frame ? { frame } : {}), ...(assist ? { assist } : {}), ...(airframe !== undefined ? { airframe } : {}), ...(rail ? { rail } : {}), ...(cockpit ? { cockpit } : {}), ...(briefing ? { briefing } : {}), ...(sky !== undefined && !inSpace ? { sky } : {}), ...(lesson ? { lesson } : {}) } };
  }
  // a glyph-map level: the map's level as the map kind takes it (level/grid-scene.js), its seed the level's
  if (L.glyphs) {
    const { tile, rows, key, regions, plan, segments, kit = 'isekai-meadow', era, ...words } = L.glyphs;
    const grid = gridOfGlyphs(L.glyphs);
    // (the style's geocube paints the map, every tile lowered under it, level/grid-scene.js: its terrain and its hour with
    // it; a map's own kit or cube wins)
    // (its era, the map's own: the cube that paints it read in that render, a cube naming its own era keeping it)
    const painted = style.geocube !== undefined && L.glyphs.kit === undefined && words.geocube === undefined;
    const cube = painted ? { geocube: era !== undefined ? cubeInEra(cubeInPalette(style.geocube, style.palette), era) : cubeInPalette(style.geocube, style.palette), ...(style.terrain !== undefined ? { terrain: style.terrain } : {}), ...(style.hour !== undefined ? { hour: style.hour } : {}) } : {};
    return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, glyphs: { ...(painted ? {} : { kit }), seed: seed >>> 0, grid, ...cube, ...words } };
  }
  // a side map level: its zone chain as written (levels.js lays it on the level's geocube for the world's hero)
  if (L.sidemap) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, sidemap: L.sidemap };
  // a metroidvania level: its box as written (levels.js builds it for the world's hero)
  if (L.metroidvania) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, metroidvania: L.metroidvania, ...(L.segment !== undefined ? { segment: L.segment } : {}) };
  // a geocity level: the district on the level's geocube (a morning valley unless the style names one), as a geotown's
  if (L.geocity) {
    const c0 = cubeInPalette(style.geocube ?? 'valley-morning', style.palette), c1 = typeof c0 === 'string' ? { from: c0 } : c0, cube = c1.era ? c1 : { ...c1, era: 'gen-7' };
    return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, geocity: { spec: { ...L.geocity }, cube, ...skyOfStyle(style) } };
  }
  // a geotown level: the town on the level's geocube (a morning valley unless the style names one), read in the seventh
  // generation unless the cube names its era (a town walked is drawn as form); the style's hour its light
  if (L.geotown) {
    const c0 = cubeInPalette(style.geocube ?? 'valley-morning', style.palette), c1 = typeof c0 === 'string' ? { from: c0 } : c0, cube = c1.era ? c1 : { ...c1, era: 'gen-7' };
    const { enter = GEOTOWN_ENTER, route, ...spec } = L.geotown;
    return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, geotown: { spec, cube, enter, ...(route ? { route } : {}), ...skyOfStyle(style) } };
  }
  // an industrial level: its yard's words and its mission's, its seed the level's unless the mission names one
  if (L.industrial !== undefined) { const spec = readMission(L.mission ?? true, 'mission'); return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, industrial: { I: readIndustrial(L.industrial, `levels.${id}.industrial`), spec, seed: spec.seed ?? (seed >>> 0) } }; }
  // an infiltration level: its words as read (levels.js lays it: infiltration-level.js)
  if (L.infiltration !== undefined) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, infiltration: L.infiltration };
  // a mission level: its settings as read, its seed the level's unless it names one (levels.js lays it)
  if (L.mission && !L.building) { const spec = readMission(L.mission, 'mission'); return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, mission: { spec, seed: spec.seed ?? (seed >>> 0) } }; }
  // a runner level: the run's settings, its seed the level's unless it names one (levels.js lays it)
  // an obstacle course: its settings (levels.js lays the lane for the world's hero)
  if (L.obstacles) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, obstacles: readObstacles(L.obstacles) };
  // a street level: its words (levels.js lays it on the game's hero and foes: brawl-cast.js streetLevel)
  if (L.street) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, brawlStreet: L.street };
  if (L.runner) return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, runner: { ...(L.runner === true ? {} : L.runner), seed: (L.runner === true ? undefined : L.runner.seed) ?? (seed >>> 0) } };
  // a roadway level: its course and its form (a lap unless its course runs end to end), laid by levels.js
  if (L.roadway) {
    const { course = 'kart-oval', dress, form, kit, scape, mood, language, items } = L.roadway;
    const open = form === undefined && (course === 'rally-stage' || (isObj(course) && course.closed === false));
    // the kit: the look's words (composed again wherever the track is drawn) or the kit's id
    const drawn = kit === true ? (style.look ? { look: style.look.intent, base: style.look.base, ...(Number.isInteger(style.look.seed) ? { seed: style.look.seed } : Number.isInteger(G.seed) ? { seed: G.seed } : {}) } : style.kit) : kit || null;
    return { id, name: L.name ?? id, seed, style, built: null, ledger, level: null, town: null, roadway: { form: form ?? (open ? 'stage' : 'circuit'), course, ...(dress ? { dress } : {}), ...(drawn ? { kit: drawn } : {}), ...(scape ? { scape } : {}), ...(mood ? { mood } : {}), ...(language ? { language } : {}), ...(items ? { items } : {}) } };
  }

  // a city level: its plan, built in its civilization's language (unless it names a grammar document of its own), painted
  // by the level's geocube, cut into the segments it is played by (levels.js lays them)
  if (L.city) {
    const { civilization, from, to, stalker, ...plan } = L.city, civId = civilization ?? style.civilization, C = G.civilizations[civId];
    if (civId !== style.civilization) ledger.push({ scope: 'level', at: `${id}/city`, key: 'civilization', world: style.civilization, local: civId });
    const kit = hasStructureRails(style.kit) ? style.kit : 'isekai-meadow', anchor = C.anchor ?? STRUCTURE_RAILS[kit]?.anchor ?? null;
    const grammar = isObj(plan.grammar) ? plan.grammar : civilizationGrammar(anchor, kit, seed, typeof plan.grammar === 'string' ? { base: plan.grammar } : {});
    // its buildings walked into, not entered by a door: a door's inside is not a level of this world yet
    const sg = plan.segments === undefined || plan.segments === true ? {} : plan.segments;
    const city = { ...plan, seed: plan.seed ?? seed, grammar, segments: { ...sg, enter: { walk: 2, door: 0, ...(sg.enter ?? {}) } }, ...(plan.paint === undefined && style.geocube !== undefined ? { paint: { geocube: cubeInPalette(style.geocube, style.palette) } } : {}) };
    return { id, name: L.name ?? id, seed, style, built: { city: civId }, ledger, level: null, town: null, city: { plan: city, civilization: civId, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}), ...(stalker ? { stalker: true } : {}) } };
  }

  // a building level: who built it, in what language, and the program it is laid from (levels.js lays it)
  if (L.building) {
    const B = L.building, civId = B.civilization ?? style.civilization, C = G.civilizations[civId];
    if (civId !== style.civilization) ledger.push({ scope: 'level', at: `${id}/building`, key: 'civilization', world: style.civilization, local: civId });
    const anchor = C.anchor ?? STRUCTURE_RAILS[style.kit]?.anchor ?? null;
    // (the walled-core dungeon's spaces on this level, wcd/wcd.js: a complex's buildings; else the one it is, the space
    // of its use where several stand on it: its use the building's when it names none, its look composes the building,
    // its tone colours it)
    const spaces = G.wcd ? Object.values(G.wcd.spaces).filter((sp) => sp.level === id) : [];
    if (B.complex !== undefined) {
      const building = { ...complexOfLevel(G, id, B, spaces, seed), seed: B.seed ?? seed, civilization: civId, ...(anchor !== null ? { anchor } : {}) };
      return { id, name: L.name ?? id, seed, style, built: { building: civId }, ledger, level: null, town: null, building };
    }
    const space = spaces.find((sp) => B.use !== undefined && sp.use === B.use) ?? spaces[0] ?? null;
    // (the space's facility, when the building names no use of its own nor a facility: era/facilities.js)
    const spaceFacility = space?.facility && B.facility === undefined && (B.use === undefined || B.use === space.use) ? { facility: space.facility } : {};
    // (a MISSION in it, mission-building.js: the building designed as a fighting map unless it says otherwise, `fight`
    // true where it names none and an explicit false kept; the mission's settings as read, its seed the level's)
    const fought = L.mission !== undefined && B.fight === undefined ? { fight: true } : {};
    const building = B.ref !== undefined ? { ref: B.ref, ...(B.goal !== undefined ? { goal: B.goal } : {}) }
      : { ...B, ...fought, ...spaceFacility, use: B.use ?? (B.facility !== undefined ? FACILITIES[B.facility].use : space?.use), seed: B.seed ?? seed, civilization: civId, ...(anchor !== null ? { anchor } : {}), ...(space?.look ? { look: space.look } : {}), ...(space?.tone !== undefined ? { tone: space.tone } : {}) };
    const mission = L.mission !== undefined ? (() => { const spec = readMission(L.mission, 'mission'); return { mission: { spec, seed: spec.seed ?? (seed >>> 0) } }; })() : {};
    return { id, name: L.name ?? id, seed, style, built: { building: civId }, ledger, level: null, town: null, building, ...mission };
  }

  // the LAND (nature.js landToLevel): the forms the style names (the level's over the world's), lowered onto what the
  // walk's stages draw them by; what it leaves out, and every setting a section names itself, stays as it was
  const sectionOf = (n) => ['trail', 'meru'].find((s) => n && n[s] !== undefined);
  const lowered = style.land ? landToLevel(style.kit, style.land, { seed, painted: style.geocube !== undefined, sections: [...new Set(Object.values(L.walk.nodes || {}).map(sectionOf).filter(Boolean))], trail: style.trail }) : null;
  // the walk: each section given the ground's character first, its own recipe over it
  const nodes = {};
  for (const [nid, n] of Object.entries(L.walk.nodes || {})) {
    const section = sectionOf(n), at = `${id}/${nid}`;
    if (!section) { nodes[nid] = n; continue; }   // readLevel says what is wrong with it
    const own = n[section] === true ? {} : n[section];
    if (!isObj(own)) { nodes[nid] = n; continue; }
    const written = { ...(style[section] || {}), ...own }, recipe = lowered?.[section] ? landUnder(section, lowered[section], written, L.ground?.tune) : written;
    for (const k of Object.keys(own)) if (GROUPS[section].includes(k) && style[section]?.[k] !== undefined && !same(style[section][k], own[k])) ledger.push({ scope: 'section', at, key: `${section}.${k}`, world: style[section][k], local: own[k] });
    if (n.kit !== undefined && resolveKitId(n.kit) !== style.kit) ledger.push({ scope: 'section', at, key: 'kit', world: style.kit, local: resolveKitId(n.kit) });
    if (section === 'trail') readOutTrail(recipe); else readLocalMeru(recipe);
    nodes[nid] = { ...n, [section]: recipe };
  }
  // the sky: the level's own (the world's or its override), each section's stage takes it; a node's own is the ledger's
  // the level's own ground (level/ground.js): its grid, its dials and its edits, laid on its trails when it is laid out
  // the hour: the geocube's outside at it, on each stage the cube paints (a level with no cube is lit as before: levels.js)
  const level = { ...L.walk, kit: style.kit, seed, nodes, ...(style.weather ? { weather: style.weather } : {}), ...(L.ground !== undefined ? { ground: L.ground } : {}),
    ...(style.geocube !== undefined ? { geocube: cubeInPalette(style.geocube, style.palette) } : {}), ...(style.terrain !== undefined ? { terrain: style.terrain } : {}), ...(style.domain !== undefined ? { domain: style.domain } : {}),
    ...(style.hour !== undefined && style.geocube !== undefined ? { hour: style.hour } : {}),
    // (the land's sky, on every section the cube paints, unless the walk names its own)
    ...(lowered?.clouds && L.walk.clouds === undefined ? { clouds: lowered.clouds } : {}) };
  let lv = readLevel(level);
  // what game it is (intent.js): the ground laid for its concerns (lay-concerns.js), under the level's own; a world
  // whose cube lays nothing on the ground is as it was
  const ids = concernIds(cubeOfWorld(G).cube);
  // the arena its cube asks for, tunnelled from the level's words (tunnel-arena.js): its plan sizes the ground laid
  const arenaRun = ids.includes('arena') ? tunnelArena(typeof L.arena === 'string' ? L.arena : L.arena?.words ?? 'an arena', { seed, spawns: (isObj(L.arena) && L.arena.spawns) || 8, ...(isObj(L.arena) && L.arena.weapons ? { weapons: L.arena.weapons } : {}), ...(isObj(L.arena) && L.arena.teams ? { teams: L.arena.teams } : {}) }) : null;
  const lays = ids.some((c) => LAID[c]?.includes('ground')) ? groundLays(ids, lv, levelFrame(lv, sequentialOrder(lv), lv.ground?.cell ?? GROUND_CELL.d), { arena: arenaRun?.plan ?? null }) : null;
  let field = null, board = null, loop = null, arena = null;
  if (lays?.laid.length) {
    const g = L.ground ?? {};
    level.ground = { ...g, ...(lays.tune ? { tune: { ...lays.tune, ...(g.tune ?? {}) } } : {}), ...(lays.edits.length ? { edits: [...(g.edits ?? []), ...lays.edits] } : {}) };
    lv = readLevel(level);
    const F2 = levelFrame(lv, sequentialOrder(lv), lv.ground?.cell ?? GROUND_CELL.d);
    if (lays.laid.includes('fields')) field = fieldSite(F2)?.centre ?? null;
    if (lays.laid.includes('board')) board = boardSite(F2)?.centre ?? null;
    if (lays.laid.includes('loop')) loop = loopSite(F2);
    if (lays.laid.includes('arena')) {
      const site = arenaSite(F2, arenaRun.plan.half), R = arenaRun;
      arena = site && { ...site, plan: R.plan, tunnel: { words: R.intent, held: R.held, complete: R.complete, passes: R.passes.length, gaps: R.gaps.map((g) => ({ trait: g.trait, word: g.word, why: g.why, proposal: g.proposal })) } };
    }
  }
  for (const [nid, n] of Object.entries(L.walk.nodes || {})) if (n && n.weather !== undefined && !same(lv.nodes[nid].weather, style.weather)) ledger.push({ scope: 'section', at: `${id}/${nid}`, key: 'weather', world: style.weather ?? null, local: lv.nodes[nid].weather });

  // the places: the town built by its civilization, its castle raised by its own (the town's unless named)
  let town = null, built = null;
  const P = L.places || {}, hasCastle = P.castle !== undefined && P.castle !== false;
  if (P.town || hasCastle) {
    const own = isObj(P.town) ? { ...P.town } : {}, townCiv = own.civilization ?? style.civilization, C = G.civilizations[townCiv];
    delete own.civilization;
    if (townCiv !== style.civilization) ledger.push({ scope: 'place', at: `${id}/town`, key: 'civilization', world: style.civilization, local: townCiv });
    for (const k of Object.keys(own)) if (GROUPS.town.includes(k) && C.town?.[k] !== undefined && !same(C.town[k], own[k])) ledger.push({ scope: 'place', at: `${id}/town`, key: `town.${k}`, world: C.town[k], local: own[k] });
    town = { ...(C.town || {}), ...own };
    if (C.anchor !== undefined && town.anchor === undefined) town.anchor = C.anchor;
    built = { town: townCiv, castle: null };
    if (hasCastle) {
      const c = isObj(P.castle) ? { ...P.castle } : {}, castleCiv = c.civilization ?? townCiv, K = G.civilizations[castleCiv];
      delete c.civilization;
      if (castleCiv !== townCiv) ledger.push({ scope: 'place', at: `${id}/castle`, key: 'civilization', world: townCiv, local: castleCiv });
      for (const k of Object.keys(c)) if (GROUPS.castle.includes(k) && K.castle?.[k] !== undefined && !same(K.castle[k], c[k])) ledger.push({ scope: 'place', at: `${id}/castle`, key: `castle.${k}`, world: K.castle[k], local: c[k] });
      town.castle = { fort: K.fort, ...(K.castle || {}), ...c };
      if (castleCiv !== townCiv && K.anchor !== undefined) town.castle.anchor = K.anchor;
      readCastlePlan(town.castle);
      built.castle = castleCiv;
    }
    readTownPlan(town);
  }
  // THE CASTLE WALKED: a level that raises a castle and names no town of its own stands the castle's WARD on its trail:
  // its curtain and gatehouses the castle's own fortification, its ranges the ward's houses (none entered), and its keep a
  // building entered at its door (era/programs.js keep: the gatehouse, the great hall, the chapel, the solar, the treasury)
  const ward = hasCastle && !P.town && !P.street && town?.castle ? { houses: 3, enter: 0, walls: town.castle.fort ?? true } : null;
  const keepOf = ward ? [{ use: 'keep', enter: 'door', seed: seed + 1, ...(P.castle?.civilization ? { civilization: P.castle.civilization } : built?.castle && built.castle !== style.civilization ? { civilization: built.castle } : {}) }] : [];
  // the buildings walked into: each in its builders' language (its civilization's anchor, else the kit's own)
  const buildings = [...(P.buildings ?? []), ...keepOf].map((b) => {
    const C = G.civilizations[b.civilization ?? style.civilization], anchor = C.anchor ?? STRUCTURE_RAILS[style.kit]?.anchor;
    const { civilization: _c, ...rest } = b;
    return { ...rest, ...(anchor !== undefined ? { civilization: anchor } : {}) };
  });
  // the town's street on the walk: the town's recipe (its castle aside: the street is its houses), in its language
  // the street on the walk: the town's plan in its builders' language; where a geocube paints the level, in the cube's
  // look too (era/geocube.js cubeStreetLook: its street paint, its builders' material words and colours as the walls'
  // dress, the road and its lamps laid through it), so the street is drawn from the same art direction as the land it
  // stands on. The civilization's language (the book's builders, its tunnelled words) wins over the cube's builders'
  const street = (P.street || ward) && town ? (() => {
    const { castle: _k, anchor, ...recipe } = town, S0 = ward ?? (P.street === true ? {} : P.street);
    // (its walls true: the town's own, derived from its builders' language as the street is drawn, era/out-fortress.js
    // fortOfLanguage; a fortification's id chooses one)
    const S = S0.walls === false ? (({ walls: _w, ...x }) => x)(S0) : S0;
    const look = style.geocube !== undefined ? cubeStreetLook(readGeocube(cubeInPalette(style.geocube, style.palette))) : null;
    const lang = anchor ?? look?.anchor;
    return { ...S, ...(lang !== undefined ? { anchor: lang } : {}), recipe, ...(look ? { street: true, paint: look.paint, ...(look.dress ? { dress: look.dress } : {}) } : {}), ...(S.walls ? { street: true } : {}) };
  })() : null;
  return { id, name: L.name ?? id, seed, style, built, ledger, level, town, ...(lowered ? { land: lowered.forms } : {}), ...(buildings.length ? { buildings } : {}), ...(street ? { street } : {}), ...(lays?.laid.length ? { laid: lays.laid, ...(field ? { field } : {}), ...(board ? { board } : {}), ...(loop ? { loop } : {}), ...(arena ? { arena } : {}) } : {}) };
}

// the land's settings laid UNDER what a section writes itself (its world's style group and its own recipe): a trail's
// ground dials and rocks merged key by key, its own winning; a trail naming its bumpiness keeps its mounds' height; the
// level's ground tune (level/ground.js) keeps the dials it names. A climb's relief, unless it names one
function landUnder(section, low, written, tune) {
  if (section === 'meru') return written.relief !== undefined ? written : { ...written, relief: low.relief };
  const out = { ...written }, g0 = low.ground, w = written.ground || {};
  if (g0) {
    const pick = (k) => { const o = { ...(g0[k] || {}) }; for (const q of Object.keys(tune?.[k] || {})) delete o[q]; if (k === 'bump' && written.bumpiness !== undefined) delete o.height; return { ...o, ...(w[k] || {}) }; };
    const ground = { ...w };
    for (const k of ['bump', 'cliff']) if (g0[k]) { const v = pick(k); if (Object.keys(v).length) ground[k] = v; }
    // (the land's water, era/out-water.js: under the trail's own, a trail's `water: false` refusing it)
    if (g0.water && w.water !== false) ground.water = { ...g0.water, ...(w.water || {}) };
    if (Object.keys(ground).length) out.ground = ground;
  }
  if (low.rocks) out.rocks = { ...low.rocks, ...(written.rocks || {}) };
  return out;
}

/**
 * What of a world's land its levels cannot draw (nature.js landToLevel), as design_game's advice: one line a gap,
 * naming the form and the levels it is a gap on. [] when the land names nothing, or every form it names is drawn.
 */
export function landAdvice(world) {
  const G = readGameworld(world), by = new Map();
  for (const id of G.ids) for (const [f, o] of Object.entries(resolveLevel(G, id).land ?? {})) for (const g of o.gaps) {
    const k = `${f}\u0000${g}`;
    if (!by.has(k)) by.set(k, { f, g, at: [] });
    by.get(k).at.push(id);
  }
  return [...by.values()].map(({ f, g, at }) => `land.${f} on ${at.join(', ')}: ${g}`);
}

/** Every level of a world, resolved, in the order listed: `{ world, levels: [resolved…] }`. */
export function resolveWorld(world) {
  const G = readGameworld(world);
  return { world: G, levels: G.ids.map((id) => resolveLevel(G, id)) };
}
