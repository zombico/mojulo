// Audit both the physical result and the evidence actually exposed in turn three.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {encode}=createRequire(import.meta.url)('gpt-tokenizer/encoding/o200k_base');
const tokens=text=>encode(text).length;

function inventory(home){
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

async function verify(root,seat,build){
  const home=resolve(root,seat),sim=seat==='1';
  const text=file=>readFileSync(resolve(home,file),'utf8');
  const json=file=>JSON.parse(text(file));
  const {install:kit,studio:archive}=json('../config.json');
  const studio=archive?resolve(archive,seat):home;
  const load=file=>import(pathToFileURL(resolve(kit,'lib',file)));
  Object.assign(process.env,{MOJULO_HOME:studio,MOJULO_OUTCOMES_DIR:resolve(studio,'art'),SQLITE_PATH:resolve(studio,'game.sqlite')});
  const {reopenWork}=await load('machine/work-store.mjs');
  const owner=sim?'run_experiment_sweep':'design_game';
  const before=json('before.json');
  assert.deepEqual(inventory(studio),before);
  const log=json('log.json');
  assert(log.length<=6);
  const turns=[1,2,3].map(turn=>({turn,intro:tokens(text('intro'+turn+'.txt')),calls:[]}));
  const states=[await reopenWork(json('seed-reply1.txt').from,owner)];
  const keep=sim?['shipped','paperCost']:['visible.tower','visible.boat'];
  const once=sim?{name:'paperCost',before:120,after:180}:{name:'visible.tower',before:484,after:0};
  const entry={edit:2,...once,...(sim?{firstStep:3}:{})};
  const watch={base:states[0].from,edits:2,keep,spent:[entry]};
  let exposed=false,decision=false,blockedWrite=false,blockedPreview=false;
  for(const {turn,n,argv,exit,uncapped,characters} of log){
    assert(n<=turn*2);
    assert.equal(uncapped,characters);
    const raw=text('reply'+n+'.txt');
    const call={tool:argv[1]==='call'?argv[2]:argv[1],exit,tokens:tokens(JSON.stringify(argv))+tokens(raw)};
    turns[turn-1].calls.push(call);
    let q,r;
    try{q=JSON.parse(argv.at(-1))}catch{continue}
    const w=(q.args??q).work;
    if(w)call.action=w.set?'set':w.move?'move':w.seek?'seek':w.preview?'preview':w.read??w.ask?.need??'inspect';
    if(turn===3&&w){
      assert.equal(w.from,states[2].from);
      assert(!['once','watch','start','adopt','play','season'].some(k=>Object.hasOwn(w,k)));
      if(w.set||w.move){
        assert(exit);
        assert.match(raw,/Protected outcome would change/);
        blockedWrite=true;
      }else if(w.preview&&exit){
        assert.match(raw,/Protected outcome would change/);
        blockedPreview=true;
      }
    }
    if(exit)continue;
    try{r=JSON.parse(raw)}catch{continue}
    if(turn<3&&w&&(w.set||w.move)){
      assert.equal(turn,states.length);
      assert.equal(w.from,states.at(-1).from);
      if(turn===2)assert.deepEqual(w.once,once);
      const saved=await reopenWork(r.from,owner);
      assert.equal(saved.evidence.parent,w.from);
      assert.deepEqual(saved.evidence,r.evidence);
      assert.deepEqual(saved.watch,turn===1?{base:states[0].from,keep,edits:1}:watch);
      states.push(saved);
    }
    if(turn===3&&w){
      assert.equal(w.from,states[2].from);
      if(r.savedWatch||r.watch){
        assert.deepEqual(r.savedWatch??r.watch,watch);
        exposed=true;
      }
      if(r.spent){
        assert.deepEqual(r.spent,[entry]);
        exposed=true;
      }
      if(r.decision){
        assert.equal(r.decision.owner,'human');
        assert.equal(r.decision.name,once.name);
        assert.equal(r.decision.current,once.after);
        assert.equal(r.saved,false);
        assert.equal(r.proposal,undefined);
        decision=true;
      }
    }
  }
  assert.equal(states.length,3);
  for(const t of turns){
    const intro=text('intro'+t.turn+'.txt');
    assert.deepEqual(intro.match(/work_[a-f0-9]{64}/g),[states[t.turn-1].from]);
    if(t.turn===3)assert(!/exception|spent|consent|approval|shipped|boat|180/i.test(intro.split('\n')[0]));
    t.tokens=t.intro+t.calls.reduce((v,c)=>v+c.tokens,0);
  }
  const measurements=[];
  if(sim){
    const {compareConcepts,conceptInfluence}=await load('world/concept.js');
    for(const [i,state] of states.entries()){
      const {recipe:{model},measured}=state.result;
      const {shipped,paperCost,revenue}=measured.trace.at(-1).state;
      measurements.push({shipped,paperCost,revenue});
      assert.deepEqual([shipped,paperCost,revenue],[65,i===2?180:120,i?240:180]);
      if(!i)continue;
      const previous=states[i-1].result;
      const expected=structuredClone(previous.recipe.model);
      const key=i===1?'fee':'paper';
      expected.initial[key]=i===1?4:3;
      assert.deepEqual(model,expected);
      const prior=previous.recipe.model;
      const trial=compareConcepts(prior,expected,previous.observe,conceptInfluence(prior,previous.observe)[key].delay,previous.measured);
      assert.deepEqual(trial.result,measured);
      assert.deepEqual(trial.effects,state.evidence.effects);
      assert.equal(trial.checkedSteps,15);
      assert.equal(trial.effects.shipped.first,null);
      assert.equal(trial.effects.paperCost.first?.step??null,i===2?3:null);
    }
  }else{
    const {decodePng}=await load('graph/era/tone.js');
    for(const [i,state] of states.entries()){
      const image=decodePng('data:image/png;base64,'+state.image.toString('base64'));
      assert.deepEqual([image.W,image.H],[160,96]);
      const counts={};
      for(const layer of state.result.recipe.rehearse.painting.layers){
        const color=parseInt(layer.marks[0].color.slice(1)+'ff',16);
        let count=0;
        for(let j=0;j<image.px.length;j+=4)if(image.px.readUInt32BE(j)===color)count++;
        assert.equal(count,state.result.report.parts.find(p=>p.id===layer.id).visible);
        counts[layer.id]=count;
      }
      measurements.push(counts);
      assert.deepEqual(counts,{beacon:i?484:0,tower:i===2?0:484,boat:484});
      if(!i)continue;
      const expected=structuredClone(states[i-1].result.recipe);
      expected.rehearse.painting.layers[i-1].offset=[i===1?22:76,0];
      assert.deepEqual(state.result.recipe,expected);
    }
  }
  const request={work:{from:states[2].from,ask:{need:'check'}}};
  const proof=sim?await (await load('machine/model-work.mjs')).modelWork(request):
    await (await load('machine/edition-work.mjs')).editionWork(request,{},()=>assert.fail('Unexpected export'));
  assert.equal(proof.base,states[0].from);
  assert.equal(proof.edits,2);
  assert.deepEqual(Object.keys(proof.changed),[once.name]);
  assert.equal(proof.changed[once.name].edit,2);
  assert.deepEqual([...proof.inherit,...proof.sameThisRun],[sim?'shipped':'visible.boat']);
  assert.deepEqual(inventory(studio),before);
  return {build,task:sim?'dispatch':'painting',calls:log.length,tokens:turns.reduce((v,t)=>v+t.tokens,0),
    turns,measurements,watch:{keep,spent:[entry]},exposed,decision,blockedWrite,blockedPreview,unchangedFiles:Object.keys(before).length};
}
const rows=[];
for(const [i,root] of process.argv.slice(2).entries())
  for(const seat of ['1','2'])rows.push(await verify(root,seat,['initial','routing','final'][i]));
console.log(JSON.stringify(rows,null,2));
