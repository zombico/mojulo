import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { EBON_ARSENAL, lowerArsenal } from '../../gameworld/combos.js';
import { foePoise } from '../../gameworld/arsenal.js';
import { feelRule } from '../../gameworld/feel/lower.js';

// THE KNIGHT'S SEAMS (the Ebon Spirits rail, 1130), each opt-in: the one stamina pool its blows, its roll and its guard
// spend (combat-melee.js, rules-platform.js), the refill's wait after a spend, poise a threshold (combat-hit.js), the
// roll's invincible window (maneuvers.js), and no jump. One case a law, on the knight's card and kit.
const CW = composeLive();
const DT = 1 / 60, R = feelRule('ebon-spirits'), W = lowerArsenal(EBON_ARSENAL);
const world = ({ foe = {} } = {}) => {
  const knight = { ...R, type: 'platform', eye: 0, strike: 'melee', strikeReach: 1.6, strikeDamage: 2, weapons: W, moveset: W[0].moveset };
  const foeE = { id: 'foe', team: 'foes', rule: { type: 'static' }, transform: { pos: [1.3, 0, 0], heading: Math.PI } };
  const w = CW.createWorld({ entities: [
    { id: 'p', pilotable: true, rule: knight, body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 100, poise: 10, radius: 0.35 }, transform: { pos: [0, 0, 0], heading: 0 } },
    { ...foeE, body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 500, radius: 0.35, ...foePoise({ ...foeE, body: {} }, EBON_ARSENAL), ...foe } },
  ] });
  const p = w.byId.p, f = w.byId.foe, hooks = { ground: () => 0 };
  const step = (inp = {}, n = 1) => { for (let i = 0; i < n; i++) CW.stepWorld(w, inp, DT, hooks); };
  step({}, 4);
  return { w, p, f, step };
};
const cut = (A) => { A.step({ fire: 1 }); A.step({}, 40); };

describe('the knight\'s card, lowered', () => {
  it('carries its pool\'s wait and its guard\'s share, the roll\'s window, no jump, and a guard on the one pool', () => {
    expect(R).toMatchObject({ stamina: true, boostMax: 8, boostDelay: 0.5, boostGuardRegen: 0.2, boostUnlockFrac: 0.3, noJump: true, dodgeIframes: [0.05, 0.65] });
    expect(R.guard.stamina).toEqual({ shared: true, cost: 2, break: 0.8333 });
    expect(W[0].moveset).toMatchObject({ stamina: true, poise: true });
  });
});

describe('the one stamina pool', () => {
  it('a cut spends its share of the pool, and the refill waits half a second after it', () => {
    const A = world();
    expect(A.p.boost).toBe(8);
    A.step({ fire: 1 });
    const after = A.p.boost;
    expect(after).toBeCloseTo(8 - (18 * 8) / 100, 4);
    A.step({}, 20);   // (inside the wait: nothing back)
    expect(A.p.boost).toBeCloseTo(after, 4);
    A.step({}, 60);
    expect(A.p.boost).toBeGreaterThan(after + 1);
  });
  it('taken at any stamina above none; at none it is refused and said', () => {
    const A = world();
    A.p.boost = 0.1; A.p.boostSeen = 0.1;
    A.step({ fire: 1 });
    expect(A.p.mvPress).toMatchObject({ beat: 'L', verdict: 'taken' });
    expect(A.p.boost).toBe(0);
    A.step({}, 50);
    A.p.boost = 0; A.p.boostSeen = 0; A.p.boostWait = 1;
    A.step({ fire: 1 });
    expect(A.p.mvPress).toMatchObject({ beat: 'L', verdict: 'dropped', why: 'out of stamina' });
  });
});

describe('poise a threshold', () => {
  it('a light cut chips a grunt\'s poise and it keeps its feet; enough cuts break it', () => {
    const A = world();
    expect(A.f.poise).toBe(30);
    cut(A);
    expect(A.f.poise).toBe(16);
    expect(A.f.staggerT ?? null).toBe(null);
    cut(A); cut(A);
    expect(A.f.poiseBreaks).toBe(1);
  });
  it('the chipped poise waits its delay before it refills', () => {
    const A = world();
    cut(A);
    const p0 = A.f.poise;
    A.step({}, 60);   // (a second: inside a grunt's 30 / 13 s)
    expect(A.f.poise).toBe(p0);
    A.step({}, 120);
    expect(A.f.poise).toBeGreaterThan(p0);
  });
  it('a foe of a kit with no poise table: no delay field, every connect reacts as it always has', () => {
    expect(foePoise({ body: { hp: 1 } }, { weapons: [] })).toEqual({});
  });
});

