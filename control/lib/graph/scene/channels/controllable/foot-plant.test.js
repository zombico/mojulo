// foot-plant — a figure's feet set on the ground under them, the view only: the hips let down by the lower foot's
// ground, each foot lifted to its own, each leg bent to reach with its thigh and shin their own lengths and its knee
// where the clip bent it; a page with no body asking it carries none of it.
import { describe, it, expect } from 'vitest';
import { plantOf, legReach } from './foot-plant.js';
import { emitThreeWorld } from '../../scene-three.js';

const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
// a leg standing, a little bent: the hip over the ankle, the knee forward (+y)
const H = [0.1, 0, 0.85], K = [0.1, 0.12, 0.45], A = [0.1, 0, 0.06];

describe('feet on the ground', () => {
  it('the hips drop to the lower foot\'s ground and never rise; each foot is lifted by what is left; a ledge is held at max', () => {
    // (a slope: the left foot's ground 8 cm up, the right's 6 cm down)
    const P = plantOf(0.08, -0.06, 0.3);
    expect(P.drop).toBeCloseTo(-0.06, 9);
    expect(P.t[0]).toBeCloseTo(0.14, 9);
    expect(P.t[1]).toBeCloseTo(0, 9);
    // (both feet on higher ground: the hips stay, the feet come up; level ground: nothing)
    expect(plantOf(0.05, 0.02, 0.3)).toEqual({ drop: 0, t: [0.05, 0.02] });
    expect(plantOf(0, 0, 0.3)).toEqual({ drop: 0, t: [0, 0] });
    // (a hole under one foot: the hips go down no further than max)
    expect(plantOf(-2, 0, 0.3).drop).toBe(-0.3);
    expect(plantOf(NaN, 0.1, 0.3)).toEqual({ drop: 0, t: [0, 0.1] });
  });

  it('a leg bends to reach its foot\'s ground: the ankle on it, the thigh and shin their own lengths, the knee where the clip bent it', () => {
    const l1 = dist(H, K), l2 = dist(K, A);
    for (const dz of [0.15, 0.05, -0.02]) {
      const T = [A[0], A[1], A[2] + dz], R = legReach(H, K, A, T);
      expect(dist(R.ankle, T)).toBeLessThan(1e-6);
      expect(dist(H, R.knee)).toBeCloseTo(l1, 6);
      expect(dist(R.knee, R.ankle)).toBeCloseTo(l2, 6);
      // (the knee forward of the hip-to-ankle line, as the clip had it; never flipped behind)
      expect(R.knee[1]).toBeGreaterThan(0);
      expect(R.knee[0]).toBeCloseTo(H[0], 6);
    }
    // (a lift of nothing leaves the leg as it was)
    const same = legReach(H, K, A, A);
    expect(dist(same.knee, K)).toBeLessThan(1e-6);
  });

  it('a foot out of the leg\'s reach is reached toward, the leg straight; a straight clip leg bends its knee forward', () => {
    const R = legReach(H, K, A, [A[0], A[1], A[2] - 1]);
    expect(dist(H, R.ankle)).toBeCloseTo(dist(H, K) + dist(K, A), 4);
    const S = legReach([0, 0, 1], [0, 0, 0.5], [0, 0, 0], [0, 0, 0.2]);
    expect(S.knee[1]).toBeGreaterThan(0.1);
  });

  it('a page whose bodies do not ask it carries none of it; one that does, its own copy of each', () => {
    const page = (plant) => emitThreeWorld({ kind: 'controllable', faces: [], colliders: [], figures: {}, entities: [{ id: 'h', pilotable: true, rule: { type: 'platform', speed: 4, eye: 0 }, body: { type: 'figure-rig', figure: 'x', ...(plant ? { plant: true } : {}) }, transform: { pos: [0, 0, 0], heading: 0 } }], inline: true });
    const without = page(false), withIt = page(true);
    expect(without).not.toContain('__plantFeet');
    expect(withIt).toContain('function __plantFeet(');
    expect(withIt).toContain(`const __legReach = ${legReach.toString()};`);
  });
});
