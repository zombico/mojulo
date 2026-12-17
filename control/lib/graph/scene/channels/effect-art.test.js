import { it, expect, vi } from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import { readLook } from '../../playscape/elements/elements.js';
import { effectArt, effectPrints } from './effect-art.js';
import { statusScript } from './status-channel.js';
it.each(['ward', 'rise', 'shock', 'burst'])('shares and releases %s', (name) => {
  const look = readLook(name, 'test'),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const x = new Proxy({}, { get: () => () => {} });
  const doc = { createElement: vi.fn(() => ({ getContext: () => x })) };
  const mount = effectPrints(T, scene, camera, effectArt, doc, class {});
  const a = mount(look.print, 7),
    b = mount(look.print, 42);
  expect(doc.createElement).toHaveBeenCalledTimes(1);
  const tex = a.map || scene.children[0].material.map;
  const drop = vi.spyOn(tex, 'dispose');
  if (a.draw) {
    a.draw([3, 2, 1], 0.28, 1, true);
    const m = scene.children[0];
    expect(m.position.toArray()).toEqual([3, 2, 1]);
    const v = m.instanceMatrix.array.slice();
    expect(v.every(Number.isFinite)).toBe(true);
    a.draw([3, 2, 1], 1, 1, true);
    a.draw([3, 2, 1], 0.28, 1, true);
    expect(m.instanceMatrix.array).toEqual(v);
  }
  a.dispose();
  expect(drop).not.toHaveBeenCalled();
  b.dispose();
  expect(drop).toHaveBeenCalledOnce();
  expect(scene.children).toHaveLength(0);
});
it('emits art only where requested', () => {
  expect(statusScript({ plain: readLook('glow', 't') })).not.toContain('__prints');
  expect(() => readLook({ print: 'ward' }, 't')).toThrow(/shield/);
  expect(() => readLook({ print: 'oops' }, 't')).toThrow(/print/);
});

it.each(['ward', 'heal', 'shock', 'burst', 'wave'])('draws %s progressively before the hold', (kind) => {
  const paths = (t) => {
    const result = [];
    effectArt(kind, (d, ...style) => result.push([d, ...style]), t);
    return result;
  };
  expect(paths(0)).toEqual([]);
  expect(paths(0.12).length).toBeGreaterThan(0);
  expect(paths(0.12)[0][0]).not.toEqual(paths(0.28)[0][0]);
  expect(paths(0.28)).toEqual(paths(0.28));
  for (const time of [0, 0.1, 0.44, 0.82, 1]) expect(JSON.stringify(paths(time))).not.toMatch(/NaN|Infinity/);
});
it('the first fork waits for the leader', () => {
  const paths = (t) => {
    const starts = [];
    effectArt('shock', (d) => starts.push(d.split(' L')[0]), t);
    return starts;
  };
  expect(paths(0.05)).not.toContain('M89.00 177.00');
  expect(paths(0.18)).toContain('M89.00 177.00');
});
