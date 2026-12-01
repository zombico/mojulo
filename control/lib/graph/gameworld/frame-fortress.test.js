import { describe, it, expect } from 'vitest';
import { readOperation, operationCast, operationMechanics, FORTRESS } from './frame-goal.js';
import { FORTRESS_GUNS, FORTRESS_CELLS } from '../groundforce/index.js';
import { composeLive } from '../worlds/controllable/compose.js';
import { frameEntity } from '../assault-frame/pilot.js';

// THE FORTRESS (frame-goal.js `fortress`): a mobile refinery parked on the field, harmless to look at; with the task it
// wakes with it goes into fortress mode, its shell, its guns and its power cells coming up, each part a task's to down.
const ends = { spawn: [0, -300, 0], heading: Math.PI / 2, ground: () => 5, frame: { half: 600, centre: [0, 0] } };
const op = (fortress = {}, tasks) => readOperation({
  groups: [{ id: 'pickets', kind: 'gnat', count: 2, at: [0, 0.3] }],
  fortress: { id: 'refinery', at: [0, 0.5], wakes: 2, ...fortress },
  tasks: tasks ?? [{ down: ['pickets'] }, { act: 'scene-end:fortress' }, { down: ['refinery-guns'] }, { down: ['refinery-cells'] }, { hold: 20 }],
});

describe('a fortress', () => {
  it('reads as two part groups, its guns and its cells, coming with the task it wakes with; anything else is said', () => {
    const O = op();
    expect(O.fortress).toMatchObject({ id: 'refinery', name: 'Mobile refinery', guns: FORTRESS_GUNS.length, cells: FORTRESS_CELLS.length, wakes: 2 });
    const G = Object.fromEntries(O.groups.map((g) => [g.id, g]));
    expect(G['refinery-guns']).toMatchObject({ kind: 'fortress-gun', count: FORTRESS_GUNS.length, comes: 2 });
    expect(G['refinery-cells']).toMatchObject({ kind: 'fortress-cell', count: FORTRESS_CELLS.length, comes: 2 });
    expect(() => op({ wakes: 9 })).toThrow(/wakes/);
    expect(() => op({ guns: 99 })).toThrow(/guns/);
    expect(() => op({ id: 'pickets' })).toThrow(/id/);
    expect(() => op({ legs: 4 })).toThrow(/not part of a fortress/);
  });

  it('stands its hull on the ground, its shell and its parts asleep on it, every part shielded till its task', () => {
    const C = operationCast(op({ guns: 2, cells: 1 }), ends), by = Object.fromEntries(C.entities.map((e) => [e.id, e]));
    const H = by.refinery;
    expect(H.transform.pos[2]).toBe(5);
    expect(H.overfield).toMatchObject({ alt: 0, bob: 0, pods: ['refinery-cell-1'], guns: ['refinery-gun-1', 'refinery-gun-2'], fall: FORTRESS.fall });
    expect(H.body.noLock).toBe(true);
    expect(H.shielded).toBe(true);                        // (taken, never wrecked)
    expect(by['refinery-shell']).toMatchObject({ dormant: true, perch: { on: 'refinery' } });
    for (const id of ['refinery-gun-1', 'refinery-gun-2', 'refinery-cell-1']) expect(by[id]).toMatchObject({ team: 'foes', dormant: true, shielded: true, perch: { on: 'refinery' } });
    // (a gun fires, a cell does not)
    expect(by['refinery-gun-1'].weapon).toBeTruthy();
    expect(by['refinery-cell-1'].weapon).toBeUndefined();
  });

  it('goes into fortress mode with its wake (shell, guns and cells up) and each part group is exposed by its own task', () => {
    const O = op({ guns: 1, cells: 1 }), [M] = operationMechanics(O, ends);
    const on = (i) => (M.tasks[i].then ?? M.tasks[i].ops ?? []).flatMap((x) => (Array.isArray(x?.ops) ? x.ops : [x]));
    const all = JSON.stringify(M.tasks);
    expect(all).toContain('"who":"refinery-shell"');
    const wake = JSON.stringify(M.tasks[1]), guns = JSON.stringify(M.tasks[2]), cells = JSON.stringify(M.tasks[3]);
    for (const id of ['refinery-shell', 'refinery-gun-1', 'refinery-cell-1']) expect(wake).toContain(`"who":"${id}"`);
    expect(guns).toMatch(/"op":"expose","who":"refinery-gun-1"/);
    expect(cells).toMatch(/"op":"expose","who":"refinery-cell-1"/);
    expect(guns).not.toContain('refinery-cell-1');
    void on;
  });

  it('stands whole while its parts sleep, its bar their armour; its cells down once awake, it powers down', () => {
    const E = composeLive(), C = operationCast(op({ guns: 1, cells: 2 }), ends);
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, -300, 5], pilot: true }), ...C.entities], pilot: 'p', ai: 'off' });
    const step = (n) => { for (let i = 0; i < n; i++) E.stepWorld(st, {}, 1 / 30, { ground: () => 5 }); };
    step(10);
    const H = st.byId.refinery;
    expect(H.crippled).toBeFalsy();
    expect(H.body.hp).toBe(H.body.hpMax);
    // (fortress mode: its parts awake; its cells down, it powers down)
    for (const id of ['refinery-gun-1', 'refinery-cell-1', 'refinery-cell-2']) E.castOps(st, [{ op: 'spawn', who: id, fresh: true }]);
    step(2);
    expect(H.crippled).toBeFalsy();
    for (const id of ['refinery-cell-1', 'refinery-cell-2']) { st.byId[id].body.hp = 0; st.byId[id].downed = true; }
    step(2);
    expect(H.crippled).toBe(true);
    // (and powered down it still stands, untouchable: every round skips an invincible body, combat-ranged.js)
    step(30);
    expect(H.invincible).toBe(true);
    expect(H.downed).toBeFalsy();
  });
});
