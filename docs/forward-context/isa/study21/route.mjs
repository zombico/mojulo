import {resolve} from './forward19.mjs';
import {registry} from '../registry.mjs';
import {cat} from './providers.mjs';
import {readFileSync} from 'node:fs';
const reg=registry(JSON.parse(readFileSync(new URL('../Mojulo-ISA.json',import.meta.url))),[cat]);
export function plan(description,goal){
 if(!description?.ok||!description.value.resource?.epoch)throw Error('missing session identity');
 const {core,revision,fact,count,threshold,budget}=goal;
 if(!Number.isSafeInteger(count)||count<1||!Number.isFinite(threshold)||Object.keys(goal).some(k=>!['core','revision','fact','count','threshold','budget'].includes(k)))throw Error('invalid objective');
 const attempts=cat.routes.filter(r=>r.goal===fact).map(r=>{
  const candidate=resolve(cat,description,{core,revision,facts:r.facts,witnesses:[r.witness],budget});
  if(!candidate.ok)return {id:r.id,...candidate};
  const proof=reg.plan(description.value,{address:cat.addressProfile,revision,
   operations:candidate.operations,guarantees:[...new Set(Object.values(candidate.suppliedBy).flat())],budget});
  if(JSON.stringify(candidate.bind)!==JSON.stringify(proof.bind))throw Error('registry disagreement');
  return {id:r.id,...candidate,reasons:proof.reasons,fields:r.fields};
 });
 const viable=attempts.filter(r=>r.ok).sort((a,b)=>a.bind.profiles.length-b.bind.profiles.length||a.id.localeCompare(b.id));
 const selected=viable[0]??null;
 return {goal:structuredClone(goal),epoch:description.value.resource.epoch,at:description.revision,
  attempts,selected,reason:selected?null:attempts.length?'NO_ROUTE':'UNKNOWN_GOAL'};
}
export function evaluate(id,v,goal){
 const n=goal.count;
 let min;
 if(id==='summary'){
  const s=v.summary;
  if(!s||s.count!==n||s.last!==n-1||s.ordered!==true||!Number.isFinite(s.min))return {status:'incomplete'};
  min=s.min;
 }else if(id==='records'){
  if(!Array.isArray(v.missing)||v.missing.length||!Array.isArray(v.records)||v.records.length!==n)return {status:'incomplete'};
  const seen=new Set();min=Infinity;
  for(const [i,x] of v.records){
   if(!Number.isInteger(i)||i<0||i>=n||seen.has(i)||!Number.isFinite(x))return {status:'incomplete'};
   seen.add(i);min=Math.min(x,min);
  }
 }else throw Error('unknown evaluator');
 return {status:'observed',min,meets:min>=goal.threshold};
}
export function execute(ask,p){
 if(!p.selected)return {status:'unsupported',bound:false};
 const desc=ask({op:'DESCRIBE'});
 if(desc.value.resource.epoch!==p.epoch||desc.revision!==p.at)return {status:'stale',bound:false};
 const bind=ask(p.selected.bind);
 if(!bind.ok)return {status:bind.error,bound:false};
 const read=ask({op:'READ',address:'sensor',fields:p.selected.fields});
 if(!read.ok)return {status:read.error,bound:true};
 if(read.revision!==p.at)return {status:'stale',bound:true};
 return {bound:true,bytes:p.goal.budget===undefined?null:p.goal.budget-read.left,...evaluate(p.selected.id,read.value,p.goal)};
}
// A trusted evaluator compares an observation against a fixture it generated independently.
function objective(p){return JSON.stringify([p.goal.fact,p.goal.count,p.goal.threshold])}
export function certify(p,result,values){
 const pass=values.length===p.goal.count&&values.every(Number.isFinite)&&result.status==='observed'&&
   values.reduce((a,b)=>Math.min(a,b))===result.min&&result.meets===(result.min>=p.goal.threshold);
 return {objective:objective(p),epoch:p.epoch,at:p.at,core:p.goal.core,catalogue:p.goal.revision,witness:p.selected.witnesses[0],pass};
}
export function evidence(p,rows){
 if(!p.selected)return 'unverified';
 const matches=rows.filter(r=>r.objective===objective(p)&&r.epoch===p.epoch&&r.at===p.at&&r.core===p.goal.core&&r.catalogue===p.goal.revision&&r.witness===p.selected.witnesses[0]);
 return matches.some(r=>r.pass===false)?'failed':matches.some(r=>r.pass===true)?'passed':'unverified';
}
