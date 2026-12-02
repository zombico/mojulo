/**
 * THE FOLK: a town's people, grown from its lots. A town already says who lives in it: each lot's use roots a person
 * (roles.js ROOTS: a shop its keeper, a tower its captain), and each person implies others: the people they GROW (the
 * household over the counter, the master's apprentice, the captain's watch) and the people they SEEK (a supplier for
 * the counter, a hall for the watch to answer to). Make one villager and one shopkeeper and the rest becomes obvious:
 * the egocube cast's fractal (egocube/cast.js, docs/egocube.md "The fractal") turned from story relations to the town's.
 *
 *   readFolk(spec)                                  → { seed?, cap, pool, domicile?, domiciles? } or throws, naming the known words
 *     pool       how many people each body pool mints as themselves (bodies.js)
 *     say        { <person path | role>: text | [text, …] | [{ if?, say }, …] } the operator's words in place of the line
 *                book's (lines.js), or pages said as the story moves on: the first whose `if` holds (pages.js)
 *     sidequests [{ id, giver, steps, … }] checklists the folk give, and the chains they make (sidequests.js)
 *     recurring  { <id>: { role, name? } } the people met in every town (RECURRING below)
 *     day        true | { start?, rate? } the folk keep a day on the level's clock (routines.js), which the level then has
 *     domicile   one house shape for every house ('D + 0', 'D + P', 'D of F (P + Cx)', 'D + Cx': domicile.js)
 *     domiciles  { <lot key>: shape } a house's own, over `domicile`
 *   folkOfTown(town, { seed?, setting?, folk? })    → the folk sheet
 *     town     a designed town (era/out-town.js designTown): its `lots` (use, route, side, s or front, band) and seed
 *     setting  the game's (egocube/setting.js): its era, tradition and lean load every roll
 *   placeholderLine(person, slot)                   → '[Keeper: greeting]': a line's slot, never its words
 *
 * The sheet: { seed, heartbeat?, people, domiciles, needs, gaps, unrooted, capped }
 *   people    [{ path, lot, use, role, title, as, parent, service, uniform, room, slots, sheet, recurring?, name? }] in
 *             lot order, a
 *             lot's first person then the people it grows. `sheet` is the person's Egocube (egocube.js rollEgocube).
 *   domiciles [{ lot, dweller, shape, notation, asked, partner, children }] each house whose dweller is in town: its
 *             shape rolled from the dweller's age on the house's own die (or asked), `partner` and `children` the paths
 *             of those the cap let in
 *   needs     [{ role, need, roles, why, met, who }] each role's seeks, read against the whole town; `who` the lots'
 *             first people who seek it. An unmet one is an OPEN NEED: advice, never a refusal.
 *   gaps      [{ service, missing, who }] the services in town whose work nothing runs yet (services.js)
 *   unrooted  [{ lot, use }] lots whose use roots no one (a castle's)
 *   capped    how many people the cap left out. Every lot's first person comes before anyone's household, so a
 *             cap leaves no counter unkept: it takes the grown, the last lots' first.
 *
 * THE FRACTAL. A person's path is their lot's key and their place under its first person (`lane:left:12.4/keeper`,
 * `…/townie/child-2`), and their Egocube is rolled on the folk seed and that path alone, so a person never depends on
 * another lot: a town only grows, and adding a lot changes no one already there (under a cap, it may take a
 * household's place). Children share their dweller's ancestry (the born channel); every other facet is the person's
 * own. Pure and deterministic.
 */
import { usedAs } from '../era/town-trades.js';
import { rollEgocube } from '../egocube/egocube.js';
import { mulberry32 } from '../vegetation/grow.js';
import { ROLES, ROOTS, RELATIONS, FOLK_PULL } from './roles.js';
import { SERVICES } from './services.js';
import { readSidequests } from './sidequests.js';
import { isPaged, readPages } from './pages.js';
import { readDay } from './routines.js';
import { wardrobeOf, WARDROBES } from './garb.js';
import { readDomicile, rollDomicile, notationOf, SHAPES, DWELLER, partnerLean, childLean } from './domicile.js';

