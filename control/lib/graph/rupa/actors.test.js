import {expect,it} from 'vitest';
import * as THREE from '../../../public/vendor/three/three.core.min.js';
import {sceneryActors} from './actors.js';
import {mountMemory,mountStride} from './material-memory.js';
import {mountScenery} from '../scene/channels/scenery-wake.js';
import {mountWake} from './wake.js';
import {vayoEnvelope} from './vayo.js';

function make(){
 const entity=(id,y)=>({id,transform:{pos:[0,y,0]},grounded:true});
 const human=entity('h',0),pet={...entity('pet',1),body:{type:'animal'}},
 car={...entity('c',2),carHull:[.4,1]},crate={pos:[0,3,.15],half:[.2,.2,.15]};
 const world={byId:{h:human},pilotId:'h',entities:[human,pet,car,{...entity('r',2),mountedOn:'c'}],
   rupa:{pools:[{min:[-.2,-1,-1],max:[.7,3.3,.2]}],bodies:[crate]},breakFloor:0};
 return {human,pet,car,crate,world,move(x){for(const e of world.entities)e.transform.pos[0]=x;crate.pos[0]=x;}};
}
it('shares time without sharing distance, wetness or mounted riders',()=>{
 const {world,move,pet}=make(),m=mountMemory(mountStride);
 m.tick(0,world);
 for(let i=1;i<=8;i++){
   move(.25*i);world.entities.reverse();m.tick(i*.1,world);
 }
 for(const k of ['wet','paw','slide','wheel'])expect(m.marks.some(a=>a.kind===k)).toBe(true);
 expect(new Set(m.marks.map(a=>a.owner)).size).toBe(4);
 const wheels=m.marks.filter(a=>a.kind==='wheel');
 expect(wheels[0].y+wheels[1].y).toBeCloseTo(4);
 expect(wheels[0].y).not.toBe(wheels[1].y);
 const dry={...pet,transform:{pos:[3,1,0]}};
 world.entities=[dry];m.tick(.9,world);dry.transform.pos[0]=3.5;m.tick(1,world);
 expect(m.marks.some(a=>a.x>2)).toBe(false);
});
it('rejects broken bodies, airborne slides, dormant actors and distant bystanders',()=>{
 const {world,pet,car,crate}=make();
 pet.dormant=true;car.transform.pos[0]=100;crate.pos[2]=3;
 expect(sceneryActors(world).map(a=>a.grounded)).toEqual([true,false]);
 crate.broken=true;
 expect(sceneryActors(world)).toHaveLength(1);
});
it('packs four nearby moving paths alongside both pulse slots',()=>{
 const {world,move}=make(),fx=mountScenery(THREE,mountWake,vayoEnvelope,{plant:true});
 fx.tick(0,world);move(.4);fx.emit([0,0,0],.6);fx.emit([2,0,0],.7);fx.tick(.1,world);
 expect(fx.uniforms.uTrails.value.toArray().every(n=>n>0)).toBe(true);
 expect(fx.uniforms.uWakeBox.value.every(b=>b.w>0)).toBe(true);
 fx.tick(-1,world);expect(fx.uniforms.uTrails.value.toArray()).toEqual([0,0,0,0]);
});
it('selects at most twelve and recognizes a baked animal walker',()=>{
 const {world}=make(),host={__mojWalkers:[{figure:'fox',pos:[.1,0,0]}]};
 for(let i=0;i<50;i++)world.entities.push({grounded:true,transform:{pos:[i+2,0,0]}});
 const list=sceneryActors(world,host,['fox']);
 expect(list).toHaveLength(12);expect(list[1].shape).toBe('paw');
});
it('keeps the wet trace on the right body when two paths intersect',()=>{
 const {world,human,pet}=make();
 world.entities=[human,pet];world.rupa.bodies=[];
 pet.transform.pos=[4,0,0];
 const m=mountMemory(mountStride);
 for(let i=0;i<=8;i++){
   human.transform.pos[0]=i*.4;
   pet.transform.pos[0]=4-i*.4;
   world.entities.reverse();m.tick(.1*i,world);
 }
 expect(m.marks.some(x=>x.kind==='wet')).toBe(true);
 expect(m.marks.some(x=>x.kind==='paw')).toBe(false);
});
it('still gives a new walker room after a vehicle fills the batch',()=>{
 const {world,car,human}=make(),m=mountMemory(mountStride);
 world.rupa.bodies=[];world.entities=[car,human];
 for(let i=0;i<50;i++){
   car.transform.pos[0]=i*.5;
   m.tick(i*.05,world);
 }
 for(let i=1;i<=6;i++){
   human.transform.pos[0]=i*.6;
   m.tick(2.45+i*.1,world);
 }
 expect(m.marks.length).toBeLessThanOrEqual(96);
 expect(m.marks.filter(v=>v.kind==='wet').length).toBeGreaterThan(3);
});
