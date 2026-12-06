/**
 * versus solver — design intent → a character recipe.
 *
 * A designer says who the fighter is (an archetype, a body, a few signature words); the solver fills the moveset
 * slots from the library and closes the rock-paper-scissors loop the archetype leaves open, writing down what each
 * word did. The recipe it returns is an ordinary recipe (versus-compile.js): the designer edits any slot after.
 *
 *   intent = { id, name?, archetype: 'all-rounder' | 'rushdown' | 'zoner' | 'grappler' | 'charge', tradition?, cast?, signature?: [words] }
 *   tradition: how the fighter was taught to strike (versus-traditions.js: boxing, karate, taekwondo, muay-thai, kung-fu,
 *              capoeira, savate, brawler): its guard, and its punches and kicks in every slot, its stance moved its way;
 *              without one, the archetype's lean of the genre's own moves
 *   signature words: kicks, punches, fire (a fireball), reversal (the invincible uppercut), grab (a command throw),
 *                    overhead (a leaping overhead), heavy, light
 *
 * Every fighter has the throw (the loop's third corner) and an answer to a jump: the reversal if it has one, an
 * anti-air normal at stand.H if it does not.
 *
 * An intent also carries what a designer adds after the solve, so a game's roster stays a few words:
 *   body?     { height, arm, leg, torso, girth }   the body over the cast (a character's measure, versus-character.js)
 *   stance?   { open, hips, tilt }   the stance over the archetype's (degrees: the chest open to the camera, the hips, the
 *             side tilt; versus-compile.js STANCE_DIALS)
 *   weapon?   a word (versus-library WEAPONS) or dials
 *   library?  the fighter's own specials and supers (versus-compile.js)
 *   normals?  { <slot>: family | { family, strength?, tune? } }      replaces the solved slot
 *   specials? { <dir>: id | { id, motion?, tune? } | null }           replaces (or, null, empties) a direction
 *   super?    id | { id, tune? }
 *   tune?     { <slot> | special.<dir> | super | throw: tune }          a tune onto what the solve chose
 */

import { FAMILIES, TRADITIONS } from './versus-traditions.js';
import { SPECIALS } from './versus-library.js';
import { STANCE_DIALS } from './versus-compile.js';

export const ARCHETYPES = Object.freeze({
  'all-rounder': {
    says: 'a fireball, the reversal and a rush: every answer, none the strongest',
    cast: 'heroic', lean: 'mixed', stance: { open: 45, hips: 28, tilt: 8 },
    specials: { neutral: 'fireball', forward: 'rising', back: 'rush' }, super: 'super-fireball',
    movement: {},
  },
  rushdown: {
    says: 'fast feet, an overhead and a rush: lives at close range, wins by pressure',
    cast: 'lithe', lean: 'light', stance: { open: 55, hips: 38, tilt: 10 },
    specials: { forward: 'rising', back: 'spin', down: 'leap' }, super: 'super-rush',
    movement: { hp: 950, walk: { f: 60, b: 44 }, dash: { f: { frames: 16, dist: 1250 } } },
  },
  zoner: {
    says: 'a fast fireball and long pokes: keeps the screen, weak up close',
    cast: 'heroic', lean: 'long', stance: { open: 50, hips: 32, tilt: 12 },
    specials: { neutral: 'fireball', forward: 'rising', back: 'spin' }, super: 'super-fireball',
    movement: { hp: 950, walk: { f: 46, b: 40 } },
  },
  charge: {
    says: 'a charged shot and a charged flip kick: sits back holding down-back, owns the ground, every jump answered',
    cast: 'heroic', lean: 'mixed', stance: { open: 40, hips: 24, tilt: 6 },
    specials: { neutral: 'boom', forward: 'flash' }, super: 'super-fireball',
    movement: { walk: { f: 46, b: 44 } },
  },
  grappler: {
    says: 'a command throw and a big body: walks in slowly, one read takes a third of the bar',
    cast: 'brute', lean: 'heavy', stance: { open: 32, hips: 18, tilt: 4 },
    specials: { neutral: 'grab', back: 'rush', down: 'leap' }, super: 'super-grab',
    movement: { hp: 1100, walk: { f: 42, b: 34 }, dash: { f: { frames: 22, dist: 900 } }, jump: { vy: 116 } },
  },
});

