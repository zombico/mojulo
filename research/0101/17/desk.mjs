// This desk has one fixed commissioning source. It never executes user code.
import {readFileSync,writeFileSync} from 'node:fs';
import {session,headroom,admission} from '../../../control/lib/machine/wake.mjs';
import {workingSet,revisionOf} from '../../../control/lib/machine/working-set.mjs';
import {desk as prior} from '../15c/desk.mjs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const load=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const parent=load('../16/visit.json');
const seal=parent.at(-1);
if(!seal.sealed || !seal.reply.artifact)throw Error('Missing phase 16 seal');
const study=load('../15c/visits.json').find(v=>v.mode==='focus');
const {saved}=study;
await prior({mode:'focus',steps:[],stage:1,request:null,expected:saved.revision});
const anchor=saved.recipe;
const intent='Give a timed dodge a real advantage. Preserve both playable versions, controls, pace options, restart and offline export.';
const history=parent.filter(r=>r.request?.run).map(r=>({
 id:r.request.run,recipe:r.reply.recipe,summary:r.reply.trials
}));
if(Object.entries(anchor).some(([k,v])=>history[0].recipe[k]!==v))throw Error('Prior recipe mismatch');
const {view,read}=workingSet({intent,anchor,mutable:[],source:revisionOf({study,parent}),history});
const {request,expected,artifact}=JSON.parse(readFileSync(0,'utf8'));
const file='The-Last-Maple-Iron-Guard.html';

async function dispatch(q){
 if(q===null)return {view,operations:[
  'Use {"run":"saved","trials":["..."]} for close, h1 for original, or iron to test guarded combat. Up to 12 tapes of 1–24 WASDFRJ. keys. Six frames per key.',
  '{"read":"h1"} retrieves old evidence. {"bake":"iron"} reopens the sealed page and adds Iron Guard alongside both old modes.',
  '{"check":"desktop"} or {"check":"touch"} exercises the baked game offline. {"finish":true} seals the tested file. Six calls, failures included.'
 ]};
 if(expected!==view.revision)throw Error('Stale source');
 const keys=Object.keys(q).sort().join();
 if(keys==='read')return read(q.read,view.revision);
 if(keys==='run,trials' && Array.isArray(q.trials)){
  const recipe=q.run==='iron'?anchor:read(q.run,view.revision).recipe;
  const owner=session({budget:160});
  try{
   const {result,decision,message,status}=await owner.run({[q.run==='iron'?'guarded':'gameplay']:{...recipe,trials:q.trials}});
   if(status!=='ok')return {status,decision,message};
   return {decision,recipe:result.recipe,digest:revisionOf(result),trials:result.results.map(t=>[t.keys,t.outcome,t.trace.at(-1).hp,t.trace.at(-1).frame,...(q.run==='iron'?[t.trace.at(-1).evades,t.trace.at(-1).blocked]:[])])};
  }finally{await owner.release()}
 }
 if(keys==='bake'&&q.bake==='iron'){
  const {inheritMaple}=await import('../../../control/lib/world/duel/inherit.mjs');
  const gate=admission(headroom(),160,40);
  if(!gate.fits)return {status:'deferred',decision:gate};
  const original=readFileSync('The-Last-Maple.html','utf8');
  if(revisionOf(original)!==seal.reply.artifact)throw Error('Source does not match the prior visit');
  const {status,decision,html}=inheritMaple(original,{budget:160});
  if(status!=='ok')return {status,decision};
  writeFileSync(file,html,{flag:'wx'});
  return {file,decision,artifact:revisionOf(html),bytes:Buffer.byteLength(html)};
 }
 if(!artifact||revisionOf(readFileSync(file,'utf8'))!==artifact)throw Error('Missing or changed build');
 if(keys==='check' && ['desktop','touch'].includes(q.check)){
  const gate=admission(headroom(),Infinity,1536);
  if(!gate.fits)return {status:'deferred',decision:gate};
  const result=spawnSync('python3',[fileURLToPath(new URL('browser.py',import.meta.url)),file,q.check],{encoding:'utf8',timeout:270000});
  if(result.status!==0)throw Error(result.stderr?.slice(-300)||'Browser check failed');
  return {decision:gate,verified:JSON.parse(result.stdout),artifact};
 }
 if(keys==='finish'&&q.finish===true)return {file,artifact};
 throw Error('Unknown operation');
}
try{console.log(JSON.stringify(await dispatch(request)))}catch(e){console.log(JSON.stringify({error:e.message}))}
