// This desk has one fixed commissioning source. It never executes user code.
import {readFileSync,writeFileSync} from 'node:fs';
import {session,headroom,admission} from '../../../control/lib/machine/wake.mjs';
import {workingSet,revisionOf} from '../../../control/lib/machine/working-set.mjs';
import {desk as prior} from '../15c/desk.mjs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const load=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const source=load('../15c/visits.json').find(v=>v.mode==='focus');
const {saved}=source;
const current=await prior({mode:'focus',steps:[],stage:1,request:null,expected:saved.revision});
const anchor=saved.recipe;
const defaults={preset:'third-person-sword',distance:3,health:20,enemyHealth:6,dodge:true,lock:true};
const intent='Make the inherited close duel playable. Retain the original as a comparison. Check both inputs and both endings. Export offline.';
const history=load('../15/visit.json').map(({args,trials},i)=>{
 const {trials:t,...settings}=args.gameplay;
 return {id:'h'+(i+1),recipe:{...defaults,...settings},summary:trials.map(t=>[t.keys,t.outcome,t.last.hp,t.last.frame])};
});
const attempts=[{id:'saved',recipe:anchor,summary:{source:saved.run,revision:current.revision}}];
const {view,read}=workingSet({intent,anchor,mutable:['health'],source:revisionOf(source),history,attempts});
const {request,expected,artifact}=JSON.parse(readFileSync(0,'utf8'));
const file='The-Last-Maple.html';

async function dispatch(q){
 if(q===null)return {view,operations:[
  'Use {"run":"saved","trials":["..."]} for the close rehearsal, or h1 for the original. Up to 12 tapes of 1–24 WASDFRJ. keys. Six frames per key.',
  '{"read":"h3"} retrieves archived evidence. {"bake":"saved","pace":0.4} writes an offline page with both encounters. Choose 0.4 or 1.',
  '{"check":"desktop"} or {"check":"touch"} exercises the baked game offline. {"finish":true} seals the tested file. Six calls, failures included.'
 ]};
 if(expected!==view.revision)throw Error('Stale source');
 const keys=Object.keys(q).sort().join();
 if(keys==='read')return read(q.read,view.revision);
 if(keys==='run,trials' && Array.isArray(q.trials)){
  const recipe=read(q.run,view.revision).recipe;
  const owner=session({budget:160});
  try{
   const {result,decision,message,status}=await owner.run({gameplay:{...recipe,trials:q.trials}});
   if(status!=='ok')return {status,decision,message};
   return {decision,recipe:result.recipe,digest:revisionOf(result),trials:result.results.map(t=>[t.keys,t.outcome,t.trace.at(-1).hp,t.trace.at(-1).frame])};
  }finally{await owner.release()}
 }
 if(keys==='bake,pace'&&q.bake==='saved'){
  const {exportDuel}=await import('../../../control/lib/world/duel/export.mjs');
  const {status,decision,html}=await exportDuel(anchor,{budget:160,pace:q.pace});
  if(status!=='ok')return {status,decision};
  writeFileSync(file,html,{flag:'wx'});
  return {file,decision,artifact:revisionOf(html),bytes:Buffer.byteLength(html)};
 }
 if(!artifact||revisionOf(readFileSync(file,'utf8'))!==artifact)throw Error('Missing or changed build');
 if(keys==='check' && ['desktop','touch'].includes(q.check)){
  const gate=admission(headroom(),Infinity,1536);
  if(!gate.fits)return {status:'deferred',decision:gate};
  const result=spawnSync('python3',[fileURLToPath(new URL('browser.py',import.meta.url)),file,q.check],{encoding:'utf8',timeout:160000});
  if(result.status!==0)throw Error(result.stderr?.slice(-300)||'Browser check failed');
  return {decision:gate,verified:JSON.parse(result.stdout),artifact};
 }
 if(keys==='finish'&&q.finish===true)return {file,artifact};
 throw Error('Unknown operation');
}
try{console.log(JSON.stringify(await dispatch(request)))}catch(e){console.log(JSON.stringify({error:e.message}))}
