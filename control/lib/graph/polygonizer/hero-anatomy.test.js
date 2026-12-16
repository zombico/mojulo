import { it, expect } from 'vitest';
import { measureAnatomy } from './hero-anatomy.js';
import { kneeCalf } from './body-relational-contours.js';

it('measures role aliases and detached offsets without freezing the source', () => {
  const joints = { root: [0, 0, 1], hinge: [0, 0, 0.6], end: [0, 0, 0.1], ball: [0, 0.1, 0], tip: [0, 0.2, 0] };
  const rig = { joints, legs: { R: { hip: 'root', knee: 'hinge', hock: 'end', toeBase: 'ball', toeTip: 'tip' } } };
  const stations = [{ points: { a: [0, -0.05, 0], b: [0, 0.05, 0] } }];
  const parts = { thighR: { stations: [{ points: { a: [0, 0, 0.8] } }] }, shankR: { stations: [{ points: { a: [0, -0.05, 0.3], b: [0, 0.05, 0.3] } }] }, footR: { stations } };
  const { R, L } = measureAnatomy({ parts }, { rig });
  expect(R.leg.thighLength).toBeCloseTo(0.4);
  expect(R.leg.shankLength).toBeCloseTo(0.5);
  expect(R.leg.foot.heel).toEqual([0, -0.05, -0.1]);
  expect(R.leg.foot.toeTip).toEqual([0, 0.2, -0.1]);
  expect(R.leg.radii.shank[0][1]).toBeCloseTo(0.05);
  expect(L.leg).toBeNull();
  expect(R.hand).toBeNull();
  expect(Object.isFrozen(R.leg.hip)).toBe(true);
  joints.root[2] = 2;
  expect(R.leg.hip[2]).toBe(1);
});

it('shapes one knee seam and staggers calf bellies without touching the ankle or hip', () => {
  const row = z => ({ points: { front: [0, 0.05, z], back: [0, -0.05, z], outer: [0.05, 0, z], inner: [-0.05, 0, z] } });
  const thigh = { stations: [row(0.4), row(0)] };
  const shank = { stations: [row(0), row(-0.094), row(-0.154), row(-0.38)] };
  kneeCalf({ kneeR: [0, 0, 0], ankleR: [0, 0, -0.38] }, thigh, shank);
  const [knee, high, low, ankle] = shank.stations;
  expect(thigh.stations[1]).toEqual(knee);
  expect(knee.points.front[1]).toBeGreaterThan(0.054);
  expect(high.points.outer[0]).toBeGreaterThan(low.points.outer[0]);
  expect(low.points.inner[0]).toBeLessThan(high.points.inner[0]);
  expect(ankle).toEqual(row(-0.38));
  expect(thigh.stations[0]).toEqual(row(0.4));
});
