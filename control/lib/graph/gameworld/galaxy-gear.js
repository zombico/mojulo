/**
 * GALAXY GEAR — Galaxy Boy's armor parts as PLAY: what each part held does to his rule (the platform rule a galaxy-boy
 * feel lowers, feel/lower.js). Their look is the suit's and the helm's (armor/toy.js `gear`, gameworld/herobots.js
 * GALAXY_GEAR); this is what they do.
 *
 *   boots   the AIR DASH: the hero without them has none (the card's `dash.air` held back), with them the card's own
 *   buster  the tap a DOUBLE SHOT (two rounds a press), the second charge harder, and a THIRD charge level past the
 *           card's full charge: the GALAXY SHOT, held longer, a dark starfield orb in a violet halo that PIERCES every
 *           foe in its line (buster.js `pierce`, `look: 'galaxy'`)
 *   chest   ARMOR: the damage he takes halved (`armor`), and what he takes fills GALAXY CRUSH (`crush`): full, its
 *           press is a nuke on the screen, every foe on it struck, he invincible while it plays, a black hole drawn
 *   head    the CEILING BREAK: a jump into a cracked ceiling block breaks it (`ceilingBreak`: the gate's, a later phase)
 *
 *   GEAR_PARTS                     the parts, in the order a game hands them out
 *   GEAR_PLAY                      each part's numbers
 *   galaxyGearRule(rule, parts)    → the rule with the parts held (a list of GEAR_PARTS; none ⇒ the base: no air dash)
 *
 * Only a game that hands out Galaxy Gear reads this: a galaxy-boy feel outside one (XenoJager, Vampire Sonata, a game
 * that never names the gear) keeps its card's rule as it was. Pure.
 */
import { GALAXY_GEAR } from './herobots.js';

export const GEAR_PARTS = GALAXY_GEAR;

export const GEAR_PLAY = Object.freeze({
  // the tap's rounds a press (2: the double shot); the second charge's damage (the card's 50); the third level, the GALAXY
  // SHOT: held 2.5 s (the card's full charge at 1.5), bigger, faster and harder than the full charge's, piercing
  buster: Object.freeze({ tap: 2, second: 80,
    third: Object.freeze({ at: 2.5, speed: 19, size: 0.62, life: 1.2, damage: 90, impact: 2, color: 0x9b7bff, hit: Object.freeze({ r: 0.46, tall: 0.68 }), pierce: true, look: 'galaxy' }) }),
  // the damage taken scaled by `armor`; Galaxy Crush filled by the hits he takes (`hits` of them full), its nuke `damage`
  // to every foe on the screen at its `beat`, `seconds` long, he held and invincible through it (worlds/controllable/crush.js)
  chest: Object.freeze({ armor: 0.5, crush: Object.freeze({ hits: 8, damage: 120, seconds: 1.6, beat: 0.45 }) }),
});

/** The rule with Galaxy Gear's parts held: `parts` a list of GEAR_PARTS (an unknown part is refused). */
export function galaxyGearRule(rule, parts = []) {
  if (!Array.isArray(parts) || !parts.every((p) => GEAR_PARTS.includes(p))) throw new Error(`galaxy-gear: parts are a list of ${GEAR_PARTS.join(', ')}`);
  const has = new Set(parts), R = { ...rule };
  // (the BOOTS: the air dash the card gives, only with them)
  if (R.dash && R.dash.air && !has.has('boots')) { const { air, ...dash } = R.dash; R.dash = dash; }
  // (the BUSTER: the double shot, the second charge harder, the Galaxy Shot past the full charge)
  if (has.has('buster') && R.buster && Array.isArray(R.buster.levels)) {
    const G = GEAR_PLAY.buster, lv = R.buster.levels.map((L, i) => (i === 1 ? { ...L, damage: G.second } : L));
    R.buster = { ...R.buster, tap: { ...R.buster.tap, count: G.tap }, levels: [...lv, structuredClone(G.third)] };
  }
  // (the CHEST: the armor, and Galaxy Crush)
  if (has.has('chest')) { R.armor = GEAR_PLAY.chest.armor; R.crush = structuredClone(GEAR_PLAY.chest.crush); }
  // (the HEAD: the ceiling break)
  if (has.has('head')) R.ceilingBreak = true;
  return R;
}
