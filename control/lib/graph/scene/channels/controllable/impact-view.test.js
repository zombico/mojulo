import { it, expect } from 'vitest';
import * as THREE from '../../../../../public/vendor/three/three.core.min.js';
import { mountImpact } from './impact-view.js';

for (const kind of ['impact','blast']) it('samples a single shard batch at world time for '+kind, () => {
  const group = new THREE.Group();
  const look = {ramp:['#ffffff','#6655ff','#351971'], accent:'#ff9944', life:kind === 'blast' ? .5 : .24};
  const tick = mountImpact(THREE,group,look,1,kind,new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),()=>.4);
  expect(group.children).toHaveLength(1);
  const geo = group.children[0].geometry;
  expect(geo.type).toBe('BufferGeometry');
  tick(.05);
  const snapshot = geo.attributes.position.array.slice(), peak = geo.drawRange.count;
  expect(snapshot.every(Number.isFinite)).toBe(true);
  expect(peak).toBe(geo.attributes.position.count);
  tick(.45);
  expect(geo.drawRange.count).toBeLessThan(peak);
  expect(geo.drawRange.count).toBeGreaterThan(0);
  tick(.05);
  expect(geo.attributes.position.array).toEqual(snapshot);
  tick(1);
  expect(geo.drawRange.count).toBe(0);
});
