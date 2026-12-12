import { describe, expect, it } from 'vitest';

import { faceListToMesh } from '../figures/face-mesh.js';
import { bevelBoxFaces } from './bevel-box.js';

const center = [-2, 0.15, 4], size = [0.7, 0.04, 0.81];
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
const difference = (a, b) => a.map((x, i) => x - b[i]);

describe('bevelBoxFaces — the panel stays flat, only the edges turn', () => {
  it('defaults to six independent hard faces; even at one shared corner the three normals stay distinct', () => {
    const box = bevelBoxFaces({ size: [2, 2, 2] });
    expect(box).toHaveLength(6);
    const normals = box.flatMap(({ corners, cornerNormals }) => cornerNormals.filter((_, i) => corners[i].every((x) => x === 1)));
    expect(normals).toEqual([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
    expect(faceListToMesh(box).vertexCount).toBe(36);
  });

  it.each([1, 3, 8])('closes each join exactly with analytic unit normals, outward winding and the budget at n=%i', (segments) => {
    const radius = 0.007;
    const box = bevelBoxFaces({ center, size, radius, segments, face: { group: 'panel', fill: '#58776d' } });
    const edges = new Map(), normals = new Map();
    let flat = 0, maxError = 0, leastArea = Infinity;
    for (const { corners, outNormal, cornerNormals } of box) {
      if (cornerNormals.every((v) => v.every((q, i) => q === cornerNormals[0][i]))) flat++;
      const [a, b, c] = corners;
      const [u, v, w] = difference(b, a), [x, y, z] = difference(c, a);
      leastArea = Math.min(leastArea, dot([v * z - w * y, w * x - u * z, u * y - v * x], difference(a, center)));
      for (const [i, point] of corners.entries()) {
        const next = corners[(i + 1) % corners.length], key = point.join(','), normal = cornerNormals[i];
        const edge = key + '>' + next.join(',');
        edges.set(edge, (edges.get(edge) || 0) + 1);
        // Re-derive the normal from the nearest point on the inset sharp box, independently of segmentation.
        const delta = difference(point, center).map((q, j) => Math.sign(q) * Math.max(0, Math.abs(q) - (size[j] / 2 - radius)));
        maxError = Math.max(maxError, Math.abs(1 - Math.hypot(...normal)), Math.abs(1 - Math.hypot(...outNormal)),
          Math.hypot(...difference(delta.map((q) => q / radius), normal)));
        if (normals.has(key) && normals.get(key) !== normal.join(',')) throw new Error('normal seam at ' + key);
        normals.set(key, normal.join(','));
      }
    }
    expect(leastArea).toBeGreaterThan(0);
    expect(maxError).toBeLessThan(1e-11);
    expect(flat).toBe(6);
    expect([...edges].every(([edge, count]) => count === 1 && edges.has(edge.split('>').reverse().join('>')))).toBe(true);
    expect(normals.size - edges.size / 2 + box.length).toBe(2);
    const mesh = faceListToMesh(box, { withNormals: true });
    expect(mesh.vertexCount).toBe(3 * (12 + 24 * segments + 8 * segments ** 2));
    expect(mesh.normals.length).toBe(mesh.positions.length);
    expect(mesh.normals.some((v) => v > 0 && v < 1)).toBe(segments > 1);
  });

  it('keeps bounds and positive panel width at the radius limit; carries styling without mutating input', () => {
    const face = Object.freeze({ group: 'panel', fill: '#446644' });
    const box = bevelBoxFaces({ center, size, radius: 99, face });
    expect(box).toEqual(bevelBoxFaces({ center, size, radius: 0.45 * Math.min(...size), segments: 3, face }));
    expect(box.every((f) => f.group === face.group && f.fill === face.fill)).toBe(true);
    for (const axis of [0, 1, 2]) {
      const values = box.flatMap((f) => f.corners.map((p) => p[axis]));
      expect(Math.min(...values)).toBe(center[axis] - size[axis] / 2);
      expect(Math.max(...values)).toBe(center[axis] + size[axis] / 2);
    }
    expect(Math.abs(box[0].corners[1][1] - box[0].corners[0][1])).toBeCloseTo(size[1] / 10, 12);
  });

  it('carries the analytic bevel normals into the optional live specular stream only when requested', () => {
    const face = { fill: '#6688aa', spec: [0.45, 24], smoothSpec: true };
    const box = bevelBoxFaces({ size, radius: 0.004, face });
    expect(faceListToMesh(box).specNormals).toBeUndefined();
    const mesh = faceListToMesh(box, { withNormals: true, withSpecNormals: true });
    expect(mesh.specNormals).toEqual(mesh.normals);
    expect(mesh.specNormals.some((x) => x > 0 && x < 1)).toBe(true);
  });

  it('rejects invalid dimensions and out-of-budget requests before building', () => {
    for (const bad of [{ size: [0, 1, 1] }, { size: [1, 2] }, { center: [NaN, 0, 1] }, { radius: -1 }, { radius: Infinity },
      { segments: 1.5 }, { segments: 0 }, { segments: 9 }]) {
      expect(() => bevelBoxFaces({ size, ...bad })).toThrow(RangeError);
    }
  });
});
