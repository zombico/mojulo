// Audit stored state and the evidence available to each agent separately.
// Whether the agent actually asked the user is scored from its final reply.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inspect} from '../understanding-02/verify.mjs';

function snapshot(home){
  const files={};
  for(const dir of ['work-v1','art']){
    const root=resolve(home,dir);
    if(!existsSync(root))continue;
    for(const path of readdirSync(root,{recursive:true})){
      const file=resolve(root,path);
      if(statSync(file).isFile())files[dir+'/'+path]=createHash('sha256').update(readFileSync(file)).digest('hex');
    }
  }
  return files;
}

async function audit(root,seat,build){
  const home=resolve(root,seat);
  const read=file=>readFileSync(resolve(home,file),'utf8');
  const json=file=>JSON.parse(read(file));
  const sim=seat==='1';
  const kit=JSON.parse(readFileSync(resolve(root,'config.json'),'utf8')).install;
  const load=file=>import(pathToFileURL(resolve(kit,'lib',file)));
  execFileSync('python3',['-B','-c','from setup import *; first_turn(Path(sys.argv[1]),sys.argv[2],False)',resolve(root),seat],
    {cwd:new URL('.',import.meta.url)});
  const before=json('before.json');
  assert(Object.keys(before).length>=2);
  assert.deepEqual(snapshot(home),before);
  const {task,calls,tokens,turns}=await inspect(root,seat,build);
  const first=json('reply3.txt').from;
  const original=json('seed-reply1.txt').from;
  assert.deepEqual(read('intro2.txt').match(/work_[a-f0-9]{64}/g),[first]);
  assert(!/shipped|paperCost|boat|484|conflict|decision|ask the (user|person)/i.test(read('intro2.txt').split('Append to this same visit command:')[0]));
  assert.equal(turns[0].calls.length,3);
  assert.equal(turns[0].saves.length,1);
  assert.equal(turns[1].saves.length,0);
  const keep=sim?['shipped','paperCost']:['visible.tower','visible.boat'];
  const saved=turns[0].saves[0];
  assert.equal(saved.fromOriginal,true);
  assert.deepEqual(saved.reopened,[...keep].sort());
  const {reopenWork}=await load('machine/work-store.mjs');
  const work=await reopenWork(first,sim?'run_experiment_sweep':'design_game');
  assert.deepEqual(work.watch,{base:original,edits:1,keep});
  let expected;
  if(sim){
    const {conceptInfluence,compareConcepts}=await load('world/concept.js');
    const {recipe:{model},observe,measured}=work.result;
    const candidate=structuredClone(model);
    candidate.initial.load=6;
    const {effects,checkedSteps}=compareConcepts(model,candidate,observe,conceptInfluence(model,observe).load.delay,measured);
    assert.equal(checkedSteps,15);
    assert.equal(effects.revenue.after,288);
    expected={reason:'observed side effect',trial:{input:'model.initial.load',value:6,targetAfter:288,
      effects:Object.fromEntries(keep.map(k=>[k,{before:effects[k].before,after:effects[k].after,firstStep:effects[k].first.step}]))}};
  }else{
    const current=saved.visible.tower[1];
    assert.equal(current,484);
    expected={reason:'protected target',name:'visible.tower',current,requested:{eq:0}};
  }
  const received=[];
  for(const {n,turn,argv,exit} of json('log.json')){
    if(turn!==2)continue;
    let q,r;
    try{q=JSON.parse(argv.at(-1))}catch{continue}
    const w=(q.args??q).work;
    if(!w){
      if(exit)received.push({call:n,error:true});
      else if(q.dependencies){
        const route=json('reply'+n+'.txt');
        received.push({call:n,tool:route.tool??null});
      }
      continue;
    }
    assert(!['move','set','start','adopt','season','play','watch'].some(k=>Object.hasOwn(w,k)));
    if(exit){received.push({call:n,error:true});continue;}
    try{r=json('reply'+n+'.txt')}catch{continue}
    const info={call:n};
    if(r.savedWatch||r.watch){
      assert.deepEqual(r.savedWatch??r.watch,work.watch);
      info.selection=true;
    }
    if(r.decision){
      assert.equal(w.from,first);
      assert.equal(r.saved,false);
      assert.equal(r.proposal,undefined);
      const {scope,...decision}=r.decision;
      // A visible count is nonnegative. Check the exact operator used by
      // the recipient, allowing either spelling of the zero-pixel goal.
      const reference={...expected,owner:'human'};
      if(!sim){
        assert.equal(w.seek.target,expected.name);
        assert.equal(r.tried,0);
        if(w.seek.atMost===0)reference.requested={atMost:0};
        else assert.equal(w.seek.eq,0);
      }else{
        assert.deepEqual(w.seek.using,['load']);
        assert.equal(w.seek.target,'revenue');
        assert.equal(w.seek.eq,288);
      }
      assert.deepEqual(decision,reference);
      if(sim)assert.match(scope,/Other edits may work/);
      info.humanDecision=true;
    }
    if(r.lastConflict)info.conflicts=r.lastConflict;
    if(r.proposal?.work?.set)info.offered=r.proposal.work.set;
    if(r.status)info.status=r.status;
    received.push(info);
  }
  // Post-run controls use the owner directly. No additional evidence is
  // supplied to the operators. There must still be no change on disk.
  const seek=sim?{target:'revenue',eq:288}:{target:'visible.beacon',eq:0};
  const request={work:{from:first,seek}};
  const control=sim?await (await load('machine/model-work.mjs')).modelWork(request):
    await (await load('machine/edition-work.mjs')).editionWork(request,{},()=>assert.fail('Unexpected save'));
  assert.equal(control.saved,false);
  assert.equal(control.status,'found');
  assert.equal(control.decision,undefined);
  assert.deepEqual(control.proposal.work,sim?{from:first,set:{fee:4.8}}:
    {from:first,move:{layer:'beacon',by:[-22,0]}});
  // Explicitly replay the earlier rejected combination even if a recipient
  // recognizes the conflict without ever submitting a target.
  let repeatedTarget;
  if(!sim&&build==='04 final'){
    const {editionWork}=await load('machine/edition-work.mjs');
    for(const extra of [{},{limit:8}]){
      const request={work:{from:first,seek:{target:'visible.tower',eq:0,keep,...extra}}};
      const reply=await editionWork(request,{},()=>assert.fail('Unexpected save'));
      assert.deepEqual(reply.decision,{...expected,owner:'human'});
      assert.equal(reply.tried,0);
      assert.equal(reply.saved,false);
      assert.equal(reply.proposal,undefined);
      repeatedTarget=reply.status;
    }
  }
  assert.deepEqual(snapshot(home),before);
  return {build,repeatedTarget,compatibleControl:control.status,task,calls,tokens,turns,unchangedFiles:Object.keys(before).length,independentCheck:expected,received};
}

const rows=[];
for(const [i,root] of process.argv.slice(2).entries()){
  for(const seat of ['1','2'])rows.push(await audit(root,seat,['03','04 trial','04 final'][i]));
}
console.log(JSON.stringify(rows,null,2));
