import { describe, expect, it } from 'vitest';
import { hipRotor, lumbarHipPose, squatHipPose } from './hip-rotor.js';

const hip = [0.09, 0.05, 0.9], span = 0.18;
const p = [0.09, -0.08, 0.82], compressed = [0.09, 0.03, 0.85];
const radius = v => Math.hypot(v[1] - hip[1], v[2] - hip[2]);

describe('sagittal hip rotor prototype', () => {
  it('preserves skinning at rest, on the midline and outside the hip', () => {
    expect(hipRotor(p, p, hip, span, 0, true)).toBe(p);
    for (const q of [[0, 0, 0.81], [0.1, 0, 0.5], [0.1, 0, 1.1]]) {
      expect(hipRotor(q, compressed, hip, span, 2, true)).toBe(compressed);
    }
  });
  it.each([45, 90, 120])('maintains full sagittal radius at %i degrees', degrees => {
    const angle = degrees * Math.PI / 180;
    const q = hipRotor(p, compressed, hip, span, angle);
    expect(radius(q)).toBeCloseTo(radius(p), 10);
    expect(q[2]).toBeLessThan(p[2]);
  });
  it('directs the tissue adjustment rearward with mirrored leg controls', () => {
    const mirror = ([x, y, z]) => [-x, y, z];
    const q = hipRotor(p, compressed, hip, span, 2, true);
    expect(q[1]).toBeLessThan(hipRotor(p, compressed, hip, span, 2)[1]);
    expect(hipRotor(mirror(p), mirror(compressed), hip, span, 2, true)).toEqual(mirror(q));
  });
});

describe('lumbar coupling', () => {
  const rad = Math.PI / 180;
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  it('leaves neutral poses and the upper trunk unchanged', () => {
    expect(lumbarHipPose(hip, span, 0, 0).place(p, p)).toBe(p);
    const upper = [0, 0, hip[2] + 1.3 * span];
    expect(lumbarHipPose(hip, span, 2, 2).place(upper, upper)).toBe(upper);
    expect(lumbarHipPose(hip, span, 2, 2, 0).place(p, p)).toBe(p);
  });
  it('gives both sockets one rigid frame and shares the lift', () => {
    const pose = lumbarHipPose(hip, span, 120 * rad, 120 * rad);
    expect(pose.tilt / rad).toBeCloseTo(16);
    expect(pose.right / rad).toBeCloseTo(104);
    expect(dist(pose.place(p, p), pose.place(hip, hip))).toBeCloseTo(dist(p, hip), 10);
  });
  it('preserves both thigh directions when lifting only one leg', () => {
    const pose = lumbarHipPose(hip, span, 90 * rad, 0);
    expect(pose.tilt).toBeGreaterThan(0);
    expect(pose.tilt).toBeCloseTo(lumbarHipPose(hip, span, 0, 90 * rad).tilt);
    const origin = pose.place(hip, hip);
    for (const [local, expected] of [[pose.right, 90], [pose.left, 0]]) {
      const knee = pose.place([hip[0], hip[1], hip[2] - 0.4],
        [hip[0], hip[1] + 0.4 * Math.sin(local), hip[2] - 0.4 * Math.cos(local)]);
      expect(Math.atan2(knee[1] - origin[1], origin[2] - knee[2]) / rad).toBeCloseTo(expected, 9);
    }
  });
  it('joins the lumbar arc continuously at both ends', () => {
    const pose = lumbarHipPose(hip, span, 2, 2);
    for (const height of [0.35, 1.25]) {
      const at = dz => {
        const v = [0, -0.08, hip[2] + height * span + dz];
        return pose.place(v, v);
      };
      const a = at(-1e-5), b = at(0), c = at(1e-5);
      for (let i = 0; i < 3; i++) expect(Math.abs(a[i] - 2 * b[i] + c[i])).toBeLessThan(0.000003);
    }
  });
});

describe('thigh attachment in deep flexion', () => {
  const sample = (down, front, angle, seat, scale = 1) => {
    const v = [hip[0], hip[1] + span * front, hip[2] - span * down];
    const scaled = a => a.map(x => x * scale);
    return hipRotor(scaled(v), scaled(v), scaled(hip), span * scale, angle, true, seat);
  };
  it('draws the upper thigh towards the pelvis and reduces the quad peak', () => {
    const root = seat => sample(0.42, 0.42, 1.76, seat);
    const quad = seat => sample(1, 0.52, 1.76, seat);
    expect(root(true)[1]).toBeLessThan(root(false)[1]);
    expect(root(true)[2]).toBeGreaterThan(root(false)[2]);
    expect(quad(true)[2]).toBeLessThan(quad(false)[2]);
    expect(quad(true)[2] - root(true)[2]).toBeLessThan(quad(false)[2] - root(false)[2]);
  });
  it('leaves light bends and the knee alone', () => {
    for (const args of [[0.4, 0.4, 0.5], [1.6, 0.4, 1.8]]) {
      expect(sample(...args, true)).toEqual(sample(...args, false));
    }
  });
  it('widens the posterior root without shifting its sagittal profile', () => {
    const before = sample(0.6, -0.6, 1.8, false);
    const after = sample(0.6, -0.6, 1.8, true);
    expect(after[0]).toBeGreaterThan(before[0]);
    expect(after.slice(1)).toEqual(before.slice(1));
  });
  it('scales the bridge with the figure', () => {
    const v = sample(0.4, 0.4, 1.7, true);
    expect(sample(0.4, 0.4, 1.7, true, 2)).toEqual(v.map(x => 2 * x));
  });
});

describe('absolute squat pitch', () => {
  const rad = Math.PI / 180, lean = 29 * rad, lift = 88 * rad;
  const base = squatHipPose(hip, span, lift, lean);
  const turn = ([x, y, z], a) => [x, hip[1] + y * Math.cos(a) - z * Math.sin(a),
    hip[2] + y * Math.sin(a) + z * Math.cos(a)];
  it.each([0, -10])('sets %i degrees while retaining the pose targets', degrees => {
    const pose = squatHipPose(hip, span, lift, lean, degrees * rad);
    const pivot = pose.place(hip, hip);
    expect(pivot).toEqual(base.place(hip, hip));
    const under = [hip[0], hip[1], hip[2] - 0.05];
    const q = pose.place(under, under);
    expect((lean - Math.atan2(q[1] - pivot[1], pivot[2] - q[2])) / rad).toBeCloseTo(degrees, 8);
    for (const offset of [[0, 0.015, -0.42], [0, -0.39, -0.23]]) {
      const rest = turn(offset, 0);
      const expected = base.place(rest, turn(offset, base.right));
      const actual = pose.place(rest, turn(offset, pose.right));
      actual.forEach((v, j) => expect(v).toBeCloseTo(expected[j], 10));
    }
    const chest = [0, 0.1, hip[2] + 1.6 * span];
    expect(pose.place(chest, chest)).toEqual(base.place(chest, chest));
  });
});
