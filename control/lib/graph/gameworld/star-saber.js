/**
 * THE STAR SABER (S-Saber) — Astro Girl's abilities, a boss's each (BOSSES[id].saber, gameworld/bosses.js; a boss without
 * one the next of STAR_SABER_ORDER not yet held): what each held does to her rule, a light saber's (feel/saber.js). Her
 * moves are the saber's moveset's (combos.js), each on its own beat; the runtime that hands those beats in and moves her
 * through them is worlds/controllable/saber-arts.js.
 *
 *   crescent   CRESCENT CUTTER: the DOUBLE JUMP (she has none before it), the jump in the air a spinning cut, her body
 *              turned end over end with the blade out like a pizza cutter's wheel (beat J)
 *   moonsault  MOONSAULT: a jump after an air dash, a dash after the double jump, once each an airtime, the jump a backflip
 *   stardust   STARDUST CRUSADE: the saber PURPLE; a cut turns back a foe's round it meets in its window (a round that can be
 *              turned: not a blast, not a beam), now hers, at the foes
 *   lightning  LIGHTNING STEP: the air dash with down held a DASH ACROSS THE SCREEN: a short wind-up held in the air, coiled,
 *              then one straight line, the diagonal of the rectangle from her to the ground ahead, her body pitched along it,
 *              then a recovery, the saber cutting through every foe it passes, once each
 *   moondragon MOONDRAGON: down-forward + special (pad east, K) on the ground a rising cut, an anti-air, invincible as it
 *              rises (beat dS)
 *   mastery    ASTRO MASTERY: the attack held charges the saber; let go full, a heavier, wider cut (beat L+) that throws a
 *              crescent WAVE of the blade's light ahead, a short-range charge shot through every foe it meets
 *
 *   STAR_SABER          { <id>: { name, read, moves?, combos?, … } } the abilities
 *   STAR_SABER_ORDER    the order a boss with none of its own gives them
 *   STAR_SABER_PLAY     the numbers the runtime reads (rule.starSaber)
 *   STAR_SABER_TAKES    the poses its moves play, as the figure's takes (Moondragon's uppercut, Crescent Cutter's tuck)
 *   starSaberRule(rule, abilities) → the rule with those held (a list of STAR_SABER ids; none: the rule as it was)
 *   bossSaber(bossId, held)        → the ability a boss's defeat gives (its own, else the next not held), or null
 *
 * Pure.
 */
import { lowerCombos } from './combos.js';
import { SABER_COMBOS } from './feel/saber.js';
import { BOSSES } from './bosses.js';

/** Stardust Crusade's saber: a star-violet purple, its light and its cut's (and the rounds it turns back) */
const STARDUST = 0xb26bff;

export const STAR_SABER = Object.freeze({
  crescent: Object.freeze({ name: 'Crescent Cutter', read: 'the double jump, a spinning cut like a pizza cutter\'s wheel',
    moves: { 'saber-spin': { swing: 'around', role: 'opener', frames: 30, contact: [0.05, 0.85], arc: 360, damage: 1.5, air: true } },
    combos: [{ id: 'crescent-cutter', name: 'Crescent Cutter', air: true, beats: ['J'], moves: ['saber-spin'] }] }),
  moonsault: Object.freeze({ name: 'Moonsault', read: 'a jump after an air dash, a dash after the double jump' }),
  stardust: Object.freeze({ name: 'Stardust Crusade', read: 'the saber purple; a cut turns back a foe\'s round' }),
  lightning: Object.freeze({ name: 'Lightning Step', read: 'the air dash with down held, a dash across the screen in one straight line, the diagonal from her to the ground ahead, her body along it, cutting through what it passes' }),
  moondragon: Object.freeze({ name: 'Moondragon', read: 'down-forward + special, a rising anti-air cut, invincible as it rises',
    moves: { 'saber-rise': { swing: 'up', role: 'opener', frames: 30, contact: [0.08, 0.6], arc: 150, damage: 2.5, impact: 2, air: true } },
    combos: [{ id: 'moondragon', name: 'Moondragon', air: true, beats: ['dS'], moves: ['saber-rise'] }] }),
  mastery: Object.freeze({ name: 'Astro Mastery', read: 'the attack held charges the saber; let go, a heavier, wider cut and a crescent wave thrown ahead, a short-range charge shot',
    moves: { 'saber-charged': { swing: 'back', role: 'finisher', frames: 30, contact: [0.3, 0.66], arc: 220, reach: 2.9, damage: 3.5, impact: 3, plant: 0.6 },
      'saber-charged-air': { swing: 'neutral', role: 'opener', frames: 22, contact: [0.2, 0.7], arc: 200, reach: 2.7, damage: 3, impact: 2, air: true } },
    combos: [{ id: 'astro-mastery', name: 'Astro Mastery', beats: ['L+'], moves: ['saber-charged'] },
      { id: 'astro-mastery-air', name: 'Astro Mastery (air)', air: true, beats: ['L+'], moves: ['saber-charged-air'] }] }),
});
export const STAR_SABER_IDS = Object.freeze(Object.keys(STAR_SABER));
/** the order a boss that names none gives them in */
export const STAR_SABER_ORDER = Object.freeze(['mastery', 'stardust', 'crescent', 'moonsault', 'lightning', 'moondragon']);

