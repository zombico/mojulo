import { describe, it, expect } from 'vitest';
import { SIXTH_GEN_REFERENCES, resolveLook } from './sixth-gen.js';
import { stylisedSky } from './cube-sky.js';
import { FRAME_LOOKS } from './frame-law.js';
import { readGeocube, geocubeAirOf, geocubeGlowFinishOf, geocubeCalmOf, geocubeFramesOf } from './geocube.js';
import { lchOf, hexToRgb } from '../color-theorist/oklab.js';

const M = { kind: 'geocube', cube: 'bright-meadow', show: 'path' };

describe('the stylised-day look', () => {
  it('is a look word over its own card, its dome the stylised sky', () => {
    const R = SIXTH_GEN_REFERENCES[resolveLook('stylised-day')];
    const S = stylisedSky(228), rgb = (h) => hexToRgb(h);
    expect(R.air.dome).toEqual({ zenith: rgb(S.zenith), horizon: rgb(S.horizon) });
    expect(R.light.key.elevation).toBeLessThan(58);
  });
});

describe('the bright meadow: every illusion named', () => {
  const C = readGeocube('bright-meadow');

  it('is a gen-6 cube on the stylised-day look', () => {
    expect(C.era).toBe('gen-6');
    expect(C.light.reference).toBe('stylised-day');
  });

  it('paints a sky in the look\'s band and clouds short of the clip', () => {
    const [L, , h] = lchOf(hexToRgb(C.light.sky.zenith)), T = FRAME_LOOKS['stylised-day'].sky.top;
    expect(L).toBeGreaterThanOrEqual(T.L[0]);
    expect(h).toBeGreaterThanOrEqual(T.hue[0]);
    expect(h).toBeLessThanOrEqual(T.hue[1]);
    expect(C.light.sky.clouds).toBeLessThan(0.99);
  });

  it('names its air (with motes), its turn, its glow, its calm and its frames', () => {
    const A = geocubeAirOf(M);
    expect(A.motes).toBeTruthy();
    expect(lchOf(hexToRgb(A.air.colour))[1]).toBeGreaterThan(0.05);
    expect(C.light.turn).toBe(true);
    expect(geocubeGlowFinishOf(M)).toBeTruthy();
    expect(geocubeCalmOf(M)).toBeTruthy();
    expect(geocubeFramesOf(M)).toMatchObject({ chase: expect.any(Object), vista: { level: true } });
  });

  it('holds a sunlit cream near white: the palette is where a painted frame finds its highlights', () => {
    expect(lchOf(hexToRgb(C.colour.stone))[0]).toBeGreaterThan(0.95);
  });
});
