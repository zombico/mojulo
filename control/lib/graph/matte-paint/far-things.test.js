import { describe, it, expect } from 'vitest';
import { farThingKey, readFarThingKey, paintFarThing, LANDMARK_KINDS, PLANET_KINDS } from './far-things.js';
import { readBackdrop, planBackdrop, BACKDROP_DEFAULT } from './backdrop.js';
import { assembleStageScene } from '../era/stage.js';

const R = { stone: ['#3a3a44', '#5a5a66', '#7a7a88', '#9a9aa8', '#babac4'], roof: ['#703050', '#b84642', '#e4704e', '#f8aa7a'], grass: ['#204a30', '#3a7a40', '#68a848', '#a0d060'], far: ['#6a9cb0', '#80aac8', '#a0c4e0', '#c4dcf0'] };
const opaque = (p) => { let n = 0; for (let i = 3; i < p.rgba.length; i += 4) if (p.rgba[i]) n++; return n / (p.W * p.H); };

describe('far things (matte-paint/far-things.js)', () => {
  it('paints each by its key alone, the same bytes every time', () => {
    const specs = [
      ...LANDMARK_KINDS.map((kind) => ({ what: 'landmark', kind, seed: 2, W: 26, H: 29, ppm: 2, ...R, sun: [0.4, 0.8, 0] })),
      { what: 'lake', seed: 2, W: 200, H: 2.6, ppm: 2, sky: R.far, far: R.far },
      ...PLANET_KINDS.map((kind) => ({ what: 'planet', kind, seed: 2, px: 64, sun: [0.6, 0.3] })),
    ];
    for (const s of specs) {
      expect(readFarThingKey(farThingKey(s))).toEqual(s.what === 'planet' ? s : { ...s, form: false });
      const a = paintFarThing(s), b = paintFarThing(readFarThingKey(farThingKey(s)));
      expect(Buffer.from(a.rgba).equals(Buffer.from(b.rgba))).toBe(true);
      // (cut to its shape: some of it there, sky round it)
      expect(opaque(a)).toBeGreaterThan(0.05);
      expect(opaque(a)).toBeLessThan(0.98);
    }
    expect(readFarThingKey('farthing:landmark:castle')).toBeNull();
  });

  it('a keep stands taller than its knoll, a tower narrower than a keep, a planet a disc lit on its sun side', () => {
    const lm = (kind) => paintFarThing({ what: 'landmark', kind, seed: 2, W: 26, H: 29, ppm: 2, ...R, sun: [0.4, 0.8, 0] });
    const filledCols = (p) => { let n = 0; for (let x = 0; x < p.W; x++) for (let y = 0; y < p.H * 0.5; y++) if (p.rgba[(y * p.W + x) * 4 + 3]) { n++; break; } return n; };
    expect(filledCols(lm('tower'))).toBeLessThan(filledCols(lm('keep')));
    const P = paintFarThing({ what: 'planet', kind: 'moon', seed: 2, px: 64, sun: [1, 0] }), lum = (x) => { const i = (32 * 64 + x) * 4; return P.rgba[i] + P.rgba[i + 1] + P.rgba[i + 2]; };
    expect(lum(52)).toBeGreaterThan(lum(12));
  });

  it('a citadel is a castle on its own mountain: the spire its highest thing and roofed, the mountain broad at its foot', () => {
    const p = paintFarThing({ what: 'landmark', kind: 'citadel', seed: 2, W: 30, H: 30, ppm: 2, ...R, sun: [0.4, 0.8, 0] });
    let topY = -1, topX = -1;
    for (let y = 0; y < p.H && topY < 0; y++) for (let x = 0; x < p.W; x++) if (p.rgba[(y * p.W + x) * 4 + 3]) { topY = y; topX = x; break; }
    const i = (topY * p.W + topX) * 4;
    expect(topY).toBeLessThan(p.H * 0.3);
    // (its spire's cap in the roofs' red, redder than it is blue)
    expect(p.rgba[i]).toBeGreaterThan(p.rgba[i + 2]);
    const row = (y) => { let n = 0; for (let x = 0; x < p.W; x++) if (p.rgba[(y * p.W + x) * 4 + 3]) n++; return n / p.W; };
    expect(row(p.H - 2)).toBeGreaterThan(0.6);
    expect(row(Math.round(p.H * 0.3))).toBeLessThan(0.4);
  });
});

describe('a backdrop\'s far things (matte-paint/backdrop.js)', () => {
  it('reads its words, and plans what it asks for and nothing else', () => {
    expect(readBackdrop(true)).toEqual({ ...BACKDROP_DEFAULT });
    expect(() => readBackdrop({ landmark: 'castle' })).toThrow(/landmark/);
    expect(() => readBackdrop({ planet: 'sun' })).toThrow(/planet/);
    expect(planBackdrop(BACKDROP_DEFAULT, { seed: 3 }).some((p) => ['landmark', 'lake', 'planet'].includes(p.kind) || p.falls)).toBe(false);
    const P = planBackdrop({ ...BACKDROP_DEFAULT, landmark: 'keep', lake: true, falls: true, planet: 'earth' }, { seed: 3 });
    for (const k of ['landmark', 'lake', 'planet']) expect(P.filter((p) => p.kind === k)).toHaveLength(1);
    expect(P.filter((p) => p.falls)).toHaveLength(1);
    // (the landmark well off the walk's line, before the middle rank; the lake before the back rank)
    const L = P.find((p) => p.kind === 'landmark'), mids = P.filter((p) => p.kind === 'mound' && !p.snow), backs = P.filter((p) => p.kind === 'mound' && p.snow);
    expect(Math.abs(L.off)).toBeGreaterThan(20);
    for (const m of mids) expect(L.distance).toBeLessThan(m.M.distance);
    expect(P.find((p) => p.kind === 'lake').distance).toBeLessThan(Math.min(...backs.map((b) => b.M.distance)));
  });

  it('stands them on its page as cut-out cards, the planet its own sky', () => {
    const P = assembleStageScene({ kind: 'stage', kit: 'isekai-meadow', trail: { backdrop: { landmark: 'tower', lake: true, planet: 'moon' } } });
    const F = P.faces.filter((f) => /^farthing:/.test(f.texture || ''));
    expect(new Set(F.map((f) => f.texture.split(':')[1]))).toEqual(new Set(['landmark', 'lake', 'planet']));
    for (const f of F) expect(P.cutouts).toContain(f.texture);
    expect(F.find((f) => /planet/.test(f.texture)).group).toBe('isekai:planet');
  }, 120000);
});
