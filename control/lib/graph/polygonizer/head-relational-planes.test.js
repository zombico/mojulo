import { describe, expect, it } from 'vitest';
import { HEAD_V, relationalHead } from './head-relational.js';

// Read the anterior skin along +y. Offsets scale with the head like the pads.
function front(head, name, dx, dz, side = 1) {
  const p = head.points[name], x = side * (p.x + dx * HEAD_V), z = p.z + dz * HEAD_V;
  let lo = 0, hi = HEAD_V;
  for (let i = 0; i < 28; i++) {
    const y = (lo + hi) / 2;
    if (head.field({ x, y, z }) < 0) lo = y;
    else hi = y;
  }
  return lo;
}

describe('realistic laws 24, transitions around the eye and mouth', () => {
  for (const sex of ['male', 'female']) it(sex, () => {
    const build = (relations) => relationalHead({ sex, relations, seat: 2, globes: false });
    const old = build({}), off = build({ facialPlanes: 0 }), next = build({ facialPlanes: 1 });
    expect(next.points).toEqual(old.points);
    for (const probe of [['eyeR', 0.016, -0.055], ['chR', 0.023, 0.008], ['fzR', -0.023, 0.078]]) {
      const before = front(old, ...probe), after = front(next, ...probe);
      expect(front(off, ...probe)).toBe(before);
      expect(after - before).toBeGreaterThan(0.0002);
      expect(after - before).toBeLessThan(0.005);
      expect(front(next, ...probe, -1)).toBeCloseTo(after, 5);
    }
    expect(front(next, 'vertex', 0, -0.07)).toBe(front(old, 'vertex', 0, -0.07));
  });
});

describe('realistic laws 25, seated eyelids', () => {
  for (const sex of ['male', 'female']) it(`${sex} keeps the lash lines on the globe and the pupil spacing fixed`, () => {
    const build = (orbitalWrap, blink = 0) => relationalHead({
      sex, seat: 2, relations: { facialPlanes: 1, orbitalWrap }, actions: { blink },
    });
    const old = build(0), next = build(1), closed = build(1, 1);
    for (const [i, globe] of next.globes.entries()) {
      const before = old.globes[i].centre, after = globe.centre;
      expect(after.x).toBe(before.x);
      expect(after.z).toBe(before.z);
      const travel = (before.y - after.y) / HEAD_V;
      expect(travel).toBeGreaterThan(0);
      expect(travel).toBeLessThanOrEqual(0.014001);
      const a = old.relational.eyeRigs[i].margins, b = next.relational.eyeRigs[i].margins;
      for (const lid of ['upper', 'lower']) for (const t of [0.4, 0.5, 0.6]) {
        const p = a[lid](t).c, q = b[lid](t).c;
        expect(p.y - q.y).toBeCloseTo(travel, 9);
        expect(p.z).toBe(q.z);
      }
      for (const t of [0.15, 0.85]) {
        const gap = (m) => m.upper(t).c.z - m.lower(t).c.z;
        expect(gap(b)).toBeGreaterThan(0);
        expect(gap(b)).toBeLessThan(gap(a));
      }
      expect(b.shut).toBe(false);
      const shut = closed.relational.eyeRigs[i].margins;
      expect(shut.shut).toBe(true);
      for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) {
        expect(shut.upper(t).c.z).toBeCloseTo(shut.lower(t).c.z, 10);
      }
    }
  });
});

describe('realistic laws 26, facial contours', () => {
  for (const sex of ['male', 'female']) it(`${sex} rounds the fold and sidewall without shifting the opening or lip anchors`, () => {
    const build = (extra) => relationalHead({
      sex, seat: 2, relations: { facialPlanes: 1, orbitalWrap: 1, ...extra },
    });
    const old = build({}), next = build({ facialContours: 1 });
    expect(next.points).toEqual(old.points);
    for (const [i, eye] of next.relational.eyeRigs.entries()) {
      const before = old.relational.eyeRigs[i].margins;
      for (const t of [0.15, 0.5, 0.85]) {
        expect(eye.margins.upper(t).c).toEqual(before.upper(t).c);
        expect(eye.margins.lower(t).c).toEqual(before.lower(t).c);
      }
      expect(eye.margins.crease(0.5).c.z).toBe(before.crease(0.5).c.z);
      for (const name of ['noseWall', 'upperLipPlate']) {
        const piece = (h) => h.vajras.find((v) => v.name === name + eye.side);
        const a = piece(old), b = piece(next);
        expect(b.a).toEqual(a.a);
        expect(b.b).toEqual(a.b);
        if (name === 'noseWall') expect(b.r[1]).toBeGreaterThan(a.r[1]);
        else expect(b.c.y).toBeGreaterThan(a.c.y);
      }
    }
  });
});

