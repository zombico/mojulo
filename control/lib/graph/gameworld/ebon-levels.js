/**
 * THE KNIGHT'S LEVELS — the Ebon Spirits rail's places (the God of War and Dark Souls game, Tolkien's world: a land the
 * Ebon Praetors corrupt), each a building fought room by room as Fallen Angel's are (action-levels.js), with a SHRINE
 * (a rest, tasks.js: the health full, the flasks refilled, where a death goes back to) in the room before the boss's, so
 * a death in the duel is a short walk back and a Praetor once felled is never fought again. Fewer foes than the stylish
 * game's rooms, and committed ones: the knight fights one or two at a time (God of War's two aggressors, the attack
 * tokens).
 *
 *   barrow        the barrow under its mound: the mouth, the long passage, the burial hall, a shrine, the king's tomb
 *                 (low, cold: wight-light)
 *   deep-hall     a dwarf hold cut in the rock: the gate, the hall of pillars, the bridge over the deep, a shrine, the
 *                 throne (the forge's cut stone: ember)
 *   watchtower    a ruined tower climbed a fight a floor: the base, the guard room, the shrine at the top of the stair,
 *                 the lookout (gloaming)
 *   elven-ruin    an elven city fallen to ruin: the porch, the colonnade, the court, a shrine, the sunken garden (the
 *                 arcane vault's worked stone, slender piers and gold: starlit)
 *   dead-temple   a temple of the dead in corpse-light: the porch, the long nave, the cloister, a shrine, the black
 *                 altar (wight-light)
 *   frost-hold    a hold on the high pass under snow: the gate, the barracks, the wall-walk, a shrine, the high court
 *                 (snowlight)
 *   drowned-abbey an abbey sunk in the dead marsh: the causeway, the flooded hall, the ossuary, a shrine, the chapter
 *                 house (the drowned shrine's stone: fenlight)
 *   fallen-keep   a keep the Praetors took: the gatehouse, the great hall, the armoury, the solar a shrine, the treasury
 *                 (ashen)
 *
 *   EBON_CAST         its bestiary: orcs that come on, orc archers, the barrow-wight that takes several blows, and the
 *                     Ebon Praetors (praetors.js), each fought in the plan its row names (`arena`; praetorOfLevel)
 *   EBON_FIGHTS       each kind's waves, by ROLE (fights.js castRoles: grunt, shooter, elite, boss), so a plan is the
 *                     cast's to fill
 *   EBON_LEVELS       id → the row: says, words, use (era/programs.js), rooms (sizes over the program's), cube, mood
 *                     (action-first-level.js LIGHT_MOODS), tasks ([room, kind] | [room, 'rest'] in the order walked)
 *   ebonLevelPlan(id, { mood?, walk? }) → { level, fights, grade, mood }: the level (`building`, `goal.tasks`), its
 *                     fights by room, the screen's grade. A level is the room and the battle: the boss's room laid
 *                     alone (era/programs.js `rooms.<room>.only`) and the Praetor's duel in it; `walk: true` the whole
 *                     building, fought room by room with a shrine (a rest task) before the duel
 *   ebonPlanOfWords(text) → the id of the first plan whose words the text says, else null
 *   EBON_HERO         the knight the player is: the Warrior, on the realistic body in plate, a great helm shut over the
 *                     face (no one's face: the player's), a sword and a shield, no powers; EBON_CHARACTERS the book's
 *                     characters with it (the western tradition); EBON_SOUND and EBON_MUSIC its sound (realistic) and
 *                     its score (the orchestra); ebonScoreCues(levels) each level's exploring piece by its plan's light
 *   praetorLook(id)   → { spec, door }: a Praetor's figure words baked in its arena's light, and its finish's door words
 *
 * Pure: words in, a recipe out.
 */
import { moodOf } from './action-first-level.js';
import { PRAETORS, PRAETOR_IDS, praetorEntry, praetorFigure, praetorDoor } from './praetors.js';

