import { it, expect } from 'vitest';
import { scoutShots } from './scout.js';
import { normalizeShoot } from './plan.js';
import { contactFrames } from './contact.js';

const on = 'walker:0';
const subjects = new Map([[on, { id: on, kind: 'walker', box: { hgt: 1.75 },
  at: t => ({ pos: [t, 0, 0], heading: 0 }) }]]);
const faces = [{ corners: [[-20, .3, 0], [30, .3, 0], [30, .3, 10], [-20, .3, 10]] }];

it.each([16 / 9, 4 / 3, 9 / 16])('replays the intended scales at aspect %s', aspect => {
  const ctx = { subjects, aspect };
  const draft = scoutShots({ on, start: 2, seconds: 10 }, ctx);
  expect(draft.plan.shots.map(s => s.span)).toEqual([[2, 5], [5, 9], [9, 12]]);
  const { plan } = normalizeShoot(draft.plan, ctx);
  expect(contactFrames(plan, ctx).rows.map(r => r.frames.map(f => f.size)))
    .toEqual(['ws', 'ms', 'cu'].map(size => Array(3).fill(size)));
  expect(draft.composition.notes).toEqual([]);
});
it('switches the whole cut for a wall and respects a forced side', () => {
  const ctx = { subjects, faces };
  const draft = scoutShots({ on }, ctx);
  expect(draft.side).toBe('right');
  expect(draft.comparisons[0].blocked).toHaveLength(0);
  expect(draft.comparisons[1].blocked.length).toBeGreaterThan(0);
  expect(scoutShots({ on, side: 'left' }, ctx).side).toBe('left');
});
it('rejects unknown targets and unsafe durations', () => {
  expect(() => scoutShots({ on: 'missing' }, { subjects })).toThrow(/subject/);
  expect(() => scoutShots({ on, seconds: -1 }, { subjects })).toThrow(/seconds/);
});
