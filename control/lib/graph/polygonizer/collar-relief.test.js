import { it, expect } from 'vitest';
import { collarRelief, tuckCollar } from './body-relational-field.js';

it('collar relief follows stature and stays below the jaw', () => {
  const at = (x, y, z, w = 1) => collarRelief([x*w, y*w, z*w], [0,0,0], [w,0,-0.2*w]);
  const ridge = at(0.44, 0.4, 0.07);
  expect(ridge).toBeGreaterThan(0);
  expect(at(-0.44, 0.4, 0.07, 2)).toBeCloseTo(2*ridge, 8);
  expect(at(0, 0.4, 0.025)).toBeLessThan(0);
  expect(at(0.5, -0.1, 0.155)).toBeGreaterThan(0);
  expect(at(0, 0.4, 0.6)).toBe(0);
  expect(at(1, 0.4, 0)).toBe(0);
});

it('tucks only the rim without mutating the cached torso', () => {
  const stations = Array.from({ length: 6 }, () => ({ points: { a: [1,2,3], b: [-1,0,3] } }));
  const out = tuckCollar({ stations });
  expect(out.stations[1]).toBe(stations[1]);
  expect(out.stations[5].points.a[1]).toBeCloseTo(1.64);
  expect(stations[5].points.a).toEqual([1,2,3]);
});
