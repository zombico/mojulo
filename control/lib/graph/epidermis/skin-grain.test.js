import { expect, it } from 'vitest';
import { headMarks } from './dermal-head.js';
import { relationalHead } from '../polygonizer/head-relational.js';
import { readDermis } from './dermal-map.js';
import { dermalPages, paintIsland, skinGrainAt } from './dermal-texture.js';

const sample = ({ regions, beard = 0, around = 0.06, seed = 7, flush = 1, mpt = 0.9 } = {}) =>
  skinGrainAt({ part: 'head', marks: { length: 0.21, r0: 80 }, around, along: 0.4 },
    { seed, age: 0.35, flush }, f => f({ regions: { face: 1, cheek: 1, ...regions } }), beard, mpt);

it('keeps head pigment stable across chart boundaries and changes it with the seed', () => {
  expect(sample()).toEqual(sample());
  expect(sample()).not.toEqual(sample({ seed: 8 }));
  expect(sample({ around: 0 })).toEqual(sample({ around: 1 }));
  expect(sample({ around: -0.125 })).toEqual(sample({ around: 0.875 }));
});

it('keeps pigment off the scalp, beard, wet margins and areas outside the face', () => {
  for (const regions of [{ scalp: 1 }, { lip: 1 }, { eyelid: 1 }, { face: 0 }]) {
    expect(sample({ regions })).toBeNull();
  }
  expect(sample({ beard: 30 })).toBeNull();
});

it('respects zero flush and filters fine detail out of distant faces', () => {
  const neutral = sample({ flush: 0 }).gain;
  expect(new Set(neutral).size).toBe(1);
  expect(sample({ mpt: 3 })).toEqual(sample({ mpt: 5 }));
  expect(sample()).not.toEqual(sample({ mpt: 3 }));
  const values = Array.from({ length: 512 }, (_, seed) => sample({ seed }).gain[1]);
  expect(values.reduce((s, v) => s + v, 0) / values.length).toBeCloseTo(1, 1);
  expect(Math.min(...values)).toBeGreaterThan(0.65);
  expect(Math.max(...values)).toBeLessThan(1.35);
});

it('adds fine cheek variation independently of authored freckles and keeps the old bake when disabled', () => {
  const marks = headMarks(relationalHead({ sex: 'female' }));
  const { X, Y } = marks.points.malarR;
  const paint = (skinGrain, freckles = 0) => {
    const D = readDermis({ from: 'female', seed: 7, freckles });
    const P = dermalPages({ page: 24 }, D);
    const at = (x, y) => ({ part: 'head', key: 'head', marks: { ...marks, gameSkin: true, skinGrain },
      around: (X + x - 12) / (2 * Math.PI * marks.r0), along: (Y + y - 12) / (marks.length * 1000),
      length: marks.length, girth: 0.55 });
    paintIsland(P, { x: 0, y: 0, w: 24, h: 24 }, D, 1, { grid: (i, j) => at(i * 4, j * 4), texel: at });
    return { albedo: P.albedo, rough: P.rough };
  };
  const legacy = paint(), grain = paint(true), freckles = paint(true, 1);
  expect(legacy).toEqual(paint(false));
  expect(grain.albedo).not.toEqual(legacy.albedo);
  expect(grain.rough).not.toEqual(legacy.rough);
  expect(freckles.albedo).not.toEqual(grain.albedo);
  expect(freckles.rough).toEqual(grain.rough);
});
