// The lash page (hair-strands.js lashPage): a lash ribbon's cards' lashes, a solid root band and tapering, clumping
// lashes over clear ground; a card point's place on it by its cell.
import { describe, it, expect } from 'vitest';
import { lashPage, lashCellUV, LASH_PAGE } from './hair-strands.js';

describe('the lash page', () => {
  const P = lashPage({ w: 256, h: 64 }), a = (x, y) => P.rgba[(y * P.w + x) * 4 + 3];
  it('is solid along the root and open between the lashes toward their tips, the same twice', () => {
    for (let x = 0; x < P.w; x += 7) expect(a(x, 1)).toBe(255);
    const tipRow = Math.round(P.h * 0.5), open = Array.from({ length: P.w }, (_, x) => a(x, tipRow)).filter((v) => v === 0).length;
    expect(open / P.w).toBeGreaterThan(0.5);
    expect(lashPage({ w: 256, h: 64 }).rgba).toEqual(P.rgba);
  });
  it('leaves gaps between painted roots while retaining lashes and colour for mip filtering', () => {
    const page = lashPage({ w: 256, h: 64, paintedRoots: true });
    const coverage = (y) => Array.from({ length: page.w }, (_, x) =>
      page.rgba[(y * page.w + x) * 4 + 3]).filter(alpha => alpha >= 102).length;
    expect(coverage(0)).toBeGreaterThan(0);
    expect(coverage(0)).toBeLessThan(page.w / 2);
    expect(coverage(28)).toBeGreaterThan(0);
    expect(coverage(28)).toBeLessThan(coverage(0));
    expect(page.rgba[0]).toBeGreaterThan(0);
  });
  it('places a card point in its cell, root at the top', () => {
    const [s0, t0] = lashCellUV(1, [0, 0]), [s1, t1] = lashCellUV(1, [1, 1]);
    expect(s0).toBeGreaterThan(1 / LASH_PAGE.cells); expect(s1).toBeLessThan(2 / LASH_PAGE.cells);
    expect(t0).toBeGreaterThan(t1);
  });
});
