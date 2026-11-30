// THE PATROL SHIP over a frame's field (frame-goal.js SHIP): read into two groups of its own, its pods and its guns;
// lowered to a hull hanging over the field with its parts riding on it (rules-frame.js frame-ship, frame-perch), its
// guns shielded until the task that downs them begins, then rebuilt unless all are down together; its pods all down,
// it sinks, listing; its bar the sum of its parts'; the pilot's lock never takes the hull.
import { describe, expect, it } from 'vitest';
import { composeLive } from '../worlds/controllable/compose.js';
import { frameEntity } from '../assault-frame/pilot.js';
import { readOperation, operationCast, operationMechanics, SHIP, OPERATION } from './frame-goal.js';
import { PATROL_PODS } from '../groundforce/index.js';

const E = composeLive();
const DT = 1 / 30;
const flat = { ground: () => 0 };
const ends = { spawn: [0, 0, 0], heading: Math.PI / 2, ground: () => 0, frame: { half: 500, centre: [0, 0], gravity: 2.47 } };
const OP = { ship: { id: 'patrol', at: [0, 0.4], guns: 4, comes: 2 }, groups: [{ id: 'w', kind: 'gnat', at: [0.5, 0.5] }], tasks: [{ down: ['w'] }, { down: ['patrol-pods'] }, { down: ['patrol-guns'] }] };