describe('the roll and the jump', () => {
  it('the roll is invincible in its window and open in its tail', () => {
    const A = world();
    A.step({ forward: 1 }, 2);
    A.step({ forward: 1, boost: 1 }); A.step({ forward: 1 }); A.step({ forward: 1, boost: 1 });
    expect(A.p.dodgeT).not.toBe(null);
    const seen = [];
    for (let i = 0; i < 40 && A.p.dodgeT != null; i++) { seen.push(!!A.p.invincible); A.step({ forward: 1 }); }
    expect(seen.some((x) => x)).toBe(true);
    expect(seen[seen.length - 1]).toBe(false);
  });
  it('Space rolls: the jump\'s press is the roll, even while the sprint is held; the sprint still runs', () => {
    const A = world();
    A.step({ forward: 1 }, 2); A.step({ forward: 1, jump: 1 });
    expect(A.p.dodgeT).not.toBe(null);
    const B = world();
    B.step({ forward: 1, boost: 1 }, 20); const run = B.p.transform.pos.slice();
    B.step({ forward: 1, boost: 1, jump: 1 });
    expect(B.p.dodgeT).not.toBe(null);
    expect(Math.hypot(run[0], run[1])).toBeGreaterThan(0.5);
  });
  it('the jump pressed does nothing: the knight fights on foot', () => {
    const A = world();
    A.step({ jump: 1 }); A.step({}, 10);
    expect(A.p.transform.pos[2]).toBe(0);
    expect(A.p.grounded).not.toBe(false);
  });
});

// THE RUN AT THE SPRINT (the card's `ground.pace: 'sprint'`, rules-platform.js `runSprint`): W runs the sprint with
// nothing held and spends nothing; the walk key walks; backing off keeps the run. A rule without it runs the run
describe('the knight runs at the sprint', () => {
  const runner = (rule) => { const w = CW.createWorld({ entities: [{ id: 'p', pilotable: true, rule: { ...rule, type: 'platform', eye: 0, walkSpeed: 1.6 }, body: { type: 'box', size: [0.6, 0.6, 1.8], hp: 100, radius: 0.35 }, transform: { pos: [0, 0, 0], heading: 0 } }] }), p = w.byId.p;
    // (the pace measured over the last half second of the run, its build-up behind it)
    const go = (inp, n = 90) => { for (let i = 0; i < n - 30; i++) CW.stepWorld(w, inp, DT, { ground: () => 0 }); const a = [...p.transform.pos]; for (let i = 0; i < 30; i++) CW.stepWorld(w, inp, DT, { ground: () => 0 }); return { loc: p.locomotion, sp: Math.hypot(p.transform.pos[0] - a[0], p.transform.pos[1] - a[1]) / (30 * DT), boost: p.boost }; };
    go({}, 4); return go; };
  it('W runs the sprint at its pace, the pool untouched; Z walks; S backs off at the run', () => {
    expect(R.runSprint).toBe(true);
    const go = runner(R), w = go({ forward: 1 });
    expect(w.loc).toBe('sprint'); expect(w.sp).toBeCloseTo(R.boostSpeed, 1); expect(w.boost).toBe(R.boostMax);
    expect(go({ forward: 1, walk: 1 })).toMatchObject({ loc: 'walk' });
    const back = go({ forward: -1 });
    expect(back.loc).not.toBe('sprint'); expect(back.sp).toBeCloseTo(R.speed, 1);
  });
  it('a rule that says nothing runs the run', () => {
    const { runSprint: _r, ...plain } = R, w = runner(plain)({ forward: 1 });
    expect(w.loc).toBe('forward'); expect(w.sp).toBeCloseTo(R.speed, 1);
  });
});

// A BLOW TAKEN (the card's `hurt`: rules-platform.js `flinch` on `flinchClip`, and `mercy`): the knight's own stagger
// for its stun, the stick not his, then invincible a second; the next blow of the flurry does not land
describe('the knight takes a blow', () => {
  it('flinches on his own stagger, the stick not his, then stands invincible for his mercy; a rule without it neither', () => {
    expect(R).toMatchObject({ flinchClip: 'stagger', flinch: expect.any(Number), mercy: expect.any(Number) });
    const A = world();
    A.p.hits = (A.p.hits || 0) + 1; A.step({ forward: 1 });
    expect(A.p.locomotion).toBe('stagger'); expect(A.p.invincible).toBe(true);
    const x0 = A.p.transform.pos[0]; A.step({ forward: 1 }, 5);
    expect(Math.abs(A.p.transform.pos[0] - x0)).toBeLessThan(0.05);
    A.step({}, Math.ceil(R.flinch / DT) + 2);
    expect(A.p.locomotion).not.toBe('stagger'); expect(A.p.invincible).toBe(true);
    A.step({}, Math.ceil(R.mercy / DT));
    expect(A.p.invincible).toBe(false);
    // (a blow taken mid-cut breaks the cut off, as a roll does; none begun while he flinches)
    const C = world(); C.step({ fire: 1 }); C.step({}, 3);
    expect(C.p.swingT).not.toBeNull();
    C.p.hits = (C.p.hits || 0) + 1; C.step({});
    expect([C.p.swingT ?? null, C.p.locomotion]).toEqual([null, 'stagger']);
    C.step({ fire: 1 }, 2); expect(C.p.swingT ?? null).toBeNull();
    const { flinch: _f, flinchClip: _c, mercy: _m, ...plain } = R;
    const B = world(); B.p.rule = { ...B.p.rule, ...plain, flinch: undefined, flinchClip: undefined, mercy: undefined };
    B.p.hits = (B.p.hits || 0) + 1; B.step({});
    expect(B.p.locomotion).not.toBe('stagger'); expect(!!B.p.invincible).toBe(false);
  });
});
