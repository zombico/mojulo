import { expect, it } from 'vitest';
import { scoutShots, scoutPreview } from './scout.js';
import { normalizeShoot } from './plan.js';
import { compileCamera, cameraAt } from './sample.js';
import { pairAt } from './fight.js';
import { projectPoint } from './frame.js';

const subjects = new Map(
  ['a', 'b'].map((id, i) => [
    id,
    {
      id,
      kind: 'walker',
      box: { hgt: 1.65 + i * 0.15 },
      at: (t) => ({
        pos: [0.4 * t + (i ? 0.65 : -0.65) * Math.cos(t * 0.22), (i ? 0.65 : -0.65) * Math.sin(t * 0.22), 0],
        heading: 0,
      }),
    },
  ]),
);
const opts = { on: 'a', against: 'b', preset: 'fight', seed: 91 };
const ctx = { subjects, aspect: 16 / 9, faces: [] };

it('replays camera keys and preview bytes while distinct seeds vary the plan', async () => {
  const a = scoutShots(opts, ctx),
    b = scoutShots(opts, ctx);
  expect(a).toEqual(b);
  expect((await scoutPreview(a, opts, ctx)).png.equals((await scoutPreview(b, opts, ctx)).png)).toBe(true);
  const plans = new Set(Array.from({ length: 12 }, (_, seed) => JSON.stringify(scoutShots({ ...opts, seed }, ctx).plan)));
  expect(plans.size).toBe(12);
});

it.each([16 / 9, 9 / 16])('keeps screen order through a rotating exchange at %s', (aspect) => {
  for (const side of ['left', 'right']) {
    const scene = { ...ctx, aspect };
    const draft = scoutShots({ ...opts, side }, scene);
    const { plan, warnings } = normalizeShoot(draft.plan, scene);
    expect(warnings).toEqual([]);
    for (const [i, shot] of plan.shots.entries()) {
      const track = compileCamera(plan.cameras[i], scene);
      for (let j = 0; j <= 16; j++) {
        const t = shot.span[0] + (j / 16) * (shot.span[1] - shot.span[0]);
        const cam = cameraAt(track, t),
          { points } = pairAt(opts, scene, i, t);
        const project = (k) => projectPoint(cam, points[k], { aspect });
        expect((project('0head').u - project('1head').u) * (side === 'left' ? 1 : -1)).toBeGreaterThan(0.06);
        for (const k of ['0head', '1head', '0leftHand', '1rightHand']) {
          const { u, v } = project(k);
          expect(Math.min(u, v, 1 - u, 1 - v)).toBeGreaterThan(0.02);
        }
      }
    }
  }
});

it('rejects invalid partners, seeds and pose counts', () => {
  for (const change of [{ against: 'a' }, { against: 'missing' }, { seed: -1 }, { seed: 2.2 }, { pairs: [[]] }])
    expect(() => scoutShots({ ...opts, ...change }, ctx)).toThrow();
});
