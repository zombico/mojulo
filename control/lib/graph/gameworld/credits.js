/**
 * THE CREDITS — who made the game, read from the recipe. A game's roll is DERIVED, never written by hand: what the
 * creator did and what the studio did, read where each was recorded. Nothing here detects how a thing was made; a
 * contribution is the moment the studio kept it (material brought and placed, a verdict on a page), and every page no
 * one recorded a contribution on is the studio's.
 *
 *   credits?: { by?, depth?, studio?, agent?, extra?, thanks? }
 *     by      the creator's credited name: an alias, a tag (stamped from the operator's default when the world is first
 *             stored, so the same recipe rolls the same credits on any machine)
 *     depth   'quick' (unsaid): `A game by <by>`, `Made with <studio>` | 'detailed': the contributions as recorded
 *     studio  the mojulo version that built the game (x.y.z), stamped by each run, never by hand; absent, the studio
 *             unversioned
 *     agent   the operator's label for the agent beside the studio ('with Claude'); never guessed
 *     extra   [{ role, names }] lines written by hand (a voice actor, the playtesters), rolled after the derived ones
 *     thanks  words: the roll's thanks
 *
 *   What is read, in the roll's order (detailed):
 *     the head     Creative director: the pitch locked (rail.locked) or the creator's verdict on a pillar (what game it
 *                  is, the direction, the hero: production.js PILLARS); else Original concept: the ask was theirs
 *     game design  shared with the studio: the pitch locked, a verdict on what game it is, or a design document placed;
 *                  the document's maker beside the creator
 *     brought      each kind of material placed (intake.js), its kind's credit and its makers (an item's `by`, else the
 *                  creator); what was set aside is not in the game and is not credited
 *     supervised   a department's CREDIT_ROLES line, where the creator gave a verdict (approved or revise, in
 *                  `world.review`, stale or not: supervising a part is having directed it) on a part of one of its
 *                  chapters. A chapter with no review of its own is the studio's, unless something brought is placed
 *     the studio   ONE line, never crowding the roll: every department the world holds a chapter in
 *     extra        as written
 *   Quick rolls the head as `A game by` and the studio's line without its departments.
 *
 *   readCredits(v)              → v as the recipe holds it, checked (throws, teaching)
 *   CREDIT_ROLES                { <department>: '<supervision role>' }: a row per DEPARTMENTS (chapters.js)
 *   creditsOf(world)            → null (no `credits`: the roll as it always was) | { depth, roll: [{ role, names,
 *                                 from }], open? }: `from` the signals each line is read from ('rail', 'brief',
 *                                 'review:<part>', 'brought:<item>', 'studio', 'extra'), the readout's, never rolled;
 *                                 `open: ['by']` when the creator is not named yet (their lines wait for it)
 *   castOf(world)               → [{ role: 'Starring', names }] the hero (by the name the game calls it, `called`, else its
 *                                 name), the co-star and the cast the book names, or []
 *   creditedFront(world, front) → the front the game carries with its credits derived: its roll the derived lines, then
 *                                 the cast (the front's own lines where it rolls a cast, a heroes game's; else the
 *                                 book's). Absent `credits`, the front as given (none stays none); with them and no
 *                                 front, a front of the credits alone (the title's menu and the end card are where a
 *                                 roll is seen); a roll the world's own front writes is kept as written
 *   (a game manifest's own credits, an arena game's and the roll an export writes: game/game-credits.js)
 *
 * Pure: no database, no clock.
 */
import { DEPARTMENTS, chapterOfPart, chapterBook } from './chapters.js';
import { INTAKE_KINDS, INTAKE_KIND_IDS, readIntake, CREDIT_NAME_MAX } from './intake.js';
import { PILLARS } from './production.js';
import { STUDIO, STUDIO_VERSION, studioName } from '../game/game-credits.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const KEYS = ['by', 'depth', 'studio', 'agent', 'extra', 'thanks'];
export const CREDIT_DEPTHS = Object.freeze(['quick', 'detailed']);
/** The most lines a roll carries (game/play-front.js). */
export const ROLL_MAX = 60;
const THANKS_MAX = 280;
const VERSION = STUDIO_VERSION;
// (the verdicts that say the creator directed a part: an approval, or a part sent back with a note)
const DIRECTED = new Set(['approved', 'revise']);

/** The line a department's supervision is credited under. */
export const CREDIT_ROLES = Object.freeze({
  worlds: 'World and level supervision',
  characters: 'Character art direction',
  play: 'Gameplay supervision',
  foes: 'Foes and bosses supervision',
  cinematics: 'Story supervision',
  production: 'Production supervision',
  interface: 'Interface supervision',
  'level-design': 'Level design supervision',
  music: 'Music supervision',
});

