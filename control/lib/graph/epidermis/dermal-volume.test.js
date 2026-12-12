import { expect, it } from 'vitest';
import { beardDrape, isFullBeard } from './dermal-volume.js';
import { lockPage } from './hair-strands.js';

const chin = [0, 0.09, 0], corner = [0.026, 0.087, 0.044];
const groom = (width, length) => beardDrape({ chin, corner, jaw: [width, 0.01, 0.035], lengths: { cheek: 24, chin: length } });

it('fits the root boundary and keeps the lip clear on different jaw widths', () => {
  for (const width of [0.048, 0.055, 0.062]) {
    const drape = groom(width, 40);
    const p = [width, 0.01, 0.035];
    expect(drape(p, [1, 0, 0], 0.004, 0)).toEqual(p);
    expect(drape(corner, [0, 1, 0], 0.004, 1)[2]).toBe(corner[2]);
    expect(drape(p, [1, 0, 0], 0.004, 1)[2]).toBe(p[2]);
  }
});

it('scales the hanging chin with beard length within a bounded range', () => {
  const drop = n => -groom(0.055, n)(chin, [0, 1, 0], 0.008, 1)[2];
  expect(drop(0)).toBeCloseTo(0);
  expect(drop(40)).toBeGreaterThan(drop(20));
  expect(drop(120)).toBeLessThan(0.05);
});

it('preserves non-full styles and accepts length overrides', () => {
  expect(isFullBeard({ beardStyle: 'full' })).toBe(true);
  expect(isFullBeard({ beardStyle: { style: 'full', lengths: { chin: 32 } } })).toBe(true);
  expect(isFullBeard({ beardStyle: 'short-boxed' })).toBe(false);
});

it('reserves only one opaque cell and leaves the other lock textures intact', () => {
  const page = beardSeed => lockPage({ w: 128, h: 16, beardSeed }).rgba;
  const base = page(null), beard = page(7);
  expect(beard).toEqual(page(7));
  expect(beard).not.toEqual(page(8));
  for (let row = 0; row < 16; row++) {
    const start = (row * 128 + 32) * 4, end = (row + 1) * 128 * 4;
    expect(beard.slice(start, end)).toEqual(base.slice(start, end));
  }
});
