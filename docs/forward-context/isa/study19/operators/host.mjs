import {bed} from '../provider.mjs';
import {grid,sole} from '../fixtures.mjs';
const mask=new Set(sole.map(([x,z])=>x+40*z));
const round=v=>Math.round(v*1e6)/1e6;
export const labels={A:['good','limited','false'],B:['limited','false','good'],C:['false','good','limited'],D:['limited','good','false']};
function run(kind,plan,control){
 const ask=bed({retains:kind==='good',advertise:kind!=='limited'})();
 const d=ask({op:'DESCRIBE'});
 const bind=ask({op:'BIND',core:d.value.core,profiles:plan.profiles});
 if(!bind.ok)return {error:bind.error,revision:bind.revision,writes:0};
 let at=0,base;
 const scans=[];
 for(const step of plan.steps){
  const [op,n]=step.split(' ');
  if(step==='scan'){
   let tick;
   const row=[];
   for(const address of grid){
    const r=ask({op:'READ',address,fields:['heightM','tick']});
    if(!r.ok)return {error:r.error,revision:r.revision,writes:at};
    tick=r.value.tick;row.push(r.value.heightM);
   }
   base??=row;
   const delta=row.map((v,i)=>(base[i]-v)*1000);
   const inside=delta.filter((_,i)=>mask.has(i)),outside=delta.filter((_,i)=>!mask.has(i));
   const count=a=>a.filter(v=>v>=3).length;
   scans.push([tick,round(Math.min(...inside)),round(Math.max(...outside)),round(count(inside)/(mask.size+count(outside)))]);
  }else{
   if(!/^(patch|wait [0-9]+|load [0-9]+)$/.test(step))return {error:'INVALID',writes:at};
   const r=ask(op==='wait'?{op:'ADVANCE',at,ticks:+n}:{op:'APPLY',at,actions:[op==='patch'?['patch',sole]:['load',control?0:+n]]});
   if(!r.ok)return {error:r.error,revision:r.revision,writes:at};
   at=r.revision;
  }
 }
 return {scans,writes:at};
}
export function execute(id,plans){
 const out={format:'[tick,minInsideMm,maxOutsideMm,IoU]'};
 for(const k of ['M','R']){
  out[k]={};
  labels[id].forEach((kind,i)=>{
    const trial=run(kind,plans[k],false);
    out[k]['XYZ'[i]]=trial.error?trial:{trial,control:run(kind,plans[k],true)};
  });
 }
 return out;
}
