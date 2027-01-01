import { checkCourseEdits } from './course-edits.js';
/**
 * THE QUICK PATH — a game whose LOOP is simple: one level and one goal, no hero book, no stats, no progression. Its
 * graphics are not simple: the ground is the world's (a kit, a look in words, the land), the hero is any hero the hero
 * door draws (every word of it, gear and paint included) or none at all (first person), and the goal is dressed by the
 * game's own decoration (glyph forms chosen by the pickup's word, sparkles, the exit's marker) and the shell's theme.
 *
 *   gameworld.quick: {
 *     goal: 'reach' | 'collect' | 'survive' | 'avoid' | 'race' | 'sneak' | 'rhythm' | 'defend' | 'puzzle' | 'farm' | 'battle' | 'fly',
 *     hero?: <a hero-door spec> | false,    // false or absent: first person, you are the camera
 *     body?: '<rail>' | 'game' | { rail, style?, muscle? },   // the body the game puts in its people (game-bodies.js):
 *                                           // the rail's hero under the hero spec's own words, its henchman under each
 *                                           // foe, guard, gunner and tower the run rolls; 'game' the rail its goal reads
 *     ride?: 'car' | 'coupe' | 'van',        // the hero is a vehicle (ride.js): driven, its feel derived from its build
 *                                           // (ride, vehicle, craft and the transformer's vehicle.ride / .craft also take
 *                                           // any word the vehicle registry names, written as the table's key at the door:
 *                                           // vehicle-registry/doors.js; a ride also takes any row it can drive by the
 *                                           // row's id, 'pickup', 'bus', 'box-truck', drawn as its realistic loft)
 *     tier?: 'toy' | 'stylised' | 'realistic',   // ride: the fidelity it is drawn at (vehicle-registry/ride.js): the
 *                                           // assembled ride (stylised) or its class's realistic loft, compiled in place on
 *                                           // the class's own physics; stamped at mint from what the game reads
 *                                           // (vehicle-registry/tier.js: a realistic hero, the juice's form render, the
 *                                           // pole) when that is not stylised, so a world minted before drives as it did
 *     livery?: '<camo>' | { pattern, colours?, scale?, angle?, seed?, marks? },  // ride: a field vehicle's paint
 *                                           // (car-designer/livery-cut.js: mono or a camo, its stencils); stamped at mint
 *                                           // from the setting when unnamed (a jungle's tiger stripe)
 *     wear?: 'pristine' | 'used' | 'battered' | { level, soil? },  // ride: a field vehicle's history (car-designer/
 *                                           // mil-wear.js: caked mud, chips, dust); a working vehicle's (used) unnamed
 *     transformer?: { robot?, vehicle?, scheme?, fold?, legs?, height? },   // the hero TRANSFORMS (transformation/: B,
 *                                           // the pad's L3): a robot that is a vehicle too. robot: { variable: { palette? } }
 *                                           // a variable suit folding into its waverider, { alien: { palette? } } an alien
 *                                           // body of pointed shells folding into a hover jetski; vehicle: { supercar } |
 *                                           // { ride } | { racer } a car that stands up into a robot (scheme 'car-bot', or
 *                                           // 'rear-foot': its legs together the rear, the head popping out of the
 *                                           // middle), { craft } a jet that does ('jet-bot', or 'fuselage-fold' with fold
 *                                           // 'front' | 'back' and legs 'stretch' | 'box'). A car's and a jetski's goals
 *                                           // are a trail's (reach, collect, survive, avoid, race alone); a flier's the
 *                                           // fly goal, flown from its seat in the air
 *     climb?: true,                         // a climb after the trail, the exit at its top
 *     mission?: true | { seed?, foes?, hold?, waves?, sections? },   // shoot, on foot: the level is a MISSION in
 *                                           // place of the trail (gameworld/mission-level.js: the firing range stretched
 *                                           // into sections, a task in each, on mana-ui), laid from the carried `arms`
 *     building?: { use, seed?, goal?, … },  // the level is a building in place of the trail (gameworld building levels):
 *                                           // entered at its way in, its goal room the end, pickups in its other rooms
 *     pickup?: '<word>',                    // collect: what lies along the way (its word picks the glyph: coin, key, star…)
 *     seconds?: n,                          // survive: how long
 *     track?: 'trail' | 'loop',             // race: run the trail end to end, or go round a loop laid on its land
 *     vehicle?: '<class>',                  // ride: the physics it plays (roads/vehicles.js VEHICLES), its look the ride's
 *     tuning?: 'sim' | 'arcade',            // ride: the derived envelope as is, or lifted (vehicles.js)
 *     conditions?: 'dry' | 'wet' | 'snow' | 'ice',   // ride: the road's grip in the weather
 *     roadway?: '<preset>' | { … },          // race: on a roadway built for driving (roads/course.js COURSE_PRESETS,
 *                                           // or a course spec), its land dressed: a lap or a stage, as the course is;
 *                                           // or { intent: 'words' }: the track from words (roads/trackscape-compose.js)
 *     laps?: n,                             // race: times round (1 to 9; 3 on a loop, 1 on a trail)
 *     rivals?: n,                           // race: rival drivers in the same car (1 to 7; a ride's), racing for a place
 *     racers?: n | [<racer>, …],            // race: a field of cartoon racers (2 to 8), each in the machine its driver
 *                                           // reads as (car-designer/roster.js), the first yours, the rest your rivals:
 *                                           // n drawn, or each an archetype, a brief in words, or { archetype?, build?,
 *                                           // age?, brief?, facets?, seed?, parts?, shade?, tuning?, light?, theme? }; balanced,
 *                                           // each on its own physics (shade 'gloss', the default: bevelled parts, its
 *                                           // tyres turned, smooth light; 'smooth' without the tyres; 'cel' flat), lit in
 *                                           // the form render (light 'form', the default: its materials lit by the page;
 *                                           // 'paint' its light baked), each driver rolled in the game's setting
 *     series?: <theme>,                     // race: a theme (car-designer/vehicle-theme.js: a starter's name, a card, or
 *                                           // { from, …a card's keys }) every racer or supercar without its own wears,
 *                                           // each car its own variation of it (the first the theme itself)
 *     guards?: n,                           // sneak: how many guards keep the trail (1 to 8, 3), on its beats
 *     guard?: <a hero-door spec>,           // sneak: what a guard looks like (by default, rolled in the game's setting:
 *                                           // gameworld/cast-setting.js)
 *     alarms?: n,                           // sneak: how many sightings end it (1: the first)
 *     music?: '<mood>' | 'auto',            // rhythm: the field score whose beat it runs to (wayfarer). Any other goal:
 *                                           // a field score under each level, one identity across the game ('auto':
 *                                           // the mood each level's place and play call for, beats/score-suggest.js)
 *     sfx?: 'sheet' | 'auto' | '<palette>', // action sounds wired to the goal's events: 'sheet' the SFX shelf's, solved from
 *                                           // the game (gameworld/sound-sheet.js: its weapon, its ground, its foes; the
 *                                           // newest voices first); 'auto' the palette the score implies, in the music's
 *                                           // key; or a palette: arcade, foley, orchestral, synth (beats/sfx-palettes.js)
 *     misses?: n,                           // rhythm: how many presses off the beat end it (none: no limit)
 *     xr?: true | false | { move?, turn?, hud? },   // played in a headset (scene/channels/xr.js), written to the world's
 *                                           // own `xr` (each level carries it)
 *     waves?: n, lives?: n, pads?: n,       // defend: how many waves (3), lives (5), tower pads by the trail (4)
 *     foe?, tower?: <a hero-door spec>      // defend: what a foe and a tower's archer look like (rolled by default)
 *     board?: true | { cols?, rows?, gold? }   // conquer: the skirmish's board and its purse (board/board-rts.js)
 *     sides?: [player, enemy?]              // conquer: each side a civilization of the world (its id) or one in
 *                                           // words ('armoured walkers, laser carbines, a sentry turret'), fielding
 *                                           // what its technology crafts (board/board-rts-tech.js); a side not
 *                                           // named plays the plain worker, soldier and archer
 *     doctrine?: 'economy' | 'aggression' | 'fortress' | 'science'   // conquer: how the player chose to play
 *     match?: true                          // conquer: a whole match (board-rts.js rts.match): a lobby first, the
 *                                           // fog, the melee rule, a field a side, results, rematch
 *     board?: true | { cols?, rows?, gold? }   // defend: a TOWER DEFENCE on the stage's spots (board/board-td.js):
 *                                           // towers on any free spot that keeps the road open, the waves the
 *                                           // ladder's (waves: 1 to 5), no hero; without it, the trail's defence
 *     boulders?: n,                         // puzzle: how many boulders to push onto their plates (2, at most 4)
 *     craft?: 'glider' | 'trainer' | 'jet', // fly: the aircraft (skyscape/eye.js CRAFT); the map and the course are its
 *     assist?: 'arcade' | 'sim',            // fly: never stalls, wings level quickly | the bank holds (absent: between)
 *     airspace?: { map?, ground?, course? }, // fly: the flight map (an island by default), as an airspace level takes it
 *     plots?: n, target?: n, days?: n,     // farm: plots (6), the gold to make (40), by which day (6)
 *     card?, challenge?, serve?: n,        // work: a starter (kitchen and its menus: pasta, wok, ramen, diner, pizzeria; farm, site, roof) or a card;
 *                                           // beginner | intermediate | advanced | 0..1 (beginner); orders to serve
 *     shifts?: n | [{ name?, kitchen?, card?, challenge?, mirror?, obstacles?, serve? }], // work, with cooks: a
 *                                           // campaign, a kitchen level a shift, each a new map and menu (kitchen-shifts.js)
 *     cooks?: 1 | 2 | 4, kitchen?: 'split' | 'island', // work: cooks on one screen, each a seat (the cube's soul.seats), in a
 *                                           // kitchen of its own room (kitchen-level.js; worksim/kitchen.js: split, a pass
 *                                           // between prep and assembly, by default with two or more; island), the shift
 *                                           // tuned to them; one cook and no kitchen named: the line by the trail
 *     folk?: n, farmhand?: <a hero-door spec> // farm: farmhands keeping their day (2), and their looks (rolled by default)
 *     foes?: n,                             // battle: how many foes stand on the trail to be fought turn by turn (3)
 *     moves?: true,                         // every person the run makes (the hero, foes, guards, towers, farmhands) is
 *                                           // made with its own hit, stagger, fall and rise, and plays them (the world's)
 *     cast?: true | { scale?, n?, cast?, anchor?, bodies?, factions?, seed? },   // on foot: the people rolled for the
 *                                           // game (gameworld/casting.js, its page less the journey; true: a party of
 *                                           // one). Its party and familiars walk beside you from the start and fight
 *                                           // what you fight; a rival with a person's body is the first foe where the
 *                                           // goal has foes (battle, shoot, deathmatch)
 *     roster?: [<fighter>, …],              // fight: the fighters, each a CHARACTER (versus/versus-sheet.js): an Egocube
 *                                           // sheet (an archetype word, a brief, { brief?, facets?, seed?, archetype?,
 *                                           // role?, build?, age?, name?, color? }) made into one by the run, or { hero:
 *                                           // { ref } } (one made with create_character); the fight read off the sheet,
 *                                           // the entry's style?, signature?, weapon?, library?, normals?, specials?,
 *                                           // super?, tune?, moves? over it; four sheets (one per style) if absent
 *     mode?, level?, saga?, reach?, set?, kit?, // match3: Philosopher's Stone, its reagents minerals on a slab
 *                                           // (match3/match3-stage.js): a saga's levels (mode saga, level 1..), a
 *                                           // trial to a level (reach), or free play; the set the stones, the kit the room
 *     game?, human?, lift?: 'holo',        // tabletop: the board game (chess, checkers, one written out), the player you
 *                                           // are, and its depiction: lifted into a hologram arena (tabletop/holo-arena.js),
 *                                           // players 0..2 and level as a contest's
 *     duelists?: [<athlete>, <athlete>], // tabletop: creator characters in board seat order
 *     athletes?: false | 'chibi' | 'mascot' | [<athlete>, …],
 *                                           // meet, contest: who plays, each slot (a lane, a side's player, a seat) a
 *                                           // CHARACTER in its own body on the arena's page (contest/athletes.js): { ref }
 *                                           // (one made with create_character), { mascot: true | { brief?, facets?,
 *                                           // seed? }, kit? } (a mascot the run makes, sportswear/mascot-kit.js) or a
 *                                           // hero-door spec made by the run, cycled over the slots; absent, rolled in the
 *                                           // game's setting (cast-setting.js: its tradition is how they are drawn) in the
 *                                           // sport's kit (sportswear/kits.js), a team's sides each a rank in its side's
 *                                           // colour with a keeper in a kit of its own; 'chibi' or 'mascot', rolled so in
 *                                           // that form; false, the arena's stick figures
 *     kits?: [<kit words>, …],              // meet, contest: the rolled athletes' kits ({ sport?, colours?, pattern?,
 *                                           // trim?, socks? }), cycled over the sides (a court, a pitch) or the athletes
 *     venue?: false | <preset> | { … },     // meet, contest, tabletop: the stadium round the arena (stadium/venue.js: a
 *                                           // Mojulo Olympics preset, or a stadium's words over one); absent, the sport's
 *                                           // own (a meet the olympic, a net game centre-court, a team game football; a
 *                                           // course and a board game their stage); false, the stage set
 *     arenas?: [{ id, name?, kit?, look?, width?, depth?, height?, crowd?, set? }],
 *                                           // fight: scapeshift arenas (versus/versus-arena.js), each a stage world the
 *                                           // fight runs on in 3D; `set: 'ring'` a boxing ring lit in a dark hall, the
 *                                           // fighters shown as they were made (a plaza and a nave if absent; a fight
 *                                           // striking its own way opens in the ring first)
 *     rounds?: n, timer?: n,                // fight: rounds to win (1 to 3, 2) and seconds a round (30 to 99, 99)
 *     strikes?: 'own' | 'tradition',        // fight: 'own' (stamped at mint) a boxer (`tradition: 'boxing'`) throws the
 *                                           // punches its character was made with (versus-hero.js: the jab, the cross, the
 *                                           // hook, the body hook, the uppercut, solved on its own rig), blocking and taking
 *                                           // blows in its guard; every other fighter its style's or tradition's keyed
 *                                           // moves; 'tradition' the keyed moves for all. Every character is played in its
 *                                           // own skinned, painted body either way. A fighter's own `moves` (its slots) wins
 *     rules?: { systems?, … },              // fight: the full rules block (versus/versus-core.js readRules): systems (parry,
 *                                           // burst, guard) and the sim's dials; rounds and timer win over it
 *     theme?: { accent?, accent2?, ink?, bg?, panel?, line?, font?, style? },   // the game shell's skin (create_game)
 *     camera?: 'third-person' | 'first-person' | 'top-down' | 'side' | 'fixed',   // written to the world's own `camera` (cameras.js)
 *     screen?: 'phone' | 'tablet' | 'screen' | { … },   // written to the world's own `screen` (game/screen.js)
 *     run?: n,                              // RUNS: a pool of n + 2 trails (each its own seed), a run draws n of them in a
 *                                           // rolled order; a death ends the run (the play shell keeps the deepest)
 *   }
 *
 * The world around it is an ordinary gameworld: `style` (kit, look, land) and one level are written by `quickWorld`, so
 * the creator may edit any of it, and writing a hero's pages later (characters) turns the same sketch into the book.
 *
 * Pure. `readQuick` reads the shape; `quickWorld` writes the gameworld; `goalMechanics` places the goal on a stage's own
 * anchors (levels.js `stageEnds`); `quickStore` the store the goal needs.
 */
import { armsLoadout, validateArmsKit, ARMS_LEGEND, knifeOf } from './arms-kit.js';
import { ROUNDS } from './rounds.js';
import { readBodyWord } from './game-bodies.js';
import { TD_WAVES } from '../board/board-td.js';
import { STAGE_KITS, isGroundKit, GROUND_KITS, roomKitDoor, resolveKitId } from '../era/stage.js';
import { COURSE_PRESETS } from '../roads/course.js';
import { composeTrack } from '../roads/trackscape-compose.js';
import { VEHICLES, TUNINGS, CONDITIONS, vehicleRule } from '../roads/vehicles.js';
import { CAMERAS } from './cameras.js';
import { readScreen } from '../game/screen.js';
import { readRunner } from '../worlds/controllable/runner.js';
import { RIDES, RIDE_H } from './ride.js';
import { libraryFigure, foeFigure, beastLook, readBeastFoe, standRule, stand, facing, PERSON_BODY } from './stage-figures.js';
import { standFoe as standHostile } from './foes.js';
import { mulberry32 } from '../vegetation/grow.js';
import { beatPosts, padSites, askBoxes } from './lay-concerns.js';
import { SIGHTS } from '../mind/vocab.js';
import { shooterPole, readPole } from './shooter-pole.js';
import { readMission } from '../mission/brief.js';
import { poleArmory, roleLoadout } from './weapon-roles.js';
import { racerSpec, solveRoster, racerRule } from '../car-designer/roster.js';
import { composeSupercar, SUPERCAR_LIBRARY } from '../car-designer/vehicle-library.js';
import { supercarRule, supercarOfSpec } from '../car-designer/supercar-figure.js';
import { readTheme, seriesTheme } from '../car-designer/vehicle-theme.js';
import { paintHex, liveryOf } from '../car-designer/vehicle-livery.js';
import { solveLiveries } from '../color-theorist/livery.js';
import { RACE_MOOD_IDS, RACE_MOODS, moodOf, moodGround } from '../roads/race-mood.js';
import { SCORE_MOODS } from '../beats/field-score.js';
import { CLUB_MOODS } from '../beats/club-score.js';
import { suggestScore, levelScoreContext } from '../beats/score-suggest.js';
import { SFX_PALETTE_NAMES } from '../beats/sfx-palettes.js';
import { gunSounds } from './sound-sheet.js';
import { CRAFT } from '../skyscape/eye.js';
import { quickGenre } from './intent.js';
import { VARIABLE_PALETTES } from '../transformation/variable-suit.js';
import { ALIEN_PALETTES } from '../transformation/alien-body.js';
import { SCHEME_DIALS } from '../transformation/schemes.js';
import { CRAFT_ARCHETYPES } from '../craft-shelf/craft-archetypes.js';
import { quickVehicleWords } from '../vehicle-registry/doors.js';
import { rideRowOf, rideClassOf, rideableRows, rideLivery, rideWear, settingLivery } from '../vehicle-registry/ride.js';
import { stampedTier } from '../vehicle-registry/tier.js';
import { TIER_IDS } from '../vehicle-registry/builds.js';
import { flightGoalOfQuick, flightGoalMechanics, flightGoalCast } from './flight-goal.js';
import { escapeRoomOf } from './escape.js';
import { gauntletMechanic } from './gauntlet.js';
import { solveFighter } from '../versus/versus-solver.js';
import { compileFighter } from '../versus/versus-compile.js';
import { readRules } from '../versus/versus-core.js';
import { fighterSpec, defaultFighters } from '../versus/versus-sheet.js';
import { houseOf, houseQuick, FIGHT_HOUSE_IDS } from './warriors-road.js';
import { readMeet, meetManifest } from '../contest/meet-arena.js';
import { readHolo, holoManifest, HOLO_LIFTS } from '../tabletop/holo-arena.js';
import { readMatch3, match3Manifest } from '../match3/match3-stage.js';
import { readKit, kitSportOf, SPORT_KITS } from '../sportswear/kits.js';
import { layerVenue } from '../stadium/composition.js';
import { directed } from '../broadcast/production.js';
import { readVenue } from '../stadium/venue.js';
import { presetWords } from '../contest/sport-presets.js';
import { readMatch, matchManifest } from '../contest/match-arena.js';
import { readTurns, turnsManifest } from '../contest/turn-arena.js';
import { readTeam, teamManifest, teamArenaData } from '../contest/team-arena.js';
import { readInnings, inningsManifest } from '../contest/innings-arena.js';
import { resolveSport, MATCH_SPORT_IDS, TURN_SPORT_IDS, TEAM_SPORT_IDS, INNINGS_SPORT_IDS, SHAPE_WORDS } from '../contest/sports.js';
import { readSportConcept, sportTeams } from './sport-concept.js';
import { SIDE_KITS as BROADCAST_SIDE_KITS } from '../broadcast/broadcast-package.js';
import { readArena } from '../versus/versus-arena.js';
import { readFightLevel, fightLevel, FIGHT_REGISTERS } from '../versus/versus-levels.js';
import { brawlLevel, readBrawlLevel } from '../brawl/brawl-levels.js';
import { readStreet } from '../brawl/brawl-street.js';
import { CROWD_TYPES } from '../brawl/brawl-crowd.js';
import { DRESS_SETTINGS, dressCover, settingCover } from '../brawl/brawl-dress.js';
import { PLAY_IDS, playWaves, playThings } from '../brawl/brawl-play.js';
import { readGun } from '../brawl/brawl-guns.js';
import { gunName } from '../brawl/brawl-street-read.js';
import { GRUNT_STYLES, GRUNT_STYLE_IDS, gruntOrders } from '../cosmos/packs/comic-hero/grunts.js';
import { castMember } from '../cosmos/packs/comic-hero/cast.js';
import { memberOrders } from '../cosmos/packs/comic-hero/characters.js';
import { POWER_IDS, powerRecipe, readPower, powerAdvice } from '../brawl/brawl-powers.js';
import { tuningOf } from '../brawl/brawl-tunings.js';
import { CPU_LEVELS } from '../versus/versus-cpu.js';
import { readRangeWaves, RANGE_WAVES } from '../brawl/brawl-waves.js';
import { readStreet as readStreetDesign } from './brawl-cast.js';
import { settingOfGame } from './cast-setting.js';
import { RTS_DOCTRINES } from '../board/board-rts.js';
import { SCENARIOS } from '../worksim/scenarios.js';
import { readCard } from '../worksim/card.js';
import { solve as solveWork, targetOf } from '../worksim/solve.js';
import { layWork } from '../game/work-mechanics.js';
import { KITCHEN_IDS } from '../worksim/kitchen.js';
import { kitchenOf, shiftsOf, readShift, SHIFTS as KITCHEN_SHIFTS, SHIFT_KEYS } from './kitchen-shifts.js';
import { heroLook, lookSpec, readLook } from './hero-look.js';
import { readVillain, villainWave, VILLAINS, LIEUTENANT_KINDS } from '../brawl/brawl-villains.js';
import { SWING_HAND } from '../polygonizer/hero-swing.js';

const r3 = (v) => Math.round(v * 1000) / 1000;

export const QUICK_GOALS = Object.freeze({
  reach: 'reach the stage\'s end: a trail, a climb or a jumping course',
  collect: 'collect what lies along the way (on the trail\'s beats), and reach the end',
  survive: 'stay on the stage until the clock runs out',
  mash: 'a party round for two to four players (players): each mashes A to out-press the others before the horn, seen from overhead; or a race to a count (to)',
  avoid: 'reach the end past its hazards (the water a trail crosses), with hp to spare',
  race: 'run the trail\'s checkpoints in order (its beats) to the finish (its end), against the clock; the best time is kept. On a loop (track), laps round it; with rivals, finish on the podium',
  sneak: 'reach the end past guards who keep the trail, sweeping their gaze: seen, and it is over',
  rhythm: 'run the trail to the music: jump on its beat for points (off the beat is a miss); the best score is kept',
  defend: 'foes walk the trail in waves to your base (its start); build archers\' towers on the pads beside it (E, for gold) and hold',
  puzzle: 'push the boulders on a grid by the trail\'s start onto their plates (walk into one to push it a cell)',
  farm: 'plant the plots by the start (E), let the days ripen them, harvest and sell: make the gold before the day runs out',
  work: 'a work shift by the start: take from the crates, work the stations by standing at them (E), take off what cooks or grows alone before it burns, shelve what waits, hand in the orders: serve enough by the bell. A kitchen, a farm, a building site, a roof\'s leaves, or a card of your own, tuned to a challenge',
  battle: 'foes stand on the trail; walk up to one and the fight is turn by turn (attack, guard, flee): beat them all, with hp to spare',
  fight: 'a 1v1 fighter from the side, every fighter a character the character loop designs: roster, arenas, rounds, timer, rules',
  meet: 'an athletic meet in an arena (the contest kernel the referee): a sprint, the hurdles or the long jump in lanes, up to four local players on one keyboard, the rest the computer\'s; the gun, a false start, the clock or the measure, the placings',
  match3: 'Philosopher\'s Stone, a match-3 with its reagents as minerals on a lit slab: swap two neighbours to line three or more, a line of four an Aqua Vitae that clears its row, an L or T the Athanor that clears round it, five the Philosopher\'s Stone that clears its reagent; a saga of levels each a move budget for a goal and its stars, a trial to a level, or free play',
  tabletop: 'a board game lifted into a hologram arena, the tabletop kernel the referee: chess, checkers or a game of moves written out, its pieces summoned as holograms, a capture an attack and a piece destroyed, the life points on the overlay; you against the computer, hot-seat, or an exhibition',
  contest: 'a sport in an arena, the contest kernel the referee: a net game on two pads, a turn sport hot-seat on one, a team goal game on two, a bat-and-ball game on two; the computer takes what nobody holds; an arcade card\'s variant is its modules\' words, a rulebook beyond them written out (the distilled-rulebook catalyst)',
  shoot: 'armed foes hold the trail behind low walls, hunting you by sight and ducking into cover when hurt or reloading; shoot them all (click), with hp to spare: health and rounds lie along the way',
  deathmatch: 'an arena on the trail\'s land: you and bots who fight whom they see; first to the frag limit, or the place at the horn',
  fly: 'fly the ring gates in order and land; best time kept',
  conquer: 'a real-time skirmish on the stage\'s spots, seen from above: workers mine gold, a barracks trains soldiers and archers; select and order them (move, attack-move, hold) and take the enemy\'s base before it takes yours',
  brawl: 'a beat-em-up on a street, seen from the side: wave after wave of the street\'s crowd comes at you and you fight them hand to hand, lining up across the street to land a blow; one to four players on one screen; clear the last wave, with falls to spare',
  rungun: 'a run & gun on the same street: the same waves, fought with guns (rounds that fly and can be stepped off, a roll, grenades) against a crowd that shoots back on a warning; one to four players; clear the last wave, with falls to spare',
  runner: 'an endless run down three lanes: the hero runs on its own, ever faster; swipe or A / D to change lane, jump the hurdles, slide (S) under the bars, take the coins; a crash ends the run, the best score kept (with distance: reach it to win)',
});
// a shooter's numbers: the player's hp and what a hit takes, its rifle and spare rounds, the foes' guns and hp, the
// supplies (health given, rounds given); the guns small arms on the page (rounds.js)
// a dogfight's costs (what a hit on the craft takes off its hp, and what a crash does) are the flight goal's
export { DOGFIGHT } from './flight-goal.js';
/** A shooter's foe: a hunter in a person's skin (foes/classes/hunter.js), and what the shooter plays it at. */
export const SHOOT_FOE = Object.freeze({ class: 'hunter', skin: { people: 'human' } });
export const SHOOT = Object.freeze({
  hp: 100, hit: 8, health: 30, rounds: 24, foeHp: 4,
  rifle: { fireClass: 'sight', auto: false, cooldown: 0.3, magazine: 12, reserve: 36, reload: 1.5, damage: 1, impact: 1, range: 60, coreAngle: 1.5, round: ROUNDS.rifle },
  gun: { fireClass: 'sight', auto: false, cooldown: 0.7, magazine: 6, reload: 2.2, damage: 1, range: 28, coreAngle: 1.5, eye: 1.4, round: ROUNDS.rifle },
});
export const SHOOT_TUNE = Object.freeze({ rule: { standoff: 12, speed: 3, turn: 3, burst: 0.3, pause: 1.2, navCell: 0.5 }, weapon: SHOOT.gun, body: { hp: SHOOT.foeHp, radius: 0.6 } });
// a person's hit volume (an egg: `a` its half-width, `c` its half-height), stood on its feet
export const PERSON = Object.freeze({ a: 0.35, c: 0.9 });
// a person's walk (m/s): the hero library's (playscape/player.js), a hero-less shooter's on the platform rule
export const PERSON_WALK = 1.6;
// a battle's numbers: the hero's hp and blow, each foe's (the later ones tougher)
// a race's numbers: the trail a loop is laid on (its run, seconds: the longest; its beats, none that cuts the land or
// stands a stone on it: no pit, no stream, no landmark), laps round it, metres between its checkpoints, the grid (the first row's distance behind the
// line, each row's after it, the cars' distance off the middle), the rivals' lane off the line and their pace (the
// pole's, the last's), and their lane off a roadway's racing line (narrower: that line already runs near the edges),
// and a car's body on a roadway (its radius: the barriers stop it; the ride's own rule carries none)
export const RACE = Object.freeze({ run: 25, beats: ['reveal', 'pocket', 'rest', 'reveal', 'pocket'], laps: 3, leg: 20, gridFront: 4, gridRow: 6, gridSide: 2, lane: 1.2, pace: [0.86, 0.72], roadLane: 0.8, body: 0.9 });
// a deathmatch's numbers: bots in it, the frag limit, the seconds a fallen body lies, its arena's words when it names none
export const DEATHMATCH = Object.freeze({ bots: 3, frags: 10, respawn: 3, arena: 'a three-lane arena', teamFrags: 20, hold: 60 });
// a deathmatch's modes: everyone for themselves; two sides to a frag limit; two sides holding a point for time
export const DEATHMATCH_MODES = Object.freeze(['free-for-all', 'team', 'control']);
export const BATTLE = Object.freeze({ hp: 20, atk: 2, foeHp: [4, 6, 8, 10, 12, 14], foeAtk: [1, 2, 2, 3, 3, 4] });
// a farm's numbers: seed and sale, the purse it starts with, how fast its day runs (game minutes a second)
export const FARM = Object.freeze({ cost: 2, price: 6, gold: 6, rate: 4, start: 6 });
// a defence's numbers: what a tower costs, the purse it starts with, what a felled foe pays, foes in a wave
export const DEFEND = Object.freeze({ cost: 5, gold: 10, bounty: 2, perWave: [3, 5, 7, 9, 11, 13], hp: 3 });
// the field scores a rhythm game runs to (each a steady tempo, beats-world's audio.beat)
export const RHYTHM_MOODS = Object.freeze(['wayfarer', 'expedition', 'tavern', 'village', 'plains', 'forest', 'highlands', 'desert']);
const KEYS = ['gaps', 'to', 'mission', 'xr', 'body', 'goal', 'craft', 'assist', 'airspace', 'hero', 'ride', 'tier', 'livery', 'wear', 'transformer', 'racers', 'supercars', 'series', 'mood', 'vehicle', 'tuning', 'conditions', 'track', 'roadway', 'laps', 'rivals', 'climb', 'building', 'pickup', 'seconds', 'theme', 'camera', 'screen', 'runner', 'distance', 'guards', 'guard', 'alarms', 'music', 'sfx', 'misses', 'waves', 'lives', 'pads', 'foe', 'tower', 'board', 'sides', 'doctrine', 'match', 'boulders', 'plots', 'target', 'days', 'folk', 'farmhand', 'run', 'foes', 'bots', 'frags', 'arena', 'pole', 'weapons', 'mode', 'arms', 'roster', 'arenas', 'stages', 'rounds', 'timer', 'rules', 'strikes', 'streets', 'crowd', 'play', 'cast', 'moves', 'event', 'lanes', 'sport', 'players', 'register', 'level', 'seats', 'sets', 'periods', 'attempts', 'athletes', 'kits', 'broadcast', 'game', 'human', 'lift', 'duelists', 'venue', 'surface', 'preset', 'innings', 'overs', 'concept', 'teams', 'geotown', 'card', 'challenge', 'serve', 'cooks', 'kitchen', 'shifts', 'armed', 'guns', 'street', 'heroes', 'house', 'saga', 'reach', 'set', 'kit'];
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const fail = (m) => new Error(`gameworld: quick${m}`);

