import { describe, it, expect } from 'vitest';

import {
  makePixelAsset, applyPaint, validatePixelAsset, assetFrame, emitLoupeSvg, emitAssetSheetSvg, assetSheetLayout,
  clipRecipe, paintByNumbersText, assetFromBakedSheet, cellOf, numberOf, PAINT_OPS, assetClipRaster, assetSheetRgba,
} from './asset-painter.js';
import { validatePixelRecipe, resolveFrame } from './pixelizer.js';
import { artSlots, validateArt, bankArtScript, ART_REDUCERS } from './game-art.js';
import { buildPixelizerGameManifest, emitPixelizerGame, PIXELIZER_REDUCERS } from './pixelizer-games.js';

// a small asset painted through ops: the same ops on the same asset are the same cells
const slime = () => applyPaint(makePixelAsset({ title: 'slime', register: '8bit', size: [8, 8] }), [
  { op: 'rect', at: [1, 3], size: [6, 5], n: 2 },
  { op: 'rect', at: [1, 3], size: [6, 5], n: 1, filled: false },
  { op: 'set', pixels: [[2, 5, 3], [5, 5, 3]] },
  { op: 'add_frame', id: 'squash', from: 'base' },
  { op: 'shift', frame: 'squash', by: [0, 1] },
  { op: 'clip', id: 'bounce', frames: ['base', 'base', 'squash'], fps: 6 },
]);

describe('pixelizer asset: the recipe', () => {
  it('numbers and cell chars are one alphabet (0 and . are empty)', () => {
    expect(cellOf(1)).toBe('1');
    expect(cellOf(10)).toBe('a');
    expect(cellOf(0)).toBe('.');
    expect(numberOf('a')).toBe(10);
    expect(numberOf('.')).toBe(0);
  });

  it('paint ops are deterministic and never mutate their input', () => {
    const a = slime();
    const frozen = JSON.stringify(a);
    const b = applyPaint(a, [{ op: 'fill', at: [0, 0], n: 3 }]);
    expect(JSON.stringify(a)).toBe(frozen);
    expect(JSON.stringify(slime())).toBe(frozen);
    expect(b.frames[0].cells[0]).toBe('33333333');
    expect(validatePixelAsset(b)).toEqual([]);
  });

  it('the register is the colour budget: a number past it is refused, naming the budget', () => {
    expect(() => applyPaint(slime(), [{ op: 'set', pixels: [[0, 0, 4]] }])).toThrow(/budget 1-3/);
    expect(() => makePixelAsset({ register: '8bit', size: [4, 4], palette: ['#000000', '#111111', '#222222', '#333333'] })).toThrow(/1-3 colors/);
  });

  it('a malformed op teaches the op list; a missing frame names the frames', () => {
    expect(() => applyPaint(slime(), [{ op: 'smudge' }])).toThrow(new RegExp(PAINT_OPS[0]));
    expect(() => applyPaint(slime(), [{ op: 'clear', frame: 'nope' }])).toThrow(/base, squash/);
  });

  it('mirror EW reverses rows; renaming a frame carries its clips', () => {
    const a = applyPaint(slime(), [{ op: 'set', pixels: [[0, 0, 1]] }, { op: 'mirror' }, { op: 'rename_frame', id: 'squash', to: 'low' }]);
    expect(a.frames[0].cells[0]).toBe('.......1');
    expect(a.clips[0].frames).toEqual(['base', 'base', 'low']);
  });
});

describe('pixelizer asset: the views', () => {
  it('the loupe is the paint-by-numbers sheet: a number on every painted cell, the same bytes every call', () => {
    const r = assetFrame(slime());
    const svg = emitLoupeSvg(r, { cell: 20 });
    expect(svg).toBe(emitLoupeSvg(r, { cell: 20 }));
    const painted = r.cells.join('').replace(/\./g, '').length;
    expect((svg.match(/<text [^>]*text-anchor="middle" dominant-baseline="central" fill="#[0-9a-f]{6}">[1-3]<\/text>/g) || []).length)
      .toBe(painted + r.palette.length); // each painted cell, plus each legend swatch
    expect(paintByNumbersText(r)).toContain(' 5 .132231.');
  });

  it('the sheet lays every frame on one strip with the layout an engine reads', () => {
    const a = slime();
    expect(assetSheetLayout(a).frames.map((f) => f.x)).toEqual([0, 9]);
    expect(emitAssetSheetSvg(a, { scale: 1 })).toContain('viewBox="0 0 17 8"');
  });

  it('the PNG sheet is exact pixels on the layout: a cell is a scale block, empty cells and the gap clear', () => {
    const m = slime();
    const lay = assetSheetLayout(m);
    const { rgba, W, H } = assetSheetRgba(m, { scale: 2 });
    expect([W, H]).toEqual([lay.size[0] * 2, lay.size[1] * 2]);
    const px = (x, y) => [...rgba.slice((y * W + x) * 4, (y * W + x) * 4 + 4)];
    const [x, y] = [2, 5];   // painted with 3 in 'base'
    const c = m.palette[2];
    const want = [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)).concat(255);
    expect(px(x * 2, y * 2)).toEqual(want);
    expect(px(x * 2 + 1, y * 2 + 1)).toEqual(want);
    expect(px(0, 0)).toEqual([0, 0, 0, 0]);
    expect(px(lay.frames[0].w * 2, 8)).toEqual([0, 0, 0, 0]);   // the gap column
    expect(assetSheetRgba(m, { scale: 2 }).rgba).toEqual(rgba);
  });

  it('a clip is the pixelizer track grammar: a valid pixel-map whose frames step through the clip', () => {
    const a = slime();
    const { recipe, fps } = clipRecipe(a, 'bounce');
    expect(fps).toBe(6);
    expect(validatePixelRecipe(recipe)).toEqual([]);
    const frame = (t) => JSON.stringify(resolveFrame(recipe, t).grid);
    expect(frame(0)).toBe(frame(1));
    expect(frame(2)).not.toBe(frame(0));
    expect(frame(3)).toBe(frame(0));
  });

  it('a baked sprite sheet comes in as frames on its palette', () => {
    const baked = { register: '8bit', palette: ['#000000'], sprites: { Idle: { size: [2, 2], palette: ['#000000'], cells: ['1.', '.1'] } } };
    const a = assetFromBakedSheet(baked, { title: 'sheet' });
    expect(a.frames).toEqual([{ id: 'idle', cells: ['1.', '.1'] }]);
  });
});

