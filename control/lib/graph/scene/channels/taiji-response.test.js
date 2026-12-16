import { it, expect } from 'vitest';
import * as T from '../../../../public/vendor/three/three.module.min.js';
import { worldTaijiScript } from './world-taiji.js';
import { sceneryWakeScript } from './scenery-wake.js';
import { debrisKernel } from '../../vegetation/wind.js';

const spec={id:'wind',at:[0,0,0],dust:0,leaves:0,influence:{dust:1,cloth:.8},radius:3,turns:.5};
function mount(fields,prior=false) {
  const host={},scene=new T.Scene();
  const code=(prior?sceneryWakeScript({plant:true}):'')+worldTaijiScript(fields);
  const step=Function('THREE','window','scene',code+'return stepWorldTaiji;')(T,host,scene);
  const sample=(x,y,z,kind=1)=>{
    const u=[0,0,0];host.__mojTaijiWind(u,x,y,z,kind);return u;
  };
  return {host,scene,step,sample};
}

it('checks gains and allows motion without extra particles',()=>{
  for (const influence of [null,[],{cloth:-1},{leaf:1},{water:1.1},{dust:0}])
    expect(()=>worldTaijiScript([{...spec,influence}])).toThrow(/influence/);
  expect(mount([spec]).scene.children).toHaveLength(0);
});
it('respects walls, material, extent, time, movement and chirality',()=>{
  const {step,sample}=mount([{...spec,duration:3}]);
  step(0);
  expect(sample(1,0,0)[1]).toBeGreaterThan(1);
  for(const args of [[1,0,0,0],[3,0,0],[1,0,-.1],[1,0,4]]) expect(sample(...args)).toEqual([0,0,0]);
  step(1,{colliders:[{min:[.5,-4,-4],max:[.6,4,4]}]});
  expect(sample(1,0,0)).toEqual([0,0,0]);
  expect(sample(-1,0,0)[1]).toBeLessThan(0);
  step(3);expect(sample(1,0,0)).toEqual([0,0,0]);
  const moving=mount([{...spec,at:undefined,path:[[0,0,0],[5,0,0]],chirality:'left'}]);
  moving.step(4);expect(moving.sample(6,0,0)[1]).toBeLessThan(0);
  expect(moving.sample(1,0,0)).toEqual([0,0,0]);
});
it('adds current loads alongside both independent transient wake volumes',()=>{
  const {host,step}=mount([spec],true);
  const wake=host.__mojWake;
  wake.emit([0,0,0],1);wake.emit([4,0,0],1);wake.tick(0);
  step(0);
  const shader={uniforms:{}};
  expect(wake.bind(shader)).toContain('mojPreviousWake');
  expect(shader.uniforms.uWakeBox.value.every(b=>b.w>0)).toBe(true);
  expect(shader.uniforms.uTjGains.value[0].toArray()).toEqual([0,.8,0,0]);
});
it('moves existing dust through the terrain kernel and lets it settle without drawing in leaves',()=>{
  const {host,step}=mount([{...spec,duration:1}]);
  const db=debrisKernel({leaves:1,dust:1,radius:15,phi:1,seed:1,current:host.__mojTaijiWind},()=>[0,0,0],()=>0);
  db.place(0,0);db.x.fill(1);db.y.fill(0);
  step(0);db.step(1/60,0,0,0);
  expect(db.vy[1]).toBeGreaterThan(0);expect(db.vz[1]).toBeGreaterThan(0);
  expect(db.vy[0]).toBe(0);expect(db.vz[0]).toBe(0);
  step(1);
  for(let i=0;i<600;i++) db.step(1/60,1+i/60,0,0);
  expect(db.z[1]).toBe(0);
});