// a lean's normal per slot; signature words swap families in or out
const LEANS = Object.freeze({
  mixed: { 'stand.L': 'jab', 'stand.M': 'straight', 'stand.H': 'roundhouse', 'crouch.L': 'crouch-jab', 'crouch.M': 'low-kick', 'crouch.H': 'sweep', 'air.L': 'air-punch', 'air.M': 'air-kick', 'air.H': 'air-stomp' },
  light: { 'stand.L': 'jab', 'stand.M': 'hook', 'stand.H': 'front-kick', 'crouch.L': 'crouch-jab', 'crouch.M': 'low-kick', 'crouch.H': 'sweep', 'air.L': 'air-punch', 'air.M': 'air-kick', 'air.H': 'air-kick' },
  long: { 'stand.L': 'jab', 'stand.M': 'front-kick', 'stand.H': 'roundhouse', 'crouch.L': 'crouch-jab', 'crouch.M': 'crouch-punch', 'crouch.H': 'sweep', 'air.L': 'air-punch', 'air.M': 'air-kick', 'air.H': 'air-stomp' },
  heavy: { 'stand.L': 'jab', 'stand.M': 'hook', 'stand.H': 'uppercut', 'crouch.L': 'crouch-jab', 'crouch.M': 'crouch-punch', 'crouch.H': 'sweep', 'air.L': 'air-punch', 'air.M': 'air-stomp', 'air.H': 'air-stomp' },
});

const KICK_FOR = { jab: 'knee', straight: 'front-kick', hook: 'roundhouse', uppercut: 'roundhouse', 'crouch-jab': 'low-kick', 'crouch-punch': 'low-kick', 'air-punch': 'air-kick' };
const PUNCH_FOR = { knee: 'jab', 'front-kick': 'straight', roundhouse: 'uppercut', 'low-kick': 'crouch-punch', 'air-kick': 'air-punch', 'air-stomp': 'air-punch' };

export const SIGNATURES = Object.freeze({
  kicks: 'kicks where a punch would be',
  punches: 'punches where a kick would be',
  fire: 'a fireball at neutral',
  reversal: 'the invincible uppercut at forward',
  grab: 'a command throw at neutral (or down)',
  overhead: 'a leaping overhead at down',
  heavy: 'a heavier body: more health, slower feet',
  light: 'a lighter body: less health, quicker feet',
});

