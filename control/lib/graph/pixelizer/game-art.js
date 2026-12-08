/**
 * game-art — the slots a pixelizer game wears its art in, and the art painted into them.
 *
 * Every pixelizer game paints its world from a skin's tile BANK (brickster's 8×8 blocks and wall, the match-3's 16×16
 * gems and their marks). A SLOT is one BANK tile by id: its size is fixed (the game's lattice is built on it), its
 * colours are the game register's budget. A game's `art` is { [slot]: { size, palette, cells, from? } }: the raster
 * the game draws in that slot instead of its own, with `from` naming the pixelizer asset (and frame) it was placed
 * from. Placing copies the raster in, so the game stays one self-contained recipe that plays and exports alone.
 *
 * The shells inline their skin's source; `bankArtScript(art)` is the one line that lays the art over the BANK after
 * it, and it is the empty string when the game has no art, so a game without art emits exactly the bytes it did.
 */

import { REGISTERS, validateRaster } from './pixelizer.js';
import { BANK as BRICKSTER_BANK } from './brickster-skin.js';
import { BANK as STONE_BANK } from './philosophers-stone-skin.js';

// reducer → its skin's BANK, and how its slots read to a person (a group label per id prefix)
const SKINS = {
  brickster: { bank: BRICKSTER_BANK, label: (id) => (id.startsWith('block-') ? `${id.slice(6).toUpperCase()} block` : id) },
  'philosophers-stone': { bank: STONE_BANK, label: stoneLabel },
  'stone-saga': { bank: STONE_BANK, label: stoneLabel },
};

const REAGENT = ['Cinnabar', 'Sulfur', 'Vitriol', 'Verdigris', 'Azurite', 'Amethyst'];
function stoneLabel(id) {
  if (id === 'stone') return "the Philosopher's Stone";
  const [kind, n] = id.split('-');
  const r = REAGENT[Number(n)] ?? n;
  return { gem: `${r} gem`, lh: `${r} line (across)`, lv: `${r} line (down)`, ar: `${r} Athanor` }[kind] ?? id;
}

export const ART_REDUCERS = Object.keys(SKINS);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The slots of a reducer's game: id, label, size, the colours its default tile uses, and that default raster. */
export function artSlots(reducer) {
  const skin = SKINS[reducer];
  if (!skin) throw new Error(`pixelizer game '${reducer}' has no paintable slots (games with slots: ${ART_REDUCERS.join(', ')})`);
  return Object.entries(skin.bank).map(([id, tile]) => ({
    id,
    label: skin.label(id),
    size: [...tile.size],
    colors: tile.palette.length,
    default: { size: [...tile.size], palette: [...tile.palette], cells: [...tile.cells] },
  }));
}

/** Validate a game's `art` against its reducer's slots at the game register's budget. Returns error strings. */
export function validateArt(reducer, register, art) {
  if (art === undefined) return [];
  if (!isObj(art)) return ['art is { [slot]: { size, palette, cells } }'];
  const skin = SKINS[reducer];
  if (!skin) return [`pixelizer game '${reducer}' has no paintable slots (games with slots: ${ART_REDUCERS.join(', ')})`];
  const budget = REGISTERS[register] ?? REGISTERS['8bit'];
  const errors = [];
  for (const [slot, raster] of Object.entries(art)) {
    const tile = skin.bank[slot];
    if (!tile) {
      errors.push(`art.${slot}: not a slot of ${reducer} (slots: ${Object.keys(skin.bank).join(', ')})`);
      continue;
    }
    if (!isObj(raster)) { errors.push(`art.${slot} is { size, palette, cells }`); continue; }
    const [w, h] = Array.isArray(raster.size) ? raster.size : [];
    if (w !== tile.size[0] || h !== tile.size[1]) {
      errors.push(`art.${slot}: the slot is ${tile.size[0]}×${tile.size[1]} cells (the game's lattice is built on it), got ${JSON.stringify(raster.size)}`);
      continue;
    }
    validateRaster(`art.${slot}`, raster, errors, budget);
    if (raster.from !== undefined && !(isObj(raster.from) && typeof raster.from.ref === 'string')) errors.push(`art.${slot}.from is { ref, frame? } (the asset it was placed from)`);
  }
  return errors;
}

/** The game's art with every slot narrowed to { size, palette, cells, from? } (normalized, copied). */
export function normalizeArt(art) {
  const out = {};
  for (const slot of Object.keys(art).sort()) {
    const r = art[slot];
    out[slot] = { size: [...r.size], palette: r.palette.map((c) => c.toLowerCase()), cells: [...r.cells], ...(r.from ? { from: { ref: r.from.ref, ...(r.from.frame ? { frame: r.from.frame } : {}) } } : {}) };
  }
  return out;
}

/**
 * The script line a shell adds after its inlined skin: the art laid over the BANK by slot. The empty string when the
 * game has no art (an absent channel adds zero bytes).
 */
export function bankArtScript(art) {
  if (!isObj(art) || !Object.keys(art).length) return '';
  const bare = {};
  for (const slot of Object.keys(art).sort()) {
    const r = art[slot];
    bare[slot] = { size: r.size, palette: r.palette, cells: r.cells };
  }
  return `\nObject.assign(BANK, ${JSON.stringify(bare)});`;
}