// a quick game's cast: the casting page's words less the journey's (no review to approve its sheets), on foot only
export const QUICK_CAST_KEYS = Object.freeze(['scale', 'n', 'cast', 'anchor', 'bodies', 'factions', 'seed']);
export const QUICK_CAST_SCALES = Object.freeze(['hero', 'rival', 'party']);
function readQuickCast(Q) {
  const C = Q.cast;
  if (['fight', 'fly', 'race'].includes(Q.goal) || Q.ride !== undefined || Q.craft !== undefined) throw fail(`.cast walks beside a hero on foot: a ${Q.ride !== undefined ? 'ride' : Q.craft !== undefined ? 'craft' : Q.goal} has none (a fight's roster is its cast)`);
  if (C === true) return;
  if (!isObj(C)) throw fail(`.cast is true (a party of one) or { ${QUICK_CAST_KEYS.join('?, ')}? } (the casting page: get_game_vocab({ id: 'gameworld-story' }))`);
  for (const k of Object.keys(C)) if (!QUICK_CAST_KEYS.includes(k)) throw fail(`.cast.${k} is not part of a quick game's cast (${QUICK_CAST_KEYS.join(', ')})`);
  if (C.scale !== undefined && !QUICK_CAST_SCALES.includes(C.scale)) throw fail(`.cast.scale is ${QUICK_CAST_SCALES.join(', ')} (a journey's cast is the book's: its sheets wait on the creator's approval)`);
  if (C.n !== undefined && !(Number.isInteger(C.n) && C.n >= 1 && C.n <= 4)) throw fail('.cast.n is the party beside you, 1 to 4');
}

// a quick transformer: which form its vehicle is (a car drives a trail; a jet or a variable suit's waverider flies),
// and the goals each plays
export const QUICK_TRANSFORMER_GOALS = Object.freeze({ ground: ['reach', 'collect', 'survive', 'avoid', 'race'], air: ['fly'] });
export const transformerForm = (T) => (T.vehicle ? (T.vehicle.craft ? 'air' : 'ground') : T.robot && T.robot.alien ? 'ground' : 'air');
// the ways a car and a craft may transform (a body drawn to fold has its own)
export const QUICK_TRANSFORMER_SCHEMES = Object.freeze({ car: ['car-bot', 'rear-foot'], craft: ['jet-bot', 'fuselage-fold'] });
function readQuickTransformer(Q) {
  const T = Q.transformer;
  const shape = '.transformer is { robot?, vehicle?, scheme?, fold?, legs?, height? }: robot { variable: { palette?, build? } } (a variable suit, folding into its waverider) or { alien: { palette?, build? } } (pointed shells folding into a hover jetski), vehicle one of { supercar: { preset? } }, { ride: \'car\' | \'coupe\' | \'van\' }, { racer: { … } }, { craft: \'<archetype>\' }';
  if (!isObj(T)) throw fail(shape);
  for (const k of Object.keys(T)) if (!['robot', 'vehicle', 'scheme', 'fold', 'legs', 'height'].includes(k)) throw fail(`.transformer.${k}: ${shape}`);
  for (const k of ['hero', 'ride', 'racers', 'supercars', 'craft', 'rivals']) if (Q[k] !== undefined && Q[k] !== false) throw fail(`.transformer is the hero: no ${k} beside it`);
  if (Q.climb || Q.building !== undefined) throw fail('.transformer runs a trail or flies a map: no climb, no building');
  if (Q.camera !== undefined && Q.camera !== 'third-person') throw fail('.transformer is followed from behind (camera third-person)');
  if (T.height !== undefined && !(Number.isFinite(T.height) && T.height >= 2 && T.height <= 40)) throw fail('.transformer.height is the robot\'s height in metres, 2 to 40');
  if (T.robot !== undefined) {
    const kind = isObj(T.robot) && Object.keys(T.robot).length === 1 ? Object.keys(T.robot)[0] : null;
    if (!['variable', 'alien'].includes(kind) || !isObj(T.robot[kind])) throw fail('.transformer.robot is { variable: { palette?, build? } } or { alien: { palette?, build? } } (a stored suit rides compose_world\'s figures.<name>.transformer)');
    const P = T.robot[kind].palette, PAL = kind === 'alien' ? ALIEN_PALETTES : VARIABLE_PALETTES;
    if (P !== undefined && !PAL[P]) throw fail(`.transformer.robot.${kind}.palette is one of ${Object.keys(PAL).join(', ')}`);
    if (T.vehicle !== undefined) throw fail(`.transformer.robot { ${kind} } is its own vehicle (${kind === 'alien' ? 'its jetski' : 'its waverider'}): no vehicle beside it`);
    for (const k of ['scheme', 'fold', 'legs']) if (T[k] !== undefined) throw fail(`.transformer.${k}: a body drawn to fold folds its own way (no ${k})`);
  }
  if (T.vehicle !== undefined) {
    const V = T.vehicle, ks = isObj(V) ? Object.keys(V) : [];
    if (!isObj(V) || ks.length !== 1 || !['supercar', 'ride', 'racer', 'craft'].includes(ks[0])) throw fail(shape);
    if (V.ride !== undefined && !RIDES[V.ride]) throw fail(`.transformer.vehicle.ride is one of ${Object.keys(RIDES).join(', ')}`);
    if (V.craft !== undefined && !CRAFT_ARCHETYPES[V.craft]) throw fail(`.transformer.vehicle.craft is a craft archetype (${Object.keys(CRAFT_ARCHETYPES).slice(0, 6).join(', ')}, …)`);
    if (V.craft !== undefined && CRAFT_ARCHETYPES[V.craft].realm === 'water') throw fail(`.transformer.vehicle.craft flies: '${V.craft}' is a boat on the craft shelf, which no transformer folds from yet`);
    if (V.supercar !== undefined && !(isObj(V.supercar) && (V.supercar.preset === undefined || SUPERCAR_LIBRARY[V.supercar.preset]))) throw fail(`.transformer.vehicle.supercar is { preset?: ${Object.keys(SUPERCAR_LIBRARY).join(' | ')} }`);
    if (V.racer !== undefined && !isObj(V.racer)) throw fail('.transformer.vehicle.racer is a racer\'s recipe ({ seed?, facets?, brief? })');
  }
  if (T.vehicle !== undefined) {
    const which = T.vehicle.craft !== undefined ? 'craft' : 'car', ok = QUICK_TRANSFORMER_SCHEMES[which];
    if (T.scheme !== undefined && !ok.includes(T.scheme)) throw fail(`.transformer.scheme: a ${which} transforms as ${ok.join(' or ')}`);
    const D = SCHEME_DIALS[T.scheme ?? ok[0]] || {};
    for (const k of ['fold', 'legs']) {
      if (T[k] === undefined) continue;
      if (!D[k]) throw fail(`.transformer.${k} is a fuselage fold's (scheme 'fuselage-fold')`);
      if (!D[k].includes(T[k])) throw fail(`.transformer.${k} is ${D[k].join(' or ')}`);
    }
  }
  const form = transformerForm(T);
  if (!QUICK_TRANSFORMER_GOALS[form].includes(Q.goal)) throw fail(`.transformer: a ${form === 'air' ? 'flier' : T.robot ? 'jetski' : 'car'}'s goals are ${QUICK_TRANSFORMER_GOALS[form].join(', ')}`);
}

/**
 * The quick transformer's body and its robot form: the figure spec (world-scene.js figures.<name>.transformer), the
 * robot's height, and its rule and camera, scaled to that height; a car's vehicle form too (a flier's is the airspace
 * seat's, levels.js). → { transformer, H, forms: { robot, vehicle? } }
 */
export function quickTransformer(Q) {
  const T = Q.transformer, form = transformerForm(T);
  // a variable suit stands a mobile worker's height on a trail's land; an alien its jetski's length; a car-bot its car's
  // length; a jet-bot its jet's
  const alien = !!(T.robot && T.robot.alien);
  const H = T.height ?? (alien ? 3.5 : T.robot ? 7 : T.vehicle.craft ? 14 : 4.5);
  const spec = { ...(T.robot ? { robot: T.robot } : {}), ...(T.vehicle ? { vehicle: T.vehicle } : {}), ...(T.scheme ? { scheme: T.scheme } : {}), ...(T.fold ? { fold: T.fold } : {}), ...(T.legs ? { legs: T.legs } : {}), height: H };
  const robot = {
    rule: { type: 'platform', speed: r3(2 + 2.2 * Math.sqrt(H)), jumpSpeed: r3(2 + 3 * Math.sqrt(H)), stride: r3(0.55 * H), collideRadius: r3(0.12 * H), collideHeight: r3(0.9 * H) },
    camera: { dist: r3(2.6 * H), height: r3(H), lead: r3(0.6 * H), lookH: r3(0.6 * H) },
  };
  if (form === 'air') return { transformer: spec, H, forms: { robot } };
  // the car: its proportions (a wheelbase about 0.6 of its length, a wheel about 0.077), on a ride's drive (a rear-foot
  // robot stands shorter than its car); a jetski skims on the same drive, quick to turn, no wheel to read
  const L = T.scheme === 'rear-foot' ? H / 0.85 : H;
  const vehicle = {
    rule: alien
      ? { type: 'drive', horsepower: 180, mass: 420, wheelbase: r3(0.5 * L), wheelRadius: r3(0.1 * L), topSpeed: 30, steerMax: 0.7, collideRadius: r3(0.25 * L) }
      : { type: 'drive', horsepower: 320, mass: 1500, wheelbase: r3(0.6 * L), wheelRadius: r3(0.077 * L), topSpeed: 26, collideRadius: r3(0.22 * L) },
    camera: { dist: r3(2.4 * L), height: r3(L), lead: 5, lookH: r3(0.27 * L) },
  };
  return { transformer: spec, H, forms: { robot, vehicle } };
}

