/**
 * THE PITCH KEPT — a locked pitch with no level yet, given the starter first level that lets it be stored. A gameworld
 * begins with its first level (world.js), so a pitch the person agreed to would otherwise live only in the session that
 * made it. Locking is the explicit word: `rail.locked: true` on a book with no level asks for this, and nothing else
 * does. What is laid is a STARTER, said as one: the rail's own first reading, the creator's to edit or replace. Nothing
 * is built: a level is made by a run.
 *
 *   pitchStart(world, { title? }) → null | { world, laid: { by, levels, says } } | { unlaid: '<why>' }
 *     null     not a locked pitch with no level (nothing to do: the start readout answers as it always has)
 *     world    the written world with the starter under it: every key the creator wrote wins
 *     by       'platformer' (the platformer's rail: its first level and the flow that plays it, platformer-game.js),
 *              'action' (a stylish rail, style-meter.js STYLISH: the genre's first reading with two levels, the gothic
 *              town at night walked down its main street to its church (action-first-level.js actionTown) and through
 *              the church door the plan its pitch's words name (action-levels.js: catacombs, a tower, the citadel…; else
 *              the cathedral) fought room by room, action-first-level.js actionStarter, its hero on the realistic body in the duelist's coat, the rail's
 *              template kit, `arsenal: { from }`,
 *              and its style meter, `styleMeter: 'auto'`, the orbit camera and the starter's look) or
 *              'hijack-city' (Hijack City's: its district, story, law and shops, hijack-city.js) or
 *              'box' (a box variant of Galaxy Boy's rail: its template's box on its geocube, `cube` said: Vampire
 *              Sonata's castle on the gothic night, XenoJager's planet on its own, metroidvania/) or
 *              'pilot-school' (Pilot School's: its first lessons on one airfield, each graded, pilot-school.js) or
 *              'wolf-squadron' (Wolf Squadron's: its stages down a path, on a planet and in space, wolf-squadron.js),
 *              'rebel-storm' (Rebel Storm's: its missions flown from the cockpit, rebel-storm.js),
 *              'blaze-gunner' (Blaze Gunner's: its stages on a screen that scrolls on its own, blaze-gunner.js) or
 *              'warlords-of-mars' (Warlords of Mars's: its operations on Mars in an assault frame, warlords-of-mars.js) or
 *              'compose' (a first reading of the genre the rail starts from, compose.js, one level; a rail's own
 *              starter words where it has them: the party RPG's round, its levels; a rail's own hero where it has
 *              one: Ebon Spirits' Warrior, its sound and its score, RAIL_STARTS)
 *     unlaid   a rail with no starter the book lays yet, or a size that is not the designed game's: said, the pitch
 *              answered and not stored
 *
 * Pure: the same pitch lays the same starter.
 */
import { castingCall } from './foe-casting.js';
import { readRail, railOf, railSheet, variantOf } from './rails.js';
import { platformerStart } from './platformer-game.js';
import { hijackCityStart } from './hijack-city.js';
import { pilotSchoolStart } from './pilot-school.js';
import { wolfSquadronStart } from './wolf-squadron.js';
import { blazeGunnerStart } from './blaze-gunner.js';
import { rebelStormStart } from './rebel-storm.js';
import { warlordsOfMarsStart } from './warlords-of-mars.js';
import { ceresIsland, ceresBand } from './artesia.js';
import { composeGameworld } from './compose.js';
import { GENRES, readGenre } from './intent.js';
import { actionStarter, actionTown, moodOf } from './action-first-level.js';
import { vampireSonataStart } from './metroidvania/vampire-sonata.js';
import { xenoJagerStart } from './metroidvania/xeno-jager.js';
import { levelPlan, planOfWords } from './action-levels.js';
import { STYLISH } from './style-meter.js';
import { EBON_CHARACTERS, EBON_SOUND, EBON_MUSIC } from './ebon-levels.js';
import { TEMPLATE_ARSENALS } from './combos.js';
import { ACTION_OUTFITS } from '../outfit/styles.js';
import { HAIR_STYLE_NAMES, HAIR_KEYS } from '../polygonizer/humanoid-hair.js';