describe('game art: slots a pixelizer game wears', () => {
  // one game, chosen from the registry: the first reducer with slots
  const reducer = Object.keys(PIXELIZER_REDUCERS).find((r) => ART_REDUCERS.includes(r));
  const register = PIXELIZER_REDUCERS[reducer].register;
  const slot = artSlots(reducer)[0];
  const blank = (s) => ({ size: [...s.size], palette: ['#ff00ff'], cells: Array.from({ length: s.size[1] }, () => '1'.repeat(s.size[0])) });

  it('absent art adds zero bytes to the shell', () => {
    expect(bankArtScript(undefined)).toBe('');
    expect(bankArtScript({})).toBe('');
    const plain = emitPixelizerGame(buildPixelizerGameManifest({ reducer, music: false }));
    expect(plain).not.toContain('Object.assign(BANK');
    expect(buildPixelizerGameManifest({ reducer, art: {} })).not.toHaveProperty('art');
  });

  it('placed art is laid over the bank in the served shell', () => {
    const m = buildPixelizerGameManifest({ reducer, music: false, art: { [slot.id]: blank(slot) } });
    expect(m.art[slot.id].cells[0]).toMatch(/^1+$/);
    expect(emitPixelizerGame(m)).toContain(`Object.assign(BANK, {"${slot.id}":`);
  });

  it('a slot keeps its size and the register budget; an unknown slot names the slots', () => {
    const wrong = { ...blank(slot), size: [slot.size[0] + 1, slot.size[1]] };
    expect(validateArt(reducer, register, { [slot.id]: wrong }).join()).toMatch(/the slot is/);
    expect(validateArt(reducer, register, { nope: blank(slot) }).join()).toContain(slot.id);
    expect(() => buildPixelizerGameManifest({ reducer, art: { nope: blank(slot) } })).toThrow(/not a slot/);
  });

  it('a still slot emits no clock; an animated one steps BANK through its frames', () => {
    const still = bankArtScript({ [slot.id]: blank(slot) });
    expect(still).not.toContain('ART_CLIPS');
    const b = blank(slot);
    const other = b.cells.map((r) => '.'.repeat(r.length));
    const anim = { ...b, frames: [b.cells, other], fps: 4 };
    expect(validateArt(reducer, register, { [slot.id]: anim })).toEqual([]);
    const script = bankArtScript({ [slot.id]: anim }, { repaint: 'paint();' });
    expect(script).toContain('const ART_CLIPS = ');
    expect(script).toContain('paint();');
    // the clock is the page's own: run it with a stub BANK and timer, and the slot's cells move to the next frame
    let tickFn = null; let painted = 0; let now = 0;
    const BANK = {};
    new Function('BANK', 'setInterval', 'performance', 'paint', script)(BANK, (fn) => { tickFn = fn; }, { now: () => now }, () => { painted++; });
    expect(BANK[slot.id].cells).toEqual(b.cells);
    now = 260; tickFn();
    expect(BANK[slot.id].cells).toEqual(other);
    expect(painted).toBe(1);
    tickFn();
    expect(painted).toBe(1);
  });

  it('frames must agree with cells, fit the slot and keep fps in range', () => {
    const b = blank(slot);
    expect(validateArt(reducer, register, { [slot.id]: { ...b, fps: 6 } }).join()).toMatch(/fps/);
    expect(validateArt(reducer, register, { [slot.id]: { ...b, frames: [b.cells, b.cells.slice(1)], fps: 6 } })).not.toEqual([]);
    expect(validateArt(reducer, register, { [slot.id]: { ...b, frames: [b.cells, b.cells], fps: 99 } }).join()).toMatch(/fps/);
  });

  it('a clip comes out as an animated raster on the asset palette', () => {
    const r = assetClipRaster(slime(), 'bounce');
    expect(r.frames).toHaveLength(3);
    expect(r.cells).toEqual(r.frames[0]);
    expect(r.fps).toBe(6);
    expect(() => assetClipRaster(slime(), 'nope')).toThrow(/bounce/);
  });
});
