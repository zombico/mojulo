// The foe runtime's laws (foe.js): each own move on the real engine (a pacer turns at its end, at a ledge and at a
// wall; a hopper leaves the ground to travel; a rusher braces, charges and is stunned by a wall; a diver braces,
// dives and climbs back; a lurker lies still till the hero comes near), and the hero body to body with them (a touch
// hits it once, then mercy; a stomp is a blow and a bounce, higher with the jump held; a spiny one hurts the stomper; a
// big one only bounces it). Each foe is resolved from the shelf (lib/graph/foes), its class chosen in code by the
// procedure it runs. A world without a foe steps byte for byte as the engine without the opt-in.
import { describe, it, expect } from 'vitest';
import { composeLive, composeControllable, EMISSION, emissionSource } from './compose.js';
import { FOE_CLASSES } from '../../foes/index.js';
import { MOVES, ATTACKS } from '../../foes/vocab.js';
import { resolveFoe } from '../../foes/resolve.js';
import { controllableChannelScript } from '../../scene/channels/controllable/index.js';

const E = composeLive();
const DT = 1 / 30;
const PERSON = { a: 0.35, c: 0.9, cz: 0.9 };
const STOMP = { low: 0.6, high: 1.8, blow: 20, mercy: 1 };
const classBy = (what, pred) => { const c = Object.values(FOE_CLASSES).find(pred); if (!c) throw new Error(`no class ${what}`); return c; };
const byMove = (m) => classBy(`that ${m}s`, (c) => c.move === m);
const pilot = (pos, extra = {}) => ({ id: 'p', pilotable: true, rule: { type: 'platform', speed: 4, eye: 0, collideRadius: 0.3, collideHeight: 1.7, stomp: STOMP, ...(extra.rule || {}) }, body: { type: 'mesh', hittable: true, hp: 99, egg: PERSON }, transform: { pos, heading: 0 } });
const foe = (id, cls, pos, heading = 0, over = {}) => {
  const f = resolveFoe({ class: cls.id });
  return { id, team: 'foes', rule: { ...f.entity.rule, eye: 0, collideRadius: 0.4, collideHeight: 0.6, ...(over.rule || {}), foe: { ...f.entity.rule.foe, ...(over.foe || {}) } }, ...(f.entity.weapon ? { weapon: f.entity.weapon } : {}), body: { type: 'mesh', hittable: true, hp: f.toll.hp, poise: 2, egg: { a: 0.3, c: 0.3, cz: 0.3 } }, transform: { pos, heading } };
};
const world = (entities, colliders) => E.createWorld({ entities, ...(colliders ? { colliders } : {}) });
const run = (st, n, { ground = () => 0, input = {} } = {}) => { for (let i = 0; i < n; i++) E.stepWorld(st, input, DT, { ground }); return st; };
const FAR = [0, -40, 0];

