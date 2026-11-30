/**
 * arsenal — a game's WEAPONS AND STRINGS (combos.js: the arsenal the practice room plays), written once on the world and
 * laid on every level's hero that strikes, so what is tuned in the room is what every level plays.
 *
 *   gameworld.arsenal: 'auto' | false | a template's id | { from: <template>, …edits } | a whole arsenal
 *     'auto'       the kit of the world's feel template (combos.js arsenalFor: the nearer template that has one); none
 *                  when its template has no kit
 *     a template   combos.js TEMPLATE_ARSENALS: fallen-angel (the stylish game), fable-of-artesia (the action-adventure),
 *                  ebon-spirits (the knight: every blow on the one stamina pool, poise a threshold)
 *     { from }     that template's kit with edits over it: `art`, `ranged` replaced; `timing`, `mp`, `juggle` merged;
 *                  `weapons` by id (a known id's `moves` merged move by move, a move `null` dropped; its `combos` by id,
 *                  `{ id, drop: true }` dropped; any other field replaced; `{ id, drop: true }` drops the weapon; a new
 *                  id added)
 *     an arsenal   { timing?, weapons, ranged?, juggle?, art?, mp? } as combos.js readArsenal reads it
 *     (either way a weapon written `{ shelf: '<row>', …edits }` is the weapon shelf's row with the edits over it,
 *     weapon-shelf.js: a second weapon held in the hand, the bo, the spear, the scythe, the hammer, the greatsword)
 *
 *   readGameArsenal(raw)   → raw, or throws naming what it takes (the world's read)
 *   arsenalOfGame(G)       → { arsenal, from: 'operator' | 'template' | 'feel' | 'bare', template?, holster?, why } or null
 *                            (`holster`: the bare hands' pistol carried in one, drawn or put away: combat-melee.js) (none written,
 *                            false, or 'auto' on a feel whose template has no kit)
 *   arsenalSuggestion(G)   → { suggest: 'auto', template, why } for a world that writes none, whose hero strikes and whose
 *                            feel's template has a kit; else null. Never laid unasked: a kit changes every level's bytes
 *   heroStrikes(G)         → the world's hero carries a right-hand item it strikes with (adornment.js BASIC_VERBS), or
 *                            fights bare-handed (bareHanded: its factions post a fight and it carries nothing; FISTS)
 *   armLevel(G, manifest)  → the level with the arsenal, as CARRIED (carried.js: the world's `loadout`), laid on each pilot that strikes (`rule.strikeContact`): the
 *                            weapons, the moveset, the sidearm; and on its foes the juggle's combo rules and their HEALTH
 *                            IN THE KIT'S STRINGS (below). Without an arsenal, or with no hero that strikes, the manifest
 *                            itself (zero bytes added)
 *
 * ONE SCALE: a world that writes an arsenal numbers its foes by its own kit, not by the foe shelf's frame (a blow of 20,
 * foes/vocab.js HERO; a blade deals a tenth of that). A foe's health is the strings its rank takes (STRINGS_BY_RANK: a
 * grunt one, an elite three and a half, a boss eleven) times what the kit's first light string deals on a blade of the
 * normal class (stringDamage: its moves' damage × the weapon's × HELD_STRIKE.normal's; a heavier blade fells sooner).
 *   stringDamage(A) → a number   ·   foeHealth(rank, A) → the hp a foe of that rank carries in a world armed with A
 *   bossPhases(mind) → the phases a boss's mind is given in such a world, or null (its own, below)
 *
 * Pure.
 */
import { TEMPLATE_ARSENALS, BASIC_ARSENAL, arsenalFor, readArsenal, lowerArsenal, lowerJuggle } from './combos.js';
import { factionFoeIds } from './factions.js';
import { HELD_STRIKE } from '../polygonizer/hero-swing.js';
import { genreHero } from './hero-rows.js';
import { AGGRESSIVENESS } from '../mind/vocab.js';
import { carriedOf } from './carried.js';
import { shelfWeapon } from './weapon-shelf.js';

