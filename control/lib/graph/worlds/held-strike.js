/**
 * THE HELD STRIKE's wielder (worlds/world-scene.js): which body strikes with what a hero holds in its right hand, and
 * the rule it strikes by. A platform body whose rule carries a feel's string (its contact window, gameworld/feel/lower.js)
 * and no strike of its own wields the hero it plays: its own figure, or the figure its combat draws (an action hero is
 * sheathed out of combat, gameworld/levels.js actionHero: it plays `<hero>-sheathed` and draws `<hero>` in a fight).
 * Pure.
 *
 *   wieldsFigure(e, name) → true when e strikes with the hero `name` holds
 *   FIST                  the bare hands as a held strike: the fist's reach (gameworld/combos.js), a light blow's seconds
 *   armHeld(e, held, moveClips?) → e, its rule armed with the held item's reach and its class's seconds and damage (any
 *                           the rule names stand); `moveClips` where its figure carries its moveset's own clips. A PLAIN
 *                           held strike (no moveset nor weapons to weigh its blows) lands the hero's blow the foes are
 *                           made against (foes/vocab.js HERO.blow: a foe's health is the blows it takes times it), its
 *                           class's weight against a normal blade's (BLOW_OF): a sword's cut one blow, a dagger's half,
 *                           a greatsword's one and a half. A moveset weighs its own (its weapons' and its moves' damage)
 */
import { HERO } from '../foes/vocab.js';
export function wieldsFigure(e, name) {
  if (!e || !e.body || !e.rule || e.rule.type !== 'platform' || !Array.isArray(e.rule.strikeContact) || e.rule.strike != null) return false;
  return e.body.figure === name || (!!e.rule.combat && e.rule.combat.drawn === name);
}
export const FIST = Object.freeze({ item: 'fist', class: 'light', reach: 0.95, seconds: 0.35, damage: 1 });
/** a held class's damage (polygonizer/hero-swing.js HELD_STRIKE: a normal blade's 2) as the hero's blows it lands */
export const BLOW_OF = (damage) => Math.round(damage * HERO.blow / 2 * 100) / 100;
export function armHeld(e, held, moveClips = false) {
  const plain = !e.rule.moveset && !Array.isArray(e.rule.weapons);
  return { ...e, rule: { ...e.rule, strike: 'melee', strikeReach: e.rule.strikeReach ?? held.reach, strikeDur: e.rule.strikeDur ?? held.seconds, strikeDamage: e.rule.strikeDamage ?? (plain ? BLOW_OF(held.damage) : held.damage), ...(moveClips ? { moveClips: true } : {}) } };
}
