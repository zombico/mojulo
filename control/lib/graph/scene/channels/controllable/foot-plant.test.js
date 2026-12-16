// foot-plant — a figure's feet set on the ground under them, the view only: the hips let down by the lower foot's
// ground, each foot lifted to its own, each leg bent to reach with its thigh and shin their own lengths and its knee
// where the clip bent it; a page with no body asking it carries none of it.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, it, expect } from 'vitest';
import { plantOf, legReach, stancePlan, walkBalance, walkRoll, swingPitch, swingDrop, walkArm, armPlane, pinJoint, paceBlend, driveResponse, gatherStep } from './foot-plant.js';
import { emitThreeWorld } from '../../scene-three.js';
import { createWorld, stepWorld } from '../../../worlds/controllable-world.js';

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

describe('world-space stance', () => {
  const leg = (sole, x = 0) => ({
    hip: [x, 0, 1], knee: [x, 0.1, 0.55], ankle: [x, 0, 0.1], sole, ground: 0,
  });
  const step = (state, legs, x = 0, dt = 1/60) =>
    stancePlan(state, legs, { x, y: 0 }, 0, 1, 1, true, dt);

  it('holds a support foot while the other swings, and releases after takeoff', () => {
    const s = {}, legs = [leg(0), leg(0.15)];
    step(s, legs);
    const p = step(s, legs, 0.01);
    expect(p.targets[0][0]).toBeCloseTo(-0.01, 6);
    expect(p.targets[1]).toEqual(legs[1].ankle);
    const air = step(s, [leg(0.2), leg(0.2)], 0.02);
    expect(air.targets[0][0]).toBeCloseTo(0, 6);
    expect(s.locks[0].anchor).toBeNull();
  });

  it('transfers the anchor from heel to toe without locking the ankle', () => {
    const s = {}, foot = { ...leg(0), point: [0, -0.05] };
    step(s, [foot, leg(0.1)]);
    const p = step(s, [{ ...foot, previous: [0, -0.04], point: [0, 0.12] }, leg(0.1)]);
    expect(p.targets[0][1]).toBeCloseTo(-0.01, 6);
    expect(s.locks[0].anchor[1]).toBeCloseTo(0.11, 6);
    expect(step(s, [{ ...foot, previous: [0, 0.11] }, leg(0.1)]).targets[0][1]).toBeCloseTo(0, 6);
  });

  it('lowers the pelvis only by the shortfall of the less reachable leg', () => {
    const legs = [{ ...leg(0.05), knee: [0, 0, 0.55] }, leg(-0.01)];
    const p = stancePlan({}, legs, { x: 0, y: 0 }, 0, 1, 1, false, 1/60);
    expect(p.drop).toBeCloseTo(-0.05, 6);
    for (let i = 0; i < 2; i++) {
      const l = legs[i], solved = legReach(l.hip, l.knee, l.ankle, p.targets[i]);
      expect(solved.ankle[2] + p.drop + l.sole).toBeCloseTo(0.1, 4);
    }
  });

  it('converts a scaled, rotated world step and drops stale locks on a teleport', () => {
    const s = {}, legs = [leg(0), leg(0)];
    const move = (x) => stancePlan(s, legs, { x, y: 0 }, Math.PI/2, 2, 1, true, 1/60);
    move(0);
    expect(move(0.02).targets[0][1]).toBeCloseTo(0.01, 6);
    expect(move(10).targets[0]).toEqual(legs[0].ankle);
  });
});