const f = Object.freeze;
// (the torches' light holds steady for 0.8 of their flames' flutter: a stone room lit by one torch otherwise pulses)
const EBON_STEADY = 0.8;
export const EBON_CAST = f({
  orc: f({ class: 'pursuer', skin: f({ people: 'orc' }) }),
  'orc-archer': f({ class: 'hunter', skin: f({ people: 'orc' }) }),
  wight: f({ class: 'brute', rank: 'elite', skin: f({ people: 'revenant' }) }),
  // (a dark knight, the boss of a plan whose Praetor is not designed yet: before the Praetors, so the boss's role is his)
  'dark-knight': f({ class: 'pursuer', rank: 'boss', skin: f({ people: 'revenant' }) }),
  // (and the Ebon Praetors (praetors.js), each its own entry: a level's boss is the one whose arena it is)
  ...Object.fromEntries(PRAETOR_IDS.map((id) => [id, f(praetorEntry(id))])),
});
// THE WARRIOR: the player's knight, no one in particular. A grown man on the realistic body under a gambeson the colour of
// old leather, dark steel plate over it (a knight's suit drawn close: its gorget worn, its trim brass) and a great helm
// shut over his face, one dark slit at the eyes and a brass bar down from it, so his face is never carried; a straight
// long sword in his right hand and a heater shield on his left arm (the knight's kit, combos.js EBON_ARSENAL: the guard is
// the shield's). His skin is the gambeson's colour, so a hand or the neck between the plates reads as the cloth under them. He has no powers: he does what his body does. His walk is heavy and composed
// (his sword a long blade, 100 cm where an arming sword's is 76 (equipment/compose.js HILTS one-hand): still one hand's,
// beside the shield, and its blows reach the further for it, world-kinds.js the held strike's reach its length and the arm)
export const SWORD_BLADE = 100;
const PLATE = f({ Top: '#3b3128', Bottom: '#2a2520', Panel: '#3b3128', Shoes: '#1e1915', Skin: '#3b3128', Plate: '#6f7479', Iron: '#2f3236', Trim: '#a8843f', Rivet: '#b89a5a', Leather: '#2a211b', Edge: '#8a8f94',
  Helmet: '#6f7479', HelmetTrim: '#a8843f', HelmetVisor: '#050506' });
export const EBON_HERO = f({
  called: 'Warrior',
  looks: f({
    body: f({ cast: 'male', form: 'realistic', physique: 'athletic' }),
    hair: f({ hair: f({ style: 'crop' }) }),
    colour: f({ palette: PLATE }),
    underlayer: f({ type: 'outfit', style: 'warden', dials: f({ ornament: 0 }) }),
  }),
  motion: f({ vibe: f(['heroic', 'heavy', 'composed']) }),
  actions: f({ none: true }),
  adornment: f({
    items: f([
      f({ id: 'sword', slot: 'right', build: f({ item: 'sword', style: 'historical', parts: f({ endLength: SWORD_BLADE }) }), serves: f(['strike']) }),
      f({ id: 'shield', slot: 'left', build: f({ item: 'shield', style: 'historical' }), serves: f(['strike']) }),
    ]),
    wear: f({ armor: f({ style: 'knight', wear: f(['gorget']), dials: f({ stylize: 0.4, mass: 0.95, ornament: 1 }) }), headgear: 'greatHelm' }),
  }),
});
export const EBON_CHARACTERS = f({ direction: f({ tradition: 'western' }), hero: EBON_HERO });
// ITS SOUND: steel and stone, never the mouth's foley (sound-sheet.js: the sheet solved from the knight's kit, its
// foes and its rooms, in the realistic style); ITS MUSIC: the orchestra (audio-direction.js: each level its exploring
// piece, its fights' and its Praetor's own on the boss's arena sealed, cue-sheet.js), the menus' crypt set, each level
// heard in its own space
export const EBON_SOUND = f({ style: 'realistic' });
export const EBON_MUSIC = f({ direction: f({ style: 'field', sfx: 'realistic', ui: 'crypt' }) });
// ITS PLACES SCORED: each plan's exploring piece by its light's mood (a level's own words would otherwise be its
// world's: a meadow's plains under a keep), the orchestra's moods (beats/field-score.js SCORE_MOODS)
export const EBON_SCORE = f({ ashen: 'tension', 'wight-light': 'sorrow', ember: 'night', gloaming: 'night', starlit: 'chapel', snowlight: 'highlands', fenlight: 'sorrow' });
/** The cue sheet's words for a game's Ebon levels ({ <level id>: <plan id> }): each level's exploring piece by its plan's
 * light (EBON_SCORE), as `music.cues` takes them */
