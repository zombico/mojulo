import { expect, it } from 'vitest';
import { relationalHead } from '../polygonizer/head-relational.js';
import { headMarks } from './dermal-head.js';
import { mouthHairMask, beardCutOf, dermisAt, readDermis } from './dermal-map.js';

const marks = headMarks(relationalHead({ sex: 'male' }));
function coverage(x, y, beardCut, extra = {}) {
  const A = { part: 'head', marks, length: marks.length, girth: 0.5, around: (1 + x / (2 * Math.PI * marks.r0)) % 1, along: y / (1000 * marks.length) };
  const D = readDermis({ from: 'male', beardCut, ...extra });
  return dermisAt(A, D, { detail: false }).regions.beard || 0;
}

it('moves the upper cheek independently of the chin, on both sides', () => {
  for (const sign of [-1, 1]) {
    const edge = cut => {
      for (let y = 150; y >= 65; y--) if (coverage(sign * 90, y, cut) > 0.5) return y;
      return 0;
    };
    const heights = ['high', 'natural', 'scooped', 'low-box', 'detached'].map(edge);
    for (let i = 1; i < heights.length; i++) expect(heights[i - 1]).toBeGreaterThan(heights[i]);
    expect(coverage(sign * 90, 75, 'detached')).toBeGreaterThan(0.5);
    expect(coverage(sign * 90, 75, 'high', { beardStyle: 'goatee' })).toBe(0);
  }
});
it('keeps named cuts stable, varies auto by seed and rejects invalid cuts', () => {
  expect(beardCutOf('high', 98)).toBe('high');
  expect(new Set([1, 2, 3, 4, 5].map(s => beardCutOf('auto', s))).size).toBe(4);
  expect(coverage(90, 108, 'auto', { seed: 17 })).toEqual(coverage(90, 108, beardCutOf('auto', 17)));
  expect(coverage(90, 108, 'natural')).toEqual(coverage(90, 108, undefined));
  expect(() => readDermis({ beardCut: 'bad' })).toThrow(/beardCut/);
});

it('keeps the mouth gap relative to each corner on wider and narrower faces', () => {
  const M = marks.points;
  for (const width of [0.78, 1, 1.26]) {
    const points = { ...M, chL: { ...M.chL, X: M.chL.X * width }, chR: { ...M.chR, X: M.chR.X / width } };
    for (const c of [points.chL, points.chR]) {
      const y = c.Y - 5;
      expect(mouthHairMask(points, c.X, y, { beardConnection: 'open' })).toBe(0);
      expect(mouthHairMask(points, c.X, y, { beardConnection: 'joined' })).toBe(1);
      expect(mouthHairMask(points, c.X, M.pg.Y, { beardConnection: 'open' })).toBe(1);
      expect(mouthHairMask(points, c.X * 1.8, y, { beardConnection: 'open' })).toBe(1);
    }
  }
});

it('separates moustache shape from connectors and keeps bare styles clear', () => {
  const M = marks.points, y = (M.sn.Y + M.ls.Y) / 2;
  expect(mouthHairMask(M, 0, y, { moustacheCut: 'split' })).toBe(0);
  expect(mouthHairMask(M, 0, y, { moustacheCut: 'chevron' })).toBe(1);
  expect(mouthHairMask(M, 0, y, { moustacheCut: 'pencil' })).toBeLessThan(0.5);
  expect(coverage(10, y, 'natural', { moustacheCut: 'clean' })).toBe(0);
  expect(coverage(10, y, 'natural', { moustacheCut: 'chevron', beardStyle: 'chin-strap' })).toBe(0);
  for (const name of ['moustacheCut', 'beardConnection']) {
    expect(() => readDermis({ [name]: 'invalid' })).toThrow(name);
  }
});
