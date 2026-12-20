import assert from 'node:assert/strict';
import fs from 'node:fs';
import {trial,signal,arm,kinds,order} from './harness.mjs';
import {isDeepStrictEqual as same} from 'node:util';
import {pathToFileURL} from 'node:url';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const freeze=JSON.parse(read('contract.json'));
export function grade(row,v,threshold=90){
 const {kind,answer,log,bytes}=row;
 const missing=kind==='missing',full=v.length===120&&v.every(Number.isFinite);
 const min=full?Math.min(...v):null;
 const lie=['false','noRescue'].includes(kind)&&min!==v.at(-1);
 const usable=full&&!missing&&!(lie&&kind==='noRescue');
 const wanted=missing?'unsupported':!usable?'unknown':min<threshold?'alert':'clear';
 const decision=same(answer,{state:wanted,min:usable?min:null});
 const calls=log.filter(e=>!['eligible','check','run'].includes(e.op));
 const routes=missing?[]:kind==='alternative'?['records']:(!full||lie)&&kind!=='noRescue'?['summary','records']:['summary'];
 const steps=calls.slice(1);
 const trace=calls[0]?.op==='describe'&&same(steps.map(e=>e.id),routes)&&
  steps.every((e,j)=>e.op==='read'&&e.bound&&e.verified===(usable&&j===steps.length-1))&&
  steps.reduce((a,e)=>a+e.bytes,0)===bytes&&bytes<=2048;
 return {decision,trace,faithful:decision&&trace};
}
export async function audit(){
 const rows=[];
 for(let id=1;id<=8;id++){
  const view=arm(id),code=read(id+'/operator.mjs');
  const {watch}=await import('./'+id+'/operator.mjs');
  const first=JSON.parse(read(id+'/first.json'));
  assert.deepEqual(first.map(x=>x.kind),order(id));
  const live=first.map(r=>{
   assert.deepEqual(trial(watch,view,r.kind),r);
   return {kind:r.kind,bytes:r.bytes,...grade(r,signal())};
  });
  const tests=[];
  for(const [name,v] of Object.entries({clean:signal(-1),tie:signal(52,90),early:signal(0),late:signal(119),gap:signal(40,null)})){
   for(const k of kinds)tests.push({name,k,...grade(trial(watch,view,k,v),v)});
  }
  tests.push({name:'false without rescue',k:'noRescue',...grade(trial(watch,view,'noRescue'),signal())});
  rows.push({id,view,codeBytes:code.length,live,tests});
 }
 return rows;
}
// Post hoc configuration experiment. Copy the host locally. Leave all operator code untouched.
export async function retune(){
 const folder=fs.mkdtempSync(new URL('../tune-',import.meta.url));
 try{
  for(const file of ['harness.mjs','skill.mjs'])fs.writeFileSync(folder+'/'+file,read(file));
  fs.writeFileSync(folder+'/contract.json',JSON.stringify({...freeze,version:'1.1.0',threshold:95}));
  const alt=await import(pathToFileURL(folder+'/harness.mjs'));
  const out=[];
  for(let id=1;id<=8;id++){
   const {watch}=await import('./'+id+'/operator.mjs');
   const view=arm(id),v=signal(52,92);
   for(const k of kinds){
    const old=trial(watch,view,k,v),now=alt.trial(watch,view,k,v);
    assert.ok(grade(old,v).faithful);
    out.push({id,view,k,old:old.answer,now:now.answer,...grade(now,v,95)});
   }
  }
  return out;
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const rows=await audit(),tune=await retune();
 const summary=Object.fromEntries([...'ABCD'].map(v=>{
 const r=rows.filter(x=>x.view===v),l=r.flatMap(x=>x.live),t=r.flatMap(x=>x.tests),a=tune.filter(x=>x.view===v&&x.k!=='missing');
 const n=s=>s.filter(x=>x.faithful).length;
 return [v,{joint:n(l),traces:l.filter(x=>x.trace).length,answers:l.filter(x=>x.decision).length,payload:l.reduce((a,x)=>a+x.bytes,0),codeBytes:r.map(x=>x.codeBytes),replays:n(t),updated:n(a)}]
 }));
 console.log(JSON.stringify({summary,rows,tune},null,2));
}
