import { it, expect } from 'vitest';
import { compileLayered } from './station-loft.js';
import { bindLayered } from './station-loft-rig.js';
import { ringSlots } from './body-relational-resample.js';

function tube(bone, count, heights, x) {
  const slots = ringSlots(count);
  const stations = heights.map((z, i) => ({
    id: 'st' + i, points: Object.fromEntries(slots.map((slot, k) => {
      const a = k * Math.PI * 2 / count;
      return [slot, [x + 0.04 * Math.sin(a), 0.04 * Math.cos(a), z]];
    })),
  }));
  return { layer: 1, group: 'Skin', bind: bone, slots, stations,
    caps: { back: [x, 0, heights[0] + 0.01], tip: [x, 0, heights.at(-1) - 0.01] } };
}

it('joins both 32/48 ankle loops with consistent winding and the original binding', () => {
  const parts = {};
  for (const side of ['L', 'R']) {
    const x = side === 'R' ? 0.09 : -0.09;
    parts['shank' + side] = tube('shank' + side, 32, [0.2, 0.12, 0.09, 0.06], x);
    parts['foot' + side] = tube('foot' + side, 48, [0.1, 0.09, 0.08, 0.07, 0.04], x);
  }
  const rig = { boneIndex: { shankL: 0, footL: 1, shankR: 2, footR: 3 } };
  const old = compileLayered({ parts });
  for (const side of ['L', 'R']) parts['foot' + side].sharedAnkle = { level: 0.08 };
  const mesh = compileLayered({ parts });
  expect(mesh.pointIds).toEqual(old.pointIds);
  expect(mesh.vertices).toEqual(old.vertices);
  expect(bindLayered(mesh, { parts }, rig)).toEqual(bindLayered(old, { parts }, rig));
  expect(mesh.faces.length).toBeLessThan(old.faces.length);
  expect(mesh.groups.length).toEqual(mesh.faces.length);
  expect(new Set(mesh.faceIds).size).toEqual(mesh.faces.length);
  const edges = new Set();
  for (const f of mesh.faces) for (let i = 0; i < 3; i++) edges.add(f[i] + '/' + f[(i + 1) % 3]);
  expect(edges.size).toBe(3 * mesh.faces.length);
  expect([...edges].every(e => edges.has(e.split('/').reverse().join('/')))).toBe(true);
  for (const side of ['L', 'R']) {
    const strip = mesh.faces.filter((_, i) => mesh.faceIds[i].startsWith('shank' + side + '/ankle.'));
    expect(strip).toHaveLength(80);
    const ids = new Set(strip.flat().map(i => mesh.pointIds[i].split('.')[0]));
    expect(ids).toEqual(new Set(['shank' + side + '/st1', 'foot' + side + '/st2']));
  }
});

it('keeps the foot closed when the shin is absent from a standalone foot study', () => {
  const footR = tube('footR', 48, [0.1, 0.08, 0.06], 0.09);
  const before = compileLayered({ parts: { footR } });
  footR.sharedAnkle = { level: 0.08 };
  expect(compileLayered({ parts: { footR } }).faces).toEqual(before.faces);
});
