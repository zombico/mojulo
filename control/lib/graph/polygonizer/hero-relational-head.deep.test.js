// hero-relational-head.deep.test.js — the hero's relational head is laid out on a tune SOLVED once and kept
// (hero-relational-head.js HEAD_TUNES): each pole's kept tune is the solver's. A solve takes most of a minute, so this
// sweep is deep: it says something only when head-relational.js's solver or its relations move (then re-pin, in the
// same commit, knowing every minted relational head moves with it).
import { describe, it, expect } from 'vitest';

import { solveTune } from './head-relational.js';
import { HEAD_TUNES, HEAD_BASE } from './hero-relational-head.js';

describe('the relational hero head\'s kept tunes', () => {
  for (const sex of Object.keys(HEAD_TUNES)) it(`${sex}: the solver's`, { timeout: 300000 }, () => {
    expect(solveTune({ sex }).tune).toEqual(HEAD_TUNES[sex]);
  });
});

// THE BASE (realistic laws 22): each sex's base tune is the solver's for its own relations (the pole's with the laws' laid
// on), so the base head meets what it names; its calipers are pinned in hero-relational-head.test.js
describe('the relational hero head\'s bases', () => {
  for (const sex of Object.keys(HEAD_BASE)) it(`${sex}: its tune the solver's for its relations`, { timeout: 300000 }, () => {
    expect(solveTune({ sex, relations: HEAD_BASE[sex].relations }).tune).toEqual(HEAD_BASE[sex].tune);
  });
});