/** Intent → { recipe, notes } (notes: what each word did, in order). */
export function solveFighter(intent = {}) {
  const arch = ARCHETYPES[intent.archetype ?? 'all-rounder'];
  if (!arch) throw new Error(`versus: archetype '${intent.archetype}' is one of ${Object.keys(ARCHETYPES).join(', ')}`);
  const words = intent.signature ?? [];
  for (const w of words) if (!SIGNATURES[w]) throw new Error(`versus: signature '${w}' is one of ${Object.keys(SIGNATURES).join(', ')}`);
  const notes = [`${intent.archetype ?? 'all-rounder'}: ${arch.says}`];
  const trad = intent.tradition === undefined ? null : TRADITIONS[intent.tradition];
  if (intent.tradition !== undefined && !trad) throw new Error(`versus: tradition '${intent.tradition}' is one of ${Object.keys(TRADITIONS).join(', ')}`);
  if (trad) notes.push(trad.says);
  const normals = { ...(trad ? trad.normals : LEANS[arch.lean]) };
  const specials = { ...arch.specials };
  const mv = JSON.parse(JSON.stringify(arch.movement));

  const swap = (table, word) => {
    for (const [slot, fam] of Object.entries(normals)) {
      if (table[fam] && sameStance(fam, table[fam])) { normals[slot] = table[fam]; notes.push(`${word}: ${slot} ${fam} → ${table[fam]}`); }
    }
  };
  // a tradition swaps among its own moves: each punch for a kick it throws at the same stance (or the other way)
  const swapWithin = (want, word) => {
    const pool = [...new Set([...Object.values(trad.normals), ...trad.families])];
    let swapped = 0;
    for (const [slot, fam] of Object.entries(normals)) {
      if (KIND_OF(fam) === want) continue;
      const to = pool.find((f) => KIND_OF(f) === want && sameStance(f, fam) && !Object.values(normals).includes(f));
      if (to) { normals[slot] = to; swapped++; notes.push(`${word}: ${slot} ${fam} → ${to}`); }
    }
    if (!swapped) notes.push(`${word}: ${intent.tradition} throws no ${want === 'kick' ? 'kicks' : 'punches'} where it would swap one`);
  };
  if (words.includes('kicks')) (trad ? swapWithin('kick', 'kicks') : swap(KICK_FOR, 'kicks'));
  if (words.includes('punches')) (trad ? swapWithin('punch', 'punches') : swap(PUNCH_FOR, 'punches'));
  if (words.includes('fire') && !Object.values(specials).includes('fireball')) {
    const at = specials.neutral ? (specials.down ? 'back' : 'down') : 'neutral';
    if (specials.neutral && at !== 'neutral') { specials[at] = specials.neutral; }
    specials.neutral = 'fireball';
    notes.push('fire: a fireball at neutral');
  }
  if (words.includes('reversal') && specials.forward !== 'rising') { specials.forward = 'rising'; notes.push('reversal: the rising uppercut at forward'); }
  if (words.includes('grab') && !Object.values(specials).includes('grab')) {
    const at = specials.neutral ? 'down' : 'neutral';
    specials[at] = 'grab';
    notes.push(`grab: a command throw at ${at}`);
  }
  if (words.includes('overhead') && !Object.values(specials).includes('leap')) { specials.down = 'leap'; notes.push('overhead: a leaping overhead at down'); }
  if (words.includes('heavy')) { mv.hp = (mv.hp ?? 1000) + 100; mv.walk = { f: (mv.walk?.f ?? 52) - 6, b: (mv.walk?.b ?? 40) - 4 }; notes.push('heavy: +100 health, slower walk'); }
  if (words.includes('light')) { mv.hp = (mv.hp ?? 1000) - 80; mv.walk = { f: (mv.walk?.f ?? 52) + 6, b: (mv.walk?.b ?? 40) + 4 }; notes.push('light: -80 health, quicker walk'); }

  // a tradition that throws no kicks throws no kicking special: one with the same role and motion thrown with the hands
  // in its place (a boxer's rush is the elbow's, never the spinning kick's), else the kick kept and said
  const KICKED = /^(toe|ankle|knee)/;
  if (trad && ![...Object.values(trad.normals), ...trad.families].some((f) => KICKED.test(FAMILIES[f].limb))) {
    for (const [at, id] of Object.entries(specials)) {
      const sp = SPECIALS[id];
      if (!sp || !KICKED.test(sp.limb)) continue;
      const to = Object.keys(SPECIALS).find((k) => SPECIALS[k].rps === sp.rps && SPECIALS[k].motion === sp.motion && !KICKED.test(SPECIALS[k].limb) && !Object.values(specials).includes(k));
      if (to) { specials[at] = to; notes.push(`${intent.tradition} throws no kicks: ${at} ${id} → ${to}`); }
      else notes.push(`${intent.tradition} throws no kicks, but no special of ${id}'s role is thrown with the hands: ${id} kept`);
    }
  }

  // close the loop: an answer to a jump (a reversal special, the rising uppercut or the charged flip kick; else a
  // tradition's own standing anti-air if it throws one)
  const rpsOf = (id) => SPECIALS[id]?.rps;
  if (!Object.values(specials).some((id) => rpsOf(id) === 'reversal') && !FAMILIES[normals['stand.H']].antiAir) {
    const aa = (trad ? trad.families : []).find((f) => FAMILIES[f].stance === 'stand' && FAMILIES[f].antiAir) ?? 'uppercut';
    notes.push(`no reversal: stand.H ${normals['stand.H']} → ${aa}, the anti-air`);
    normals['stand.H'] = aa;
  }
  if (!Object.values(specials).some((id) => rpsOf(id) === 'projectile')) notes.push('no fireball: the screen is crossed on foot; a jump-in is the approach');
  notes.push('throw: every fighter throws (L + M, or T)');

  const superId = words.includes('fire') && arch.super !== 'super-fireball' && !Object.values(specials).includes('grab') ? 'super-fireball' : arch.super;
  const recipe = {
    id: intent.id ?? 'fighter',
    name: intent.name ?? intent.id ?? 'Fighter',
    archetype: intent.archetype ?? 'all-rounder',
    cast: intent.cast ?? arch.cast,
    ...(trad ? { tradition: intent.tradition } : {}),
    stance: { ...arch.stance },
    ...mv,
    normals: Object.fromEntries(Object.entries(normals).map(([slot, family]) => [slot, { family }])),
    specials: Object.fromEntries(Object.entries(specials).map(([dir, id]) => [dir, { id }])),
    super: { id: superId },
  };
  overlay(recipe, intent, notes);
  if (trad) {
    // the tradition stands its own way: its degrees onto the style's (and the sheet's), held inside the dials
    const moved = [];
    for (const [k, d] of Object.entries(trad.stance)) {
      if (!d) continue;
      const [lo, hi] = STANCE_DIALS[k];
      recipe.stance[k] = Math.min(hi, Math.max(lo, (recipe.stance[k] ?? 0) + d));
      moved.push(`${k} ${d > 0 ? '+' : ''}${d}°`);
    }
    if (moved.length) notes.push(`${intent.tradition} stance: ${moved.join(', ')}`);
  }
  return { recipe, notes };
}

