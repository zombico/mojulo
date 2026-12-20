import {cat,open} from '../isa/study21/providers.mjs';
import {plan,execute,certify,evidence} from '../isa/study21/route.mjs';
import {signal,trial} from '../skill22/harness.mjs';
import {watch as reference} from '../skill22/1/operator.mjs';
import {isDeepStrictEqual as eq} from 'node:util';
import fs from 'node:fs';
import assert from 'node:assert/strict';
export const cases=JSON.parse(fs.readFileSync(new URL('holdouts.json',import.meta.url)));
export function evaluate(watch,[id,k,i,v]){
 const values=signal(i,v),reverse=Number(id.slice(1))%2===0;
 const adapt=api=>watch(Object.freeze({describe:()=>{const d=api.describe();if(reverse)d.routes.reverse();return d},read:api.read}));
 let r;
 if(k==='clock25'){
  const ask=open(values,{summary:true,records:true,tickMs:25})(),d=ask({op:'DESCRIBE'}),log=[];
  const p=plan(d,{core:cat.core,revision:cat.revision,fact:'minimum.over.complete.window',count:120,threshold:90,budget:2048});
  assert.equal(p.selected,null);
  const api={describe(){log.push({op:'describe'});return {core:cat.core,catalogue:cat.revision,tickMs:d.value.resource.tickMs,routes:['summary','records']}},
   read(name){log.push({op:'invalid',id:name});return {status:'unsupported',min:null,verified:false,bytes:0}}};
  let answer;try{answer=adapt(api)}catch(e){answer={error:e.message}}
  r={kind:k,answer,log,bytes:0};
 }else r=trial(adapt,'A',k,values);
 const unset=k==='clock25'||k==='missing',bad=v===null||k==='noRescue';
 const want={state:unset?'unsupported':bad?'unknown':v<90?'alert':'clear',min:unset||bad?null:v};
 const routes=unset?[]:k==='alternative'?['records']:k==='noRescue'?['summary']:k==='false'||bad?['summary','records']:['summary'];
 const calls=r.log.slice(1);
 const decision=eq(r.answer,want);
 const trace=r.log[0]?.op==='describe'&&eq(calls.map(e=>e.id),routes)&&calls.every((e,j)=>e.op==='read'&&e.bound&&e.verified===(!bad&&j===routes.length-1))&&r.bytes<=2048&&r.bytes===calls.reduce((a,e)=>a+e.bytes,0);
 return {id,want,routes,decision,trace:!!trace,pass:decision&&!!trace,...r};
}
export async function score(){
 const rows={};
 for(const id of ['ref','A1','A2','B1','B2','C1','C2','D1','D2']){
  const fn=id==='ref'?reference:(await import('./'+id+'/operator.mjs')).watch;
  const tests=cases.map(c=>evaluate(fn,c));
  rows[id]={decision:tests.filter(t=>t.decision).length,trace:tests.filter(t=>t.trace).length,pass:tests.filter(t=>t.pass).length,bytes:tests.reduce((s,t)=>s+t.bytes,0),miss:tests.filter(t=>!t.pass).map(t=>t.id),tests};
 }
 assert.equal(rows.ref.pass,16);
 return rows;
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(await score(),null,2));