describe('a foe\'s own moves', () => {
  const PACER = byMove('pace');
  it('a pacer walks its stretch and turns at its end', () => {
    const st = run(world([pilot(FAR), foe('w', PACER, [0, 0, 0], 0, { foe: { stretch: 4 } })]), 1);
    const xs = [];
    for (let i = 0; i < 200; i++) { run(st, 1); xs.push(st.byId.w.transform.pos[0]); }
    // (it turns once within a quarter metre of an end)
    expect(Math.max(...xs)).toBeGreaterThan(1.7);
    expect(Math.min(...xs)).toBeLessThan(-1.7);
    expect(Math.max(...xs)).toBeLessThanOrEqual(2 + 1e-9);
  });
  it('a pacer that FIRES shoots a hero ahead of it, and holds its fire at one behind it', () => {
    const gun = { fireClass: 'lob', lobAngle: 0, projectileSpeed: 7, projectileGravity: 0, projRadius: 0.1, splashRadius: 0, fuse: 3, cooldown: 0.5, damage: 10, eye: 0.3 };
    const shooter = (heading) => ({ ...foe('w', PACER, [0, 0, 0], heading, { foe: { stretch: 4, fire: true } }), weapon: gun });
    // (the hero ahead along the way it walks: rounds fly; behind it: none)
    const ahead = run(world([pilot([8, 0, 0]), shooter(0)]), 60), behind = run(world([pilot([-30, 0, 0]), shooter(0)]), 20);
    expect((ahead.projectiles || []).filter((q) => q.owner === 'w').length + (ahead.byId.w.weapon.shots || 0)).toBeGreaterThan(0);
    expect(behind.byId.w.weapon.shots || 0).toBe(0);
    // (one without `fire` never pulls its trigger on its own move)
    const quiet = run(world([pilot([8, 0, 0]), { ...foe('w', PACER, [0, 0, 0], 0, { foe: { stretch: 4 } }), weapon: gun }]), 60);
    expect(quiet.byId.w.weapon.shots || 0).toBe(0);
  });
  it('a pacer with a ROCK stops, lifts one off its floor and throws it in an arc that comes down where the hero stands', () => {
    const rock = { every: 0.5, lift: 0.6, hold: 0.3, angle: 50, g: 14, size: 0.3, damage: 10 };
    const st = world([pilot([9, 0, 0]), foe('w', PACER, [0, 0, 0], 0, { rule: { collideHeight: 2 }, foe: { stretch: 6, rock } })]);
    let lifted = false, thrown = null;
    for (let i = 0; i < 120 && !thrown; i++) { run(st, 1); const R = st.byId.w.foeRock; if (R && !R.thrown) { lifted = true; expect(st.byId.w.moving).toBe(false); } thrown = (st.projectiles || []).find((q) => q.rock) || null; }
    expect(lifted).toBe(true);
    expect(thrown).toMatchObject({ rock: true, shootable: true, owner: 'w' });
    // (up first, then down: an arc, its lowest point along the way within a metre of the hero)
    expect(thrown.vel[2]).toBeGreaterThan(0);
    let best = Infinity;
    for (let i = 0; i < 120 && st.projectiles.includes(thrown); i++) { run(st, 1); best = Math.min(best, Math.hypot(thrown.pos[0] - 9, thrown.pos[1], thrown.pos[2] - 0.6)); }
    expect(best).toBeLessThan(1);
  });
  it('a FIRE BREATH: the throw\'s wind-up, its tell rising, then a volley of fire rounds from its mouth, apart, each at the hero', () => {
    const rock = { fire: true, every: 0.5, lift: 0.6, hold: 0.3, angle: 35, g: 12, size: 0.3, damage: 8, count: 3, gap: 0.4, from: 0.8, color: 0xff8a1a };
    const st = world([pilot([9, 0, 0]), foe('w', PACER, [0, 0, 0], 0, { rule: { collideHeight: 4 }, foe: { stretch: 6, rock } })]);
    const shots = [];
    for (let i = 0; i < 150 && shots.length < 3; i++) {
      run(st, 1);
      for (const q of st.projectiles || []) if (q.owner === 'w' && !shots.some((x) => x.q === q)) shots.push({ q, t: st.time });
    }
    expect(shots).toHaveLength(3);
    // (fire, not a rock: in its colour, from its mouth, never a rock in its hand)
    for (const { q } of shots) { expect(q.rock).toBeUndefined(); expect(q.fxColor).toBe(0xff8a1a); }
    // (a gap between each, to slip through)
    expect(shots[1].t - shots[0].t).toBeCloseTo(rock.gap, 1);
    expect(shots[2].t - shots[1].t).toBeCloseTo(rock.gap, 1);
  });
  it('turns at a ledge before it steps off, and at a wall it cannot pass', () => {
    const ledge = (p) => (p[0] < 1 ? 0 : null);
    const a = world([pilot(FAR), foe('w', PACER, [0, 0, 0], 0, { foe: { stretch: 10 } })]), far = [];
    for (let i = 0; i < 240; i++) { run(a, 1, { ground: ledge }); far.push(a.byId.w.transform.pos[0]); }
    expect(Math.max(...far)).toBeLessThan(1);
    expect(Math.min(...far)).toBeLessThan(-4);
    const xs = []; const b = world([pilot(FAR), foe('w', PACER, [0, 0, 0], 0, { foe: { stretch: 10 } })], [{ min: [1.5, -2, 0], max: [2, 2, 2] }]);
    for (let i = 0; i < 300; i++) { run(b, 1); xs.push(b.byId.w.transform.pos[0]); }
    expect(Math.max(...xs)).toBeLessThan(1.5);
    expect(Math.min(...xs)).toBeLessThan(-4);
  });
  it('a hopper travels only off the ground, an arc above it', () => {
    const H = byMove('hop'), st = world([pilot(FAR), foe('h', H, [0, 0, 0], 0)]);
    let air = 0, still = 0;
    for (let i = 0; i < 90; i++) {
      const x0 = st.byId.h.transform.pos[0]; run(st, 1);
      const z = st.byId.h.transform.pos[2], dx = Math.abs(st.byId.h.transform.pos[0] - x0);
      if (z > 0.05) air++; else if (dx < 1e-9) still++;
    }
    expect(air).toBeGreaterThan(10);
    expect(still).toBeGreaterThan(10);
  });
  it('a rusher braces, charges its line and is stunned by a wall; its charge hurts, its brace does not', () => {
    const R = byMove('rush'), st = world([pilot([0, 6, 0]), foe('r', R, [0, 0, 0], Math.PI / 2)], [{ min: [-3, 12, 0], max: [3, 13, 2] }]);
    const seen = new Set();
    for (let i = 0; i < 120; i++) { run(st, 1); seen.add(st.byId.r.foeRush); }
    expect([...seen]).toEqual(expect.arrayContaining(['brace', 'charge', 'stun']));
    expect(st.byId.p.hits).toBeGreaterThan(0);
    expect(ATTACKS[R.attack.kind].during).toBe('charge');
  });
  it('a diver braces for a hero inside its radius, dives at where it stood, and climbs back to its perch', () => {
    const D = byMove('dive'), st = world([pilot([4, 0, 0]), foe('d', D, [0, 0, 3], 0)]);
    const seen = [];
    for (let i = 0; i < 240; i++) { run(st, 1); if (seen[seen.length - 1] !== st.byId.d.foeDive) seen.push(st.byId.d.foeDive); }
    // (the hero stands inside its radius from the start: it braces on its first frame)
    expect(seen.slice(0, 4)).toEqual(['brace', 'dive', 'climb', 'drift']);
  });
  it('a lurker lies still till the hero comes inside its radius, then the mind has it', () => {
    const L = byMove('lurk'), r = MOVES.lurk.own.lurk.radius, st = world([pilot([r + 3, 0, 0]), foe('l', L, [0, 0, 0], 0)]);
    run(st, 60);
    expect(st.byId.l.transform.pos).toEqual([0, 0, 0]);
    expect(st.byId.l.foeAwake).toBeFalsy();
    st.byId.p.transform.pos = [r - 1, 0, 0];
    run(st, 30);
    expect(st.byId.l.foeAwake).toBe(true);
    expect(st.byId.l.transform.pos[0]).toBeGreaterThan(0);
  });
  it('a patrol walks its round unseen; a hero in its sight is the mind\'s, one behind a wall is not; calm, it walks again', () => {
    const P = byMove('patrol'), sight = resolveFoe({ class: P.id }).entity.rule.sightRange;
    // (out of its range, whichever way it turns: it walks its round)
    const st = world([pilot([0, -sight * 2, 0]), foe('g', P, [0, 0, 0], 0, { foe: { stretch: 6 } })]);
    const xs = [];
    for (let i = 0; i < 120; i++) { run(st, 1); xs.push(st.byId.g.transform.pos[0]); }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2);
    expect(st.byId.g.lastSeen).toBeFalsy();
    // (ahead of it, in its range: the mind perceives it the same step)
    const seen = world([pilot([sight / 2, 0, 0]), foe('g', P, [0, 0, 0], 0)]);
    run(seen, 2);
    expect(seen.byId.g.lastSeen?.id).toBe('p');
    // (the same hero behind a wall: unseen, and its round goes on)
    const walled = world([pilot([sight / 2, 0, 0]), foe('g', P, [0, 0, 0], 0, { foe: { stretch: 2 } })], [{ min: [1.5, -3, 0], max: [2, 3, 3] }]);
    run(walled, 60);
    expect(walled.byId.g.lastSeen).toBeFalsy();
    // (seen, then the hero gone far behind it: once calm, it walks its round again)
    seen.byId.p.transform.pos = [-sight * 2, 0, 0];
    const calm = MOVES.patrol.own.patrol.calm;
    run(seen, Math.ceil((calm + 1) / DT));
    const x0 = seen.byId.g.transform.pos[0]; run(seen, 30);
    expect(seen.byId.g.transform.pos[0]).not.toBeCloseTo(x0, 3);
  });
});

