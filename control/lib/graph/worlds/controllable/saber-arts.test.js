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
  it('Astro Mastery\'s wave: the full cut throws a crescent ahead, a short-range shot through the foes in its range, not past it, and a wall ends it', () => {
    const foe = (id, y) => ({ id, team: 'foes', transform: { pos: [0, y, 0], heading: 0 }, rule: { type: 'platform', eye: 0, speed: 0 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.4], hittable: true, radius: 0.4, hp: 500 } });
    const W = P.charge.wave, run = (st) => { step(st, {}, 10); step(st, { fire: 1 }, Math.ceil(P.charge.at / DT) + 2); step(st, {}, 90); };
    // (two foes past the cut's reach in its range, one past its range: the two cut once each, the far one not)
    const st = world(['mastery'], [foe('a', 3.5), foe('b', 4.5), foe('far', W.range + 3)]); run(st);
    expect(st.byId.a.hits).toBe(1); expect(st.byId.b.hits).toBe(1); expect(st.byId.far.hits || 0).toBe(0);
    expect((st.projectiles || []).some((q) => q.slashWave)).toBe(false);
    // (a wall between: it ends there, the foe behind it untouched)
    const s2 = E.createWorld({ colliders: [{ min: [-2, 2.0, 0], max: [2, 2.1, 6] }], entities: [{ id: 'hero', pilotable: true, rule: { ...starSaberRule(base, ['mastery']), type: 'platform', eye: 0, collideRadius: 0.3, collideHeight: 1.67, move: 'lane', lane: [[0, -50], [0, 500]] }, transform: { pos: [0, 0, 0], heading: Math.PI / 2 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7], hp: 100 } }, foe('c', 3.5)], pilot: 'hero' });
    run(s2); expect(s2.byId.c.hits || 0).toBe(0);
    // (without Astro Mastery's full charge, no wave)
    const s3 = world(['mastery'], [foe('d', 3.5)]); step(s3, {}, 10); step(s3, { fire: 1 }, 10); step(s3, {}, 90); expect(s3.byId.d.hits || 0).toBe(0);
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
    // (the keyboard's run comes as the turn (A / D), the pad's as the strafe: either is forward)
    const s4 = world(['moondragon']); step(s4, {}, 10); step(s4, { special: 1, forward: -1, turn: 1 }); step(s4, {}, 6);
    expect(s4.byId.hero.mvMove).toBe('saber-rise');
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
  it('Crescent Cutter carries her drift: run, jump, let the stick go, double jump: she flies on as fast, never reset', () => {
    // (→ how far along the lane she goes over the 12 frames after the double jump)
    const flight = (carry) => {
      const st = E.createWorld({ entities: [{ id: 'hero', pilotable: true, rule: { ...starSaberRule(base, ['crescent']), ...(carry ? {} : { airCarry: undefined }), type: 'platform', eye: 0, collideRadius: 0.3, collideHeight: 1.67, move: 'lane', lane: [[0, -50], [0, 500]] }, transform: { pos: [0, 0, 0], heading: Math.PI / 2 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7], hp: 100 } }], pilot: 'hero' }), h = st.byId.hero;
      step(st, { strafe: 1 }, 30); step(st, { strafe: 1, jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 12);
      const y0 = h.transform.pos[1]; step(st, {}, 2); const before = h.transform.pos[1] - y0;
      step(st, { jump: 1, jumpHeld: 1 }); expect(h.airJumpsUsed).toBe(1);
      const y1 = h.transform.pos[1]; step(st, { jumpHeld: 1 }, 12);
      return { before, after: (h.transform.pos[1] - y1) / 12 };
    };
    const carried = flight(true), rooted = flight(false);
    expect(carried.before).toBeGreaterThan(0.05);   // (she was flying forward before it)
    expect(carried.after).toBeCloseTo(carried.before / 2, 2);   // the spin keeps her pace
    expect(rooted.after).toBeLessThan(carried.after * 0.5);   // (without the word, the spin's swing stalled her)
  });
  it('Lightning Step: an air dash with down held is a dash across the screen in ONE STRAIGHT LINE, the diagonal from her to the ground a span ahead, her body along it, cutting through what it passes, then its recovery', () => {
    const foe = { id: 'f', team: 'foes', transform: { pos: [0, 6, 0], heading: 0 }, rule: { type: 'platform', eye: 0, speed: 0 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.4], hittable: true, radius: 0.4, hp: 500 } };
    const st = world(['lightning'], [foe]), h = st.byId.hero; step(st, {}, 10);
    step(st, { jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 14);
    step(st, { boost: 1, forward: -1 });
    // (its WIND-UP: held still in the air, coiled, the saber out)
    const w0 = h.transform.pos.slice(); step(st, { forward: -1 }, 4);
    expect(Math.hypot(h.transform.pos[1] - w0[1], h.transform.pos[2] - w0[2])).toBeLessThan(0.02);
    expect(h.locomotion).toBe('saber_dive'); expect(h.saberOut).toBe(true);
    // (the dash: every point on the one line from where she was to the ground a span ahead; her body pitched along it)
    const path = []; let k = 0;
    while (h.ssDash && k++ < 80) { step(st, {}); path.push(h.transform.pos.slice()); }
    const end = path[path.length - 1], a = Math.atan2(w0[2], P.dive.span);
    expect(end[2]).toBeLessThan(0.01);
    expect(end[1] - w0[1]).toBeCloseTo(P.dive.span, 0);
    for (const q of path) { const along = q[1] - w0[1]; expect(Math.abs((w0[2] - q[2]) - along * Math.tan(a))).toBeLessThan(0.02); }
    // (then its RECOVERY: still in its pose, the saber out, righted to the stand)
    expect(h.ssRecover).toBeTruthy(); expect(h.saberOut).toBe(true);
    step(st, {}, Math.ceil(P.dive.recover / DT) + 2);
    expect(h.ssRecover).toBeFalsy(); expect(h.saberOut).toBe(false); expect(h.tumble).toBeFalsy();
    expect(st.byId.f.hits).toBe(1); expect(st.byId.f.body.hp).toBeLessThan(500);
  });
  it('Lightning Step never passes through a wall: a thin one across its line stops her at its face', () => {
    const wall = { min: [-2, 2.0, 0], max: [2, 2.1, 6] };   // (10 cm thick: thinner than a frame's run at its speed)
    const st = E.createWorld({ colliders: [wall], entities: [{ id: 'hero', pilotable: true, rule: { ...starSaberRule(base, ['lightning']), type: 'platform', eye: 0, collideRadius: 0.3, collideHeight: 1.67, move: 'lane', lane: [[0, -50], [0, 500]] }, transform: { pos: [0, 0, 0], heading: Math.PI / 2 } }], pilot: 'hero' });
    const h = st.byId.hero; step(st, {}, 10);
    step(st, { jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 14); step(st, { boost: 1, forward: -1 });
    let k = 0, most = -1e9; while ((h.ssDash || h.ssRecover) && k++ < 120) { step(st, {}); most = Math.max(most, h.transform.pos[1]); }
    expect(most).toBeLessThan(2.0 - 0.29); expect(most).toBeGreaterThan(1.0);
  });
  it('Crescent Cutter is ONE double jump an airtime: a wall caught after it never gives it back, the ground does', () => {
    // (a wall across the way at x 3, the hero facing it: run, jump, double jump, push into the wall till it holds her)
    const rule = (ground) => ({ ...starSaberRule(base, ['crescent']), ...(ground ? {} : { airJumpsGround: undefined }), type: 'platform', eye: 0, collideRadius: 0.3, collideHeight: 1.67 });
    const play = (ground) => {
      const st = E.createWorld({ colliders: [{ min: [3, -20, 0], max: [3.6, 20, 30] }], entities: [{ id: 'hero', pilotable: true, rule: rule(ground), transform: { pos: [0, 0, 0], heading: 0 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7], hp: 100 } }], pilot: 'hero' }), h = st.byId.hero;
      step(st, {}, 6); step(st, { forward: 1, jump: 1, jumpHeld: 1 }); step(st, { forward: 1, jumpHeld: 1 }, 10); step(st, { forward: 1 }, 2);
      step(st, { forward: 1, jump: 1, jumpHeld: 1 }); const used = h.airJumpsUsed;
      let clung = false; for (let i = 0; i < 90 && !h.grounded; i++) { step(st, { forward: 1 }); if (h.cling) { clung = true; break; } }
      return { used, clung, after: h.airJumpsUsed ?? 0, st, h };
    };
    const one = play(true);
    expect(one.used).toBe(1); expect(one.clung).toBe(true);
    expect(one.after).toBe(1);   // the wall held her: still spent
    for (let i = 0; i < 240 && !one.h.grounded; i++) step(one.st, {});
    step(one.st, {}, 2); expect(one.after && one.h.airJumpsUsed).toBe(0);   // the ground gives it back
    expect(play(false).after).toBe(0);   // (without the word, the wall gave it back)
    expect(starSaberRule(base, ['mastery']).airJumpsGround).toBeUndefined();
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
  it('with the double jump, Moonsault is that one jump: never after the double jump, and no double jump after it', () => {
    const rises = (st, h) => { const v0 = h.vel[2]; step(st, { jump: 1, jumpHeld: 1 }); return h.vel[2] > v0 + 3; };
    // (jump, double jump, the dash Moonsault gives back, then the jump: nothing)
    let st = world(['crescent', 'moonsault']), h = st.byId.hero; step(st, {}, 10);
    step(st, { jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 8); step(st, {}, 2);
    expect(rises(st, h)).toBe(true); expect(h.airJumpsUsed).toBe(1);
    step(st, {}, 2); step(st, { boost: 1 }); step(st, {}, 10);
    expect(h.transform.pos[2]).toBeGreaterThan(0.6); expect(h.ssAir.dashed).toBe(true);
    expect(rises(st, h)).toBe(false);
    // (jump, air dash, the jump: Moonsault's backflip, then no double jump)
    st = world(['crescent', 'moonsault']); h = st.byId.hero; step(st, {}, 10);
    step(st, { jump: 1, jumpHeld: 1 }); step(st, { jumpHeld: 1 }, 8); step(st, { boost: 1 }); step(st, {}, 10);
    expect(h.transform.pos[2]).toBeGreaterThan(0.6);
    expect(rises(st, h)).toBe(true); expect(h.ssAir.ms).toBe(true); expect(h.airJumpsUsed).toBe(1);
    step(st, {}, 8); expect(h.grounded).toBe(false);
    expect(rises(st, h)).toBe(false);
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
