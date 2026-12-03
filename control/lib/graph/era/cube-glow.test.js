import { describe, it, expect } from 'vitest';
import { rampFrom, toHsl } from './look-facets.js';
import { readGeocube, lowerGeocube, geocubeGlowFinishOf, GLOW } from './geocube.js';
import { lookOf } from './style/looks.js';

const STONE = [0xe2, 0xd6, 0xbf];

describe('a ramp lifted by the glow', () => {
  it('eases its light half toward the top: the lit stops under the lightest nearer white, the dark half as it was', () => {
    const plain = rampFrom(STONE, 7, { hi: 0.95 }), lifted = rampFrom(STONE, 7, { hi: 0.95, lift: 0.55 }), L = (c) => toHsl(c)[2];
    expect(L(lifted[4])).toBeGreaterThan(L(plain[4]));
    expect(L(lifted[6])).toBeCloseTo(L(plain[6]), 2);
    expect(lifted.slice(0, 4)).toEqual(plain.slice(0, 4));
    expect(rampFrom(STONE, 7, { lift: 1 })).toEqual(rampFrom(STONE, 7));
  });
});

describe('the cube\'s glow', () => {
  const land = (spec) => lookOf(lowerGeocube(readGeocube(spec), 'outside').kit).swatches.land;

  it('lifts the outside\'s land only where the cube says', () => {
    expect(land({ from: 'toy-hill', light: { glow: true } }).rock).not.toEqual(land('toy-hill').rock);
    expect(land({ from: 'toy-hill', light: { glow: false } }).rock).toEqual(land('toy-hill').rock);
  });

  it('asks its pages for the bloom where the recipe names no finish, and not where it says none', () => {
    expect(geocubeGlowFinishOf({ kind: 'geocube', cube: 'toy-hill', show: 'path' })).toBeNull();
    expect(geocubeGlowFinishOf({ kind: 'geocube', cube: { from: 'toy-hill', light: { glow: true } }, show: 'path' })).toEqual({ bloom: { ...GLOW.bloom } });
    expect(geocubeGlowFinishOf({ kind: 'geocube', cube: { from: 'toy-hill', light: { glow: { bloom: { strength: 1.2 } } } }, show: 'path' }).bloom.strength).toBe(1.2);
    expect(geocubeGlowFinishOf({ kind: 'geocube', cube: { from: 'toy-hill', light: { glow: { bloom: false } } }, show: 'path' })).toBeNull();
  });

  it('teaches its words', () => {
    expect(() => readGeocube({ from: 'toy-hill', light: { glow: { top: 1.2 } } })).toThrow(/light\.glow\.top/);
    expect(() => readGeocube({ from: 'toy-hill', light: { glow: { lift: 0.1 } } })).toThrow(/light\.glow\.lift/);
    expect(() => readGeocube({ from: 'toy-hill', light: { glow: { bloom: { strength: 9 } } } })).toThrow(/light\.glow\.bloom/);
    expect(() => readGeocube({ from: 'toy-hill', light: { glow: { shine: 1 } } })).toThrow(/not a setting/);
  });
});
