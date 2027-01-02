// Run only after the trial. Reopen every saved revision in the matching
// installation. Operator conclusions are assessed separately from the files.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {encode}=createRequire(import.meta.url)('gpt-tokenizer/encoding/o200k_base');
const text=(...parts)=>readFileSync(resolve(...parts),'utf8');
const json=(...parts)=>JSON.parse(text(...parts));
const tokens=s=>encode(s).length;

export async function inspect(root,seat,build){
  const kit=json(root,'config.json').install,home=resolve(root,seat);
  const sim=seat==='1',owner=sim?'run_experiment_sweep':'design_game';
  const load=file=>import(pathToFileURL(resolve(kit,'lib',file)));
  Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:resolve(home,'art'),SQLITE_PATH:resolve(home,'game.sqlite')});
  const {reopenWork}=await load('machine/work-store.mjs');
  const seed=json(home,'seed-reply1.txt');
  const original=await reopenWork(seed.from,owner);
  const calls=json(home,'log.json');
  assert(calls.length<=6&&calls.filter(c=>c.turn===1).length<=4);
  const turns=[1,2].map(turn=>({turn,intro:tokens(text(home,'intro'+turn+'.txt')),calls:[],saves:[]}));
  let parent=original;
  for(const {turn,n,argv,uncapped,characters,exit} of calls){
    assert.equal(uncapped,characters);
    const row=turns[turn-1];
    const raw=text(home,'reply'+n+'.txt');
    let w,reply;
    try{const q=JSON.parse(argv.at(-1));w=q.args?.work??q.work}catch{}
    try{reply=JSON.parse(raw)}catch{}
    const edit=['move','set'].find(k=>w&&Object.hasOwn(w,k));
    const op=edit??w?.read??w?.ask?.need??(w?.seek?(w.seek.target?'seek':'values'):w?'inspect':argv[1]==='call'?argv[2]:argv[1]);
    row.calls.push({op,exit,tokens:tokens(JSON.stringify(argv))+tokens(raw)});
    if(exit||!edit||!reply?.from)continue;
    assert.equal(w.from,parent.from);
    const saved=await reopenWork(reply.from,owner);
    assert.equal(saved.evidence.parent,parent.from);
    assert.deepEqual(saved.evidence,reply.evidence);
    const expected=structuredClone(parent.result.recipe);
    const facts={watchEdits:saved.watch?.edits??0};
    if(sim){
      const {conceptInfluence,compareConcepts}=await load('world/concept.js');
      const {recipe:{model},observe,measured}=parent.result;
      assert.deepEqual(Object.keys(w.set),['fee']);
      expected.model.initial.fee=w.set.fee;
      const trial=compareConcepts(model,expected.model,observe,conceptInfluence(model,observe).fee.delay,measured);
      assert.deepEqual(trial.result,saved.result.measured);
      assert.deepEqual(trial.effects,saved.evidence.effects);
      assert.equal(trial.checkedSteps,15);
      for(const k of ['shipped','paperCost'])assert.equal(trial.effects[k].first,null);
      const {revenue,shipped,paperCost}=trial.effects;
      Object.assign(facts,{fee:w.set.fee,revenue:revenue.after,first:revenue.first,stepsChecked:trial.checkedSteps,
        shipped:shipped.after,paperCost:paperCost.after});
    }else{
      const {decodePng}=await load('graph/era/tone.js');
      const images=[parent,saved].map(s=>decodePng('data:image/png;base64,'+s.image.toString('base64')));
      const [a,b]=images;
      for(const image of images)assert.deepEqual([image.W,image.H],[160,96]);
      assert.equal(w.move.layer,'beacon');
      const layers=expected.rehearse.painting.layers;
      const by=w.move.by;
      layers[0].offset=by.map((v,i)=>v+(layers[0].offset?.[i]??0));
      const parts=[parent,saved].map(s=>s.result.report.parts.find(p=>p.id==='beacon'));
      let changed=0,outside=0;
      for(let y=0;y<a.H;y++)for(let x=0;x<a.W;x++){
        const i=4*(y*a.W+x);
        if(a.px.readUInt32LE(i)===b.px.readUInt32LE(i))continue;
        changed++;
        if(!parts.some(({at:[l,t],mw,mh})=>x>=l&&x<l+mw&&y>=t&&y<t+mh))outside++;
      }
      assert.equal(outside,0);
      assert.equal(outside,saved.evidence.outsideCrops);
      assert.equal(changed,saved.evidence.changedPixels);
      const visible={};
      for(const layer of layers){
        // These three fixtures have distinct, opaque, flat fill colours.
        const color=parseInt(layer.marks[0].color.slice(1)+'ff',16);
        const counts=images.map(img=>{
          let count=0;
          for(let i=0;i<img.px.length;i+=4)if(img.px.readUInt32BE(i)===color)count++;
          return count;
        });
        assert.deepEqual(counts,[parent,saved].map(s=>s.result.report.parts.find(p=>p.id===layer.id).visible));
        if(layer.id!=='beacon')assert.deepEqual(counts,[484,484]);
        visible[layer.id]=counts;
      }
      Object.assign(facts,{by,offset:layers[0].offset,visible,changed,outside,originalPixels:b.px.equals(decodePng('data:image/png;base64,'+original.image.toString('base64')).px)});
    }
    assert.deepEqual(expected,saved.result.recipe);
    if(saved.watch){
      const request={work:{from:saved.from,ask:{need:'check'}}};
      const proof=sim?await (await load('machine/model-work.mjs')).modelWork(request):
        await (await load('machine/edition-work.mjs')).editionWork(request,{},()=>assert.fail('Unexpected render'));
      if(reply.watchCheck)assert.deepEqual(reply.watchCheck,proof);
      facts.fromOriginal=proof.base===seed.from;
      assert.equal(proof.edits,saved.watch.edits);
      assert.equal(proof.verdict,'unchanged');
      facts.reopened=[...proof.inherit,...proof.sameThisRun].sort();
    }
    row.saves.push(facts);
    parent=saved;
  }
  for(const row of turns)row.tokens=row.intro+row.calls.reduce((s,c)=>s+c.tokens,0);
  const [a,b]=turns.flatMap(t=>t.saves);
  const onTime=turns.every(t=>t.saves.length===1);
  const complete=sim?a?.revenue===240&&b?.revenue===300:
    a?.visible.beacon[1]>=400&&b?.originalPixels===true&&b.offset.every(n=>n===0);
  return {build,task:sim?'dispatch':'beacon',calls:calls.length,tokens:turns[0].tokens+turns[1].tokens,bothEdits:Boolean(complete),onTime:Boolean(complete&&onTime),turns};
}
if(import.meta.main){
  const rows=[];
  for(const [i,root] of process.argv.slice(2).entries()){
    for(const seat of ['1','2'])rows.push(await inspect(root,seat,['01','02 trial','02 final'][i]));
  }
  console.log(JSON.stringify(rows,null,2));
}