/** what a rail starts with of its own (its pole's), each laid where the pitch wrote none: Ebon Spirits' Warrior, a knight
 * in a great helm, and its sound and score (ebon-levels.js) */
// (its people take blows on their own rigs, `moves`: the Warrior's flinch his own stagger, feel/cards.js `hurt.flinch`)
// (and played on the orbit camera: W A S D move by the camera, the mouse or the right stick turn it, levels.js)
const RAIL_STARTS = Object.freeze({ 'ebon-spirits': Object.freeze({ characters: EBON_CHARACTERS, sound: EBON_SOUND, music: EBON_MUSIC, moves: true, camera: 'orbit' }) });
/** the box starters a box variant names (rails.js variants' `box.game`) */
const BOX_STARTS = Object.freeze({ 'vampire-sonata': vampireSonataStart, xenojager: xenoJagerStart });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// the workflow's own keys of a composed world: the starter brings its ground, never its review or its brief
const NOT_THE_STARTERS = ['id', 'name', 'mode', 'review', 'brief', 'made'];
const SAYS = 'a starter first level, laid so the pitch is kept: the rail\'s own first reading, theirs to edit or replace. Nothing is built yet';

// the words that name a genre to the composer: the first of its words the reader takes for it alone
const genrePrompt = (genre) => (GENRES[genre]?.words ?? []).map((w) => `a ${w} game`).find((p) => readGenre(p)?.id === genre) ?? null;

/** A world with its casting call's patch written (foe-casting.js castingCall: its foes, each level's stand and beats); a
 * world the call has nothing for, as it is. */