/** The strings a foe of each rank takes to fall (mind/vocab.js RANKS), the action game's pace: a grunt to one, an elite to
 * three or four, a boss to ten or twelve. */
export const STRINGS_BY_RANK = Object.freeze({ minion: 1, elite: 3.5, miniboss: 6, boss: 11 });
/** What the kit's first light string deals: its first drawn weapon's first ground combo that opens on the light, its
 * moves' damage × the weapon's, on a blade of the normal class. */
export function stringDamage(A) {
  const W = A.weapons.find((x) => (x.figure ?? 'drawn') === 'drawn') ?? A.weapons[0];
  const c = W.combos.find((x) => !x.air && x.beats[0] === 'L') ?? W.combos.find((x) => !x.air) ?? W.combos[0];
  const per = c.moves.reduce((s, id) => s + (W.moves[id]?.damage ?? 1), 0);
  return per * (W.damage ?? 1) * HELD_STRIKE.normal.damage;
}
/** A FOE'S POISE in a world whose kit numbers it (combos.js `poise`): its rank's, refilled at the table's `regen` a second
 * once its `delay` has passed since the last chip (absent: the poise over 13 s, Elden Ring's stance): one scale, the
 * kit's, as its health is. No table: nothing (zero bytes). */
export function foePoise(e, A) {
  const P = A?.poise;
  if (!P || !e?.body) return {};
  const rank = e.rule?.mind?.rank ?? 'minion', poise = P[rank] ?? P.minion;
  return { poise, poiseRegen: P.regen ?? 13, poiseDelay: P.delay ?? Math.round((poise / 13) * 100) / 100 };
}
export const foeHealth = (rank, A) => Math.max(1, Math.round((STRINGS_BY_RANK[rank] ?? STRINGS_BY_RANK.minion) * stringDamage(A)));

// the tempers in their order (mind/vocab.js AGGRESSIVENESS levels), and the one that stuffs a raw swing with a charge
const TEMPERS = Object.keys(AGGRESSIVENESS).sort((a, b) => AGGRESSIVENESS[a].level - AGGRESSIVENESS[b].level);
const stuffs = (a) => !!AGGRESSIVENESS[a]?.knobs?.tackleGuard;
/** A BOSS'S PHASES IN A WORLD THAT PLAYS STRINGS. A boss steps its temper up as its health falls (worlds/controllable/
 * mind.js `phasesOf`: one temper up under two thirds, relentless under a third), and one temper up from `bold` is the
 * opportunist, whose counter stuffs every swing it sees and is beaten only by a roll: the mind the casting call keeps
 * away from a hero that plays strings (foe-casting.js `counters`), come back at two thirds of the boss's health. So in a
 * world armed with a kit the boss's phases are written out, each stepping to the next temper that answers a string by
 * being cut. Null where the mind writes its own phases, is no boss, or never steps into the counter (its default kept).
 *   bossPhases(mind) → [{ below, aggressiveness, rule?, shift }] | null */
export function bossPhases(mind) {
  if (!isObj(mind) || mind.rank !== 'boss' || Array.isArray(mind.phases)) return null;
  const at = Math.max(TEMPERS.indexOf(mind.aggressiveness ?? 'bold'), 1), last = TEMPERS.length - 1;
  const next = TEMPERS[Math.min(at + 1, last)];
  if (!stuffs(next)) return null;
  const up = TEMPERS.slice(at + 1).find((a) => !stuffs(a)) ?? TEMPERS[at];
  return [{ below: 2 / 3, aggressiveness: up, shift: 1 }, { below: 1 / 3, aggressiveness: TEMPERS[last], rule: { meleeSeek: true }, shift: 1.2 }];
}

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const no = (m) => { throw new Error(`gameworld: arsenal ${m}`); };
const TEMPLATES = Object.keys(TEMPLATE_ARSENALS);
const TAKES = `'auto' (the feel template's kit), false, a template (${TEMPLATES.join(', ')}), { from: <template>, …edits }, or an arsenal { weapons, … }`;