describe('knee continuity under a rolling sole lock', () => {
  it('keeps the original forward bend as the locked ankle passes across the knee', () => {
    const hip = [0, 0, 1], knee = [0, -0.10, 0.49], ankle = [0, -0.31, 0.06];
    let prev = knee;
    for (let mm = 0; mm <= 150; mm++) {
      const target = [0, ankle[1] + mm / 1000, ankle[2]];
      const solved = legReach(hip, knee, ankle, target);
      expect(dist(solved.knee, prev)).toBeLessThan(0.004);
      expect(dist(hip, solved.knee)).toBeCloseTo(dist(hip, knee), 6);
      expect(dist(solved.knee, solved.ankle)).toBeCloseTo(dist(knee, ankle), 6);
      prev = solved.knee;
    }
  });

  it('keeps bend in a descending leg while the pelvis settles', () => {
    const l = { hip: [0, 0, 1], knee: [0, 0.075, 0.55], ankle: [0, 0, 0.1], sole: 0.018, ground: 0 };
    const state = {};
    const plan = stancePlan(state, [l, l], { x: 0, y: 0 }, 0, 1, 1, true, 1/60);
    expect(plan.drop).toBeGreaterThan(-0.005);
    expect(plan.drop).toBeLessThan(0);
    expect(legReach(l.hip, l.knee, l.ankle, plan.targets[0]).knee[1]).toBeGreaterThan(0.05);
  });
});

describe('contact-driven walk balance', () => {
  const pose = (state, l, r, dt = 1/60, walking = true, x = 0) => walkBalance(state,
    [{ hip: [x - 0.1, 0, 1], sole: l }, { hip: [x + 0.1, 0, 1], sole: r }],
    [[x - 0.2, 0, 1.5], [x + 0.2, 0, 1.5]], 1, walking, dt);

  it('shifts toward the grounded leg, counter-rolls the shoulders and mirrors across the stride', () => {
    const left = pose({}, 0, 0.1), right = pose({}, 0.1, 0);
    expect(left.shift).toBeLessThan(0);
    expect(left.chest * left.pelvis).toBeLessThan(0);
    for (const k of ['shift', 'pelvis', 'chest']) expect(left[k]).toBeCloseTo(-right[k], 8);
  });

  it('avoids doubling an authored shift, double support and flight', () => {
    expect(pose({}, 0, 0.1, 1/60, true, -0.05).shift).toBe(0);
    for (const h of [0, 0.2]) expect(pose({}, h, h)).toEqual({ shift: 0, chest: 0, pelvis: 0 });
    const s = walkBalance({}, [{ hip: [-0.1, 0, 1], sole: 0 }, { hip: [0.1, 0, 0.98], sole: 0.1 }],
      [[-0.2, 0, 1.48], [0.2, 0, 1.52]], 1, true, 1/60);
    expect(s.chest).toBe(0);
    expect(s.pelvis).toBe(0);
  });

  it('holds at pause and eases back to neutral at the same rate across frame rates', () => {
    const a = pose({}, 0, 0.1), b = { ...a };
    expect(pose(a, 0.1, 0, 0)).toEqual(b);
    for (let i = 0; i < 15; i++) pose(a, 0, 0.1, 1/30, false);
    for (let i = 0; i < 60; i++) pose(b, 0, 0.1, 1/120, false);
    expect(a.shift).toBeCloseTo(0, 5);
    expect(a.shift).toBeCloseTo(b.shift, 12);
  });
});

describe('walk roll', () => {
  it('lowers a leading toe and foot together without reversing the pitch', () => {
    const [foot, toe] = walkRoll(0.45, 0.45, 0.30);
    expect(foot).toBeCloseTo(-0.16);
    expect(toe).toBe(foot);
    expect(walkRoll(0.05, 0.05, 0.3)[0]).toBeGreaterThan(-0.05);
  });

  it('delays heel lift while keeping the loaded toes flat', () => {
    const [foot, toe] = walkRoll(-0.2, 0, -0.1);
    expect(foot).toBeCloseTo(0.08);
    expect(toe).toBe(0);
    expect(walkRoll(-0.2, -0.18, -0.1)[0]).toBeLessThan(0.02);
  });

  it('preserves swing, neutral stance and full toe-off', () => {
    for (const pose of [[-0.4, -0.4, -0.2], [0, 0, 0], [0.3, 0.3, -0.2], [-0.65, 0, -0.3]]) {
      for (const change of walkRoll(...pose)) expect(Math.abs(change)).toBe(0);
    }
  });
});