describe('a sentry\'s look and reach', () => {
  const P = byMove('patrol');
  it('with `look`, a patrol stands at each end and turns all the way round, one way, then walks back; without, it turns on the spot', () => {
    const own = MOVES.patrol.own.patrol;
    const st = world([pilot(FAR), foe('g', P, [0, 0, 0], 0, { foe: { ends: [[0, 0, 0], [3, 0, 0]], patrol: { ...own, look: { secs: 1 } } } })]);
    let turned = 0, prev = 0, held = 0, back = false;
    for (let i = 0; i < 300; i++) {
      run(st, 1); const g = st.byId.g, h = g.transform.heading;
      if (g.foeLook) { held++; turned += Math.atan2(Math.sin(h - prev), Math.cos(h - prev)); expect(Math.min(Math.abs(g.transform.pos[0]), Math.abs(g.transform.pos[0] - 3))).toBeLessThan(0.3); }   // (at an end, either)
      else if (held && g.transform.pos[0] < 2.5) back = true;
      prev = h;
    }
    expect(held).toBeGreaterThan(0.8 / DT);
    expect(Math.abs(turned)).toBeGreaterThan(2.6 * Math.PI);                 // (all the way round and on, ~540° an end)
    expect(back).toBe(true);
    // (without it: never stands to look)
    const plain = world([pilot(FAR), foe('g', P, [0, 0, 0], 0, { foe: { ends: [[0, 0, 0], [3, 0, 0]] } })]);
    for (let i = 0; i < 300; i++) { run(plain, 1); expect(plain.byId.g.foeLook).toBeFalsy(); }
  });
  it('with `near`, a body at its side within reach is seen, one square behind it is not, while it walks', () => {
    const narrow = { rule: { sightCone: 0.4, near: { r: 3, back: 100 } }, foe: { ends: [[0, 0, 0], [20, 0, 0]] } };
    const side = world([pilot([1, 2, 0]), foe('g', P, [0, 0, 0], 0, narrow)]); run(side, 2);
    expect(side.byId.g.lastSeen?.id).toBe('p');
    const behind = world([pilot([-2, 0, 0]), foe('g', P, [0, 0, 0], 0, narrow)]); run(behind, 2);
    expect(behind.byId.g.lastSeen).toBeFalsy();
    const without = world([pilot([1, 2, 0]), foe('g', P, [0, 0, 0], 0, { ...narrow, rule: { sightCone: 0.4 } })]); run(without, 2);
    expect(without.byId.g.lastSeen).toBeFalsy();
  });
});

