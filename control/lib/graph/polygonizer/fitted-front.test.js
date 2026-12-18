import { expect, it } from 'vitest';
import { fittedFront, fittedBack, clearShortsHip } from './fitted-front.js';
import { validateOutfitBuild } from '../outfit/expand.js';

const rig = { joints: { hipR: { at: [.09, .05, .93] } } };
const points = { front: [0,.13,.885], left: [-.04,.13,.885], right: [.04,.13,.885],
  back: [0,-.11,.885], side: [.16,.07,.885] };
const panel = { garment: true, caps: { back: [0,.02,.8] }, stations: [{ points },
  { points: { front: [0,.11,1.05] } }], bind: { bone: 'pelvis' } };
const parts = { skinBottom_pelvis: panel, pelvis: {}, skinBottom_thighR: {} };

it('keeps the original cut by default and ignores builds without fitted bottoms', () => {
  expect(fittedFront(parts, rig)).toBe(parts);
  expect(fittedFront(parts, rig, 0)).toBe(parts);
  const loose = { bottom_pelvis: panel };
  expect(fittedFront(loose, rig, 1)).toBe(loose);
});

it('shapes one symmetric front while keeping the waist, sides, rear, body and weights intact', () => {
  const full = fittedFront(parts, rig, 1);
  const half = fittedFront(parts, rig, .5);
  const p = full.skinBottom_pelvis.stations[0].points;
  expect(p.front[1]).toBeGreaterThan(p.left[1]);
  expect(p.left.slice(1)).toEqual(p.right.slice(1));
  expect(half.skinBottom_pelvis.stations[0].points.front[1]).toBeCloseTo((p.front[1]+.13)/2, 8);
  expect(points.front).toEqual([0,.13,.885]);
  expect(p.side).toBe(points.side);
  expect(p.back).toBe(points.back);
  expect(full.skinBottom_pelvis.stations[1]).toBe(panel.stations[1]);
  expect(full.skinBottom_pelvis.bind).toBe(panel.bind);
  expect(full.pelvis).toBe(parts.pelvis);
  expect(full.skinBottom_thighR).toBe(parts.skinBottom_thighR);
});

it('accepts finite outfit volume values in the unit interval', () => {
  const build = pouchVolume => validateOutfitBuild({ type: 'outfit', style: 'bikeShorts', pouchVolume });
  for (const volume of [0,.55,1]) expect(build(volume)).toEqual([]);
  for (const volume of [-1, 1.1, '1', NaN]) expect(build(volume).join()).toContain('pouchVolume');
});

it('keeps tucked hip edges outside the matching skin row and preserves the turned hem', () => {
  const skin = { front: [0,.1,.84], right: [.15,0,.84], left: [-.15,0,.84], back: [0,-.1,.84] };
  const hip = { id: 'st1', points: { ...skin, right: [.145,0,.84], left: [-.145,0,.84] } };
  const hem = { id: 'hem', points: skin };
  const body = { pelvis: { stations: [{ id: 'st0', points: {} }, { id: 'st1', points: skin }] } };
  const input = { skinBottom_pelvis: { garment: true, stations: [hip, hem] } };
  const [row, end] = clearShortsHip(input, body, rig).skinBottom_pelvis.stations;
  expect(row.points.right[0]).toBeGreaterThan(.153);
  expect(row.points.left[0]).toBeCloseTo(-row.points.right[0]);
  expect(row.points.back[2]).toBeLessThan(skin.back[2]);
  expect(row.points.front).toEqual(skin.front);
  expect(end).toBe(hem);
  expect(hip.points.right[0]).toBe(.145);
});

it('shapes paired shoulder blades and smooths a folded collar row without moving the binding', () => {
  const skeleton = { joints: { shoulderR:{ at:[.2,0,1.5] }, hipR:{ at:[.09,0,1] } } };
  const stations = [1.1,1.25,1.4,1.48,1.52,1.55,1.547,1.57,1.59,1.61].map(z => ({
    points: { back:[0,-.14,z], left:[-.09,-.14,z], right:[.09,-.14,z], front:[0,.12,z] },
  }));
  const top_body = { garment:true, stations };
  const rows = fittedBack({ top_body },skeleton).top_body.stations;
  const { left, right, back } = rows[2].points;
  expect(left[1]).toBeCloseTo(right[1], 8);
  expect(left[1]).toBeLessThan(-.14);
  expect(back[1]).toBeGreaterThan(-.14);
  expect(rows[5].points.back[2]).toBeLessThan(rows[6].points.back[2]);
  expect(rows.slice(-2)).toEqual(stations.slice(-2));
  expect(rows[0]).toEqual(stations[0]);
  expect(rows.map(r => r.points.front)).toEqual(stations.map(r => r.points.front));
  expect(stations[2].points.left[1]).toBe(-.14);
});

it('tapers the fitted back below the armholes without widening the waist', () => {
  const skeleton = { joints: { shoulderR:{ at:[.2,0,1.5] }, hipR:{ at:[.09,0,1] } } };
  const stations = [1.09,1.18,1.27,1.34,1.5,1.56,1.59].map(z => ({
    points: { left:[-.145,-.105,z], right:[.145,-.105,z], side:[.17,0,z], back:[0,-.13,z] },
  }));
  const top_body = { garment:true, stations };
  const rows = fittedBack({ top_body },skeleton).top_body.stations;
  const reach = i => rows[i].points.right[0];
  expect(reach(3)).toBeGreaterThan(reach(2));
  expect(reach(2)).toBeGreaterThan(reach(1));
  expect(reach(1)).toBe(.145);
  // Collar smoothing blends neighboring rows. Allow 0.1 mm at shoulder height.
  expect(Math.abs(reach(4)-.145)).toBeLessThan(.0001);
  expect(rows[3].points.left[0]).toBeCloseTo(-reach(3), 8);
  expect(rows.map(r => r.points.side)).toEqual(stations.map(r => r.points.side));
});