/** a weapon's or a combo's list, edited by id (`{ id, drop: true }` drops one; a known id merged by `merge`; a new one added) */
function byId(base, edits, merge, at) {
  if (!Array.isArray(edits)) no(`${at} is a list of edits by id`);
  const out = base.map((x) => ({ ...x }));
  for (const [i, E] of edits.entries()) {
    if (!isObj(E) || typeof E.id !== 'string' || !E.id) no(`${at}[${i}] is { id, … } (drop: true drops it)`);
    const k = out.findIndex((x) => x.id === E.id);
    if (E.drop === true) { if (k < 0) no(`${at}[${i}]: no '${E.id}' to drop (${base.map((x) => x.id).join(', ')})`); out.splice(k, 1); continue; }
    if (k < 0) out.push(E); else out[k] = merge(out[k], E);
  }
  return out;
}
function mergeWeapon(W, E) {
  const { moves, combos, ...rest } = E, out = { ...W, ...rest };
  if (moves !== undefined) {
    if (!isObj(moves)) no(`weapons '${W.id}'.moves is { <id>: a move's fields over the kit's, or null to drop it }`);
    const M = { ...W.moves };
    for (const [id, m] of Object.entries(moves)) { if (m === null) delete M[id]; else M[id] = isObj(M[id]) && isObj(m) ? { ...M[id], ...m } : m; }
    out.moves = M;
  }
  if (combos !== undefined) out.combos = byId(W.combos, combos, (c, e) => ({ ...c, ...e }), `weapons '${W.id}'.combos`);
  return out;
}
/** a template's kit with edits over it (see the header) */
function editedKit(raw) {
  const { from, ...E } = raw;
  if (!TEMPLATE_ARSENALS[from]) no(`.from is a template with a kit (${TEMPLATES.join(', ')}), not '${from}'`);
  const K = structuredClone(TEMPLATE_ARSENALS[from]);
  for (const k of Object.keys(E)) if (!['timing', 'weapons', 'ranged', 'juggle', 'art', 'mp', 'switch', 'clang', 'stamina', 'poise'].includes(k)) no(`edit '${k}' is not part of an arsenal (timing, weapons, ranged, juggle, art, mp, switch, clang, stamina, poise)`);
  const out = { ...K, ...(E.art !== undefined ? { art: E.art } : {}), ...(E.ranged !== undefined ? { ranged: E.ranged } : {}), ...(E.switch !== undefined ? { switch: E.switch } : {}), ...(E.clang !== undefined ? { clang: E.clang } : {}), ...(E.stamina !== undefined ? { stamina: E.stamina } : {}) };
  // (timing, mp, the juggle and the poise table merged over the kit's; null drops the kit's)
  for (const k of ['timing', 'mp', 'juggle', 'poise']) {
    if (E[k] === undefined) continue;
    if (E[k] === null) { delete out[k]; continue; }
    if (!isObj(E[k])) no(`.${k} is an object merged over the kit's, or null to drop it`);
    out[k] = { ...(K[k] ?? {}), ...E[k] };
  }
  // (ranged replaced; null or [] none)
  if (E.ranged === null || (Array.isArray(E.ranged) && !E.ranged.length)) delete out.ranged;
  if (E.weapons !== undefined) out.weapons = byId(K.weapons, Array.isArray(E.weapons) ? E.weapons.map(shelfWeapon) : E.weapons, mergeWeapon, 'weapons');
  return out;
}
/** the arsenal a written value names (undefined for 'auto') */
function arsenalOf(raw) {
  if (typeof raw === 'string') {
    if (!TEMPLATE_ARSENALS[raw]) no(`is ${TAKES}; '${raw}' is none of them`);
    return structuredClone(TEMPLATE_ARSENALS[raw]);
  }
  if (!isObj(raw)) no(`is ${TAKES}`);
  return raw.from !== undefined ? editedKit(raw) : Array.isArray(raw.weapons) && raw.weapons.some((W) => isObj(W) && W.shelf !== undefined) ? { ...raw, weapons: raw.weapons.map(shelfWeapon) } : raw;
}
const say = (e) => e.message.replace(/^combos: /, '');