export const FOLK_KEYS = Object.freeze(['seed', 'cap', 'domicile', 'domiciles', 'pool', 'say', 'sidequests', 'recurring', 'day', 'life', 'named', 'dress', 'vary']);
const RECURRING_ID = /^[a-z][a-z0-9-]{0,23}$/;
export const FOLK_CAP = Object.freeze({ default: 60, max: 400 });
// how many people a body pool mints as themselves (bodies.js): a quick game's crowd is three faces (CAST_POOL)
export const FOLK_POOL = Object.freeze({ default: 3, max: 8 });
// a household, a rank: at most this many grown under one person
const MAX_GROWN = 4;

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hash = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };

/** A recipe's `folk`, checked. `true` or absent is every default. */
export function readFolk(spec) {
  if (spec === undefined || spec === true) return { cap: FOLK_CAP.default, pool: FOLK_POOL.default };
  if (!isObj(spec)) throw new Error(`folk: give true or { ${FOLK_KEYS.join(', ')} }`);
  for (const k of Object.keys(spec)) if (!FOLK_KEYS.includes(k)) throw new Error(`folk: '${k}' is not a folk word (${FOLK_KEYS.join(', ')})`);
  if (spec.seed !== undefined && !(Number.isInteger(spec.seed) && spec.seed > 0)) throw new Error('folk: seed is a whole number above 0 (the town\'s, when left out)');
  const cap = spec.cap ?? FOLK_CAP.default;
  if (!(Number.isInteger(cap) && cap >= 1 && cap <= FOLK_CAP.max)) throw new Error(`folk: cap is a whole number from 1 to ${FOLK_CAP.max} (how many people at most; ${FOLK_CAP.default} when left out)`);
  const domicile = spec.domicile !== undefined ? readDomicile(spec.domicile) : undefined;
  if (spec.domiciles !== undefined && !isObj(spec.domiciles)) throw new Error('folk: domiciles is { <lot key>: a domicile } (a house\'s own shape, over domicile)');
  const domiciles = spec.domiciles ? Object.fromEntries(Object.entries(spec.domiciles).map(([k, d]) => [k, readDomicile(d)])) : undefined;
  const pool = spec.pool ?? FOLK_POOL.default;
  if (!(Number.isInteger(pool) && pool >= 1 && pool <= FOLK_POOL.max)) throw new Error(`folk: pool is a whole number from 1 to ${FOLK_POOL.max} (how many people each body pool mints as themselves; ${FOLK_POOL.default} when left out)`);
  if (spec.say !== undefined && !(isObj(spec.say) && Object.values(spec.say).every((v) => (typeof v === 'string' && v) || isPaged(v) || (Array.isArray(v) && v.length && v.every((t) => typeof t === 'string' && t))))) {
    throw new Error('folk: say is { <person path | role>: text | [text, …] | [{ if?, say }, …] }: the words a person (or every person of a role) says in place of the line book\'s, or their pages, the first whose if holds said (pages.js)');
  }
  // (pages read whole here, so a page's slip is named at once)
  if (spec.say !== undefined) for (const [who, v] of Object.entries(spec.say)) if (isPaged(v)) readPages(v, `.${who}`);
  const recurring = spec.recurring !== undefined ? readRecurring(spec.recurring) : undefined;
  const named = spec.named !== undefined ? readNamed(spec.named) : undefined;
  const dress = spec.dress !== undefined ? readDress(spec.dress) : undefined;
  if (spec.vary !== undefined && typeof spec.vary !== 'boolean') throw new Error('folk: vary is true (each person\'s figure their build\'s and their own) or false');
  // (life: false, the people keep still where they stand; by default each one not looked for potters about its door)
  if (spec.life !== undefined && typeof spec.life !== 'boolean') throw new Error('folk: life is false for people who keep still where they stand (by default they potter about their doors)');
  return { ...(spec.seed !== undefined ? { seed: spec.seed } : {}), cap, pool, ...(domicile ? { domicile } : {}), ...(domiciles ? { domiciles } : {}), ...(spec.say ? { say: spec.say } : {}), ...(spec.sidequests ? { sidequests: readSidequests(spec.sidequests) } : {}), ...(recurring ? { recurring } : {}), ...(spec.day !== undefined && spec.day !== false ? { day: readDay(spec.day) } : {}), ...(spec.life === false ? { life: false } : {}) , ...(named ? { named } : {}), ...(dress ? { dress } : {}), ...(spec.vary ? { vary: true } : {}) };
}

