import { buildCargoBay } from "./cargo-bay.js";
import { expect, it } from 'vitest';
import * as THREE from '../../../../../public/vendor/three/three.module.min.js';
import { sceneProgram } from '../../../playscape/ui/scenes.js';
import { buildHarbor } from './harbor.js';

function arrival(passage, seconds) {
  return sceneProgram({ scenes: [{ id: 'arrival', when: { start: true }, beats: [
    { shot: { frame: 'wide', on: ['ship'], passage }, for: seconds },
  ] }] })[0].beats[0].shot;
}

it('times passage against the active shot and restores the gameplay view on skip', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), boat = { speed: 0 };
  const bg = new THREE.Color(0x171113), fog = new THREE.FogExp2(0x111122, 0.01);
  scene.background = bg;
  scene.fog = fog;
  camera.layers.enable(3);
  const bodies = { hero: new THREE.Group(), ship: new THREE.Group() };
  const tick = buildHarbor(THREE, scene, camera, bodies, { at: [2, 5], heading: 0, speed: 0, z: 1,
    sea: { waterline: { beam: 12 } }, harbor: { seed: 1, floor: 4, opening: [1, 2, 21, 84], cargo: [] } }, boat);
  const gate = scene.getObjectByName('Sea gate'), n = scene.children.length;
  tick({ rule: arrival([50, 10], 4), _shotT: 2 });
  expect(gate.position.toArray()).toEqual([32, 5, 1]);
  expect(boat.speed).toBe(10);
  expect(camera.layers.test(bodies.hero.layers)).toBe(true);
  expect(camera.layers.test(scene.getObjectByName('Quay markings').layers)).toBe(false);
  tick({ rule: arrival([10, -10], 2), _shotT: 2 });
  expect(gate.position.x).toBe(-8);
  tick({ rule: { type: 'follow' } });
  expect(gate.visible).toBe(false);
  expect(camera.layers.mask).toBe(9);
  expect(scene.background).toBe(bg);
  expect(scene.fog).toBe(fog);
  expect(boat.speed).toBe(0);
  expect(bodies.hero.position.toArray()).toEqual([0, 0, 0]);
  expect(scene.children).toHaveLength(n);
});

it('rejects unbounded travel and missing distances', () => {
  expect(() => arrival([5, 10])).toThrow(/passage/);
  expect(() => arrival([5], 2)).toThrow(/passage/);
});

it('keeps supply fittings on both sides of the cut and batches stacked cargo by footprint', () => {
  function dock(seed, vessel = 'supply ship') {
    const scene = new THREE.Scene(), ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhysicalMaterial());
    ship.add(hull);
    const crates = [1, 2].map(h => ({ min: [22, 6, 4], max: [23, 7, 4 + h] }));
    const tick = buildHarbor(THREE, scene, new THREE.PerspectiveCamera(), { ship }, {
      at: [11, 43], heading: Math.PI / 2, speed: 0, z: 1,
      sea: { waterline: { beam: 15.2, aft: -35 } },
      harbor: { seed, vessel, floor: 4, opening: [1, 2, 21, 84], cargo: [] },
    }, { speed: 0 }, undefined, crates);
    return { scene, hull, tick, fittings: scene.getObjectByName('Supply ship fittings') };
  }
  const { scene, hull, tick, fittings } = dock(3);
  expect(scene.getObjectByName('Freight contact').geometry.attributes.position.count).toBe(24);
  expect(fittings.position.toArray()).toEqual([11, 43, 1]);
  const colors = f => f.geometry.attributes.color.array;
  expect(colors(fittings)).toEqual(colors(dock(3).fittings));
  expect(colors(fittings)).not.toEqual(colors(dock(7).fittings));
  expect(dock(3, 'other').fittings).toBeUndefined();
  expect(hull.material.customProgramCacheKey()).toContain('|hull');
  const count = scene.children.length;
  tick({ rule: arrival([42, 0], 4), _shotT: 1 });
  expect(fittings.layers.isEnabled(27)).toBe(true);
  tick({ rule: { type: 'follow' } });
  expect(fittings.layers.isEnabled(0)).toBe(true);
  const actor = { transform: { pos: [11,43,-2], heading: Math.PI / 2 } };
  tick(null, actor);
  actor.transform.pos = [12,45,-5];
  tick(null, actor);
  expect(fittings.position.toArray()).toEqual([12,45,-2]);
  actor.gone = true;
  tick(null, actor);
  expect(fittings.visible).toBe(false);
  expect(scene.getObjectByName('Quay markings').visible).toBe(true);
  expect(scene.children).toHaveLength(count);
});

it('carries a folding ramp which reaches the quay, then seals on skip', () => {
  const scene = new THREE.Scene(), sub = new THREE.Group();
  scene.add(sub);
  sub.position.set(108,96.6,1);
  const tick = buildHarbor(THREE,scene,new THREE.PerspectiveCamera(),{ sub }, {
    at:[108,70.6],heading:Math.PI/2,z:9.33,sea:{waterline:{beam:12}},
    harbor:{seed:1,floor:12.5,opening:[98,11.6,118,129.6],cargo:[],cargoBay:'sub'}
  },{},()=>{},[],buildCargoBay);
  const ramp = sub.getObjectByName('Loading ramp'), open = {rule:{type:'shot',rampOpen:true}};
  tick(open,null,.825);
  expect(ramp.rotation.x).toBeGreaterThan(.7);
  tick(open,null,.825);
  const lip = ramp.localToWorld(new THREE.Vector3(0,6.1,0));
  expect(lip.z).toBeCloseTo(12.5);
  expect(lip.y).toBeGreaterThanOrEqual(129.6);
  expect(sub.scale.x*10.56).toBeLessThan(15.4);
  expect(Math.abs(sub.scale.y)*111.4).toBeLessThan(70);
  expect(ramp.position.z+1).toBeCloseTo(10.85);
  const shell = new THREE.Box3().setFromObject(sub.getObjectByName('Freight hold'));
  expect(shell.max.x-shell.min.x).toBeLessThan(14);
  expect(shell.max.z).toBeLessThan(18);
  const leaf = new THREE.Box3().setFromObject(ramp);
  expect(leaf.max.x-leaf.min.x).toBeCloseTo(7.92);
  expect(leaf.max.y).toBeGreaterThanOrEqual(129.6);
  tick({rule:{type:'follow'}},null,0);
  expect(ramp.rotation.x).toBeCloseTo(Math.PI/2);
  sub.position.z = -18;
  expect(new THREE.Box3().setFromObject(sub).max.z).toBeLessThan(9.33);
});