describe('the patrol ship', () => {
  it('reads into its two groups and lowers its steps: the hull comes with its task, the guns exposed and rebuilt by theirs', () => {
    const op = readOperation(OP);
    expect(op.groups.map((g) => g.id)).toEqual(['w', 'patrol-pods', 'patrol-guns']);
    expect(op.groups[1]).toMatchObject({ kind: 'patrol-pod', count: PATROL_PODS.length, comes: 2 });
    const [obj] = operationMechanics(op, ends);
    expect(obj.tasks[1].ops).toEqual(expect.arrayContaining([{ op: 'spawn', who: 'patrol', fresh: true }]));
    expect(obj.tasks[2].regen).toBe(SHIP.regen);
    expect(obj.tasks[2].ops.filter((o) => o.op === 'expose').map((o) => o.who)).toEqual(['patrol-gun-1', 'patrol-gun-2', 'patrol-gun-3', 'patrol-gun-4']);
    expect(() => readOperation({ ...OP, ship: { ...OP.ship, guns: 99 } })).toThrow(/guns is 1 to/);
    expect(() => readOperation({ ...OP, ship: { ...OP.ship, id: 'w' } })).toThrow(/not a group's/);
  });

  it('hangs over the field with its parts riding on it; its pods all down, it sinks, listing; its bar is its parts\'', () => {
    const op = readOperation(OP), cast = operationCast(op, ends);
    for (const e of cast.entities) if (e.dormant) delete e.dormant;
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, -300, 0], pilot: true }), ...cast.entities], pilot: 'p', ai: 'off' });
    const H = st.byId.patrol, pod = st.byId['patrol-pod-1'], gun = st.byId['patrol-gun-1'];
    for (let i = 0; i < 30; i++) E.stepWorld(st, {}, DT, flat);
    expect(Math.abs(H.transform.pos[2] - SHIP.alt)).toBeLessThan(SHIP.bob + 0.01);
    const off = (q) => Math.hypot(q.transform.pos[0] - H.transform.pos[0], q.transform.pos[1] - H.transform.pos[1]);
    const o0 = off(pod);
    // (moved: its parts go with it)
    H.transform.pos[0] += 40; E.stepWorld(st, {}, DT, flat);
    expect(off(pod)).toBeCloseTo(o0, 3);
    const max = PATROL_PODS.length * OPERATION.units['patrol-pod'].hp + 4 * OPERATION.units['patrol-gun'].hp;
    expect(H.body.hpMax).toBe(max);
    // (its pods down: it sinks to its sink, listing)
    for (let k = 1; k <= PATROL_PODS.length; k++) { const q = st.byId[`patrol-pod-${k}`]; q.body.hp = 0; q.downed = true; }
    for (let i = 0; i < 30 * (SHIP.fall + 1); i++) E.stepWorld(st, {}, DT, flat);
    expect(H.crippled).toBe(true);
    expect(Math.abs(H.transform.pos[2] - SHIP.alt * SHIP.sink)).toBeLessThan(SHIP.bob + 0.01);
    expect(H.transform.roll).toBeLessThan(0);
    expect(H.body.hp).toBeLessThan(max);
    expect(gun.invincible).toBe(true);
  });

  it("leaves a body's own `ship` alone (a starfighter's systems): only a hull over the field hangs", () => {
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true })], pilot: 'p', ai: 'off' }), P = st.byId.p;
    P.ship = { sh: [5, 5], shMax: 5 };
    for (let i = 0; i < 30; i++) E.stepWorld(st, {}, DT, flat);
    expect(P.transform.pos[2]).toBeLessThan(1);
  });

  it('its guns take no harm until exposed; the pilot\'s lock never takes the hull', () => {
    const op = readOperation(OP), cast = operationCast(op, ends);
    for (const e of cast.entities) if (e.dormant) delete e.dormant;
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, -40, 0], heading: Math.PI / 2, pilot: true }), ...cast.entities], pilot: 'p', ai: 'off' });
    const G = st.byId['patrol-gun-5'] ?? st.byId['patrol-gun-1'];
    for (let i = 0; i < 30 * 4; i++) { E.stepWorld(st, { fire: 1 }, DT, flat); expect(st.byId.p.lockOn).not.toBe('patrol'); }
    expect(G.body.hp).toBe(G.body.hpMax);
    E.castOps(st, [{ op: 'expose', who: G.id }]);
    expect(G.invincible).toBe(false);
  });

  it('roams: a slow loop round where it came, its parts riding with it; its pods down, it settles where it sinks', () => {
    const op = readOperation({ ...OP, ship: { ...OP.ship, roam: 120 } }), cast = operationCast(op, ends);
    expect(() => readOperation({ ...OP, ship: { ...OP.ship, roam: 5 } })).toThrow(/roam is the metres/);
    for (const e of cast.entities) if (e.dormant) delete e.dormant;
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, -300, 0], pilot: true }), ...cast.entities], pilot: 'p', ai: 'off' });
    const H = st.byId.patrol, pod = st.byId['patrol-pod-1'], home = H.transform.pos.slice(0, 2);
    let far = 0, h0 = H.transform.heading;
    for (let i = 0; i < 30 * 20; i++) { E.stepWorld(st, {}, DT, flat); far = Math.max(far, Math.hypot(H.transform.pos[0] - home[0], H.transform.pos[1] - home[1])); }
    expect(far).toBeGreaterThan(60);                                              // (it moves round)
    expect(far).toBeLessThan(120 * 1.15);                                         // (within its loop)
    expect(H.transform.heading).not.toBeCloseTo(h0, 1);                           // (turned along its way)
    expect(Math.hypot(pod.transform.pos[0] - H.transform.pos[0], pod.transform.pos[1] - H.transform.pos[1])).toBeLessThan(60);
    // (its pods down: it slows and settles)
    for (const id of H.overfield.pods) { const q = st.byId[id]; q.body.hp = 0; q.downed = true; }
    for (let i = 0; i < 30 * (SHIP.fall + 1); i++) E.stepWorld(st, {}, DT, flat);
    const at = H.transform.pos.slice(0, 2);
    for (let i = 0; i < 30 * 3; i++) E.stepWorld(st, {}, DT, flat);
    expect(Math.hypot(H.transform.pos[0] - at[0], H.transform.pos[1] - at[1])).toBeLessThan(0.01);
  });

  it('with no task for its guns, its pods are the fight: the last down, it is beaten whole, its guns with it', () => {
    const OP2 = { ...OP, tasks: [{ down: ['w'] }, { down: ['patrol-pods'] }] };
    const op = readOperation(OP2), cast = operationCast(op, ends);
    expect(cast.entities.find((e) => e.id === 'patrol').overfield.whole).toBe(true);
    expect(operationCast(readOperation(OP), ends).entities.find((e) => e.id === 'patrol').overfield.whole).toBeUndefined();
    for (const e of cast.entities) if (e.dormant) delete e.dormant;
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, -300, 0], pilot: true }), ...cast.entities], pilot: 'p', ai: 'off' });
    const H = st.byId.patrol;
    for (let i = 0; i < 5; i++) E.stepWorld(st, {}, DT, flat);
    // (its bar its pods' alone: its guns armoured till then)
    expect(H.body.hpMax).toBe(PATROL_PODS.length * st.byId['patrol-pod-1'].body.hpMax);
    for (const id of H.overfield.pods.slice(0, -1)) { const q = st.byId[id]; q.body.hp = 0; q.downed = true; }
    E.stepWorld(st, {}, DT, flat);
    expect(H.downed).toBeFalsy();
    const last = st.byId[H.overfield.pods.at(-1)]; last.body.hp = 0; last.downed = true;
    E.stepWorld(st, {}, DT, flat);
    expect(H.downed).toBe(true);
    expect(H.overfield.guns.every((id) => st.byId[id].downed)).toBe(true);
  });
});
