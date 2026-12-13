import { traversalKeys } from '../playscape/player.js';
import { expect, it } from 'vitest';
import { composeLive } from '../worlds/controllable/compose.js';
import { infiltrationRoom } from './infiltration-room.js';

const CW = composeLive();
function trial(movement = 'stealth-operative', hz = 60) {
  const { manifest } = infiltrationRoom({ feel: 'steel-serpents' }, { refs: { hero: 'coral' }, movement });
  const e = manifest.entities.find(e => e.id === 'hero');
  e.transform = { pos: [0, 0, 0], heading: 0 };
  const w = CW.createWorld({ entities: [e], camera: { rule: 'follow', target: 'hero' } });
  w.pilotId = 'hero';
  const p = w.byId.hero;
  const run = (n, input = {}) => {
    for (let i = 0; i < n; i++) {
      w.camera.camYaw = 0;
      CW.stepWorld(w, input, 1 / hz, { ground: () => 0 });
    }
  };
  run(3);
  return { run, p, clips: manifest.figures.hero.clips };
}

it('uses the fitted sprint only for the opted-in actor', () => {
  const base = trial(null), current = trial();
  expect(base.p.rule.speed).toBe(5.8);
  expect(base.clips.forward).toBe('Jog_Fwd_Loop');
  expect(current.clips.forward).toBe('sprint');
  expect(current.p.rule.gaitFit).toBeTruthy();
  expect(current.p.rule.speed).toBe(4.6);
  expect(() => trial('invalid')).toThrow(/movement profile/);
});

it.each([30, 60, 120])('brakes close to the release point and steps into a reversal at %i Hz', hz => {
  const { run, p } = trial('stealth-operative', hz);
  run(hz, { forward: 1 });
  const x = p.transform.pos[0];
  run(hz / 2);
  expect(p.transform.pos[0] - x).toBeLessThan(0.55);
  expect(p.gaitBlend).toBe(0.18);
  run(hz / 10, { forward: -1 });
  expect(p.locomotion).toBe('turn');
  expect(p.gaitBlend).toBe(0.22);
});

it('uses distance for low steps and eases onto and off the floor without delaying headroom', () => {
  const { run, p } = trial();
  run(1, { crouch: true });
  run(20);
  expect(p.gaitBlend).toBe(0.24);
  run(60, { forward: 1 });
  expect(p.gaitPhase * 0.88).toBeCloseTo(p.transform.pos[0], 3);
  run(30, { crouch: true });
  expect(p.rule.collideHeight).toBe(0.45);
  expect(p.tumble.angle).toBeGreaterThan(0);
  expect(p.tumble.angle).toBeLessThan(Math.PI / 2);
  expect(p.rule.walkSpeed).toBeLessThanOrEqual(0.75);
  run(40);
  expect(p.tumble.angle).toBeCloseTo(Math.PI / 2);
  run(1, { crouch: true });
  run(12);
  expect(p.tumble.angle).toBeGreaterThan(0);
  expect(p.tumble.angle).toBeLessThan(Math.PI / 2);
  run(25);
  expect(p.tumble).toBeNull();
  expect(p.rule.walkSpeed).toBe(1.3);
});

it('fits both climb entrances to the wrist track and ends before the cyclic reach', () => {
  const grip = [1.98, 1.99, 1.53, 1.36, 0.56];
  for (const height of [1.18, 1.85, 1.96, 2.15]) {
    let previous = 0;
    for (let i = 0; i <= 60; i++) {
      const { pos, phase } = CW.mantlePose([0,0,0], [0,0], [1,0,height], i/60, 5/6, grip);
      expect(pos[2]).toBeGreaterThanOrEqual(previous - 1e-6);
      expect(phase).toBeLessThanOrEqual(5/6);
      if (i === 0) expect(pos[2]).toBe(0);
      if (i === 60) expect(pos[2]).toBeCloseTo(height);
      previous = pos[2];
    }
  }
});

it('leaves a crouching operative behind low cover but vaults it on a run', () => {
  function approach(low) {
    const { manifest } = infiltrationRoom({ feel: 'steel-serpents' }, { refs: { hero: 'coral' },
      movement: 'stealth-operative', vault: 'speedVault', climb: 'climbUp' });
    const e = manifest.entities.find(e => e.id === 'hero');
    e.transform = { pos: [0,0,0], heading: 0 };
    const w = CW.createWorld({ entities: [e], colliders: [{ min: [3,-2,0], max: [3.55,2,0.95] }],
      camera: { rule: 'follow', target: 'hero' } });
    w.pilotId = 'hero';
    const phases = [];
    for (let n=0; n<180; n++) {
      w.camera.camYaw = 0;
      CW.stepWorld(w, { forward: n>10 ? 1 : 0, crouch: low && n===4 }, 1/60, { ground: () => 0 });
      if (w.byId.hero.locomotion === 'vault') phases.push(w.byId.hero.gaitPhase);
    }
    return { phases, x: w.byId.hero.transform.pos[0] };
  }
  const low = approach(true), run = approach(false);
  expect(low.phases).toHaveLength(0);
  expect(low.x).toBeLessThan(3);
  expect(run.x).toBeGreaterThan(4);
  expect(run.phases.length).toBeGreaterThan(20);
  expect(run.phases.at(-1)).toBeCloseTo(0.92);
});

it('retains the authored grips without changing other copies of the source clips', () => {
  const c = { k: 12, b: Array.from({ length: 12*14 }, (_,i) => i) };
  const figure = { bones: [{id:'handL'}, {id:'handR'}], clips: { shimmy: c, mantle: c } };
  const rule = { ledge: { planted: true }, freeRun: { mantleEnd: 5/6 } };
  traversalKeys(figure, rule);
  expect(figure.clips.shimmy.k).toBe(2);
  expect(figure.clips.shimmy.b[14]).toBe(6*14);
  expect(figure.clips.mantle.k).toBe(6);
  expect(rule.freeRun.grip).toHaveLength(5);
  expect(c.k).toBe(12);
});