/** A world's written arsenal, read (throws naming what it takes); returns it as written. */
export function readGameArsenal(raw) {
  if (raw === undefined || raw === null || raw === false || raw === 'auto') return raw;
  const A = arsenalOf(raw);
  try { readArsenal(A); } catch (e) { no(`${raw.from ? `(from ${raw.from}) ` : ''}${say(e)}`); }
  return raw;
}

/** The arsenal every level of a world lays on its hero, or null. */
export function arsenalOfGame(G) {
  const own = G?.arsenal;
  // (bare hands, the default of a hero that must fight and carries nothing: its fists)
  // (and where its city sells rounds, shops.js `guns`, the pistol the bare hands carry empty: CITY_PISTOL)
  if ((own === undefined || own === null) && bareHanded(G)) return { arsenal: { ...structuredClone(FISTS), ...(G?.shops?.guns ? { ranged: [cityPistol()] } : {}) }, ...(G?.shops?.guns ? { holster: true } : {}), from: 'bare', why: `its hero must fight and carries nothing: its fists${G?.shops?.guns ? ', and a pistol carried empty, its rounds bought at the gun shop' : ''}` };
  if (own === undefined || own === null || own === false) return null;
  if (own === 'auto') {
    const K = arsenalFor(G.feel);
    return K ? { arsenal: structuredClone(K.arsenal), from: 'feel', template: K.template, why: `its feel's template plays the ${K.template} kit` } : null;
  }
  readGameArsenal(own);
  const template = typeof own === 'string' ? own : own.from ?? null;
  return { arsenal: arsenalOf(own), from: template ? 'template' : 'operator', ...(template ? { template } : {}), why: typeof own === 'string' ? `the ${own} kit` : own.from ? `the ${own.from} kit with the operator's edits` : 'the operator\'s arsenal' };
}

/** THE BODY'S OWN BLOW (adornment.js BASIC_VERBS 'strike'): the hero carries a right-hand item it strikes with */
const carriesBlow = (G) => (G?.characters?.hero?.adornment?.items ?? []).some((it) => it.slot === 'right' && (it.serves ?? []).includes('strike'));
/** BARE HANDS: a world whose hero must fight (its factions post a fight, factions.js) and carries nothing to strike or
 * shoot with fights with its FISTS, the default weapon: the body's own strikes (the jab, the cross, the hook, the
 * uppercut), the kit's fist drawn on the hero as it stands. Carrying a blade or a gun, or writing an arsenal, is the
 * world's own word and stands over it. */
// (a hero must fight where its factions post a fight, where the law can come for it, or where it can buy a gun)
export const bareHanded = (G) => !carriesBlow(G) && (factionFoeIds(G?.factions).length > 0 || !!G?.law || !!G?.shops?.guns) && !(G?.characters?.hero?.adornment?.items ?? []).some((it) => it.slot === 'right' && (it.serves ?? []).includes('shoot'));
/** THE CITY'S PISTOL (shops.js `guns`): the bare hands' sidearm, carried empty, its rounds bought at the gun shop; three
 * rounds put a minion down, a dozen to the magazine. */
