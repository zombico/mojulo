import { describe, expect, it } from 'vitest';
import { ribFlex } from './rib-flex.js';

const hip = [0.09, 0.05, 0.9], span = 0.18, angle = Math.PI / 12;
const point = (t, y = 0) => [0.08, y, hip[2] + span * (1.25 + 0.7 * t)];
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const bend = ribFlex(hip, span, angle);
const soft = ribFlex(hip, span, angle, true);

describe('lower rib flexion', () => {
  it('preserves neutral and the existing lower body pose', () => {
    const local = [0.09, 0.12, 0.93];
    expect(ribFlex(hip, span, 0)(point(2), local)).toBe(local);
    expect(soft(point(-1), local)).toBe(local);
    expect(bend(point(0), local)).toBe(local);
  });
  it('carries the upper body as one rigid transform, including hanging arms', () => {
    const a = point(2, 0.1), b = point(3, 0.1), hand = point(-1, 0.25);
    const A = soft(a, a), B = soft(b, b);
    expect(Math.atan2(B[1] - A[1], B[2] - A[2])).toBeCloseTo(angle, 10);
    expect(distance(A, soft(hand, hand, true))).toBeCloseTo(distance(a, hand), 10);
    expect(A).toEqual(bend(a, a));
  });
  it('shortens the front and stretches the back along the arc', () => {
    const length = y => {
      const start = point(0, y), end = point(1, y);
      return distance(bend(start, start), bend(end, end));
    };
    expect(length(0.1)).toBeLessThan(0.7 * span);
    expect(length(-0.1)).toBeGreaterThan(0.7 * span);
  });
  it('adds width only in the abdominal band and caps the bend', () => {
    const p = point(0.5, 0.08);
    expect(soft(p, p)[0]).toBeGreaterThan(bend(p, p)[0]);
    expect(ribFlex(hip, span, 1, true)(p, p)).toEqual(soft(p, p));
    for (const t of [0, 1]) {
      const v = point(t);
      expect(distance(soft(v, v), bend(v, v))).toBeLessThan(1e-10);
    }
  });
});
