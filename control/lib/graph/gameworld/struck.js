/**
 * STRUCK — how a foe shows a blow that lands on it: a word of its game's feel card, read for every foe the game stands
 * (gameworld/foes.js standFoe).
 *
 *   hit.struck     { tint?, wash?, jolt? }: a foe a blow lands on is LIT that colour a moment (its body's `hitTint`,
 *                  the page's flash), its own colour WASHED toward it (`hitWash`, 0..1) and JOLTED (its body's `jolt`:
 *                  the whole figure snapped back from the blow and eased home, controllable/index.js __rigJolt), and it
 *                  reels on the blow (`hitHigh`, struckMoves) over the stun the card's `hit.stun` already gives.
 *                  `true` takes STRUCK's. Absent: as before.
 *
 *   struckOf(G)                → { tint, wash, jolt } a struck foe shows, or null
 *   struckBody(G)              → what a foe's body takes for it: { hitTint, hitWash, jolt }, or nothing
 *   struckMoves(G, figure)     → a foe's figure reeling on the blow that lands (`hitHigh`), not its broken guard
 *
 * Pure. A game whose feel does not say it: nothing here lays a byte.
 */
import { feelCard } from './feel/lower.js';

/** what a struck foe shows by default: a hot red (read against a goblin's green and an orc's grey), its own colour washed
 * nine tenths of the way to it (so it reads red on any skin), and a jolt of three tenths of a second, twelve degrees back
 * about the feet and ten centimetres along the blow */
export const STRUCK = Object.freeze({ tint: '#ff3b30', wash: 0.9, jolt: Object.freeze({ s: 0.3, deg: 12, back: 0.1 }) });

const cardOf = (G) => { if (!G?.feel) return null; try { return feelCard(G.feel); } catch { return null; } };
const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/** What a struck foe shows (its card's `hit.struck`): { tint, wash, jolt }, or null. */
export function struckOf(G) {
  const S = cardOf(G)?.hit?.struck;
  if (!S) return null;
  const W = S === true ? {} : S, J = W.jolt === undefined ? STRUCK.jolt : W.jolt;
  const wash = Number.isFinite(W.wash) ? Math.max(0, Math.min(1, W.wash)) : STRUCK.wash;
  return { tint: isHex(W.tint) ? W.tint.toLowerCase() : STRUCK.tint, wash, ...(J ? { jolt: { s: J.s ?? STRUCK.jolt.s, deg: J.deg ?? STRUCK.jolt.deg, back: J.back ?? STRUCK.jolt.back } } : {}) };
}

/** What a foe's body takes from its game's struck word: its flash and its jolt, or nothing. */
export const struckBody = (G) => { const S = struckOf(G); return S ? { hitTint: S.tint, ...(S.wash > 0 ? { hitWash: S.wash } : {}), ...(S.jolt ? { jolt: { ...S.jolt } } : {}) } : {}; };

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