/**
 * RECURRING: the people met in every town, the Officer Jenny of a game. `{ <id>: { role, name? } }`: in each town that has
 * that role, its first person of the role is them (a second of one role, its second), rolled at `folk/recurring/<id>`
 * on the GAME's seed, never the town's: one face, one name, everywhere. What they wear is each town's (its cloth, its
 * service's uniform), and so is their house: a cousin in every town. A role whose people head no lot roots none.
 */
export function readRecurring(R) {
  const roots = [...new Set(Object.values(ROOTS))];
  if (!isObj(R) || !Object.keys(R).length) throw new Error('folk: recurring is { <id>: { role, name? } }: the people met in every town that has their role');
  return Object.fromEntries(Object.entries(R).map(([id, r]) => {
    if (!RECURRING_ID.test(id)) throw new Error(`folk: recurring '${id}' is a lowercase id ("jenny"), up to 24 letters`);
    if (!isObj(r)) throw new Error(`folk: recurring.${id} is { role, name? }`);
    for (const k of Object.keys(r)) if (!['role', 'name', 'he', 'she'].includes(k)) throw new Error(`folk: recurring.${id}.${k} is not a recurring word (role, name, he, she)`);
    // (he and she: their name for the pole they are rolled, as a named person's (readNamed): the game's seed decides it)
    const nm = (v) => typeof v === 'string' && v.trim() && v.length <= 40;
    if ((r.he !== undefined || r.she !== undefined) && !(nm(r.he) && nm(r.she) && r.name === undefined)) throw new Error(`folk: recurring.${id} names them by name, or by he + she (each up to 40 letters), not both`);
    if (!roots.includes(r.role)) throw new Error(`folk: recurring.${id}.role is a role a town's lot is for (${roots.join(', ')})`);
    if (r.name !== undefined && !(typeof r.name === 'string' && r.name.trim() && r.name.length <= 40)) throw new Error(`folk: recurring.${id}.name is what the talk box calls them, up to 40 letters`);
    return [id, { role: r.role, ...(r.name ? { name: r.name.trim() } : {}), ...(r.he ? { he: r.he.trim(), she: r.she.trim() } : {}) }];
  }));
}

/**
 * NAMED: the people of a place by name, a game's own (its witnesses' neighbours, its innkeepers, its smiths). `{ <place>:
 * { <role>: name | [name, …] | { name | he + she, say? } } }`: in a town of that place, the first person of the role is the
 * name (`he` and `she`: the one for the pole the person was rolled, so a smith rolled a woman is not called a man's name)
 * (a list: the first of the role the first name, the second the second …), and with `say` their own words, a text, a
 * list or pages (pages.js), in place of the line book's. A place is a level's id, or the level and one of its stages
 * (`<level>/<node>`: a region's village and its town are stages of one level), the stage's over the level's. A
 * recurring person keeps their own name; a role a town has none of names no one. Pure: names and words, no dice.
 */
