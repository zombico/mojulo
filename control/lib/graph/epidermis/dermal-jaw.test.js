import { expect, it } from 'vitest';
import { jawFadeOf } from './dermal-jaw.js';

const marks = {
  cy: 0, r0: 100, length: 0.31,
  points: {
    me: { Z: 0, Y: 62 },
    goL: { X: -135, Y: 67, Z: 38 }, goR: { X: 135, Y: 67, Z: 38 },
    porionL: { X: -162, Z: 105 }, porionR: { X: 162, Z: 105 },
  },
};

it('covers the underside and both jaw corners while keeping the throat and ears clear', () => {
  const fade = jawFadeOf([], marks);
  for (const sign of [-1, 1]) {
    expect(fade(sign * 90, 60)).toBeGreaterThan(0.9);
    expect(fade(sign * 135, 67)).toBeGreaterThan(0.7);
    expect(fade(sign * 162, 100)).toBe(0);
    expect(fade(sign * 90, 43)).toBe(0);
  }
});

it('follows each side of the neck independently and ignores vertices below the chin', () => {
  const samples = [-1, 1].flatMap(sign => Array.from({ length: 17 }, (_, i) => {
    const a = sign * 1.35 * i / 16, r = sign > 0 ? 0.044 : 0.034;
    return [r * Math.sin(a), r * Math.cos(a), 0.014];
  }));
  const fade = jawFadeOf(samples, marks);
  expect(fade(-90, 50)).toBeGreaterThan(fade(90, 50));
  expect(jawFadeOf([...samples, [0.001, 0.001, -0.01]], marks)(0, 50)).toEqual(fade(0, 50));
});
