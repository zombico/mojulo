import { describe, it, expect } from 'vitest';
import { CUBE_AIR, kneeOf, readCubeAir, solveCubeAir } from './cube-air.js';
import { ATMOSPHERE, readAtmosphere, atmosphereInput, atmosphereGlsl } from '../scene/channels/atmosphere.js';
import { readGeocube, geocubeAirOf } from './geocube.js';
import { lchOf, hexToRgb } from '../color-theorist/oklab.js';

// the share of a far thing's contrast the air takes at a distance d, on the air channel's own law
const taken = ({ clear, visibility }, d) => 1 - Math.exp((Math.log(ATMOSPHERE.contrast) / (visibility - clear)) * Math.max(0, d - clear));

describe('the cube\'s air: the knee', () => {
  it('is clear inside the play, KNEE.at hazed at its radius and KNEE.beyond at three times it, at any radius', () => {
    for (const R of [12, 40, 150]) {
      const K = kneeOf(R);
      expect(taken(K, R * 0.5)).toBe(0);
      expect(taken(K, R)).toBeCloseTo(CUBE_AIR.knee.at, 2);
      expect(taken(K, 3 * R)).toBeCloseTo(CUBE_AIR.knee.beyond, 2);
    }
  });

  it('is a visibility and a clear distance the air channel reads', () => {
    const A = readAtmosphere({ ...kneeOf(40) });
    expect(A.clear).toBeLessThan(A.visibility);
  });
});

describe('the cube\'s air: the colour', () => {
  const cube = readGeocube({ from: 'toy-hill', light: { air: true } });
  const S = solveCubeAir(cube, { sky: [200, 228, 246], key: '#fff4d8' });

  it('greys at the land\'s value in the sky\'s hue, never toward white', () => {
    const [L, C, h] = lchOf(hexToRgb(S.air.colour));
    expect(Math.abs(L - S.readout.land)).toBeLessThan(0.02);
    expect(C).toBeLessThan(CUBE_AIR.colour.C + 0.01);
    expect(Math.abs(h - S.readout.skyHue)).toBeLessThan(15);
  });

  it('is warmer and lighter toward the sun, and one colour every way when the cube says so', () => {
    const [Lh] = lchOf(hexToRgb(S.air.colour)), [Lt, , ht] = lchOf(hexToRgb(S.toward));
    expect(Lt).toBeGreaterThan(Lh);
    expect(ht).toBeLessThan(120);
    expect(solveCubeAir(readGeocube({ from: 'toy-hill', light: { air: { sun: false } } })).toward).toBeNull();
    expect(solveCubeAir(readGeocube({ from: 'toy-hill', light: { air: { colour: '#808890' } } })).air.colour).toBe('#808890');
  });

  it('is nothing on a cube that names no air, and on an inside', () => {
    expect(solveCubeAir(readGeocube('toy-hill'))).toBeNull();
    expect(geocubeAirOf({ kind: 'geocube', cube: 'toy-hill', show: 'path' })).toBeNull();
    expect(geocubeAirOf({ kind: 'geocube', cube: { from: 'toy-hill', light: { air: true } }, show: 'room' })).toBeNull();
    expect(geocubeAirOf({ kind: 'geocube', cube: { from: 'toy-hill', light: { air: true } }, show: 'path' }).air.visibility).toBeGreaterThan(0);
  });

  it('teaches its words, on the cube and alone', () => {
    expect(() => readCubeAir({ radius: 1 })).toThrow(/radius/);
    expect(() => readCubeAir({ colour: 'blue' })).toThrow(/colour/);
    expect(() => readCubeAir({ thick: 1 })).toThrow(/not a setting/);
    expect(() => readCubeAir({ radius: 40, kind: 'mist' })).toThrow(/not both/);
    expect(() => readGeocube({ from: 'toy-hill', light: { air: { sun: 'up' } } })).toThrow(/light\.air\.sun/);
  });
});

describe('the air channel: toward the sun', () => {
  const A = readAtmosphere({ ...kneeOf(40), colour: '#879ba8' });
  it('adds nothing to a page that does not ask: the same GLSL without `toward` as before it existed', () => {
    const plain = atmosphereInput(A, { sun: [0, 0, 1] });
    expect(plain.toward).toBeUndefined();
    expect(plain.keepSky).toBeUndefined();
    expect(atmosphereGlsl(plain)).not.toMatch(/mix\( c,/);
  });

  it('mixes its colour in toward the sun, outside alone', () => {
    const cfg = atmosphereInput(A, { sun: [0, 0, 1], toward: '#b2a687' });
    expect(cfg.toward).toHaveLength(3);
    expect(atmosphereGlsl(cfg)).toMatch(/mix\( c,/);
    expect(atmosphereInput(A, { toward: '#b2a687' }).toward).toBeUndefined();
  });
});