const NAMED_PLACE = /^[a-z][a-z0-9-]{0,47}(\/[A-Za-z0-9+]{1,16})?$/;
export function readNamed(N) {
  const roles = Object.keys(ROLES), err = (m) => new Error(`folk: named${m}`);
  if (!isObj(N) || !Object.keys(N).length) throw err(' is { <place>: { <role>: name | [name, …] | { name, say? } } }: the people of a place by name');
  return Object.fromEntries(Object.entries(N).map(([place, R]) => {
    if (!NAMED_PLACE.test(place)) throw err(`: '${place}' is a level's id, or a level and its stage's node ('lagoona', 'lagoona/A')`);
    if (!isObj(R)) throw err(`.${place} is { <role>: name | [name, …] | { name, say? } }`);
    return [place, Object.fromEntries(Object.entries(R).map(([role, v]) => {
      const at = `.${place}.${role}`;
      if (!roles.includes(role)) throw err(`${at}: '${role}' is not a role (${roles.join(', ')})`);
      const one = (x, a) => {
        const o = typeof x === 'string' ? { name: x } : x, nm = (v) => typeof v === 'string' && v.trim() && v.length <= 40;
        if (!isObj(o) || !(o.name !== undefined ? nm(o.name) && o.he === undefined && o.she === undefined : nm(o.he) && nm(o.she))) throw err(`${a} is a name (what the talk box calls them, up to 40 letters), or { name | he + she, say? } (he and she: the name for each pole the person may be rolled)`);
        for (const k of Object.keys(o)) if (!['name', 'he', 'she', 'say'].includes(k)) throw err(`${a}.${k} is not part of a named person (name, he, she, say)`);
        if (o.say !== undefined) { const ok = (typeof o.say === 'string' && o.say) || isPaged(o.say) || (Array.isArray(o.say) && o.say.length && o.say.every((t) => typeof t === 'string' && t)); if (!ok) throw err(`${a}.say is text | [text, …] | pages: their own words`); if (isPaged(o.say)) readPages(o.say, `${a}.say`); }
        return { ...(o.name !== undefined ? { name: o.name.trim() } : { he: o.he.trim(), she: o.she.trim() }), ...(o.say !== undefined ? { say: o.say } : {}) };
      };
      return [role, Array.isArray(v) ? (v.length ? v.map((x, k) => one(x, `${at}[${k}]`)) : (() => { throw err(`${at} is a list of at least one name`); })()) : [one(v, at)]];
    }))];
  }));
}

/** A town's people named for its place (readNamed's, `level` and `node` the stage's): → { folk, say } — the folk with
 * each named person's `name`, and the words keyed by their paths, over the folk's own `say`. Recurring people as they
 * were. No table for the place: the folk as it was. */
/** A place's wardrobe (folk/garb.js WARDROBES): one for every town, or by place as `named` keys them (a level, or a level
 * and its node) → the word, or { <place>: word } */
export function readDress(D) {
  if (typeof D === 'string') return wardrobeOf(D);
  if (!isObj(D) || !Object.keys(D).length) throw new Error(`folk: dress is a wardrobe (${Object.keys(WARDROBES).join(', ')}) or { '<level>' | '<level>/<node>': wardrobe }`);
  return Object.fromEntries(Object.entries(D).map(([at, w]) => {
    if (!NAMED_PLACE.test(at)) throw new Error(`folk: dress.${at}: a level's id, or its id and a node ('lagoona/F')`);
    return [at, wardrobeOf(w)];
  }));
}
/** the wardrobe a stage's town wears (readDress's): its node's, else its level's, else the world's; null for none */
export const dressAt = (dress, { level, node = null } = {}) => (!dress ? null : typeof dress === 'string' ? dress : (node ? dress[`${level}/${node}`] : undefined) ?? dress[level] ?? null);

export function nameFolk(folk, named, { level, node = null } = {}) {
  const T = named ? { ...(named[level] ?? {}), ...(node ? named[`${level}/${node}`] ?? {} : {}) } : {};
  if (!Object.keys(T).length) return { folk, say: null };
  const seen = {}, say = {};
  const people = folk.people.map((p) => {
    if (p.recurring) return p;
    const k = seen[p.role] = (seen[p.role] ?? -1) + 1, n = T[p.role]?.[k];
    if (!n) return p;
    if (n.say !== undefined) say[p.path] = n.say;
    return { ...p, name: n.name ?? (p.sheet?.facets?.pole === 'female' ? n.she : n.he) };
  });
  return { folk: { ...folk, people }, say: Object.keys(say).length ? say : null };
}