describe('walk recovery', () => {
  it('leaves push-off and the leading toe alone', () => {
    expect(swingPitch(-1.2, -0.36)).toBe(0);
    expect(swingPitch(-0.7, -0.1)).toBe(0);
    expect(swingPitch(0.3, 0.25)).toBe(0);
    expect(swingPitch(-1.4, 0)).toBeCloseTo(0.38);
  });

  it('spends only spare clearance and releases before full extension', () => {
    expect(swingDrop(0.046, 0)).toBe(0);
    expect(swingDrop(-0.01, 0)).toBe(0);
    expect(swingDrop(0.12, 0.37)).toBe(0);
    expect(swingDrop(0.12, 0)).toBeGreaterThan(swingDrop(0.09, 0));
    for (const gap of [0.047, 0.06, 0.12, 0.19, 0.4]) {
      expect(gap - swingDrop(gap, 0)).toBeGreaterThan(0.046);
      expect(swingDrop(gap, 0)).toBeLessThan(0.087);
    }
  });
});

describe('free arm walking', () => {
  it('opens a trailing elbow further than a leading elbow', () => {
    const [back] = walkArm(-0.36, 0.18, 0.32);
    const [front] = walkArm(0.18, 0.72, 0.86);
    expect(back).toBeLessThan(front);
    expect(front).toBeLessThan(0);
    expect(0.54 + back).toBeGreaterThan(0.2);
  });

  it('keeps wrist follow-through without forcing an already relaxed wrist', () => {
    const [, wrist] = walkArm(-0.1, 0.4, 0.7);
    expect(wrist).toBeLessThan(0);
    expect(wrist + 0.3).toBeGreaterThan(0);
    expect(Math.abs(walkArm(-0.1, 0.4, 0.35)[1])).toBe(0);
  });

  it('leaves straight, raised and deeply flexed arms alone', () => {
    for (const pose of [[0, 0, 0], [1.1, 1.6, 2], [0, 1.5, 1.8]]) {
      expect(walkArm(...pose)).toEqual([0, 0]);
    }
  });
});

describe('planted pace changes', () => {
  it('shares the phase through wrap and keeps the visible pose on reversal', () => {
    const state = {};
    paceBlend(state, { mode: 'walk', phase: 0.98 }, 1);
    const jog = { mode: 'forward', phase: 0.02, prevMode: 'walk', prevPhase: 0.98 };
    expect(paceBlend(state, jog, 0.3).walk).toBeCloseTo(0.7);
    expect(jog.prevPhase).toBe(0.02);
    const back = { mode: 'walk', phase: 0.04, prevMode: 'forward' };
    const held = paceBlend(state, back, 0);
    expect(held.w).toBeCloseTo(0.7);
    expect(held.extra).toHaveLength(0);
    expect(paceBlend(state, back, 0)).toEqual(held);
  });

  it('keeps both moving contributions while braking mid-transition', () => {
    const state = {};
    paceBlend(state, { mode: 'jog', prevMode: 'walk', phase: 0.6 }, 0.25);
    const stop = { mode: 'idle', prevMode: 'jog', phase: 0.1 };
    const blend = paceBlend(state, stop, 0.2);
    expect(stop.prevPhase).toBe(0.6);
    expect(blend.walk).toBeCloseTo(0.6);
    expect(blend.extra).toEqual([{ key: 'jog', weight: 0.2, phase: 0.6 }]);
    expect(blend.w).toBeCloseTo(0.25);
    expect(paceBlend(state, { mode: 'idle', phase: 0.3 }, 1)).toBeNull();
    expect(state.weights).toBeNull();
  });

  it('does not retime action clips', () => {
    const action = { mode: 'jump', prevMode: 'walk', phase: 0, prevPhase: 0.4 };
    expect(paceBlend({}, action, 0.2)).toBeNull();
    expect(action.prevPhase).toBe(0.4);
  });
});