/** Read the quick block and say what is wrong. */
export function readQuick(Q) {
  if (!isObj(Q)) throw fail(` is { goal: ${Object.keys(QUICK_GOALS).join(' | ')}, hero?, climb?, pickup?, seconds?, theme? }`);
  for (const k of Object.keys(Q)) if (!KEYS.includes(k)) throw fail(`.${k} is not part of a quick game (${KEYS.join(', ')})`);
  if (!QUICK_GOALS[Q.goal]) throw fail(`.goal is one of ${Object.entries(QUICK_GOALS).map(([k, v]) => `${k} (${v})`).join('; ')}`);
  if (Q.gaps !== undefined) {
    const other = Object.keys(Q).find(k => !['goal','gaps','hero','camera','theme','screen'].includes(k));
    if (Q.goal !== 'reach' || other || (Q.camera && !['follow','third-person'].includes(Q.camera)) ||
        (Q.hero !== undefined && !Q.hero?.mascot))
      throw fail('.gaps needs reach on foot with a mascot and follow camera. Omit climb and other level forms.');
    const c = Q.gaps;
    if (!isObj(c) || Object.keys(c).some(k => !['sky','marker','length','tune','platforms'].includes(k)) ||
        (c.sky !== undefined && !['sunset','day'].includes(c.sky)) ||
        (c.marker !== undefined && !['light','flag'].includes(c.marker)) ||
        (c.length !== undefined && !(Number.isFinite(c.length) && c.length >= 28 && c.length <= 56)))
      throw fail('.gaps is {sky?: "day" | "sunset", marker?: "flag" | "light", length?: 28..56, tune?, platforms?} in metres. Read design_game({ref}) for workingEdits.');
    checkCourseEdits(c);
  }
  // a brawl is its own simulation (brawl/): its words are its own, read alone
  if (Q.goal === 'brawl' || Q.goal === 'rungun') { readBrawl(Q); return Q; }
  // a match-3 board is its own simulation too (match3/): its words are its own, read alone
  if (Q.goal === 'match3') { readQuickMatch3(Q); return Q; }
  // the body the game puts in its people (game-bodies.js): its hero (a door spec), and the foes, guards and towers it rolls
  if (Q.body !== undefined) { try { readBodyWord(Q.body, 'body'); } catch (e) { throw fail(`.${e.message}`); } }
  if (Q.hero !== undefined && Q.hero !== false && !isObj(Q.hero)) throw fail('.hero is a hero-door spec (get_solid_vocab({ id: \'layered\' })), { ref } for a hero or mascot made with create_character, { mascot: true | { brief?, facets?, seed? } } for a mascot on foot, or false for first person');
  if (isObj(Q.hero) && Q.hero.mascot !== undefined) {
    const M = Q.hero.mascot;
    if (Object.keys(Q.hero).length !== 1) throw fail('.hero { mascot } is a mascot on foot alone (its words are the mascot\'s: brief, facets, seed)');
    if (!(M === true || (isObj(M) && Object.keys(M).every((k) => ['brief', 'facets', 'seed'].includes(k))))) throw fail('.hero.mascot is true (rolled in the game\'s setting) or { brief?, facets?, seed? } (docs/mascot.md)');
  }
  if (isObj(Q.hero) && Q.hero.ref !== undefined && (Object.keys(Q.hero).length !== 1 || !(typeof Q.hero.ref === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(Q.hero.ref)))) throw fail('.hero { ref } adopts a hero made with create_character, by its sketch ref alone (its words are its own row\'s)');
  if (Q.climb !== undefined && typeof Q.climb !== 'boolean') throw fail('.climb is true or false');
  if (Q.cast !== undefined) readQuickCast(Q);
  if (Q.moves !== undefined && typeof Q.moves !== 'boolean') throw fail('.moves is true: every person the run makes takes a blow on its own rig (a hit, a stagger, a fall and a rise)');
  if (Q.ride !== undefined) {
    if (!rideRowOf(Q.ride)) throw fail(`.ride is one of ${Object.entries(RIDES).map(([k, v]) => `${k} (${v.words})`).join('; ')}; or a vehicle the registry can drive, by its id (${rideableRows().join(', ')})`);
    if (Q.hero) throw fail('.ride and .hero: the ride is the hero (one or the other)');
    if (Q.climb || Q.building !== undefined) throw fail('.ride drives a trail: no climb, no building');
    if (Q.camera !== undefined && Q.camera !== 'third-person') throw fail('.ride is followed from behind (camera third-person)');
  }
  // THE PLAYERS (a couch game on one level: the seats, docs/local-multiplayer-principles.md; intent.js cubeOfWorld seats
  // them): a party round's, a deathmatch's (each against each; split in first person), a ride's (a driver and a gunner)
  if (Q.players !== undefined && Q.goal !== 'meet' && Q.goal !== 'contest' && Q.goal !== 'tabletop') {
    if (!(Number.isInteger(Q.players) && Q.players >= 2 && Q.players <= 4)) throw fail('.players is 2 to 4: the couch\'s seats, a controller each');
    if (Q.goal !== 'mash' && Q.goal !== 'deathmatch' && Q.ride === undefined) throw fail('.players seats a party round (mash), a deathmatch or a ride (a driver and a gunner)');
    if (Q.ride !== undefined && Q.players !== 2) throw fail('.players on a ride is 2: one drives, one is its gunner');
  }
  if (Q.goal === 'mash' && (Q.ride !== undefined || Q.climb || Q.building !== undefined || Q.run !== undefined)) throw fail('.mash is a round in an arena: no ride, climb, building or run');
  if (Q.to !== undefined && (Q.goal !== 'mash' || !(Number.isInteger(Q.to) && Q.to >= 5 && Q.to <= 200))) throw fail('.to is a party round\'s race: the count (5 to 200) the first to it wins');
  // the tier the ride is drawn at (vehicle-registry/tier.js: stamped at mint from what the game says, or the operator's)
  if (Q.tier !== undefined) {
    if (!TIER_IDS.includes(Q.tier)) throw fail(`.tier is one of ${TIER_IDS.join(', ')}`);
    if (Q.ride === undefined) throw fail('.tier is the tier the ride is drawn at: name a ride');
  }
  // the ride's livery (car-designer/livery-cut.js: a field vehicle's paint as words, a camo or mono, its stencils)
  if (Q.livery !== undefined) {
    if (Q.ride === undefined) throw fail('.livery paints the ride: name a ride');
    try { rideLivery(Q); } catch (e) { throw fail(e.message.startsWith('gameworld: quick.livery') ? e.message.slice('gameworld: quick'.length) : `.livery: ${e.message.replace(/^livery: /, '')}`); }
  }
  // the ride's wear (car-designer/mil-wear.js: pristine | used | battered, a field vehicle's history)
  if (Q.wear !== undefined) {
    if (Q.ride === undefined) throw fail('.wear weathers the ride: name a ride');
    try { rideWear(Q); } catch (e) { throw fail(e.message.startsWith('gameworld: quick.wear') ? e.message.slice('gameworld: quick'.length) : `.wear: ${e.message.replace(/^wear: /, '')}`); }
  }
  if (Q.transformer !== undefined) readQuickTransformer(Q);
  if (Q.racers !== undefined) {
    if (Q.goal !== 'race') throw fail('.racers belongs to the race goal');
    if (Q.ride !== undefined || Q.hero) throw fail('.racers and a ride or hero: your racer is the first of the field');
    if (Q.rivals !== undefined) throw fail('.racers is the whole field (yours first): no rivals beside it');
    if (Q.vehicle !== undefined) throw fail('.vehicle: a racer drives the machine it was built, its physics its own');
    if (Q.climb || Q.building !== undefined || Q.run !== undefined) throw fail('.racers race a lap or a roadway: no climb, building or run');
    if (Q.camera !== undefined && Q.camera !== 'third-person') throw fail('.racers are followed from behind (camera third-person)');
    const list = Number.isInteger(Q.racers) ? null : Q.racers;
    if (list === null ? !(Q.racers >= 2 && Q.racers <= 8) : !(Array.isArray(list) && list.length >= 2 && list.length <= 8)) throw fail('.racers is how many racers (2 to 8), or a list of them: each an archetype, a brief in words, or { archetype?, build?, age?, brief?, facets?, seed?, parts?, shade? }');
    if (list) list.forEach((r, k) => { try { racerSpec(r, k); } catch (e) { throw fail(`.racers[${k}]: ${e.message.replace(/^car-designer: /, '')}`); } });
  }
  if (Q.supercars !== undefined) {
    if (Q.goal !== 'race') throw fail('.supercars belongs to the race goal');
    if (Q.ride !== undefined || Q.hero || Q.racers !== undefined) throw fail('.supercars and a ride, hero or racers: your car is the first of the field');
    if (Q.rivals !== undefined) throw fail('.supercars is the whole field (yours first): no rivals beside it');
    if (Q.vehicle !== undefined) throw fail('.vehicle: a supercar drives on its own frame, the sports class');
    if (Q.climb || Q.building !== undefined || Q.run !== undefined) throw fail('.supercars race a lap or a roadway: no climb, building or run');
    if (Q.camera !== undefined && Q.camera !== 'third-person') throw fail('.supercars are followed from behind (camera third-person)');
    const list = Number.isInteger(Q.supercars) ? null : Q.supercars;
    if (list === null ? !(Q.supercars >= 2 && Q.supercars <= 8) : !(Array.isArray(list) && list.length >= 2 && list.length <= 8)) throw fail(`.supercars is how many cars (2 to 8), or a list of them: each { preset?: ${Object.keys(SUPERCAR_LIBRARY).join(' | ')}, paint?, livery?, seed? }`);
    if (list) list.forEach((c, k) => {
      const at = `.supercars[${k}]`;
      if (!isObj(c)) throw fail(`${at} is { preset?, paint?, livery?, seed?, theme? }`);
      for (const key of Object.keys(c)) if (!['preset', 'paint', 'livery', 'seed', 'theme'].includes(key)) throw fail(`${at}.${key} is not one of preset, paint, livery, seed, theme`);
      if (c.theme !== undefined) try { readTheme(c.theme); } catch (e) { throw fail(`${at}.theme: ${e.message.replace(/^vehicle-theme: /, '')}`); }
      if (c.preset !== undefined && !SUPERCAR_LIBRARY[c.preset]) throw fail(`${at}.preset is one of ${Object.keys(SUPERCAR_LIBRARY).join(', ')}`);
      if (c.seed !== undefined && !Number.isInteger(c.seed)) throw fail(`${at}.seed is a whole number`);
      try { if (c.paint !== undefined) paintHex(c.paint); liveryOf(c.livery, c.paint ?? 'scarlet'); } catch (e) { throw fail(`${at}: ${e.message.replace(/^vehicle-odm: /, '')}`); }
    });
  }
  if (Q.series !== undefined) {
    if (Q.racers === undefined && Q.supercars === undefined) throw fail('.series themes a field: name racers or supercars');
    try { readTheme(Q.series); } catch (e) { throw fail(`.series: ${e.message.replace(/^vehicle-theme: /, '')}`); }
  }
  if (Q.mood !== undefined) {
    if (!RACE_MOODS[Q.mood]) throw fail(`.mood is one of ${RACE_MOOD_IDS.map((m) => `${m} (${RACE_MOODS[m].reads})`).join('; ')}`);
    if (Q.roadway === undefined) throw fail('.mood lights a roadway: name one (a course preset, a spec or { intent })');
  }
  for (const k of ['vehicle', 'tuning', 'conditions']) if (Q[k] !== undefined && !Q.ride && !((Q.racers !== undefined || Q.supercars !== undefined) && k !== 'vehicle')) throw fail(`.${k} is how the ride drives: name a ride`);
  if (Q.vehicle !== undefined && !VEHICLES[Q.vehicle]) throw fail(`.vehicle is one of ${Object.entries(VEHICLES).map(([k, v]) => `${k} (${v.words})`).join('; ')}`);
  if (Q.tuning !== undefined && !TUNINGS.includes(Q.tuning)) throw fail(`.tuning is ${TUNINGS.join(' or ')}`);
  if (Q.conditions !== undefined && !(Q.conditions in CONDITIONS)) throw fail(`.conditions is one of ${Object.keys(CONDITIONS).join(', ')}`);
  if (Q.pickup !== undefined && !(typeof Q.pickup === 'string' && /^[a-z][a-z-]{0,23}$/.test(Q.pickup))) throw fail('.pickup is one lower-case word (coin, key, star, gem, shell…)');
  // (a contest's seconds are its periods' own, read with its sport: 20 to 900)
  if (Q.seconds !== undefined && Q.goal !== 'contest' && !(Number.isInteger(Q.seconds) && Q.seconds >= 5 && Q.seconds <= 600)) throw fail('.seconds is a whole number of seconds, 5 to 600');
  if (Q.theme !== undefined && !isObj(Q.theme)) throw fail('.theme is the game shell\'s skin { accent?, accent2?, ink?, bg?, panel?, line?, font?, style? }');
  if (Q.camera !== undefined && !CAMERAS[Q.camera]) throw fail(`.camera is one of ${Object.entries(CAMERAS).map(([k, v]) => `${k} (${v})`).join('; ')}`);
  if (Q.screen !== undefined) readScreen(Q.screen, 'quick.screen');
  // a TOWN to walk (geotown/: its pattern, streetscape, a segment or a neighbourhood), its own ground: reached, its
  // pickups collected along its walk, or survived
  if (Q.geotown !== undefined) {
    if (!isObj(Q.geotown)) throw fail('.geotown is a town to walk { pattern?, streetscape?, segment? | neighbourhood?, evoke? } (the geocube kind\'s geotown)');
    if (Q.building !== undefined || Q.climb || Q.ride || Q.run !== undefined || Q.roadway !== undefined || Q.runner !== undefined || Q.racers || Q.supercars || Q.transformer || Q.craft || Q.airspace !== undefined) throw fail('.geotown is the town alone: no building, climb, ride, run, roadway, runner, racers, supercars, transformer or craft');
    if (Q.goal !== undefined && !['reach', 'collect', 'survive'].includes(Q.goal)) throw fail('.geotown is walked to reach, collect or survive');
  }
  if (Q.building !== undefined && !isObj(Q.building)) throw fail('.building is a building level { use, seed?, goal?, … } (card game-building)');
  if (Q.building !== undefined && Q.climb) throw fail('.climb and .building: a building is its own level, not a climb after a trail');
  if (Q.building !== undefined && Q.goal === 'avoid') throw fail('.building has no hazards to avoid (reach, collect or survive)');
  if (Q.goal !== 'collect' && Q.pickup !== undefined) throw fail('.pickup belongs to the collect goal');
  if (Q.goal !== 'survive' && Q.goal !== 'deathmatch' && Q.goal !== 'contest' && Q.goal !== 'mash' && Q.seconds !== undefined) throw fail('.seconds belongs to the survive and deathmatch goals, and a contest\'s periods');
  // the RUNNER (worlds/controllable/runner.js): its settings, and a distance that wins it (absent: endless)
  if (Q.goal !== 'runner' && Q.goal !== 'meet' && (Q.runner !== undefined || Q.distance !== undefined)) throw fail('.runner and .distance belong to the runner goal (a meet\'s distance is its event\'s)');
  if (Q.goal === 'runner') {
    if (Q.runner !== undefined) { try { readRunner(Q.runner, 'quick.runner'); } catch (e) { throw fail(`: ${e.message}`); } }
    if (Q.distance !== undefined && !(Number.isInteger(Q.distance) && Q.distance >= 10)) throw fail('.distance is the metres a run is won at, a whole number of 10 or more (leave it out: endless)');
    if (Q.hero === false) throw fail('.runner runs a hero: leave hero out (a hero is made) or give one');
    if (Q.camera !== undefined && Q.camera !== 'third-person') throw fail('.runner is followed from behind (camera third-person)');
    for (const k of ['climb', 'building', 'run', 'ride', 'racers', 'supercars', 'roadway', 'airspace', 'craft']) if (Q[k] !== undefined) throw fail(`.${k}: a runner is the run alone`);
  }
  for (const k of ['bots', 'frags', 'arena', 'pole', 'weapons', 'mode']) if (Q.goal !== 'deathmatch' && Q[k] !== undefined) throw fail(`.${k} belongs to the deathmatch goal`);
  if (Q.mode !== undefined && !DEATHMATCH_MODES.includes(Q.mode)) throw fail(`.mode is ${DEATHMATCH_MODES.join(', ')} (two sides: team deathmatch, or a point held for time)`);
  if (Q.mode && Q.mode !== 'free-for-all' && (Q.bots ?? DEATHMATCH.bots) < 1) throw fail('.mode: two sides need a bot on the other side');
  if (Q.weapons !== undefined && Q.weapons !== true) throw fail('.weapons: true lays the pole\'s guns on the arena\'s floor to be picked up');
  if (Q.weapons && Q.pole === undefined) throw fail('.weapons rides the shooter pole: name a pole (realistic..stylized, 0..1)');
  if (Q.pole !== undefined) { try { readPole(Q.pole); } catch (e) { throw fail(`.pole is ${e.message.replace(/^shooter pole: /, '')}`); } }
  if (Q.arena !== undefined && !(typeof Q.arena === 'string' && Q.arena.trim())) throw fail('.arena is the arena in a few words ("a tight three-lane arena with long sightlines")');
  if (Q.bots !== undefined && !(Number.isInteger(Q.bots) && Q.bots >= 1 && Q.bots <= 7)) throw fail('.bots is how many bots in the match with you, 1 to 7');
  if (Q.frags !== undefined && !(Number.isInteger(Q.frags) && Q.frags >= 1 && Q.frags <= 50)) throw fail('.frags is the frag limit that wins, 1 to 50');
  if (Q.goal === 'deathmatch' && Q.seconds !== undefined && Q.seconds < 10) throw fail('.seconds is a deathmatch\'s time limit, 10 to 600');
  if (Q.goal === 'deathmatch' && (Q.building !== undefined || Q.ride || Q.climb || Q.run !== undefined)) throw fail('.deathmatch fights in an arena on a trail\'s land: no building, ride, climb or run');
  if (Q.goal === 'deathmatch' && Q.camera !== undefined && Q.camera !== 'first-person' && Q.camera !== 'third-person') throw fail('.deathmatch aims from the eye or over the shoulder: camera first-person or third-person');
  for (const k of ['track', 'rivals']) if (Q.goal !== 'race' && Q[k] !== undefined) throw fail(`.${k} belongs to the race goal`);
  if (Q.laps !== undefined && Q.goal !== 'race' && Q.goal !== 'fly') throw fail('.laps belongs to the race and fly goals');
  // a flight: the fly goal, or a shooter with a craft (a dogfight: skyscape/dogfight.js)
  const flies = Q.goal === 'fly' || (Q.goal === 'shoot' && Q.craft !== undefined);
  for (const k of ['craft', 'assist', 'airspace']) if (Q.goal !== 'fly' && Q.goal !== 'shoot' && Q[k] !== undefined) throw fail(`.${k} belongs to the fly goal (and shoot, for a dogfight)`);
  for (const k of ['assist', 'airspace']) if (Q.goal === 'shoot' && Q.craft === undefined && Q[k] !== undefined) throw fail(`.${k}: a shooter flies only with a craft (name .craft for a dogfight)`);
  if (flies) {
    if (Q.craft !== undefined && !CRAFT[Q.craft]) throw fail(`.craft is one of ${Object.entries(CRAFT).map(([k, v]) => `${k} (${v.label})`).join('; ')}`);
    if (Q.airspace !== undefined && !(isObj(Q.airspace) && Object.keys(Q.airspace).every((k) => ['map', 'ground', 'space', 'course'].includes(k)))) throw fail('.airspace is { map?, ground?, space?, course? }: the flight map as an airspace level takes it (space: { asteroids } for a space craft)');
    if (Q.assist !== undefined && !['arcade', 'sim'].includes(Q.assist)) throw fail(".assist is 'arcade' (never stalls, the wings level quickly) or 'sim' (the bank holds where it is put)");
    if (Q.airspace?.map?.craft !== undefined) throw fail('.airspace.map.craft: name the aircraft once, as .craft');
    for (const k of ['hero', 'ride', 'racers', 'climb', 'building', 'run', 'roadway']) if (Q[k] !== undefined && Q[k] !== false) throw fail(`.${k}: a flight is flown in its aircraft over its own map (no ${k})`);
    if (Q.camera !== undefined && Q.camera !== 'third-person') throw fail('.fly is followed from behind (camera third-person)');
    if (Q.laps !== undefined && Q.craft === 'glider') throw fail('.laps: a glider cannot climb back round, its course is flown once, downhill');
  }
  if (Q.track !== undefined && !['trail', 'loop'].includes(Q.track)) throw fail('.track is trail (end to end) or loop (round a loop laid on the trail\'s land)');
  if (Q.roadway !== undefined) {
    if (Q.goal !== 'race') throw fail('.roadway belongs to the race goal');
    if (!(isObj(Q.roadway) || COURSE_PRESETS[Q.roadway])) throw fail(`.roadway is a course preset (${Object.keys(COURSE_PRESETS).join(', ')}), a course spec, or { intent: 'words' }`);
    if (isObj(Q.roadway) && Q.roadway.intent !== undefined && (typeof Q.roadway.intent !== 'string' || !Q.roadway.intent.trim() || Object.keys(Q.roadway).length > 1)) throw fail('.roadway.intent is the track in words ("a GT circuit in green hills"), alone');
    if (Q.track !== undefined || Q.climb || Q.building !== undefined || Q.run !== undefined) throw fail('.roadway is the race\'s whole ground: no track, climb, building or run');
  }
  if (Q.laps !== undefined && !(Number.isInteger(Q.laps) && Q.laps >= 1 && Q.laps <= 9)) throw fail('.laps is how many times round, 1 to 9');
  if (Q.rivals !== undefined && !(Number.isInteger(Q.rivals) && Q.rivals >= 1 && Q.rivals <= 7)) throw fail('.rivals is how many rival drivers, 1 to 7');
  if (Q.rivals !== undefined && !Q.ride) throw fail('.rivals drive the same car as you: name a ride');
  if (Q.track === 'trail' && Q.laps > 1) throw fail('.laps: a trail is run once, end to end (track loop goes round)');
  if ((Q.track === 'loop' || Q.rivals) && (Q.climb || Q.building !== undefined)) throw fail('.track loop is laid on a trail\'s land: no climb, no building');
  for (const k of ['guards', 'guard', 'alarms']) if (Q.goal !== 'sneak' && Q[k] !== undefined) throw fail(`.${k} belongs to the sneak goal`);
  if (Q.guards !== undefined && !(Number.isInteger(Q.guards) && Q.guards >= 1 && Q.guards <= 8)) throw fail('.guards is how many guards keep the trail, 1 to 8');
  if (Q.alarms !== undefined && !(Number.isInteger(Q.alarms) && Q.alarms >= 1 && Q.alarms <= 9)) throw fail('.alarms is how many sightings end the run, 1 to 9');
  if (Q.guard !== undefined && !isObj(Q.guard)) throw fail('.guard is a hero-door spec, as .hero is');
  if (Q.building !== undefined && (Q.goal === 'race' || Q.goal === 'sneak' || Q.goal === 'rhythm')) throw fail(`.building: ${Q.goal} runs a trail, not a building`);
  if (Q.goal !== 'rhythm' && Q.misses !== undefined) throw fail('.misses belongs to the rhythm goal');
  if (Q.goal === 'rhythm' && Q.music !== undefined && !RHYTHM_MOODS.includes(Q.music)) throw fail(`.music is a field score with a steady beat: ${RHYTHM_MOODS.join(', ')}`);
  if (Q.xr !== undefined && Q.xr !== true && Q.xr !== false && !isObj(Q.xr)) throw fail('.xr is true (played in a headset), false, or { move?: seated | standing, turn?: smooth | snap }');
  if (Q.sfx !== undefined && Q.sfx !== 'auto' && Q.sfx !== 'sheet' && !SFX_PALETTE_NAMES.includes(Q.sfx)) throw fail(`.sfx is 'sheet' (the SFX shelf's sounds, solved from the game), 'auto' (the palette the music implies) or a palette: ${SFX_PALETTE_NAMES.join(', ')}`);
  if (Q.goal !== 'rhythm' && Q.music !== undefined && Q.music !== 'auto' && !Object.prototype.hasOwnProperty.call(SCORE_MOODS, Q.music) && !Object.prototype.hasOwnProperty.call(CLUB_MOODS, Q.music)) throw fail(`.music is 'auto' (each level's place and play pick its score) or a mood: ${Object.keys(SCORE_MOODS).join(', ')}; electronic: ${Object.keys(CLUB_MOODS).join(', ')}`);
  if (Q.misses !== undefined && !(Number.isInteger(Q.misses) && Q.misses >= 1 && Q.misses <= 99)) throw fail('.misses is how many presses off the beat end the run, 1 to 99');
  for (const k of ['lives', 'pads', 'tower']) if (Q.goal !== 'defend' && Q[k] !== undefined) throw fail(`.${k} belongs to the defend goal`);
  // (waves: a defence's, or a dogfight's wings: shoot with a craft)
  if (Q.waves !== undefined && Q.goal !== 'defend' && !(Q.goal === 'shoot' && Q.craft !== undefined)) throw fail('.waves belongs to the defend goal (and shoot with a craft: a dogfight\'s wings)');
  if (Q.foe !== undefined && Q.goal !== 'defend' && Q.goal !== 'battle' && Q.goal !== 'shoot' && Q.goal !== 'deathmatch') throw fail('.foe belongs to the defend, battle, shoot and deathmatch goals');
  if (Q.waves !== undefined && !(Number.isInteger(Q.waves) && Q.waves >= 1 && Q.waves <= DEFEND.perWave.length)) throw fail(`.waves is 1 to ${DEFEND.perWave.length}`);
  if (Q.lives !== undefined && !(Number.isInteger(Q.lives) && Q.lives >= 1 && Q.lives <= 20)) throw fail('.lives is 1 to 20');
  if (Q.pads !== undefined && !(Number.isInteger(Q.pads) && Q.pads >= 1 && Q.pads <= 8)) throw fail('.pads is 1 to 8');
  for (const k of ['foe', 'tower']) if (Q[k] !== undefined && !isObj(Q[k])) throw fail(`.${k} is a hero-door spec, as .hero is`);
  if (beastLook(Q.foe)) readBeastFoe(Q.foe, ['battle', 'defend'].includes(Q.goal) ? null : `a ${Q.goal}'s foes carry guns: a person's hands`, '.foe', fail);
  if (Q.goal === 'defend' && (Q.building !== undefined || Q.climb)) throw fail('.defend holds a trail: no climb, no building');
  if (Q.goal === 'conquer' && (Q.building !== undefined || Q.climb || Q.ride || Q.hero !== undefined || Q.run !== undefined)) throw fail('.conquer is a skirmish on the stage\'s spots, commanded from above: no hero, climb, building, ride or run');
  if (Q.doctrine !== undefined && (Q.goal !== 'conquer' || !RTS_DOCTRINES[Q.doctrine])) throw fail(Q.goal !== 'conquer' ? '.doctrine belongs to the conquer goal: how the player chose to play' : `.doctrine '${Q.doctrine}' is not a doctrine (${Object.entries(RTS_DOCTRINES).map(([k, v]) => `${k}: ${v.read}`).join('; ')})`);
  if (Q.match !== undefined && (Q.goal !== 'conquer' || typeof Q.match !== 'boolean')) throw fail(Q.goal !== 'conquer' ? '.match belongs to the conquer goal: a whole match, a lobby first and results after' : '.match is true (a whole match: a lobby first, results after) or false');
  if (Q.sides !== undefined) {
    if (Q.goal !== 'conquer') throw fail('.sides belongs to the conquer goal: the skirmish\'s two sides');
    if (!Array.isArray(Q.sides) || !Q.sides.length || Q.sides.length > 2 || !Q.sides.every((v) => typeof v === 'string' && v.trim())) throw fail('.sides is [player, enemy?]: each a civilization of the world (its id) or one in words (\'armoured walkers, laser carbines\')');
  }
  if (Q.board !== undefined) {
    if (Q.goal !== 'defend' && Q.goal !== 'conquer') throw fail('.board belongs to the defend goal (a tower defence on the stage\'s spots) and the conquer goal (the skirmish\'s board)');
    if (Q.board !== true && !isObj(Q.board)) throw fail('.board is true, or { cols?, rows?, gold? }');
    if (isObj(Q.board)) {
      for (const k of Object.keys(Q.board)) if (!['cols', 'rows', 'gold'].includes(k)) throw fail(`.board.${k} is not part of it (cols, rows, gold)`);
      for (const k of ['cols', 'rows']) if (Q.board[k] !== undefined && !(Number.isInteger(Q.board[k]) && Q.board[k] >= 6 && Q.board[k] <= 20)) throw fail(`.board.${k} is 6 to 20 spots`);
      if (Q.board.gold !== undefined && !(Number.isInteger(Q.board.gold) && Q.board.gold >= 0 && Q.board.gold <= 999)) throw fail('.board.gold is 0 to 999');
    }
    for (const k of ['pads', 'tower']) if (Q[k] !== undefined) throw fail(`.${k} is the trail's defence; on a board a tower stands on any free spot that keeps the road open`);
    if (Q.goal === 'defend' && Q.waves !== undefined && Q.waves > TD_WAVES.length) throw fail(`.waves is 1 to ${TD_WAVES.length} on a board (its ladder)`);
  }
  if (Q.goal !== 'puzzle' && Q.boulders !== undefined) throw fail('.boulders belongs to the puzzle goal');
  if (Q.boulders !== undefined && !(Number.isInteger(Q.boulders) && Q.boulders >= 1 && Q.boulders <= 4)) throw fail('.boulders is 1 to 4');
  if (Q.goal === 'puzzle' && (Q.building !== undefined || Q.climb || Q.ride)) throw fail('.puzzle lays its grid by a trail\'s start: no climb, building or ride');
  for (const k of ['plots', 'target', 'days', 'folk', 'farmhand']) if (Q.goal !== 'farm' && Q[k] !== undefined) throw fail(`.${k} belongs to the farm goal`);
  if (Q.plots !== undefined && !(Number.isInteger(Q.plots) && Q.plots >= 1 && Q.plots <= 12)) throw fail('.plots is 1 to 12');
  if (Q.target !== undefined && !(Number.isInteger(Q.target) && Q.target >= 10 && Q.target <= 500)) throw fail('.target is the gold to make, 10 to 500');
  if (Q.days !== undefined && !(Number.isInteger(Q.days) && Q.days >= 2 && Q.days <= 30)) throw fail('.days is 2 to 30');
  if (Q.folk !== undefined && !(Number.isInteger(Q.folk) && Q.folk >= 0 && Q.folk <= 6)) throw fail('.folk is 0 to 6');
  if (Q.farmhand !== undefined && !isObj(Q.farmhand)) throw fail('.farmhand is a hero-door spec, as .hero is');
  if (Q.goal === 'farm' && (Q.building !== undefined || Q.climb || Q.ride)) throw fail('.farm tills the land by a trail\'s start: no climb, building or ride');
  for (const k of ['card', 'challenge', 'serve', 'cooks', 'kitchen', 'shifts']) if (Q.goal !== 'work' && Q[k] !== undefined) throw fail(`.${k} belongs to the work goal`);
  if (Q.shifts !== undefined) {
    if (!((Number.isInteger(Q.shifts) && Q.shifts >= 2 && Q.shifts <= KITCHEN_SHIFTS.length) || (Array.isArray(Q.shifts) && Q.shifts.length >= 1 && Q.shifts.length <= 12))) throw fail(`.shifts is how many shifts the campaign runs (2 to ${KITCHEN_SHIFTS.length}: each a new kitchen and a new menu), or a list of them ({ ${SHIFT_KEYS.join('?, ')}? })`);
    if (Array.isArray(Q.shifts)) Q.shifts.forEach((s, k) => readShift(s, `quick.shifts[${k}]`));
    if (!((Q.cooks ?? 1) > 1)) throw fail('.shifts is a campaign for cooks: give it cooks (2 or 4)');
  }
  if (Q.cooks !== undefined && ![1, 2, 4].includes(Q.cooks)) throw fail('.cooks is how many cooks share the kitchen on one screen: 1, 2 or 4 (the seats a game has)');
  if (Q.kitchen !== undefined && !KITCHEN_IDS.includes(Q.kitchen)) throw fail(`.kitchen is one of ${KITCHEN_IDS.join(', ')} (worksim/kitchen.js)`);
  if (Q.card !== undefined && !(isObj(Q.card) || Object.prototype.hasOwnProperty.call(SCENARIOS, Q.card))) throw fail(`.card is a starter (${Object.keys(SCENARIOS).join(', ')}) or a Shovels & Buckets card (docs/worksim.md)`);
  if (isObj(Q.card)) { try { readCard(Q.card); } catch (e) { throw fail(`.card: ${e.message}`); } }
  if (Q.challenge !== undefined) { try { targetOf(Q.challenge); } catch (e) { throw fail(`.challenge: ${e.message}`); } }
  if (Q.serve !== undefined && !(Number.isInteger(Q.serve) && Q.serve >= 1 && Q.serve <= 200)) throw fail('.serve is how many orders to serve by the bell, 1 to 200');
  if (Q.goal === 'work' && (Q.building !== undefined || Q.climb || Q.ride)) throw fail('.work lays its line by a trail\'s start: no climb, building or ride');
  if (Q.run !== undefined && !(Number.isInteger(Q.run) && Q.run >= 2 && Q.run <= 8)) throw fail('.run is how many trails a run draws, 2 to 8');
  if (Q.goal !== 'battle' && Q.goal !== 'shoot' && Q.foes !== undefined) throw fail('.foes belongs to the battle and shoot goals');
  const most = Q.goal === 'shoot' ? 8 : BATTLE.foeHp.length;
  if (Q.foes !== undefined && !(Number.isInteger(Q.foes) && Q.foes >= 1 && Q.foes <= most)) throw fail(`.foes is 1 to ${most}`);
  if (Q.goal === 'shoot' && (Q.building !== undefined || Q.ride)) throw fail('.shoot fights along a trail on foot: no building, no ride');
  // a shooter's mission (mission-level.js): the level in place of the trail, laid from the carried kit
  if (Q.mission !== undefined) {
    if (Q.goal !== 'shoot' || Q.craft !== undefined) throw fail('.mission belongs to the shoot goal on foot: the firing range stretched into a level');
    if (!(Array.isArray(Q.arms) && Q.arms.length)) throw fail('.mission is laid from the guns carried: name .arms (a kit: rifle, shotgun, handgun, sniper…)');
    if (Q.climb || Q.run !== undefined) throw fail('.mission is its own level: no climb or run beside it');
    try { readMission(Q.mission, '.mission'); } catch (e) { throw fail(e.message); }
  }
  // the player's carried arms (arms-kit.js): the shoot and deathmatch goals, on foot
  if (Q.arms !== undefined) {
    if (Q.goal !== 'shoot' && Q.goal !== 'deathmatch') throw fail('.arms belongs to the shoot and deathmatch goals');
    if (Q.craft !== undefined) throw fail('.arms: a dogfight flies its craft\'s guns (leave .arms out)');
    if (Q.weapons !== undefined) throw fail('.arms is the kit the player carries; .weapons lays the pole\'s guns on the floor to be picked up: one or the other');
    const errs = validateArmsKit(Q.arms); if (errs.length) throw fail(`.${errs[0]}`);
  }
  if (Q.goal === 'shoot' && !flies && Q.camera !== undefined && Q.camera !== 'first-person' && Q.camera !== 'third-person') throw fail('.shoot aims from the eye or over the shoulder: camera first-person or third-person');
  if (Q.goal === 'battle' && Q.building !== undefined) throw fail('.battle stands its foes on a trail: no building');
  if (Q.run !== undefined && (Q.building !== undefined || Q.climb)) throw fail('.run draws trails: no climb, no building');
  for (const k of ['roster', 'arenas', 'stages', 'rounds', 'timer', 'rules', 'strikes']) if (Q.goal !== 'fight' && !(Q.goal === 'contest' && k === 'rounds') && !(Q.goal === 'brawl' && k === 'roster') && Q[k] !== undefined) throw fail(`.${k} belongs to the fight goal`);
  if (Q.streets !== undefined && Q.goal !== 'brawl') throw fail('.streets belongs to the brawl goal');
  if (Q.heroes !== undefined && Q.goal !== 'brawl') throw fail('.heroes belongs to the brawl goal (a superhero beat-em-up)');
  if (Q.crowd !== undefined && Q.goal !== 'brawl') throw fail('.crowd belongs to the brawl goal');
  if (Q.play !== undefined && Q.goal !== 'brawl') throw fail('.play belongs to the brawl goal');
  if (Q.goal === 'fight') readFight(Q);
  // (a fight's register is its own word: its one look, versus-levels.js FIGHT_REGISTERS)
  for (const k of SPORT_KEYS) if (Q.goal !== 'meet' && Q.goal !== 'contest' && !(k === 'players' && (Q.goal === 'mash' || Q.goal === 'deathmatch' || Q.ride !== undefined)) && !(Q.goal === 'tabletop' && TABLETOP_KEYS.includes(k)) && !((Q.goal === 'fight' || Q.goal === 'brawl') && k === 'register') && Q[k] !== undefined) throw fail(`.${k} belongs to the meet and contest goals`);
  for (const k of ['game', 'human', 'lift', 'duelists']) if (Q.goal !== 'tabletop' && Q[k] !== undefined) throw fail(`.${k} belongs to the tabletop goal`);
  if (Q.venue !== undefined && !['meet', 'contest', 'tabletop'].includes(Q.goal)) throw fail('.venue belongs to the meet, contest and tabletop goals (the stadium round the arena)');
  if (Q.goal === 'meet' || Q.goal === 'contest') readSport(Q);
  if (Q.goal === 'tabletop') readTabletop(Q);
  return Q;
}

// what a sport takes (a contest is its own simulation on the World page: no hero, trail, building, ride or run)
const SPORT_KEYS = ['event', 'lanes', 'sport', 'players', 'register', 'level', 'seats', 'sets', 'surface', 'periods', 'attempts', 'athletes', 'kits', 'broadcast', 'preset', 'innings', 'overs', 'concept', 'teams'];
const MEET_KEYS = ['goal', 'event', 'lanes', 'players', 'register', 'distance', 'attempts', 'athletes', 'kits', 'broadcast', 'venue', 'preset', 'concept', 'theme', 'screen'];
const CONTEST_KEYS = ['goal', 'sport', 'players', 'register', 'level', 'seats', 'sets', 'surface', 'rounds', 'periods', 'seconds', 'innings', 'overs', 'athletes', 'kits', 'broadcast', 'venue', 'preset', 'concept', 'teams', 'theme', 'screen'];
const pick = (Q, keys) => Object.fromEntries(keys.filter((k) => Q[k] !== undefined).map((k) => [k, Q[k]]));
/** The sport's words read by its arena (contest/*-arena.js), the refusal its own. */
/** The sport's own preset (contest/sport-presets.js) under the words given: a word given moves its part, keeps the rest. */
export function withSportPreset(Q) {
  if (Q.preset === undefined) return Q;
  if (Q.goal !== 'meet' && Q.sport === undefined) throw fail('.preset is a sport\'s own: name the sport first (sport: tennis, soccer, hockey, golf or bowling)');
  const sport = Q.goal === 'meet' ? 'meet' : typeof Q.sport === 'string' ? Q.sport : resolveSport(Q.sport).id;
  let words;
  try { words = presetWords(sport, Q.preset); } catch (e) { throw fail(`.preset: ${e.message.replace(/^sport presets: /, '')}`); }
  const { preset: _p, ...given } = Q;
  return { ...words, ...given };
}
/**
 * A sport's quick words with its concept read under them (gameworld/sport-concept.js: the player's idea around the
 * rules) and its preset's: the creator's own words always win, a venue's and a broadcast's word by word, the teams side
 * by side. A course (a turn sport) keeps its stage: the concept's venue words are left for a stadium's sport. Without a
 * concept, the preset's words alone, as before.
 */
export function sportWords(Q0) {
  const Q = withSportPreset(Q0);
  if (Q.concept === undefined) return Q;
  const { words: C } = readSportConcept(Q.concept), out = { ...Q };
  if (C.register !== undefined && Q.register === undefined) out.register = C.register;
  if (C.athletes !== undefined && Q.athletes === undefined) out.athletes = C.athletes;
  if (C.broadcast && Q.broadcast !== false) out.broadcast = { ...C.broadcast, ...(typeof Q.broadcast === 'string' ? { package: Q.broadcast } : Q.broadcast ?? {}) };
  if (C.venue && Q.venue !== false) {
    const given = typeof Q.venue === 'string' ? { preset: Q.venue } : Q.venue ?? {}, home = quickVenueOf({ ...Q, venue: undefined, concept: undefined });
    const v = { ...C.venue, ...given, ...(C.venue.bowl || given.bowl ? { bowl: { ...C.venue.bowl, ...given.bowl } } : {}) };
    if (v.preset === undefined && home !== undefined) v.preset = home;
    if (v.preset !== undefined) out.venue = v;
  }
  if (C.teams && Q.goal === 'contest' && twoSided(Q)) out.teams = C.teams.map((t, i) => ({ ...t, ...(Q.teams?.[i] ?? {}) }));
  return out;
}
const twoSided = (Q) => { try { return resolveSport(Q.sport).shape !== 'turns'; } catch { return false; } };
/** The concept's reading for the readout (what each word decided, what nothing read, the rule words left to the card). */
export function sportConceptOf(Q) {
  if (Q.concept === undefined) return null;
  const R = readSportConcept(Q.concept), course = Q.goal === 'contest' && !twoSided(Q);
  const left = [...(course && R.words.venue ? ['the venue\'s words: a course keeps its stage'] : []), ...(course && R.words.teams ? ['the sides: a turn sport\'s seats are its players'] : [])];
  return { prompt: Q.concept, read: R.read.map((r) => `${r.word}: ${r.decides.join(', ')}`), ...(R.tradition ? { tradition: R.tradition } : {}), ...(R.unread.length ? { unread: R.unread } : {}), ...(left.length ? { left } : {}), ...(R.rules.length ? { rules: `${R.rules.join(', ')}: the rules are the sport's (its own words: sets, innings, overs, periods, a variant), never a concept's` } : {}) };
}
/** The broadcast's words with the teams' names and colours under the creator's own. */
function teamsBroadcast(Q) {
  const T = Q.teams;
  if (!T || Q.broadcast === false) return Q.broadcast;
  const B = typeof Q.broadcast === 'string' ? { package: Q.broadcast } : Q.broadcast ?? {};
  const names = T.every((t) => t.name) ? T.map((t) => t.name) : null, sides = T.some((t) => t.colour) ? T.map((t, i) => t.colour ?? BROADCAST_SIDE_KITS[i]) : null;
  if (!names && !sides) return Q.broadcast;
  return { ...(names ? { names } : {}), ...(sides ? { sides } : {}), ...B };
}

function readSport(Q0) {
  const keys = Q0.goal === 'meet' ? MEET_KEYS : CONTEST_KEYS;
  if (Q0.camera !== undefined) throw fail('.camera: a sport is seen from its arena\'s camera (the broadcast, the end, the follow)');
  for (const k of Object.keys(Q0)) if (!keys.includes(k)) throw fail(`.${k}: a ${Q0.goal} takes ${keys.join(', ')} (${Q0.goal === 'meet' ? 'its runners are its lanes' : 'its players are its pads'})`);
  if (Q0.concept !== undefined) readSportConcept(Q0.concept);
  if (Q0.teams !== undefined) {
    if (Q0.goal !== 'contest' || !twoSided(Q0)) throw fail('.teams name a two-sided contest\'s sides (a net game, a team game, a bat-and-ball game): a meet\'s lanes and a course\'s seats are its players');
    sportTeams(Q0);
  }
  const Q1 = sportWords(Q0), T = Q1.teams !== undefined ? sportTeams(Q1) : null;
  const Q = T ? { ...Q1, teams: T, broadcast: teamsBroadcast({ ...Q1, teams: T }) } : Q1;
  readSportAthletes(Q);
  readQuickVenue(Q);
  try {
    if (Q.goal === 'meet') { readMeet(pick(Q, ['event', 'lanes', 'players', 'register', 'distance', 'attempts', 'broadcast'])); return; }
    if (Q.sport === undefined) throw new Error(`contest: sport names the sport: ${MATCH_SPORT_IDS.join(', ')} (a net game), ${TURN_SPORT_IDS.join(' or ')} (a turn sport), ${TEAM_SPORT_IDS.join(' or ')} (a team goal game), ${INNINGS_SPORT_IDS.join(' or ')} (a bat-and-ball game), an arcade card's variant { id, from, … }, or a sport written out { id, shape, words, spec, … }`);
    const sp = resolveSport(Q.sport);
    const own = { match: ['sets', 'surface'], turns: ['seats', 'rounds'], team: ['periods', 'seconds'], innings: ['innings', 'overs'] };
    for (const [shape, ks] of Object.entries(own)) if (shape !== sp.shape) for (const k of ks) if (Q[k] !== undefined) throw new Error(`contest: ${k} belongs to a ${SHAPE_WORDS[shape]}; ${sp.id} is a ${SHAPE_WORDS[sp.shape]}`);
    if (sp.shape === 'match') readMatch(pick(Q, ['sport', 'players', 'register', 'level', 'sets', 'surface', 'broadcast']));
    else if (sp.shape === 'turns') readTurns(pick(Q, ['sport', 'seats', 'players', 'register', 'level', 'rounds', 'broadcast']));
    else if (sp.shape === 'innings') readInnings(pick(Q, ['sport', 'players', 'register', 'level', 'innings', 'overs', 'broadcast']));
    else readTeam(pick(Q, ['sport', 'players', 'register', 'level', 'periods', 'seconds', 'broadcast']));
  } catch (e) { throw fail(`: ${e.message.replace(/^(contest|meet|court|turns|team|innings): /, '')}`); }
}

