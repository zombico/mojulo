import { describe, it, expect } from 'vitest';
import { posedCapePacked, capeGroups, CAPE_POSE } from './cape-poses.js';

// THE POSED CAPE on a library's clip (cape-poses.js): carried by the trunk, never the neck, and swung back about its top
// as one piece by the clip's family. The smallest rig: a torso, a neck, and a cape of two strings of two links behind it.
const bones = [
  { id: 'torso', head: [0, 0, 1.2], tail: [0, 0, 1.45] },
  { id: 'neck', head: [0, 0, 1.45], tail: [0, 0, 1.55] },
  { id: 'cloak_capeS11', head: [0.1, -0.15, 1.4], tail: [0.1, -0.15, 1.2] },
  { id: 'cloak_capeS12', head: [0.1, -0.15, 1.2], tail: [0.1, -0.15, 1.0] },
  { id: 'cloak_capeS21', head: [-0.1, -0.15, 1.4], tail: [-0.1, -0.15, 1.2] },
  { id: 'cloak_capeS22', head: [-0.1, -0.15, 1.2], tail: [-0.1, -0.15, 1.0] },
];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map((x) => 2 * x), c = cross(u, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; };
// (one key: the torso still, the neck nodded a quarter about the side, each cape bone wherever the retarget left it)
const s = Math.SQRT1_2, I = [0, 0, 0, 1];
const key = [[...I, 0, 0, 1.2], [s, 0, 0, s, 0, 0, 1.45], ...[2, 3, 4, 5].map(() => [s, 0, 0, s, 9, 9, 9])].flat();
const clip = { k: 1, b: key, s: 1 };
const at = (P, i) => ({ q: P.b.slice(i * 7, i * 7 + 4), h: P.b.slice(i * 7 + 4, i * 7 + 7) });
const tail = (P, i) => { const { q, h } = at(P, i), d = bones[i].tail.map((x, c) => x - bones[i].head[c]), r = qrot(q, d); return h.map((x, c) => x + r[c]); };

describe('the posed cape on a library clip', () => {
  it('finds each cape and the centre of its top', () => {
    expect(capeGroups(bones)).toEqual([{ ids: [2, 3, 4, 5], top: [0, -0.15, 1.4] }]);
    expect(capeGroups(bones.slice(0, 2))).toEqual([]);
  });
  it('carried by the trunk, not the nodding neck, and swung back as one piece by its family; the rest as it came', () => {
    const P = posedCapePacked(clip, bones, 'run');
    expect(P.b.slice(0, 14)).toEqual(clip.b.slice(0, 14));
    // (every bone of it one turn: no gap between neighbouring strings on a body drawn as rigid parts)
    const qs = [2, 3, 4, 5].map((i) => at(P, i).q);
    for (const q of qs) q.forEach((x, c) => expect(x).toBeCloseTo(qs[0][c], 4));
    // (its top where it hung, the hem swung back (−y, away from the body) by the run's angle, and up)
    at(P, 2).h.forEach((x, c) => expect(x).toBeCloseTo(bones[2].head[c], 4));
    const th = (CAPE_POSE.run * Math.PI) / 180, hem = tail(P, 3);
    expect(hem[1]).toBeCloseTo(-0.15 - 0.4 * Math.sin(th), 3);
    expect(hem[2]).toBeCloseTo(1.4 - 0.4 * Math.cos(th), 3);
    // (each link's head on the one above's tail: the strings unbroken)
    at(P, 3).h.forEach((x, c) => expect(x).toBeCloseTo(tail(P, 2)[c], 4));
    // (a jump flies it further than a stand)
    expect(tail(posedCapePacked(clip, bones, 'flare'), 3)[1]).toBeLessThan(tail(posedCapePacked(clip, bones, 'stand'), 3)[1]);
  });
  it('turns with the trunk: the torso turned a quarter about the vertical, the cape turned with it behind', () => {
    const turned = { ...clip, b: [[0, 0, s, s, 0, 0, 1.2], ...clip.b.slice(7).reduce((a, x, i) => (i % 7 ? a[a.length - 1].push(x) : a.push([x]), a), [])].flat() };
    const hem = tail(posedCapePacked(turned, bones, 'stand'), 3);
    expect(hem[0]).toBeGreaterThan(0.15);   // (behind is now +x)
  });
  it('no cape, or a family it has no angle for: the clip as it came', () => {
    expect(posedCapePacked(clip, bones.slice(0, 2), 'run')).toBe(clip);
    expect(posedCapePacked(clip, bones, 'nope')).toBe(clip);
  });
});
