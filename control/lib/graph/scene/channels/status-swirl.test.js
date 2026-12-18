import { it, expect, vi } from 'vitest';
import * as THREE from '../../../../public/vendor/three/three.core.min.js';
import { readLook } from '../../playscape/elements/elements.js';
import { statusScript } from './status-channel.js';
import { effectRequest } from '../../vfx-shelf/cues.js';

it('routes ascend through power-up and emits only where used', () => {
  expect(effectRequest({ recipe: 'ascend', who: 'hero' }).bindings[1].then.status.look).toBe('power-up');
  expect(readLook('power-up', 'test').swirl.layers).toHaveLength(5);
  expect(statusScript({ l: readLook('glow', 'test') })).not.toContain('__bodySwirls');
  expect(() => readLook({ swirl: 'oops' }, 'test')).toThrow(/swirl/);
});
it.each(['power', 'charge', 'lift'])('attaches %s to moving feet, sustains, fades and releases', (swirl) => {
  const scene = new THREE.Scene();
  const e = {
    id: 'hero',
    transform: { pos: [2, 1, 1] },
    rule: { eye: 1 },
    statuses: { charged: { t0: 0, until: 6 } },
  };
  const world = { time: 0.1, entities: [e], byId: { hero: e } };
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }), beginPath() {}, arc() {}, fill() {} };
  const step = new Function(
    'window',
    'THREE',
    'scene',
    'document',
    'location',
    statusScript({ charged: readLook({ swirl }, 'test') }) + ';return __stepStatus',
  )(
    { __mojCtrl: { world, bodies: {} } },
    THREE,
    scene,
    { createElement: () => ({ getContext: () => ctx }) },
    { search: '' },
  );
  step();
  const g = scene.children.find((x) => x.isGroup),
    first = g.children[0];
  expect(g.children.filter((m) => m.visible)).toHaveLength(1);
  const drop = vi.spyOn(first.material.map, 'dispose');
  e.transform.pos = [7, 2, 4];
  world.time = 5.3;
  step();
  expect(g.position.toArray()).toEqual([7, 2, 3]);
  expect(g.children.some((m) => m.visible)).toBe(true);
  e.gone = true;
  step();
  expect(g.children.some((m) => m.visible)).toBe(false);
  e.gone = false;
  world.time = 5.99;
  step();
  delete e.statuses.charged;
  world.time = 6;
  step();
  expect(first.material.opacity).toBeLessThan(0.05);
  world.time = 7.3;
  step();
  expect(g.parent).toBeNull();
  expect(drop).toHaveBeenCalledTimes(1);
});