export const cityPistol = () => ({ id: 'pistol', name: 'Pistol', mode: 'auto', rof: 3, damage: Math.round((foeHealth('minion', FISTS) / 3) * 100) / 100, impact: 6, range: 35, magazine: 12, reload: 1.4, hand: 'right', reserve: 0, loaded: 0 });
export const FISTS = Object.freeze({ timing: BASIC_ARSENAL.timing, weapons: [{ ...BASIC_ARSENAL.weapons.find((W) => W.id === 'fist'), figure: 'drawn' }] });
export const heroStrikes = (G) => carriesBlow(G) || bareHanded(G);

/** What `arsenal: 'auto'` would lay on a world that writes none (see the header). */
export function arsenalSuggestion(G) {
  if (!G || G.arsenal !== undefined || !heroStrikes(G)) return null;
  const K = arsenalFor(G.feel);
  return K ? { suggest: 'auto', template: K.template, why: `its feel's template has a kit (${K.template}): its weapons, strings, specials and sidearm, as the practice room plays them` } : null;
}

/** The level with the world's arsenal laid on its hero that strikes and its foes (see the header). */
export function armLevel(G, manifest) {
  const R = arsenalOfGame(G);
  const ents = Array.isArray(manifest?.entities) ? manifest.entities : null;
  if (!R || !ents) return manifest;
  // (every body a seat plays the hero on, seats.js: the hero and its seats' copies, each that strikes)
  const strikes = (e) => !!(e && e.pilotable && Array.isArray(e.rule?.strikeContact));
  if (!ents.some(strikes)) return manifest;
  // (a weapon shows on the figure it names: the sheathed one, the fist's, only on an action hero that sheathes its blade,
  // levels.js actionHero; on any other hero the arsenal's sheathed weapons are left in the rack)
  // (what the hero CARRIES of it, carried.js: the world's loadout; none written, all of it, as always. The foes are
  // numbered by the whole kit, below: one scale whatever is in hand)
  const carried = carriedOf(G, R.arsenal);
  const drawnOnly = { ...carried, weapons: carried.weapons.filter((W) => (W.figure ?? 'drawn') === 'drawn') };
  const lowered = new Map();
  const arm = (e) => {
    const A = e.rule.combat?.sheathed ? carried : drawnOnly;
    if (!A.weapons.length) return e;
    if (!lowered.has(A)) lowered.set(A, lowerArsenal(A));
    const weapons = lowered.get(A), side = weapons[0].sidearm;
    // (a pistol carried in a holster, the open city's: drawn or put away, combat-melee.js `holster`; a stylish kit's
    // blows that only clang, `clang`)
    return { ...e, rule: { ...e.rule, weapons, moveset: weapons[0].moveset, ...(side ? { weapon: side.weapon } : {}), ...(side && R.holster ? { holster: true } : {}), ...(R.arsenal.clang ? { clang: true } : {}) } };
  };
  // (the JUGGLE's rules on each foe's body: its hitstun, its air time, its recovery; a foe that writes its own keeps it)
  const combo = R.arsenal.juggle ? lowerJuggle(R.arsenal.juggle).combo : null;
  // (each foe's health in the kit's strings, by its rank: one scale)
  const foe = (e) => {
    if (!(e && e.team === 'foes' && e.body && Number.isFinite(e.body.hp))) return e;
    // (times its genre row's share, where its game's foes are made harder: hero-rows.js `foes.hp`)
    const body = { ...e.body, hp: Math.round(foeHealth(e.rule?.mind?.rank ?? 'minion', R.arsenal) * (genreHero(G)?.foes?.hp ?? 1)), ...(combo && e.body.combo === undefined ? { combo } : {}), ...foePoise(e, R.arsenal) };
    // (a boss's phases never step into the counter a string cannot answer: bossPhases)
    const phases = bossPhases(e.rule?.mind);
    return { ...e, body, ...(phases ? { rule: { ...e.rule, mind: { ...e.rule.mind, phases } } } : {}) };
  };
  const entities = ents.map((e) => (strikes(e) ? arm(e) : foe(e)));
  return { ...manifest, entities };
}