export function ebonScoreCues(levels) {
  return Object.fromEntries(Object.entries(levels).map(([id, plan]) => [`level:${id}`, EBON_SCORE[EBON_LEVELS[plan].mood] ?? 'tension']));
}

/** the Praetor whose duel a plan holds (its row's `arena`), or null: its boss then the cast's */
export const praetorOfLevel = (id) => PRAETOR_IDS.find((p) => PRAETORS[p].arena === id) ?? null;

// (by role: a duel one grunt, learnt on; a melee two at a time, then a grunt beside the elite; a gallery an archer
// covering a grunt, then two archers; the boss alone)
export const EBON_FIGHTS = f({
  duel: f([f({ grunt: 1 })]),
  melee: f([f({ grunt: 2 }), f({ grunt: 1, elite: 1 })]),
  gallery: f([f({ grunt: 1, shooter: 1 }), f({ shooter: 2 })]),
  boss: f([f({ boss: 1 })]),
});

const GEN7 = (from, bones) => f({ from, era: 'gen-7', inside: f({ bones }) });
// the KEEP'S WALL: its reference's stone (geocube.js gothic-night) laid in finer, longer courses with thin joints close to
// the stone's own tone, so its walls read as dressed masonry at a Praetor's scale and not a child's blocks
// the BARROW'S WALL: the mound's own stone, wet: rubble laid in its earth, green-grey, its joints thin and soft
const BARROW_WALL = f({ bond: 'rubble', stone: [112, 120, 104], mortar: [86, 92, 80], rows: 7, cols: 4, radius: 0.35, shadow: 0.25, mortarThick: 0.05, bevel: 0.14, vary: 26, grain: 12 });
// the DEEP HALL'S PALETTE: a hold lit by its own fires, warm where the night's reference is cold: the rock a rust-brown,
// its accent the iron's red
const DEEP_PALETTE = f({ intent: 'a hold cut in black rock lit by its own fires', key: 'low', heat: 0.6, weight: 0.65, activity: -0.3, scheme: 'mono-accent', hues: f({ rock: 22, ground: 36, soil: 28, made: 24, sky: 18 }), lock: f({ accent: '#a8401c' }) });
// the TOWER'S WALL: a hill-stone, weathered warm under the dusk, laid as random ashlar, blocks large and small, its joints
// open and a little darker than the stone
const TOWER_WALL = f({ bond: 'ashlar', stone: [126, 118, 106], mortar: [98, 92, 84], rows: 6, cols: 3, radius: 0.12, shadow: 0.2, mortarThick: 0.05, bevel: 0.12, vary: 30, grain: 14 });
const KEEP_WALL = f({ mortar: [132, 132, 132], rows: 9, cols: 3, mortarThick: 0.04, shadow: 0.15, radius: 0.06, bevel: 0.08, accent: 0.1 });

