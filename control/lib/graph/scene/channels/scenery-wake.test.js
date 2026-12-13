import {it,expect} from 'vitest';
import * as THREE from '../../../../public/vendor/three/three.core.min.js';
import {memoryScript} from './material-memory.js';
import {mountScenery,sceneryWakeScript} from './scenery-wake.js';
import {mountWake} from '../../rupa/wake.js';
import {vayoEnvelope} from '../../rupa/vayo.js';
import {emitThreeWorld} from '../scene-three.js';

it('keeps the serialized wake and memory helpers independent of the module loader',()=>{
  for(const script of [sceneryWakeScript({plant:true}),memoryScript()]){
    expect(script).not.toContain('__vite_ssr_import_');
  }
});

const make=(options={})=>mountScenery(THREE,mountWake,vayoEnvelope,{plant:true,cloth:true,water:true,...options});
const boxes=fx=>fx.uniforms.uWakeBox.value.map(v=>v.w);
const at=[0,0,0];

it('samples three responses, respects cover, and attenuates reduced motion',()=>{
  function read(colliders,reduced=false){
    const fx=make({reduced:{matches:reduced}});
    fx.emit(at,1);fx.tick(0,{colliders});fx.tick(.22);
    const tex=fx.uniforms.uWakeMap.value, version=tex.version;
    fx.tick(.22);
    expect(tex.version).toBe(version);
    const i=4*((2*29+14)*29+16);
    return [i,i+4*5*29*29,i+2].map(j=>Math.abs(tex.image.data[j]-128));
  }
  const full=read([]), reduced=read([],true);
  full.forEach((n,i)=>expect(n).toBeGreaterThan(reduced[i]));
  expect(read([{min:[.2,-1,-2],max:[.45,1,2]}])).toEqual([0,0,0]);
});

it('bounds overlapping pulses, ignores repeat events and clears on rewind or expiry',()=>{
  const fx=make({cloth:false,water:false});
  const world=Object.freeze({bursts:[{pos:at,t:0,radius:1}],breaks:[{at:[2,0,0],t:0}],clashes:[{at:[4,0,0],t:0}]});
  fx.tick(0,world);
  expect(boxes(fx).filter(Boolean)).toHaveLength(2);
  fx.tick(.1,world);fx.tick(2.51,world);
  expect(boxes(fx)).toEqual([0,0]);
  fx.tick(0,world);
  expect(boxes(fx)[0]).toBe(6);
  fx.tick(-1);
  expect(boxes(fx)).toEqual([0,0]);
});

it('detects a hard landing from previous velocity without editing the body',()=>{
  const fx=make(), body={transform:{pos:at},vel:[0,0,-8],grounded:false};
  const w={pilotId:1,byId:{1:body}};
  fx.tick(0,w);body.grounded=true;body.vel[2]=0;Object.freeze(body);
  fx.tick(.016,w);
  expect(boxes(fx)[0]).toBeGreaterThan(0);
  expect(body.vel).toEqual([0,0,0]);
});

it('only mounts on eligible interactive or capture pages',()=>{
  const face={corners:[[0,0,0],[2,0,0],[2,2,0],[0,2,0]],fill:'#336699'};
  const faces=[{...face,water:true,liquid:'lake'}];
  expect(emitThreeWorld({capture:true,faces})).toContain('function mountScenery');
  expect(emitThreeWorld({faces})).not.toContain('function mountScenery');
  expect(emitThreeWorld({capture:true,faces:[{...face,opacity:.5}]})).not.toContain('function mountScenery');
});

it('tracks travel at fixed intervals independent of frame rate, using feet and leaving impact slots free',()=>{
  function trace(fps){
    const fx=make({reduced:{matches:true}});
    const body={transform:{pos:[0,0,1.65]},rule:{eye:1.65}};
    const world={pilotId:1,byId:{1:body}};
    const u=fx.uniforms, version=u.uWakeMap.value.version;
    for(let i=0;i<=fps;i++){
      body.transform.pos[0]=5*i/fps;
      fx.tick(i/fps,world);
    }
    expect(u.uSegments.value).toBe(9);
    expect(u.uPassGain.value).toBe(.3);
    expect(u.uPath.value[0].z).toBe(0);
    expect(u.uWakeMap.value.version).toBe(version);
    expect(boxes(fx)).toEqual([0,0]);
    return u.uPath.value.map(p=>+p.x.toFixed(4));
  }
  expect(trace(15)).toEqual(trace(120));
});

it('resets on teleport, pilot changes and seek, lets a stopped trail expire and ignores velocity alone',()=>{
  const fx=make(), n=()=>fx.uniforms.uSegments.value;
  const p=[0,0,0], body={transform:{pos:p},vel:[5,0,0]};
  const world={pilotId:1,byId:{1:body,2:{transform:{pos:[8,0,0]}}}};
  const step=t=>fx.tick(t,world);
  step(0);step(.1);expect(n()).toBe(0);
  p[0]=.5;step(.2);expect(n()).toBeGreaterThan(0);
  step(.2);expect(n()).toBeGreaterThan(0);
  for(let i=3;i<=13;i++)step(i/10);
  expect(n()).toBe(0);
  p[0]=20;step(1.4);expect(n()).toBe(0);
  p[0]=20.5;step(1.5);expect(n()).toBeGreaterThan(0);
  world.pilotId=2;step(1.6);expect(n()).toBe(0);
  world.byId[2].transform.pos[0]=8.5;step(1.7);expect(n()).toBeGreaterThan(0);
  step(0);expect(n()).toBe(0);
});