describe('body to body', () => {
  const TOUCH = classBy('that hurts by touch', (c) => ATTACKS[c.attack.kind].verb === 'contact' && !ATTACKS[c.attack.kind].during && c.stomp === 'blow');
  const still = { foe: { move: 'hold' } };
  it('a touch hits the hero once, knocks it off, and spares it for its mercy', () => {
    const st = world([pilot([0, 0, 0]), foe('t', TOUCH, [0.3, 0, 0], Math.PI, still)]);
    run(st, 1);
    expect(st.byId.p.hits).toBe(1);
    expect(st.byId.p.transform.pos[0]).toBeLessThan(0);
    st.byId.p.transform.pos = [0, 0, 0]; run(st, Math.floor(STOMP.mercy / DT) - 2);
    expect(st.byId.p.hits).toBe(1);
  });
  it('a touch knocks the hero back as far as its own stomp says (`knock`), and lifts it by its `hop`', () => {
    const knockBy = (k) => { const st = world([pilot([0, 0, 0], k ? { rule: { stomp: { ...STOMP, ...k } } } : {}), foe('t', TOUCH, [0.3, 0, 0], Math.PI, still)]); run(st, 1); return st.byId.p; };
    const near = knockBy(null), far = knockBy({ knock: 1.1, hop: 4.5 });
    expect(far.transform.pos[0]).toBeLessThan(near.transform.pos[0] - 0.3);
    expect(far.vel[2]).toBeGreaterThan(near.vel[2]);
  });
  it('a touch takes its hurt off a body with its own hp, downing it at none; without a hurt, the hp stays', () => {
    const hurtBy = (hurt) => { const st = world([pilot([0, 0, 0], { rule: { stomp: { ...STOMP, ...(hurt ? { hurt } : {}) } } }), foe('t', TOUCH, [0.3, 0, 0], Math.PI, still)]); run(st, 1); return st.byId.p; };
    expect(hurtBy(30).body.hp).toBe(69);
    expect(hurtBy(30).hits).toBe(1);
    expect(hurtBy(120)).toMatchObject({ downed: true, body: { hp: 0 } });
    expect(hurtBy(null).body.hp).toBe(99);
  });
  const fall = (cls, held) => {
    const st = world([pilot([0, 0, 1.0]), foe('t', cls, [0, 0, 0], 0, still)]);
    st.byId.p.vel = [0, 0, -4]; st.byId.p.grounded = false;
    // falls till it meets the head (or the ground): the frame it does, it bounces or is hurt
    for (let i = 0; i < 20 && !(st.byId.p.vel[2] > 0); i++) run(st, 1, { input: held ? { jumpHeld: 1 } : {} });
    return st;
  };
  it('falling onto its head is a blow and a bounce, higher with the jump held', () => {
    const lo = fall(TOUCH, false), hi = fall(TOUCH, true);
    expect(lo.byId.t.hits).toBe(1);
    expect(lo.byId.t.body.hp).toBe(resolveFoe({ class: TOUCH.id }).toll.hp - STOMP.blow);
    expect(lo.byId.p.hits).toBe(0);
    expect(lo.byId.p.vel[2]).toBeGreaterThan(0);
    expect(hi.byId.p.vel[2]).toBeGreaterThan(lo.byId.p.vel[2]);
  });
  it('a short foe is touched by a hero standing on its ground, and stomped by one landing on it', () => {
    // (a foe a quarter of a metre tall: a hero beside it on the same ground has its feet below its top, never on it)
    const short = { ...still, rule: { collideHeight: 0.24 } };
    const st = world([pilot([0, 0, 0]), foe('t', TOUCH, [0.3, 0, 0], Math.PI, short)]);
    st.byId.p.vel = [0, 0, 0];
    run(st, 1);
    expect(st.byId.p.hits).toBe(1);
    expect(st.byId.t.hits || 0).toBe(0);
    const fell = world([pilot([0, 0, 0.6]), foe('t', TOUCH, [0, 0, 0], 0, short)]);
    fell.byId.p.vel = [0, 0, -4]; fell.byId.p.grounded = false;
    for (let i = 0; i < 20 && !(fell.byId.p.vel[2] > 0); i++) run(fell, 1);
    expect(fell.byId.t.hits).toBe(1);
    expect(fell.byId.p.hits || 0).toBe(0);
  });
  it('a spiny one hurts the stomper; a big one only bounces it', () => {
    const spiny = classBy('that hurts a stomper', (c) => c.stomp === 'hurts'), big = classBy('that only bounces', (c) => c.stomp === 'bounce');
    const s = fall(spiny, false), b = fall(big, false);
    expect(s.byId.p.hits).toBe(1);
    expect(s.byId.t.hits).toBe(0);
    expect(b.byId.p.hits).toBe(0);
    expect(b.byId.t.hits).toBe(0);
    expect(b.byId.p.vel[2]).toBeGreaterThan(0);
  });
});

