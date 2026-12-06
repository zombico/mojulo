// Every family of every tradition, swept (the law tests pick one move per procedure; this walks them all): each
// compiles on its own tradition's guard, holds its fighter's laws, and its round body bends as the stick bends on every
// frame it is not turned about the vertical (the pelvis on the sim's, each elbow and knee folded as the stick's, a toe on
// the floor where the sim stands it), so what the arena draws is the move as it was keyed.
import { describe, it, expect } from 'vitest';
import { PLANT } from './versus-balance.js';
import { TRADITIONS, FAMILIES, traditionRests } from './versus-traditions.js';
import { NORMAL_FAMILIES } from './versus-library.js';
import { compileFighter, compileNormal } from './versus-compile.js';
import { solveFighter } from './versus-solver.js';
import { lawsFor } from './versus-laws.js';
import { rigJoints } from './versus-rig.js';
import { figureBase, figurePose, FIG_LIMITS } from './versus-figure.js';
import { newVersus, stepVersus } from './versus-core.js';
import { cpuPad, newCpuMemory } from './versus-cpu.js';

const homeOf = Object.fromEntries(Object.entries(TRADITIONS).flatMap(([t, T]) => Object.keys(T.moves).map((f) => [f, t])));
const near2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const side = (p) => [p[1] * 1000, p[2] * 1000];

