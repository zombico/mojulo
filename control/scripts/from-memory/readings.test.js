import { describe, it, expect } from 'vitest';
import { canvas } from './brush.mjs';
import { readings, owned } from './readings.mjs';

// A thing meant to fill a square, painted as two posts with the wall left showing between them.
const OUTLINE = [[68, 50], [172, 50], [172, 150], [68, 150]];
function paint(mend, watch = true) {
  const sheet = canvas(240, 240, '7d5a44', 5, 2), layer = owned(sheet, 2), stroke = watch ? layer.stroke : sheet.stroke;
  layer.as('wall'); stroke('d8a468', 260, .94, [120, -10, 120, 250], .78);
  layer.as('thing'); stroke('4f2a1b', 44, .94, [80, 30, 80, 210], .78); stroke('4f2a1b', 44, .94, [160, 30, 160, 210], .78);
  if (mend) stroke('5a2f1c', 60, .94, [120, 30, 120, 210], .78);
  return { sheet, layer };
}

describe('reading a painted thing for its shape', () => {
  it('tells a break that a sample of either post would not', () => {
    const { sheet, layer } = paint(false), read = readings(sheet, 2), whole = read.shapes(OUTLINE, layer, 'thing');
    expect(read.sample([80, 120, 10]).mean).toBeLessThan(90);
    expect(whole.pieces).toBe(2);
    expect(whole.breaks[0].like).toBe('wall');
    expect(whole.breaks[0].tall).toBeGreaterThan(80);
    expect(whole.breaks[0].open).toBe(true);
    expect(Math.abs(whole.breaks[0].at[0] - 120)).toBeLessThan(8);
  });
  it('tells none once the thing is painted whole', () => {
    const { sheet, layer } = paint(true), whole = readings(sheet, 2).shapes(OUTLINE, layer, 'thing');
    expect(whole.pieces).toBe(1);
    expect(whole.breaks).toEqual([]);
    expect(whole.covered).toBeGreaterThan(.95);
  });
  it('watching the sheet changes no paint', () => {
    expect(Buffer.from(paint(false, true).sheet.rgb).equals(Buffer.from(paint(false, false).sheet.rgb))).toBe(true);
  });
});
