import { describe, it, expect } from 'vitest';
import { readMound, MOUND_DEFAULT, MOUND_SHAPES, heroMoundKey, readHeroMoundKey, paintHeroMound, moundTop } from './hero-mound.js';
import { assembleStageScene } from '../era/stage.js';

const spec = (o = {}) => ({ shape: 'peak', seed: 3, R: 80, a0: 1.2, a1: 1.95, zLo: -8, zTop: 40, H: 44, ppm: 2, grass: ['#204a30', '#3a7a40', '#68a848', '#a0d060', '#d0ec90'], rock: ['#3a3a44', '#5a5a66', '#7a7a88', '#9a9aa8', '#babac4', '#dadae0'], far: ['#6a9cb0', '#80aac8', '#a0c4e0', '#c4dcf0'], sun: [-0.4, -0.3, 0.86], ...o });

describe('the hero mound (matte-paint/hero-mound.js)', () => {
  it('reads a trail\'s word: true a peak ahead, its settings checked by name', () => {
    expect(readMound(undefined)).toBeNull();
    expect(readMound(false)).toBeNull();
    expect(readMound(true)).toEqual({ ...MOUND_DEFAULT });
    expect(readMound({ shape: 'mesa', side: 0.5 })).toMatchObject({ shape: 'mesa', side: 0.5, height: MOUND_DEFAULT.height });
    expect(() => readMound({ shape: 'dome' })).toThrow(/shape/);
    expect(() => readMound({ height: 400 })).toThrow(/height/);
    expect(() => readMound({ tall: 1 })).toThrow(/not a setting/);
  });

  it('is drawn by its key alone, and paints the same bytes from it every time', () => {
    const k = heroMoundKey(spec());
    expect(readHeroMoundKey(k)).toEqual({ ...spec(), snow: 0, mist: 0, mistColour: '#ffffff', falls: 0, form: false });
    expect(readHeroMoundKey('heromound:nope')).toBeNull();
    const a = paintHeroMound(spec()), b = paintHeroMound(readHeroMoundKey(k));
    expect(Buffer.from(a.rgba).equals(Buffer.from(b.rgba))).toBe(true);
  });

  it('is cut to its skyline: sky over it, the mountain under it, its summit the highest, its flanks running out at its ends', () => {
    for (const shape of MOUND_SHAPES) {
      const S = spec({ shape }), p = paintHeroMound(S), top = moundTop(S);
      const filled = (x) => { let n = 0; for (let y = 0; y < p.H; y++) if (p.rgba[(y * p.W + x) * 4 + 3]) n++; return n; };
      // (a column's opaque run from the foot up: under its skyline; the middle stands over the ends)
      const mid = Math.floor(p.W / 2);
      expect(filled(mid)).toBeGreaterThan(filled(2) + p.H * 0.3);
      expect(filled(p.W - 3)).toBeLessThan(filled(mid));
      expect(p.rgba[3]).toBe(0);   // (the sky's corner)
      expect(top(0)).toBeLessThan(top(0.5));
    }
  });

  it('a mesa stands flat-topped, a peak to a point', () => {
    const flat = (shape) => { const t = moundTop(spec({ shape })), v = [0.4, 0.45, 0.5, 0.55, 0.6].map(t); return Math.max(...v) - Math.min(...v); };
    expect(flat('mesa')).toBeLessThan(flat('peak'));
  });

  it('is lit: its sunward side lighter than its lee', () => {
    const p = paintHeroMound(spec({ sun: [0, 0.6, 0.8] })), q = paintHeroMound(spec({ sun: [0, -0.6, 0.8] }));
    const mean = (r) => { let s = 0, n = 0; for (let i = 0; i < r.rgba.length; i += 4) if (r.rgba[i + 3]) { s += r.rgba[i + 1]; n++; } return s / n; };
    expect(Math.abs(mean(p) - mean(q))).toBeGreaterThan(1);
  });
});

describe('a trail\'s mound on its page (era/isekai.js)', () => {
  it('stands as an arc of cards ahead of the walk, cut out, lit by the land\'s light; none unasked', () => {
    const plain = assembleStageScene({ kind: 'stage', kit: 'isekai-meadow' }), worn = assembleStageScene({ kind: 'stage', kit: 'isekai-meadow', trail: { mound: true } });
    expect(plain.faces.some((f) => f.group === 'isekai:mound')).toBe(false);
    const M = worn.faces.filter((f) => f.group === 'isekai:mound');
    expect(M.length).toBeGreaterThan(8);
    for (const f of M) { expect(f.texture).toMatch(/^heromound:/); expect(f.textureLit).toBe(true); }
    expect(worn.cutouts).toContain(M[0].texture);
    // (ahead: its middle past the trail's end)
    const endY = Math.max(...plain.faces.filter((f) => f.group === 'isekai:trail').flatMap((f) => f.corners.map((c) => c[1]))), mid = M[Math.floor(M.length / 2)];
    expect(Math.min(...mid.corners.map((c) => c[1]))).toBeGreaterThan(endY);
  }, 120000);
});

describe('a terrain mound (matte-paint/terrain-mound.js)', () => {
  it('paints each shape as its own terrain, and two seeds as two mountains', async () => {
    const { paintTerrainMound } = await import('./terrain-mound.js');
    const sig = (o) => { const p = paintTerrainMound(spec({ ppm: 1, ...o })); let h = 0; for (let i = 0; i < p.rgba.length; i += 97) h = (h * 31 + p.rgba[i]) >>> 0; return h; };
    expect(sig({ shape: 'peak' })).not.toBe(sig({ shape: 'crag' }));
    expect(sig({ shape: 'peak' })).not.toBe(sig({ shape: 'massif' }));
    expect(sig({ shape: 'peak', seed: 3 })).not.toBe(sig({ shape: 'peak', seed: 4 }));
    expect(sig({ shape: 'crag', seed: 5 })).toBe(sig({ shape: 'crag', seed: 5 }));
  });
});
