import { it, expect } from 'vitest';
import { actionCamera, actionStyles } from './action-camera.js';
import { poses, joints, placed } from './action-pose.js';
import { scoutShots, scoutPreview } from './scout.js';
import { projectPoint } from './frame.js';
import { cameraAt, compileCamera } from './sample.js';
import { normalizeShoot } from './plan.js';

const subject = {
  id: 'walker:0',
  kind: 'walker',
  box: { hgt: 1.75 },
  at: (t) => ({ pos: [t, -t, 0.2], heading: t * 0.72 }),
};
const subjects = new Map([[subject.id, subject]]);
const ctx = { subjects, aspect: 16 / 9, faces: [] };
const options = {
  on: subject.id,
  action: { poses: ['anticipation', 'leap', 'landing'], styles: ['athletic', 'heroic', 'impact'] },
};

it.each([16 / 9, 1, 9 / 16])('fits every joint after follow-key replay at %s', (aspect) => {
  const result = scoutShots(options, { ...ctx, aspect });
  const { plan, warnings } = normalizeShoot(result.plan, { ...ctx, aspect });
  expect(warnings).toEqual([]);
  for (const [i, camera] of plan.cameras.entries()) {
    const track = compileCamera(camera, ctx);
    for (const t of [0, 2, 4]) {
      const cam = cameraAt(track, t);
      for (const point of Object.values(joints(options.action.poses[i]))) {
        const { u, v } = projectPoint(cam, placed(point, subject.at(t)), { aspect });
        expect(Math.min(u, v, 1 - u, 1 - v)).toBeGreaterThan(0.04);
      }
    }
  }
});
it('solves all six poses across the style library above the floor', () => {
  for (const pose of poses)
    for (const style of Object.keys(actionStyles)) {
      const { read, key } = actionCamera({
        pose,
        style,
        height: 1.75,
        aspect: 16 / 9,
        sign: 1,
        subject,
        t: 0,
        sight: () => -1,
        preferred: 80,
      });
      expect(key.pos.offset[2]).toBeGreaterThan(0);
      expect(Number.isFinite(read.score)).toBe(true);
    }
});
it('accepts custom joints, reports both sides and previews without modifying the underlying subject', async () => {
  const opts = { ...options, action: { poses: [joints('sprint', 1), 'twist', 'recovery'], style: 'handheld' } };
  const draft = scoutShots(opts, ctx);
  expect(draft.comparisons).toHaveLength(2);
  expect(draft.plan.cameras[0].shake.style).toBe('handheld');
  expect(draft).toEqual(scoutShots(opts, ctx));
  expect((await scoutPreview(draft, opts, ctx)).frames).toBe(3);
  expect(subject.at(0).pos[2]).toBe(0.2);
});
it('fails clearly on bad action inputs', () => {
  for (const action of [
    { poses: [] },
    { poses: ['sprint', 'typo', 'landing'] },
    { poses: [{}, 'leap', 'landing'] },
    { poses: poses.slice(0, 3), style: 'unknown' },
  ])
    expect(() => scoutShots({ ...options, action }, ctx)).toThrow();
});
