import { it, expect } from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import { strokeRule } from './stroke.js';
import { mountEnergy } from './energy.js';
import { particleDirection } from '../juice-style.js';
import { BEAMS, strandPoints } from '../../playscape/elements/beams.js';

it('preserves coverage when the projected width drops below two CSS pixels',()=>{
  const camera=new T.PerspectiveCamera(60,1,.01,100);
  const canvas={clientHeight:500,height:1000};
  const rule=strokeRule(camera,canvas,{strokePx:2,variation:0});
  for(const z of [-5,-40]){
    rule.begin(0);
    const p=new T.Vector3(0,0,z),r=rule.sample(p,.002,.5,0);
    expect(r.radius*2*rule.pixels(p)).toBeCloseTo(2);
    expect(r.gain*r.radius).toBeCloseTo(.002,9);
    expect(rule.sample(p,0,0,0).radius).toBe(0);
    expect(rule.sample(p,.5,1,0).radius).toBe(.5);
  }
});
it('pins ends and keeps variation deterministic and independent of sampling order',()=>{
  const p=new T.Vector3(0,0,-3),settings={strokeSeed:12,deform:1};
  const r=strokeRule(new T.PerspectiveCamera(),null,settings);
  r.begin(.3);const x=r.sample(p,.2,.4,3).offset;
  r.begin(10);r.sample(p,.2,.3,1);r.begin(.3);
  expect(r.sample(p,.2,.4,3).offset).toBe(x);
  settings.strokeSeed++;r.begin(.3);
  expect(r.sample(p,.2,.4,3).offset).not.toBe(x);
  for(const u of [0,1])expect(r.sample(p,.2,u,3).offset).toBe(0);
  expect(()=>particleDirection({wraps:1.2})).toThrow();
  expect(()=>particleDirection({strokePx:11})).toThrow();
  expect(particleDirection({strokeGain:0,wraps:0},'gen-7',9)).toMatchObject({strokeSeed:9,wraps:0,strokeGain:0});
});
it('drops actual triangles when wraps are reduced without moving the cast',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  camera.position.set(0,-5,2);camera.lookAt(0,0,1);camera.updateMatrixWorld();
  const settings={wraps:3},rule=strokeRule(camera,null,settings);
  const B=BEAMS.ray,S=B.strands[0],a=[-2,0,1],b=[2,0,1],t=S.delay+2/S.speed;
  const fx=mountEnergy(T,scene,camera,B.color,false,null,rule);
  const path=strandPoints(S,a,b,t,0,48),copy=structuredClone(path);
  function count(wraps){
    settings.wraps=wraps;fx.begin(a,b,t,B.charge);fx.strand(S,path);fx.finish();
    return scene.children.find(x=>x.geometry.attributes.color).geometry.drawRange.count/3;
  }
  const full=count(3);expect(full-count(0)).toBe(360);
  expect(count(3)).toBe(full);expect(path).toEqual(copy);fx.dispose();
});
