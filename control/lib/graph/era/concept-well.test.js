import { describe, expect, it } from 'vitest';
import { buildConceptWell } from './concept-well.js';

const surf = (key) => ({ key, tint: [0.91, 0.86, 0.78], group: 'stage:' + key, scale: 2.2, cell: 0.63 });
const room = { x0: -6, x1: 6, y0: -6, y1: 6, h: 6.2 };
const { faces, seats, colliders } = buildConceptWell(room, surf);

describe('the octagonal well house', () => {
  it('keeps the architecture in the shell, including an offset non-square room', () => {
    for (const r of [room, { x0: 14, x1: 25, y0: -1, y1: 11, h: 5.8 }]) {
      const g = buildConceptWell(r, surf);
      expect(g.faces.every(f => f.corners.every(([x,y,z]) =>
        x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && z >= 0 && z <= r.h))).toBe(true);
      expect(g.faces.every(f => Math.abs(Math.hypot(...f.normal) - 1) < 0.0001)).toBe(true);
      expect(g.faces.every(f => !f.texture || f.uv.length === f.corners.length && f.uv.flat().every(Number.isFinite))).toBe(true);
    }
  });
  it('leaves the luminous pane to the native oculus, and seats only a warm +Y lamp', () => {
    expect(faces.some(f => f.group === 'stage:window')).toBe(false);
    const bevel = faces.filter(f => f.group === 'stage:well-throat');
    expect(bevel).toHaveLength(20);
    expect(bevel.every(f => f.corners.slice(0, 2).every(([x,y,z]) =>
      Math.abs(Math.hypot(x,y) - 0.74) < 0.00001 && Math.abs(z - (room.h - 0.04)) < 0.00001))).toBe(true);
    const roof = faces.filter(f => f.group === 'stage:well-vault');
    expect(new Set(roof.map(f => f.normal.join(','))).size).toBe(8);
    expect(roof.every(f => f.normal[2] < 0)).toBe(true);
    expect(seats.map(s => s.n)).toEqual([[0,-1,0]]);
  });
  it('keeps the water inside the coping, the corners and tank solid, and two walkable bypasses', () => {
    const water = faces.find(f => f.group === 'stage:well-water');
    expect(water.corners).toHaveLength(8);
    const rim = faces.filter(f => f.group === 'stage:well-coping');
    expect(Math.min(...rim.flatMap(f => f.corners.map(p => p[2])))).toBeGreaterThan(water.corners[0][2]);
    const blocked = (x,y) => colliders.some(c => x > c.min[0] - 0.32 && x < c.max[0] + 0.32 &&
      y > c.min[1] - 0.32 && y < c.max[1] + 0.32);
    expect(blocked(0,0)).toBe(true);
    for (const s of [-1, 1]) {
      for (const q of [-1, 1]) expect(blocked(5*s,5*q)).toBe(true);
      for (let i = -60; i <= 60; i++) expect(blocked(s * Math.min(2.8, 6 - Math.abs(i) / 10), i / 10)).toBe(false);
    }
  });
});
