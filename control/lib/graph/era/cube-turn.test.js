import { describe, it, expect } from 'vitest';
import { rampFrom, toHsl } from './look-facets.js';
import { readGeocube, lowerGeocube } from './geocube.js';
import { lookOf } from './style/looks.js';

const turn = { key: 43, shade: 45, lit: 60, hold: 0.9 };
// a hue's signed distance from another, in degrees
const off = (a, b) => ((a - b + 540) % 360) - 180;
const GREEN = [0x62, 0xb2, 0x4a], EARTH = [0xb1, 0x84, 0x65];

describe('a ramp turned by the light', () => {
  it('turns a green\'s shade away from the sun\'s yellow (toward blue-green) and its lit toward it (yellow-green)', () => {
    const r = rampFrom(GREEN, 7, { turn }), h = r.map((c) => toHsl(c)[0]), base = toHsl(GREEN)[0];
    expect(off(h[0], base)).toBeGreaterThan(20);
    expect(off(h[6], base)).toBeLessThan(-20);
    expect(toHsl(r[3])).toEqual(toHsl(rampFrom(GREEN, 7)[3]));
  });

  it('turns a warm earth the other way: its shade toward red, its lit toward gold', () => {
    const r = rampFrom(EARTH, 7, { turn }), h = r.map((c) => toHsl(c)[0]), base = toHsl(EARTH)[0];
    expect(off(h[0], base)).toBeLessThan(-20);
    expect(off(h[6], base)).toBeGreaterThan(0);
  });

  it('never turns its lit past the key, and holds its colour into the shade', () => {
    const near = [0xd0, 0xb0, 0x40], r = rampFrom(near, 7, { turn }), keyOff = Math.abs(off(toHsl(near)[0], turn.key));
    expect(Math.abs(off(toHsl(r[6])[0], toHsl(near)[0]))).toBeLessThanOrEqual(keyOff + 0.5);
    const plain = rampFrom(GREEN, 7), turned = rampFrom(GREEN, 7, { turn });
    expect(toHsl(turned[1])[1]).toBeGreaterThan(toHsl(plain[1])[1]);
  });
});

describe('the cube\'s turn', () => {
  const grass = (spec) => lookOf(lowerGeocube(readGeocube(spec), 'outside').kit).swatches.land.grass;

  it('turns the outside\'s land only where the cube says, and leaves every other cube\'s ramps as they were', () => {
    expect(grass({ from: 'toy-hill', light: { turn: true } })).not.toEqual(grass('toy-hill'));
    expect(grass({ from: 'toy-hill', light: { turn: false } })).toEqual(grass('toy-hill'));
  });

  it('teaches its words', () => {
    expect(() => readGeocube({ from: 'toy-hill', light: { turn: { shade: 120 } } })).toThrow(/light\.turn\.shade/);
    expect(() => readGeocube({ from: 'toy-hill', light: { turn: { hold: 0.1 } } })).toThrow(/light\.turn\.hold/);
    expect(() => readGeocube({ from: 'toy-hill', light: { turn: { spin: 1 } } })).toThrow(/not a setting/);
    expect(() => readGeocube({ from: 'toy-hill', light: { turn: 'yes' } })).toThrow(/light\.turn/);
  });
});
