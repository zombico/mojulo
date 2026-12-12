import { describe, expect, it } from 'vitest';
import { buildConceptMine } from './concept-mine.js';

const surf = key => ({ key, scale: 1.4, tint: [.76, .68, .61] });
const room = { x0: -4, x1: 4, y0: -11, y1: 11, h: 4.5 };
const build = (r = room) => buildConceptMine(r, surf);

describe('rock-cut mine starter', () => {
  it('joins the roof and walls without open interior edges or inverted facets', () => {
    const edges = new Map();
    const skin = build().faces.filter(f => ['stage:mine-rock', 'stage:mine-roof'].includes(f.group));
    expect(skin.length).toBeGreaterThan(0);
    for (const f of skin) {
      const [x] = f.corners[0];
      expect(f.group.endsWith('roof') ? -f.normal[2] : -Math.sign(x) * f.normal[0]).toBeGreaterThan(0);
      f.corners.forEach((p, i) => {
        const q = f.corners[(i + 1) % 3];
        if (p[1] === q[1] && Math.abs(p[1]) === 11 || !p[2] && !q[2]) return;
        const key = [p.join(','), q.join(',')].sort().join('/');
        edges.set(key, (edges.get(key) ?? 0) + 1);
      });
    }
    expect([...edges.values()].every(n => n === 2)).toBe(true);
  });

  it('keeps both landings free, the pair of rails off axis, and the walk clear under every brace', () => {
    for (const r of [room, { x0: 2, x1: 7, y0: 1, y1: 10, h: 3.65 }]) {
      const { faces } = build(r), mid = (r.x0 + r.x1) / 2;
      const rail = faces.filter(f => f.group.endsWith('rail'));
      expect(new Set(rail.flatMap(f => f.corners.map(p => p[0]))).size).toBe(4);
      expect(rail.every(f => f.corners.every(([x]) => x > mid))).toBe(true);
      for (const f of faces) {
        expect(f.uv.flat().every(Number.isFinite)).toBe(true);
        expect(f.corners.every(([x,y,z]) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && z >= 0 && z <= r.h)).toBe(true);
        if (f.group.endsWith('brace')) expect(f.corners.every(p => p[2] >= 2.4)).toBe(true);
        if (f.group.endsWith('sleeper') || f.group.endsWith('rail')) {
          expect(f.corners.every(([,y,z]) => z < .075 && y >= r.y0 + 1.3 && y <= r.y1 - 1.3)).toBe(true);
        }
        expect(f.corners.every(([x,,z]) => Math.abs(x - mid) > 1 || z >= 2.4 || z < .075)).toBe(true);
      }
    }
  });

  it('seats three lamps against their posts on the rail side and skips undersized shells', () => {
    const { seats } = build();
    expect(seats).toEqual(build().seats);
    expect(seats).toHaveLength(3);
    expect(seats.every(l => l.at[0] > 0 && l.n[0] === -1 && l.at[2] > 2)).toBe(true);
    expect(build({ ...room, h: 3 }).faces).toEqual([]);
  });
});
