import {endpoint} from './core.mjs';
import {readFileSync} from 'node:fs';
const catalogue=JSON.parse(readFileSync(new URL('study18/Mojulo-Catalogue.json',import.meta.url)));
const region=r=>['inland','coast'].includes(r);
const valid=(x,z)=>[x,z].every(v=>Number.isFinite(v)&&v>=-24&&v<24);
const resource={address:'mandala/1',tickMs:50,maxTicks:12000,anchors:[[5,3],[6,-12],[6,11]],
 fields:{'mandala/1':['roofX','roofZ','covered','directRain','material','softness'],
 'water/1':['depthM','wetness'],'clock/1':['tick']}};
export function mandala(world,{lateral=false,readOnly=false}={}){
 const profiles=['mandala/1','water/1','bytes/1'];
 if(!readOnly)profiles.push('edit/1','clock/1');
 if(lateral)profiles.push('lateral/1');
 return endpoint({catalogue,
  description:{resource,profiles},
  project(address,fields,allows){
   if(!Array.isArray(address)||address.length!==2||!valid(...address))return {error:'INVALID'};
   const cell=world.sample(...address),s=world.state();
   if(!cell)return {error:'UNKNOWN'};
   const row={tick:s.tick,roofX:s.pavilion.x,roofZ:s.pavilion.z,covered:cell.cover,
    directRain:cell.rain,material:cell.material,softness:cell.softness,wetness:cell.wetness,
    depthM:Number.isFinite(cell.depth)?Math.round(cell.depth*1e9)/1e9:undefined};
   const value={};
   for(const k of fields){
    const group=Object.keys(resource.fields).find(p=>resource.fields[p].includes(k));
    if(!group||!allows(group))return {error:'UNSUPPORTED'};
    if(row[k]==null||(typeof row[k]==='number'&&!Number.isFinite(row[k])))return {error:'UNKNOWN'};
    value[k]=row[k];
   }
   return {value};
  },
  compile(actions,allows){
   const ops=[];
   for(const a of actions){
    if(!Array.isArray(a)||typeof a[0]!=='string')return {error:'INVALID'};
    const [op,x,z,n]=a;
    if(!['rain','soft','move','pour'].includes(op)||!allows(op==='pour'?'water/1':'mandala/1'))return {error:'UNSUPPORTED'};
    if(a.length!==(op==='pour'?4:3))return {error:'INVALID'};
    if(op==='rain'&&region(x)&&typeof z==='boolean')ops.push({op,region:x,on:z});
    else if(op==='soft'&&region(x)&&Number.isFinite(z)&&z>=0&&z<=1)ops.push({op,region:x,value:z});
    else if(op==='move'&&resource.anchors.some(([u,v])=>x===u&&z===v))ops.push({op,id:'pavilion',x,z});
    else if(op==='pour'&&valid(x,z)&&Number.isFinite(n)&&n>0&&n<=10)ops.push({op,x,z,volume:n});
    else return {error:'INVALID'};
   }
   return {ops};
  },
  advance:ticks=>[{op:'wait',ticks}],
  commit:ops=>world.apply(ops).ok
 });
}