/** A lot's key: its frontage and where along it (the farm's and the square's, where they stand). */
export function lotKey(l) {
  const at = Number.isFinite(l.s) ? l.s : Array.isArray(l.front) ? l.front.join(',') : null;
  if (at === null) throw new Error('folk: a lot names where it stands (s along its route, or its front)');
  return `${l.route}:${l.side}:${at}`;
}

/** Two leans as one: each value's weights multiplied. */
function leanOf(...leans) {
  const out = {};
  for (const L of leans) for (const [facet, w] of Object.entries(L ?? {})) {
    out[facet] ??= {};
    for (const [v, x] of Object.entries(w)) out[facet][v] = (out[facet][v] ?? 1) * x;
  }
  return out;
}

/** How many a grow makes on this lot: a number, or by its storeys (`band`, the heartbeat's), on the lot's own die. */
function grownCount(n, lot, rand) {
  if (Number.isInteger(n)) return Math.min(MAX_GROWN, n);
  const [lo, hi] = Array.isArray(lot.band) ? lot.band : [1, 1];
  return Math.min(MAX_GROWN, Math.max(0, lo - 1 + Math.floor(rand() * (hi - lo + 2))));
}

/** A line's slot as the box shows it until the operator gives the words. */
export const placeholderLine = (person, slot) => `[${person.title}: ${slot}]`;

function personOf({ path, lot, key, roleId, as = null, parent = null, lean = null, recurring = null }, { seed, gameSeed, setting }) {
  const role = ROLES[roleId], rel = as ? RELATIONS[as] : null, service = role.service ? SERVICES[role.service] : null;
  const facets = { ...role.facets, ...(rel?.born && parent ? { ancestry: parent.sheet.facets.ancestry } : {}) };
  // (one met in every town is rolled on the game's seed at their own id: the same sheet wherever they stand)
  const roll = recurring ? { seed: gameSeed, path: `folk/recurring/${recurring.id}` } : { seed, path: `folk/${path}` };
  const sheet = rollEgocube({ facets, ...roll, ...(setting ? { setting } : {}), lean: leanOf(role.lean, rel?.lean, lean), pull: { ...FOLK_PULL, ...role.pull } });
  return {
    path, lot: key, use: lot.use, ...(lot.trade ? { trade: lot.trade } : {}), role: roleId, title: role.title, as, parent: parent?.path ?? null,
    service: role.service ?? null, uniform: service?.uniform ? role.service : null, room: service?.room ?? (isObj(role.room) ? role.room[usedAs(lot)] : role.room) ?? null,
    slots: [...role.slots, ...(service?.slots ?? [])], sheet, ...(recurring ? { recurring: recurring.id, ...(recurring.name ? { name: recurring.name } : recurring.he ? { name: sheet.facets?.pole === 'female' ? recurring.she : recurring.he } : {}) } : {}),
  };
}