describe('versus traditions, swept', () => {
  it('every tradition is a fighter whose laws hold', () => {
    for (const t of Object.keys(TRADITIONS)) {
      const F = compileFighter(solveFighter({ id: t, tradition: t }).recipe);
      expect(lawsFor(F).filter((l) => !l.ok).map((l) => l.id), t).toEqual([]);
    }
  });

  it('every family\'s frames bend in the round as the stick bends wherever the body is not turned about the vertical', () => {
    const F = compileFighter(solveFighter({ id: 'k' }).recipe), base = figureBase(F.body);
    const sub = (a, b) => a.map((v, i) => v - b[i]), two = (p) => [0, p[0], p[1]];
    const fold = (a, j, b) => { const u = sub(a, j), w = sub(b, j); return 180 - Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI; };
    // (the stick's fold as the round body holds it: within FIG_LIMITS, short of locking by its reach's last thousandth)
    const SOFT = 2 * Math.acos(0.999) * 180 / Math.PI, asked = (a, j, b, most) => Math.min(most, Math.max(SOFT, fold(two(a), two(j), two(b))));
    const worst = {}, rises = {}, bends = {}, toes = {};
    for (const [id, fam] of Object.entries(FAMILIES)) {
      const t = homeOf[id], rests = traditionRests(t) ?? undefined;
      const stance = t ? solveFighter({ id: 'k', tradition: t }).recipe.stance : F.stance;
      const m = compileNormal(F.body, `${fam.stance}.M`, { family: id }, null, rests);
      const G = rigJoints(F.body, m.frames[m.total].pose);
      for (let f = 1; f <= m.total; f++) {
        const pose = m.frames[f].pose;
        if (Math.round((pose.spin ?? 0) % 360) !== 0 || Math.round(pose.bank ?? 0) !== 0) continue;
        const J = rigJoints(F.body, pose);
        for (const face of [1, -1]) {
          const ch = { face, stance, twist: pose.twist ?? 0, sway: pose.sway ?? 0, tilt: pose.tilt ?? 0, ...(pose.hands ? { hands: pose.hands } : {}), ...(pose.feet ? { feet: pose.feet } : {}) };
          const N = figurePose(base, J, { ...ch, air: !!pose.air }), R = figurePose(base, G, { face, stance });
          const lead = face > 0 ? 'L' : 'R', rear = lead === 'L' ? 'R' : 'L';
          // (the pelvis forward where the sim's is; its height rises as the hips turn over a standing foot, below)
          worst[id] = Math.max(worst[id] ?? 0, Math.abs(side(N.pelvisHub)[0] - J.pelvis[0]));
          rises[id] = Math.max(rises[id] ?? 0, Math.abs(side(N.pelvisHub)[1] - J.pelvis[1]));
          for (const [S, X] of [[lead, 'F'], [rear, 'B']]) {
            const b = Math.max(Math.abs(fold(N[`shoulder${S}`], N[`elbow${S}`], N[`wrist${S}`]) - asked(J.shoulder, J[`elbow${X}`], J[`hand${X}`], FIG_LIMITS.elbow)),
              Math.abs(fold(N[`hip${S}`], N[`knee${S}`], N[`ankle${S}`]) - asked(J.pelvis, J[`knee${X}`], J[`ankle${X}`], FIG_LIMITS.knee)));
            bends[id] = Math.max(bends[id] ?? 0, b);
            // (a toe on the floor, at home and now, where the sim stands it: by its hip's offset as the move's home stands)
            if (pose.air || Math.min(J[`ankle${X}`][1], J[`toe${X}`][1]) > 40 || Math.min(G[`ankle${X}`][1], G[`toe${X}`][1]) > 40) continue;
            toes[id] = Math.max(toes[id] ?? 0, near2([side(N[`toe${S}`])[0] - side(R[`toe${S}`])[0], side(N[`toe${S}`])[1]], [J[`toe${X}`][0] - G[`toe${X}`][0], J[`toe${X}`][1]]));
          }
        }
      }
    }
    const over = (o, lim, unit) => Object.entries(o).filter(([, w]) => w >= lim).map(([id, w]) => `${id} ${w.toFixed(1)}${unit}`);
    expect(over(worst, 2, 'mm')).toEqual([]);
    // (a hip turned over its standing foot is the foot's to follow, rising onto its ball or pivoting on it, and the body
    // rises or sinks by what the foot does not reach: a low sweep with its hips turned square sinks onto its leg, by
    // 43 mm at most when it was written)
    expect(over(rises, 50, 'mm')).toEqual([]);
    // (3.8 degrees at most when it was written: a foot turning a degree at a time, the body taking the rest between two)
    expect(over(bends, 4, '°')).toEqual([]);
    // (a foot held at the ankle's limit against the shin turns its toe a little off: 6.5 mm at most when it was written)
    expect(over(toes, 8, 'mm')).toEqual([]);
    expect(Object.keys(bends).length).toBe(Object.keys(FAMILIES).length);
    expect(Object.keys(NORMAL_FAMILIES).every((f) => FAMILIES[f] === NORMAL_FAMILIES[f])).toBe(true);
  });

  it('every tradition\'s guard and crouch stand on both feet', () => {
    const F = compileFighter(solveFighter({ id: 'k' }).recipe), off = [];
    for (const t of Object.keys(TRADITIONS)) {
      const r = traditionRests(t);
      for (const [k, pose] of [['guard', r.stand], ['crouch', r.crouch]]) {
        const J = rigJoints(F.body, pose), low = (X) => Math.min(J[`ankle${X}`][1], J[`toe${X}`][1]);
        if (Math.max(low('F'), low('B')) > 25) off.push(`${t} ${k}: a foot ${Math.round(Math.max(low('F'), low('B')))}mm up`);
      }
    }
    expect(off).toEqual([]);
  });

  it('no kick lifts the body off the floor it stands on: the swinging leg never reaches under the standing foot', () => {
    const F = compileFighter(solveFighter({ id: 'k' }).recipe), H = F.body.height, lifted = [];
    for (const [id, fam] of Object.entries(FAMILIES)) {
      if (fam.stance === 'air' || !/^(toe|ankle|knee)/.test(fam.limb)) continue;
      const m = compileNormal(F.body, `${fam.stance}.M`, { family: id }, null, traditionRests(homeOf[id]) ?? undefined);
      // the kicking foot below the standing one: the body stands on the kick
      // (the leg the move kicks with: a rear-leg kick is thrown by the front leg, a switch kick)
      const S = m.limb.slice(-1), U = S === 'F' ? 'B' : 'F';
      let under = 0;
      for (let f = 1; f <= m.total; f++) {
        const J = rigJoints(F.body, m.frames[f].pose), low = (X) => Math.min(J[`ankle${X}`][1], J[`toe${X}`][1]);
        // (not while the standing foot is itself in the air, stepping: a switch kick's step up, the kicking foot down)
        if (m.switch && low(U) > PLANT.down) continue;
        under = Math.max(under, low(U) - low(S));
      }
      if (under > H * 0.03) lifted.push(`${id} ${Math.round(under)}mm under`);
    }
    expect(lifted).toEqual([]);
  });

  it('every tradition fights the next one, CPU against CPU, and blows land both ways', () => {
    const words = Object.keys(TRADITIONS);
    for (const [k, t] of words.entries()) {
      const ctx = { fighters: [t, words[(k + 1) % words.length]].map((w) => compileFighter(solveFighter({ id: w, tradition: w }).recipe)) };
      let s = newVersus(ctx, { rules: { intro: 1 } });
      const mem = [newCpuMemory(), newCpuMemory()], hurt = [0, 0];
      for (let f = 0; f < 1800; f++) {
        const pads = [0, 1].map((i) => { const r = cpuPad(s, ctx, i, mem[i]); mem[i] = r.mem; return r.pad; });
        s = stepVersus(s, pads, ctx);
        for (const e of s.events) if (e.t === 'hit' || e.t === 'counter') hurt[1 - e.p]++;
      }
      expect(hurt.every((n) => n > 0), `${t}: ${hurt}`).toBe(true);
    }
  });
});