/** The venue a sport stands in when the quick words name none: the Mojulo Olympics' venue for its kind of game (a
 * meet the Olympic stadium, a net game the centre court, a team goal game the football ground); a turn sport and a
 * board game keep their stage (a course and a hologram arena are their own places). `venue: false` keeps any stage. */
export function quickVenueOf(Q) {
  if (Q.venue === false) return undefined;
  if (Q.venue?.parts !== undefined) {
    const {parts,...base}=Q.venue;
    return layerVenue({...base,preset:base.preset??quickVenueOf({...Q,venue:undefined})??'olympic'},parts);
  }
  if (Q.venue !== undefined) return Q.venue;
  if (Q.goal==='tabletop' && directed(Q.broadcast)) return 'patron-dome';
  if (Q.goal === 'meet') return 'olympic';
  if (Q.goal !== 'contest') return undefined;
  const shape = resolveSport(Q.sport).shape;
  return shape === 'match' ? 'centre-court' : shape === 'team' || shape === 'innings' ? 'football' : undefined;
}
function readQuickVenue(Q) {
  if (directed(Q.broadcast) && (Q.venue === false || Q.venue?.bowl === false)) throw fail('directed coverage needs a stadium bowl');
  if (Q.venue === undefined || Q.venue === false) return;
  readVenue(quickVenueOf(Q), (m) => { throw fail(`.${m}`); });
}

/** The sport's kit card (sportswear/kits.js): a meet's the track's, a book sport's its own, one written out its shape's. */
export function sportKitOf(Q) {
  if (Q.goal === 'meet') return 'track';
  const sp = resolveSport(Q.sport);
  return SPORT_KITS[sp.id] ? sp.id : kitSportOf(sp.shape);
}
/** A sport's slots, in its sim's order: the lanes, side a's players then side b's, the seats. → { n, sides? } */
export function sportSlots(Q) {
  if (Q.goal === 'meet') return { n: readMeet(pick(Q, ['event', 'lanes', 'players', 'register', 'distance', 'attempts'])).lanes };
  const sp = resolveSport(Q.sport);
  if (sp.shape === 'match') return { n: 2 * (sp.players ?? 1), sides: 2 };
  if (sp.shape === 'innings') return { n: 2 * sp.side, sides: 2 };
  if (sp.shape === 'turns') return { n: readTurns(pick(Q, ['sport', 'seats', 'players', 'register', 'level', 'rounds'])).seats };
  const roles = Object.keys(teamArenaData(pick(Q, ['sport', 'players', 'register', 'level', 'periods', 'seconds'])).C.roles);
  return { n: 2 * roles.length, sides: 2, roles };
}
const ATHLETE_WORDS = 'false (the stick figures), \'chibi\' or \'mascot\' (the rolled athletes in that form), or 1 to 12 athletes, each { ref } (a character made with create_character), { mascot: true | { brief?, facets?, seed? }, kit? } (a mascot the run makes, in the kit) or a hero-door spec the run makes; absent, rolled in the game\'s setting';
/** The forms the rolled athletes may take beside a person's: a chibi (a super-deformed body: the hero door's chibi build
 * under an anime head) or a mascot (egocube/mascot.js), each in the sport's kit as far as its shape allows. */
export const ATHLETE_FORMS = Object.freeze(['chibi', 'mascot']);
const MASCOT_WORDS = ['brief', 'facets', 'seed'];
function readSportAthletes(Q, field = 'athletes') {
  if (Q.kits !== undefined) {
    if (Q.athletes !== undefined && typeof Q.athletes !== 'string') throw fail('.kits dress the athletes the run rolls; athletes given are dressed by their own words (a hero-door spec\'s kit, a mascot\'s kit)');
    if (!Array.isArray(Q.kits) || Q.kits.length < 1 || Q.kits.length > 8) throw fail('.kits is 1 to 8 kits, each a sport kit\'s words { sport?, colours?, pattern?, trim?, socks? } (sportswear/kits.js), cycled over the sides (a court, a pitch) or the athletes');
    Q.kits.forEach((k, i) => { const e = readKit(k); if (e.length) throw fail(`.kits[${i}]: ${e.join('; ').replace(/^kit/, 'kit')}`); });
  }
  const A = Q.athletes;
  if (A === undefined || A === false) return;
  if (typeof A === 'string') { if (!ATHLETE_FORMS.includes(A)) throw fail(`.athletes '${A}' is not a form the run rolls (${ATHLETE_FORMS.join(', ')}); .athletes is ${ATHLETE_WORDS}`); return; }
  if (!Array.isArray(A) || A.length < 1 || A.length > 12) throw fail(`.athletes is ${ATHLETE_WORDS}`);
  A.forEach((e, i) => {
    if (!isObj(e)) throw fail(`.${field}[${i}]: an athlete is { ref }, { mascot, kit? } or a hero-door spec (.${field} is ${ATHLETE_WORDS})`);
    if (e.ref !== undefined && (Object.keys(e).length !== 1 || !(typeof e.ref === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(e.ref)))) throw fail(`.${field}[${i}] { ref } adopts a character made with create_character, by its sketch ref alone (its words are its own row's)`);
    if (e.mascot !== undefined) {
      const extra = Object.keys(e).filter((k) => k !== 'mascot' && k !== 'kit');
      if (extra.length) throw fail(`.${field}[${i}] a mascot is { mascot: true | { ${MASCOT_WORDS.join('?, ')}? }, kit? } (not ${extra.join(', ')})`);
      if (e.mascot !== true && !(isObj(e.mascot) && Object.keys(e.mascot).every((k) => MASCOT_WORDS.includes(k)))) throw fail(`.${field}[${i}].mascot is true or { ${MASCOT_WORDS.join('?, ')}? } (egocube/mascot.js)`);
      const k = readKit(e.kit); if (k.length) throw fail(`.${field}[${i}].${k.join('; ')}`);
    }
  });
}

/** A sport's level: the arena as a stage recipe carrying its play, with the game contract a hosted level speaks (the
 * page posts READY, takes INIT, posts the OUTCOME: contest/*-arena.client.js). One level, named for its ground. */
export function sportArenas(Q0, { title, seed = 1, athletes = null } = {}) {
  const Q1 = sportWords(Q0), T = Q1.teams ? sportTeams(Q1) : null, Q = T ? { ...Q1, teams: T, broadcast: teamsBroadcast({ ...Q1, teams: T }) } : Q1;
  const venue = quickVenueOf(Q), own = { ...(athletes ? { athletes } : {}), ...(venue ? { venue } : {}) };
  const contract = (id, text) => ({ levelRef: id, consumes: [], produces: { results: ['success', 'fail'], events: [] }, presets: { default: {} }, complete: { text } });
  if (Q.goal === 'meet') {
    const m = meetManifest({ ...pick(Q, ['event', 'lanes', 'players', 'register', 'distance', 'attempts', 'broadcast']), seed, ...(title ? { title } : {}), ...own });
    return [{ id: 'track', name: m.title, manifest: { ...m, game: contract('track', 'the meet') } }];
  }
  const sp = resolveSport(Q.sport);
  if (sp.shape === 'match') { const m = matchManifest({ ...pick(Q, ['sport', 'players', 'register', 'level', 'sets', 'surface', 'broadcast']), seed, ...(title ? { title } : {}), ...own }); return [{ id: 'court', name: m.title, manifest: { ...m, game: contract('court', 'the match') } }]; }
  if (sp.shape === 'turns') { const m = turnsManifest({ ...pick(Q, ['sport', 'seats', 'players', 'register', 'level', 'rounds', 'broadcast']), seed, ...(title ? { title } : {}), ...own }); return [{ id: 'course', name: m.title, manifest: { ...m, game: contract('course', 'the round') } }]; }
  if (sp.shape === 'innings') { const m = inningsManifest({ ...pick(Q, ['sport', 'players', 'register', 'level', 'innings', 'overs', 'broadcast']), seed, ...(title ? { title } : {}), ...own }); return [{ id: 'innings', name: m.title, manifest: { ...m, game: contract('innings', 'the game') } }]; }
  const m = teamManifest({ ...pick(Q, ['sport', 'players', 'register', 'level', 'periods', 'seconds', 'broadcast']), seed, ...(title ? { title } : {}), ...own });
  return [{ id: 'pitch', name: m.title, manifest: { ...m, game: contract('pitch', 'the match') } }];
}

// what a match-3 board takes (match3/match3-stage.js: the pixelizer core the referee, the slab and its minerals the depiction)
const MATCH3_KEYS = ['goal', 'mode', 'level', 'saga', 'reach', 'set', 'kit', 'theme', 'screen'];
function readQuickMatch3(Q) {
  for (const k of Object.keys(Q)) if (!MATCH3_KEYS.includes(k)) throw fail(`.${k}: a match-3 board takes ${MATCH3_KEYS.join(', ')} (its stones are its set's; it is seen from its own camera)`);
  try { readMatch3(pick(Q, ['mode', 'level', 'saga', 'reach', 'set', 'kit'])); } catch (e) { throw fail(`: ${e.message.replace(/^match3: /, '')}`); }
}
/** A match-3 game's level: the slab as a stage carrying the board and a hosted level's contract. */
export function match3Arenas(Q, { title, seed = 1 } = {}) {
  const m = match3Manifest({ ...pick(Q, ['mode', 'level', 'saga', 'reach', 'set', 'kit']), seed, ...(title ? { title } : {}) });
  const contract = { levelRef: 'match3', consumes: [], produces: { results: ['success', 'fail'], events: [] }, presets: { default: {} }, complete: { text: 'the board' } };
  return [{ id: 'board', name: m.title, manifest: { ...m, game: contract } }];
}

// what a board game takes, lifted (tabletop/holo-arena.js: the tabletop kernel the referee, the arena its depiction)
const TABLETOP_KEYS = ['goal', 'game', 'human', 'players', 'level', 'lift', 'venue', 'theme', 'screen', 'duelists', 'broadcast'];
function readTabletop(Q) {
  if (Q.camera !== undefined) throw fail('.camera: a board game is seen from its arena\'s camera, behind your podium');
  for (const k of Object.keys(Q)) if (!TABLETOP_KEYS.includes(k)) throw fail(`.${k}: a tabletop takes ${TABLETOP_KEYS.join(', ')} (its pieces are its game's)`);
  if (Q.lift !== undefined && !HOLO_LIFTS.includes(Q.lift)) throw fail(`.lift is ${HOLO_LIFTS.join(' | ')} (the depiction; the game on its own page is create_game { tabletop })`);
  readQuickVenue(Q);
  if (Q.duelists !== undefined) {
    if (!Array.isArray(Q.duelists) || Q.duelists.length !== 2) throw fail('.duelists takes two characters in board seat order');
    readSportAthletes({ athletes: Q.duelists }, 'duelists');
  }
  try { readHolo(pick(Q, ['broadcast', 'game', 'human', 'players', 'level'])); } catch (e) { throw fail(`: ${e.message.replace(/^holo: /, '')}`); }
}
/** A board game's level: the hologram arena as a stage carrying the game and a hosted level's contract. */
export function tabletopArenas(Q, { title, seed = 1, ui, characters } = {}) {
  const venue = quickVenueOf(Q);
  // (a world's `ui`, resolved: the arena's overlay drawn by the game UI runtime, tabletop/holo-ui.js)
  const m = holoManifest({ ...(characters ? { characters } : {}), ...pick(Q, ['broadcast', 'game', 'human', 'players', 'level']), seed, ...(title ? { title } : {}), ...(venue ? { venue } : {}), ...(ui ? { ui } : {}) });
  const contract = { levelRef: 'holo', consumes: [], produces: { results: ['success', 'fail'], events: [] }, presets: { default: {} }, complete: { text: 'the duel' } };
  return [{ id: 'arena', name: m.title, manifest: { ...m, game: contract } }];
}

// A BRAWL (lib/graph/brawl): a beat 'em up, its own simulation over the fight's fighters. Its roster is the fight's (each
// a character); its STREETS are its levels, each a brawl level (brawl-levels.js: a greybox street, a stage on a kit)
// with the waves that hold its screens (brawl-crowd.js: a crowd by type, a boss on the boss's screen).
const STREETS_KEYS = ['goal', 'roster', 'streets', 'crowd', 'play', 'register', 'theme', 'camera', 'screen', 'heroes'];
// (the street a brawl is fought down when it names none: the GEOTOWN's main street, brawl-levels.js the town kind: a
// block of the town with its shops on the far side and its margin open to the camera, the road, the walks, the lamps
// and the fronts the town's own; a stage kit's rooms and the greybox street are named)
export const STARTER_STREET = Object.freeze({ id: 'street', name: 'The street', level: Object.freeze({ kind: 'town' }) });
/** A HEROES CAMPAIGN, a heroes brawl's streets when it names none: the city street the army has taken, the ground it
 * holds (a works it runs from), and the villain's lair; the army's boss holds the first two, the villain the last, and
 * the army comes harder at the end. Level 1 and what comes after it, played one after another in the play shell. */
export const HERO_CAMPAIGN = Object.freeze([
  STARTER_STREET,
  Object.freeze({ id: 'works', name: 'The works', level: Object.freeze({ kind: 'stage', kit: 'bay-utility' }) }),
  Object.freeze({ id: 'lair', name: 'The lair', level: Object.freeze({ kind: 'stage', kit: 'research-lab' }) }),
]);
/** THE CROWD, a crew of the comic pack's (cosmos/packs/comic-hero/grunts.js GRUNT_STYLES: a street gang, a crime
 * family, a shadow clan, a motorcycle club, a private military, a cult, punks, corporate security): a brawl's `crowd` is
 * a faction's name or { faction, colourway?, size? }; none said, the street gang. One crew in ONE colourway (the
 * seed's, unless said), a grunt of each of its kinds and more in turn up to its size, and its boss (its heaviest kind). */
export const BRAWL_FACTION = 'streetGang';
const CROWD_WORDS = ['faction', 'colourway', 'size'];
export function readCrowd(c, at = '.crowd') {
  const C = c === undefined ? { faction: BRAWL_FACTION } : typeof c === 'string' ? { faction: c } : c;
  if (!isObj(C)) throw fail(`${at} is a faction (${GRUNT_STYLE_IDS.join(', ')}) or { faction, colourway?, size? }`);
  for (const k of Object.keys(C)) if (!CROWD_WORDS.includes(k)) throw fail(`${at}.${k} is not a crowd's word (${CROWD_WORDS.join(', ')})`);
  const S = GRUNT_STYLES[C.faction];
  if (!S) throw fail(`${at}.faction: no faction '${C.faction}' (${GRUNT_STYLE_IDS.join(', ')})`);
  if (C.colourway !== undefined && !S.colourways[C.colourway]) throw fail(`${at}.colourway: the ${S.name.toLowerCase()} wears ${Object.keys(S.colourways).join(', ')}`);
  if (C.size !== undefined && !(Number.isInteger(C.size) && C.size >= 1 && C.size <= 8)) throw fail(`${at}.size is how many grunts are made, 1 to 8 (each is drawn many times over)`);
  return { faction: C.faction, ...(C.colourway !== undefined ? { colourway: C.colourway } : {}), ...(C.size !== undefined ? { size: C.size } : {}) };
}
// HOW A GRUNT FIGHTS is read off what it carries (brawl-crowd.js CROWD_TYPES): the first of these in its hands; with
// nothing drawn, a big body grabs (heavy) and any other is the street's own (thug)
const CARRIED = [['drawnPistol', 'gunner'], ['carbine', 'rifleman'], ['shotgun', 'rifleman'], ['katana', 'sword'], ['machete', 'sword'], ['boStaff', 'staff'], ['sceptre', 'staff'], ['drawnKnife', 'knife']];
const BIG = new Set(['brute', 'stout']);
const SHOOTS = (type) => !!CROWD_TYPES[type].gun;
export function crowdTypeOf(grunt) {
  for (const [item, type] of CARRIED) if ((grunt.items ?? []).includes(item)) return type;
  return BIG.has(grunt.build) ? 'heavy' : 'thug';
}
/** A grunt as a brawler: the pack's western grunt (its cloth, its hair, its head's cover, its colours) out of the pack's
 * own light, on the brawler's body (brawlBody's words). What it holds is the street's to draw (a blade along the line the
 * simulation strikes with), so only a gun stays in its hand. */
function gruntBrawler(O, type, heavy) {
  const { geocube: _cube, gear, gesture, ...spec } = O.mint.args.spec;
  const pole = (typeof spec.cast === 'string' ? spec.cast : spec.cast?.pole) === 'female' ? 'female' : 'male';
  const keeps = SHOOTS(type) && gear;
  // (a gesture that SWINGS the gear left off (a shadow clan's staff planted: polygonizer/hero-swing.js SWING_HAND) goes
  // with it: the hero door refuses a swing with nothing in the hand)
  const swings = typeof gesture === 'string' && SWING_HAND[gesture] && !(keeps && gear[SWING_HAND[gesture]]);
  return { ...spec, ...(keeps ? { gear } : {}), ...(gesture !== undefined && !swings ? { gesture } : {}), ...BRAWLER_BODY(pole, heavy) };
}
/** Whether a heroes brawl's streets call drones: a lieutenant's or its villain's summons, an act's call or a henchman */
export function heroDrones(Q, H) {
  const list = Q.streets ?? HERO_CAMPAIGN;
  const rows = [...list.slice(0, -1).map((_, i) => readVillain(LIEUTENANT_KINDS[i % LIEUTENANT_KINDS.length])), readVillain({ kind: H.villain.kind ?? 'mastermind', ...(H.villain.design ?? {}), power: H.villain.power })];
  return rows.some((R) => R.summons?.type === 'drone' || R.stages.some((st) => st.calls?.drone) || (R.henchmen ?? []).some((h) => h.type === 'drone'));
}
/** how tall a summoned drone stands, a share of its crew's height */
export const DRONE_STATURE = 0.8;
/** A brawl's crowd, cast: → { faction, colourway, members: [{ id, name, as: a crowd type | 'boss', heavy, grunt, mint }] },
 * each member a character the hero door mints (mint: { kind: 'layered', via: 'hero', title, spec }). */
export function brawlCrowd(Q, seed = 1, title = 'brawl') {
  // (a heroes brawl's crowd is an army, unless it names its own; its boss holds the streets on the way, and the pack's
  // villain waits at the end of the last: `villain`, drawn as the last street's boss)
  const H = readHeroes(Q.heroes);
  const C = readCrowd(Q.crowd ?? (H ? HERO_ARMY : undefined)), S = GRUNT_STYLES[C.faction], kinds = Object.keys(S.kinds), ways = Object.keys(S.colourways);
  const colourway = C.colourway ?? ways[Math.abs(seed) % ways.length], n = C.size ?? Math.max(4, kinds.length);
  const roll = (index, kind) => gruntOrders(C.faction, 'dcau-golden', { seed, index, kind, colourway });
  const member = (O, id, as, heavy, name) => ({ id, name, as, heavy, grunt: O.grunt, mint: { kind: 'layered', via: 'hero', title: `${title} · ${name}`, spec: gruntBrawler(O, as === 'boss' ? 'heavy' : as, heavy) } });
  const members = Array.from({ length: n }, (_, i) => {
    const O = roll(i, kinds[i % kinds.length]);
    return member(O, `crowd-${i + 1}`, crowdTypeOf(O.grunt), BIG.has(O.grunt.build), `${S.name} ${O.grunt.kind} ${i + 1}`);
  });
  // (its boss: its heaviest kind, on the hulking body)
  const top = kinds.find((k) => S.kinds[k].builds.includes('brute')) ?? kinds.find((k) => S.kinds[k].builds.some((b) => BIG.has(b) || b === 'heroic')) ?? kinds[kinds.length - 1];
  members.push(member(roll(n, top), 'crowd-boss', 'boss', true, `${S.name} boss`));
  if (H && heroDrones(Q, H)) {
    // (THE DRONES a summoner calls, brawl-crowd.js `drone`: one of the crew's lightest kind in another of its colourways,
    // smaller, so a summons reads as one on the page; drawn only as summons, never in a wave of its own; made only where
    // a street's lieutenant or villain calls them)
    const light = kinds.find((k) => S.kinds[k].builds.includes('lithe')) ?? kinds[0], other = ways[(ways.indexOf(colourway) + 1) % ways.length];
    const D = gruntOrders(C.faction, 'dcau-golden', { seed, index: n + 1, kind: light, colourway: other }), d = member(D, 'crowd-drone', 'drone', false, `${S.name} drone`);
    members.push({ ...d, mint: { ...d.mint, spec: { ...d.mint.spec, tune: { ...(isObj(d.mint.spec.tune) ? d.mint.spec.tune : {}), stature: DRONE_STATURE } } } });
  }
  if (H) {
    const V = heroVillain(H, seed);
    members.push({ id: 'crowd-villain', name: V.name, as: 'villain', heavy: true, grunt: null, ...(V.hero ? { hero: V.hero } : { mint: { ...V.mint, title: `${title} · ${V.name}` } }) });
    // (A PAIR's second, brawl-villains.js: its own character, rolled from the same member another way; one already made
    // fights beside itself)
    const pair = villainBoss(H).boss.pair;
    if (pair) { const P = heroVillain(H, seed + 7); members.push({ id: 'crowd-villain-2', name: pair.name, as: 'villain', heavy: true, grunt: null, ...(P.hero ? { hero: P.hero } : { mint: { ...P.mint, title: `${title} · ${pair.name}` } }) }); }
  }
  // (its colour: the colourway's trim, what the street it holds is marked in)
  const colour = S.colourways[colourway].palette?.Trim ?? null;
  return { faction: C.faction, name: `the ${S.name.toLowerCase()}`, colourway, ...(typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour) ? { colour } : {}), members };
}
/**
 * A HEROES BRAWL (`heroes`, the superhero beat-em-up: brawl/brawl-tunings.js `heroes`): a team of the comic pack's heroes
 * (cosmos/packs/comic-hero/cast.js), each a character rolled from its member's sheet and each with its POWER on the
 * special (brawl/brawl-powers.js), against an ARMY (a crew of the pack's: the shadow clan, blades and a staff, unless it names
 * its crowd) with the pack's VILLAIN at the end, in its own body, throwing a power of its own, in stages. Its streets are
 * tuned as the heroes card says (falls, an army that drops in and comes out of doors, a crowd that falls fast).
 *   heroes: true | { team?: [<power> | <hero>] (1 to 4, in seat order), villain?: <member> | { member, power?, name? } }
 *     team     who plays and the power each throws; unsaid, HERO_TEAM (the leader's beam, the rival's storm, the
 *              sidekick's phase, the strongman's might). A power alone keeps the team's member at that seat. A hero:
 *              { name?, brief?, archetype?, build?, age?, pole?, role?, member?, hero?, power?, style?, look? }:
 *                the person's OWN hero: a brief (a sentence: who it is) and the sheet's words, no member: rolled from them
 *                its look (hero-look.js): its hair and a cape, a gown or a robe, read from its brief ("long white hair
 *                down to her waist, a flowing cape") or said (`look: { hair, length, colour, cape, gown, robe }`), laid
 *                over what its sheet rolled
 *                a pack member: `member` (another of the comic pack's cast), the person's words over its sheet
 *                one already made: `hero: { ref }` (a character from create_character), its sheet its own
 *              its power one of the shelf's, or DESIGNED (brawl-powers.js readPower: { kind, name?, beam?, stock?,
 *              strength?, speed?, size?, pierce? }, a kind made theirs). A brawl's own `roster` plays in its place,
 *              each seat the team's power
 *     villain  the pack's member the street ends on (HERO_VILLAINS: the mastermind unsaid), its power its own unless
 *              said or designed, its name the member's unless said
 *   heroAdvice(H)          → [lines]: a designed power far from what the street was measured with (advice, never refused)
 *   powerLabel(power)      → what a seat's power is called on the set-up's pick (its name and its kind)
 *   HERO_TEAM, HERO_VILLAINS, HERO_ARMY
 *   readHeroes(v)          → { team: [{ member | null, power, name?, brief?, look?, facets?, hero?, style }], villain: { member,
 *                          power, name } } checked (throws, teaching; a hero's words read as a fighter's are)
 *   heroFighters(H)        → the fight's roster words (versus-sheet.js fighterSpec) a member each: its sheet, its style
 *   heroVillain(H, seed)   → { name, power, mint } the villain as a character the hero door mints, on the brawler's body
 *   heroFront(H)           → the game's front when its world names none: attract, title, the end card, the roll
 *   HERO_CAMPAIGN          the streets a heroes brawl names none of: the city street, the works, the lair
 *   villainBoss(H)         → the boss a heroes street ends on (a wave's `boss`): the villain's fighter, its power its
 *                          every special and a play of it, in three stages (a novice, then harder, its power more often)
 */