/** THE POSES some moves play in place of their swing (hero-jump.js clips): Moondragon's uppercut, Crescent Cutter's tuck.
 *  STAR_SABER_TAKES the figure's takes (state → clip word: the hero's jumps, as a feel's TAKES are), whatever gives her the
 *  abilities hands them to her figure with them (the player's `takes`); `poses` on the rule, move → state, the runtime's */
export const STAR_SABER_TAKES = Object.freeze({ saber_rise: 'saberUppercut', saber_tuck: 'saberTuck', saber_dive: 'saberDive' });
const POSES = Object.freeze({ moondragon: ['saber-rise', 'saber_rise'], crescent: ['saber-spin', 'saber_tuck'] });

/** the runtime's numbers (worlds/controllable/saber-arts.js): the charge's seconds to full (and the least held before it
 *  shows), the dash's speed (m/s), span (m ahead its line reaches the ground), angle (its least and most, degrees below
 *  level), wind-up (s held coiled in the air), recovery (s), reach round her (m), its cut (× her blow) and its pose (a take), the rise's speed up and its invincible seconds, the spin's turns, the
 *  moonsault's jump (× the jump) and its flip's seconds, the deflect's speed (× the round's) */
export const STAR_SABER_PLAY = Object.freeze({ charge: Object.freeze({ at: 0.9, show: 0.2,
    // (its WAVE: the full cut throws a crescent of the blade's light ahead, a short-range charge shot: `speed` m/s, `range`
    // m, `size` its reach round its line (m), `damage` × her blow, `impact`; it passes through the foes it cuts, a wall ends it)
    wave: Object.freeze({ speed: 18, range: 6, size: 0.6, damage: 2.5, impact: 2, moves: Object.freeze(['saber-charged', 'saber-charged-air']) }) }), dive: Object.freeze({ speed: 30, span: 5, slice: 0.12, angle: Object.freeze([8, 45]), wind: 0.12, recover: 0.22, reach: 0.9, damage: 2.5, pose: 'saber_dive' }), rise: Object.freeze({ speed: 10, guard: 0.28 }),
  spin: Object.freeze({ turns: 2 }), moonsault: Object.freeze({ jump: 0.85, flip: 0.45 }), deflect: Object.freeze({ speed: 1.3 }) });

/** The rule with the Star Saber's abilities held (a list of STAR_SABER ids). */
export function starSaberRule(rule, abilities = []) {
  if (!Array.isArray(abilities) || !abilities.every((a) => STAR_SABER_IDS.includes(a))) throw new Error(`star-saber: abilities are a list of ${STAR_SABER_IDS.join(', ')}`);
  if (!abilities.length) return rule;
  if (!rule || !rule.moveset || rule.strike !== 'melee') throw new Error('star-saber: the abilities are a saber\'s: give a rule with the saber (feel/saber.js)');
  const has = new Set(abilities), R = { ...rule };
  // (the moveset: the saber's string with each held ability's moves and beats added)
  const C = { timing: SABER_COMBOS.timing, moves: { ...structuredClone(SABER_COMBOS.moves) }, combos: [...structuredClone(SABER_COMBOS.combos)] };
  for (const id of STAR_SABER_ORDER) if (has.has(id) && STAR_SABER[id].moves) { Object.assign(C.moves, structuredClone(STAR_SABER[id].moves)); C.combos.push(...structuredClone(STAR_SABER[id].combos)); }
  R.moveset = lowerCombos(C);
  // (CRESCENT CUTTER: the double jump, hers only with it, ONE an airtime: a wall's cling never gives it back, only the
  // ground does)
  if (has.has('crescent')) { R.airJumps = Math.max(1, R.airJumps ?? 0); R.airJumpMult = R.airJumpMult ?? 0.9; R.airJumpsGround = true; }
  // (STARDUST CRUSADE: the saber purple, its light and its cut's)
  if (has.has('stardust') && R.strikeFx) R.strikeFx = { ...R.strikeFx, color: STARDUST };
  const P = STAR_SABER_PLAY;
  R.starSaber = { abilities: STAR_SABER_ORDER.filter((a) => has.has(a)), ...(has.has('mastery') ? { charge: { ...P.charge } } : {}), ...(has.has('lightning') ? { dive: { ...P.dive } } : {}),
    ...(has.has('moondragon') ? { rise: { ...P.rise } } : {}), ...(has.has('crescent') ? { spin: { ...P.spin } } : {}), ...(has.has('moonsault') ? { moonsault: { ...P.moonsault } } : {}),
    ...(has.has('stardust') ? { deflect: { ...P.deflect } } : {}),
    ...(Object.keys(POSES).some((a) => has.has(a)) ? { poses: Object.fromEntries(Object.entries(POSES).filter(([a]) => has.has(a)).map(([, mp]) => mp)) } : {}) };
  return R;
}

/** The ability a boss's defeat gives: its own (BOSSES[id].saber) where it names one not yet held, else the next of
 *  STAR_SABER_ORDER not held; all held, null. */
export function bossSaber(bossId, held = []) {
  const own = BOSSES[bossId] && BOSSES[bossId].saber;
  if (own && STAR_SABER[own] && !held.includes(own)) return own;
  return STAR_SABER_ORDER.find((a) => !held.includes(a)) ?? null;
}