const SPECIAL_DIRS = ['neutral', 'forward', 'back', 'down'];
const NORMAL_KEYS = Object.keys(LEANS.mixed);

/** What the designer wrote over the solve: a weapon, their own shelf, slots replaced, tunes. */
function overlay(recipe, intent, notes) {
  if (intent.stance) {
    recipe.stance = { ...recipe.stance, ...intent.stance };
    notes.push(`stance: ${Object.entries(intent.stance).map(([k, v]) => `${k} ${v}°`).join(', ')}`);
  }
  if (intent.body) {
    recipe.body = { ...intent.body };
    notes.push(`body: ${intent.character ? `the character ${intent.character}'s, ` : ''}${Object.entries(intent.body).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  }
  // (the element its limbs carry: drawn, never solved for, versus-fx.js)
  if (intent.element) recipe.element = intent.element;
  if (intent.weapon) {
    recipe.weapon = intent.weapon;
    const kind = typeof intent.weapon === 'string' ? intent.weapon : intent.weapon.kind ?? 'sword';
    notes.push(`weapon: ${kind}, its strikes hit with the blade and pay for it in recovery`);
  }
  if (intent.library) { recipe.library = intent.library; notes.push(`library: ${[...Object.keys(intent.library.specials ?? {}), ...Object.keys(intent.library.supers ?? {})].join(', ')}`); }
  for (const [slot, n] of Object.entries(intent.normals ?? {})) {
    if (!NORMAL_KEYS.includes(slot)) throw new Error(`versus: normals.${slot} is not a slot (${NORMAL_KEYS.join(', ')})`);
    recipe.normals[slot] = typeof n === 'string' ? { family: n } : { ...n };
    notes.push(`normals: ${slot} → ${recipe.normals[slot].family}`);
  }
  for (const [dir, sp] of Object.entries(intent.specials ?? {})) {
    if (!SPECIAL_DIRS.includes(dir)) throw new Error(`versus: specials.${dir} is not a direction (${SPECIAL_DIRS.join(', ')})`);
    if (sp === null) { delete recipe.specials[dir]; notes.push(`specials: ${dir} emptied`); continue; }
    recipe.specials[dir] = typeof sp === 'string' ? { id: sp } : { ...sp };
    notes.push(`specials: ${dir} → ${recipe.specials[dir].id}`);
  }
  if (intent.super) { recipe.super = typeof intent.super === 'string' ? { id: intent.super } : { ...intent.super }; notes.push(`super → ${recipe.super.id}`); }
  for (const [key, tune] of Object.entries(intent.tune ?? {})) {
    if (NORMAL_KEYS.includes(key)) recipe.normals[key] = { ...recipe.normals[key], tune };
    else if (key.startsWith('special.') && SPECIAL_DIRS.includes(key.slice(8))) {
      const dir = key.slice(8);
      if (!recipe.specials[dir]) throw new Error(`versus: tune.${key}: the fighter has no special at ${dir}`);
      recipe.specials[dir] = { ...recipe.specials[dir], tune };
    } else if (key === 'super') recipe.super = { ...recipe.super, tune };
    else if (key === 'throw') recipe.throw = { tune };
    else throw new Error(`versus: tune.${key} is a normal slot, special.<${SPECIAL_DIRS.join(' | ')}>, super or throw`);
    notes.push(`tune: ${key} (${Object.keys(tune).join(', ')})`);
  }
}

const sameStance = (a, b) => FAMILIES[a]?.stance === FAMILIES[b]?.stance;
// a family is a punch (a hand, an elbow, the head) or a kick (a foot, a shin, a knee)
const KIND_OF = (f) => (/^(toe|ankle|knee)/.test(FAMILIES[f]?.limb ?? '') ? 'kick' : 'punch');