export const EBON_LEVELS = f({
  barrow: f({ says: 'the barrow under its mound: the mouth, the long passage, the burial hall, a shrine, the king\'s tomb',
    words: ['barrow', 'barrows', 'mound', 'cairn', 'grave', 'wight', 'wights'], use: 'barrow', cube: f({ ...GEN7('gothic-night', 'catacomb'), surfaces: f({ wall: BARROW_WALL }) }), mood: 'wight-light',
    // (the king's tomb, Caillus's duel: raised to a hall's height under the mound, square under its oculus; the arena
    // formula's second room, docs/praetor-arenas.md)
    rooms: { tomb: { h: 11 } }, tasks: [['mouth', 'duel'], ['passage', 'gallery'], ['hall', 'melee'], ['shrine', 'rest'], ['tomb', 'boss']] }),
  'deep-hall': f({ says: 'a dwarf hold cut in the rock: the gate, the hall of pillars, the bridge over the deep, a shrine, the throne',
    words: ['dwarf', 'dwarves', 'dwarven', 'hold', 'mine', 'mines', 'deep', 'delving', 'forge', 'underhall'], use: 'deep-hall', cube: f({ ...GEN7('gothic-night', 'deep-forge'), palette: DEEP_PALETTE }), mood: 'ember',
    // (the throne room made a fighting pit, Volgoth's duel: 44 metres square and 16 high, the colosseum of the hold, its
    // sand about 34 metres across, room for his charges; the arena formula's third room, docs/praetor-arenas.md)
    rooms: { throne: { w: 44, d: 44, h: 16 } }, tasks: [['gate', 'duel'], ['hall', 'melee'], ['bridge', 'gallery'], ['shrine', 'rest'], ['throne', 'boss']] }),
  watchtower: f({ says: 'a ruined tower climbed a fight a floor: the base, the guard room, the shrine at the top of the stair, the lookout',
    words: ['watchtower', 'tower', 'spire', 'beacon', 'hill', 'ascent', 'summit'], use: 'tower', cube: f({ ...GEN7('gothic-night', 'gothic-stone'), surfaces: f({ wall: TOWER_WALL }) }), mood: 'gloaming',
    // (every floor over the base, its floor the base's; the stair long enough to climb a fight's storey: action-levels.js's tower)
    // (the lookout, Horthval's duel, at a Praetor's scale: 30 metres square under a 13-metre roof, room for his broad swing
    // and the fronts his hammer rolls out; the arena formula's fourth room, docs/praetor-arenas.md)
    rooms: { base: { w: 30, d: 30, h: 9 }, stair: { w: 8, d: 16 }, guard: { h: 7 }, lookout: { h: 13 } },
    tasks: [['base', 'melee'], ['guard', 'gallery'], ['top', 'rest'], ['lookout', 'boss']] }),
  'elven-ruin': f({ says: 'an elven city fallen to ruin: the porch, the colonnade, the court, a shrine, the sunken garden',
    words: ['elf', 'elves', 'elven', 'elvish', 'ruin', 'ruins', 'fallen city', 'garden'], use: 'elven-ruin', cube: GEN7('gothic-night', 'arcane-vault'), mood: 'starlit',
    rooms: {}, tasks: [['porch', 'duel'], ['colonnade', 'melee'], ['court', 'gallery'], ['shrine', 'rest'], ['garden', 'boss']] }),
  'dead-temple': f({ says: 'a temple of the dead in corpse-light: the porch, the long nave, the cloister, a shrine, the black altar',
    words: ['temple', 'shadow', 'shadows', 'dead', 'necromancer', 'necropolis', 'corpse', 'wraith', 'wraiths', 'altar'], use: 'dead-temple', cube: GEN7('gothic-night', 'gothic-nave'), mood: 'wight-light',
    rooms: {}, tasks: [['porch', 'duel'], ['nave', 'melee'], ['cloister', 'gallery'], ['shrine', 'rest'], ['altar', 'boss']] }),
  'frost-hold': f({ says: 'a hold on the high pass under snow: the gate, the barracks, the wall-walk, a shrine, the high court',
    words: ['snow', 'snowy', 'winter', 'frost', 'frozen', 'ice', 'pass', 'mountain', 'mountains', 'peak', 'peaks'], use: 'frost-hold', cube: GEN7('gothic-night', 'gothic-stone'), mood: 'snowlight',
    // (the barracks 20 m: a pack's ring round the knight's whole string asks 18.8)
    rooms: { barracks: { w: 20, d: 20 } }, tasks: [['gate', 'duel'], ['barracks', 'melee'], ['wall', 'gallery'], ['shrine', 'rest'], ['court', 'boss']] }),
  'drowned-abbey': f({ says: 'an abbey sunk in the dead marsh: the causeway, the flooded hall, the ossuary, a shrine, the chapter house',
    words: ['marsh', 'marshes', 'fen', 'fens', 'bog', 'swamp', 'mire', 'drowned', 'abbey', 'reaper', 'scythe'], use: 'drowned-abbey', cube: GEN7('gothic-night', 'drowned-shrine'), mood: 'fenlight',
    rooms: {}, tasks: [['causeway', 'gallery'], ['hall', 'melee'], ['ossuary', 'duel'], ['shrine', 'rest'], ['chapter', 'boss']] }),
  'fallen-keep': f({ says: 'a keep the Praetors took: the gatehouse, the great hall, the armoury, the solar a shrine, the treasury',
    words: ['keep', 'castle', 'fortress', 'stronghold', 'hold', 'lord'], use: 'keep', cube: f({ ...GEN7('gothic-night', 'gothic-stone'), surfaces: f({ wall: KEEP_WALL }) }), mood: 'ashen',
    // (action-levels.js's keep: the solar over the armoury and the treasury over the gatehouse, a storey up)
    // (the treasury the gatehouse's twin a storey up, its footprint the gatehouse's: long, and vaulted high, the duel's
    // hall at a Praetor's scale, about 24 by 34 metres under a 14-metre vault; the arena vertical slice, 1130)
    rooms: { gatehouse: { w: 24, d: 34, h: 9 }, hall: { w: 22, d: 20, h: 16 }, chapel: { drop: true }, armoury: { w: 16, d: 22, h: 9 }, stair: { w: 8, d: 16 }, solar: { h: 7 }, treasury: { h: 14 } },
    tasks: [['gatehouse', 'duel'], ['hall', 'melee'], ['armoury', 'gallery'], ['solar', 'rest'], ['treasury', 'boss']] }),
});
export const EBON_LEVEL_IDS = f(Object.keys(EBON_LEVELS));

