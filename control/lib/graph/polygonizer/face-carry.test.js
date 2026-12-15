import { expect, it } from 'vitest';
import { carriedBy, CARRY } from './face-carry.js';

it('keeps carrier order across negative cells and recomputes weights for each rider', () => {
  const V = [[0.001, 0, 0], [-0.001, 0, 0], [0, 0, 0], [0.001, 0, 0], [1, 1, 1]];
  const mask = [true, true, false, false, false];
  const w = Math.exp(-(0.002 ** 2) / CARRY.sigma ** 2);
  const k = 1 / (1 + w);
  const result = carriedBy(V, mask);
  expect(result.slice(0, 2)).toEqual([null, null]);
  expect(result[2]).toEqual([1, 0.5, 0, 0.5]);
  expect(result[3]).toEqual([1, w * k, 0, k]);
  expect(result[4]).toEqual([]);
  expect(carriedBy(V, V.map(() => false))).toEqual(V.map(() => []));
});

it('preserves the weak influence cutoff even inside the same search cell', () => {
  const V = [[0, 0, 0], [0.015, 0, 0], [0.016, 0, 0]];
  const [, near, far] = carriedBy(V, [true, false, false]);
  expect(near).toEqual([0, Math.exp(-(0.015 ** 2) / CARRY.sigma ** 2)]);
  expect(far).toEqual([]);
});
