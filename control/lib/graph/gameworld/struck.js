/**
 * STRUCK — how a game's bodies meet, and how a foe shows a blow that lands on it: two words of its feel card, read for
 * the hero and for every foe the game stands (gameworld/foes.js standFoe, levels.js, practice-room.js).
 *
 *   ground.solid   true: the hero and its foes are SOLID to each other (each body's collision egg, `body.collide`,
 *                  standing: met as upright columns on the ground plane, worlds/controllable/core.js groundContact):
 *                  the hero is stopped against a foe and never walks through it or rides up over it, and a foe that
 *                  walks into the hero shoves it. A felled foe is stepped over. Absent: as before, bodies pass through.
 *   hit.struck     { tint?, wash?, jolt? }: a foe a blow lands on is LIT that colour a moment (its body's `hitTint`,
 *                  the page's flash), its own colour WASHED toward it (`hitWash`, 0..1) and JOLTED (its body's `jolt`: the whole figure snapped back from the blow and eased home,
 *                  controllable/index.js __rigJolt), over the reel the card's `hit.stun` already plays. `true` takes
 *                  STRUCK's. Absent: as before.
 *
 *   solidOf(G)                 → whether the game's bodies are solid
 *   struckOf(G)                → { tint, wash, jolt } a struck foe shows, or null
 *   heroCollide()              → the hero's egg (a person's, feet-anchored; levels.js solidHero)
 *   foeCollide(radius, height) → a foe's egg off its own collision words (rule.collideRadius, collideHeight)
 *   struckBody(G)              → what a foe's body takes for it: { hitTint, hitWash, jolt }, or nothing
 *   solidFoe(G, e)             → a stood foe made solid and struck by its game's feel (one stood without the game's own)
 *   struckMoves(G, figure)     → a foe's figure reeling on the blow that lands (`hitHigh`), not its broken guard
 *
 * Pure. A game whose feel says neither: nothing here lays a byte.
 */
import { feelCard } from './feel/lower.js';

/** what a struck foe shows by default: a hot red (read against a goblin's green and an orc's grey), its own colour washed
 * nine tenths of the way to it (so it reads red on any skin), and a jolt of three tenths of a second, twelve degrees back
 * about the feet and ten centimetres along the blow */
export const STRUCK = Object.freeze({ tint: '#ff3b30', wash: 0.9, jolt: Object.freeze({ s: 0.3, deg: 12, back: 0.1 }) });
/** the hero's egg: a person's (quick.js PERSON, the one a Praetor's duel gives it: tasks.js), centred at its middle */
export const HERO_EGG = Object.freeze({ a: 0.35, c: 0.9, cz: 0.9, ground: true });

const r3 = (x) => Math.round(x * 1000) / 1000;
const cardOf = (G) => { if (!G?.feel) return null; try { return feelCard(G.feel); } catch { return null; } };
const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/** Whether the game's bodies are solid to each other (its card's `ground.solid`). */
export const solidOf = (G) => cardOf(G)?.ground?.solid === true;

/** What a struck foe shows (its card's `hit.struck`): { tint, jolt }, or null. */
export function struckOf(G) {
  const S = cardOf(G)?.hit?.struck;
  if (!S) return null;
  const W = S === true ? {} : S, J = W.jolt === undefined ? STRUCK.jolt : W.jolt;
  const wash = Number.isFinite(W.wash) ? Math.max(0, Math.min(1, W.wash)) : STRUCK.wash;
  return { tint: isHex(W.tint) ? W.tint.toLowerCase() : STRUCK.tint, wash, ...(J ? { jolt: { s: J.s ?? STRUCK.jolt.s, deg: J.deg ?? STRUCK.jolt.deg, back: J.back ?? STRUCK.jolt.back } } : {}) };
}

/** The hero's collision egg. */
export const heroCollide = () => ({ ...HERO_EGG });

/** A foe's collision egg off its own words: as wide as it collides, as tall as it stands. */
export const foeCollide = (radius, height) => {
  const a = Number.isFinite(radius) && radius > 0 ? radius : 0.35, h = Number.isFinite(height) && height > 0 ? height : 1.6;
  return { a: r3(a), c: r3(h / 2), cz: r3(h / 2), ground: true };
};

/** What a foe's body takes from its game's struck word: its flash and its jolt, or nothing. */
export const struckBody = (G) => { const S = struckOf(G); return S ? { hitTint: S.tint, ...(S.wash > 0 ? { hitWash: S.wash } : {}), ...(S.jolt ? { jolt: { ...S.jolt } } : {}) } : {}; };

/** A foe already stood (foes.js standFoe) given its game's words where it was stood without them (a practice room's
 * stand-in bestiary): its flash and jolt unless it has its own, its egg when the game is solid. */
export function solidFoe(G, e) {
  if (!e?.body) return e;
  const S = e.body.hitTint ? {} : struckBody(G), C = solidOf(G) && !e.body.collide ? { collide: foeCollide(e.rule?.collideRadius, 2 * (e.body.egg?.cz ?? 0.8)) } : {};
  return Object.keys(S).length || C.collide ? { ...e, body: { ...e.body, ...S, ...C } } : e;
}

/**
 * A struck game's foe REELS ON THE HIT: its stagger state plays its `hitHigh` (polygonizer/hero-react.js: the head and
 * trunk snapped back from the blow, the arms thrown down and behind it, held, then given back), where it played its
 * `stagger` (the fighter's guard broken open, the arms flung up, which reads as a raised arm, not a blow taken). A
 * member's moves always carry `hitHigh` (egocube/moves.js moveSetOf); the reel stretches it over the stun, so the
 * snap lands in its first eighth. A figure on no own moves (a library's stand-in) is as it was.
 */
export function struckMoves(G, figure) {
  if (!figure?.moves || figure.moves.stagger !== 'stagger' || !struckOf(G)) return figure;
  return { ...figure, moves: { ...figure.moves, stagger: 'hitHigh' } };
}
