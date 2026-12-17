import { expect, it } from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import { lightFineness, lightFalloff, lightMapSource } from './light-profile.js';

it('clamps fineness and defaults to 0.8', () => {
  expect(['', '?fineness=no', '?fineness=-1', '?fineness=2', '?fineness=.4'].map(lightFineness)).toEqual([.8, .8, 0, 1, .4]);
});

it.each([0, .8, 1])('retains soft shoulders without hard edges at %s', fine => {
  for (const dust of [false, true]) {
    const samples = Array.from({ length: 101 }, (_, i) => lightFalloff(i / 100, fine, dust));
    expect(samples[0]).toBeCloseTo(1);
    expect(samples[100]).toBe(0);
    expect(samples.slice(1).every((v, i) => v < samples[i])).toBe(true);
  }
  expect(lightFalloff(.35, fine, true)).toBeGreaterThan(lightFalloff(.35, fine));
});

it('shares two transparent textures between emitted channels', () => {
  const page = {};
  const map = dust => new Function('THREE', 'window', 'return ' + lightMapSource(dust))(T, page);
  const glow = map(false);
  expect(map(false)).toBe(glow);
  expect(map(true)).not.toBe(glow);
  expect(glow.image.data[3]).toBe(0);
  expect(glow.generateMipmaps).toBe(true);
});
