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
