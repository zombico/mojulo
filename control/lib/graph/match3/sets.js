/**
 * THE STONES OF A MATCH-3 — which mineral each reagent of Philosopher's Stone is, cut how and set how, on the World
 * page (match3/match3-stage.js). The core's reagents are real substances (pixelizer/philosophers-stone-core.js: 0
 * Cinnabar, 1 Sulfur, 2 Vitriol, 3 Verdigris, 4 Azurite, 5 Amethyst), so a set names a crystal-optics gem for each,
 * and one for the Philosopher's Stone itself.
 *
 * A match-3 is read by colour first, so each reagent also has its own SHAPE: its cut (natural: the mineral's habit,
 * brilliant, cabochon) and how it is set (`face`: its c axis toward the player, seen end on; `up`: its c axis up the
 * board, seen side on). In a set, no two reagents share a cut and a pose of the same habit, so the board reads without
 * colour (a rhomb, a spear, a hexagon, a bar, an oval dome, a round brilliant).
 *
 *   MATCH3_REAGENTS             the core's reagents by index, their names
 *   MATCH3_SETS                 { alchemy, jeweller }: { name, about, stones: [6 × { gem, cut, pose, glow? }], stone }
 *                               glow: the stone's own light (the glow dial, 0..1): cinnabar's adamantine body traps
 *                               the light it takes in, so the alchemy set lights it from within to read vermilion
 *   MATCH3_SET_IDS, MATCH3_POSES
 *   readMatch3Set(v) → { id, stones, stone }   a set's name, or six gems (each a name or { gem, cut?, pose?, glow? }); throws, teaching
 *
 * The biaxial minerals the reagents properly are (sulfur, azurite, chalcanthite; verdigris is no mineral) wait on a
 * third index in the shine kernel: until then the alchemy set stands in the nearest uniaxial stone of each colour.
 * Pure: no dice, no clock.
 */
import { CRYSTAL_GEMS, CRYSTAL_CUTS } from '../polygonizer/crystal-optics.js';

export const MATCH3_REAGENTS = Object.freeze(['Cinnabar', 'Sulfur', 'Vitriol', 'Verdigris', 'Azurite', 'Amethyst']);
export const MATCH3_POSES = Object.freeze(['face', 'up']);

const S = (gem, cut, pose, glow) => Object.freeze({ gem, cut, pose, ...(glow ? { glow } : {}) });
export const MATCH3_SETS = Object.freeze({
  // true to the old game: each reagent its mineral, or the nearest stone of its colour while its own waits on biaxial optics
  alchemy: Object.freeze({
    name: 'Alchemy',
    about: 'the reagents as their minerals: cinnabar, sulfur (citrine), vitriol (aquamarine), verdigris (emerald), azurite (sapphire), amethyst; the Stone a black opal',
    stones: Object.freeze([S('cinnabar', 'natural', 'face', 0.3), S('citrine', 'natural', 'up', 0.45), S('aquamarine', 'natural', 'face'), S('emerald', 'natural', 'up'), S('sapphire', 'cabochon', 'face', 0.15), S('amethyst', 'brilliant', 'face')]),
    stone: S('opal', 'cabochon', 'face'),
  }),
  // a jeweller's tray: the familiar precious stones, the Stone a diamond
  jeweller: Object.freeze({
    name: 'Jeweller',
    about: 'a jeweller\'s tray: ruby, citrine, aquamarine, emerald, sapphire, amethyst; the Stone a diamond',
    stones: Object.freeze([S('ruby', 'brilliant', 'face'), S('citrine', 'natural', 'up', 0.45), S('aquamarine', 'natural', 'face'), S('emerald', 'natural', 'up'), S('sapphire', 'cabochon', 'face', 0.15), S('amethyst', 'natural', 'face')]),
    stone: S('diamond', 'brilliant', 'face'),
  }),
});
export const MATCH3_SET_IDS = Object.freeze(Object.keys(MATCH3_SETS));
export const MATCH3_DEFAULT_SET = 'alchemy';

const fail = (m) => { throw new Error(`match3.set: ${m}`); };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
function readStone(v, at) {
  const o = typeof v === 'string' ? { gem: v } : v;
  if (!isObj(o)) fail(`${at} is a gem's name or { gem, cut?, pose?, glow? }`);
  for (const k of Object.keys(o)) if (!['gem', 'cut', 'pose', 'glow'].includes(k)) fail(`${at}.${k} is not part of a stone (gem, cut, pose, glow)`);
  if (!CRYSTAL_GEMS.includes(o.gem)) fail(`${at}.gem '${o.gem}' is one of ${CRYSTAL_GEMS.join(', ')}`);
  if (o.cut !== undefined && !CRYSTAL_CUTS.includes(o.cut)) fail(`${at}.cut is one of ${CRYSTAL_CUTS.join(', ')}`);
  if (o.pose !== undefined && !MATCH3_POSES.includes(o.pose)) fail(`${at}.pose is ${MATCH3_POSES.join(' or ')} (its c axis toward you, or up the board)`);
  if (o.glow !== undefined && !(Number.isFinite(o.glow) && o.glow >= 0 && o.glow <= 0.45)) fail(`${at}.glow is 0 to 0.45 (its own light; a product glows brighter)`);
  return S(o.gem, o.cut ?? 'natural', o.pose ?? 'face', o.glow);
}

/** A set as a recipe writes it: a name (alchemy, jeweller), or { stones: [six], stone? } of its own. */
export function readMatch3Set(v = MATCH3_DEFAULT_SET) {
  if (typeof v === 'string') {
    if (!MATCH3_SETS[v]) fail(`'${v}' is one of ${MATCH3_SET_IDS.join(', ')}, or { stones: [six gems], stone? }`);
    return { id: v, stones: MATCH3_SETS[v].stones, stone: MATCH3_SETS[v].stone };
  }
  if (!isObj(v)) fail(`is one of ${MATCH3_SET_IDS.join(', ')}, or { stones: [six gems], stone? }`);
  for (const k of Object.keys(v)) if (!['stones', 'stone'].includes(k)) fail(`'${k}' is not part of a set (stones, stone)`);
  if (!Array.isArray(v.stones) || v.stones.length !== MATCH3_REAGENTS.length) fail(`stones is six gems, one a reagent in order (${MATCH3_REAGENTS.join(', ')})`);
  return { id: 'own', stones: Object.freeze(v.stones.map((s, i) => readStone(s, `stones[${i}]`))), stone: v.stone === undefined ? MATCH3_SETS[MATCH3_DEFAULT_SET].stone : readStone(v.stone, 'stone') };
}