describe('drive and braking on planted figures', () => {
  it('leans with longitudinal acceleration, settles and resets after a discontinuity', () => {
    const state = {};
    const sample = (y, dt = 1 / 60) => driveResponse(state, [0, y], Math.PI / 2, dt);
    expect(sample(0)).toBe(0);
    const push = sample(0.15);
    expect(push).toBeGreaterThan(0);
    expect(sample(0.15, 0)).toBe(push);
    expect(sample(0)).toBeLessThan(0);
    for (let i = 0; i < 60; i++) sample(0);
    expect(sample(0)).toBe(0);
    expect(sample(4, 0.2)).toBe(0);
    expect(driveResponse(state, null, 0, 0.01)).toBe(0);
  });

  it('alternates the settling steps and leaves stationary feet alone', () => {
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const a = gatherStep(t, false, 0.1, 1), b = gatherStep(t, true, -0.1, 1);
      expect(Math.min(a.lift, b.lift)).toBeCloseTo(0);
      expect(gatherStep(t, false, 0, 1).lift).toBe(0);
      if (t === 0.25) expect(a.lift).toBeGreaterThan(0.04);
      if (t === 0.75) expect(b.lift).toBeGreaterThan(0.04);
      if (t === 1) expect(Math.abs(a.reach) + Math.abs(b.reach)).toBe(0);
    }
  });

  it('keeps a forward knee when a near-straight leg compresses', () => {
    const result = legReach([0, 0, 1], [0, -0.002, 0.5], [0, 0, 0], [0, 0, 0.05], true);
    expect(result.knee[1]).toBeGreaterThan(0);
  });

  it('keeps the walk on release without changing the drive or stopping distance', () => {
    const trace = (plant) => {
      const rule = { type: 'platform', speed: 3.8, walkSpeed: 1.5, accel: 8, decel: 12, stride: 5, walkStride: 1.3 };
      const w = createWorld({ entities: [{ id: 'p', pilotable: true, rule, body: { type: 'figure-rig', figure: 'p', plant }, transform: { pos: [0, 0, 0], heading: 0 } }], colliders: [], camera: {} });
      const e = w.byId.p;
      return Array.from({ length: 90 }, (_, i) => {
        stepWorld(w, i < 60 ? { forward: 1, walk: true } : {}, 1 / 60, { ground: () => 0 });
        return [e.transform.pos[0], e.drive[0], e.locomotion];
      });
    };
    const fitted = trace(true), direct = trace(false);
    expect(fitted[60][2]).toBe('walk');
    expect(fitted[60][1]).toBeGreaterThan(0);
    expect(fitted.at(-1)[1]).toBe(0);
    expect(fitted.map(x => x.slice(0, 2))).toEqual(direct.map(x => x.slice(0, 2)));
  });
});

describe('arm alignment through slowdown', () => {
  it('preserves aligned arms and mirrors the correction across the body', () => {
    expect(armPlane(0.1, 0.1, 0.1)).toEqual([0, 0]);
    const left = armPlane(-0.36, -0.04, 0.09);
    expect(left[0]).toBeLessThan(0);
    expect(left[1]).toBeGreaterThan(0);
    expect(armPlane(0.36, 0.04, -0.09)).toEqual(left.map(x => -x));
  });

  it('bounds changes as a bent running arm relaxes into the walk', () => {
    const [elbow, wrist] = walkArm(-0.5, 0.5, 1.1);
    expect(Math.abs(elbow)).toBeLessThanOrEqual(0.28);
    expect(Math.abs(wrist)).toBeLessThanOrEqual(0.32);
    expect(armPlane(1, -1, 1)).toEqual([0.12, 0.16]);
  });
});

