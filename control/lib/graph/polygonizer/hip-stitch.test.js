import { describe, expect, it } from 'vitest';
import { compileLayered } from './station-loft.js';
import { bindLayered } from './station-loft-rig.js';
import { ringSlots } from './body-relational-resample.js';

function tube(x, count, heights) {
  const slots = ringSlots(count);
  const stations = heights.map((z, i) => {
    const radius = x ? 0.85 : Math.min(1.9, z * 3);
    return { id: 'st' + i, points: Object.fromEntries(slots.map((slot, k) => {
      const t = k * Math.PI * 2 / count;
      return [slot, [x + radius * Math.sin(t), radius * 0.65 * Math.cos(t), z]];
    })) };
  });
  return { layer: 1, slots, stations, caps: { back: [x, 0, x ? 1 : 0], tip: [x, 0, x ? -2 : 2] } };
}

describe('shared hip rings', () => {
  it.each([[48, 32], [32, 24]])('closes a %i-slot pelvis over two %i-slot thighs', (n, m) => {
    const heights = [0.9, 0.5, 0.25, 0.09, -0.05, -0.3, -1];
    const parts = {
      pelvis: tube(0, n, [0.05, 0.12, 0.2, 0.31, 0.45, 0.6, 1]),
      thighR: tube(1, m, heights), thighL: tube(-1, m, heights),
    };
    for (const [name, part] of Object.entries(parts)) part.bind = name;
    const original = compileLayered({ parts });
    expect(original.hipRings).toBeUndefined();
    parts.pelvis.sharedHip = true;
    const mesh = compileLayered({ parts });
    expect(mesh.pointIds.slice(0, original.pointIds.length)).toEqual(original.pointIds);
    const skin = bindLayered(mesh, { parts }, { boneIndex: { pelvis: 0, thighR: 1, thighL: 2 } });
    for (let i = original.vertices.length; i < mesh.vertices.length; i++) {
      const weights = skin.weights[i];
      expect(weights.reduce((a, b) => a + b)).toBeCloseTo(1);
      expect(weights.filter(w => w > 0)).toHaveLength(2);
      const bones = skin.joints[i].filter((_, k) => weights[k] > 0);
      expect(bones).toContain(0);
      expect(bones).toContain(mesh.pointIds[i].includes('bridgeR') ? 1 : 2);
    }
    const edges = new Map();
    const key = (a, b) => Math.min(a, b) + '/' + Math.max(a, b);
    mesh.faces.forEach((f, i) => {
      for (let j = 0; j < 3; j++) {
        const a = f[j], b = f[(j + 1) % 3], id = key(a, b);
        if (!edges.has(id)) edges.set(id, []);
        edges.get(id).push({ face: mesh.faceIds[i], forward: a < b });
      }
    });
    for (const pair of edges.values()) {
      expect(pair).toHaveLength(2);
      expect(pair[0].forward).not.toBe(pair[1].forward);
    }
    for (const side of ['R', 'L']) {
      const ring = mesh.hipRings[side];
      expect(new Set(ring).size).toBe(m);
      ring.forEach((a, j) => {
        const pair = edges.get(key(a, ring[(j + 1) % m]));
        expect(pair.some(e => e.face.startsWith('pelvis/hip' + side))).toBe(true);
        expect(pair.some(e => e.face.startsWith('thigh' + side + '/'))).toBe(true);
      });
    }
  });
});

it('joins fitted shorts into a closed shell with the same skin weights as the hip', () => {
  const heights = [.9,.5,.25,.09,-.05,-.3,-1];
  const parts = {
    pelvis: tube(0, 48, [.05,.12,.2,.31,.45,.6,.7,.85,1]),
    thighR: tube(1, 32, heights), thighL: tube(-1, 32, heights),
  };
  for (const [name, part] of Object.entries(parts)) {
    part.bind = name;
    const panel = structuredClone(part);
    panel.group = 'Bottom';
    if (name === 'pelvis') {
      part.sharedHip = true;
      panel.joinedShorts = true;
      panel.stations.shift();
    }
    parts['skinBottom_' + name] = panel;
  }
  // Give the final seat row a flat rear span above the smoothed band.
  const rear = parts.skinBottom_pelvis.stations.at(-1).points;
  for (const p of Object.values(rear)) if (p[1] < 0) p[1] = -1.5;
  const mesh = compileLayered({ parts });
  const skin = bindLayered(mesh, { parts }, { boneIndex: { pelvis: 0, thighR: 1, thighL: 2 } });
  const at = slot => mesh.vertices[mesh.pointIds.indexOf('skinBottom_pelvis/st8.' + slot)];
  const back = at('back');
  expect(back[1]).toBeGreaterThan(-1.5);
  expect(back[1]).toBeLessThanOrEqual(parts.pelvis.stations.at(-1).points.back[1] - .045);
  const lobes = Object.keys(rear).filter(k => Math.abs(Math.abs(rear[k][0]) - .95) < .01 && rear[k][1] < 0);
  expect(lobes).toHaveLength(2);
  for (const k of lobes) expect(at(k)[1]).toBeLessThan(-1.5);
  expect(at('front')).toEqual(rear.front);
  expect(mesh.clothHip.size).toBeGreaterThan(100);
  for (const [body, cloth] of mesh.clothHip) {
    expect(mesh.vertices[cloth].every(Number.isFinite)).toBe(true);
    // The test rig has unit hip width. Check the front of the join.
    if (mesh.vertices[body][1] > .36 && mesh.pointIds[cloth].includes('/join_')) {
      const side = mesh.pointIds[body].match(/^pelvis\/bridge([RL])/);
      const x = mesh.vertices[cloth][0];
      if (side) expect(x * (side[1] === 'R' ? 1 : -1)).toBeGreaterThan(0);
      else if (Math.abs(mesh.vertices[body][0]) < 1e-8) expect(x).toBeCloseTo(0, 6);
    }
    expect(skin.weights[cloth]).toEqual(skin.weights[body]);
    expect(skin.joints[cloth]).toEqual(skin.joints[body]);
  }
  const edges = new Map();
  mesh.faces.forEach((face, i) => {
    if (mesh.groups[i] !== 'Bottom') return;
    face.forEach((a, j) => {
      const b = face[(j+1) % 3];
      const key = Math.min(a,b) + '/' + Math.max(a,b);
      if (!edges.has(key)) edges.set(key, []);
      edges.get(key).push(a < b);
    });
  });
  expect(edges.size).toBeGreaterThan(100);
  expect([...edges.values()].every(e => e.length === 2 && e[0] !== e[1])).toBe(true);
});
