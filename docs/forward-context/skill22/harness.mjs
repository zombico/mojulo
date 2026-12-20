import {cat,open} from '../isa/study21/providers.mjs';
import {plan,execute,certify,evidence} from '../isa/study21/route.mjs';
import {endpoint} from '../isa/core.mjs';
import {randomUUID} from 'node:crypto';
import * as skill from './skill.mjs';
import c from './contract.json' with {type:'json'};
import fs from 'node:fs';
const {core,fact,count,threshold}=c;
export const arm=i=>'ABCD'[(i-1)%4];
export const kinds=['original','replacement','missing','alternative','false'];
export const order=i=>Array.from({length:5},(_,j)=>kinds[((i-1)%4+(i<=4?j:4-j))%5]);
export function signal(dip=52,value=72){
 const a=Array(120).fill(97);if(dip!==-1)a[dip]=value;return a;
}
// A separate implementation reduces an immutable array at query time.
function replacement(values){
 const profiles=Object.keys(cat.profiles);
 const fields={'last/1':['last'],'extrema/1':['summary'],'samples/1':['records'],'integrity/1':['missing']};
 return endpoint({catalogue:cat,description:{profiles,resource:{address:'signal/1',fields,tickMs:50,epoch:randomUUID()}},
 project(address,keys,allows){
  if(address!=='sensor'||keys.some(k=>!Object.keys(fields).some(p=>allows(p)&&fields[p].includes(k))))return {error:'UNSUPPORTED'};
  const rows=values.map((v,i)=>[i,v]).filter(([,v])=>v!=null);
  const data={last:values.at(-1),records:rows,missing:values.flatMap((v,i)=>v==null?[i]:[]),summary:{
   count:rows.length,ordered:rows.every(([i],j)=>i===j),last:rows.at(-1)?.[0]??-1,min:rows.length?Math.min(...rows.map(r=>r[1])):null}};
  return {value:Object.fromEntries(keys.map(k=>[k,data[k]]))};
 }});
}
export function trial(watch,view,kind,values=signal()){
 const opts={original:{summary:true,records:true},missing:{},alternative:{records:true},false:{summary:true,records:true,lie:true},noRescue:{summary:true,lie:true}};
 const connect=kind==='replacement'?replacement(values):open(values,opts[kind]);
 const d=connect()({op:'DESCRIBE'}),log=[],used=new Set();
 let left=c.budget;
 const make=()=>plan(d,{core,revision:c.catalogue,fact,count,threshold,budget:left});
 const paths=make().attempts.filter(a=>a.ok).map(a=>a.id);
 const api={
 describe(){log.push({op:'describe'});return {core:d.value.core,catalogue:cat.revision,tickMs:d.value.resource.tickMs,routes:[...paths]}},
 read(id){
  const p=make(),selected=p.attempts.find(a=>a.id===id&&a.ok);
  if(!selected||used.has(id)){
   log.push({op:'invalid',id});return {status:'invalid',min:null,verified:false,bytes:0};
  }
  used.add(id);p.selected=selected;
  const r=execute(connect(),p);
  const verified=evidence(p,[certify(p,r,values)])==='passed';
  const result={status:r.status,min:r.min??null,verified,bytes:r.bytes??0};
  left-=result.bytes;log.push({op:'read',id,...result,bound:r.bound,profiles:selected.bind.profiles});
  return result;
 }};
 if(view==='C')api.run=()=>{log.push({op:'run'});return skill.run(api)};
 if(view==='D'){
  api.eligible=()=>{log.push({op:'eligible'});return skill.eligible(api)};
  api.check=id=>{log.push({op:'check',id});return skill.check(api,id)};
 }
 let answer;
 try{answer=watch(Object.freeze(api))}catch(e){answer={error:e.message}}
 return {kind,answer,log,bytes:c.budget-left};
}
export async function collect(i){
 const {watch}=await import('file://'+process.cwd()+'/operator.mjs');
 const rows=order(i).map(k=>trial(watch,arm(i),k));
 fs.writeFileSync('first.json',JSON.stringify(rows,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(rows.map(({answer,bytes},j)=>({computer:j+1,answer,bytes}))));
}
