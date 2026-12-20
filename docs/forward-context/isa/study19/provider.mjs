import {endpoint} from '../core.mjs';
import {groundField,slump,heightAt} from '../../../../control/lib/graph/rupa/ground.js';
import {resolveMatter} from '../../../../control/lib/graph/rupa/matter.js';
import {readFileSync} from 'node:fs';
export const cat=JSON.parse(readFileSync(new URL('Study-19-Catalogue.json',import.meta.url)));
const nx=40,nz=48,cell=.01;
const valid=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isInteger)&&a[0]>=0&&a[0]<nx&&a[1]>=0&&a[1]<nz;
const index=([x,z])=>x+nx*z;
const fields={'height/1':['heightM'],'load/1':['pressurePa'],'clock/1':['tick'],'contact/1':['contact']};
const resource={address:'bed/1',fields,tickMs:50,maxTicks:12000,nx,nz,cellM:cell,maxForceN:2000,soil:'loam',moisture:.8};
export function bed({retains=true,advertise=retains}={}){
 const profiles=Object.keys(cat.profiles).filter(p=>advertise||p!=='retention/1');
 let state={field:groundField({size:[nx*cell,nz*cell],cell,height:0,soilDepth:.05,soil:'loam'}),tick:0,force:0,patch:new Set()};
 const pressure=s=>s.force?s.force/(s.patch.size*cell*cell):0;
 // Experimental effective strength and relaxation. No fluid transport or mass model.
 const strength=resolveMatter('loam').compressive*(1-resource.moisture)*.5;
 function advance(s,n){
  const p=pressure(s),dt=n*.05;
  const target=.012*Math.max(0,1-strength/Math.max(1,p));
  const recover=Math.exp(-dt/(retains?3600:30)),ramp=1-Math.exp(-dt/.5);
  s.field.h=s.field.h.map((h,i)=>{
    const d=-h;
    const next=s.patch.has(i)&&p>0?d+Math.max(0,target-d)*ramp:d*recover;
    return Math.max(s.field.rock[i],-next);
  });
  s.field=slump(s.field).field;
  s.tick+=n;
 }
 return endpoint({catalogue:cat,description:{profiles,resource},
  project(a,keys,can){
   if(!valid(a))return {error:'INVALID'};
   const c=state.patch.has(index(a)),data={heightM:heightAt(state.field,(a[0]+.5)*cell,(a[1]+.5)*cell),tick:state.tick,contact:c,pressurePa:c?pressure(state):0};
   const value={};
   for(const k of keys){
    if(!can(Object.keys(fields).find(p=>fields[p].includes(k))))return {error:'UNSUPPORTED'};
    value[k]=data[k];
   }
   return {value};
  },
  compile(actions,can){
   for(const a of actions){
    if(!Array.isArray(a)||a.length!==2)return {error:'INVALID'};
    const [op,x]=a;
    if(op==='patch'&&can('contact/1')){
     if(!Array.isArray(x)||!x.length||!x.every(valid)||new Set(x.map(index)).size!==x.length)return {error:'INVALID'};
    }else if(op==='load'&&can('load/1')){
     if(!Number.isFinite(x)||x<0||x>2000)return {error:'INVALID'};
    }else return {error:'UNSUPPORTED'};
   }
   return {ops:actions};
  },
  advance:n=>[['step',n]],
  commit(ops){
   const s=structuredClone(state);
   for(const [op,x] of ops){
    if(op==='patch'){if(s.force)return false;s.patch=new Set(x.map(index))}
    if(op==='load'){if(!s.patch.size)return false;s.force=x}
    if(op==='step')advance(s,x);
   }
   state=s;return true;
  }
 });
}