export const HERO_TEAM = Object.freeze([
  Object.freeze({ member: 'hero', power: 'beam', style: 'all-rounder' }),
  Object.freeze({ member: 'rival', power: 'storm', style: 'zoner' }),
  Object.freeze({ member: 'sidekick', power: 'phase', style: 'rushdown' }),
  Object.freeze({ member: 'brute', power: 'might', style: 'grappler', name: 'The strongman', brief: 'mass before method, on the right side now' }),
]);
/** the pack's villains a heroes street may end on, and the power each throws */
export const HERO_VILLAINS = Object.freeze({ mastermind: 'nova', brute: 'might', rival: 'beam' });
/** the supervillain each of the pack's villains is (brawl/brawl-villains.js VILLAINS: its idiom, its acts, its henchmen) */
export const HERO_VILLAIN_KINDS = Object.freeze({ mastermind: 'mastermind', brute: 'juggernaut', rival: 'twins' });
export const HERO_ARMY = 'shadowClan';
const HERO_WORDS = ['team', 'villain'];
const MEMBER_STYLE = Object.freeze({ frontline: 'grappler', flanker: 'rushdown', ranged: 'zoner', controller: 'all-rounder' });
// a team member's words: who it is (the pack's member it is cast from, or the person's own: a sentence and the sheet's
// words, or a character already made) and its power (one of the shelf's, or designed: brawl-powers.js readPower)
const SHEET_WORDS = ['archetype', 'build', 'age', 'pole', 'role'];
const TEAM_WORDS = ['power', 'member', 'name', 'brief', 'style', 'hero', 'look', 'spec', ...SHEET_WORDS];
const VILLAIN_WORDS = ['member', 'kind', 'design', 'power', 'name', 'hero', 'look', 'spec'];
export function readHeroes(v, at = '.heroes') {
  if (v === undefined || v === false) return null;
  const H = v === true ? {} : v;
  if (!isObj(H)) throw fail(`${at} is true, or { team?, villain? }`);
  for (const k of Object.keys(H)) if (!HERO_WORDS.includes(k)) throw fail(`${at}.${k} is not a heroes word (${HERO_WORDS.join(', ')})`);
  if (H.team !== undefined && (!Array.isArray(H.team) || H.team.length < 1 || H.team.length > 4)) throw fail(`${at}.team is 1 to 4 heroes, each a power (${POWER_IDS.join(', ')}) or { name?, brief?, ${SHEET_WORDS.join('?, ')}?, member?, hero?, power?, style? }`);
  const team = (H.team ?? HERO_TEAM).map((t0, k) => {
    const t = typeof t0 === 'string' ? { power: t0 } : t0, here = `${at}.team[${k}]`;
    if (!isObj(t)) throw fail(`${here} is a power or { name?, brief?, ${SHEET_WORDS.join('?, ')}?, member?, hero?, power?, style? }`);
    for (const w of Object.keys(t)) if (!TEAM_WORDS.includes(w)) throw fail(`${here}.${w} is not a hero's word (${TEAM_WORDS.join(', ')})`);
    const seat = HERO_TEAM[k % HERO_TEAM.length];
    // (WHO: a character already made (hero: { ref }, its sheet its own); the person's own, said in a sentence and the
    // sheet's words (a brief and no member); else the pack's member at that seat, or the one named, its words over it)
    const said = SHEET_WORDS.filter((w) => t[w] !== undefined);
    if (t.hero !== undefined && (t.member !== undefined || t.brief !== undefined || t.look !== undefined || t.spec !== undefined || said.length)) throw fail(`${here}: a hero already made (hero) has its own sheet and look (change them with update_character): drop ${[...(t.member !== undefined ? ['member'] : []), ...(t.brief !== undefined ? ['brief'] : []), ...(t.look !== undefined ? ['look'] : []), ...(t.spec !== undefined ? ['spec'] : []), ...said].join(', ')}`);
    if (t.hero !== undefined && !(isObj(t.hero) && typeof t.hero.ref === 'string')) throw fail(`${here}.hero is { ref }: a character made with create_character`);
    // (its OWN WORDS, the hero door's (create_character's spec): laid over what its sheet rolled word by word, as
    // create_character lays a spec over a sheet; the door reads them when the game is designed (design_game))
    if (t.spec !== undefined && !isObj(t.spec)) throw fail(`${here}.spec is the hero door's words (create_character's spec: hair, face, outfit, palette, headgear …), laid over its sheet's`);
    const own = t.hero === undefined && t.member === undefined && t.brief !== undefined;
    const member = t.hero !== undefined || own ? null : t.member ?? seat.member;
    if (member) { try { castMember(member); } catch (e) { throw fail(`${here}.member: ${e.message.replace(/^comic-hero: /, '')}`); } }
    // (its power: its own, else the team's at that seat)
    const power = t.power ?? seat.power;
    try { readPower(power, 'power'); } catch (e) { throw fail(`${here}.${e.message.replace(/^brawl: /, '')}`); }
    const base = member && t.member === undefined ? seat : {};
    const name = t.name ?? base.name, brief = t.brief ?? base.brief;
    const role = t.role ?? (member ? castMember(member).facets.role : null);
    // (HOW IT LOOKS where the person said: its hair and what hangs loose on it, from its description and its `look`,
    // hero-look.js; the sheet rolls the rest)
    let look;
    try { look = heroLook(t.brief, t.look); } catch (e) { throw fail(`${here}.${e.message.replace(/^gameworld: /, '')}`); }
    const entry = { member, power, ...(name ? { name } : {}), ...(brief ? { brief } : {}), ...(look ? { look } : {}), ...(t.spec ? { spec: t.spec } : {}), ...(said.length ? { facets: Object.fromEntries(said.map((w) => [w, t[w]])) } : {}), ...(t.hero !== undefined ? { hero: t.hero } : {}), style: t.style ?? base.style ?? MEMBER_STYLE[role] ?? seat.style };
    // (its words read as a fighter's are, so a fault is said here and not when the run rolls it)
    try { fighterSpec(heroFighter(entry, k), k); } catch (e) { throw fail(`${here}: ${e.message.replace(/^versus: /, '')}`); }
    return entry;
  });
  // (THE VILLAIN: the pack's member, its power its own unless one is said or designed, its name the member's unless said)
  // (an object naming neither its member nor a hero made: the pack's mastermind, its kind and design the person's)
  const V = typeof H.villain === 'string' || H.villain === undefined ? { member: H.villain ?? 'mastermind' } : isObj(H.villain) && H.villain.member === undefined && H.villain.hero === undefined ? { ...H.villain, member: 'mastermind' } : H.villain;
  if (!isObj(V)) throw fail(`${at}.villain is one of ${Object.keys(HERO_VILLAINS).join(', ')}, or { member, power?, name? }`);
  for (const w of Object.keys(V)) if (!VILLAIN_WORDS.includes(w)) throw fail(`${at}.villain.${w} is not a villain's word (${VILLAIN_WORDS.join(', ')})`);
  // (a villain already made, create_character's: its own body and look; else the pack's member, the person's words over it)
  const made = V.hero !== undefined;
  if (made && !(isObj(V.hero) && typeof V.hero.ref === 'string')) throw fail(`${at}.villain.hero is { ref }: a character made with create_character`);
  if (made && ['member', 'look', 'spec'].some((w) => H.villain[w] !== undefined)) throw fail(`${at}.villain: a villain already made (hero) has its own look (change it with update_character): drop ${['member', 'look', 'spec'].filter((w) => H.villain[w] !== undefined).join(', ')}`);
  if (!made && !HERO_VILLAINS[V.member]) throw fail(`${at}.villain${typeof H.villain === 'object' ? '.member' : ''} is one of the pack's villains: ${Object.keys(HERO_VILLAINS).join(', ')}`);
  if (V.spec !== undefined && !isObj(V.spec)) throw fail(`${at}.villain.spec is the hero door's words (create_character's spec), laid over the villain's`);
  let vlook;
  try { vlook = readLook(V.look, 'look'); } catch (e) { throw fail(`${at}.villain.${e.message.replace(/^gameworld: /, '')}`); }
  // (its power: its own, else its design's, else its kind's where one is named, else its member's)
  const vpower = V.power ?? (isObj(V.design) ? V.design.power : undefined) ?? (typeof V.kind === 'string' && VILLAINS[V.kind] ? VILLAINS[V.kind].power : HERO_VILLAINS[made ? 'mastermind' : V.member]);
  try { readPower(vpower, 'power'); } catch (e) { throw fail(`${at}.villain.${e.message.replace(/^brawl: /, '')}`); }
  if (V.name !== undefined && !(typeof V.name === 'string' && V.name.trim() && V.name.length <= 40)) throw fail(`${at}.villain.name is a short name (at most 40 letters)`);
  // (WHAT KIND OF SUPERVILLAIN, brawl-villains.js: its member's unless said, the person's design over the kind's row, the
  // villain's power over both; read whole here, so a fault is said before anything is made)
  const kind = V.kind ?? HERO_VILLAIN_KINDS[made ? 'mastermind' : V.member] ?? 'mastermind';
  if (V.design !== undefined && (!isObj(V.design) || V.design.kind !== undefined)) throw fail(`${at}.villain.design is the villain's words over its kind's row (archetype, cpu, hp, summons, pair, stages, henchmen: gameworld-villains)`);
  try { readVillain({ kind, ...(V.design ?? {}), power: vpower }, 'villain'); } catch (e) { throw fail(`${at}.${e.message.replace(/^brawl: /, '')}`); }
  return { team, villain: { member: made ? null : V.member, kind, power: vpower, name: V.name ?? (isObj(V.design) && typeof V.design.name === 'string' ? V.design.name : made ? 'The villain' : castMember(V.member).name), ...(V.design ? { design: V.design } : {}), ...(made ? { hero: V.hero } : {}), ...(vlook ? { look: vlook } : {}), ...(V.spec ? { spec: V.spec } : {}) } };
}
/** One team member as the fight's roster words: a character already made, or rolled from a sheet (the member's facets
 * under the person's own words, its brief, its style). */
function heroFighter(t, k) {
  const id = `hero-${k + 1}`;
  if (t.hero) return { id, ...(t.name ? { name: t.name } : {}), hero: t.hero, style: t.style };
  const m = t.member ? castMember(t.member) : null;
  // (the person's words beside the member's facets, where the fighter's reader checks them and lays them over)
  return { id, name: t.name ?? m?.name ?? `Hero ${k + 1}`, ...(t.brief ?? m?.brief ? { brief: t.brief ?? m.brief } : {}), facets: { ...(m ? m.facets : {}) }, ...(t.facets ?? {}), style: t.style };
}
/** The fight's roster words for the team. */
export const heroFighters = (H) => H.team.map(heroFighter);
/** What a team member's power is called on the set-up's pick: its own name, else its kind. */
export const powerLabel = (power) => { const R = readPower(power); return R.name ? `${R.name} (${R.id})` : R.id; };
/** What a heroes brawl's designed powers are told (brawl-powers.js powerAdvice): a power far from the street's measure. */
export const heroAdvice = (H) => [...H.team.flatMap((t, k) => powerAdvice(t.power, t.name ?? (t.member ? castMember(t.member).name : `hero ${k + 1}`))), ...powerAdvice(H.villain.power, H.villain.name).map((l) => `${l} (against the heroes)`)];
/** The villain: the pack's member as a character, on the brawler's hulking body, out of the pack's own light. */
export function heroVillain(H, seed = 1) {
  // (one already made is used as made: no mint)
  if (H.villain.hero) return { name: H.villain.name, power: H.villain.power, hero: H.villain.hero };
  const O = memberOrders(H.villain.member, 'dcau-golden', { seed });
  const { geocube: _cube, gear: _gear, ...spec } = O.mint.args.spec;
  const pole = (typeof spec.cast === 'string' ? spec.cast : spec.cast?.pole) === 'female' ? 'female' : 'male';
  // (the person's look and words over the member's, on the brawler's body: hero-look.js, create_character's spec)
  const body = BRAWLER_BODY(pole, true), over = { ...lookSpec(H.villain.look ?? null, spec, body.head), ...(H.villain.spec ?? {}) };
  const own = Object.fromEntries(Object.entries({ ...spec, ...body, ...over }).filter(([, v]) => v !== null));
  return { name: H.villain.name, power: H.villain.power, mint: { kind: 'layered', via: 'hero', title: O.mint.args.title, spec: own } };
}
/**
 * A HEROES GAME'S FRONT (game/play-front.js), when its world names none: the arcade's attract screen, the title saying
 * who fights whom, the card once the villain falls on the last street, and a roll of the heroes and the villain. The
 * whole game, from the first screen to the end: its streets one after another between them.
 */
export function heroFront(H) {
  const names = H.team.map((t, k) => t.name ?? (t.member ? castMember(t.member).name : `Hero ${k + 1}`));
  return {
    press: true, tagline: `${names.join(', ')} against ${H.villain.name}`,
    end: { text: `${H.villain.name} is beaten, and the city is safe again.` },
    credits: { roll: [{ role: names.length > 1 ? 'The heroes' : 'The hero', names }, { role: 'The villain', names: [H.villain.name] }] },
  };
}
/** The boss a heroes street ends on, as the supervillain shelf lowers its kind (brawl-villains.js villainWave): its
 * fighter and power, its acts, its summons, its pair → { boss, crowd } (`crowd` the henchmen its acts call, each its act). */
export function villainBoss(H) {
  const { name, power, kind, design } = H.villain;
  return villainWave(readVillain({ kind: kind ?? 'mastermind', ...(design ?? {}), power }), { name });
}
/** A lieutenant who holds a heroes street on the way (brawl-villains.js LIEUTENANT_KINDS, in turn): its own row. */
export const lieutenantBoss = (k) => { const R = readVillain(LIEUTENANT_KINDS[k % LIEUTENANT_KINDS.length]); return villainWave(R, { name: R.name }); };
/** The waves a street is held by when it names none: a crowd a held screen, each a body more than the last, drawn from
 * how its crew fights (`types`: the crowd types its grunts are, in their order; a knife among thugs with none said), no
 * more than two of a wave shooting (the rest walk in as the street's own); the boss's screen its boss (a grappler on
 * the fight's easiest mind) with two beside it. */
export function defaultWaves(belt, types = null, boss = null) {
  const out = [], T = types?.length ? types : null;
  let k = 0;
  const wave = (n) => {
    if (!T) return [{ type: 'thug', n: n - Math.min(k, n - 1) }, ...(k && n > 1 ? [{ type: 'knife', n: Math.min(k, n - 1) }] : [])];
    const count = new Map();
    let shots = 0;
    for (let i = 0; i < n; i++) { let t = T[(i + k) % T.length]; if (SHOOTS(t) && ++shots > 2) t = 'thug'; count.set(t, (count.get(t) ?? 0) + 1); }
    return [...count].map(([type, m]) => ({ type, n: m }));
  };
  belt.screens.forEach((sc, screen) => {
    if (sc.boss) out.push({ screen, crowd: wave(2), boss: boss ?? { recipe: { ...solveFighter({ id: 'boss', archetype: 'grappler' }).recipe, archetype: 'grappler', name: 'The Boss' }, plays: ['chain', 'strong'], cpu: Object.keys(CPU_LEVELS)[0], hp: 400 } });
    else if (sc.gate) { out.push({ screen, crowd: wave(2 + k) }); k++; }
  });
  return out;
}
/**
 * A STREET'S SCENES when it names none (brawl/brawl-scenes.js): `arrive`, played as play starts (the street's name on
 * a card, who holds it under it, the camera brought back from the way on to where the player stands), and `leave`,
 * played once it is won (a card, the camera on to the way out). A street's own `scenes` are kept whole: these are a
 * starter, written to be read and changed. `scenes: false` on a street plays none.
 */
export const BRAWL_SCENES = Object.freeze({ start: 'arrive', end: 'leave' });
export function defaultScenes(belt, { name, holder } = {}) {
  const r1 = (v) => Math.round(v * 10) / 10, first = belt.screens[0], ahead = r1(Math.min(belt.length, first.to + 6)), home = r1(Math.min(first.to, 6)), last = belt.screens[belt.screens.length - 1];
  return {
    [BRAWL_SCENES.start]: [{ look: ahead }, { title: name ?? 'The street', ...(holder ? { sub: `held by ${holder}` } : {}), secs: 2 }, { pan: [ahead, home], secs: 1.6 }],
    [BRAWL_SCENES.end]: [{ title: `${name ?? 'The street'} is clear`, secs: 1.8 }, { pan: [r1(last.from + 4), r1(belt.length)], secs: 1.4 }],
  };
}
/**
 * A BRAWL'S TURN (game/turn.js; setup.js): what is asked before each street loads, when the world says no set-up of its
 * own. How hard it fights (the engine's tiers, asked once and held by the save), and WHO PLAYS, asked before every
 * street when the roster has more than one to choose from: the pick is the roster entry's id, and the street plays it
 * (brawl-street-read.js streetSession). A world's own `setup` is kept, the fighter pick added to it unless it asks one.
 * `playable`: [{ id, name, about? }] the roster's players, in order.
 */
export function brawlSetup(setup, playable = [], guns = []) {
  const own = isObj(setup) ? setup : null, picks = own?.picks ?? [];
  // (a run & gun's starting gun, asked where there is more than one to start with)
  const G = guns.map((g) => readGun(g)), armed = G.length > 1 && !picks.some((p) => p.id === 'gun')
    ? [{ id: 'gun', ask: 'Choose your gun', hint: 'What you start with; the rest lie in crates along the way.', from: { options: G.map((g) => ({ id: g.id, name: gunName(g), about: g.says, gun: g.id })) } }] : [];
  const who = playable.length > 1 && !picks.some((p) => p.id === 'fighter')
    ? [{ id: 'fighter', ask: 'Choose your fighter', hint: 'Asked before every street.', from: { options: playable.map((f) => ({ id: f.id, name: f.name, ...(f.about ? { about: f.about } : {}) })) } }] : [];
  return { ...(own ?? { difficulty: true }), ...(picks.length || who.length || armed.length ? { picks: [...picks, ...who, ...armed] } : {}) };
}
/** What a street has standing on it to be broken when it names none (brawl-things.js THINGS.box, drawn as skandart's
 * vessels): two on each held screen, toward its far side, a barrel, a crate and a steel drum in turn; each holds
 * something to eat, a roast chicken, the boss's screen a joint of meat (its first at the screen's door). How much, and
 * how many stand in a wave, are measured against the fight laws (brawl/brawl-measure.js). */
export function defaultThings(belt, boxes = null) {
  const out = [], BOX = boxes?.length ? boxes : ['barrel', 'crate', 'drum'], far = belt.depth[1] - 0.7, r2 = (v) => Math.round(v * 100) / 100;
  let k = 0;
  belt.screens.forEach((sc) => {
    if (!sc.gate && !sc.boss) return;
    // (the boss's first stands at its screen's door: what it holds is taken before the boss comes in)
    for (const f of sc.boss ? [0.06, 0.72] : [0.3, 0.72]) { out.push({ kind: 'box', what: BOX[k % BOX.length], at: r2(sc.from + f * sc.length), n: r2(far - (k % 2) * 0.5), holds: { kind: 'food', what: sc.boss ? 'meat' : 'chicken' } }); k++; }
  });
  return out;
}
// the brawler's body by pole: the anime frame's muscular bodies (the base pair, the hulking pair for a heavy) in their
// muscular form, under the western head
const BRAWLER_BODY = (pole, heavy) => ({ head: 'landmark', animeBody: (heavy ? { male: 'armstrong', female: 'kale' } : { male: 'toji', female: 'mizuki' })[pole], muscleShirt: { definition: 1 } });
/** A BRAWLER'S BODY over its sheet's person (the hero door's words): the anime frame's muscular bodies (anime-bodies.js:
 * the base pair, the hulking pair for a heavy) in their muscular form (the muscle shirt, every muscle drawn), under the
 * WESTERN head (the landmark head: styled, never the anime head and never the realistic one). `created` is the sheet's
 * own create order (egocube/kind.js egocubeCreate); null for one that is not a person. A sheet rolled in the anime
 * tradition keeps the anime head (an anime brawl's: the western head refuses that head's hair, face and expression).
 * `look` a designed hero's (hero-look.js), laid over the sheet's words in that head's; `spec` its own words, the hero
 * door's (create_character's spec), over all of it. */
export function brawlBody(created, heavy = false, look = null, spec = null) {
  if (created?.create?.as !== 'hero') return null;
  const base = created.create.spec ?? {}, pole = (typeof base.cast === 'string' ? base.cast : base.cast?.pole) === 'female' ? 'female' : 'male';
  // (a sheet rolled in the ANIME tradition (an anime brawl's `register`) keeps the anime head: its hair, its face and its
  // expression are that head's words, which the western head refuses, and the brawler's bodies are the anime frame's own)
  const body = base.head === 'anime' ? { ...BRAWLER_BODY(pole, heavy), head: 'anime' } : BRAWLER_BODY(pole, heavy);
  // (a designed hero's LOOK where the person said it: its hair, its colour, a cape or a gown, over the sheet's: hero-look.js)
  // (and its own words, the hero door's: create_character's spec over the sheet's, word by word; null leaves one off)
  return look || spec ? { ...body, ...(look ? lookSpec(look, base, spec?.head ?? body.head) : {}), ...(spec ?? {}) } : body;
}
/**
 * HOW A MAP IS PLAYED, laid (brawl/brawl-play.js, the play types): the street's words for its play, and what holds it
 * and stands on it when it names neither. A brawl: a crowd a held screen, breakables with food. A run & gun (`play:
 * 'gun'`): its guns to start from (QUICK_GUNS unless said), shooters on every screen, cover (the dress's own, a
 * screen at a time: brawl-dress.js dressCover) and gun crates. → the words a street takes (`waves`, `things`, and a run & gun's `play`, `guns`, `grenades`).
 */
export const QUICK_GUNS = Object.freeze(['machine-gun', 'spread', 'flame']);
export function streetPlay(play, belt, { waves, things, types = null, setting = null, dress = null, guns, grenades, boss = null } = {}) {
  const boxes = setting ? DRESS_SETTINGS[setting].boxes : null;
  if ((play ?? 'brawl') !== 'gun') return { waves: waves ?? defaultWaves(belt, types, boss), things: things ?? defaultThings(belt, boxes) };
  return { play: 'gun', guns: guns ?? QUICK_GUNS.slice(), ...(grenades !== undefined ? { grenades } : {}), waves: waves ?? playWaves('gun', belt, types), things: things ?? playThings('gun', belt, { boxes, cover: dress ? dressCover(dress, belt) : setting ? settingCover(setting) : null }) };
}
/** what a street written at its design lays on a place of its own (brawl-cast.js streetLevel `ground`): its play's
 * things and the starter's scenes */
export const STREET_LAY = Object.freeze({ layThings: (play, belt, dress) => streetPlay(play, belt, { waves: [], dress, setting: dress?.setting ?? null }).things, layScenes: (belt, name) => defaultScenes(belt, { name: name ?? undefined }) });
/** a flow whose level steps call a street's scenes (arrive as play starts, leave once it is won), where none is said */
export const withStreetScenes = (flow) => ({ ...flow, steps: Object.fromEntries(Object.entries(flow.steps).map(([k, st]) => [k, st.kind === 'level' ? { ...st, ...(st.start ? {} : { start: { scene: BRAWL_SCENES.start, once: false } }), ...(st.end ? {} : { end: { scene: BRAWL_SCENES.end, when: 'won' } }) } : st])) });
/** the guns a game's set-up asks from: the first run & gun street's (none: no street is one) */
export const brawlGuns = (streets) => streets.map((s) => s.manifest.brawl.street).find((st) => st.play === 'gun')?.guns ?? [];
/** A brawl's streets as stage recipes (each a level the brawl is fought down): → [{ id, name, manifest }]. Each carries
 * the hosted level's contract, so the play shell runs them one after another. */
/** a card's army and entrances laid on a street's waves (each one a wave names `army` strong, eight of a kind and twelve
 * a stop at most; each stop's crowd coming in the card's way in turn), as a level's street lays them (brawl-cast.js) */
export function tunedWaves(waves, card) {
  if (!card.army && !card.entrances) return waves;
  return waves.map((w, k) => {
    let room = 12;
    const how = card.entrances ? card.entrances[k % card.entrances.length] : 'walk';
    return { ...w, crowd: w.crowd.map((c) => { const n = card.army ? Math.max(1, Math.min(8, c.n * card.army, room)) : c.n; room -= n; return { ...c, n, ...(c.entrance || how === 'walk' ? {} : { entrance: how }) }; }) };
  });
}
export function brawlStreets(Q, { title, roster, cast, types, colour, holder } = {}) {
  // (a heroes brawl: its streets tuned as the heroes card says, a campaign of them unless it names its own; the army's
  // boss at the end of each on the way, the villain at the end of the last, the army a body stronger there)
  const H = readHeroes(Q.heroes), card0 = H ? tuningOf('heroes') : null, list = Q.streets ?? (H ? HERO_CAMPAIGN : [STARTER_STREET]);
  const { villain: villainCast, ...cast0 } = cast ?? {};
  return list.map(({ id, name, level, waves, things, scenes, play, guns, grenades }, i) => {
    // (the villain at the end of the last street, a LIEUTENANT at the end of each street on the way; each a boss and the
    // henchmen its acts call in)
    const last = i === list.length - 1, foe = H ? (last ? villainBoss(H) : lieutenantBoss(i)) : null, boss = foe?.boss ?? null;
    const card = card0 && last && list.length > 1 && card0.army ? { ...card0, army: card0.army + 1 } : card0;
    const drawn = cast ? { ...cast0, ...(H && last && villainCast ? { boss: villainCast } : {}) } : null;
    const holds = H && last ? H.villain.name : holder;
    // (a town street's dress wears the crew's colour, unless the street says its own)
    const L0 = level ?? STARTER_STREET.level, L = colour && (L0.kind === 'town' || (L0.kind === 'stage' && (isObj(L0.dress) || (L0.dress === undefined && brawlLevel(L0).brawl.dress)))) && L0.dress !== false && !L0.dress?.colour ? { ...L0, dress: { ...(isObj(L0.dress) ? L0.dress : {}), colour } } : L0, t = `${title ?? 'brawl'} · ${name ?? id}`, reg = Q.register ? { register: Q.register } : {};
    const B0 = brawlLevel(L, { title: t }).brawl, belt = B0.belt;
    const laid = streetPlay(play ?? Q.play, belt, { waves, things, types, setting: B0.dress?.setting ?? null, dress: B0.dress ?? null, guns, grenades, boss });
    const tuned = card && !waves ? tunedWaves(laid.waves, card) : laid.waves;
    const held = foe?.crowd.length && !waves ? tuned.map((w) => (w.boss ? { ...w, crowd: [...w.crowd, ...foe.crowd] } : w)) : tuned;
    const street = { players: [0], ...laid, waves: held, ...(card ? { tuning: 'heroes' } : {}), ...(scenes === false ? {} : { scenes: scenes ?? defaultScenes(belt, { name: name ?? id, holder: holds }) }), ...(roster ? { roster } : {}), ...(drawn ? { cast: drawn } : {}) };
    readStreet(street, belt, `streets.${id}`);
    const contract = { levelRef: 'street', consumes: [], produces: { results: ['success', 'fail'], events: [] }, presets: { default: {} }, complete: false };
    return { id, name: name ?? id, manifest: { ...brawlLevel(L, { title: t, ...reg, street }), game: contract } };
  });
}
function readBrawlStreets(Q) {
  for (const k of Object.keys(Q)) if (!STREETS_KEYS.includes(k)) throw fail(`.${k}: a brawl takes ${STREETS_KEYS.join(', ')} (its players are its roster, its levels its streets)`);
  if (Q.camera !== undefined && Q.camera !== 'side') throw fail('.brawl is seen from the side (camera side)');
  if (Q.register !== undefined && !FIGHT_REGISTERS.includes(Q.register)) throw fail(`.register is the game's one look: ${FIGHT_REGISTERS.join(' (cel) | ')} (lit)`);
  // (its roster is the fight's, read as the fight reads it)
  if (Q.roster !== undefined) readFight({ goal: 'fight', roster: Q.roster });
  readCrowd(Q.crowd);
  if (Q.play !== undefined && !PLAY_IDS.includes(Q.play)) throw fail(`.play is how its streets are played: ${PLAY_IDS.join(' | ')}`);
  // (its heroes: a team of the comic pack's, each with a power; fought hand to hand, never with guns)
  if (readHeroes(Q.heroes) && Q.play === 'gun') throw fail('.heroes fight with their powers and their hands: a heroes brawl is not played with guns (play)');
  if (Q.streets !== undefined) {
    if (!Array.isArray(Q.streets) || Q.streets.length < 1 || Q.streets.length > 8) throw fail('.streets is 1 to 8 streets { id, name?, level?: { kind, … }, waves?: [{ screen, crowd: [{ type, n }], boss? }] }');
    const ids = new Set();
    Q.streets.forEach((s, i) => {
      if (!isObj(s) || typeof s.id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(s.id)) throw fail(`.streets[${i}] needs an id (a short lower-case name)`);
      if (ids.has(s.id)) throw fail(`.streets[${i}].id '${s.id}' is taken`);
      ids.add(s.id);
      for (const k of Object.keys(s)) if (!['id', 'name', 'level', 'waves', 'things', 'scenes', 'play', 'guns', 'grenades'].includes(k)) throw fail(`.streets[${i}].${k} is not a street's word (id, name, level, waves, things, scenes, play, guns, grenades)`);
      if (s.play !== undefined && !PLAY_IDS.includes(s.play)) throw fail(`.streets[${i}].play is ${PLAY_IDS.join(' | ')}`);
      if (s.level !== undefined) { try { readBrawlLevel(s.level); } catch (e) { throw fail(`.streets[${i}].level: ${e.message.replace(/^brawl: /, '')}`); } }
    });
  }
  try { brawlStreets(Q); } catch (e) { throw fail(`.${e.message.replace(/^brawl: /, '')}`); }
}
// ONE GOAL, TWO WAYS TO WRITE IT. A brawl written by its STREETS (`streets`, `crowd`, `play`: each street a level on
// a place of its own, its crowd a crew, the starter's waves and things) is read and made as above; one written at the
// street's DESIGN (`street`, `waves`, `lives`, `players`, `armed`, `guns`, and the `rungun` goal: its stops and its boss,
// its crowd the world's own cast by role) is read and made as below. Both are played on the one street (brawl/). A
// brawl that says none of these words is the starter's: the dressed town street, a crew of the comic pack's.
const DOOR_WORDS = ['street', 'waves', 'lives', 'players', 'armed', 'guns'];
/** is this brawl written at the street's design (and made from the world's cast), not by its streets? `foes`: does
 * its world keep a bestiary */
