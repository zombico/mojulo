import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { frameEntity, PILOT_STEADY, FOE_CLIP } from '../../assault-frame/pilot.js';
import { MTS } from '../../assault-frame/mts.js';
import { assembleFrame } from '../../assault-frame/assemble.js';
import { ACES } from '../../assault-frame/aces.js';

// THE ASSAULT FRAME (rules-frame.js): a mech that boosts, quick-boosts, climbs and fights with four guns. One procedure each:
// the boost, the quick boost, the generator emptied, the climb and the fall, the lock, the four triggers, a mind.
const E = composeLive();
const DT = 1 / 60;
const flat = { ground: () => 0 };
const world = (extra = []) => E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), ...extra], pilot: 'p' });
const run = (st, inp, n) => { for (let i = 0; i < n; i++) E.stepWorld(st, inp, DT, flat); return st; };
const A = assembleFrame('vanguard');

describe('the assault frame', () => {
  it('walks on its feet and skates on its booster at the frame\'s speeds', () => {
    const st = run(world(), { forward: 1 }, 90), P = st.byId.p;
    expect(P.speed).toBeCloseTo(A.move.walk, 0);
    expect(P.locomotion).toBe('forward');
    run(st, { forward: 1, boost: 1 }, 90);
    expect(P.speed).toBeCloseTo(A.move.boost, 0);
    expect(P.locomotion).toBe('boost');
  });

  it('walks a cycle a stride, by the ground it covers', () => {
    const st = run(world(), { forward: 1 }, 90), P = st.byId.p, ph0 = P.gaitPhase, x0 = P.transform.pos[0];
    run(st, { forward: 1 }, 120);
    expect((P.gaitPhase - ph0) * P.rule.stride).toBeCloseTo(P.transform.pos[0] - x0, 0);
  });

  it('keeps its way on in the air off the booster: a jump from a walk carries on, a standing jump is steered forward', () => {
    const st = run(world(), { forward: 1 }, 90), P = st.byId.p;
    run(st, { forward: 1, jump: 1 }, 1);
    run(st, { forward: 1 }, 20);
    expect(P.airborne).toBe(true);
    expect(P.speed).toBeGreaterThan(A.move.walk * 0.95);
    // (from a stand: the keys take it forward through the air)
    const s2 = run(world(), {}, 30), P2 = s2.byId.p;
    run(s2, { jump: 1 }, 1);
    run(s2, { forward: 1 }, 40);
    expect(P2.airborne).toBe(true);
    expect(P2.speed).toBeGreaterThan(A.move.walk * 0.5);
  });

  it('keeps its feet on bumpy ground, and goes over a ledge into the air', () => {
    // (rolling ground: a crest every 12 m, a metre high; a frame walked and skated over it stays on it)
    const bumps = { ground: ([x]) => Math.sin(x / 12 * Math.PI * 2) * 1 + 1 };
    const st = world(), P = st.byId.p;
    let air = 0;
    for (let i = 0; i < 240; i++) { E.stepWorld(st, { forward: 1, boost: i > 120 ? 1 : 0 }, DT, bumps); if (P.airborne) air++; }
    expect(P.transform.pos[0]).toBeGreaterThan(60);
    expect(air).toBe(0);
    // (a ledge: ten metres down at x = 20; it walks off it and falls)
    const ledge = { ground: ([x]) => (x < 20 ? 10 : 0) }, s2 = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 10], pilot: true })], pilot: 'p' }), Q = s2.byId.p;
    let fell = false;
    for (let i = 0; i < 180 && !fell; i++) { E.stepWorld(s2, { forward: 1 }, DT, ledge); fell = Q.airborne; }
    expect(fell).toBe(true);
  });

  it('a quick boost turns toward the keys held through its burst', () => {
    const st = world(), P = st.byId.p;
    run(st, { forward: 1, qb: 1 }, 1);
    const a0 = Math.atan2(P.v[1], P.v[0]);
    run(st, { strafe: 1 }, Math.round((A.move.qbTime * 0.8) / DT));
    // (right of a frame facing +x is −y: turned toward it, still at the burst's speed)
    expect(Math.atan2(P.v[1], P.v[0])).toBeLessThan(a0 - 0.5);
    expect(Math.hypot(P.v[0], P.v[1])).toBeGreaterThan(A.move.qb * 0.9);
  });

  it('fires where the reticle looks: both hands\' rounds meet on the ground the sight\'s ray meets, or on a foe in its way', () => {
    // (the camera behind the frame and over its shoulder, looking down past it to the ground some 120 m out)
    const o = [-22, -2.2, 16], hit = [120, 0, 0], d = [hit[0] - o[0], hit[1] - o[1], hit[2] - o[2]], aim = [...o, ...d];
    const cross = (st) => st.projectiles.map((p) => { const v = p.vel, s = (hit[0] - p.pos[0]) / v[0]; return [p.pos[0] + v[0] * s, p.pos[1] + v[1] * s, p.pos[2] + v[2] * s]; });
    const st = world();
    run(st, { fire: 1, alt: 1, aim }, 1);
    expect(st.projectiles.length).toBeGreaterThanOrEqual(2);
    for (const q of cross(st)) expect(Math.hypot(q[0] - hit[0], q[1] - hit[1], q[2] - hit[2])).toBeLessThan(3);
    // (a foe standing on the ray, nearer: the rounds go to it)
    const foe = { ...frameEntity('raptor', { id: 'f', at: [60, 0, 0], team: 'foes' }), rule: { type: 'none' } };
    const s2 = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), foe], pilot: 'p', ai: 'off' });
    const F = s2.byId.f, c = [60, 0, (F.body.aimH ?? 2)], d2 = [c[0] - o[0], c[1] - o[1], c[2] - o[2]];
    run(s2, { fire: 1, aim: [...o, ...d2] }, 1);
    const p = s2.projectiles[0], u = (c[0] - p.pos[0]) / p.vel[0];
    expect(Math.hypot(p.pos[1] + p.vel[1] * u - c[1], p.pos[2] + p.vel[2] * u - c[2])).toBeLessThan(2);
  });

  it('quick-boosts a burst across, costing the generator, then waits for its cooldown', () => {
    const st = world(), P = st.byId.p;
    run(st, { strafe: 1, qb: 1 }, 1);
    const en = P.en;
    expect(en).toBeLessThan(A.en.max - A.en.cost.qb + 1);
    run(st, { strafe: 1, qb: 0 }, Math.round(A.move.qbTime / DT));
    // (right of a frame facing +x is −y: carried the burst's distance and more)
    expect(-P.transform.pos[1]).toBeGreaterThan(A.move.qb * A.move.qbTime * 0.8);
    run(st, { strafe: 1, qb: 1 }, 1);
    expect(P.en).toBeGreaterThanOrEqual(en);   // (still cooling down: no second burst)
    run(st, { strafe: 1, qb: 0 }, Math.round(A.move.qbCool / DT) + 2);
    const en2 = P.en;
    run(st, { strafe: 1, qb: 1 }, 1);
    expect(P.en).toBeLessThan(en2);   // a second one, after the first's cooldown is over
  });

  it('empties its generator and is shut out of its boost until it is back over a third', () => {
    const st = world(), P = st.byId.p;
    // (up on its thrusters and boosting: the draw outruns the generator)
    run(st, { jump: 1, jumpHeld: 1 }, 1);
    let n = 0;
    while (P.en > 0 && n < 60 * 20) { run(st, { jumpHeld: 1, boost: 1, forward: 1 }, 1); n++; }
    expect(P.en).toBe(0);
    expect(P.enOut).toBeGreaterThan(0);
    run(st, { forward: 1, boost: 1 }, 10);
    expect(P.boosting).toBe(false);
    run(st, {}, Math.round((A.en.out + A.en.delay + A.en.max / 3 / A.en.regen) / DT) + 30);
    run(st, { forward: 1, boost: 1 }, 5);
    expect(P.boosting).toBe(true);
  });

  it('jumps, climbs on its thrusters while Space is held, and comes back down to land', () => {
    const st = world(), P = st.byId.p;
    run(st, { jump: 1, jumpHeld: 1 }, 1);
    run(st, { jumpHeld: 1 }, 90);
    expect(P.transform.pos[2]).toBeGreaterThan(15);
    expect(P.ascending).toBe(true);
    expect(P.en).toBeLessThan(A.en.max);
    let n = 0;
    while (P.airborne && n < 60 * 20) { run(st, {}, 1); n++; }
    expect(P.airborne).toBe(false);
    expect(n * DT).toBeLessThan(10);
  });

  it('locks the foe in its sights after its FCS\'s time, and its four triggers fire their own guns', () => {
    const foe = { ...frameEntity('raptor', { id: 'f', at: [150, 0, 0], team: 'foes' }), rule: { type: 'none' } };
    const st = world([foe]), P = st.byId.p;
    run(st, {}, Math.ceil(A.fcs.lock / DT) + 2);
    expect(P.lockOn).toBe('f');
    expect(P.locked).toBe(true);
    run(st, { fire: 1 }, 30);
    expect(P.slotState.armR.ammo).toBeLessThan(A.weapons.armR.mag);
    expect(P.slotState.armL.ammo).toBe(A.weapons.armL.mag);
    run(st, { backR: 1 }, 1);
    expect(P.slotState.backR.ammo).toBe(A.weapons.backR.mag - 1);
    expect(P.slotState.backL.ammo).toBe(A.weapons.backL.mag);
    // (and they hurt it: a locked fight takes the foe's armour down)
    let n = 0;
    while (!st.byId.f.downed && n < 60 * 30) { run(st, { fire: 1, alt: n % 140 < 2 ? 1 : 0, backR: n % 160 === 0 ? 1 : 0 }, 1); n++; }
    expect(st.byId.f.downed).toBe(true);
  });

  it('an enemy frame moves by its own mind, not the pilot\'s keys, and the same world steps the same', () => {
    const foe = () => frameEntity('raptor', { id: 'f', at: [300, 0, 0], team: 'foes', mind: {} });
    const a = run(world([foe()]), { forward: 1 }, 240), b = run(world([foe()]), { forward: 1 }, 240);
    const F = a.byId.f;
    expect(Math.hypot(F.transform.pos[0] - 300, F.transform.pos[1])).toBeGreaterThan(30);
    expect(JSON.stringify(a.byId.f.transform)).toBe(JSON.stringify(b.byId.f.transform));
  });

  it('assault-boosts along the aim, held at its height, until it is toggled off; a kick lunges onto the locked foe and breaks its bar', () => {
    const st = world(), P = st.byId.p;
    run(st, { jump: 1, jumpHeld: 1 }, 40);
    const z0 = P.transform.pos[2];
    run(st, { ab: 1 }, 1); run(st, {}, 120);
    expect(P.ab).toBe(true);
    expect(P.speed).toBeGreaterThan(A.move.boost * 1.3);
    expect(Math.abs(P.transform.pos[2] - z0)).toBeLessThan(3);
    run(st, { ab: 1 }, 1); run(st, {}, 2);
    expect(P.ab).toBe(false);
    // (a light frame ahead, locked, kicked: a lunge onto it, its bar broken by the kick and a round's chip)
    const foe = frameEntity('raptor', { id: 'f', at: [60, 0, 0], team: 'foes', mind: {} });
    const s2 = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), foe], pilot: 'p', ai: 'off' }), F = s2.byId.f, P2 = s2.byId.p;
    run(s2, {}, 60);
    expect(P2.locked).toBe(true);
    F.poise = 0.3;
    const hp0 = F.body.hp;
    run(s2, { kick: 1 }, 1);
    let n = 0;
    while (!P2.lastHit && n++ < 60) run(s2, {}, 1);
    expect(P2.lastHit).toMatchObject({ by: 'kick', to: 'f' });
    expect(hp0 - F.body.hp).toBeGreaterThanOrEqual(A.kick.damage);
    run(s2, {}, 2);
    expect(F.stagger).toBeGreaterThan(0);
  });

  it('a blade\'s trigger lunges and cuts: no round flies', () => {
    const st = E.createWorld({ entities: [frameEntity('raptor', { id: 'p', at: [0, 0, 0], pilot: true }), frameEntity('citadel', { id: 'f', at: [50, 0, 0], team: 'foes', mind: {} })], pilot: 'p', ai: 'off' });
    const P = st.byId.p, F = st.byId.f, blade = assembleFrame('raptor').weapons.armL;
    expect(blade.fire).toBe('melee');
    run(st, {}, 60);
    const hp0 = F.body.hp, rounds = (st.projectiles || []).length;
    run(st, { alt: 1 }, 1);
    let n = 0;
    while (!P.lastHit && n++ < 60) run(st, {}, 1);
    expect(P.lastHit).toMatchObject({ by: 'armL', to: 'f' });
    expect(hp0 - F.body.hp).toBeGreaterThanOrEqual(blade.damage);
    expect((st.projectiles || []).length).toBe(rounds);
  });

  it('fires by its weapons\' handling: a free gun on the move, a dragging one holds the boost back, a braced one sticks it in the air and winds it down', () => {
    // (the Vanguard: a carbine (free) in the right hand, a mortar (braced) on the left shoulder; up and boosting first)
    const st = world(), P = st.byId.p, mortar = A.weapons.backL;
    expect(A.weapons.armR.handling).toBe('free');
    expect(mortar.handling).toBe('brace');
    run(st, { jump: 1, jumpHeld: 1 }, 50);
    run(st, { forward: 1, boost: 1, jumpHeld: 1 }, 60);
    const sp0 = P.speed;
    run(st, { forward: 1, boost: 1, jumpHeld: 1, fire: 1 }, 30);
    expect(P.speed).toBeGreaterThan(sp0 * 0.9);
    expect(P.braced).toBeNull();
    // (the mortar: the boost cut, the frame stuck where it fired, in the air, no gravity on it)
    run(st, { forward: 1, boost: 1, backL: 1 }, 1);
    run(st, { forward: 1, boost: 1 }, 20);
    expect(P.braced).toBe('stick');
    expect(P.airborne).toBe(true);
    expect(P.boosting).toBe(false);
    const z = P.transform.pos[2];
    run(st, { forward: 1, boost: 1 }, 10);
    expect(Math.abs(P.transform.pos[2] - z)).toBeLessThan(0.3);
    expect(P.speed).toBeLessThan(sp0 * 0.4);
    // (then the wind-down: gravity and control coming back; then free)
    const steady = assembleFrame('vanguard').parts.legs.steady;
    run(st, {}, Math.round((mortar.brace * steady) / DT));
    expect(P.braced).toBe('wind');
    run(st, {}, Math.round((mortar.wind * steady) / DT) + 2);
    expect(P.braced).toBeNull();
    // (a quick boost in the wind-down cancels it; in the stick it cannot)
    run(st, { backL: 0 }, Math.round(mortar.cooldown / DT));
    run(st, { backL: 1 }, 1); run(st, {}, 3);
    run(st, { strafe: 1, qb: 1 }, 1);
    expect(P.braced).toBe('stick');
    run(st, { strafe: 1, qb: 0 }, Math.round((mortar.brace * steady) / DT) + 2);
    run(st, { strafe: 1, qb: 1 }, 1);
    expect(P.braced).toBeNull();
  });

  it('a gatling\'s recoil holds the boost back while it fires', () => {
    const st = E.createWorld({ entities: [frameEntity('citadel', { id: 'p', at: [0, 0, 0], pilot: true })], pilot: 'p' }), P = st.byId.p, C = assembleFrame('citadel');
    expect(C.weapons.armR.handling).toBe('drag');
    run(st, { forward: 1, boost: 1 }, 120);
    const sp0 = P.speed;
    run(st, { forward: 1, boost: 1, fire: 1 }, 90);
    expect(P.speed).toBeLessThan(sp0 * (C.weapons.armR.drag + 0.05));
  });

  it('an ace fights by its phase: a rush tells its lunge before it strikes; cornered, it wakes its reserve and steadies', () => {
    const V = ACES.vermilion, P1 = V.phases[1];
    const ace = { ...frameEntity(V.build, { id: 'ace', at: [70, 0, 0], heading: Math.PI, team: 'foes', mind: { range: V.phases[0].range, phases: V.phases } }), ace: { id: 'vermilion', name: V.name } };
    const res = frameEntity('raptor', { id: 'reserve-1', at: [200, 0, 0], team: 'foes', mind: {} });
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), ace, { ...res, dormant: true }], pilot: 'p' });
    const A = st.byId.ace, R = st.byId['reserve-1'];
    expect(A.ace).toEqual({ id: 'vermilion', name: V.name });   // (its name kept on the body: the HUD's bar reads it)
    run(st, {}, 30);
    expect(A.acePhase).toBe(0);
    // (wounded past its first threshold: the rush; its lunge comes only after its tell)
    A.body.hp = A.body.hpMax * (P1.below - 0.05);
    let told = -1, struck = -1;
    for (let i = 0; i < 60 * 8 && struck < 0; i++) {
      run(st, {}, 1);
      if (told < 0 && A.tell) told = i;
      if (A.lunge && struck < 0) struck = i;
    }
    expect(A.acePhase).toBe(1);
    expect(told).toBeGreaterThanOrEqual(0);
    expect(struck - told).toBeGreaterThanOrEqual(Math.round(P1.tell / DT) - 1);
    expect(R.dormant).toBe(true);
    // (cornered: its reserve woken, its bar steadier)
    const regen = A.poiseRegen;
    A.body.hp = A.body.hpMax * 0.2;
    run(st, {}, 2);
    expect(A.acePhase).toBe(2);
    expect(R.dormant).toBe(false);
    expect(A.poiseRegen).toBeCloseTo(regen * V.phases[2].regen, 5);
  });

  it('a flier with a floor weaves in on a frame on its feet but never comes under its floor over the land', () => {
    const gnat = { id: 'g', team: 'foes', rule: { type: 'ai', space: true, speed: 30, turn: 3, standoff: 40, floor: 10, sightRange: 400 }, body: { type: 'box', size: [2, 2, 1], hittable: true, hp: 100, radius: 2 }, transform: { pos: [120, 0, 40], heading: Math.PI, pitch: 0 } };
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), gnat], pilot: 'p' }), G = st.byId.g;
    let low = 99;
    for (let i = 0; i < 300; i++) { run(st, {}, 1); low = Math.min(low, G.transform.pos[2]); }
    expect(Math.hypot(G.transform.pos[0], G.transform.pos[1])).toBeLessThan(100);
    expect(low).toBeGreaterThanOrEqual(10 - 1e-6);
  });

  it('a launcher\'s homing missiles chip a frame\'s bar by their impact, not break it outright', () => {
    const hammer = { id: 'h', team: 'foes', rule: { type: 'ai', space: true, speed: 0, turn: 2, standoff: 400, sightRange: 700, missiles: { count: 4, lockTime: 0.3, cone: 60, range: 600, speed: 120, turn: 2, damage: 300, splash: 9, prox: 4, cooldown: 3, impact: 0.12 } }, body: { type: 'box', size: [4, 8, 3], hittable: true, hp: 3000, radius: 5 }, transform: { pos: [200, 0, 2], heading: Math.PI, pitch: 0 } };
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), hammer], pilot: 'p' }), P = st.byId.p;
    const hp0 = P.body.hp;
    let n = 0;
    while (P.body.hp === hp0 && n++ < 60 * 8) run(st, {}, 1);
    expect(P.body.hp).toBeLessThan(hp0);
    run(st, {}, 2);
    expect(P.stagger ?? 0).toBe(0);
    expect(P.poise).toBeLessThan(P.poiseMax);
  });

  it('a shield-bearer\'s front eats rounds; a kick knocks the shield aside and staggers it; it is raised again', () => {
    const bastion = { id: 'b', team: 'foes', rule: { type: 'ai', space: true, speed: 0, turn: 2, standoff: 150, sightRange: 400, shieldRaise: 7 }, body: { type: 'box', size: [6, 6, 8], hittable: true, hp: 5000, hpMax: 5000, poise: 99, radius: 6, aimH: 4, shield: { hp: 4000, arc: 120 } }, transform: { pos: [70, 0, 0], heading: Math.PI, pitch: 0 } };
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), bastion], pilot: 'p', ai: 'off' }), B = st.byId.b, P = st.byId.p;
    run(st, {}, 60);
    expect(P.locked).toBe(true);
    // (the carbine into its front: the shield drains, its armour untouched)
    run(st, { fire: 1 }, 90); run(st, {}, 30);
    expect(B.shieldHp).toBeLessThan(B.shieldMax);
    expect(B.body.hp).toBe(5000);
    // (the kick: the shield knocked aside, the bearer staggered)
    run(st, { kick: 1 }, 1);
    let n = 0;
    while (!P.lastHit && n++ < 60) run(st, {}, 1);
    expect(B.shieldBroken).toBe(true);
    expect(B.staggerT != null || B.reactClip === 'stagger').toBe(true);
    expect(B.body.hp).toBeLessThan(5000);
    // (and raised again, whole)
    run(st, {}, Math.round(7 / DT) + 5);
    expect(B.shieldBroken).toBe(false);
    expect(B.shieldHp).toBe(B.shieldMax);
  });

  it('a flier flies by its flight: a strafe dives low beside the pilot and pulls out; a perch holds high; a circuit circles and hangs', () => {
    const flier = (id, flight, at) => ({ id, team: 'foes', rule: { type: 'ai', space: true, speed: 0, turn: 2, standoff: 0, sightRange: 900, flight }, body: { type: 'box', size: [3, 3, 1], hittable: true, hp: 1000, hpMax: 1000, radius: 3 }, transform: { pos: at, heading: Math.PI, pitch: 0 } });
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }),
      flier('w', { mode: 'strafe', speed: 64, alt: 50, low: 14, out: 260, turn: 1.8 }, [300, 0, 50]),
      flier('k', { mode: 'perch', alt: 70, range: 320, speed: 20, every: 9 }, [0, 320, 70]),
      flier('h', { mode: 'circuit', radius: 170, alt: 42, speed: 26, hover: [3.5, 11], turn: 1.2 }, [170, 0, 42])], pilot: 'p', ai: 'off' });
    const W = st.byId.w, K = st.byId.k, H = st.byId.h;
    let wLow = 99, wNear = 999, wOut = false, kLow = 99, hR = [], hung = false;
    for (let i = 0; i < 60 * 14; i++) {
      run(st, {}, 1);
      const [x, y, z] = W.transform.pos, d = Math.hypot(x, y);
      if (d < 60) { wLow = Math.min(wLow, z); wNear = Math.min(wNear, d); }
      if (W.flight.phase === 'out' && wNear < 60) wOut = true;
      kLow = Math.min(kLow, K.transform.pos[2]);
      if (i > 120) hR.push(Math.hypot(H.transform.pos[0], H.transform.pos[1]));
      if (H.hanging) hung = true;
    }
    // (the Wasp came in low beside the frame and was on its way out again)
    expect(wNear).toBeGreaterThan(8);
    expect(wLow).toBeLessThan(30);
    expect(wOut).toBe(true);
    // (the Kite held its height)
    expect(kLow).toBeGreaterThan(55);
    // (the Harrow kept to its circle, and hung to barrage at least once)
    expect(Math.min(...hR)).toBeGreaterThan(120);
    expect(Math.max(...hR)).toBeLessThan(220);
    expect(hung).toBe(true);
  });

  it('an orbit drifts round the pilot at height nose on, its rotors spinning, lower and tighter hurt; it cannot fire straight down', () => {
    const T0 = { id: 't', team: 'foes', rule: { type: 'ai', space: true, speed: 0, turn: 0.9, standoff: 0, sightRange: 900, flight: { mode: 'orbit', radius: 260, alt: 115, speed: 44, turn: 0.7, under: 55, spin: 3.2 } }, body: { type: 'box', size: [3, 3, 1], hittable: true, hp: 1000, hpMax: 1000, radius: 3 }, transform: { pos: [260, 0, 115], heading: Math.PI, pitch: 0 } };
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), T0], pilot: 'p', ai: 'off' });
    const T = st.byId.t, P = st.byId.p, ring = () => Math.hypot(T.transform.pos[0], T.transform.pos[1]);
    const rs = [], phases = new Set();
    run(st, {}, 120);
    const a0 = Math.atan2(T.transform.pos[1], T.transform.pos[0]);
    for (let i = 0; i < 60 * 8; i++) { run(st, {}, 1); rs.push(ring()); phases.add(Math.round(T.gaitPhase * 10)); }
    // (it kept to its ring at its height, going round, never stopping)
    expect(Math.min(...rs)).toBeGreaterThan(220);
    expect(Math.max(...rs)).toBeLessThan(300);
    expect(T.transform.pos[2]).toBeGreaterThan(95);
    expect(Math.atan2(T.transform.pos[1], T.transform.pos[0]) - a0).toBeGreaterThan(0.6);
    // (its rotors turning: the figure's spin clip, its phase running round)
    expect(T.locomotion).toBe('roll');
    expect(phases.size).toBeGreaterThan(5);
    // (hurt, it comes in lower and tighter)
    T.body.hp = 200;
    run(st, {}, 60 * 10);
    expect(ring()).toBeLessThan(200);
    expect(T.transform.pos[2]).toBeLessThan(85);
    // (a pilot right under it: its trigger held; out from under, its guns bear again)
    P.transform.pos = [T.transform.pos[0], T.transform.pos[1], 0]; T.aiFire = 1;
    run(st, {}, 1);
    expect(T.blind).toBe(true);
    expect(T.aiFire).toBe(0);
    P.transform.pos = [0, 0, 0];
    run(st, {}, 1);
    expect(T.blind).toBe(false);
  });

  it('a hit\'s impact chips the stability bar; broken, the frame reels, its keys dead, hit harder, then stands again', () => {
    // (a heavy frame ahead with its mind off: the pilot's bazooka, the left hand, the weapon its stagger is read from)
    const foe = frameEntity('citadel', { id: 'f', at: [140, 0, 0], team: 'foes', mind: {} });
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), foe], pilot: 'p', ai: 'off' }), F = st.byId.f;
    const S = assembleFrame('citadel').stab, bz = A.weapons.armL;
    expect(F.poise).toBeCloseTo(S.max, 5);
    // (aimed until it holds its lock, then one round)
    run(st, {}, 60);
    // (the lowest the bar goes: it comes back as soon as it is hit)
    run(st, { alt: 1 }, 1);
    let low = F.poise;
    for (let i = 0; i < 90; i++) { run(st, {}, 1); low = Math.min(low, F.poise); }
    expect(low).toBeLessThan(S.max - bz.stagger * 0.9);
    expect(F.stagger ?? 0).toBe(0);
    // (broken: the engine arms a stagger on a bar at nothing; the frame takes it as its own reel)
    run(st, {}, Math.round(bz.cooldown / DT));
    F.poise = 0.01; run(st, { alt: 1 }, 1);
    let n = 0;
    while (!(F.stagger > 0) && n++ < 240) run(st, {}, 1);
    expect(F.stagger).toBeGreaterThan(0);
    expect(F.staggerT).toBeNull();
    expect(F.staggers).toBe(1);
    // (reeling: no boost though its keys would; a hit on it lands half as hard again)
    st.aiEnabled = true; run(st, {}, 2);
    expect(F.boosting).toBe(false);
    const hp0 = F.body.hp; F.body.hp -= 100; run(st, {}, 1);
    expect(hp0 - F.body.hp).toBeCloseTo(100 * S.bonus, 0);
    // (the reel runs out, and the frame stands with its bar full: built up again from the top)
    run(st, {}, Math.round(S.stagger / DT) + 2);
    expect(F.stagger).toBe(0);
    expect(F.poise).toBeGreaterThan(F.poiseMax * 0.99);
    expect(F.staggers).toBe(1);
  });

  // NO CHAIN STAGGER (assault-frame/pilot.js PILOT_STEADY, FOE_CLIP; the mind's MIND_BURST): the pilot's bar the deeper,
  // a foe's guns on short magazines fired in bursts, and a reel that ends with the bar full
  it('the pilot\'s frame is the steadier; a foe\'s guns hold short magazines and reload, an ally\'s as built', () => {
    const P = frameEntity(MTS.rhino.build, { id: 'p', at: [0, 0, 0], pilot: true }), F = frameEntity(MTS.rhino.build, { id: 'f', at: [0, 0, 0], mind: {} });
    const W = frameEntity(MTS.rhino.build, { id: 'w', at: [0, 0, 0], mind: { ally: true } }), S = assembleFrame(MTS.rhino.build);
    expect(P.body.poise).toBeCloseTo(F.body.poise * PILOT_STEADY, 1);
    expect(P.body.poiseRegen).toBeCloseTo(F.body.poiseRegen * PILOT_STEADY, 1);
    const g = F.rule.slots.armR, m = F.rule.slots.backR;
    expect(g.fire).toBe('auto');
    expect(g.mag).toBe(Math.round(g.rof * FOE_CLIP.auto));
    expect(g.reload).toBe(S.weapons.armR.reload);
    // (a gun with no reload of its own reloads for the floor; an ally's guns as built)
    expect(S.weapons.backR.reload ?? 0).toBeLessThan(FOE_CLIP.reload);
    expect(m.mag).toBe(FOE_CLIP.shots);
    expect(m.reload).toBe(FOE_CLIP.reload);
    expect(W.rule.slots.armR.mag).toBe(S.weapons.armR.mag);
  });

  it('a foe fires in bursts and runs its clip dry: its gatling is never a stream', () => {
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), frameEntity(MTS.rhino.build, { id: 'f', at: [120, 0, 0], team: 'foes', mind: { range: 120, aggression: 0.4, dodge: 0 } })], pilot: 'p' });
    const F = st.byId.f, G = F.rule.slots.armR;
    let shots = 0, gap = 0, longest = 0, reloaded = false;
    for (let i = 0; i < Math.round(14 / DT); i++) {
      st.byId.p.body.hp = st.byId.p.body.hpMax; st.byId.p.poise = st.byId.p.poiseMax;
      const n0 = (G.st && G.st.shots) || 0;
      run(st, {}, 1);
      const n1 = (G.st && G.st.shots) || 0;
      if (n1 > n0) { shots += n1 - n0; gap = 0; } else longest = Math.max(longest, (gap += DT));
      if (G.st && G.st.rl > 0) reloaded = true;
    }
    expect(shots).toBeGreaterThan(G.mag);
    expect(reloaded).toBe(true);
    // (it lets go between its bursts: never more than its clip's seconds of fire without a break)
    expect(longest).toBeGreaterThan(0.5);
    expect(shots).toBeLessThan(14 * G.rof * 0.6);
  });

  it('a frame out of its reel stands with its bar full: the next round of the fire that broke it chips it, never breaks it', () => {
    const st = world(), P = st.byId.p;
    run(st, {}, 2);
    P.stagger = 0.05; P.poise = 0;
    run(st, {}, 6);
    expect(P.stagger).toBe(0);
    expect(P.poise).toBeGreaterThan(P.poiseMax * 0.99);
  });

  it('the bar builds under fire: it comes back only once the frame has gone its hold unhit', () => {
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), frameEntity('vanguard', { id: 'f', at: [300, 0, 0], team: 'foes', mind: {} })], pilot: 'p', ai: 'off' }), F = st.byId.f;
    const S = assembleFrame('vanguard').stab;
    run(st, {}, 2);
    // (a hit: the bar taken down; it stays down through the hold, then comes back at its rate. The engine's own regen
    // may take one frame's worth in the tick the hit lands, before the frame sees it: within a hundredth of a bar)
    F.poise = S.max * 0.5;
    run(st, {}, Math.round((S.hold * 0.8) / DT));
    expect(Math.abs(F.poise - S.max * 0.5)).toBeLessThan(0.01);
    run(st, {}, Math.round((S.hold * 0.4 + 0.5) / DT));
    expect(F.poise).toBeGreaterThan(S.max * 0.5 + S.regen * 0.3);
    // (hit again before its hold is out: the clock starts over)
    F.poise = S.max * 0.4; run(st, {}, Math.round((S.hold * 0.6) / DT));
    F.poise -= 0.01; run(st, {}, Math.round((S.hold * 0.6) / DT));
    expect(Math.abs(F.poise - (S.max * 0.4 - 0.01))).toBeLessThan(0.02);
  });

  it('broken, a frame stands still for its reel: braked where it broke, its keys and its guns dead, its mind no dodge', () => {
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), frameEntity('vanguard', { id: 'f', at: [200, 0, 0], team: 'foes', mind: {} })], pilot: 'p' }), F = st.byId.f;
    const S = assembleFrame('vanguard').stab;
    expect(S.stagger).toBe(2);
    run(st, {}, 30);
    // (broken at a skate: its way checked to nothing within a third of a second, and held there)
    F.v = [40, 25, 0]; F.stagger = S.stagger;
    run(st, {}, 20);
    const at = F.transform.pos.slice(), rounds = (st.projectiles || []).filter((q) => q.from === 'f' || q.owner === 'f').length;
    expect(Math.hypot(F.v[0], F.v[1])).toBeLessThan(2.5);
    run(st, {}, Math.round((S.stagger - 0.5) / DT));
    expect(Math.hypot(F.transform.pos[0] - at[0], F.transform.pos[1] - at[1])).toBeLessThan(3);
    expect((st.projectiles || []).filter((q) => q.from === 'f' || q.owner === 'f').length).toBe(rounds);
    expect(F.moving).toBe(false);
    // (the reel out: it takes its keys up again)
    run(st, {}, 30);
    expect(F.stagger).toBe(0);
  });


  it('under a roof is stopped by the works\' walls, walks under a deck, and looks for its ground from a step, not the sky', () => {
    const wall = { min: [30, -50, -1], max: [40, 50, 60] }, deck = { min: [-200, -50, 14], max: [-20, 50, 16] };
    const indoor = (colliders) => E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true, probe: 3, collide: { radius: 4, height: 9, step: 2 } })], pilot: 'p', colliders });
    // (the wall: a frame boosting at it stops a body's radius short of it)
    const st = indoor([wall]);
    run(st, { forward: 1, boost: 1 }, 300);
    expect(st.byId.p.transform.pos[0]).toBeLessThan(30 - 3.9);
    // (a frame that names no body to stop passes, as it always did)
    const free = run(E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true })], pilot: 'p', colliders: [wall] }), { forward: 1, boost: 1 }, 300);
    expect(free.byId.p.transform.pos[0]).toBeGreaterThan(45);
    // (the deck 14 m up: walked under, its probe a step over its feet never finding the deck over its head)
    const roofed = { ground: ([x, y, z]) => (x > -200 && x < -20 && z >= 16 ? 16 : 0) }, under = indoor([deck]);
    under.byId.p.transform.heading = Math.PI;
    for (let i = 0; i < 240; i++) E.stepWorld(under, { forward: 1 }, DT, roofed);
    expect(under.byId.p.transform.pos[0]).toBeLessThan(-30);
    expect(under.byId.p.transform.pos[2]).toBeLessThan(1);
  });
});

