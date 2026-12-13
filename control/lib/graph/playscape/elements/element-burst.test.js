import {expect,it} from 'vitest';
import * as THREE from '../../../../public/vendor/three/three.core.min.js';
import {elementBurst} from './element-burst.js';
import {MOMENTS,momentSpec} from './moments.js';
import {momentScript,momentKinds} from '../../scene/channels/moment-channel.js';
import {readJuice,JUICE_PRESETS} from '../rpg/juice.js';
import {puffSpec} from '../../scene/effect-style.js';

const kinds={fire:'ignite',ice:'freeze',thunder:'thunder',light:'radiance',dark:'eclipse'};
it('preserves hit steps, named overrides and selective emission',()=>{
  const juice=readJuice(),live=momentKinds({rpg:{juice}});
  for(const [key,name] of Object.entries(kinds)){
    const steps=juice.on['element:'+key];
    expect(steps.slice(0,JUICE_PRESETS.hit.length)).toEqual(JUICE_PRESETS.hit);
    expect(steps).toContainEqual({puff:name});
    expect(live).toContain(name);
    expect(puffSpec(name)).toBeNull();
    expect(momentSpec(name,'#00ff00').color).toEqual([0,1,0]);
  }
  expect(readJuice({on:{'element:fire':{puff:'dust'}}}).on['element:fire']).toEqual([{puff:'dust'}]);
  expect(momentScript(['flash'])).not.toContain('function elementBurst');
  expect(momentScript(live)).toContain('function elementBurst');
});
for(const k of Object.values(kinds))it(k+' is bounded, deterministic and expires',()=>{
  const m=MOMENTS[k],cam=new THREE.PerspectiveCamera();
  cam.position.set(0,-8,3);
  const fx=elementBurst(THREE,k,m.color,m.life,1.5,[0,0,0]),g=fx.mesh.geometry;
  expect(fx.mesh.scale.x).toBe(1.5);
  const frame=t=>{
    fx.step(t,cam);
    const n=g.drawRange.count;
    expect(n).toBeLessThanOrEqual(g.attributes.position.count);
    expect(n%3).toBe(0);
    expect(g.attributes.color.array.every(Number.isFinite)).toBe(true);
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
    return g.attributes.position.array.slice(0,n*3);
  };
  const peak=frame(.21);expect(peak.length).toBeGreaterThan(0);
  for(let i=0;i<12;i++)frame(i*m.life/12);
  expect(frame(.21)).toEqual(peak);
  cam.position.set(0,0,10);frame(.22);
  expect(frame(m.life)).toHaveLength(0);
  expect(fx.mesh.visible).toBe(false);
});

import {drivers,driverSource} from './impact-drivers.js';
import {fireKernel} from '../../fire/fire.js';

it('samples world fire in calm air and only embeds it for ignite',()=>{
  expect(momentScript(['freeze','thunder'])).not.toContain('function fireKernel');
  const D=Function('return '+driverSource(['ignite']))();
  const hit=D.impactFire(D.fireKernel,D.fuel,{},[0,0,0],1,0,false);
  const world=fireKernel(drivers.fuel,null);
  for(const t of [.05,.27,.55,.84]){
    for(const fn of ['flames','embers','smoke','light'])expect(hit.K[fn](0,t)).toEqual(world[fn](0,t));
  }
});
it('takes wind from the terrain or the controller and includes gusts',()=>{
  const tip=host=>drivers.impactFire(fireKernel,drivers.fuel,host,[0,0,0],1,0,false).K.flames(0,.27)[0].pts.at(-3);
  const terrain=v=>({__mojTerrain:{wind:{field:{at:()=>[v,0,0]}}}});
  expect(tip(terrain(4))).toBeGreaterThan(tip(terrain(-4)));
  expect(tip({__mojCtrl:{world:{rupa:{wind:{}},vayoAir:{gusts:[{}]}},
    physics:{windAt:()=>[3,0,0]},air:{gustAt:()=>[1,0,0]}}})).toEqual(tip(terrain(4)));
});
