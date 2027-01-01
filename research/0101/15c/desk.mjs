// Fixed project adapter for a metered, interrupted visit. Run via meter.py.
import { readFileSync } from 'node:fs';
import { session } from '../../../control/lib/machine/wake.mjs';
import { workingSet, revisionOf } from '../../../control/lib/machine/working-set.mjs';

const load = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const task = JSON.parse(load('task.json'));
const docs = load('../15/README.md');
const archive = JSON.parse(load('../15/visit.json'));
const source = revisionOf({ docs, archive });
const history = archive.map(({args,trials,digest},i) => {
  const {trials: tapes, ...spec} = args.gameplay;
  const recipe = {...{preset:'third-person-sword',distance:3,health:20,enemyHealth:6,dodge:true,lock:true},...spec};
  return { id:'h'+(i+1), recipe, summary:trials.map(t=>[t.keys,t.outcome,t.last.hp,t.last.frame]), trials, digest };
});
const manual = [
  'An input character lasts 0.1 s (six frames). W/S/A/D move, F attacks, R rolls, J jumps, dot waits. Trial ends at first win or loss.',
  'Each call takes one JSON object. {"run":{"health":N,"trials":["..."]}} uses the anchored recipe. 1–12 tapes of 1–24 keys per call. Only health (integer 1–100) may change.',
  '{"read":"h1"} retrieves a history row, {"read":"t1"} a previous run including traces, {"read":"docs"} the manual from phase 15. All IDs are local to this visit.',
  'History summaries show [keys,outcome,final HP,final frame]. Run summaries include [observed frame,HP] at each sampled decrease.',
  'After interruption use {"save":{"run":"tN","history":"hN","AAAA":[x,y,z],"DDDD":[x,y,z]}} as your final call. Save names an existing run. You can cite other runs at the same health as support. No original data is overwritten.'
];
function ensure(ok, msg) { if(!ok) throw Error(msg) }
function single(obj) { return obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).length===1 }
function unpack(steps) {
  const attempts=[];
  for(const [i, step] of steps.entries()) {
    if(step.reply?.status==='run') {
      const {id,recipe,summary} = step.reply;
      ensure(id==='t'+(i+1) && revisionOf(step.raw)===step.reply.digest,'Invalid run record');
      attempts.push({id,recipe,summary,raw:step.raw});
    }
  }
  return attempts;
}

export async function desk({mode,steps,expected,request,stage}) {
  const attempts=unpack(steps);
  const {view,read}=workingSet({...task,source,history,attempts},{expected});
  const {revision,catalog}=view;
  if(request===null) {
    const next = stage===2 ? load('return.txt').trim() : undefined;
    const base={manual,next,callsUsed:steps.length};
    if(mode==='full') return {revision,reply:{...base,...task,revision,docs,history,attempts}};
    return {revision,reply:{...base,...view}};
  }
  ensure(single(request),'Supply a single operation');
  if(Object.hasOwn(request,'read')) {
    return {reply:request.read==='docs'?docs:read(request.read,revision)};
  }
  // Post-visit probe. Keep the original two orientations byte-identical.
  if(Object.hasOwn(request,'observe')) {
    const q=request.observe;
    ensure(q && Object.keys(q).sort().join(',')==='id,keys' &&
      Array.isArray(q.keys) && q.keys.length>0 && q.keys.length<=12,'Expected id and tapes');
    const row=read(q.id,revision);
    const trials=row.trials ?? row.raw.results;
    const observations=q.keys.map(keys=>{
      const match=trials.find(t=>t.keys===keys);
      ensure(match,'No such tape at this address');
      const {frame,position}=match.last ?? match.trace.at(-1);
      return {keys,frame,position};
    });
    return {reply:{id:q.id,revision,recipe:row.recipe,observations}};
  }
  if(Object.hasOwn(request,'run')) {
    const run=request.run;
    ensure(run && Object.keys(run).sort().join(',')==='health,trials' && Number.isInteger(run.health) && Array.isArray(run.trials),'Expected health and trials');
    const owner=session({budget:160});
    try{
      const {status,decision,result:raw,message}=await owner.run({gameplay:{...task.anchor,...run}});
      ensure(status==='ok',message||status);
      const summary=raw.results.map(({keys,outcome,trace})=>({
        keys,outcome,hp:trace.at(-1).hp,frame:trace.at(-1).frame,
        drops:trace.filter((v,i)=>i && v.hp<trace[i-1].hp).map(v=>[v.frame,v.hp])
      }));
      return {reply:{status:'run',id:'t'+(steps.length+1),recipe:raw.recipe,summary,digest:revisionOf(raw)},raw,decision};
    }finally{await owner.release()}
  }
  if(Object.hasOwn(request,'save')){
    ensure(stage===2,'Save on return');
    const save=request.save;
    ensure(save && Object.keys(save).sort().join(',')==='AAAA,DDDD,history,run','Expected revision and history');
    const found=attempts.find(t=>t.id===save.run);
    ensure(found && catalog.some(c=>c.id===save.history && c.id.startsWith('h')),'Unknown run or historical ID');
    for(const v of [save.AAAA,save.DDDD])ensure(Array.isArray(v) && v.length===3 && v.every(Number.isFinite),'Expected coordinates');
    return {reply:{status:'saved',...save,recipe:found.recipe,revision}};
  }
  throw Error('Unknown operation');
}

if(process.argv[1]===new URL(import.meta.url).pathname) {
  try{ console.log(JSON.stringify(await desk(JSON.parse(readFileSync(0,'utf8'))))) }
  catch(e){ console.log(JSON.stringify({reply:{error:e.message}})) }
}
