import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import {contactEvents,contactsSource} from './contact-3d.js';
import {controllableChannelScript} from './controllable/index.js';
import {contactMatter,contactResponse,sampleContact,sampleContact3D} from '../../rupa/contact.js';

it('lifts a stable fan off the surface with gravity along world Z',()=>{
 const r=contactResponse(contactMatter.steel,{closing:10});
 function frame(g){
  const points=[];
  sampleContact3D(sampleContact,r,.1,13,[2,0,0],null,p=>points.push(p),g);
  return points;
 }
 const a=frame(0),b=frame(10);
 expect(b).toEqual(frame(10));
 expect(a.length).toBeGreaterThan(3);
 for(const [i,p] of b.entries()){
  expect(p[0]).toBeGreaterThanOrEqual(0);
  expect(p[2]-a[i][2]).toBeCloseTo(-.05);
 }
 expect(b.some(p=>Math.abs(p[1])>.01)).toBe(true);
});
const beam={is:'beam',from:[-4,0,1],to:[0,0,1],target:'a',hit:1,t0:0,spec:{impact:'ignite'}};
const world={time:1.12,byId:{a:{body:{matter:'steel',hp:20},hpMax:100}},moments:[beam,{is:'ignite',at:[0,0,0],t0:1}]};
it('counts the landing once, including the paired Juice puff',()=>{
 expect(contactEvents(world)).toMatchObject([{matter:'steel',born:1,element:'fire',normal:[-1,0,0]}]);
});
it('runs emitted source, supports seeks, damage, budget, reduced motion and cleanup',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(0,-4,2);
 const fx=Function('THREE','scene','camera','return '+contactsSource())(T,scene,camera);
 const count=(time,w=world,bodies={},enabled=true,reduced=false)=>{
  fx.draw({...w,time},bodies,enabled,reduced);return fx.mesh.geometry.drawRange.count;
 };
 const peak=count(1.12);
 expect(peak).toBeGreaterThan(0);
 expect(count(.9)).toBe(0);
 expect(count(1.12)).toBe(peak);
 expect(count(1.12,world,{},false)).toBe(0);
 expect(count(1.12,world,{},true,true)).toBe(0);
 const body=new T.Group();
 expect(count(1.54,world,{a:body})).toBeGreaterThan(count(1.54));
 expect(count(1.12,{...world,moments:Array(150).fill(beam)})).toBeLessThanOrEqual(3072);
 expect(count(3)).toBe(0);
 expect(fx.mesh.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
 fx.dispose();expect(scene.children).toHaveLength(0);
});
it('enables the spatial batch only on relevant 3D pages',()=>{
 const script=controllableChannelScript([],null,{}, {elementalContacts:true});
 expect(script).toContain('__contacts3D.draw');
 expect(()=>Function(script)).not.toThrow();
 expect(controllableChannelScript([],null,{})).not.toContain('mountContacts');
});

import {BEAMS} from '../../playscape/elements/beams.js';
it('reads production casts and leaves independent simultaneous hits intact',()=>{
 for(const [name,element] of [['lightning','lightning'],['fireball','fire']]){
  const hits=contactEvents({moments:[{...beam,spec:BEAMS[name]}]});
  expect(hits[0].element).toBe(element);
 }
 expect(contactEvents({...world,moments:[...world.moments,world.moments[1]]})).toHaveLength(2);
});
it('translates physical clashes and skips ones without a material',()=>{
 const c={t:1,dir:[0,1],pos:[1,2,3]};
 expect(contactEvents({clashes:[c,{...c,matter:'stone'}]})).toMatchObject([{normal:[0,1,0],matter:'stone'}]);
});
