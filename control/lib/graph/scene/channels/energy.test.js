import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import {clashPoint,mountEnergy,energyGlow} from './energy.js';
import {BEAMS,readBeam,beamLanding,beamLength,strandPoints} from '../../playscape/elements/beams.js';
import {beamScript} from './beam-channel.js';
const A=[-2,0,1],B=[2,0,1];
it('only emits the energy shader on pages that use it',()=>{
 expect(beamScript([BEAMS.laser])).not.toContain('mountEnergy');
 const script=beamScript(Object.values(BEAMS),{fx:true});
 expect(script).toContain('mountEnergy');
 expect(()=>Function(script)).not.toThrow();
 expect(()=>readBeam({energy:1,strands:{}},'x')).toThrow(/energy/);
});
for(const k of ['orb','nova','ray','braid','serpent'])it(k+' preserves timing and samples bounded geometry at arbitrary times',()=>{
 const spec=BEAMS[k],old={...spec,energy:false};
 expect(spec.energy).toBe(true);
 expect(beamLanding(spec)).toEqual(beamLanding(old));
 expect(beamLength(spec,4)).toEqual(beamLength(old,4));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 camera.position.set(0,-5,2);
 const fx=mountEnergy(T,scene,camera,spec.color);
 const mesh=scene.children.find(x=>x.geometry.attributes.color);
 function frame(t){
   fx.begin(A,B,t,spec.charge);
   for(const s of spec.strands)fx.strand(s,strandPoints(s,A,B,t,0,48));
   fx.finish();
   const g=mesh.geometry,n=g.drawRange.count;
   expect(n).toBeLessThanOrEqual(g.attributes.position.count);
   const p=g.attributes.position.array.slice(0,3*n);
   expect(p.every(Number.isFinite)).toBe(true);
   return p;
 }
 const t=spec.strands[0].delay+1.5/spec.strands[0].speed;
 const first=frame(t);expect(first.length).toBeGreaterThan(0);
 frame(t+.15);expect(frame(t)).toEqual(first);
 expect(frame(beamLength(spec,4)+1)).toHaveLength(0);
 expect(scene.children.every(x=>!x.visible)).toBe(true);
 fx.dispose();expect(scene.children).toHaveLength(0);
});
it('the meeting point remains between opposing casts and shifts with pressure',()=>{
 expect(clashPoint(A,B,0)).toEqual([0,0,1]);
 expect(clashPoint(A,B,.5,2,1)[0]).toBeGreaterThan(clashPoint(A,B,.5,1,2)[0]);
 for(let i=0;i<40;i++)expect(Math.abs(clashPoint(A,B,i/10)[0])).toBeLessThan(2);
});

it('reuses the additive beam passes behind the plasma, resets on rewind and releases them',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),spec=BEAMS.ray;
 camera.position.set(0,-5,2);
 const layers=[],widths=[];
 function layer(kind,rgb,add,order){
  expect(kind).toBe('glow');expect(add).toBe(true);expect(order===25||order<23).toBe(true);
  const o=new T.Object3D();o.material={};layers.push(o);scene.add(o);return o;
 }
 const glow=energyGlow(spec.color,spec.strands,false,layer,layer,
   (m,spine)=>widths.push(spine.map(s=>s.r)),o=>scene.remove(o));
 const fx=mountEnergy(T,scene,camera,spec.color,false,glow);
 const S=spec.strands[0];
 const frame=t=>{
  fx.begin(A,B,t,spec.charge);fx.strand(S,strandPoints(S,A,B,t,0,48));fx.finish();
  return layers.map(o=>o.visible);
 };
 expect(frame(.45)).toEqual([true,true,false,false,false]);
 expect(frame(1.7)).toEqual([true,true,true,true,true]);
 expect(widths[0][0]).toBe(0);expect(widths[0].at(-1)).toBe(0);
 expect(Math.max(...widths[0])).toBeGreaterThan(0);
 expect(frame(4)).toEqual([false,false,false,false,false]);
 expect(frame(0)).toEqual([false,false,false,false,false]);
 fx.dispose();expect(scene.children).toHaveLength(0);
});
it('allows a custom energy beam to opt out of the glow',()=>{
 const input={energy:true,energyGlow:false,strands:{form:'bolt',width:.3,speed:10}};
 expect(readBeam(input,'cast').energyGlow).toBe(false);
 expect(()=>readBeam({...input,energyGlow:2},'cast')).toThrow(/energyGlow/);
});

it('leaves space for both folded strands and their highlights on the same frame', () => {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera();
  camera.position.set(0,-6,2);
  const spec=BEAMS.braid, fx=mountEnergy(T,scene,camera,spec.color);
  const mesh=scene.children.find(m=>m.geometry.attributes.color);
  const sample=t=>{
    fx.begin(A,B,t,spec.charge);
    for(const s of spec.strands)fx.strand(s,strandPoints(s,A,B,t,0,48));
    fx.finish();
    const g=mesh.geometry,n=g.drawRange.count;
    expect(n).toBeLessThan(g.attributes.position.count-180);
    return g.attributes.position.array.slice(0,n*3);
  };
  const full=sample(.5);
  expect(full.length).toBeGreaterThan(sample(.04).length);
  expect(sample(.5)).toEqual(full);
  fx.dispose();
});
