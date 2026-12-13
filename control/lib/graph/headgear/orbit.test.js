import { it,expect } from 'vitest';
import * as THREE from '../../../public/vendor/three/three.core.min.js';
import { mountVisor } from './orbit.js';

it('mounts one transparent eye shield on the head and leaves lower face open',()=>{
  const head=new THREE.Group();
  const rig={fig:{bones:[{id:'head',head:[0,0,1.37],tail:[0,0,1.505]}]},boneMeshes:[head]};
  mountVisor(THREE,rig);
  mountVisor(THREE,rig);
  expect(head.children).toHaveLength(1);
  const lens=rig.visor;
  expect(lens.material.transparent).toBe(true);
  expect(lens.material.depthWrite).toBe(false);
  lens.geometry.computeBoundingBox();
  expect(lens.geometry.boundingBox.min.z).toBeGreaterThan(1.465);
  expect(lens.geometry.boundingBox.max.z).toBeLessThan(1.59);
  expect(lens.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
});
