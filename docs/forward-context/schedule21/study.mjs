import {schedule} from './scheduler.mjs';
import {board} from '../board20/board.mjs';
import {cat,open} from '../isa/study21/providers.mjs';
import {plan,execute,certify,evidence} from '../isa/study21/route.mjs';
import assert from 'node:assert/strict';
const goal={core:cat.core,revision:cat.revision,fact:'minimum.over.complete.window',count:120,threshold:90,budget:2048};
export const modes={
 serial:{workers:1,memory:5},
 parallel:{workers:3,memory:5},
 tight:{workers:3,memory:3},
 eager:{workers:3,memory:5,eager:true}
};
export const cases={
 clean:[['A','both'],['B','both'],['C','records'],['D','summary']],
 fault:[['A','both'],['B','lie'],['C','records'],['D','summary']],
 incomplete:[['A','gap'],['B','lie'],['C','last'],['D','wrong']],
 allFault:[['A','lie'],['B','lie'],['C','lie'],['D','lie']]
};
export function compile(work,{eager=false,budget=2048}={}){
 const tasks=[],routes=[],joins=[];
 function add(id,after,cost,space,run,when,lock){
  tasks.push({id,after,cost,space,run,when,lock});return id;
 }
 for(const [id,kind] of work){
  const values=Array(120).fill(97);
  if(id!=='A'||kind==='lie')values[52]=72;
  if(kind==='gap')values[52]=null;
  const connect=open(values,{summary:['summary','both','lie','gap'].includes(kind),
    records:['records','both','lie','gap','wrong'].includes(kind),lie:kind==='lie',tickMs:kind==='wrong'?25:50});
  const desc=connect()({op:'DESCRIBE'});
  const p=plan(desc,{...goal,budget});
  const attempts=p.attempts.filter(a=>a.ok).sort((a,b)=>a.bind.profiles.length-b.bind.profiles.length||a.id.localeCompare(b.id));
  const checks=[];
  for(const a of attempts){
   const rule=cat.routes.find(r=>r.id===a.id);
   const pcb=board(cat,desc,{core:cat.core,revision:cat.revision,facts:rule.facts,witnesses:[rule.witness],budget});
   assert.deepEqual(pcb.plan.bind,a.bind);
   const label=id+'.'+a.id,previous=[...checks];
   const mustTry=inputs=>eager||!previous.some(k=>inputs[k]?.verified);
   const bulky=a.fields.includes('records');
   const selected={...p,selected:a};
   routes.push({label,obligation:rule.goal,profiles:a.bind.profiles,operations:pcb.plan.operations,witness:rule.witness});
   const read=add(label+'.read',eager?[]:previous,bulky?5:2,bulky?3:1,
    ()=>execute(connect(),selected),mustTry,id);
   const check=add(label+'.check',[read],bulky?3:1,bulky?2:1,inputs=>{
    const result=inputs[read];
    const verified=result.status==='observed'&&evidence(selected,[certify(selected,result,values)])==='passed';
    return {verified,status:result.status,bytes:result.bytes??0,min:result.min,meets:result.meets};
   },inputs=>inputs[read]!=null);
   checks.push(check);
  }
  joins.push(add(id+'.join',checks,1,1,inputs=>{
   const winner=checks.find(x=>inputs[x]?.verified);
   return winner?{state:'verified',via:winner,min:inputs[winner].min,meets:inputs[winner].meets}:
    {state:checks.length?'unverified':'unsupported'};
  }));
 }
 add('report',joins,1,1,inputs=>Object.values(inputs));
 return {tasks,routes};
}
export function trial(work,config){
 const {tasks,routes}=compile(work,config);
 const r=schedule(tasks,config);
 r.routes=routes;
 r.bytes=Object.entries(r.output).filter(([id])=>id.endsWith('.read')).reduce((s,[,v])=>s+(v?.bytes||0),0);
 return r;
}
export function compare(){
 const results={};
 for(const [name,work] of Object.entries(cases)){
  const group=results[name]={};
  for(const [mode,options] of Object.entries(modes)){
   const r=group[mode]=trial(work,options);
   assert.deepEqual(r.output.report,group.serial.output.report);
  }
 }
 return results;
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(compare(),null,2));