describe('realistic laws 27, female frontal plane', () => {
  for (const forehead of [0, 0.02, 0.04]) it(`broadens the forehead at ${forehead} without moving the eyes`, () => {
    const build = (extra) => relationalHead({
      sex: 'female', seat: 2, globes: false,
      relations: { forehead, temple: 1, facialPlanes: 1, orbitalWrap: 1, facialContours: 1, ...extra },
    });
    const old = build({}), next = build({ frontalPlane: 1 });
    const depth = (h) => front(h, 'eyeR', 0, 0.16);
    expect(depth(next)).toBeGreaterThan(depth(old));
    expect(depth(next) - depth(old)).toBeLessThan(0.003);
    expect(depth(next)).toBeCloseTo(front(next, 'eyeR', 0, 0.16, -1), 5);
    expect(front(next, 'g', 0, 0.1)).toBeCloseTo(front(old, 'g', 0, 0.1), 4);
    expect(next.points).toEqual(old.points);
    for (const [i, eye] of next.relational.eyeRigs.entries()) {
      const before = old.relational.eyeRigs[i].margins;
      for (const t of [0.2, 0.5, 0.8]) {
        expect(eye.margins.upper(t).c).toEqual(before.upper(t).c);
        expect(eye.margins.lower(t).c).toEqual(before.lower(t).c);
      }
    }
  });
});

describe('realistic laws 29, lower lip support', () => {
  for (const sex of ['female', 'male']) it(`softens the ${sex} fold while retaining lip projection`, () => {
    const build = (lowerLipSupport) => relationalHead({ sex, relations: { facialPlanes: 1, facialContours: 1, lowerLipSupport } });
    const old = build(0), next = build(1);
    const fold = front(next, 'li', 0, -0.055);
    expect(fold).toBeGreaterThan(front(old, 'li', 0, -0.055) + 0.005 * HEAD_V);
    expect(fold).toBeLessThan(front(next, 'li', 0, 0));
    expect(next.points.li).toEqual(old.points.li);
    expect(next.points.pg).toEqual(old.points.pg);
  });
});

describe('realistic laws 30, lid detail', () => {
  for (const sex of ['female', 'male']) it(`tapers the ${sex} rims and seals both eyes through a blink`, () => {
    const build = (lidDetail, blink = 0) => relationalHead({
      sex, seat: 2, relations: { facialPlanes: 1, orbitalWrap: 1, facialContours: 1, lidDetail }, actions: { blink },
    });
    const old = build(0), next = build(1), half = build(1, 0.5), shut = build(1, 1);
    for (const [i, eye] of next.relational.eyeRigs.entries()) {
      expect(next.globes[i].centre).toEqual(old.globes[i].centre);
      const before = old.relational.eyeRigs[i].margins;
      for (const t of [0, 1]) {
        expect(eye.margins.lower(t).c.z).toBe(before.lower(t).c.z);
        expect(eye.margins.lower(t).r).toBeLessThan(before.lower(t).r);
      }
      expect(eye.margins.lower(0.25).c.z).toBeGreaterThan(before.lower(0.25).c.z);
      for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) {
        const gap = ({ upper, lower }) => upper(t).c.z - lower(t).c.z;
        expect(gap(shut.relational.eyeRigs[i].margins)).toBeCloseTo(0, 10);
        expect(gap(half.relational.eyeRigs[i].margins)).toBeLessThan(gap(eye.margins));
      }
    }
  });
});
