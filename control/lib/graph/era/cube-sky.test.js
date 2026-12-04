import { describe, it, expect } from 'vitest';
import { STYLISED_SKY, stylisedSky, readCubeSky, cloudsUnder } from './cube-sky.js';
import { FRAME_LOOKS } from './frame-law.js';
import { readGeocube, lowerGeocube } from './geocube.js';
import { lookOf } from './style/looks.js';
import { lchOf, hexToRgb } from '../color-theorist/oklab.js';

const lch = (hex) => lchOf(hexToRgb(hex));
const SKY = FRAME_LOOKS['stylised-day'].sky.top;

describe('the stylised sky', () => {
  it('paints its zenith inside the look\'s band: light, cyan-azure', () => {
    const [L, C, h] = lch(stylisedSky().zenith);
    expect(L).toBeGreaterThanOrEqual(SKY.L[0]);
    expect(L).toBeLessThanOrEqual(SKY.L[1]);
    expect(h).toBeGreaterThanOrEqual(SKY.hue[0]);
    expect(h).toBeLessThanOrEqual(SKY.hue[1]);
    expect(C).toBeGreaterThan(0.06);
  });

  it('keeps the horizon at about the zenith\'s value, a step toward violet with less colour, never near white', () => {
    const S = stylisedSky(), z = lch(S.zenith), hz = lch(S.horizon);
    expect(Math.abs(hz[0] - z[0])).toBeLessThan(0.05);
    expect(hz[2]).toBeGreaterThan(z[2]);
    expect(hz[1]).toBeLessThan(z[1]);
    expect(hz[0]).toBeLessThan(0.9);
  });

  it('turns with the hue it is given', () => {
    expect(Math.round(lch(stylisedSky(215).zenith)[2])).toBeLessThan(Math.round(lch(stylisedSky(235).zenith)[2]));
  });
});

describe('the cube\'s sky word', () => {
  it('expands `stylised` in the cube\'s own sky hue and leaves a written sky as it is', () => {
    const c = readGeocube({ from: 'toy-hill', light: { sky: { stylised: true } } });
    expect(c.light.sky.zenith).toMatch(/^#[0-9a-f]{6}$/);
    expect(c.light.sky.stylised).toBeUndefined();
    const own = { zenith: '#112233', horizon: '#445566' };
    expect(readCubeSky(own)).toBe(own);
    expect(readGeocube({ from: 'toy-hill', light: { sky: { stylised: 225 } } }).light.sky.zenith).toBe(stylisedSky(225).zenith);
  });

  it('teaches its words', () => {
    expect(() => readCubeSky({ stylised: 'blue' })).toThrow(/stylised/);
    expect(() => readCubeSky({ stylised: true, zenith: '#000000' })).toThrow(/not both/);
    expect(() => readGeocube({ from: 'toy-hill', light: { sky: { stylised: true, clouds: 1.2 } } })).toThrow(/clouds/);
  });
});

describe('the painted clouds under the clip', () => {
  it('lifts the ramp\'s top to the value asked, every stop scaled alike', () => {
    const ramp = [[132, 168, 216], [178, 204, 236], [222, 234, 248], [255, 255, 255]], out = cloudsUnder(ramp, 0.9);
    expect(lchOf(out[3])[0]).toBeCloseTo(0.9, 2);
    for (let i = 1; i < out.length; i++) expect(lchOf(out[i])[0]).toBeGreaterThan(lchOf(out[i - 1])[0]);
  });

  it('reaches the cube\'s look, and only where the cube says', () => {
    const top = (spec) => { const m = lowerGeocube(readGeocube(spec), 'outside'), cloud = lookOf(m.kit).swatches.land.cloud; return Math.max(...cloud.map((c) => lchOf(c)[0])); };
    expect(top({ from: 'toy-hill', light: { sky: { stylised: true, clouds: STYLISED_SKY.clouds.at } } })).toBeCloseTo(STYLISED_SKY.clouds.at, 2);
    expect(top('toy-hill')).toBeGreaterThan(0.99);
  });
});
