import { it, expect } from 'vitest';
import { compileLayered } from './station-loft.js';
import { bindLayered } from './station-loft-rig.js';
import { ringSlots } from './body-relational-resample.js';
import { anchorCrew, fitNeckBase } from './neck-stitch.js';

function tube(bone, count, heights, x) {
  const slots = ringSlots(count);
  const stations = heights.map((z, i) => ({
    id: 'st' + i, points: Object.fromEntries(slots.map((slot, k) => {
      const a = k * Math.PI * 2 / count;
      return [slot, [x + (bone === 'torso' ? 0.12 : 0.045) * Math.sin(a), (bone === 'torso' ? 0.12 : 0.045) * Math.cos(a), z]];
    })),
  }));
  return { layer: 1, group: 'Skin', bind: { bone }, slots, stations,
    caps: { back: [x, 0, heights[0] - 0.01], tip: [x, 0, heights.at(-1) + 0.01] } };
}

it.each([48, 64])('joins a %i-slot torso to the neck without moving the jaw', count => {
  const torso = tube('torso', count, [1.2, 1.27, 1.31, 1.36], 0);
  const neck = tube('neck', 32, [1.28, 1.30, 1.32, 1.34, 1.37], 0);
  const original = { parts: { torso, neck } };
  const before = compileLayered(original);
  const fitted = fitNeckBase(original);
  expect(fitted.parts.neck.stations.at(-1)).toBe(neck.stations.at(-1));
  expect(neck.sharedBase).toBeUndefined();
  const mesh = compileLayered(fitted);
  expect(mesh.pointIds).toEqual(before.pointIds);
  expect(mesh.faceIds.filter(id => id.startsWith('neck/base.'))).toHaveLength(count + 32);
  const edges = new Set();
  for (const f of mesh.faces) for (let i = 0; i < 3; i++) edges.add(f[i] + '/' + f[(i + 1) % 3]);
  expect(edges.size).toBe(3 * mesh.faces.length);
  expect([...edges].every(e => edges.has(e.split('/').reverse().join('/')))).toBe(true);
  const root = fitted.parts.neck.bind.blend['st0.' + neck.slots[0]];
  expect(root.torso).toBeGreaterThan(root.neck);
  expect(root.neck).toBeGreaterThan(0);
  bindLayered(mesh, fitted, { boneIndex: { torso: 0, neck: 1 } });
  expect(compileLayered(original)).toEqual(before);
});

it('uses every head boundary vertex and leaves the standalone neck capped', () => {
  const torso = tube('torso', 48, [1.2, 1.27, 1.31, 1.36], 0);
  const neck = tube('neck', 32, [1.28, 1.30, 1.32, 1.34, 1.37], 0);
  const ids = ringSlots(64);
  const points = { ...tube('head', 64, [1.37], 0).stations[0].points, crown: [0, 0, 1.52] };
  const boundary = ids.map((id, i) => [id, ids[(i + 1) % ids.length]]);
  const faces = Object.fromEntries(boundary.map(([a, b], i) => ['f' + i, [b, a, 'crown']]));
  const headSkin = { layer: 1, group: 'Skin', closure: 'open', bind: 'head', mesh: { points, faces, boundary } };
  const recipe = { parts: { torso, neck, headSkin } };
  const fitted = fitNeckBase(recipe, 1);
  expect(fitted.parts.headSkin.mesh.points.crown).toEqual(points.crown);
  expect(fitted.parts.headSkin.mesh.points).not.toEqual(points);
  const mesh = compileLayered(fitted);
  expect(mesh.faceIds.filter(id => id.startsWith('neck/upper.'))).toHaveLength(96);
  const edges = new Set();
  for (const f of mesh.faces) for (let i = 0; i < 3; i++) edges.add(f[i] + '/' + f[(i + 1) % 3]);
  expect(edges.size).toBe(3 * mesh.faces.length);
  expect([...edges].every(e => edges.has(e.split('/').reverse().join('/')))).toBe(true);
  const standalone = compileLayered({ parts: { neck: fitted.parts.neck, torso } });
  expect(standalone.faces.flat()).toContain(standalone.pointIds.indexOf('neck/tip'));
  expect(mesh.faces.flat()).not.toContain(mesh.pointIds.indexOf('neck/tip'));
});

it('anchors both knit edges to the chest and their own shoulder only on the segmented rig', () => {
  const rig = { segmentedNeck: true, joints: { girdleR: { at: [.16,0,1] } },
    bones: ['torso','clavicleR','clavicleL'].map(id => ({ id })) };
  const piece = neck => ({
    ...tube('neck', 8, [1.3,1.31], 0), garment: true,
    bind: { bone: 'torso', blend: { st0: { neck, torso: 1-neck }, tip: { neck: 1 } } },
  });
  const parts = { top_body: piece(.4), topRib_neck: piece(1), outerCollar_neck: piece(1) };
  const anchored = anchorCrew(parts, rig);
  const b = anchored.topRib_neck.bind.blend;
  expect(b['st0.front']).toEqual({ torso: 1 });
  expect(b.tip).toEqual({ torso: 1 });
  for (const [i, side] of [[2,'R'], [6,'L']]) {
    const key = 'st0.' + parts.top_body.slots[i];
    const w = b[key];
    expect(w['clavicle'+side]).toBeGreaterThan(0);
    expect(w['clavicle'+side]+w.torso).toBeCloseTo(1,10);
    expect(w.neck).toBeUndefined();
    expect(anchored.top_body.bind.blend[key].torso).toBeCloseTo(w.torso,10);
  }
  expect(anchored.outerCollar_neck).toBe(parts.outerCollar_neck);
  expect(parts.topRib_neck.bind.blend.tip.neck).toBe(1);
  expect(anchorCrew(parts, { ...rig, segmentedNeck:false })).toBe(parts);
  const high = { top_body: parts.top_body, topCollar_neck: piece(1) };
  expect(anchorCrew(high, rig)).toBe(high);
});
