// The stick figure read as a body: its weight over its feet, its feet where they stood, its knees bending one way. One
// case per procedure (a rest, a hip drive onto planted feet, a kick standing on one foot, a jump), the whole family
// shelf swept in versus-balance.deep.test.js.
import { describe, it, expect } from 'vitest';
import { centreOfMass, baseOf, poseBalance, moveBalance, plantPose, stepOf, stepAt, PLANT } from './versus-balance.js';
import { rigJoints, versusBody, limitPose } from './versus-rig.js';
import { POSES } from './versus-library.js';
import { compileFighter } from './versus-compile.js';
import { solveFighter } from './versus-solver.js';

const body = versusBody('heroic');
const sole = (J, s) => Math.min(J[`ankle${s}`][1], J[`toe${s}`][1]);

describe('versus balance: the weight, the feet, the bends', () => {
  it('a guard stands with its weight between its feet; a jump has no ground under it', () => {
    const r = poseBalance(body, POSES.guard);
    expect(r.grounded).toBe(true);
    expect(r.margin).toBeGreaterThan(100);
    expect(r.base[0]).toBeLessThan(r.com[0]);
    expect(r.off).toEqual([]);
    const J = rigJoints(body, POSES.guard), com = centreOfMass(body, J);
    // (the weight is the trunk's more than a limb's: between the hips and the neck)
    expect(com[1]).toBeGreaterThan(J.pelvis[1]);
    expect(com[1]).toBeLessThan(J.neck[1]);
    expect(poseBalance(body, POSES.jump)).toMatchObject({ grounded: false });
    expect(poseBalance(body, POSES.jump).base).toBeUndefined();
    expect(baseOf(body, rigJoints(body, { ...POSES.guard, legF: [80, -20, 90] }))).not.toBeNull();
  });

  it('a rest planted on itself is itself; in the air, the pose', () => {
    // (as the rig holds it: the crouch's rear heel up no further than the ankle bends)
    for (const k of ['guard', 'crouch']) {
      const p = plantPose(body, POSES[k], POSES[k]), held = limitPose(POSES[k], body);
      for (const s of ['legF', 'legB']) p[s].forEach((v, i) => expect(v).toBeCloseTo(held[s][i], 6));
      expect(p.hip ?? [0, 0]).toEqual(POSES[k].hip ?? [0, 0]);
    }
    expect(plantPose(body, POSES.jump, POSES.guard)).toBe(POSES.jump);
  });

  it('a drive of the hips is a lunge: both feet stay where they stood, the knees bend forward, the weight inside them', () => {
    const drive = { ...POSES.guard, torso: 20, hip: [120, -20] };
    // (unplanted, the drive slides both feet forward with the hips)
    expect(rigJoints(body, drive).toeB[0] - rigJoints(body, POSES.guard).toeB[0]).toBeGreaterThan(100);
    const p = plantPose(body, drive, POSES.guard), J = rigJoints(body, p), R = rigJoints(body, POSES.guard);
    for (const s of ['F', 'B']) {
      expect(J[`toe${s}`][0]).toBeCloseTo(R[`toe${s}`][0], 6);
      expect(sole(J, s)).toBeCloseTo(sole(R, s), 6);
      expect(p[`leg${s}`][0] - p[`leg${s}`][1]).toBeGreaterThanOrEqual(0);
    }
    expect(J.pelvis[0]).toBeGreaterThan(R.pelvis[0] + 60);
    expect(poseBalance(body, p).margin).toBeGreaterThan(0);
  });

  it('a kick stands on its standing foot: the kicking leg is its key, the trunk leans against it, the weight over the one foot', () => {
    const kick = { ...POSES.guard, torso: 10, legF: [95, 90, 150] };
    const p = plantPose(body, kick, POSES.guard, { free: ['F'], lean: true }), J = rigJoints(body, p), R = rigJoints(body, POSES.guard);
    expect(p.legF).toEqual(kick.legF);
    expect(J.toeB[0]).toBeCloseTo(R.toeB[0], 6);
    expect(Math.abs(p.torso - kick.torso)).toBeLessThanOrEqual(PLANT.lean + 1e-9);
    expect(p.torso).toBeLessThan(kick.torso);
    const r = poseBalance(body, p);
    expect(r.margin).toBeGreaterThan(0);
    // (the base is the standing foot alone)
    expect(r.base[1] - r.base[0]).toBeLessThan(body.foot * 1.5);
  });

  it('a kick off the front foot leans back from its leg all the same: the hips carry the weight over the foot, the trunk never pitches toward the leg', () => {
    // (a rear-leg round kick: the standing foot is in front, so the weight must come forward; the hips take it there)
    const kick = { ...POSES.guard, torso: -10, legB: [100, 106, 120] };
    const p = plantPose(body, kick, POSES.guard, { free: ['B'], lean: true }), J = rigJoints(body, p), R = rigJoints(body, POSES.guard);
    expect(p.torso).toBeLessThanOrEqual(kick.torso + 1e-9);
    expect(p.hip[0]).toBeGreaterThan(0);
    expect(J.toeF[0]).toBeCloseTo(R.toeF[0], 6);
    expect(poseBalance(body, p).margin).toBeGreaterThan(0);
  });

  it('a fighter\'s grounded normals never slide a foot but a kick\'s slide-up: where one moves it is lifted, and the weight stays over the feet', () => {
    const F = compileFighter(solveFighter({ id: 'k', archetype: 'all-rounder' }).recipe);
    // (one per procedure: a punch driven from the hips, a standing kick, a crouching kick)
    for (const [slot, rest] of [['stand.M', POSES.guard], ['stand.H', POSES.guard], ['crouch.M', POSES.crouch]]) {
      const m = F.moves[slot], R = rigJoints(F.body, F.poses?.[slot.startsWith('crouch') ? 'crouch' : 'guard'] ?? rest);
      const read = moveBalance(F.body, m);
      expect(read.worst.margin, slot).toBeGreaterThan(0);
      // (but a kick's standing foot, which slides up under the drive: nothing else bears the weight while it moves)
      const kick = /^(toe|ankle|knee)([FB])$/.exec(m.limb);
      for (let f = 2; f <= m.total; f++) {
        const A = rigJoints(F.body, m.frames[f - 1].pose), J = rigJoints(F.body, m.frames[f].pose);
        for (const s of ['F', 'B']) {
          if (kick) continue;
          const up = Math.max(sole(A, s), sole(J, s)) - sole(R, s);
          expect(Math.abs(J[`toe${s}`][0] - A[`toe${s}`][0]), `${slot} f${f} ${s}`).toBeLessThanOrEqual(1 + 4 * Math.max(0, up));
        }
      }
      // (and it comes home to where it stood)
      const H = rigJoints(F.body, m.frames[m.total].pose);
      for (const s of ['F', 'B']) expect(Math.abs(H[`toe${s}`][0] - R[`toe${s}`][0]), `${slot} home ${s}`).toBeLessThan(1);
      if (/^fist/.test(m.limb)) expect(read.transfer, slot).toBeGreaterThan(20);
    }
  });

  it('a long strike steps into it rather than being pulled back off its mark: the front foot for a lunge, the standing foot for a kick', () => {
    const lunge = { ...POSES.guard, torso: 30, hip: [320, -40] };
    const st = stepOf(body, POSES.guard, lunge, { down: ['F', 'B'] });
    expect(st.side).toBe('F');
    expect(st.dx).toBeGreaterThan(50);
    expect(stepOf(body, POSES.guard, { ...POSES.guard, hip: [20, 0] }, { down: ['F', 'B'] })).toBeNull();
    const kick = stepOf(body, POSES.guard, { ...POSES.guard, torso: 10, legF: [95, 90, 150], hip: [150, 0] }, { down: ['B'], free: ['F'], lean: true });
    expect(kick).toMatchObject({ side: 'B', slide: true });
    expect(st.slide).toBeUndefined();
    // (the lunge's foot lifted while it moves, over the other's rest hover: it never bears the weight sliding)
    const lunged = plantPose(body, lunge, POSES.guard, { down: ['F', 'B'], step: stepAt(st, 3, { startup: 6, lastActive: 8, total: 20 }) });
    const L = rigJoints(body, lunged);
    expect(sole(L, 'F')).toBeGreaterThan(sole(L, 'B') + 1);
    // (lifted only while it moves: on the floor at the start, through contact and home)
    const frames = { startup: 6, lastActive: 8, total: 20 };
    expect(stepAt(st, 7, frames).F).toEqual([st.dx, 0]);
    expect(stepAt(st, 20, frames).F[0]).toBeCloseTo(0, 9);
    expect(stepAt(st, 3, frames).F[1]).toBeGreaterThan(0);
  });
});