it('reports propulsion draw separately from the EN balance and lifetime of the impulse',()=>{
  const w=world(), p=w.byId.p;
  run(w,{boost:1,forward:1},1);
  expect(p.driveBurn.rate).toBe(p.rule.en.cost.boost);
  expect(p.driveBurn.x).toBeCloseTo(1);
  const before=p.en;
  run(w,{qb:1,strafe:1},1);
  expect(before-p.en).toBeCloseTo(p.rule.en.cost.qb);
  expect(p.driveBurn.rate*p.rule.move.qbTime).toBeCloseTo(p.rule.en.cost.qb);
  expect(p.driveBurn.y).toBeCloseTo(-1);
});

import { fitSurveyKit } from '../../assault-frame/survey-kit.js';

describe('survey cutter', () => {
  it('shares both shoulders, vents once and requires release after a trip', () => {
    const st = world(), p = st.byId.p;
    fitSurveyKit(p.rule);
    expect(p.rule.slots.backL).toBeUndefined();
    run(st, { backL: 1, backR: 1 }, 120);
    const s = p.rule.slots.backR.st;
    expect(s.heat).toBeCloseTo(.5);
    expect(s.beam).toBeTruthy();
    run(st, { backR: 1 }, 120);
    expect(s.trip).toBe(true);
    run(st, { backL: 1 }, 181);
    expect(s).toMatchObject({ trip: false, release: true, beam: null, heat: 0 });
    run(st, {}, 1);
    run(st, { backL: 1 }, 1);
    expect(s.beam).toBeTruthy();
    run(st, { backL: 1, held: true }, 5);
    expect(s.heat).toBe(0);
  });
  it('keeps custom racks and applies damage proportional to burn time', () => {
    const foe = { ...frameEntity('raptor', { id: 'f', at: [60, 0, 0], team: 'foes' }), rule: { type: 'none' } };
    const st = world([foe]), p = st.byId.p, f = st.byId.f;
    const custom = { slots: { ...p.rule.slots, backL: {id: 'pc-arc'} } };
    fitSurveyKit(custom);
    expect(custom.slots.backL.id).toBe('pc-arc');
    fitSurveyKit(p.rule);
    const hp = f.body.hp;
    const aim = [-20, 0, f.body.aimH ?? 2, 1, 0, 0];
    run(st, { backR: 1, aim }, 30);
    expect(hp - f.body.hp).toBeCloseTo(475);
  });
});
