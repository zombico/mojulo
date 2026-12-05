// The realistic face's direct shapes (layered.js shapedRelations): `forehead` brings the frontal bulb forward over
// the brow, `brow` softens or strengthens the ridge, `ears` scales the ear about its middle (head-relational.js earPart's opt-in `earSize`). Records and composed
// relations only: no head is built.

import { describe, expect, it } from 'vitest';

import { heroRecord, realisticFaceOf } from './layered.js';

const hero = (face) => ({ form: 'realistic', head: 'relational', cast: 'female', face: { seed: 7, ethnicity: 'western', ...face } });

describe('the realistic face\'s forehead and ears', () => {
  it('absent, they add nothing: no earSize, the forehead the roll\'s', () => {
    const R = realisticFaceOf(hero({})).relations;
    expect('earSize' in R).toBe(false);
    expect(realisticFaceOf(hero({ forehead: 0, ears: 0 })).relations.forehead).toBe(R.forehead);
  });

  it('forehead brings the bulb forward (+) and back (−), ears scale the ear', () => {
    const R0 = realisticFaceOf(hero({})).relations, up = realisticFaceOf(hero({ forehead: 1 })).relations, back = realisticFaceOf(hero({ forehead: -1 })).relations;
    expect(up.forehead).toBeGreaterThan(R0.forehead);
    expect(back.forehead).toBeLessThan(R0.forehead);
    expect(realisticFaceOf(hero({ ears: -1 })).relations.earSize).toBeLessThan(1);
    expect(realisticFaceOf(hero({ ears: 1 })).relations.earSize).toBeGreaterThan(1);
  });

  it('brow softens the ridge (−) and strengthens it (+)', () => {
    const R0 = realisticFaceOf(hero({})).relations, soft = realisticFaceOf(hero({ brow: -1 })).relations, strong = realisticFaceOf(hero({ brow: 1 })).relations;
    expect(soft.browProjection).toBeLessThan(R0.browProjection);
    expect(soft.brow).toBeLessThan(strong.brow);
    expect(realisticFaceOf(hero({})).relations.brow).toBe(R0.brow);
  });

  it('out of range is refused by name', () => {
    expect(() => heroRecord(hero({ ears: 2 }))).toThrow(/face\.ears/);
    expect(() => heroRecord(hero({ forehead: -1.5 }))).toThrow(/face\.forehead/);
    expect(() => heroRecord(hero({ brow: 3 }))).toThrow(/face\.brow/);
  });
});