const copy = (v) => JSON.parse(JSON.stringify(v));
/** a plan's level, its fights and its light: the creator's to change by name */
export function ebonLevelPlan(id, { mood = null, walk = false } = {}) {
  const P0 = EBON_LEVELS[id];
  if (!P0) throw new Error(`gameworld: no Ebon Spirits level plan '${id}' (${EBON_LEVEL_IDS.join(', ')})`);
  // (the level the room and the battle: the boss's room laid alone, the Praetor's duel its one task; `walk` the plan's
  // whole building, fought room by room to a shrine before the duel)
  const arena = walk ? null : P0.tasks.find(([, k]) => k === 'boss')?.[0] ?? null;
  const P = arena ? { ...P0, rooms: { ...P0.rooms, [arena]: { ...(P0.rooms[arena] ?? {}), only: true } }, tasks: P0.tasks.filter(([r]) => r === arena) } : P0;
  const rooms = P.tasks.map(([r]) => r), M = moodOf(mood ?? P.mood, rooms);
  // (its boss the Praetor whose arena it is, by its own id; else the cast's boss)
  const praetor = praetorOfLevel(id);
  const fights = Object.fromEntries(P.tasks.filter(([, k]) => k !== 'rest').map(([r, kind]) => [r, { kind, waves: kind === 'boss' && praetor ? [{ [praetor]: 1 }] : copy(EBON_FIGHTS[kind]) }]));
  const geocube = { ...copy(P.cube), light: { shade: M.shade } };
  return {
    mood: mood ?? P.mood, fights, grade: M.grade,
    level: { name: `The ${id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')}`, building: { use: P.use, ...(Object.keys(P.rooms).length ? { rooms: copy(P.rooms) } : {}), plot: M.plot, geocube, ...(M.air ? { ...M.air, ...(M.air.fire ? { fire: { ...M.air.fire, steady: EBON_STEADY } } : {}) } : {}), grade: copy(M.grade) },
      goal: { tasks: P.tasks.map(([r, k]) => (k === 'rest' ? { rest: true, at: r } : { fight: r, at: r })) } },
  };
}
/** the plan a pitch's words name, by its own words; null when none */
export function ebonPlanOfWords(text) {
  const t = ` ${String(text ?? '').toLowerCase().replace(/[^a-z]+/g, ' ')} `;
  return EBON_LEVEL_IDS.find((id) => EBON_LEVELS[id].words.some((w) => t.includes(` ${w} `))) ?? null;
}
/** a Praetor's LOOK as the run mints it: its figure's words baked in its arena's light (the plan's cube and shade, its
 *  finish's `materials` the cube's: the metals it wears, worn to the cube's age), and its finish's door words (bake, rim)
 *  in its spec, where the hero door reads them (beside it, a mint drops them); a figure that names its own cube keeps it.
 *  `door` names the door words it carries */
export function praetorLook(id) {
  const P = PRAETORS[id];
  if (!P) throw new Error(`gameworld: no Ebon Praetor '${id}' (${PRAETOR_IDS.join(', ')})`);
  const F = praetorFigure(id), M = P.finish?.materials, door = praetorDoor(id);
  const cube = F.geocube ? null : { ...ebonLevelPlan(P.arena).level.building.geocube, ...(M ? { materials: copy(M) } : {}) };
  return { spec: { ...F, ...(cube ? { geocube: cube } : {}), ...door }, door };
}