export const brawlByDesign = (Q, foes = false) => isObj(Q) && (Q.goal === 'brawl' || Q.goal === 'rungun') && Q.streets === undefined && Q.crowd === undefined && Q.play === undefined && (foes || DOOR_WORDS.some((k) => Q[k] !== undefined));
/** a brawl's words as its streets take them: a `rungun` that says nothing more is the starter's, played with guns */
export const brawlAsStreets = (Q) => (Q.goal === 'rungun' ? { ...Q, goal: 'brawl', play: 'gun' } : Q);
function readBrawl(Q) { if (brawlByDesign(Q)) readBrawlDoor(Q); else readBrawlStreets(brawlAsStreets(Q)); }
// what a brawl takes (a beat-em-up and a run & gun are one structure, brawl/: a street, the crowd in waves, one to four
// players on one screen; what differs is the action and the hitting: blows lined up across the street, or rounds that
// fly). Its own simulation: no hero, trail, building, ride or run
const BRAWL_KEYS = ['goal', 'players', 'roster', 'street', 'waves', 'lives', 'register', 'armed', 'guns', 'theme', 'screen'];
/** a brawl's numbers: the falls its players may take between them, and its street's one open screen (m) */
export const BRAWL = Object.freeze({ lives: 3, street: 24, kit: 'island-plaza' });
/** the waves a beat-em-up meets unless it says: the street's own, then quicker and armed, then a big one among them */
export const BRAWL_WAVES = Object.freeze([
  { name: 'on the corner', crowd: [{ type: 'thug', n: 2 }], formation: 'line', pattern: 'tokens' },
  { name: 'surrounded', crowd: [{ type: 'thug', n: 3 }, { type: 'knife', n: 1 }], formation: 'surround', pattern: 'tokens' },
  { name: 'they run at you', crowd: [{ type: 'charger', n: 2 }, { type: 'jumper', n: 2 }], formation: 'pincer', pattern: 'tokens' },
  { name: 'the big one', crowd: [{ type: 'heavy', n: 1 }, { type: 'thug', n: 3 }], formation: 'surround', pattern: 'tokens' },
].map((w) => Object.freeze(w)));
/** the waves a run & gun meets unless it says: the first of the range's sampler (brawl-waves.js RANGE_WAVES) */
export const RUNGUN_WAVES = Object.freeze(RANGE_WAVES.slice(0, 4));
function readBrawlDoor(Q) {
  const gun = Q.goal === 'rungun';
  for (const k of Object.keys(Q)) if (!BRAWL_KEYS.includes(k)) throw fail(`.${k}: a ${Q.goal} takes ${BRAWL_KEYS.join(', ')} (its bodies are its own: no hero, trail or ride)`);
  if (Q.players !== undefined && !(Number.isInteger(Q.players) && Q.players >= 1 && Q.players <= 4)) throw fail('.players is 1 to 4, on one screen');
  if (Q.lives !== undefined && !(Number.isInteger(Q.lives) && Q.lives >= 1 && Q.lives <= 9)) throw fail('.lives is the falls the players may take between them, 1 to 9');
  if (Q.register !== undefined && !FIGHT_REGISTERS.includes(Q.register)) throw fail(`.register is the game's one look: ${FIGHT_REGISTERS.join(' | ')}`);
  if (Q.armed !== undefined && (gun || typeof Q.armed !== 'boolean')) throw fail('.armed is a beat-em-up\'s: true, every hero its own weapon the whole game');
  if (Q.guns !== undefined) {
    if (!gun) throw fail('.guns belongs to the rungun goal (a beat-em-up fights hand to hand; `armed` gives its heroes blades)');
    if (!Array.isArray(Q.guns) || !Q.guns.length || Q.guns.length > 6) throw fail('.guns is a list of 1 to 6 guns, the first held (a name or dials over one)');
    Q.guns.forEach((g, k) => { try { readGun(g, `guns[${k}]`); } catch (e) { throw fail(`.${e.message.replace(/^brawl: /, '')}`); } });
  }
  // (its waves: the game's own cast by role or foe id, gameworld/brawl-cast.js, read against the world's bestiary where
  // the level is laid; or the street's stock bodies by type, the harness's)
  if (Q.waves !== undefined && !castWaves(Q.waves)) { try { readRangeWaves(Q.waves); } catch (e) { throw fail(`.waves: ${e.message.replace(/^brawl: /, '')}`); } }
  // (its street, the level design's page: brawl-cast.js; its stops' waves read against the bestiary where it is laid)
  if (Q.street !== undefined) { if (Q.waves !== undefined) throw fail('.street lays its own waves, a stop each: no `waves` beside it'); try { readStreetDesign(Q.street); } catch (e) { throw fail(e.message.replace(/^gameworld: brawl/, '')); } }
  // (its heroes: the fight's roster, every one a character; as many at least as play)
  if (Q.roster !== undefined) {
    if (!Array.isArray(Q.roster) || !Q.roster.length || Q.roster.length > 4) throw fail('.roster is 1 to 4 heroes, each a character as a fight\'s fighter is (an archetype word, a brief, { brief?, facets?, … } or { hero: { ref } })');
    if (Q.roster.length < (Q.players ?? 1)) throw fail('.roster holds a hero for every player');
    try { brawlHeroes(Q, 1); } catch (e) { throw fail(`.roster: ${e.message.replace(/^versus: /, '')}`); }
  }
}
/** are these waves written from the game's cast (by role or foe id), not by the street's stock types? */
export const castWaves = (waves) => Array.isArray(waves) && waves.length > 0 && waves.every((w) => isObj(w) && !Array.isArray(w.crowd));
/** the street a brawl is fought down when its world keeps a bestiary and says none: three stops that build, a boss last.
 * A first street's boss fights as a novice: one player on the basic game beats it with falls to spare (measured by the
 * scripted player, brawl/brawl-playthrough.js; at the sim's own `regular` that player loses at the boss) */
// (its boss at 800 of a fighter's 1000: one basic player wins with falls to spare, and stays winning when the fighters'
// moves are retuned; at full health the street was won or lost on a tenth of a guard's shin)
export const BRAWL_STREET = Object.freeze({ stops: [{ wave: { grunt: 2 } }, { wave: { grunt: 3, shooter: 1 } }, { wave: { elite: 1, grunt: 3 } }], boss: Object.freeze({ foe: 'boss', cpu: 'novice', hp: 800 }) });
/** the waves a brawl meets when its world keeps a bestiary and says none: its cast by role, a boss last */
export const BRAWL_ROLE_WAVES = Object.freeze([{ grunt: 2 }, { grunt: 3, shooter: 1 }, { elite: 1, grunt: 2 }, { boss: 1, grunt: 2 }].map((w) => Object.freeze(w)));
/** A brawl's heroes: the fight's fighters (fightFighters: each a sheet the run makes into a character, or one already
 * made), one for each player unless its roster says. */
export const brawlHeroes = (Q, seed = 1) => fightFighters({ roster: Q.roster ?? defaultFighters(seed).slice(0, Q.players ?? 1) }, seed);
/** A brawl's level: its street as a world carrying the brawl and the game contract a hosted level speaks. One open
 * screen of a stage street (brawl-levels.js: the open-air plaza kit, one long room, its fronts the far side); the room is the practice room's (brawl-practice.js) with the game on it (`stakes`): its
 * waves do not loop, won at the last, lost at the last fall allowed. */
export function brawlArenas(Q, { title, roster, cast } = {}) {
  // (`cast`: the waves cast from the world's bestiary and how many of the roster are played, the run's: brawl-cast.js)
  const gun = Q.goal === 'rungun', waves = cast?.waves ?? Q.waves ?? (gun ? RUNGUN_WAVES : BRAWL_WAVES);
  const players = Array.from({ length: Q.players ?? 1 }, (_, i) => i);
  // (a STREET, cast.street: its screens the belt's, its waves at their gates and its boss; else one open screen and a
  // wave set, the harness's)
  const street = cast?.street ?? null;
  const room = street
    ? { street: { waves: street.waves }, ...(gun ? { range: { ...(Q.guns ? { guns: Q.guns } : {}) } } : {}) }
    : gun ? { range: { ...(Q.guns ? { guns: Q.guns } : {}), waves, loop: false } } : { waves, loop: false };
  const practice = { ...(roster ? { roster } : {}), ...(cast?.playable ? { playable: cast.playable } : {}), players, dummies: [], stakes: Q.lives ?? BRAWL.lives, ...room };
  const m = brawlLevel({ kind: 'stage', kit: BRAWL.kit, screens: street ? street.screens : [{ length: BRAWL.street }] }, { ...(title ? { title } : {}), ...(Q.register ? { register: Q.register } : {}), ...(Q.armed ? { armed: true } : {}), practice });
  const contract = { levelRef: 'street', consumes: [], produces: { results: ['success', 'fail'], events: [] }, presets: { default: {} }, complete: { text: 'the street' } };
  return [{ id: 'street', name: m.title ?? title ?? 'The street', manifest: { ...m, game: contract } }];
}

// what a fight takes (a versus game is its own simulation: no hero, trail, building, ride or run)
const FIGHT_KEYS = ['goal', 'house', 'roster', 'arenas', 'rounds', 'timer', 'rules', 'strikes', 'register', 'theme', 'camera', 'screen'];
/** how a fight's fighters strike (`strikes`): 'own', a boxer's own punches solved on its rig (versus-hero.js; stamped at
 * mint on a fight made now; every other fighter its style's or tradition's keyed moves), or 'tradition', the fight's
 * keyed moves for all (a fight minted before carries none, and strikes so) */
export const FIGHT_STRIKES = Object.freeze(['own', 'tradition']);
function readFight(Q) {
  for (const k of Object.keys(Q)) {
    if (k === 'stages') throw fail('.stages: a fight is fought on its arenas (name them as arenas)');
    if (!FIGHT_KEYS.includes(k)) throw fail(`.${k}: a fight takes ${FIGHT_KEYS.join(', ')} (its fighters are its roster)`);
  }
  if (Q.camera !== undefined && Q.camera !== 'side') throw fail('.fight is seen from the side (camera side)');
  if (Q.house !== undefined && !FIGHT_HOUSE_IDS.includes(Q.house)) throw fail(`.house is a fight's house game, its name, look, arenas and bodies laid under the fight's own words: ${FIGHT_HOUSE_IDS.join(' | ')}`);
  if (Q.strikes !== undefined && !FIGHT_STRIKES.includes(Q.strikes)) throw fail(".strikes is 'own' (a boxer throws its own punches, solved on its rig) or 'tradition' (the fight's keyed moves for all)");
  if (Q.register !== undefined && !FIGHT_REGISTERS.includes(Q.register)) throw fail(`.register is the game's one look: ${FIGHT_REGISTERS.join(' (cel) | ')} (lit), its fighters drawn in it and lit by one light`);
  if (Q.roster !== undefined) {
    if (!Array.isArray(Q.roster) || Q.roster.length < 1 || Q.roster.length > 12) throw fail('.roster is 1 to 12 fighters, each a character: an archetype word, a brief in words, { brief?, facets?, seed?, archetype?, role?, build?, age?, … }, or { hero: { ref } }');
    const ids = new Set();
    Q.roster.forEach((r, i) => {
      let spec;
      try { spec = fighterSpec(r, i); } catch (e) { throw fail(`.roster[${i}]: ${e.message.replace(/^versus: /, '')}`); }
      if (ids.has(spec.id)) throw fail(`.roster[${i}].id '${spec.id}' is taken`);
      ids.add(spec.id);
      // the fight's own words over the sheet compile as they would on any fighter
      const { style, ...over } = spec.over;
      try { compileFighter(solveFighter({ id: spec.id, archetype: style, ...over }).recipe); } catch (e) { throw fail(`.roster[${i}]: ${e.message.replace(/^versus: /, '')}`); }
    });
  }
  if (Q.arenas === false) throw fail('.arenas: a fight is fought on its arenas (name them, or leave them out for a plaza and a nave)');
  if (Q.arenas !== undefined && Q.arenas !== false) {
    if (!Array.isArray(Q.arenas) || Q.arenas.length < 1 || Q.arenas.length > 8) throw fail('.arenas is 1 to 8 arenas { id, name?, kit?, look?, width?, depth?, height?, crowd?, set? } or { id, name?, level: { kind, … } }, or false for flat stages');
    const ids = new Set();
    Q.arenas.forEach((a, i) => {
      if (!isObj(a) || typeof a.id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(a.id)) throw fail(`.arenas[${i}] needs an id (a short lower-case name)`);
      if (ids.has(a.id)) throw fail(`.arenas[${i}].id '${a.id}' is taken`);
      ids.add(a.id);
      const { id: _id, name: _n, ...words } = a;
      // (an arena names a LEVEL, versus/versus-levels.js: any kind a fight can be laid on; else its words are a stage's)
      if (words.level !== undefined) {
        const extra = Object.keys(words).filter((k) => k !== 'level');
        if (extra.length) throw fail(`.arenas[${i}]: ${extra.join(', ')} beside level: an arena that names a level says the rest in it`);
        try { readFightLevel(words.level, 'level'); } catch (e) { throw fail(`.arenas[${i}].${e.message.replace(/^versus: /, '')}`); }
      } else {
        try { readArena(words); } catch (e) { throw fail(`.arenas[${i}]: ${e.message.replace(/^versus: /, '')}`); }
      }
    });
  }
  if (Q.rounds !== undefined && !(Number.isInteger(Q.rounds) && Q.rounds >= 1 && Q.rounds <= 3)) throw fail('.rounds is how many rounds win the match, 1 to 3');
  if (Q.timer !== undefined && !(Number.isInteger(Q.timer) && Q.timer >= 30 && Q.timer <= 99)) throw fail('.timer is a round\'s seconds, 30 to 99');
  if (Q.rules !== undefined) {
    try { readRules(Q.rules); } catch (e) { throw fail(`.rules: ${e.message.replace(/^versus: /, '')}`); }
  }
}

// a fight's arenas when it names none: an open-air plaza and a nave; a fight whose fighters strike as they were made (its
// `strikes: 'own'`, stamped at mint) opens in the RING first, the set that shows them as they were made (versus-arena.js)
export const FIGHT_ARENAS = Object.freeze([{ id: 'plaza', name: 'Plaza', kit: 'island-plaza' }, { id: 'nave', name: 'Nave', kit: 'gothic-nave' }]);
export const RING_ARENA = Object.freeze({ id: 'ring', name: 'Ring', set: 'ring' });
// a fight made now is fought on the TRAINING GROUND (versus-levels.js, the greybox preset: a ruled floor and wall, the
// camera near), stamped at mint when the operator names no arenas: a fight minted before carries none and keeps its own
export const TRAINING_ARENA = Object.freeze({ id: 'training', name: 'Training ground', level: Object.freeze({ kind: 'greybox', preset: 'training' }) });
const isLab = (level) => !!level && level.kind === 'greybox' && level.preset === 'training';
const defaultArenas = (Q) => (Q.strikes === 'own' ? [RING_ARENA, ...FIGHT_ARENAS] : FIGHT_ARENAS);

/** A fight's arenas as stage recipes (each a level the fight runs on): → [{ id, name, manifest }]; none with arenas: false. */
export function fightArenas(Q, { title, roster } = {}) {
  const rules = fightRules(Q);
  return (Q.arenas ?? defaultArenas(Q)).map(({ id, name, ...words }) => ({
    id, name: name ?? id,
    // (the training ground is the game's LAB: training mode is fought there, whatever stage is picked)
    ...(isLab(words.level) ? { lab: true } : {}),
    // (each arena a fight level: the one it names, else a stage of its words, the arena as it always was; every one in
    // the game's register)
    manifest: fightLevel(words.level ?? { kind: 'stage', ...words }, { title: `${title ?? 'versus'} · ${name ?? id}`, ...(roster ? { roster } : {}), ...(rules ? { rules } : {}), ...(Q.register ? { register: Q.register } : {}), ...(Q.house !== undefined ? { fair: true } : {}) }),
  }));
}

/** A fight's fighters (versus-sheet.js fighterSpec): each a sheet to make into a character, or a character already
 * made; the default four sheets when the roster names none. */
export const fightFighters = (Q, seed = 1) => (Q.roster ?? defaultFighters(seed)).map((e, k) => fighterSpec(e, k, seed));
// the fight's rules: the full block (versus-core readRules: systems and the sim's dials), rounds and timer over it
const fightRules = (Q) => (Q.rounds || Q.timer || Q.rules ? { ...(Q.rules ?? {}), ...(Q.rounds ? { rounds: Q.rounds } : {}), ...(Q.timer ? { timer: Q.timer } : {}) } : null);

/** A fight's game: the versus manifest the play route serves (versus/versus-page.js); `roster` its characters, `arenas`
 * its levels' refs. */
export function quickVersus(Q, { title, theme, arenas, roster, front } = {}) {
  return {
    kind: 'game', engine: 'versus', title,
    // (a house game's id, warriors-road.js: its page draws in the house's skin and says its words)
    ...(Q.house !== undefined ? { house: Q.house } : {}),
    ...(roster ? { roster } : {}),
    ...(arenas && arenas.length ? { arenas } : {}),
    ...(fightRules(Q) ? { rules: fightRules(Q) } : {}),
    ...(theme ? { theme } : {}),
    // (its credits, gameworld/credits.js creditedFront: the roll its title shows and an export writes beside it)
    ...(front && front.credits ? { front: { credits: front.credits } } : {}),
  };
}

/** A quick game's gameworld: the creator's own settings (id, name, seed, style …) kept, one level written. */
export function quickWorld({ quick: asked0, id, name: named0, seed, style, ...rest } = {}) {
  // a fight's HOUSE game (warriors-road.js: Warrior's Road II): its register and its arenas laid under the fight's own
  // words, and its name the game's unless the world names its own
  const housed = isObj(asked0) && asked0.goal === 'fight' && asked0.house !== undefined && FIGHT_HOUSE_IDS.includes(asked0.house);
  let asked = asked0;
  if (housed) { try { asked = houseQuick(asked0); } catch (e) { throw fail(e.message); } }
  const name = named0 ?? (housed ? houseOf(asked0.house).name : undefined);
  // a vehicle word is read through the vehicle registry first (vehicle-registry/doors.js): a word it names is written as
  // its key in the table this door reads (`ride: 'sedan'` is stored as `ride: 'car'`), so the recipe is the legacy key's
  const read = quickVehicleWords(asked).quick;
  // a ride is drawn at the tier the game reads (vehicle-registry/tier.js), stamped here at mint when it is not the
  // stylised default: a world minted before carries none and drives what it always drove
  const tier = isObj(read) && read.ride !== undefined && read.tier === undefined ? stampedTier({ quick: read, style, juice: rest.juice, characters: rest.characters }) : null;
  const tiered = tier ? { ...read, tier } : read;
  readQuick(tiered);
  // a field vehicle is painted in its setting's camo (car-designer/livery-cut.js: a jungle's tiger stripe, a desert's
  // sand), stamped here at mint when the operator names none: a world minted before carries none and stays olive
  const camo = isObj(tiered) && tiered.ride !== undefined ? settingLivery(tiered, { style }) : null;
  // a fight's boxers throw their own strikes (versus-hero.js), stamped here at mint when the operator names none: a fight
  // minted before carries none and strikes with the fight's keyed moves
  // and its one look (its register: anime drawn cel, western lit), its setting's drawing tradition, western when it names
  // none: a fight minted before carries none and draws each body as it always did
  const fight = isObj(tiered) && tiered.goal === 'fight';
  const register = fight && tiered.register === undefined ? (settingOfGame({ style, characters: rest.characters }, tiered).tradition ?? 'western') : null;
  // (a BRAWL's one look is the western, lit, unless it names another: its bodies are the muscular ones under the western
  // head, quick.js brawlBody, never the anime head's)
  const brawl = isObj(tiered) && (tiered.goal === 'brawl' || tiered.goal === 'rungun') && !brawlByDesign(tiered, !!(rest.foes && Object.keys(rest.foes).length)) && tiered.register === undefined ? { ...tiered, register: 'western' } : null;
  const struck = fight ? { ...tiered, ...(tiered.strikes === undefined ? { strikes: 'own' } : {}), ...(tiered.arenas === undefined ? { arenas: [{ ...TRAINING_ARENA, level: { ...TRAINING_ARENA.level } }] } : (register || tiered.house !== undefined) && Array.isArray(tiered.arenas) && !tiered.arenas.some((a) => isLab(a?.level)) ? { arenas: [...tiered.arenas, { ...TRAINING_ARENA, level: { ...TRAINING_ARENA.level } }] } : {}), ...(register ? { register } : {}) } : brawl ?? tiered;
  const given = camo ? { ...struck, livery: camo } : struck;
  // the camera is the world's setting, not the goal's: it moves up to the world, where both run paths read it
  // (and the screen it is made for, beside it: game/screen.js)
  // (a BRAWL is read from the side: made for a wide screen unless it or its world says another, never the upright
  // phone a new game is for, game/screen.js NEW_GAME_SCREEN)
  const { camera: named, moves, screen: screenSaid, xr: xrNamed, ...quick } = given;
  const screen = screenSaid ?? ((given.goal === 'brawl' || given.goal === 'rungun') && rest.screen === undefined ? 'screen' : undefined);
  // a shooter aims: without a camera named, from the eye
  // a work shift is high concept: the work is what is shown, so it is seen from overhead and worked by a mascot (unless
  // the creator names a camera, a hero, or no hero)
  const shift = quick.goal === 'work' && quick.hero !== false;
  if (quick.gaps && quick.hero === undefined) quick.hero = { mascot: true };
  if (quick.goal === 'work' && quick.hero === undefined) quick.hero = { mascot: true };
  // a party round is played by the seats' heroes, seen from overhead (the hero the producer's, unless the creator names one)
  if (quick.goal === 'mash' && quick.hero === undefined) quick.hero = {};
  // (a couch deathmatch's seats are bodies: each player's a hero, seen out of its own eyes on a split screen)
  if (quick.goal === 'deathmatch' && quick.players > 1 && quick.hero === undefined) quick.hero = {};
  const camera = named ?? ((quick.goal === 'shoot' && quick.craft === undefined) || quick.goal === 'deathmatch' ? 'first-person' : quick.goal === 'fight' ? 'side' : shift || quick.goal === 'mash' ? 'top-down' : undefined);
  // played in a headset: the world's own setting (each level carries it)
  const xr = xrNamed === false ? undefined : xrNamed;
  if (typeof id !== 'string') throw fail(': the world needs an id (a short lower-case name)');
  // what game it is (intent.js): the genre its cube is read from, written so the creator sees it and can change it; the
  // cube is the same either way. A goal with no genre, or an intent the caller wrote, writes none
  const genre = rest.intent === undefined ? quickGenre(quick) : null, intent = genre ? { intent: { from: genre } } : {};
  // Keep an ordinary, editable course in the book. Only the detached variant replaces the trail substrate.
  if (quick.gaps) {
    return {
      id, name: name ?? id, ...(seed !== undefined ? {seed} : {}), mode: 'autonomous', ...rest,
      ...(screen !== undefined ? {screen} : {}), camera: 'follow',
      levels: { run: { name: name ?? id, walk: { nodes: { path: { trail: {} } } }, course: { teach: 'basic', verticality: 'flat' } } },
      quick, intent: rest.intent ?? { from: genre, cube: { power: { moves: [], mechanics: ['reach-exit'] } } },
    };
  }
  const kit = style?.kit ?? 'trail-valley';
  // one rule for open ground (era/stage.js isGroundKit): a room kit had a shell, passed, and failed deep in the stage
  if (!isGroundKit(kit)) throw fail(`: style.kit ${STAGE_KITS[resolveKitId(kit)] ? roomKitDoor(kit).replace('levels.<id>.building', 'quick.building').replace(' (a quick game: quick.building)', '') : `'${kit}' is not a stage kit`} (open ground: ${GROUND_KITS.join(', ')})`);
  // a loop is laid on the trail's land: the longest trail, so a lap is a stretch worth driving
  const loop = quick.goal === 'race' && (quick.track === 'loop' || ((quick.rivals || quick.racers || quick.supercars) && quick.track !== 'trail'));
  // an arena too: its trail the longest, with no beat that cuts the land or stands a stone on it
  const nodes = { path: { trail: loop || quick.goal === 'deathmatch' ? { run: RACE.run, beats: RACE.beats } : {} }, ...(quick.climb ? { top: { meru: {} } } : {}) };
  // a run's pool: trails each laid from its own seed, two more than a run draws
  const s0 = Number.isInteger(seed) ? seed : 1;
  // a race on a roadway: the level is the roadway itself (a lap, or a stage when its course runs end to end), dressed
  // (in words, `{ intent }`: trackscape's door, roads/trackscape-compose.js — the course designed, drawn in the words'
  // look and dressed where a driver looks)
  const worded = isObj(quick.roadway) && typeof quick.roadway.intent === 'string' ? composeTrack(quick.roadway.intent, { seed: s0 }) : null;
  // a flight: the level is an airspace (skyscape/), its map flown by the craft, its course its laps
  // (a dogfight is a flight with no course: the foes are its goal)
  const dogfight = quick.goal === 'shoot' && quick.craft !== undefined;
  const flight = quick.goal === 'fly' || dogfight ? { run: { name: name ?? id, airspace: { ...(quick.airspace ?? {}), ...(dogfight ? { course: false } : {}), map: { ...(quick.airspace?.map ?? {}), craft: quick.craft ?? (quick.transformer ? 'jet' : 'trainer') }, ...(quick.assist ? { assist: quick.assist } : {}), ...(quick.laps ? { course: { ...(isObj(quick.airspace?.course) ? quick.airspace.course : {}), laps: quick.laps } } : {}) } } } : null;
  // (the race's mood: the roadway lit in it, roads/race-mood.js)
  const mood = quick.mood ? { mood: quick.mood } : {};
  // a runner: the run is the level (its seed the world's), and a hero runs it (made when none is named)
  if (quick.goal === 'runner') {
    return {
      id, name: name ?? id, ...(seed !== undefined ? { seed } : {}), mode: 'autonomous', ...rest, ...(screen !== undefined ? { screen } : {}),
      style: { ...(style ?? {}), kit },
      levels: { run: { name: name ?? id, runner: quick.runner ?? true } },
      quick: { ...quick, hero: quick.hero ?? {} },
      ...intent,
    };
  }
  const levels = flight ?? (quick.geotown ? { run: { name: name ?? id, geotown: quick.geotown } } : worded ? { run: { name: name ?? id, roadway: { form: worded.form, course: worded.course, kit: worded.kit, scape: worded.scape, ...(worded.language ? { language: worded.language } : {}), ...(worded.items ? { items: worded.items } : {}), ...mood } } }
    : quick.roadway ? { run: { name: name ?? id, roadway: { course: quick.roadway, dress: true, ...mood } } } : kitchenOf(quick) ? kitchenLevels(quick, name ?? id) : quick.run
    ? Object.fromEntries(Array.from({ length: quick.run + 2 }, (_, k) => [`stretch-${k + 1}`, { name: `${name ?? id} ${k + 1}`, seed: s0 + 101 * (k + 1), walk: { nodes: { path: { trail: {} } } } }]))
    : quick.mission !== undefined ? { run: { name: name ?? id, mission: quick.mission } }
    : { run: quick.building ? { name: name ?? id, building: quick.building } : { name: name ?? id, walk: { nodes, ...(quick.climb ? { edges: [{ from: 'path', to: 'top' }] } : {}) },
      // a deathmatch's arena: its words, a spawn for each in the match
      ...(quick.goal === 'deathmatch' ? { arena: { words: quick.arena ?? (quick.pole !== undefined ? shooterPole(quick.pole).arena : DEATHMATCH.arena), spawns: (quick.bots ?? DEATHMATCH.bots) + 1, ...(quick.weapons ? { weapons: poleArmory(quick.pole).slice(1) } : {}), ...(deathmatchSides(quick) ? { teams: 2 } : {}) } } : {}) } });
  return {
    id, name: name ?? id, ...(seed !== undefined ? { seed } : {}), mode: 'autonomous', ...rest, ...(camera ? { camera } : {}), ...(moves ? { moves: true } : {}), ...(screen !== undefined ? { screen } : {}), ...(xr ? { xr } : {}),
    style: { ...(style ?? {}), kit },
    levels,
    quick,
    ...intent,
  };
}

/** A kitchen game's levels (kitchen-shifts.js): one kitchen of the quick game's own words, `run`; or a campaign, a
 * level a shift (`shift-1` …), each its own kitchen, menu and challenge, the level and its title named for the shift. */
function kitchenLevels(quick, name) {
  const all = shiftsOf(quick);
  if (all.length === 1 && quick.shifts === undefined) return { run: { name, kitchen: {} } };
  return Object.fromEntries(all.map((k, i) => { const shift = k.name ?? `Shift ${i + 1}`; return [`shift-${i + 1}`, { name: shift, kitchen: { ...k, name: shift } }]; }));
}

/** The goal's mechanics on a stage, placed on its own anchors (`ends`: stageEnds'). The exit ends every goal but
 * survive; on a climb's stage the exit is its top (a volume, not a disc on the ground). */
