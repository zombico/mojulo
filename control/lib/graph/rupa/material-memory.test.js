import {it,expect} from 'vitest';
import {mountMemory,mountStride} from './material-memory.js';
import * as THREE from '../../../public/vendor/three/three.core.min.js';
import {memoryScript} from '../scene/channels/material-memory.js';

function setup(host={}){
  const body={grounded:true,rule:{eye:1.6},transform:{pos:[0,0,1.6]}};
  const world={pilotId:'p',byId:{p:body},rupa:{pools:[{min:[0,-2,-1],max:[1,2,.18]}]}};
  const m=mountMemory(mountStride,host);
  function step(t,x){body.transform.pos[0]=x;return m.tick(t,world);}
  return {body,world,m,step};
}
it('interpolates alternating footfalls across multiple strides and frame rates',()=>{
  function trace(n){
    const a=mountStride(),out=[];
    for(let i=0;i<=n;i++)a([i*6/n,0,0],1/n,.5,.1,f=>out.push([+f.x.toFixed(4),f.y]));
    return out;
  }
  expect(trace(5)).toEqual(trace(60));
  expect(trace(5).slice(0,2)).toEqual([[.5,-.1],[1,.1]]);
  expect(trace(5)).toHaveLength(12);
});
it('stirs a shallow pool then transfers moisture onto dry land with separate lifetimes',()=>{
  const {step}=setup();
  step(0,0);step(.2,.6);step(.4,1.2);
  expect(step(.6,1.8).map(m=>m.kind)).toEqual(['silt','wet','wet']);
  expect(step(4,1.8).map(m=>m.kind)).toEqual(['wet','wet']);
  expect(step(11,1.8)).toHaveLength(0);
});
it('lands a walker\'s feet on a page with no world',()=>{
  // (a geocube's path: the page's own walker, no simulation; the tick is called with no world, and threw)
  const walker={pos:[0,0,0]};
  const m=mountMemory(mountStride,{__mojWalkers:[walker]});
  for(const [t,x] of [[0,0],[.2,.6],[.4,1.2]]){walker.pos[0]=x;expect(m.tick(t)).toEqual([]);}
});
it('routes each contact to its native bed and rejects airborne feet and teleport bridges',()=>{
  const calls=[];
  const {step,body}=setup({__mojSnow:{plant:f=>f.x<3},__mojStageGrass:{press:x=>calls.push(x)}});
  step(0,0);step(.01,2);step(.21,3.2);
  expect(calls).toHaveLength(1);
  body.grounded=false;step(.41,4);body.grounded=true;step(.61,5);
  expect(calls).toHaveLength(1);
  expect(step(.81,5.6)).toHaveLength(0);
});
it('bounds history and respects permanent scars and rewind',()=>{
  const {step,world,m}=setup();
  for(let j=0;j<5;j++){
    for(let i=0;i<40;i++)m.scorch([0,0,0],1);
    step(j,0);
  }
  expect(m.marks).toHaveLength(96);
  expect(step(0,0)).toHaveLength(0);
  world.rupa.scars={marks:[]};m.scorch([0,0,0],1);
  expect(step(.1,0)).toHaveLength(0);
});
it('emits a lazy non-interactive batch and hides it after expiry',()=>{
  const scene=new THREE.Scene(),w={};
  new Function('window','THREE','scene',memoryScript())(w,THREE,scene);
  const m=w.__mojMemory;m.tick(0);
  expect(scene.children).toHaveLength(0);
  m.scorch([1,2,0],1);m.tick(1);m.tick(2);
  expect(scene.children[0].count).toBe(1);
  m.tick(16);expect(scene.children[0].visible).toBe(false);
});
it('keeps pool sediment inside the bank and defers native beach silt to the surf',()=>{
  const {step}=setup({__mojGround:{waterAt:x=>x<2 ? .12 : null,plant:f=>f.x<2}});
  step(0,0);step(.2,.6);
  expect(step(.4,1.2)[0].clip).toEqual([0,-2,1,2]);
  step(.6,1.8);
  expect(step(.8,2.4).map(m=>m.kind)).toEqual(['silt','wet']);
});

it('presses the actual touch beach bed from both camera and pilot paths',async()=>{
  const {assembleBeachScene}=await import('../landscape/beach-view.js');
  const {softGroundScript}=await import('../scene/channels/soft-ground.js');
  const {softGround,walk}=assembleBeachScene({detail:'touch'});
  const run=new Function('window','THREE','scene','camera','decodeF32','__aqShared','walkOn','walkMode','walkEye','WALK',
    softGroundScript(softGround)+'\nreturn stepSoftGround;');
  for(const cameraMode of [false,true]){
    const w={},scene=new THREE.Scene(),camera={position:new THREE.Vector3(...walk.spawn)};
    const tick=run(w,THREE,scene,camera,s=>new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),
      {dist:{uAqDist:{},uAqDistGain:{},uAqDistRect:{value:new THREE.Vector4()}}},cameraMode,'walk',1.7,{...walk});
    const body={grounded:true,transform:{pos:walk.spawn.slice()},rule:{eye:1.7}};
    const world={pilotId:1,byId:{1:body}},m=mountMemory(mountStride,w);
    for(let i=0;i<10;i++){
      body.transform.pos[0]=camera.position.x=i*.09;
      if(!cameraMode)m.tick(i/30,world);
      tick(1000*i/30);
    }
    expect(w.__mojGround.bed.disturbed.some(Boolean)).toBe(true);
  }
});
