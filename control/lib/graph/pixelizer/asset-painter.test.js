import { describe, it, expect } from 'vitest';

import {
  makePixelAsset, applyPaint, validatePixelAsset, assetFrame, emitLoupeSvg, emitAssetSheetSvg, assetSheetLayout,
  clipRecipe, paintByNumbersText, assetFromBakedSheet, cellOf, numberOf, PAINT_OPS,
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
});
