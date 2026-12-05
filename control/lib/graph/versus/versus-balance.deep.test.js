// Every grounded family of every tradition, swept (the law tests pick one per procedure): on every frame its feet down
// never slide (where one moves, it is lifted), its knees bend forward, and its weight is over its feet.
import { describe, it, expect } from 'vitest';
import { TRADITIONS, FAMILIES, traditionRests } from './versus-traditions.js';
import { POSES } from './versus-library.js';
import { compileFighter, compileNormal } from './versus-compile.js';
import { solveFighter } from './versus-solver.js';
import { rigJoints, limitPose } from './versus-rig.js';
import { moveBalance, PLANT } from './versus-balance.js';

const homeOf = Object.fromEntries(Object.entries(TRADITIONS).flatMap(([t, T]) => Object.keys(T.moves).map((f) => [f, t])));
const sole = (J, s) => Math.min(J[`ankle${s}`][1], J[`toe${s}`][1]);

describe('versus balance, swept', () => {
  it('every grounded family stands on its feet, never sliding one, its knees forward, its weight over its feet', () => {
    const F = compileFighter(solveFighter({ id: 'k' }).recipe);
    const slid = [], fell = [], back = [];
    for (const [id, fam] of Object.entries(FAMILIES)) {
      if (fam.stance === 'air') continue;
      const t = homeOf[id], rests = traditionRests(t) ?? undefined;
      const m = compileNormal(F.body, `${fam.stance}.M`, { family: id }, null, rests);
      if (m.travel) continue;
      const rest = fam.rest ?? rests?.[fam.stance] ?? (fam.stance === 'crouch' ? POSES.crouch : POSES.guard), R = rigJoints(F.body, rest);
      const kick = /^(toe|ankle|knee)([FB])$/.exec(m.limb);
      for (let f = 1; f <= m.total; f++) {
        const pose = m.frames[f].pose, prev = m.frames[f - 1]?.pose;
        const held = limitPose(pose, F.body);
        for (const s of ['F', 'B']) if (held[`leg${s}`][0] - held[`leg${s}`][1] < -1e-6) back.push(`${id} f${f} ${s}`);
        if (!prev || pose.air || pose.lie || pose.pitch || prev.air || prev.lie || prev.pitch) continue;
        const A = rigJoints(F.body, prev), J = rigJoints(F.body, pose);
        for (const s of ['F', 'B']) {
          // (a foot on the floor never slides: where it moves, it is lifted)
          // (a kick's standing foot slides up under the drive: nothing else bears the weight while it moves; a family that
          // says `glide` slides its front foot in on purpose, a boxer's step-in)
          if (kick || (fam.glide && s === 'F') || sole(R, s) > PLANT.down) continue;
          const up = Math.max(sole(A, s), sole(J, s)) - sole(R, s), dx = Math.abs(J[`toe${s}`][0] - A[`toe${s}`][0]);
          if (up < PLANT.up && dx > 1 + 4 * Math.max(0, up)) slid.push(`${id} f${f} ${s} ${Math.round(dx)}mm at ${Math.round(up)}mm up`);
        }
      }
      const read = moveBalance(F.body, m);
      if (read.worst.margin !== null && read.worst.margin < -1) fell.push(`${id} ${read.worst.margin}mm`);
    }
    expect(back).toEqual([]);
    expect(slid).toEqual([]);
    expect(fell).toEqual([]);
  });
});
