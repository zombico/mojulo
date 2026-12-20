import {cat,open} from '../isa/study21/providers.mjs';
import {plan,execute,certify,evidence} from '../isa/study21/route.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as equal} from 'node:util';
const load=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
export const tests=load('cases.json'),names=Object.keys(load('declarations.json'));
export function run(fn,row){
 const [id,kind,index,v,cutoff,preferred,surcharge]=row,values=Array(120).fill(97);
 values[index]=v;
 const config={summary:!['none','records'].includes(kind),records:!['none','summary','lieOnly'].includes(kind),lie:kind.startsWith('lie'),tickMs:kind==='clock'?25:50};
 const routes=['summary','records'].filter(k=>config[k]);
 if(+id%2===0)routes.reverse();
 const quote={},log=[],used=new Set();
 let total=0;
 const connect=open(values,config);
 function read(provider,name,budget){
  const p=plan(provider()({op:'DESCRIBE'}),{core:cat.core,revision:cat.revision,fact:cat.routes[0].goal,count:120,threshold:cutoff,budget});
  p.selected=p.attempts.find(a=>a.ok&&a.id===name);
  assert.ok(p.selected);
  const r=execute(provider(),p);
  assert.ok(r.bound&&['observed','incomplete'].includes(r.status));
  const verified=evidence(p,[certify(p,r,values)])==='passed';
  return {status:r.status,min:r.min??null,verified,bytes:r.bytes+(name==='summary'?surcharge:0)};
 }
 // Price via a separate, unmetered-by-the-client copy. Never expose its result.
 const pricing=open(values,{...config,tickMs:50});
 for(const name of routes)quote[name]=read(pricing,name,2048).bytes;
 assert.ok(Object.values(quote).reduce((a,b)=>a+b,0)<=2048);
 const api={
 describe(){log.push('describe');return {core:cat.core,catalogue:cat.revision,tickMs:config.tickMs,routes:[...routes],quote:{...quote}}},
 read(name){
  if(used.has(name)||!routes.includes(name)||config.tickMs!==50){log.push('invalid');throw Error('not eligible')}
  used.add(name);
  const result=read(connect,name,2048-total);
  assert.equal(result.bytes,quote[name]);total+=result.bytes;
  log.push({name,...result});return result;
 }};
 let answer;
 try{answer=fn(Object.freeze(api),{cutoff,preferred})}catch(e){answer={error:e.message}}
 return {answer,log,quote,total};
}
// Oracle uses the fixture definition, independently of route execution.
export function expect(strategy,row,quote){
 const [id,kind,index,v,cutoff,preferred]=row;
 const answer={state:'unsupported',min:null,contradicted:[],incomplete:[]},calls=[];
 if(kind==='none'||kind==='clock')return {answer,calls};
 const installed=kind==='records'?['records']:['summary','lieOnly'].includes(kind)?['summary']:['summary','records'];
 const bad=name=>name==='summary'&&kind.startsWith('lie')&&v!==null&&v!==97&&index!==119;
 if(strategy==='audit'){
  answer.state='audited';
  if(v===null)answer.incomplete=[...installed].sort();
  else answer.contradicted=installed.filter(bad);
  return {answer,calls:[...installed].sort()};
 }
 if(strategy==='economy')installed.sort((a,b)=>quote[a]-quote[b]).splice(1);
 if(strategy==='recovery'&&installed.includes(preferred)&&installed[0]!==preferred)installed.reverse();
 answer.state='unknown';
 for(const name of installed){
  calls.push(name);if(v===null||bad(name))continue;
  answer.min=Math.min(v,97);
  answer.state=strategy==='threshold'?(answer.min<cutoff?'alert':'clear'):strategy==='economy'?'measured':calls.length===1?'direct':'recovered';break;
 }
 return {answer,calls};
}
export function measure(fn,name,row){
 const actual=run(fn,row),expected=expect(name,row,actual.quote);
 const calls=actual.log.slice(1).map(x=>x.name);
 const decision=equal(actual.answer,expected.answer);
 const trace=actual.log[0]==='describe'&&equal(name==='audit'?[...calls].sort():calls,expected.calls)&&actual.total<=2048;
 return {case:row[0],decision,trace,pass:decision&&trace,calls,expected,...actual};
}
export async function score(){
 const output={};
 for(const mode of ['skill','direct'])for(const [i,name] of names.entries()){
  const {perform}=await import('./'+mode+i+'/operator.mjs');
  const rows=tests.map(row=>measure(perform,name,row));
  output[mode+i]={name,decision:rows.filter(x=>x.decision).length,trace:rows.filter(x=>x.trace).length,pass:rows.filter(x=>x.pass).length,bytes:rows.reduce((a,x)=>a+x.total,0),rows};
 }
 return output;
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(await score(),null,2));