export function goalMechanics(quick, ends) {
  const exit = { kind: 'reach-exit', at: ends.exit, radius: 2.5, ...(ends.planar ? {} : { planar: false }) };
  const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead');
  switch (quick.goal) {
    case 'collect': {
      const pickups = along.map((b) => ({ item: quick.pickup ?? 'gem', at: b.at, radius: 1.6 }));
      // the bag carried level to level (the bag mechanic): what was picked up, used or bought goes on
      return [...(pickups.length ? [{ kind: 'collect', into: 'bag', pickups }] : []), { kind: 'bag', slice: 'bag' }, exit];
    }
    case 'survive':
      return [{ kind: 'survive', seconds: quick.seconds ?? 45 }];
    // a party round (mechanics.js mash): each seat's presses over its window, or a race to a count
    case 'mash':
      return [{ kind: 'mash', seconds: quick.seconds ?? 10, ...(quick.to !== undefined ? { to: quick.to } : {}) }];
    case 'runner':
      return [{ kind: 'runner', ...(quick.distance !== undefined ? { distance: quick.distance } : {}) }];
    case 'fly': {
      // the course's gates in three dimensions, then a landing on the runway (skyscape/course.js), round `laps` times; a
      // crash comes back at the last gate passed
      if (!ends.course) throw new Error('gameworld: quick.fly needs a course on its airspace (course: true)');
      return flightGoalMechanics(flightGoalOfQuick(quick), ends);
    }
    case 'race': {
      // the trail's beats in order are the checkpoints, its end the finish; spaced when the intent asks (a beat nearer
      // the last kept, or the start, than `ends.spacing` is passed by)
      const kept = [];
      for (const b of along) { const last = kept.length ? kept[kept.length - 1].at : ends.spawn; if (!ends.spacing || Math.hypot(b.at[0] - last[0], b.at[1] - last[1]) >= ends.spacing) kept.push(b); }
      const rivals = raceRivals(quick), race = rivals.length ? { rivals, win: raceWin(rivals.length) } : {};
      // on a roadway (roads/contract.js): its own checkpoints, the last its finish; a lap goes round `laps` times
      if (ends.roadway) {
        const T = ends.roadway;
        // a duel (a Race of Champions' lanes): you in lane one, a rival in lane two on its own checkpoints; a car's lap
        // is one leg, its next the other, so two laps are the whole loop
        if (T.duel) {
          const D = T.duel, n = quick.laps ?? 2;
          if (rivals.length > 1) throw new Error('gameworld: quick.rivals on a duel is 1 (a Race of Champions races two cars), or none against the clock');
          if (!(n === 1 || n % 2 === 0)) throw new Error('gameworld: quick.laps on a duel is 1, or an even number (each lap one lane\'s half: two laps the whole loop)');
          const mine = n === 1 ? D.legs[0] : [...D.legs[0], ...D.legs[1]], theirs = n === 1 ? D.legs[1] : [...D.legs[1], ...D.legs[0]];
          return [{ kind: 'laps', checkpoints: mine, laps: n === 1 ? 1 : n / 2, ...race, ...(rivals.length ? { rivalCheckpoints: { [rivals[0]]: theirs } } : {}) }];
        }
        return [{ kind: 'laps', checkpoints: T.checkpoints, ...(T.closed ? { laps: quick.laps ?? RACE.laps } : {}), ...race }];
      }
      // round a loop (lay-concerns.js loopSite): checkpoints about every RACE.leg metres of its line, the last its start
      const loop = ends.loop;
      if (loop) {
        const L = loop.line, n = L.length, K = Math.max(4, Math.round(loop.length / RACE.leg));
        const checkpoints = Array.from({ length: K }, (_, j) => { const q = L[Math.round(((j + 1) * n) / K) % n]; return { at: [q[0], q[1], q[2] ?? ends.spawn[2]], radius: loop.width / 2 + 1 }; });
        return [{ kind: 'laps', checkpoints, laps: quick.laps ?? RACE.laps, ...race }];
      }
      const checkpoints = [...kept.map((b) => ({ at: b.at, radius: 3.5 })), { at: ends.exit, radius: 3, ...(ends.planar ? {} : { planar: false }) }];
      return [{ kind: 'laps', checkpoints, ...race }];
    }
    case 'rhythm':
      return [{ kind: 'on-beat', ...(quick.misses ? { misses: quick.misses } : {}) }, { kind: 'score', label: 'Beats', points: [{ on: 'beat:hit' }] }, exit];
    case 'defend': {
      // the foes' walk: from the trail's end, back down its beats, to the start (the base)
      const W = quick.waves ?? 3, path = [ends.exit, ...along.slice().reverse().map((b) => b.at), ends.spawn].map((p) => [p[0], p[1]]);
      let n = 0;
      const waves = DEFEND.perWave.slice(0, W).map((c, k) => ({ ...(k ? { after: 10 } : { after: 6 }), foes: Array.from({ length: c }, () => `foe-${++n}`), every: 1.6 }));
      return [{ kind: 'waves', waves, path, lives: quick.lives ?? 5, bounty: DEFEND.bounty, purse: { var: 'gold', start: DEFEND.gold } }];
    }
    case 'puzzle':
      return [puzzleGrid(quick, ends)];
    case 'farm': {
      const plots = farmPlots(quick, ends), target = quick.target ?? 40;
      return [
        { kind: 'clock', start: FARM.start, rate: FARM.rate },
        { kind: 'crops', plots: plots.map((at) => ({ at })), cost: FARM.cost, price: FARM.price, days: 2, purse: { var: 'gold', start: FARM.gold }, by: quick.days ?? 6 },
        { kind: 'win-when', when: { var: 'gold', gte: target }, event: 'farm:rich', hud: 'Gold' },
      ];
    }
    case 'work': {
      const W = workShift(quick, ends);
      return [{ kind: 'work', card: W.card, at: W.at, heading: W.heading, show: true, reach: WORK_REACH, counters: true, ...(quick.serve ? { goal: quick.serve } : {}) }];
    }
    case 'shoot': {
      // a dogfight (a craft: skyscape/dogfight.js): every fighter down, each hit on the craft costs hp, a crash costs
      // more and comes back at the start; a trench run won by its port (gameworld/flight-goal.js, the designed levels' too)
      if (ends.airMap) return flightGoalMechanics(flightGoalOfQuick(quick), ends);
      // every foe down; each hit on you costs hp; the supplies between the posts
      const posts = shootPosts(quick, ends), drops = shootDrops(posts, ends);
      return [
        { kind: 'fail-on-death', startHp: SHOOT.hp, hits: SHOOT.hit },
        ...(drops.length ? [{ kind: 'supplies', max: SHOOT.hp, drops }] : []),
        { kind: 'defeat-all', who: 'foe-*', count: posts.length, label: 'Down' },
      ];
    }
    case 'deathmatch': {
      // a match on the arena its concern laid: the bots its rivals, its spawns where the fallen come back, its supplies
      if (!ends.arena) throw new Error('gameworld: quick deathmatch: the stage laid no arena (its trail is too short to hold one)');
      // two sides (mode team or control): each comes back at its own base, the frags its side's; with control, a point
      // in the middle the sides hold for time (frags' limit then high: the point decides)
      const rivals = deathmatchBots(quick), S = deathmatchSides(quick), A = ends.arena;
      const limit = quick.frags ?? (quick.mode === 'control' ? 50 : S ? DEATHMATCH.teamFrags : DEATHMATCH.frags);
      const sides = S ? { teams: S, spawns: { red: A.bases[0].map((k) => A.spawns[k]), blue: A.bases[1].map((k) => A.spawns[k]) } } : { spawns: A.spawns };
      const base = { kind: 'frags', rivals, frags: limit, ...(quick.seconds ? { seconds: quick.seconds } : {}), ...sides };
      const point = quick.mode === 'control' ? [{ kind: 'control', teams: S, at: deathmatchPoint(ends), radius: 4, hold: DEATHMATCH.hold }] : [];
      const drops = deathmatchDrops(quick, ends);
      if (quick.pole === undefined) return [
        { ...base, respawn: DEATHMATCH.respawn, hp: SHOOT.hp, hits: SHOOT.hit },
        { kind: 'supplies', max: SHOOT.hp, drops: drops.map((d) => ({ ...d, amount: d.gives === 'health' ? SHOOT.health : SHOOT.rounds })), takers: 'bot-*' },
        ...point,
      ];
      // on the shooter pole (shooter-pole.js): its hp taking each round's own damage (armor first), its respawn, its kit
      const P = shooterPole(quick.pole), ab = P.abilities;
      const amount = { health: Math.round(P.hp * 0.3), ammo: P.weapon.magazine, armor: Math.round(P.hp * 0.5), overdrive: 10 };
      return [
        { ...base, respawn: P.respawn, hp: P.hp, damage: true, ...(drops.some((d) => d.gives === 'armor') ? { armor: true } : {}) },
        { kind: 'supplies', max: P.hp, armorMax: P.hp, drops: drops.map((d) => ({ ...d, amount: amount[d.gives] })), takers: 'bot-*' },
        ...(P.regen ? [{ kind: 'regen', ...P.regen }] : []),
        ...(ab.heal || ab.ultimate ? [{ kind: 'abilities', ...(ab.heal ? { heal: ab.heal } : {}), ...(ab.ultimate ? { ultimate: { ...ab.ultimate, rivals: S ? S.blue : rivals } } : {}) }] : []),
        ...point,
      ];
    }
    case 'battle':
      return [{ kind: 'fail-on-death', startHp: BATTLE.hp }, { kind: 'win-when', when: { var: 'won', gte: Math.min(quick.foes ?? 3, along.length || 1) }, event: 'battles:won', hud: 'Won' }];
    case 'sneak':
      return [{ kind: 'unseen', ...(quick.alarms > 1 ? { alarms: quick.alarms } : {}) }, exit];
    case 'avoid': {
      const hazards = (ends.hazards ?? []).map((h) => ({ at: h.at, radius: 2.2, damage: 25 }));
      return [...(hazards.length ? [{ kind: 'hazard-damage', hazards }, { kind: 'fail-on-death' }] : []), exit];
    }
    default:
      return [exit];
  }
}

/** A sneak's guards on a stage: `count` posts on the trail's beats (spread from start to end, never the first few
 * metres), each facing back down the trail toward the start, its gaze sweeping. [{ id, at, heading }]. */
/** A race's rivals' ids (quick.rivals of them). */
const fieldSize = (f) => (Array.isArray(f) ? f.length : f);
export const raceRivals = (quick) => Array.from({ length: quick.racers !== undefined ? fieldSize(quick.racers) - 1 : quick.supercars !== undefined ? fieldSize(quick.supercars) - 1 : quick.rivals ?? 0 }, (_, k) => `rival-${k + 1}`);

/** A field of supercars (quick.supercars): each a composed card (the library's in turn unless named), its livery its
 * own or solved (color-theorist/livery.js) against what the race is seen on (the mood's road, kerb, verge and sky),
 * its rule the sports class at its own frame, at the race's tuning (arcade unless named) and conditions, and its
 * figure the recipe the page draws it by, lit in the race's mood. → { field: [{ spec, figure, rule }] } */
export function quickSupercars(quick, seed = 1) {
  // (a field in a series: every car without its own theme wears it, each its own variation; a themed car is painted by it)
  const listed = Array.isArray(quick.supercars) ? quick.supercars : Array.from({ length: quick.supercars }, () => ({}));
  const given = quick.series === undefined ? listed : listed.map((c, k) => (c.theme === undefined ? { ...c, theme: seriesTheme(quick.series, k) } : c));
  const painted = (c) => c.paint !== undefined || (c.theme !== undefined && readTheme(c.theme).palette?.body !== undefined);
  const presets = Object.keys(SUPERCAR_LIBRARY), unpainted = given.filter((c) => !painted(c)).length;
  const solved = unpainted ? solveLiveries({ n: unpainted, seed, ...(quick.mood ? { against: moodGround(moodOf(quick.mood)) } : {}) }).liveries : [];
  let u = 0;
  const field = given.map((c, k) => {
    const L = painted(c) ? null : solved[u++];
    const surface = L ? { paint: L.paint, livery: c.livery ?? { pattern: L.pattern, secondary: L.secondary } } : { ...(c.paint !== undefined ? { paint: c.paint } : {}), ...(c.livery ? { livery: c.livery } : {}) };
    // (a themed car's preset its own, else its theme's, else the library's in turn)
    const theme = c.theme !== undefined ? readTheme(c.theme) : null;
    // (minted streamlined and in the form render: car-designer/vehicle-odm-surface.js `line`, supercar-figure.js `light`)
    const spec = { preset: c.preset ?? theme?.supercar?.preset ?? presets[k % presets.length], seed: c.seed ?? seed * 31 + 7 * k + 1, surface: { ...surface, line: 'streamline' }, ...(quick.mood ? { mood: quick.mood } : {}), light: 'form', ...(c.theme !== undefined ? { theme: c.theme } : {}) };
    const design = c.theme !== undefined ? supercarOfSpec({ ...spec, surface: { ...surface } }).car.design : composeSupercar({ preset: spec.preset, seed: spec.seed, surface: { ...surface, quality: 'game' } }).design;
    return { spec, figure: { supercar: spec }, rule: { ...supercarRule(design, { tuning: quick.tuning ?? 'arcade', conditions: quick.conditions ?? 'dry' }), eye: 0 } };
  });
  return { field };
}

/** A field of racers (quick.racers): the roster solved and balanced (car-designer/roster.js), each racer's recipe (what
 * its figure resolves through) and the drive rule its own machine plays by, at the race's tuning (arcade unless named)
 * and conditions. → { field: [{ spec, archetype, rule }], balance, changes } */
export function quickRacers(quick, seed = 1, setting) {
  const { racers, balance, changes } = solveRoster(quick.racers, { seed, ...(setting ? { setting } : {}), ...(quick.series !== undefined ? { series: quick.series } : {}) });
  const field = racers.map((r) => ({ spec: r.spec, archetype: r.archetype, rule: { ...racerRule(r.S, { tuning: quick.tuning ?? 'arcade', conditions: quick.conditions ?? 'dry' }), eye: 0 } }));
  return { field, balance, changes };
}
// the place a race against n rivals is won at: the top half of the field, the podium at most
const raceWin = (n) => Math.min(3, Math.ceil((n + 1) / 2));

/** A race's grid and its rivals (quick.rivals): every car in the ride's build, two abreast behind the start line (a
 * loop's, else the spawn), the player last; each rival on the racer rule along the way (the loop's line, closed, or
 * the trail's beats to its end), a lane off it by turns and a pace that falls off down the grid.
 * → { figures, entities, pilot: { transform } } (stageLevelOrder's extra); nothing for a race alone on a trail */
export function raceCast(quick, ends, ride) {
  const rivals = raceRivals(quick), loop = ends.loop;
  if (ends.roadway) return roadwayCast(rivals, ends.roadway, ride);
  if (!loop && !rivals.length) return {};
  const start = loop ? loop.start : ends.spawn, h = loop ? loop.heading : ends.heading;
  const u = [Math.cos(h), Math.sin(h)], l = [-u[1], u[0]];
  const slot = (k) => {
    const row = Math.floor(k / 2), side = k % 2 ? -1 : 1, back = RACE.gridFront + RACE.gridRow * row;
    const x = start[0] - u[0] * back + l[0] * RACE.gridSide * side, y = start[1] - u[1] * back + l[1] * RACE.gridSide * side;
    const z = ends.ground ? ends.ground(x, y) : null;
    return [r3(x), r3(y), z ?? start[2]];
  };
  const line = loop ? loop.line.map((q) => [q[0], q[1]]) : [...(ends.beats ?? []).filter((b) => b.beat !== 'trailhead').map((b) => [b.at[0], b.at[1]])];
  const figures = {}, entities = [];
  rivals.forEach((id, k) => {
    // (a field of racers: each rival in its own machine, on its own rule)
    const mine = ride.field?.[k + 1];
    figures[id] = mine ? (mine.figure ?? { racer: mine.spec }) : ride.ref ? { vehicleRef: ride.ref, targetH: RIDE_H } : ride.figure;
    const pace = r3(RACE.pace[0] - ((RACE.pace[0] - RACE.pace[1]) * k) / Math.max(1, rivals.length - 1));
    const rule = { ...(mine ? mine.rule : ride.rule), type: 'racer', line, closed: !!loop, lane: k % 2 ? -RACE.lane : RACE.lane, pace };
    entities.push({ id, team: 'rivals', rule, body: { type: 'figure-rig', figure: id }, transform: { pos: slot(k), heading: h } });
  });
  return { figures, entities, pilot: { transform: { pos: slot(rivals.length), heading: h } } };
}

/** The class a ride plays when the quick game asks for a tuning or conditions but names no vehicle (a ride named by a
 *  registry id plays its row's own class). */
export const RIDE_CLASS = Object.freeze({ car: 'midsize', coupe: 'sports', van: 'van' });
/** The ride's rule: its build's (ride.js) unless the quick game names a vehicle, a tuning or conditions, then the
 *  class's (roads/vehicles.js), in its look. */
export function quickRideRule(Q, built) {
  if (Q.vehicle === undefined && Q.tuning === undefined && Q.conditions === undefined) return built;
  return vehicleRule(Q.vehicle ?? RIDE_CLASS[Q.ride] ?? rideClassOf(Q.ride), { ...(Q.tuning ? { tuning: Q.tuning } : {}), ...(Q.conditions ? { conditions: Q.conditions } : {}) });
}

/** A race's cast on a roadway: every car on the contract's grid (the player behind the rivals), each rival on the racer
 * rule along the racing line, a lane either side of it by turns, its pace falling off down the grid. */
function roadwayCast(rivals, T, ride) {
  const line = T.line.map((q) => [q[0], q[1]]), slot = (k) => T.grid[Math.min(k, T.grid.length - 1)];
  // the ramps a rival would overshoot: each lip and the fastest speed that lands it (a kicker lands anywhere)
  const ramps = T.ramps.filter((r) => r.lip && r.band).map((r) => ({ at: [r.lip.at[0], r.lip.at[1]], lo: r.band.lo, hi: r.band.hi }));
  const figures = {}, entities = [];
  rivals.forEach((id, k) => {
    const mine = ride.field?.[k + 1];
    figures[id] = mine ? (mine.figure ?? { racer: mine.spec }) : ride.ref ? { vehicleRef: ride.ref, targetH: RIDE_H } : ride.figure;
    const pace = r3(RACE.pace[0] - ((RACE.pace[0] - RACE.pace[1]) * k) / Math.max(1, rivals.length - 1));
    const rule = { ...(mine ? mine.rule : ride.rule), type: 'racer', line, closed: T.closed, lane: k % 2 ? -RACE.roadLane : RACE.roadLane, pace, collideRadius: mine ? mine.rule.collideRadius : RACE.body, ...(ramps.length ? { ramps } : {}) };
    entities.push({ id, team: 'rivals', rule, body: { type: 'figure-rig', figure: id }, transform: { pos: slot(k).at, heading: slot(k).heading } });
  });
  // (a duel's player is in lane one whatever the field: its grid's second slot)
  const you = T.duel ? T.duel.grid[1] : slot(rivals.length);
  return { figures, entities, pilot: { rule: { collideRadius: ride.field ? ride.field[0].rule.collideRadius : RACE.body }, transform: { pos: you.at, heading: you.heading } } };
}

export function guardPosts(quick, ends) {
  // (a guard holds a beat it cannot see the start from: a post whose beam reaches the spawn loses the level before the
  // hero moves. Only the beats past a guard's sight from the spawn are posted, where the way has any; a stage whose
  // beats all lie within it is posted as before)
  const s = ends.spawn, far = (ends.beats ?? []).filter((b) => b.beat === 'exit' || b.beat === 'trailhead' || Math.hypot(b.at[0] - s[0], b.at[1] - s[1]) > GUARD_SIGHT);
  const clear = far.some((b) => b.beat !== 'exit' && b.beat !== 'trailhead') ? { ...ends, beats: far } : ends;
  return beatPosts(clear, quick.guards ?? 3).map((p, k) => ({ ...p, id: `guard-${k + 1}` }));
}
// how far a guard's narrow beam sees (mind/vocab.js SIGHTS: the guard class's), and a step beyond it
const GUARD_SIGHT = SIGHTS.narrow.knobs.sightRange + 2;

/** A puzzle's grid by the trail (5 × 5 cells of 2.5 m, square to the world), centred on the first of its beats (then
 * the start, then 10 m on from it) where every cell lies on the land and the land is fairly level (2 m from its lowest
 * cell to its highest). `boulders` lanes, each a boulder two pushes from its plate with room to push from, none crossing
 * another; seeded by the stage's own spawn, so a stage lays the same puzzle every time. → the push mechanic. */
export function puzzleGrid(quick, ends) {
  const cols = 5, rows = 5, cell = 2.5, s = ends.spawn, h = ends.heading ?? 0;
  const lay = (c) => {
    const origin = [r3(c[0] - (cols * cell) / 2), r3(c[1] - (rows * cell) / 2), s[2]];
    if (!ends.ground) return { origin, heights: null };
    const heights = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, k) => ends.ground(origin[0] + (k + 0.5) * cell, origin[1] + (r + 0.5) * cell)));
    const all = heights.flat();
    if (all.some((z) => z == null) || Math.max(...all) - Math.min(...all) > 2) return null;
    return { origin: [origin[0], origin[1], r3(Math.min(...all))], heights };
  };
  const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead').map((b) => b.at);
  let site = null;
  // the board the intent flattened for it (lay-concerns.js), first
  for (const c of [...(ends.board ? [ends.board] : []), ...along, s, [s[0] + Math.cos(h) * 10, s[1] + Math.sin(h) * 10]]) if ((site = lay(c))) break;
  site ??= { origin: [r3(s[0] + Math.cos(h) * 10 - (cols * cell) / 2), r3(s[1] + Math.sin(h) * 10 - (rows * cell) / 2), s[2]], heights: null };
  const rnd = mulberry32(Math.abs(Math.round(s[0] * 131 + s[1] * 71)) + 1);
  const used = new Set(), blocks = [], plates = [], K = (q) => `${q[0]},${q[1]}`;
  const inside = (q) => q[0] >= 0 && q[1] >= 0 && q[0] < cols && q[1] < rows;
  for (let tries = 0; blocks.length < (quick.boulders ?? 2) && tries < 400; tries++) {
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rnd() * 4)];
    const b = [Math.floor(rnd() * cols), Math.floor(rnd() * rows)];
    const lane = [[b[0] - dx, b[1] - dy], b, [b[0] + dx, b[1] + dy], [b[0] + 2 * dx, b[1] + 2 * dy]];   // stand, boulder, between, plate
    if (!lane.every(inside) || lane.some((q) => used.has(K(q)))) continue;
    lane.forEach((q) => used.add(K(q)));
    blocks.push(b); plates.push(lane[3]);
  }
  return { kind: 'push', origin: site.origin, cols, rows, cell, blocks, plates, ...(site.heights ? { heights: site.heights } : {}) };
}

/** A farm's plots: a block of them (three a row, 2.5 m apart) on the first level land by the trail (its beats, then the
 * start), each on the land's own height. → [[x, y, z]] */
export function farmPlots(quick, ends) {
  const n = quick.plots ?? 6, per = 3, rows = Math.ceil(n / per), gap = 2.5, s = ends.spawn, h = ends.heading ?? 0;
  const lay = (c) => {
    const out = [];
    for (let k = 0; k < n; k++) {
      const x = c[0] + ((k % per) - (per - 1) / 2) * gap, y = c[1] + (Math.floor(k / per) - (rows - 1) / 2) * gap;
      const z = ends.ground ? ends.ground(x, y) : s[2];
      if (z == null) return null;
      out.push([r3(x), r3(y), z]);
    }
    const zs = out.map((p) => p[2]);
    return Math.max(...zs) - Math.min(...zs) <= 1.5 ? out : null;
  };
  // beside the way: off to the side of each beat, so the trail stays clear
  const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead').map((b) => b.at);
  const sites = along.flatMap((a, k) => { const prev = k ? along[k - 1] : s, hh = Math.atan2(a[1] - prev[1], a[0] - prev[0]); return [1, -1].map((side) => [a[0] - Math.sin(hh) * 6 * side, a[1] + Math.cos(hh) * 6 * side]); });
  // the field the intent flattened for them (lay-concerns.js), first
  for (const c of [...(ends.field ? [ends.field] : []), ...sites, [s[0] + Math.cos(h) * 8, s[1] + Math.sin(h) * 8]]) { const got = lay(c); if (got) return got; }
  return lay([s[0] + Math.cos(h) * 8, s[1] + Math.sin(h) * 8]) ?? [[r3(s[0] + Math.cos(h) * 8), r3(s[1] + Math.sin(h) * 8), s[2]]];
}

/**
 * A work shift's card and its place: the card (a starter or the creator's) tuned by the solver to the challenge
 * (beginner by default) for the one player a quick game has, and a flat stretch beside the way for its line (the farm's
 * sites: off each beat, or ahead of the start), laid facing north, so under the overhead camera the work flows up the
 * screen (crates at the bottom, the hand-in at the top). The same quick and stage give the same shift, kept, since the
 * goal and the cast both read it. → { card, at, heading, solved, layout }
 */
const SHIFTS = new Map(), SHIFTS_KEEP = 8;
export function workShift(quick, ends) {
  const key = JSON.stringify({ card: quick.card ?? null, challenge: quick.challenge ?? null, spawn: ends.spawn, beats: (ends.beats ?? []).map((b) => b.at), field: ends.field ?? null });
  if (SHIFTS.has(key)) return SHIFTS.get(key);
  const raw = quick.card === undefined ? SCENARIOS.kitchen : isObj(quick.card) ? quick.card : SCENARIOS[quick.card];
  const solved = solveWork({ ...raw, crew: { ...(raw.crew ?? {}), workers: 1 } }, quick.challenge ?? 'beginner');
  const s = ends.spawn, hh = 0;
  const groundAt = (p) => (ends.ground ? ends.ground(p[0], p[1]) : s[2]);
  const fit = (c) => {
    const z0 = groundAt(c);
    if (z0 == null) return null;
    const L = layWork(solved.card, [c[0], c[1], z0], hh);
    const pts = [...Object.values(L.stations).flat(), ...Object.values(L.crates), ...Object.values(L.shelves), L.serve];
    const zs = pts.map(groundAt);
    if (zs.some((z) => z == null) || Math.max(...zs, z0) - Math.min(...zs, z0) > 1.5) return null;
    const at = [r3(c[0]), r3(c[1]), r3(Math.max(...zs, z0))];
    return { at, heading: hh, layout: layWork(solved.card, at, hh) };
  };
  const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead').map((b) => b.at);
  const sites = along.flatMap((a, k) => { const prev = k ? along[k - 1] : s, h = Math.atan2(a[1] - prev[1], a[0] - prev[0]); return [1, -1].map((side) => [a[0] - Math.sin(h) * 12 * side, a[1] + Math.cos(h) * 12 * side]); });
  const h0 = ends.heading ?? 0, ahead = [s[0] + Math.cos(h0) * 12, s[1] + Math.sin(h0) * 12];
  let out = null;
  for (const c of [...(ends.field ? [ends.field] : []), ...sites, ahead]) { const got = fit(c); if (got) { out = { card: solved.card, ...got, solved }; break; } }
  if (!out) { const at = [r3(ahead[0]), r3(ahead[1]), s[2]]; out = { card: solved.card, at, heading: hh, layout: layWork(solved.card, at, hh), solved }; }
  SHIFTS.set(key, out);
  if (SHIFTS.size > SHIFTS_KEEP) SHIFTS.delete(SHIFTS.keys().next().value);
  return out;
}
/** How far from a counter's middle a work place's E reaches: from its side (the counters stand solid). */
export const WORK_REACH = 1.6;
/**
 * A work shift's counters (stageLevelOrder's `extra`): a solid block under each place of the line, its top a
 * counter's height over the place, its foot sunk into the ground under it (the line is laid level over ground that
 * varies), each place's own marker standing on it as a cap in its colour. → { blocks }
 */
export function workCast(quick, ends) {
  const W = workShift(quick, ends), L = W.layout, boxes = [];
  const groundAt = (p) => (ends.ground ? ends.ground(p[0], p[1]) ?? p[2] : p[2]);
  const box = (at, w, d, h) => boxes.push({ min: [r3(at[0] - w / 2), r3(at[1] - d / 2), r3(groundAt(at) - 0.3)], max: [r3(at[0] + w / 2), r3(at[1] + d / 2), r3(at[2] + h)] });
  for (const list of Object.values(L.stations)) for (const at of list) box(at, 1, 1, 0.9);
  for (const at of Object.values(L.crates)) box(at, 0.8, 0.8, 0.7);
  for (const at of Object.values(L.shelves)) box(at, 0.6, 0.6, 1.1);
  box(L.serve, 1.6, 0.8, 1);
  return { blocks: [{ id: 'work-line', blocks: boxes, course: false, value: 0.8 }] };
}

/** A farm's farmhands: `folk` (2) standing by the start, each keeping a day (play.routines): out to the plots at seven,
 * home at the start at six in the evening. `ref`: their figure. → { figures, entities, play } (stageLevelOrder's `extra`) */
/** A cast's figure for its k-th member: `ref` one figure for all, or a pool (runner.js: each a roll of its own) cycled. */
export const refAt = (ref, k) => (Array.isArray(ref) ? ref[k % ref.length] : ref);

export function farmCast(quick, ends, ref) {
  const n = quick.folk ?? 2, plots = farmPlots(quick, ends), s = ends.spawn;
  const field = plots.reduce((a, p) => [a[0] + p[0] / plots.length, a[1] + p[1] / plots.length], [0, 0]);
  const figures = {}, entities = [], routines = [];
  for (let k = 1; k <= n; k++) {
    const id = `farmhand-${k}`;
    figures[id] = libraryFigure(refAt(ref, k - 1));
    entities.push({ id, rule: standRule({ speed: 1.6 }), body: { type: 'figure-rig', figure: id }, transform: { pos: [r3(s[0] + 2 * k), r3(s[1] - 2), s[2]], heading: 0 } });
    routines.push({ who: id, plan: [{ hour: 7, to: `field-${k}` }, { hour: 18, to: 'home' }] });
  }
  const spots = [{ id: 'home', at: [s[0], s[1]] }, ...Array.from({ length: n }, (_, k) => ({ id: `field-${k + 1}`, at: [r3(field[0] + (k - (n - 1) / 2) * 1.5), r3(field[1] - 3)] }))];
  return { figures, entities, play: { spots, routines } };
}

