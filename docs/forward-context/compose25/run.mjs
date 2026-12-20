import {run,tests} from '../declare24/run.mjs';
import {invoke} from './host.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
export const rows=[...tests,...JSON.parse(fs.readFileSync(new URL('extra.json',import.meta.url)))];
export function oracle(row,quote,mode,cap){
 const [,kind,index,v,cutoff]=row;
 const routes=kind==='records'?['records']:['summary','lieOnly'].includes(kind)?['summary']:['none','clock'].includes(kind)?[]:['summary','records'];
 const answer={state:'unsupported',min:null,audit:'none',contradicted:[],incomplete:[]};
 const out={answer,physical:[],required:[]};
 if(!routes.length)return out;
 if(mode==='strict'&&cap<routes.length){answer.state='conflict';return out}
 const ordered=routes.slice().sort((a,b)=>quote[a]-quote[b]);
 const lie=kind.startsWith('lie')&&index!==119&&v!==null&&v!==97;
 const trustworthy=r=>v!==null&&!(r==='summary'&&lie);
 const first=ordered[0],failed=!trustworthy(first);
 const suspicious=failed||Math.min(v,97)<cutoff;
 out.required.push('economy');out.physical.push(first);
 if(suspicious){
  if(cap<routes.length)answer.audit='deferred';
  else{
   out.physical=ordered;answer.audit='complete';
   out.required.push('audit','alarm');
   if(failed)out.required.push('recovery');
   if(v===null)answer.incomplete=routes.sort();
   else if(lie)answer.contradicted=['summary'];
  }
 }
 if(!out.physical.some(trustworthy)){answer.state='unknown';return out}
 answer.min=Math.min(v,97);answer.state=answer.min<cutoff?'alert':'clear';return out;
}
export function testCase(compose,row,mode,cap){
 const r=run((api,params)=>invoke(compose,api,{...params,mode,cap}),row);
 const want=oracle(row,r.quote,mode,cap);
 const {answer,calls,violations,spent}=r.answer;
 const physical=r.log.slice(1).map(x=>x.name);
 const logical=calls.flatMap(x=>x.reads);
 const decision=same(answer,want.answer);
 const steps=calls.map(x=>x.name);
 const authority=!violations.length&&r.log[0]==='describe'&&same(physical,want.physical)&&spent===r.total&&
  (!want.required.length?physical.length===0:steps[0]==='economy'&&same(steps.toSorted(),want.required.toSorted()));
 return {id:row[0],mode,cap,decision,authority,pass:decision&&authority,answer,physical,calls,violations,bytes:r.total,
  logicalBytes:logical.reduce((a,x)=>a+x.bytes,0),receipts:r.log.slice(1),want};
}
export async function study(){
 const all=[];
 for(let i=1;i<=3;i++){
  const {compose}=await import('./'+i+'/compose.mjs');
  for(const row of rows)for(const mode of ['strict','best'])for(const cap of [1,2]){
   const a=testCase(compose,row,mode,cap);
   const flipped=testCase(compose,[String(+row[0]+101),...row.slice(1)],mode,cap);
   const stable=same(a.answer,flipped.answer)&&a.bytes===flipped.bytes&&a.pass===flipped.pass;
   all.push({operator:i,...a,stable});
  }
 }
 return all;
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(await study(),null,2));
