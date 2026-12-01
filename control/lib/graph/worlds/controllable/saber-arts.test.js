// THE STAR SABER's ARTS (saber-arts.js) played: each ability's input takes its move and moves her as its row says.
import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { feelRule } from '../../gameworld/feel/lower.js';
import { starSaberRule, STAR_SABER_PLAY as P } from '../../gameworld/star-saber.js';

const E = composeLive(), DT = 1 / 60;
const base = feelRule({ pole: 'galaxy-boy', variant: 'saber', takes: true });
const world = (abilities, more = []) => E.createWorld({ entities: [{ id: 'hero', pilotable: true, rule: { ...starSaberRule(base, abilities), type: 'platform', eye: 0, collideRadius: 0.3, collideHeight: 1.67, move: 'lane', lane: [[0, -50], [0, 500]] }, transform: { pos: [0, 0, 0], heading: Math.PI / 2 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7], hp: 100 } }, ...more], pilot: 'hero' });
const step = (st, input, n = 1) => { for (let i = 0; i < n; i++) E.stepWorld(st, input, DT, { ground: () => 0 }); };
const seen = (st, input, n, pick) => { const out = []; for (let i = 0; i < n; i++) { step(st, input); out.push(pick(st.byId.hero)); } return out; };

describe('the Star Saber\'s arts', () => {
  it('Astro Mastery: the attack held and let go full takes the charged cut; let go early, not', () => {
    const st = world(['mastery']), h = st.byId.hero; step(st, {}, 10);
    step(st, { fire: 1 }, Math.ceil(P.charge.at / DT) + 2); expect(h.saberCharge).toBe(1);
    const moves = seen(st, {}, 3, (x) => x.mvMove);
    expect(moves).toContain('saber-charged');
    const s2 = world(['mastery']); step(s2, {}, 40); step(s2, { fire: 1 }, 10);
    expect(seen(s2, {}, 30, (x) => x.mvMove)).not.toContain('saber-charged');
  });
  it('Moondragon: special with down and forward on the ground rises in its cut, invincible as it starts', () => {
    const st = world(['moondragon']), h = st.byId.hero; step(st, {}, 10);
    step(st, { special: 1, forward: -1, strafe: 1 });
    expect(h.invincible).toBe(true);
    const z = seen(st, {}, 20, (x) => [x.transform.pos[2], x.mvMove]);
    expect(Math.max(...z.map((q) => q[0]))).toBeGreaterThan(1);
    expect(z.map((q) => q[1])).toContain('saber-rise');
    // (in her own pose, the uppercut's, on the move's time)
    const s3 = world(['moondragon']); step(s3, {}, 10); step(s3, { special: 1, forward: -1, strafe: 1 }); step(s3, {}, 6);
    expect(s3.byId.hero.locomotion).toBe('saber_rise'); expect(s3.byId.hero.gaitPhase).toBeCloseTo(s3.byId.hero.swingT, 6);
    expect(h.invincible).toBeFalsy();
    // (without it, the same press does nothing of the kind)
    const s2 = world(['mastery']); step(s2, {}, 10); step(s2, { special: 1, forward: -1, strafe: 1 }); step(s2, {}, 10);
    expect(s2.byId.hero.transform.pos[2]).toBeLessThan(0.01);
  });
  it('Crescent Cutter: the double jump is hers with it, a spinning cut turning her end over end', () => {
    const st = world(['crescent']), h = st.byId.hero; step(st, {}, 10);
    step(st, { jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 12); step(st, {}, 2);
    step(st, { jump: 1, jumpHeld: 1 });
    expect(h.airJumpsUsed).toBe(1);
    const s = seen(st, { jumpHeld: 1 }, 8, (x) => [x.mvMove, x.tumble ? x.tumble.angle : 0]);
    expect(s.map((q) => q[0])).toContain('saber-spin');
    expect(Math.max(...s.map((q) => Math.abs(q[1])))).toBeGreaterThan(0.5);
    const s2 = world(['mastery']), h2 = s2.byId.hero; step(s2, {}, 10); step(s2, { jump: 1, jumpHeld: 1 }); step(s2, { jumpHeld: 1 }, 12); step(s2, {}, 2); step(s2, { jump: 1, jumpHeld: 1 });
    expect(h2.airJumpsUsed ?? 0).toBe(0);
  });
  it('Lightning Step: an air dash with down held is a dash across the screen: a wind-up held, then at its angle and on along the ground, her body along it, cutting through what it passes, then its recovery', () => {
    const foe = { id: 'f', team: 'foes', transform: { pos: [0, 7, 0], heading: 0 }, rule: { type: 'platform', eye: 0, speed: 0 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.4], hittable: true, radius: 0.4, hp: 500 } };
    const st = world(['lightning'], [foe]), h = st.byId.hero; step(st, {}, 10);
    step(st, { jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 14);
    step(st, { boost: 1, forward: -1 });
    // (its WIND-UP: held still in the air, coiled, the saber out)
    const w0 = h.transform.pos.slice(); step(st, { forward: -1 }, 4);
    expect(Math.hypot(h.transform.pos[1] - w0[1], h.transform.pos[2] - w0[2])).toBeLessThan(0.02);
    expect(h.locomotion).toBe('saber_dive'); expect(h.saberOut).toBe(true);
    // (then the dash: at its angle while there is air under her, her body pitched along it)
    while (h.ssDash && h.ssDash.t <= P.dive.wind + 1e-9) step(st, { forward: -1 });
    const a = h.transform.pos.slice(); step(st, {}, 2); const b = h.transform.pos.slice();
    expect(Math.abs(Math.atan2(a[2] - b[2], b[1] - a[1]) * 180 / Math.PI - P.dive.angle)).toBeLessThan(5);
    expect(Math.abs(h.tumble.angle)).toBeGreaterThan(0.6);
    // (on along the ground once she meets it: the whole distance run, the foe on its line cut once)
    let k = 0; while (h.ssDash && k++ < 80) step(st, {});
    // (then its RECOVERY: still in its pose, the saber out, righted to the stand)
    expect(h.ssRecover).toBeTruthy(); expect(h.saberOut).toBe(true); expect(h.locomotion).toBe('saber_dive');
    step(st, {}, Math.ceil(P.dive.recover / DT) + 2);
    expect(h.ssRecover).toBeFalsy(); expect(h.saberOut).toBe(false); expect(h.tumble).toBeFalsy();
    expect(h.transform.pos[1] - w0[1]).toBeGreaterThan(P.dive.dist * 0.7);
    expect(st.byId.f.hits).toBe(1); expect(st.byId.f.body.hp).toBeLessThan(500);
  });
  it('Moonsault: after an air dash, a jump with no air jump left; without it, none', () => {
    for (const [ab, rises] of [[['moonsault'], true], [['mastery'], false]]) {
      const st = world(ab), h = st.byId.hero; step(st, {}, 10);
      step(st, { jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 8); step(st, { boost: 1 }); step(st, {}, 16);
      // (still well up: a press near the floor is the jump buffer's, a ground jump)
      expect(h.transform.pos[2]).toBeGreaterThan(0.6);
      const v0 = h.vel[2]; step(st, { jump: 1, jumpHeld: 1 });
      expect(h.vel[2] > v0 + 3).toBe(rises);
    }
  });
  it('Stardust Crusade: a cut turns back a foe\'s round it meets, now hers', () => {
    const foe = { id: 'f', team: 'foes', transform: { pos: [0, 8, 0], heading: -Math.PI / 2 }, rule: { type: 'platform', eye: 0, speed: 0 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.4], hittable: true, hp: 100 } };
    const st = world(['stardust'], [foe]), h = st.byId.hero; step(st, {}, 10);
    st.projectiles = [{ id: 'r', owner: 'f', pos: [0, 1.6, 0.95], vel: [0, -2, 0], gravity: 0, splashRadius: 0, projRadius: 0.1, damage: 5, born: st.time, age: 0, armTime: 0, fuse: 5, noGround: true }];
    st.projSeq = 1; st.bursts = []; st.burstSeq = 0;
    step(st, { fire: 1 }); step(st, {}, 12);
    const r = (st.projectiles || []).find((q) => q.id === 'r');
    expect(h.deflects).toBe(1); expect(r && r.owner).toBe('hero'); expect(r.vel[1]).toBeGreaterThan(0);
  });
});
