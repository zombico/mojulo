/**
 * game-art — the slots a pixelizer game wears its art in, and the art painted into them.
 *
 * Every pixelizer game paints its world from a skin's tile BANK (brickster's 8×8 blocks and wall, the match-3's 16×16
 * gems and their marks). A SLOT is one BANK tile by id: its size is fixed (the game's lattice is built on it), its
 * colours are the game register's budget. A game's `art` is { [slot]: { size, palette, cells, from? } }: the raster
 * the game draws in that slot instead of its own, with `from` naming the pixelizer asset (and frame) it was placed
 * from. Placing copies the raster in, so the game stays one self-contained recipe that plays and exports alone.
 *
 * A slot can be ANIMATED: `frames` (each frame's rows, on the slot's one palette; `cells` is the first) and `fps`,
 * placed from an asset's clip. The shell steps the slot's frame on its own clock and repaints what draws the slot
 * (brickster redraws its board; the match-3 redraws only the gems that wear an animated tile, so a cascade in flight
 * keeps moving). Time is the page's presentation, as the pixelizer's track grammar is: the recipe holds the frames.
 *
 * The shells inline their skin's source; `bankArtScript(art, { repaint })` is the script that lays the art over the
 * BANK after it (and runs the clock when a slot is animated), and it is the empty string when the game has no art, so
 * a game without art emits exactly the bytes it did.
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
export const MAX_SLOT_FRAMES = 32;
export const MAX_SLOT_FPS = 30;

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
    if (raster.frames !== undefined) {
      if (!Array.isArray(raster.frames) || raster.frames.length < 2 || raster.frames.length > MAX_SLOT_FRAMES) {
        errors.push(`art.${slot}.frames is 2-${MAX_SLOT_FRAMES} frames of rows (an animated slot; one frame is just \`cells\`)`);
      } else {
        raster.frames.forEach((cells, i) => validateRaster(`art.${slot}.frames[${i}]`, { size: raster.size, palette: raster.palette, cells }, errors, budget));
        if (JSON.stringify(raster.frames[0]) !== JSON.stringify(raster.cells)) errors.push(`art.${slot}: cells is the animation's first frame (frames[0])`);
      }
      if (!(typeof raster.fps === 'number' && raster.fps >= 1 && raster.fps <= MAX_SLOT_FPS)) errors.push(`art.${slot}.fps is 1-${MAX_SLOT_FPS} (an animated slot's frame rate), got ${JSON.stringify(raster.fps)}`);
    } else if (raster.fps !== undefined) errors.push(`art.${slot}.fps is for an animated slot (one with frames)`);
    if (raster.from !== undefined && !(isObj(raster.from) && typeof raster.from.ref === 'string')) errors.push(`art.${slot}.from is { ref, frame? | clip? } (the asset it was placed from)`);
  }
  return errors;
}

/** The game's art with every slot narrowed to { size, palette, cells, from? } (normalized, copied). */
export function normalizeArt(art) {
  const out = {};
  for (const slot of Object.keys(art).sort()) {
    const r = art[slot];
    out[slot] = {
      size: [...r.size],
      palette: r.palette.map((c) => c.toLowerCase()),
      cells: [...r.cells],
      ...(r.frames ? { frames: r.frames.map((f) => [...f]), fps: r.fps } : {}),
      ...(r.from ? { from: { ref: r.from.ref, ...(r.from.frame ? { frame: r.from.frame } : {}), ...(r.from.clip ? { clip: r.from.clip } : {}) } } : {}),
    };
  }
  return out;
}

/**
 * The script a shell adds after its inlined skin: the art laid over the BANK by slot and, when a slot is animated, the
 * clock that steps its frames and calls `repaint` (the shell's own JS statement for redrawing what wears the art;
 * the shell's names are in scope by the time the clock first ticks), after `prelude` (the shell's own set-up for it,
 * run once, before the shell draws). The empty string when the game has no art (an
 * absent channel adds zero bytes); a game whose art does not move gains only the one assign.
 */
export function bankArtScript(art, { prelude = '', repaint = '' } = {}) {
  if (!isObj(art) || !Object.keys(art).length) return '';
  const bare = {};
  const clips = {};
  for (const slot of Object.keys(art).sort()) {
    const r = art[slot];
    bare[slot] = { size: r.size, palette: r.palette, cells: r.cells };
    if (Array.isArray(r.frames) && r.frames.length > 1) clips[slot] = { fps: r.fps, frames: r.frames };
  }
  const assign = `\nObject.assign(BANK, ${JSON.stringify(bare)});`;
  if (!Object.keys(clips).length) return assign;
  const fastest = Math.max(...Object.values(clips).map((c) => c.fps));
  return `${assign}
const ART_CLIPS = ${JSON.stringify(clips)};
const ART_T0 = performance.now();${prelude ? `\n${prelude}` : ''}
const artRepaint = () => { ${repaint} };
setInterval(() => {
  const t = performance.now() - ART_T0;
  let moved = false;
  for (const id in ART_CLIPS) {
    const c = ART_CLIPS[id], k = Math.floor((t * c.fps) / 1000) % c.frames.length;
    if (BANK[id].cells !== c.frames[k]) { BANK[id] = { ...BANK[id], cells: c.frames[k] }; moved = true; }
  }
  if (moved) artRepaint();
}, ${Math.max(16, Math.round(500 / fastest))});`;
}
