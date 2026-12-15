import { describe, expect, it } from 'vitest';
import { jointRelief, blendJointNormals, blendShoulderNormals, rearHipWeights } from './body-relational-contours.js';

const frame = { hipR: [0.09, 0.04, 0.9], shoulderR: [0.18, 0, 1.4], neckHub: [0, 0, 1.43] };
const relief = jointRelief(frame, 0.2);

describe('realistic joint contours', () => {
  it('keeps the front and sides of the pelvis fixed and rounds paired rear arcs', () => {
    for (const y of [0, 0.08]) expect(relief([0.075, y, 0.9])).toBe(0);
    const seat = relief([0.075, -0.1, 0.9]);
    expect(seat).toBeGreaterThan(0.012);
    expect(relief([-0.075, -0.1, 0.9])).toBe(seat);
    expect(relief([0, -0.1, 0.9])).toBeLessThan(seat / 4);
    expect(relief([0.075, -0.1, 0.76])).toBeLessThan(0.001);
  });
  it('scales with the skeleton and softens the shoulder on fuller builds', () => {
    const p = [0.18, 0, 1.4], scale = a => a.map(x => x * 2);
    const big = Object.fromEntries(Object.entries(frame).map(([k, v]) => [k, scale(v)]));
    expect(jointRelief(big, 0.4)(scale(p))).toBeCloseTo(2 * relief(p), 8);
    expect(jointRelief(frame, 0.2, { weight: 1 })(p)).toBeLessThan(relief(p));
    expect(relief([0, 0, 1.6])).toBe(0);
  });
  it('shares shading between the pelvis and each thigh without blending the thighs together', () => {
    const mesh = {
      vertices: [[0, 0, 0], [0.002, 0, 0], [-0.002, 0, 0], [0.1, 0, 0]],
      provenance: ['pelvis', 'thighR', 'thighL', 'thighR'].map(part => ({ part })),
      faces: [[0], [1], [2], [3]],
    };
    const normals = [[0, 1, 0], [0.4, Math.sqrt(0.84), 0], [-0.4, Math.sqrt(0.84), 0], [0.6, 0.8, 0]].map(n => [n]);
    blendJointNormals(mesh, normals, 0.02);
    expect(normals[0][0]).toEqual([0, 1, 0]);
    expect(normals[1][0][0]).toBeCloseTo(0.21, 2);
    expect(normals[2][0][0]).toBe(-normals[1][0][0]);
    expect(normals[3][0]).toEqual([0.6, 0.8, 0]);
  });
  it('blends only nearby compatible skin, without moving vertices or smoothing cloth', () => {
    const parts = ['torso', 'neck', 'upperArmR', 'shirt', 'thighL'];
    const mesh = { vertices: parts.map((_, i) => [0.001 * i, 0, 0]), provenance: parts.map(part => ({ part })), faces: parts.map((_,i) => [i]) };
    const normals = [[0,1,0],[0.6,0.8,0],[0,-1,0],[0.6,0.8,0],[0.6,0.8,0]].map(n => [n]);
    const before = structuredClone({ mesh, normals });
    blendJointNormals(mesh, normals, 0.02);
    expect(mesh).toEqual(before.mesh);
    expect(normals[0][0][0]).toBeGreaterThan(0.2);
    expect(normals[1][0][0]).toBeLessThan(0.4);
    expect(normals.slice(2)).toEqual(before.normals.slice(2));
    for (const [n] of normals) expect(Math.hypot(...n)).toBeCloseTo(1, 8);
  });
});

describe('rear hip handover', () => {
  const sample = (x, d, fold = true) => rearHipWeights([x, -0.1, 0.8], frame.hipR, 0.2, d * 0.2, fold).weights;
  it('shares the bend symmetrically through the fold and preserves the front', () => {
    expect(rearHipWeights([0.08, 0.01, 0.8], frame.hipR, 0.2, 0.1, true)).toBeNull();
    expect(sample(0, 0.5).pelvis).toBe(1);
    for (const sign of [-1, 1]) {
      const side = sign === 1 ? 'R' : 'L';
      const mid = sample(sign * 0.08, 0.41);
      expect(mid.pelvis).toBeCloseTo(0.25);
      expect(mid['hipFold' + side]).toBeCloseTo(0.5);
      expect(mid['thigh' + side]).toBeCloseTo(0.25);
    }
  });
  it('maintains normalized, monotone weights with and without a fold bone', () => {
    for (const fold of [true, false]) {
      let previous = 0;
      for (let i = -10; i <= 100; i++) {
        const w = sample(0.08, i / 100, fold);
        expect(Object.values(w).reduce((a, b) => a + b)).toBeCloseTo(1, 10);
        expect(w.thighR).toBeGreaterThanOrEqual(previous);
        previous = w.thighR;
      }
      expect(previous).toBe(1);
    }
  });
});

it('shares shoulder light only across nearby compatible skin, keeping the geometry and clothing intact', () => {
  const parts = ['torso','upperArmR','shirt','upperArmR'];
  const vertices = parts.flatMap((_,i) => {
    const x = .18 + i*.001;
    return [[x,0,1.4],[x+.01,0,1.4],[x,0,1.41]];
  });
  const mesh = { vertices, provenance:parts.flatMap(part=>Array.from({length:3},()=>({part}))),
    faces:[[0,1,2],[3,4,5],[6,7,8],[9,11,10]] };
  const normals = [[0,-1,0],[.6,-.8,0],[.6,-.8,0],[0,1,0]].map(n=>[n,n,n]);
  // Tilt the arm face toward the outside without touching the adjacent shell.
  vertices[4][1] = .0075;
  const before = structuredClone({mesh,normals});
  blendShoulderNormals(mesh,mesh,normals,frame.shoulderR);
  expect(mesh).toEqual(before.mesh);
  expect(normals[0][0][0]).toBeGreaterThan(.1);
  expect(normals[1][0][0]).toBeLessThan(.5);
  expect(normals.slice(2)).toEqual(before.normals.slice(2));
  for (const n of normals.flat()) expect(Math.hypot(...n)).toBeCloseTo(1,8);
});
