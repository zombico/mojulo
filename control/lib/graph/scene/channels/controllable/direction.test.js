import { it, expect } from 'vitest';
import { stagedFrame } from './direction.js';
import { composeLive } from '../../../worlds/controllable/compose.js';
import { frameEntity } from '../../../assault-frame/pilot.js';

it('renders a moving ally as a powered skate without charging fuel or changing the route', () => {
  const actor = { rule: { type: 'frame', mind: { ally: true } }, en: 99, moving: true, route: { speed: 34 }, transform: { heading: Math.PI / 2 } };
  const pose = stagedFrame(actor, true);
  expect(pose.driveBurn.y).toBeCloseTo(1);
  expect(pose.thrust).toBeCloseTo(.96);
  expect(actor.driveBurn).toBeUndefined();
  expect(stagedFrame(actor, false)).toBe(actor);
  expect(stagedFrame({ ...actor, moving: false }, true).boosting).toBeUndefined();
});

it('holds enemy actions during scripted movement and restores the combat loop', () => {
  const api = composeLive();
  const world = api.createWorld({ entities: [
    frameEntity('vanguard', { id: 'pilot', pilot: true, at: [0, 0, 0] }),
    frameEntity('raptor', { id: 'foe', team: 'foes', at: [50, 0, 0], mind: { range: 140 } }),
  ], pilot: 'pilot' });
  const foe = world.byId.foe;
  world.cinematic = true;
  foe.frInput = { armR: 1 };
  foe.aiFire = 1;
  api.castOps(world, [{ op: 'walk', who: 'foe', points: [[60, 0]], speed: 4 }]);
  const tick = () => api.stepWorld(world, {}, 1 / 30, { ground: () => 0 });
  tick();
  expect(foe.transform.pos[0]).toBeGreaterThan(50);
  expect(foe.aiFire).toBe(0);
  expect(foe.frInput).toEqual({});
  expect(world.projectiles).toHaveLength(0);
  api.castOps(world, [{ op: 'stop', who: 'foe' }]);
  world.cinematic = false;
  tick();
  expect(foe.frTime).toBeGreaterThan(0);
});
