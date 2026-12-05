/**
 * WARRIOR'S ROAD II — the fighting rail's house game (rails.js `mojulo-fighter`, its variant `warriors-road`): a one on
 * one fighting game seen from the side, its arenas real places (Casablanca, Rome), its fighters drawn western under one
 * light. A STARTER: the game's fighters are the person's (`roster`, each one made with create_character); what the house
 * brings is its name, its look and its words, its arenas, its bodies for a fighter it rolls, and its one light.
 *
 * Its quick door: design_game({ quick: { goal: 'fight', house: 'warriors-road', roster?, … } }). Every key the person
 * writes wins: their own name, arenas or rounds over the house's.
 *
 *   WARRIORS_ROAD_ID, WARRIORS_ROAD_NAME
 *   WARRIORS_ROAD          the house row: { name, register, tagline, skin, words, arenas, bodies, fighters }
 *   FIGHT_HOUSES           the houses a fight may name ({ <id>: row }); a new house is a row
 *   houseOf(id)            → the row, or throws naming the houses
 *   houseQuick(Q)          → the quick fight's words with the house's laid under the person's (register, arenas, and
 *                          a roster where they name none: the house's own fighters first, the genre's seats after)
 *   houseBody(house, created) → the hero door's words for a fighter the run rolls (its sheet's create order): a man's
 *                          the realistic body, jacked; a woman's the Saikyo body's female (the anime frame's, every muscle
 *                          drawn) under the realistic head; null for a sheet that is not a person
 *   houseGame(house)       → what the game row carries of it: { house } (the page reads the rest by its id: houseLook)
 *   houseLook(id)          → { skin, words, tagline } the page draws with
 *
 * Pure: frozen rows, no dice.
 */

export const WARRIORS_ROAD_ID = 'warriors-road';
export const WARRIORS_ROAD_NAME = 'Warrior\'s Road II';

const row = (o) => Object.freeze(o);
export const WARRIORS_ROAD = row({
  name: WARRIORS_ROAD_NAME,
  // (realistic faces: the western register, every body lit, never cel)
  register: 'western',
  tagline: 'Every road ends in a fight',
  // its sides' colours, its accent and its ink: a warm dark under a road's gold, the sides a brick red and a sea blue
  skin: row({ p1: '#d4462f', p2: '#2f7fd0', accent: '#f0b63c', ink: '#140e0a', glow: '#ffe3a1' }),
  words: row({ choose: 'CHOOSE YOUR WARRIOR', stage: 'CHOOSE YOUR ROAD', press: 'PRESS START', vs: 'VS', ready: 'READY', mode: 'SELECT MODE' }),
  // its arenas, real places (versus/versus-places.js), fought under one light whatever the hour each is painted at
  arenas: Object.freeze([
    row({ id: 'casablanca', name: 'Casablanca', level: row({ kind: 'place', place: 'casablanca' }) }),
    row({ id: 'rome', name: 'Rome', level: row({ kind: 'place', place: 'rome' }) }),
  ]),
  // the bodies of a fighter the run rolls (game-bodies.js `muscular`, the fight's: a man's the realistic body jacked; a
  // woman's the Saikyo body's female under the realistic head, the lofted body's codename: polygonizer/fighter-wiring)
  bodies: row({
    male: row({ form: 'realistic', physique: 'jacked' }),
    // (her head down to the men's count, about 7.3 heads, and her neck carried into the traps: the Saikyo frame under the
    // realistic head stood at 6.66 heads, a big head perched on a thin neck over a heroic shoulder)
    // (and her legs a fighter's: her calves to the man's share of her height, 28% round where they stood at 22%, her
    // thighs a little fuller; a thigh past this balloons into a barrel ending over the knee)
    female: row({ head: 'relational', animeBody: 'mizuki', muscleShirt: row({ definition: 1 }), tune: row({ head: 0.91, neckGirth: 1.3, thigh: 1.12, calf: 1.3 }) }),
  }),
  // ITS OWN FIGHTERS, the house's cast (each a roster entry as the fight reads it, versus/versus-sheet.js fighterSpec:
  // rolled from a sheet into a character in the house's body), first in a game whose person names no roster:
  //   june  June Lee, taekwondo at the genre's middle (the all-rounder's health and feet, every normal's damage the
  //         genre's): the fast, light kicker's opposite. Her lights are slower than a boxer's jab and reach further; her
  //         side kick is her best button, the longest mid poke, and it shoves on block (push) to set her back at her range;
  //         the axe kick her overhead; her low poke short, her weakness up close; her answer to a jump the all-rounder's
  //         rising special
  fighters: Object.freeze([
    row({ id: 'june', name: 'June Lee', pole: 'female', archetype: 'hero', style: 'all-rounder', tradition: 'taekwondo', tune: row({ 'stand.M': row({ push: 260 }) }) }),
  ]),
});
// the seats after the house's own, as the genre fills a roster (versus-sheet.js defaultFighters' roles), each rolled
const SEATS = Object.freeze(['frontline', 'flanker', 'caster', 'support']);

export const FIGHT_HOUSES = Object.freeze({ [WARRIORS_ROAD_ID]: WARRIORS_ROAD });
export const FIGHT_HOUSE_IDS = Object.freeze(Object.keys(FIGHT_HOUSES));

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

export function houseOf(id) {
  const H = FIGHT_HOUSES[id];
  if (!H) throw new Error(`a fight's house is one of ${FIGHT_HOUSE_IDS.join(', ')}`);
  return H;
}

/** The quick fight's words with the house's under them: its register (refused where the person names another: the
 * house's faces are realistic) and its arenas where the person names none. */
export function houseQuick(Q) {
  if (!isObj(Q) || Q.house === undefined) return Q;
  const H = houseOf(Q.house);
  if (Q.register !== undefined && Q.register !== H.register) throw new Error(`.register: ${H.name} is drawn ${H.register} (realistic faces, every body lit): leave register out`);
  const roster = Q.roster === undefined && H.fighters?.length ? [...clone(H.fighters), ...SEATS.slice(H.fighters.length).map((role) => ({ role }))] : null;
  return { ...Q, register: H.register, ...(Q.arenas === undefined ? { arenas: clone(H.arenas) } : {}), ...(roster ? { roster } : {}) };
}

export function houseBody(house, created) {
  if (created?.create?.as !== 'hero') return null;
  const base = created.create.spec ?? {}, pole = (typeof base.cast === 'string' ? base.cast : base.cast?.pole) === 'female' ? 'female' : 'male';
  return clone(houseOf(house).bodies[pole]);
}

export const houseGame = (house) => ({ house: houseOf(house) && house });

export function houseLook(id) {
  const H = houseOf(id);
  return { skin: { ...H.skin }, words: { ...H.words }, tagline: H.tagline };
}