const fail = (m) => new Error(`gameworld: credits${m}`);
const aName = (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= CREDIT_NAME_MAX;

export function readCredits(v) {
  if (!isObj(v)) throw fail(` is { ${KEYS.map((k) => `${k}?`).join(', ')} }: who made the game, read from the recipe (get_game_vocab({ id: 'gameworld-credits' }))`);
  for (const k of Object.keys(v)) if (!KEYS.includes(k)) throw fail(`.${k} is not part of the credits (${KEYS.join(', ')})`);
  if (v.by !== undefined && !aName(v.by)) throw fail(`.by is the creator's credited name: a name, an alias or a tag (${CREDIT_NAME_MAX} characters at most)`);
  if (v.depth !== undefined && !CREDIT_DEPTHS.includes(v.depth)) throw fail(`.depth is ${CREDIT_DEPTHS.join(' | ')}: a game by its creator and the studio, or the contributions as recorded`);
  if (v.studio !== undefined && !(typeof v.studio === 'string' && VERSION.test(v.studio))) throw fail('.studio is the mojulo version that built the game (x.y.z): a run stamps it, never a hand');
  if (v.agent !== undefined && !aName(v.agent)) throw fail(`.agent is the operator's label for the agent beside the studio ('with Claude'; ${CREDIT_NAME_MAX} characters at most)`);
  if (v.extra !== undefined && !(Array.isArray(v.extra) && v.extra.length <= ROLL_MAX && v.extra.every((r) => isObj(r) && Object.keys(r).every((k) => k === 'role' || k === 'names') && typeof r.role === 'string' && r.role.trim() && Array.isArray(r.names) && r.names.length && r.names.every(aName)))) {
    throw fail(`.extra is [{ role: '<words>', names: ['<name>', …] }, …] (${ROLL_MAX} at most): lines written by hand`);
  }
  if (v.thanks !== undefined && !(typeof v.thanks === 'string' && v.thanks.trim() && v.thanks.length <= THANKS_MAX)) throw fail(`.thanks is words (${THANKS_MAX} characters at most)`);
  return v;
}

const uniq = (xs) => [...new Set(xs.filter(Boolean))];

export function creditsOf(world) {
  if (!isObj(world) || world.credits === undefined) return null;
  const C = readCredits(world.credits);
  const by = C.by?.trim() ?? null, depth = C.depth ?? 'quick', studio = studioName(C);
  // (the creator's verdicts, in the part's order: an approval or a note, on a part some chapter answers)
  const verdicts = Object.keys(isObj(world.review) ? world.review : {}).filter((id) => isObj(world.review[id]) && DIRECTED.has(world.review[id].status) && chapterOfPart(id)).sort();
  const locked = isObj(world.rail) && world.rail.locked === true;
  const pillars = verdicts.filter((id) => PILLARS.includes(chapterOfPart(id).id));
  const directs = locked || pillars.length > 0;
  const head = directs
    ? { role: 'Creative director', from: [...(locked ? ['rail'] : []), ...pillars.map((id) => `review:${id}`)] }
    : { role: 'Original concept', from: [world.rail ? 'rail' : world.quick ? 'quick' : world.brief ? 'brief' : 'ask'] };
  const roll = [];
  const line = (role, names, from) => { const ns = uniq(names); if (ns.length) roll.push({ role, names: ns, from }); };

  if (depth === 'quick') {
    line('A game by', [by], head.from);
    line('Made with', [studio], ['studio']);
  } else {
    const intake = world.intake !== undefined ? readIntake(world.intake) : { none: true };
    const placed = intake.none ? [] : intake.items.filter((it) => it.placed);
    const maker = (it) => it.by ?? by;
    line(head.role, [by], head.from);
    // game design, shared: the creator where they set the game (the pitch locked, a verdict on what it is), a design
    // document's maker where one was placed, and the studio that wrote it out
    const designs = placed.filter((it) => it.kind === 'design'), setIt = locked || verdicts.includes('intent');
    const designers = uniq([...(setIt ? [by] : []), ...designs.map(maker)]);
    if (designers.length) roll.push({ role: INTAKE_KINDS.design.credit, names: [...designers, STUDIO], from: [...(locked ? ['rail'] : []), ...(verdicts.includes('intent') ? ['review:intent'] : []), ...designs.map((it) => `brought:${it.id}`)] });
    for (const kind of INTAKE_KIND_IDS) {
      if (kind === 'design') continue;
      const mine = placed.filter((it) => it.kind === kind);
      if (mine.length) line(INTAKE_KINDS[kind].credit, mine.map(maker), mine.map((it) => `brought:${it.id}`));
    }
    for (const D of DEPARTMENTS) {
      // (a verdict on what game it is credits the game design, above: never its department's supervision too)
      const parts = verdicts.filter((id) => id !== 'intent' && chapterOfPart(id).department === D.id);
      if (parts.length) line(CREDIT_ROLES[D.id], [by], parts.map((id) => `review:${id}`));
    }
    const held = new Set(chapterBook(world).map((c) => c.department));
    line(studio, DEPARTMENTS.filter((D) => held.has(D.id)).map((D) => D.name), ['studio']);
  }
  for (const r of C.extra ?? []) roll.push({ role: r.role.trim(), names: uniq(r.names.map((n) => n.trim())), from: ['extra'] });
  return { depth, roll, ...(by ? {} : { open: ['by'] }) };
}

export function castOf(world) {
  const Ch = isObj(world?.characters) ? world.characters : {};
  // (a hero is credited by the name the game calls it, `called` (characters.js), where it has one: its `name` is the
  // book's or the character it adopts)
  const names = [Ch.hero?.called ?? Ch.hero?.name, Ch.costar?.name, ...Object.values(isObj(Ch.cast) ? Ch.cast : {}).map((m) => m?.name)].filter((n) => typeof n === 'string' && n.trim()).map((n) => n.trim());
  return names.length ? [{ role: 'Starring', names: uniq(names) }] : [];
}

export function creditedFront(world, front) {
  const K = creditsOf(world);
  if (!K) return front;
  // (a game with credits and no front gets one of its own: the title's menu and the end card are where a roll is seen)
  if (!isObj(front)) front = {};
  // (a roll the world's own front writes is the creator's, kept as written)
  if (isObj(world.front?.credits) && Array.isArray(world.front.credits.roll)) return front;
  const given = isObj(front.credits) ? front.credits : {};
  const cast = Array.isArray(given.roll) && given.roll.length ? given.roll : castOf(world);
  const roll = [...K.roll.map(({ role, names }) => ({ role, names: [...names] })), ...cast].slice(0, ROLL_MAX);
  const thanks = world.credits.thanks?.trim() ?? given.thanks;
  return { ...front, credits: { ...given, roll, ...(thanks ? { thanks } : {}) } };
}
