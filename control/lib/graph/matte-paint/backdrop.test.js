import { describe, it, expect } from 'vitest';
import { readBackdrop, planBackdrop, BACKDROP_DEFAULT, BACKDROP_RANKS } from './backdrop.js';
import { treeLineKey, readTreeLineKey, paintTreeLine } from './tree-line.js';
import { assembleStageScene } from '../era/stage.js';

describe('the painted backdrop (matte-paint/backdrop.js)', () => {
  it('reads a trail\'s word, its settings checked by name', () => {
    expect(readBackdrop(undefined)).toBeNull();
    expect(readBackdrop(true)).toEqual({ ...BACKDROP_DEFAULT });
    expect(readBackdrop({ peaks: 2, trees: false }).trees).toBe(false);
    expect(() => readBackdrop({ peaks: 9 })).toThrow(/peaks/);
    expect(() => readBackdrop({ river: true })).toThrow(/not a setting/);
  });

  it('plans its ranks back to front: snowy peaks behind, lower ones before them, a tree line in front', () => {
    const P = planBackdrop(BACKDROP_DEFAULT, { seed: 4 }), mounds = P.filter((p) => p.kind === 'mound');
    expect(mounds).toHaveLength(BACKDROP_DEFAULT.peaks);
    expect(P.at(-1).kind).toBe('trees');
    const back = mounds.filter((p) => p.snow > 0), middle = mounds.filter((p) => !p.snow);
    expect(back.length).toBeGreaterThan(0);
    for (const b of back) for (const m of middle) { expect(b.M.distance).toBeGreaterThan(m.M.distance); expect(b.M.height).toBeGreaterThan(m.M.height); }
    // (the back rank painted coarser than the front: the page's cost kept to what it can see)
    expect(BACKDROP_RANKS.back.ppm).toBeLessThan(BACKDROP_RANKS.middle.ppm);
    expect(planBackdrop(BACKDROP_DEFAULT, { seed: 4 })).toEqual(P);
  });

  it('sizes itself from its world: the firs a share of the world\'s own trees, the mountains by its far ridge', () => {
    const fir = (trees) => planBackdrop(BACKDROP_DEFAULT, { seed: 4, scale: { trees } }).find((p) => p.kind === 'trees');
    const short = fir([5, 7.5]), tall = fir([8, 13]);
    expect(tall.trees).toBeGreaterThan(short.trees);
    expect(short.trees).toBeCloseTo(6.25 * BACKDROP_RANKS.scale.trees, 2);
    // (a far wood smaller than the near one it stands behind, and its strip as tall as its firs need)
    expect(short.trees).toBeLessThan(5);
    expect(tall.height).toBeGreaterThan(tall.trees);
    expect(tall.height).toBeLessThan(tall.trees * 1.6);
    const top = (ridge) => Math.max(...planBackdrop(BACKDROP_DEFAULT, { seed: 4, scale: { ridge } }).filter((p) => p.kind === 'mound').map((p) => p.M.height));
    expect(top(20)).toBeLessThan(top(40));
    expect(top(40)).toBe(Math.max(...planBackdrop(BACKDROP_DEFAULT, { seed: 4 }).filter((p) => p.kind === 'mound').map((p) => p.M.height)));
  });

  it('on a land with no green, mesas, bare: no snow and no trees', () => {
    const P = planBackdrop(BACKDROP_DEFAULT, { seed: 4, green: false });
    expect(P.every((p) => p.kind === 'mound' && p.M.shape === 'mesa' && !p.snow)).toBe(true);
  });
});

describe('the painted tree line (matte-paint/tree-line.js)', () => {
  const spec = { seed: 2, trees: 4, R: 70, a0: 1.1, a1: 2.0, zLo: -3, zTop: 14, ppm: 2, foliage: ['#1a3a28', '#2a5a34', '#3e7a40', '#64a050', '#9cc870'], far: ['#6a9cb0', '#80aac8', '#a0c4e0', '#c4dcf0'], sun: [-0.4, -0.3, 0.86], mist: 0.3, mistColour: '#d0e4f2' };
  it('is drawn by its key alone, the same bytes every time, firs to their points against the sky', () => {
    expect(readTreeLineKey(treeLineKey(spec))).toEqual({ ...spec, form: false });
    const a = paintTreeLine(spec), b = paintTreeLine(readTreeLineKey(treeLineKey(spec)));
    expect(Buffer.from(a.rgba).equals(Buffer.from(b.rgba))).toBe(true);
    // (its top row mostly sky, its foot mostly wood)
    const opaque = (y) => { let n = 0; for (let x = 0; x < a.W; x++) if (a.rgba[(y * a.W + x) * 4 + 3]) n++; return n / a.W; };
    expect(opaque(1)).toBeLessThan(0.2);
    expect(opaque(a.H - 4)).toBeGreaterThan(0.5);
  });
});

describe('a trail\'s backdrop on its page', () => {
  it('stands its mounds and its tree line as cut-out cards, lit by the land\'s light; none unasked', () => {
    const P = assembleStageScene({ kind: 'stage', kit: 'isekai-meadow', trail: { backdrop: true } });
    const keys = new Set(P.faces.filter((f) => f.group === 'isekai:mound').map((f) => f.texture.split(':')[0]));
    expect([...keys].sort()).toEqual(['heromound', 'treeline']);
    for (const k of P.faces.filter((f) => f.group === 'isekai:mound').map((f) => f.texture)) expect(P.cutouts).toContain(k);
    expect(assembleStageScene({ kind: 'stage', kit: 'isekai-meadow' }).faces.some((f) => f.group === 'isekai:mound')).toBe(false);
  }, 120000);
});