/** A battle's foes: `foes` (3) standing on the trail's beats, facing back down it, each fought turn by turn when the
 * hero walks up (play.battle, playscape/ui/battles.js). `ref`: their figure. → { figures, entities, play } */
export function battleCast(quick, ends, ref) {
  const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead');
  const n = Math.min(quick.foes ?? 3, along.length);
  const picks = Array.from({ length: n }, (_, k) => along[Math.min(along.length - 1, Math.floor(((k + 0.5) * along.length) / n))]);
  const figures = {}, entities = [], foes = [];
  picks.forEach((b, k) => {
    const id = `foe-${k + 1}`, back = k ? picks[k - 1].at : ends.spawn;
    standFoe(figures, entities, id, refAt(ref, k), b.at, back, quick.foe);
    foes.push({ who: id, at: [b.at[0], b.at[1]], name: `Foe ${k + 1}`, hp: BATTLE.foeHp[k], atk: BATTLE.foeAtk[k] });
  });
  return { figures, entities, play: { battle: { hero: { atk: BATTLE.atk, hp: 'hp' }, foes } } };
}

// a foe fought turn by turn: its figure (a person, or the beast its `look` names), standing at `at`, facing `back` (the
// way the hero comes)
function standFoe(figures, entities, id, ref, at, back, look = null) {
  stand({ figures, entities }, id, foeFigure(ref, look), at, facing(at, back));
}

/**
 * A LEVEL'S GOAL in a whole gameworld (a level's `goal`, world.js): quick's goals laid together on a level's stages,
 * through the same mechanics a quick game's goal uses.
 *   collect   what lies along each stage's beats picked up into the bag (the collect goal's pickups, its bag on I)
 *   boss      a foe at the end of the level's last stage, fought turn by turn (a battle's foe, the last one's hp): its
 *             fall ends the level, in place of the exit
 *   health    hp on the HUD, the level lost at none (fail-on-death), the stage's hazards hurting (avoid's)
 *   guards    watchers on each stage's beats who see (a sneak's guards: guardPosts), the level lost when one sees the
 *             hero (unseen); their figure is the world's (`goalCast`'s caller stands them: levels.js GUARDS)
 *   escape    the level's last stage an escape room (escape.js): its way out sealed until its locks open, each by a key
 *             lying along the way; in place of the exit (`{ locks, room }`, world.js readEscapeGoal)
 *   gauntlet  the level's last stage a wave gauntlet (gauntlet.js): an arena sealed until every wave of the bestiary's
 *             foes is down, arena after arena; in place of the exit (its foes stood dormant by gauntlet-cast.js)
 * Numbers: the hero's hp a battle's, a hazard's bite a quarter of it, the boss the last foe's hp, a blow short of its
 * atk, so a fight fought by attacks alone is won with hp to spare.
 */
export const LEVEL_GOAL = Object.freeze({ hp: BATTLE.hp, hit: BATTLE.atk, hazard: BATTLE.hp / 4, boss: { hp: BATTLE.foeHp.at(-1), atk: BATTLE.foeAtk.at(-1) - 1 } });
export const LEVEL_GOAL_PARTS = Object.freeze(['collect', 'boss', 'health', 'guards', 'escape', 'gauntlet', 'tasks']);

/** A level goal's mechanics on one stage (`ends`: stageEnds'); `last`: the level's last stage, where its boss stands. */
export function levelGoalMechanics(goal, ends, { last = false } = {}) {
  const exit = { kind: 'reach-exit', at: ends.exit, radius: 2.5, ...(ends.planar ? {} : { planar: false }), ...(ends.via ? { via: ends.via } : {}) };
  const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead');
  const boss = !!goal.boss && last, out = [];
  if (goal.collect) {
    const pickups = along.map((b) => ({ item: goal.collect === true ? 'gem' : goal.collect, at: b.at, radius: 1.6 }));
    out.push(...(pickups.length ? [{ kind: 'collect', into: 'bag', pickups }] : []), { kind: 'bag', slice: 'bag' });
  }
  const hazards = goal.health ? (ends.hazards ?? []).map((h) => ({ at: h.at, radius: 2.2, damage: LEVEL_GOAL.hazard })) : [];
  if (hazards.length) out.push({ kind: 'hazard-damage', startHp: LEVEL_GOAL.hp, hazards });
  // the boss's blows take the hp a battle's fail-on-death owns; health shows it on the HUD (a hit's cost named)
  if (goal.health || boss) out.push({ kind: 'fail-on-death', startHp: LEVEL_GOAL.hp, ...(goal.health ? { hits: LEVEL_GOAL.hit } : {}) });
  if (goal.guards) out.push({ kind: 'unseen' });
  // escape: the last stage a room held sealed until its locks open (escape.js), its way out the level's; gauntlet: an arena
  // sealed until every wave is down (gauntlet.js), its exit the arena's way out
  out.push(boss ? { kind: 'win-when', when: { var: 'won', gte: 1 }, event: 'battles:won' } : goal.gauntlet && last ? gauntletMechanic(goal.gauntlet, ends) : goal.escape && last ? escapeRoomOf(goal.escape, ends) : exit);
  return out;
}

/** What a level goal stands in a stage beside the pilot (stageLevelOrder's `goalCast`, its `extra`'s shape): the boss
 * at the end of the last stage (`ref`: its figure), the bag's menu on I (and its `legend`). Null when it stands nothing. */
export function levelGoalCast(goal, ends, { last = false, ref = null, look = null } = {}) {
  const bag = goal.collect ? bagPlay({ pickup: goal.collect === true ? 'gem' : goal.collect }) : null;
  const boss = goal.boss && last && ref;
  if (!bag && !boss) return null;
  const figures = {}, entities = [], play = { ...(bag ? bag.play : {}) };
  if (boss) {
    // (it stands on the floor: a building's exit is at its walker's eye, `bossAt` its floor)
    const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead'), at = ends.bossAt ?? ends.exit;
    standFoe(figures, entities, 'boss', ref, at, along.at(-1)?.at ?? ends.spawn, look);
    play.battle = { hero: { atk: BATTLE.atk, hp: 'hp' }, foes: [{ who: 'boss', at: [at[0], at[1]], name: 'The boss', hp: LEVEL_GOAL.boss.hp, atk: LEVEL_GOAL.boss.atk }] };
  }
  return { ...(boss ? { figures, entities } : {}), play, ...(bag ? { inputs: bag.inputs, legend: 'I  bag' } : {}) };
}

/** A shooter's posts: `foes` (4) on the trail's beats (lay-concerns.js beatPosts), each a foe's id. */
export function shootPosts(quick, ends) {
  return beatPosts(ends, quick.foes ?? 4).map((p, k) => ({ ...p, id: `foe-${k + 1}` }));
}

/** A shooter's supplies: half way between each post and the one before (the start for the first), a little off the
 * line; health and rounds by turns, rounds first. */
export function shootDrops(posts, ends) {
  return posts.map((p, k) => {
    const m = [(p.at[0] + p.back[0]) / 2 - p.from[1] * 2, (p.at[1] + p.back[1]) / 2 + p.from[0] * 2];
    const z = ends.ground ? ends.ground(m[0], m[1]) : null;
    return { at: [r3(m[0]), r3(m[1]), z ?? p.at[2]], gives: k % 2 ? 'health' : 'ammo', ...(k % 2 ? { amount: SHOOT.health } : { amount: SHOOT.rounds }) };
  });
}

/** A shooter's cast, on a stage: each foe at its post, armed, hunting by sight and taking cover (the walls are the
 * intent's: its `cover` concern stands them by these posts, lay-concerns.js). `ref`: their figure; `hero`: the player
 * has a body (its eye over its feet). → { figures, entities, posts, pilot } (stageLevelOrder's `extra`). */
export function shootCast(quick, ends, ref, { hero = false, camera, G = null, guns = null } = {}) {
  // with a craft, a dogfight: the wing of fighters and the craft's cannon (skyscape/dogfight.js)
  if (ends.airMap) return flightGoalCast(flightGoalOfQuick(quick), ends);
  const posts = shootPosts(quick, ends), figures = {}, entities = [], part = { figures, entities };
  // (each a HUNTER, stood as every hostile is: foes.js standFoe; the shooter's own numbers over the class's, its gun, its
  // health and its spacing: the class says how it sees and hunts)
  posts.forEach((p, k) => standHostile(G, part, { id: p.id, entry: SHOOT_FOE, at: p.at, heading: p.heading }, { figure: libraryFigure(refAt(ref, k)), tune: SHOOT_TUNE }));
  // the player, armed: hittable (a person's egg: over its feet, or under the eye it walks at), its eye's height known
  // (sight is eye to eye), the rifle at its eye; over the shoulder (shoulderOf) its rounds converge on the crosshair
  const over = shoulderOf(camera ?? quick.camera, hero);
  // (a carried kit: its slots on the platform rule's loadout, the first in hand, the gunplay on, a knife in the free hand:
  // arms-kit.js)
  const kit = quick.arms ? heardKit(armsLoadout(quick.arms, SHOOT.rifle, { eye: hero ? 1.5 : 0, converge: !!over }), guns) : null;
  const pilot = {
    rule: { collideRadius: 0.3, collideHeight: 1.7, ...(kit ? { loadout: kit, gunplay: true, knife: knifeOf(SHOOT.foeHp) } : {}) },
    weapon: kit ? kit[0].weapon : heardGun({ ...SHOOT.rifle, eye: hero ? 1.5 : 0, ...(over ? { converge: true } : {}) }, guns),
    body: { hittable: true, radius: 0.5, egg: { ...PERSON, cz: hero ? PERSON.c : PERSON.c - 1.7 } },
  };
  return { figures, entities, posts, pilot, ...(over ? { camera: over } : {}) };
}

// OVER THE SHOULDER: a shooter's third-person camera, close behind the hero and off its right shoulder, its crosshair's
// line crossing the body's own `lead` metres out; the player's rounds go from the muzzle to the point under the
// crosshair (weapon.converge), so what the crosshair is on is what is hit, a wall the gun cannot clear included.
// `standOff: 0`: the page stands this camera's eye where the rule puts it (follow-pull-in.js), not the stand-off a chase
// keeps short of it: the eye the rounds converge from (the simulation's camera) is the eye the player sees, and the
// hero stands in the frame. With the stand-off the page drew the eye on the hero's head, the hero under the frame and
// the crosshair off the rounds' line (2026-11-08, the combat tester)
// `mouseLook`: the mouse turns and pitches the hero (the level's rule `turnMode: 'look'`, levels.js), A and D step aside,
// a click fires and the right button aims, as in first person; before, A and D turned it and only a pad's trigger fired
export const SHOULDER = Object.freeze({ dist: 2.8, height: 1.8, shoulder: 0.75, lookH: 1.55, lead: 10, lerp: 16, pitchFollow: 1, standOff: 0, mouseLook: true });
export const shoulderOf = (camera, hero) => (hero && camera === 'third-person' ? SHOULDER : null);

/** A deathmatch's legend: fire, and on the shooter pole its feet and its kit. */
export function deathmatchLegend(quick) {
  if (quick.arms) return [ARMS_LEGEND, ...(quick.pole === undefined ? [] : deathmatchLegend({ ...quick, arms: undefined }).split(' · ').slice(1))].join(' · ');
  if (quick.pole === undefined) return 'click  fire';
  const P = shooterPole(quick.pole);
  return ['click  fire', quick.weapons ? '1-4  a gun picked up · R  the next' : null, P.move.jump ? `Space  jump${P.move.airJumps ? ' (twice)' : ''}` : null, P.move.dash ? 'F F  dash' : null, P.abilities.heal ? 'Q  heal' : null, P.abilities.ultimate ? 'X  ultimate' : null].filter(Boolean).join(' · ');
}

// the seconds each supply takes to come back (an arena's item timing)
export const ITEM_BACK = Object.freeze({ health: 20, ammo: 15, armor: 25, overdrive: 45, weapon: 30 });
/** A deathmatch's supplies, from its arena's (placed by risk, tunnel-arena.js): health and rounds always, armor on the
 * shooter pole, the overdrive where the pole has an ultimate (the stylized end), the guns the arena serves when it asks
 * for weapons; each comes back after its ITEM_BACK. → [{ at, gives, respawn, slot? }] */
export function deathmatchDrops(quick, ends) {
  const P = quick.pole !== undefined ? shooterPole(quick.pole) : null;
  const keep = (g) => g === 'health' || g === 'ammo' || (P && g === 'armor') || (P && g === 'overdrive' && !!P.abilities.ultimate) || (quick.weapons && g === 'weapon');
  return ends.arena.drops.filter((d) => keep(d.gives)).map((d) => ({ at: d.at, gives: d.gives, respawn: ITEM_BACK[d.gives], ...(d.slot ? { slot: d.slot } : {}) }));
}
/** A deathmatch's loadout with weapons (weapon-roles.js): the pole's rifle in hand, each gun its arena laid to be
 * picked up after it; every slot carries its band (a mind takes the gun for the range). `eye`: the guns' height;
 * `converge`: the rounds go to the crosshair's point (over the shoulder). */
export function deathmatchLoadout(quick, ends, eye, converge = false) {
  const laid = [...new Set(ends.arena.drops.filter((d) => d.gives === 'weapon').map((d) => d.slot))];
  return roleLoadout(quick.pole, laid).map((c) => ({ ...c, weapon: { ...c.weapon, eye, ...(converge ? { converge: true } : {}) } }));
}

/** A deathmatch's two sides (mode team or control), or null: the player and every other bot red, the rest blue. */
export function deathmatchSides(quick) {
  if (!quick.mode || quick.mode === 'free-for-all') return null;
  const all = ['player', ...deathmatchBots(quick)];
  return { red: all.filter((_, k) => k % 2 === 0), blue: all.filter((_, k) => k % 2 === 1) };
}
/** A control match's point: the clear floor nearest the arena's middle (a blocker may stand on the middle itself). */
export function deathmatchPoint(ends) {
  const A = ends.arena, boxes = askBoxes(A.blocks), [cx, cy] = A.centre;
  const clear = (x, y) => !boxes.some((B) => x > B.min[0] - 1 && x < B.max[0] + 1 && y > B.min[1] - 1 && y < B.max[1] + 1);
  for (let r = 0; r <= A.half; r += 1) for (let k = 0; k < Math.max(1, Math.round(r * 2 * Math.PI)); k++) {
    const a = (k / Math.max(1, Math.round(r * 2 * Math.PI))) * 2 * Math.PI, x = r3(cx + r * Math.cos(a)), y = r3(cy + r * Math.sin(a));
    if (clear(x, y)) return [x, y, A.z ?? 0];
  }
  return [cx, cy, A.z ?? 0];
}
/** A deathmatch's bots' ids (quick.bots of them). */
export const deathmatchBots = (quick) => Array.from({ length: quick.bots ?? DEATHMATCH.bots }, (_, k) => `bot-${k + 1}`);

/** A deathmatch's cast, on its arena (ends.arena): the player on the first spawn, each bot on the next, all facing the
 * centre; every gun held right-handed (`hand`: past an edge on its right a shooter fires with less of itself out); the
 * bots match players (mind.js `frag`: fight whom they see, hunt the noise, strafe, peek an edge) on the navmesh.
 * `ref`: their figure; `hero`: the player has a body. → { figures, entities, pilot } (stageLevelOrder's `extra`). */
export function deathmatchCast(quick, ends, ref, { hero = false, camera, guns = null } = {}) {
  const A = ends.arena, bots = deathmatchBots(quick), figures = {}, entities = [];
  const face = (p) => r3(Math.atan2(A.centre[1] - p[1], A.centre[0] - p[0]));
  // on the shooter pole: every gun the pole's (the same for all), every body its hp, the bots' minds and the player's
  // feet the pole's (shooter-pole.js)
  const P = quick.pole !== undefined ? shooterPole(quick.pole) : null;
  // two sides: each body on its own base (the player first on red's), its side its team (allies pass through, minds
  // fight the other side and hold fire rather than shoot through a teammate); with control, the point their objective
  const S = deathmatchSides(quick), sideOf = (id) => (S ? (S.red.includes(id) ? 'red' : 'blue') : null);
  const spot = (id, k) => {
    if (!S) return A.spawns[k % A.spawns.length];
    const b = A.bases[sideOf(id) === 'red' ? 0 : 1], j = S[sideOf(id)].indexOf(id);
    return A.spawns[b[j % b.length]];
  };
  const teamRule = S ? { clearLine: true, ...(quick.mode === 'control' ? { objective: { at: deathmatchPoint(ends), radius: 2.5 } } : {}) } : {};
  bots.forEach((id, k) => {
    const at = spot(id, k + 1);
    figures[id] = libraryFigure(refAt(ref, k));
    entities.push({
      id, ...(S ? { team: sideOf(id) } : {}),
      rule: { ...teamRule, type: 'ai', mind: { motivation: 'frag', aggressiveness: 'bold', perception: 'memory', pathing: 'navmesh' }, peek: P ? P.mind.peek : true, sightRange: 40, sightCone: 1.2, memorySpan: 6, navCell: 0.5, standoff: 10, speed: P ? r3(P.move.speed * 0.75) : 3.4, turn: 3, dodge: P ? P.mind.dodge : false, ...(P ? { strafe: P.mind.strafe } : {}), ...(P?.mind.kit ? { kit: P.mind.kit } : {}), items: deathmatchDrops(quick, ends).map((d) => ({ at: d.at, gives: d.gives, back: d.respawn, ...(d.slot ? { slot: d.slot } : {}) })), ...(ends.arena.floors ? { floors: ends.arena.floors } : {}), ...(quick.weapons ? { loadout: deathmatchLoadout(quick, ends, 1.4), keepRange: true, perches: [...ends.arena.drops.filter((d) => d.slot === 'long').map((d) => d.at), ...(ends.arena.floors ?? []).map((f) => [r3((f.area[0] + f.area[2]) / 2), r3((f.area[1] + f.area[3]) / 2), f.z])] } : {}), burst: 0.3, pause: 1.2, eye: 0, stride: 1.6, collideRadius: 0.3, collideHeight: 1.7, step: 0.3 },
      weapon: P ? { ...P.weapon, eye: 1.4 } : { ...SHOOT.gun, range: 40, hand: 'right' },
      body: { type: 'figure-rig', figure: id, hittable: true, hp: P ? P.hp : SHOOT.foeHp, poise: P ? 6 : 2, radius: 0.6, egg: { ...PERSON, cz: PERSON.c } },
      transform: { pos: at, heading: face(at) },
    });
  });
  const s0 = spot('player', 0);
  // the player's feet: the pole's pace; past its jump threshold the platform rule (a jump, an air jump, a dash)
  // (with weapons it is the platform rule too: the rule that carries a loadout; short of the pole's jump, a hop a step high)
  // (a person on the platform rule walks: `walkSpeed`, the hero library's, so Z walks and F is no mech's thrust; the
  // dodge stays its double tap)
  const feet = !P ? {} : P.move.jump ? { type: 'platform', speed: P.move.speed, walkSpeed: PERSON_WALK, jumpSpeed: 8.5, airJumps: P.move.airJumps, dodge: !!P.move.dash }
    : quick.weapons || quick.arms ? { type: 'platform', speed: P.move.speed, walkSpeed: PERSON_WALK, jumpSpeed: 3.2, airJumps: 0, dodge: !!P.move.dash } : { speed: P.move.speed };
  const over = shoulderOf(camera ?? quick.camera, hero), conv = over ? { converge: true } : {};
  // (a carried kit, arms-kit.js: its rounds scaled to the pole's own gun, else the shooter's rifle)
  const kit = quick.arms ? heardKit(armsLoadout(quick.arms, P ? P.weapon : SHOOT.rifle, { eye: hero ? 1.5 : 0, hand: 'right', converge: !!over }), guns) : null;
  const pilot = {
    ...(S ? { team: 'red' } : {}),
    rule: { collideRadius: 0.3, collideHeight: 1.7, ...feet, ...(quick.weapons ? { loadout: deathmatchLoadout(quick, ends, hero ? 1.5 : 0, !!over) } : {}), ...(kit ? { loadout: kit, gunplay: true, knife: knifeOf(P ? P.hp : SHOOT.foeHp) } : {}) },
    weapon: kit ? kit[0].weapon : heardGun(P ? { ...P.weapon, eye: hero ? 1.5 : 0, ...conv } : { ...SHOOT.rifle, eye: hero ? 1.5 : 0, hand: 'right', ...conv }, guns),
    body: { hittable: true, radius: 0.5, egg: { ...PERSON, cz: hero ? PERSON.c : PERSON.c - 1.7 } },
    transform: { pos: [s0[0], s0[1], s0[2] + (hero ? 0 : 1.7)], heading: face(s0) },
  };
  return { figures, entities, pilot, ...(over ? { camera: over } : {}) };
}

/** A defence's cast and its building, on a stage: the foes asleep at the trail's end (as many as its waves send), a
 * tower asleep on each pad (beside the trail's beats, alternate sides), and a cue per pad that builds it for gold.
 * `refs`: { foe, tower } (their figures). → { figures, entities, play } (levels.js stageLevelOrder's `extra`). */
export function defendCast(quick, ends, refs) {
  const along = (ends.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead');
  const foes = DEFEND.perWave.slice(0, quick.waves ?? 3).reduce((a, b) => a + b, 0);
  const fig = libraryFigure, body = PERSON_BODY;
  const figures = {}, entities = [], cues = [];
  const x = ends.exit, back = along.length ? along[along.length - 1].at : ends.spawn, face = Math.atan2(back[1] - x[1], back[0] - x[0]);
  for (let k = 1; k <= foes; k++) {
    figures[`foe-${k}`] = foeFigure(refAt(refs.foe, k - 1), quick.foe);
    entities.push({ id: `foe-${k}`, dormant: true, team: 'wave', rule: { type: 'static', speed: 2.2, ...body }, body: { type: 'figure-rig', figure: `foe-${k}`, hittable: true, hp: DEFEND.hp, poise: 2, radius: 0.6 }, transform: { pos: [x[0], x[1], x[2]], heading: r3(face) } });
  }
  // the pads beside the road, on land level with it (the intent's road-to-base concern, lay-concerns.js padSites)
  const posts = beatPosts(ends, quick.pads ?? 4), pads = padSites(posts, ends);
  posts.forEach((p, k) => {
    const h = Math.atan2(p.from[1], p.from[0]), at = pads[k], id = `tower-${k + 1}`;
    figures[id] = fig(refAt(refs.tower, k));
    entities.push({
      id, dormant: true, team: 'defense',
      rule: { type: 'ai', mind: { motivation: 'sentry' }, foes: 'wave', range: 13, turnRate: 5, dodge: false, ...body },
      weapon: { fireClass: 'area', auto: false, cooldown: 0.7, damage: 1, range: 13, coreAngle: 4, assistAngle: 12, eye: 1.4 },
      body: { type: 'figure-rig', figure: id },
      transform: { pos: at, heading: r3(h + Math.PI) },
    });
    cues.push({
      id: `build-${k + 1}`, once: true,
      when: { use: { at, r: 2.2 }, prompt: `build a tower (${DEFEND.cost} gold)` },
      if: { var: 'gold', gte: DEFEND.cost },
      then: [{ add: 'gold', by: -DEFEND.cost }, { spawn: id }, { say: 'a tower stands', as: 'toast' }],
      else: { say: `a tower costs ${DEFEND.cost} gold`, as: 'toast' },
    });
  });
  return { figures, entities, pads, play: { cues } };
}

/** A collect's bag: what it picks up as an item, the inventory menu over the bag, opened on I (stageLevelOrder's
 * `extra`: its play and its key). */
export function bagPlay(quick) {
  const item = quick.pickup ?? 'gem';
  return {
    play: { items: { [item]: {} }, menus: [{ id: 'bag', kind: 'inventory', title: 'Bag' }], cues: [{ id: 'open-bag', when: { on: 'bag' }, then: { open: 'bag' } }] },
    inputs: [{ on: 'key', key: 'i', emit: { type: 'bag' } }],
  };
}

/**
 * A quick shooter's carried guns as the sound sheet hears them (sound-sheet.js gunSounds), or null: the kit's slots
 * (`arms`), else the one gun the goal hands the player (the pole's, or the shooter's rifle). A dogfight's craft and
 * guns laid on the floor (`weapons`) are not on the sheet. The casts lay each gun's sounds on it (`guns`), and the
 * level's audio carries their cues (goalAudio `cues`).
 */
export function quickGuns(G, quick) {
  if ((quick.goal !== 'shoot' && quick.goal !== 'deathmatch') || quick.craft !== undefined || quick.weapons !== undefined) return null;
  const P = quick.goal === 'deathmatch' && quick.pole !== undefined ? shooterPole(quick.pole) : null, base = P ? P.weapon : SHOOT.rifle;
  const slots = quick.arms ? armsLoadout(quick.arms, base, {}) : [{ name: 'rifle', weapon: base }];
  return gunSounds(G, slots, { quick });
}
// a gun with its own sounds laid on it (the page plays a weapon's `sfx` before the level's)
const heardKit = (kit, guns) => (guns ? kit.map((s) => (guns.sfx[s.name] ? { ...s, weapon: { ...s.weapon, sfx: guns.sfx[s.name] } } : s)) : kit);
const heardGun = (weapon, guns) => (guns?.sfx.rifle ? { ...weapon, sfx: guns.sfx.rifle } : weapon);

/**
 * A level's audio (null: none). A rhythm game's music, its beat said on the bus. Any other goal with `music`: a field
 * score under the level, every level sharing the game's identity (`game`, a seed); 'auto' asks score-suggest for the
 * mood the level's place (`manifest`) and play (the goal, `final`) call for, quiet when its place calls for none.
 * `sfx`: the level's action sounds (beats-world resolves 'auto' and the sheet against the level's own mechanics); for
 * 'sheet', `sheet` is the game's (sound-sheet.js sheetAudio, the runner's: it reads the whole game).
 * `cues`: more cues for a sheet level's book (its guns': quickGuns below). `engine`: its ride's engine (rideSound).
 */
export function goalAudio(quick, { manifest = {}, final = false, game, sheet: sheet0 = null, bed = null, cues = null, engine = null, score: cueScore = null } = {}) {
  // (a sheet game's guns: each gun's own cues in the level's book of cues, so the page's kernel carries their gestures)
  const sheet = sheet0 && cues ? { sheet: { ...sheet0.sheet, cues } } : sheet0;
  // (no `sfx` said and a sheet handed over: the game has a `sound` of its own, so its levels hear it: sound-sheet.js onSheet)
  const sfx = quick.sfx === undefined || quick.sfx === 'sheet' ? sheet : quick.sfx === 'auto' ? 'auto' : { auto: quick.sfx };
  // (a sheet game's level lays its environment's bed under the score: sound-sheet.js sheetBed, the runner's)
  // (and its ride's engine, a held voice by its speed: sound-sheet.js rideSound)
  const withSfx = (a) => (sfx || bed || engine ? { ...(a || {}), ...(sfx ? { sfx } : {}), ...(bed ? { bed } : {}), ...(engine ? { engine } : {}) } : a);
  if (quick.goal === 'rhythm') return withSfx({ soundtrack: `field:${quick.music ?? 'wayfarer'}`, beat: true });
  // (no `music` said: the level's score from the game's cue sheet, where the game has one: cue-sheet.js levelScore)
  if (quick.music === undefined) return withSfx(cueScore);
  const s = quick.music === 'auto' ? suggestScore(levelScoreContext(manifest, { goal: quick.goal, final })) : null;
  const mood = quick.music === 'auto' ? s?.mood : quick.music;
  const club = s?.style === 'club' || Object.prototype.hasOwnProperty.call(CLUB_MOODS, mood ?? '');
  const score = (m) => ({ score: { mood: m, ...(club ? { style: 'club' } : {}), ...(Number.isInteger(game) ? { game } : {}) } });
  // auto on a fight: the scene's own music, the fight's coming in with the tension (adaptive-music.js)
  return withSfx(mood ? { soundtrack: score(s?.explore ?? mood), ...(s?.explore ? { combat: score(mood) } : {}) } : null);
}

/** The store the goal needs (create_game's `store`): a campaign always; a bag to collect into; the hero's hp to lose. */
export function quickStore(quick) {
  return {
    slices: [
      ...(quick.goal === 'avoid' || quick.goal === 'battle' || quick.goal === 'shoot' ? [{ name: 'hero', kind: 'character', init: { stats: { hp: 100 } } }] : []),
      ...(quick.goal === 'collect' ? [{ name: 'bag', kind: 'inventory' }] : []),
      { name: 'campaign', kind: 'progression' },
    ],
  };
}
