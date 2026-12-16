import { it, expect } from 'vitest';
import { scoutShots, scoutPreview } from './scout.js';
import { normalizeShoot } from './plan.js';
import { contactFrames } from './contact.js';

import { timeCuts, sequences } from './scout-cuts.js';
import { boardFrame } from './scout-board.js';

const on = 'walker:0';
const subjects = new Map([
  [on, { id: on, kind: 'walker', box: { hgt: 1.75 }, at: (t) => ({ pos: [t, 0, 0], heading: 0 }) }],
]);
const faces = [
  {
    corners: [
      [-20, 0.3, 0],
      [30, 0.3, 0],
      [30, 0.3, 10],
      [-20, 0.3, 10],
    ],
  },
];

it.each([16 / 9, 4 / 3, 9 / 16])('replays the intended scales at aspect %s', (aspect) => {
  const ctx = { subjects, aspect };
  const draft = scoutShots({ on, start: 2, seconds: 10 }, ctx);
  expect(draft.plan.shots.map((s) => s.span)).toEqual([
    [2, 5],
    [5, 9],
    [9, 12],
  ]);
  const { plan } = normalizeShoot(draft.plan, ctx);
  expect(contactFrames(plan, ctx).rows.map((r) => r.frames.map((f) => f.size))).toEqual(
    ['ws', 'ms', 'cu'].map((size) => Array(3).fill(size)),
  );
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

it('cuts on changing velocity and lets an explicit gesture win', () => {
  const actor = { at: (t) => ({ pos: [Math.min(2, t), Math.max(0, t - 2), 0], heading: t < 2 ? 0 : Math.PI / 2 }) };
  const run = (marks, motion) => timeCuts(actor, 0, 6, [0.3, 0.7], marks, motion).decisions;
  expect(run()[0].reason).toBe('turn');
  expect(run([1.7])[0]).toMatchObject({ reason: 'gesture', t: 1.7 });
  expect(run([], false)[0].reason).toBe('rhythm');
  expect(run([5.9])[1].reason).toBe('rhythm');
  const stop = { at: (t) => ({ pos: [Math.min(2, t), 0, 0], heading: 0 }) };
  expect(timeCuts(stop, 0, 6, [0.3, 0.7]).decisions[0].reason).toBe('speed change');
});

it.each(Object.keys(sequences))('returns editable coverage for %s', (preset) => {
  const draft = scoutShots({ on, preset }, { subjects });
  const { plan } = normalizeShoot(draft.plan, { subjects });
  expect(plan.shots).toHaveLength(3);
  expect(draft.comparisons[0].readings).toHaveLength(3);
  expect(plan.shots[2].span[1]).toBe(6);
});

const wall = {
  group: 'wall',
  fill: '#da4931',
  corners: [
    [0, -5, 0],
    [0, 5, 0],
    [0, 5, 2],
    [0, -5, 2],
  ],
};
it('fits a wide static group in portrait and draws only the three chosen frames', async () => {
  const ctx = { subjects, faces: [wall], aspect: 9 / 16 };
  const opts = { group: 'wall', preset: 'architecture' };
  const draft = scoutShots(opts, ctx);
  const preview = await scoutPreview(draft, opts, ctx);
  expect(preview.frames).toBe(3);
  expect(preview.png.toString('ascii', 1, 4)).toBe('PNG');
  for (const r of draft.comparisons[0].readings) expect(r.coverage).toBeGreaterThan(0);
  expect(() => scoutShots({ group: 'missing' }, ctx)).toThrow(/group/);
});

it('keeps previews bounded and adds a middle frame beside gesture cuts', async () => {
  const ctx = { subjects, faces: [], aspect: 16 / 9 };
  const opts = { on, gestures: [1.8] };
  const draft = scoutShots(opts, ctx);
  const preview = await scoutPreview(draft, opts, ctx);
  expect(preview.frames).toBeGreaterThanOrEqual(8);
  expect(preview.frames).toBeLessThanOrEqual(9);
});

it('measures separation against rendered background colours', () => {
  const camera = { pos: [4, 0, 1], look: [0, 0, 1], roll: 0, hfov: 45 };
  const subject = { at: () => ({ pos: [0, 0, 0], heading: 0 }) };
  const measure = (fill) =>
    boardFrame(camera, 0, {
      subject,
      group: 'wall',
      aspect: 1,
      faces: [
        { ...wall, corners: wall.corners.map(([x, y, z]) => [x, y / 5, z]) },
        { ...wall, group: 'bg', fill, corners: wall.corners.map(([, y, z]) => [-1, y, z * 5 - 4]) },
      ],
    }).metrics;
  expect(measure('#ffffff').contrast).toBeGreaterThan(measure(wall.fill).contrast);
});