export function folkOfTown(town, { seed, gameSeed, setting, folk } = {}) {
  if (!isObj(town) || !Array.isArray(town.lots)) throw new Error('folk: give a designed town (era/out-town.js designTown): its lots root its people');
  const F = readFolk(folk);
  const s = F.seed ?? seed ?? town.seed ?? 1;
  const ctx = { seed: s, gameSeed: gameSeed ?? s, setting };
  // each role's recurring people, in the order written: the first of the role in a town is the first of them
  const recur = {}, met = {};
  for (const [id, r] of Object.entries(F.recurring ?? {})) (recur[r.role] ??= []).push({ id, ...r });
  const unrooted = [], lots = [];
  for (const lot of town.lots) {
    const key = lotKey(lot), roleId = (lot.trade && ROOTS[lot.trade]) || ROOTS[lot.use];
    if (!roleId) { unrooted.push({ lot: key, use: lot.use }); continue; }
    const role = ROLES[roleId];
    // the lot's own die for how many it grows, apart from every roll
    const rand = mulberry32(hash(`${s}::folk::${key}::grows`));
    const grows = role.grows.map((g) => ({ ...g, n: grownCount(g.n, lot, rand) }));
    // a house's dweller is rolled first: their age says what the house can be (domicile.js), on the house's own die
    const recurring = recur[roleId]?.[met[roleId] = (met[roleId] ?? -1) + 1] ?? null;
    const first = personOf({ path: `${key}/${roleId}`, lot, key, roleId, lean: role.house ? DWELLER : null, recurring }, ctx);
    const asked = role.house ? F.domiciles?.[key] ?? F.domicile : undefined;
    const house = role.house ? { ...(asked ?? rollDomicile(first.sheet.facets.age, mulberry32(hash(`${s}::folk::${key}::domicile`)), lot.band)), asked: !!asked } : null;
    const members = house ? [...(SHAPES[house.shape].partner ? [{ as: 'partner', path: 'partner' }] : []), ...Array.from({ length: house.children }, (_, i) => ({ as: 'child', path: `child-${i + 1}` }))] : [];
    lots.push({ lot, key, roleId, first, house, members, grows, kept: false, grown: [] });
  }
  // every lot's first person, then the households in lot order, while the cap lasts; past it, only counted
  let room = F.cap, capped = 0;
  for (const L of lots) {
    if (room > 0) { L.kept = true; room--; }
    else capped += 1 + L.members.length + L.grows.reduce((a, g) => a + g.n, 0);
  }
  const lean = { partner: partnerLean, child: childLean };
  for (const L of lots) {
    if (!L.kept) continue;
    const age = L.first.sheet.facets.age;
    const wants = [...L.members.map((m) => ({ ...m, role: 'townie', lean: lean[m.as](age) })), ...L.grows.flatMap((g) => Array.from({ length: g.n }, (_, i) => ({ as: g.as, path: `${g.as}-${i + 1}`, role: g.role })))];
    for (const w of wants) {
      if (room <= 0) { capped++; continue; }
      L.grown.push(personOf({ path: `${L.first.path}/${w.path}`, lot: L.lot, key: L.key, roleId: w.role, as: w.as, parent: L.first, lean: w.lean }, ctx));
      room--;
    }
  }
  const people = lots.flatMap((L) => (L.kept ? [L.first, ...L.grown] : []));
  const domiciles = lots.filter((L) => L.kept && L.house).map((L) => ({
    lot: L.key, dweller: L.first.path, shape: L.house.shape, notation: notationOf(L.house), asked: L.house.asked,
    partner: L.grown.find((p) => p.as === 'partner')?.path ?? null, children: L.grown.filter((p) => p.as === 'child').map((p) => p.path),
  }));
  // what each role seeks, read against everyone the town holds
  const held = new Set(people.map((p) => p.role));
  const needs = [];
  for (const [roleId, role] of Object.entries(ROLES)) {
    const who = people.filter((p) => p.role === roleId && !p.parent).map((p) => p.path);
    if (!who.length) continue;
    for (const k of role.seeks) needs.push({ role: roleId, need: k.need, roles: k.roles, why: k.why, met: k.roles.some((r) => held.has(r)), who });
  }
  const gaps = [];
  for (const [id, svc] of Object.entries(SERVICES)) {
    if (svc.status !== 'gap') continue;
    const who = people.filter((p) => p.service === id).map((p) => p.path);
    if (who.length) gaps.push({ service: id, missing: svc.missing, who });
  }
  return { seed: s, ...(town.heartbeat ? { heartbeat: town.heartbeat } : {}), people, domiciles, needs, gaps, unrooted, capped };
}