it('carries elbow skin with the forearm without rotating it or moving the shoulder', () => {
  const meshes = [0, 1, 2].map((x) => ({ matrix: { elements: [1,0,0,0, 0,1,0,0, 0,0,1,0, x,0,0,1] } }));
  pinJoint(meshes, [1, 2], { x: 1.03, y: -0.01, z: 0.02 }, { x: 1, y: 0, z: 0 });
  expect(meshes[0].matrix.elements.slice(12)).toEqual([0,0,0,1]);
  expect(meshes[1].matrix.elements.slice(12)).toEqual([1.03,-0.01,0.02,1]);
  expect(meshes[2].matrix.elements[12]).toBeCloseTo(2.03);
  expect(meshes[2].matrix.elements.slice(0,12)).toEqual(meshes[0].matrix.elements.slice(0,12));
});

it('carries all forearm twist bones through pitch, lateral swing and elbow pinning', async () => {
  const THREE = await import(pathToFileURL(path.resolve('public/vendor/three/three.module.min.js')).href);
  const page = emitThreeWorld({ kind: 'controllable', faces: [], colliders: [], figures: {},
    entities: [{ id: 'h', pilotable: true, rule: { type: 'platform', speed: 4 }, body: { type: 'figure-rig', figure: 'x', plant: true },
      transform: { pos: [0, 0, 0], heading: 0 } }], inline: true });
  const source = page.slice(page.indexOf('const __walkArm ='), page.indexOf('function __plantRig('));
  const walk = new Function('THREE', 'const __plV = new THREE.Vector3(), __plA = __plV.clone(), __plB = __plV.clone();\n'
    + 'const __plQ1 = new THREE.Quaternion(), __plQh = __plQ1.clone(), __PL_I = __plQ1.clone();\n'
    + source + '\nreturn __walkUpper;')(THREE);
  const bone = (id, z) => ({ id, head: [0, 0, z], tail: [0, 0, z - 1] });
  const bones = [bone('torso', 1), bone('upperArmL', 1), bone('foreArmL', 0), bone('handL', -1),
    ...[1, 2, 3].map(i => bone('foreRoll' + i + 'L', 0)), bone('middle1L', -2),
    { id: 'middle2L', head: [0, 0, -3], tail: [0.2, 0, -4] },
    { id: 'middle3L', head: [0.2, 0, -4], tail: [0.6, 0, -5] }];
  for (const weight of [0, 0.5, 1]) {
    const boneMeshes = bones.map(() => ({ matrix: new THREE.Matrix4() }));
    const arm = boneMeshes[2].matrix.makeRotationX(0.65).setPosition(0.03, 0, 0);
    boneMeshes[1].matrix.makeRotationY(0.2);
    boneMeshes[8].matrix.makeTranslation(0.004, 0, 0);
    for (let i = 1; i <= 3; i++) boneMeshes[3 + i].matrix.copy(arm).multiply(new THREE.Matrix4().makeRotationZ(i * 0.2));
    walk({ balance: { torso: 0 }, at: {} }, { boneMeshes }, { bones }, weight);
    const wrist = new THREE.Vector3(...bones[3].head).applyMatrix4(boneMeshes[3].matrix);
    const axis = i => new THREE.Vector3(0, 0, -1).transformDirection(boneMeshes[i].matrix);
    const angle = axis(2).angleTo(axis(3));
    expect(angle).toBeCloseTo(0.65 * (1 - 0.72 * weight), 3);
    expect(axis(7).angleTo(axis(3))).toBeCloseTo(0.09 * weight, 5);
    for (const i of [7, 8, 9]) {
      const at = j => new THREE.Vector3(...bones[i].head).applyMatrix4(boneMeshes[j].matrix);
      expect(at(i).distanceTo(at(i === 7 ? 3 : i - 1))).toBeLessThan(1e-8);
    }
    for (let i = 1; i <= 3; i++) {
      const roll = boneMeshes[3 + i].matrix;
      expect(new THREE.Vector3(0, 0, -1).applyMatrix4(roll).distanceTo(wrist)).toBeLessThan(1e-8);
      const relative = arm.clone().invert().multiply(roll);
      expect(new THREE.Euler().setFromRotationMatrix(relative).z).toBeCloseTo(i * 0.2, 6);
    }
  }
});