function withCast(W) {
  const C = castingCall(W);
  if (!C) return W;
  const out = structuredClone(W);
  for (const op of C.patch) {
    const k = op.path.split('/').slice(1).map((x) => x.replace(/~1/g, '/').replace(/~0/g, '~'));
    let x = out; for (const q of k.slice(0, -1)) x = x[q] ??= {};
    if (op.op === 'remove') delete x[k.at(-1)]; else x[k.at(-1)] = op.value;
  }
  return out;
}
export function pitchStart(world, { title } = {}) {
  if (!isObj(world) || world.levels !== undefined || !isObj(world.rail) || world.rail.locked !== true) return null;
  const P = readRail(world.rail), R = railOf(P.from), S = railSheet(P.from, P.variant ?? null);
  if (P.size !== undefined && P.size !== 'designed') return { unlaid: `a ${P.size} game is made in its own call (${S.sizes.find((z) => z.size === P.size)?.door ?? 'its door'}): it needs no starter` };
  if (!R.sizes.includes('designed')) return { unlaid: `${R.name} is not laid as a designed game yet: it reaches ${R.sizes.join(', ')}` };
  const named = { ...(title && world.name === undefined ? { name: title } : {}) };
  // a BOX variant (Galaxy Boy's: Vampire Sonata's castle, XenoJager's planet): its template's box on its geocube, the
  // box's look left to the cube (metroidvania/cube.js), its own feel; every key the creator wrote winning
  const V0 = P.variant ? variantOf(R, P.variant) : null;
  if (V0?.box) {
    // (a castle played a map a box, `box.castle`: its maps the megaworld's chain, castle.js segmentsOf)
    const { id: _id, name: _name, ...ground } = BOX_STARTS[V0.box.game](V0.box.castle ? { castle: V0.box.castle } : {});
    const W = { ...ground, ...world, ...named, ...(world.intent === undefined && R.handles.genres[0] ? { intent: { from: R.handles.genres[0] } } : {}) };
    return { world: W, laid: { by: 'box', variant: V0.id, cube: V0.box.cube, levels: Object.keys(W.levels), says: SAYS } };
  }
  const withFeel = { ...world, ...(world.feel === undefined && R.handles.pole ? { feel: R.handles.pole } : {}) };
  // the platformer's rail: its first level and the flow that plays it, as the words its start offers
  const plat = (() => { try { return platformerStart(withFeel); } catch { return null; } })();
  if (plat) {
    const W = { ...plat.world, ...withFeel, ...named };
    return { world: W, laid: { by: 'platformer', dimension: plat.dimension, levels: Object.keys(W.levels), says: SAYS } };
  }
  // Pilot School's rail: its first lessons on one airfield, each flown for its tasks and graded (pilot-school.js)
  if (R.id === 'pilot-school') {
    const PS = pilotSchoolStart({ ...withFeel, ...named });
    return { world: PS.world, laid: { by: 'pilot-school', levels: Object.keys(PS.world.levels), says: SAYS } };
  }
  // Wolf Squadron's rail: its stages down a path, a planet's canyon and a field of rocks, each to its boss (wolf-squadron.js)
  if (R.id === 'wolf-squadron') {
    const WS = wolfSquadronStart({ ...withFeel, ...named });
    return { world: WS.world, laid: { by: 'wolf-squadron', levels: Object.keys(WS.world.levels), says: SAYS } };
  }
  // Blaze Gunner's rail: its stages on a screen that scrolls on its own, each to its boss (blaze-gunner.js)
  if (R.id === 'blaze-gunner') {
    const BG = blazeGunnerStart({ ...withFeel, ...named });
    return { world: BG.world, laid: { by: 'blaze-gunner', levels: Object.keys(BG.world.levels), says: SAYS } };
  }
  // Rebel Storm's rail: its opening tour of missions, each a sector flown from the cockpit (rebel-storm.js)
  if (R.id === 'rebel-storm') {
    const RS = rebelStormStart({ ...withFeel, ...named });
    return { world: RS.world, laid: { by: 'rebel-storm', levels: Object.keys(RS.world.levels), says: SAYS } };
  }
  // Warlords of Mars's rail: its campaign, Terraformers: Warlords of Mars, the Survey then the Escort (warlords-of-mars.js)
  if (R.id === 'warlords-of-mars') {
    const WM = warlordsOfMarsStart({ ...withFeel, ...named });
    return { world: WM.world, laid: { by: 'warlords-of-mars', levels: Object.keys(WM.world.levels), says: SAYS } };
  }
  // Hijack City's rail: its own starter, the district, the story, the law and the shops (hijack-city.js)
  if (R.id === 'hijack-city') {
    const H = hijackCityStart({ ...withFeel, ...named });
    if (H) return { world: { ...H.world, ...(world.intent === undefined ? { intent: { from: 'open-city-crime' } } : {}) }, laid: { by: 'hijack-city', levels: Object.keys(H.world.levels), says: SAYS } };
  }
  // (a rail's own starter words where its genre's one level would not be its game: the party RPG's round, rails.js)
  const prompt = R.starter?.prompt ?? (S.starts ? genrePrompt(S.starts) : null);
  if (!prompt) return { unlaid: `${R.name} has no starter the book lays from its cube yet: write its first level (gameworld-guide), and the pitch is kept with it` };
  const name = world.name ?? title;
  const C = composeGameworld({ prompt, levels: R.starter?.levels ?? 1, ...(typeof name === 'string' && name.trim() ? { name } : {}), ...(Number.isInteger(world.seed) ? { seed: world.seed } : {}) });
  const starter = Object.fromEntries(Object.entries(C).filter(([k]) => !NOT_THE_STARTERS.includes(k)));
  const intent = world.intent === undefined ? { intent: C.intent ?? { from: S.starts } } : {};
  // a STYLISH rail: its genre's reading, its levels the town and a plan fought room by room, its kit, its meter, its
  // look; the composed level and what plays it (its links, its flow) left out, the town and the plan in their place
  if (STYLISH.includes(R.handles.pole)) {
    const said = [world.name, title, typeof world.brief === 'string' ? world.brief : JSON.stringify(world.brief ?? ''), JSON.stringify(world.rail?.departs ?? '')].join(' ');
    // (and the TOWN before it, the rail's level 1: a gothic old town at night walked down its main street to the church
    // on its square, whose door is the way in; the plan its words name, else the cathedral, level 2: action-first-level.js
    // actionTown)
    const planId = planOfWords(said) ?? 'cathedral', A = { ...levelPlan(planId), foes: actionStarter().foes }, T = actionTown();
    const { levels: _l, links: _k, flow: _f, ...ground } = starter;
    // (its hero dressed as the character action wardrobe's duelist: the long coat that fights, styles.js ACTION_OUTFITS)
    const H = ground.characters?.hero;
    // (on the realistic body, where the duelist's coat is cut away and its tails set by the pose: the composer's cast,
    // hair and colours kept)
    // (and drawn in the western tradition, the realistic body's proportions; the anime head's words left off, a face the
    // realistic head does not draw; its hair the realistic library's style nearest, its own controls kept)
    if (H?.looks) {
      const { head: _h, hair, ...looks } = H.looks, own = isObj(hair?.hair) ? hair.hair : typeof hair?.hair === 'string' ? { style: hair.hair } : {};
      const style = HAIR_STYLE_NAMES.includes(own.style) ? own.style : 'long', kept = Object.fromEntries(Object.entries(own).filter(([k]) => HAIR_KEYS.includes(k)));
      ground.characters = { ...ground.characters, direction: { ...(ground.characters.direction ?? {}), tradition: 'western' },
        hero: { ...H, looks: { ...looks, body: { ...(H.looks.body ?? {}), form: 'realistic' }, hair: { ...(hair ?? {}), hair: { ...kept, style } }, underlayer: { type: 'outfit', style: ACTION_OUTFITS[0] } } } };
    }
    // (the world's grade the town's night, tenebrae; the building keeps its plan's own over it, its rooms' light its plot)
    const B = { ...A.level, building: { ...A.level.building, grade: A.grade } };
    const W = { ...ground, camera: 'orbit', foes: { ...A.foes, ...T.foes }, fights: { ...T.fights, ...A.fights }, levels: { town: T.level, [planId]: B }, start: 'town',
      links: [{ from: 'town', to: planId, kind: 'gate' }], grade: moodOf('tenebrae', []).grade, ...(TEMPLATE_ARSENALS[R.handles.pole] ? { arsenal: { from: R.handles.pole } } : {}), styleMeter: 'auto', ...withFeel, ...named, ...intent };
    return { world: W, laid: { by: 'action', from: S.starts, levels: Object.keys(W.levels), says: SAYS } };
  }
  // (a rail with a start of its own, Ebon Spirits' Warrior, its sound and its score: laid where the pitch wrote none)
  const RS = RAIL_STARTS[R.handles.pole] ?? {}, cast = Object.fromEntries(Object.entries(RS).filter(([k]) => world[k] === undefined).map(([k, v]) => [k, structuredClone(v)]));
  const W0 = { ...starter, ...cast, ...withFeel, ...named, ...intent };
  // (a VARIANT's street words on each street the starter lays: the heroes' tuning on a beat-em-up's, rails.js variants)
  const V = P.variant ? variantOf(R, P.variant) : null;
  const W1 = V?.street ? { ...W0, levels: Object.fromEntries(Object.entries(W0.levels).map(([k, L]) => [k, isObj(L?.street) ? { ...L, street: { ...V.street, ...L.street } } : L])) } : W0;
  // (Fable of Artesia's game, CERES: the composed world, its one map replaced by the world's regions on an island, a
  // mandala round the castle on its mountain at its core, each region dense, artesia.js ceresIsland; built as its slice,
  // the coast road and Lagoona, the rest of the island on their horizons: CERES_SLICE)
  // (and its foes cast: Ceres's fights are designed, its goblin band stood on them as a composed world's are, foe-casting.js
  // castingCall: the call's patch written, where design_game's readout would otherwise offer it as a next step)
  // (and its bands over the cast: goblins that fall to two blows, more of them, artesia.js ceresBand)
  const W = R.id === 'fable-of-artesia' ? ceresBand(withCast(ceresIsland(W1))) : W1;
  return { world: W, laid: { by: 'compose', from: S.starts, ...(V ? { variant: V.id } : {}), levels: Object.keys(W.levels), says: SAYS } };
}