describe('the opt-in', () => {
  it('a world without a foe steps byte for byte as the engine without it', () => {
    const plain = composeControllable(EMISSION), spec = { entities: [pilot([0, 0, 0]), { id: 'm', team: 'foes', rule: { type: 'ai', speed: 3, mind: { motivation: 'hunt', aggressiveness: 'bold' }, standoff: 0.5 }, body: { type: 'mesh', hittable: true, hp: 20, egg: PERSON }, transform: { pos: [6, 0, 0], heading: 0 } }] };
    const a = E.createWorld(spec), b = plain.createWorld(spec);
    for (let i = 0; i < 90; i++) { E.stepWorld(a, { forward: 1 }, DT, { ground: () => 0 }); plain.stepWorld(b, { forward: 1 }, DT, { ground: () => 0 }); }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('is emitted only into a page that asks for it', () => {
    expect(emissionSource()).not.toContain('buildFoe');
    expect(emissionSource({ foe: true })).toContain('buildFoe');
  });
  it('a page splices the foe hp bar only when a body asks for it', () => {
    const plain = [pilot([0, 0, 0]), { id: 'm', team: 'foes', rule: { type: 'static' }, body: { type: 'mesh', hittable: true, hp: 20 }, transform: { pos: [3, 0, 0] } }];
    const asks = [plain[0], { ...plain[1], body: { ...plain[1].body, hpBar: 'target' } }];
    expect(controllableChannelScript(plain, null, {})).not.toContain('__foeTarget');
    expect(controllableChannelScript(asks, null, {})).toContain('__foeTarget');
  });
});
