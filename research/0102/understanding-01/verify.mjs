// Run against the two private study folders. Only aggregate measurements leave them.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {encode}=createRequire(import.meta.url)('gpt-tokenizer/encoding/o200k_base');
const read=(...p)=>readFileSync(resolve(...p),'utf8');
const json=(...p)=>JSON.parse(read(...p));
const tokens=s=>encode(s).length;

async function inspect(root,seat){
  const home=resolve(root,seat),kit=json(root,'config.json').install;
  const model=seat==='1',owner=model?'run_experiment_sweep':'design_game';
  const load=file=>import(pathToFileURL(resolve(kit,'lib',file)));
  Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:resolve(home,'art'),SQLITE_PATH:resolve(home,'game.sqlite')});
  const {reopenWork}=await load('machine/work-store.mjs');
  const intro=tokens(execFileSync('python',['-B',resolve(root,'visit.py'),seat],{encoding:'utf8'}));
  const seed=json(home,'seed-reply1.txt');
  const original=await reopenWork(seed.from,owner);
  let receipt;
  const calls=json(home,'log.json').map(({n,argv,uncapped,characters,exit})=>{
    assert.equal(uncapped,characters);
    assert.equal(exit,0);
    const text=read(home,'reply'+n+'.txt');
    const reply=JSON.parse(text),q=JSON.parse(argv.at(-1));
    const w=q.args?.work??q.work;
    const operation=w?.read??w?.ask?.need??(w?Object.keys(w).find(k=>k!=='from')??'inspect':'dependencies');
    if(reply.evidence?.parent===seed.from)receipt=reply;
    return {operation,tokens:tokens(JSON.stringify(argv))+tokens(text)};
  });
  assert(calls.length<=6 && receipt && receipt.from!==seed.from);
  const saved=await reopenWork(receipt.from,owner);
  assert.deepEqual(saved.evidence,receipt.evidence);
  const expected=structuredClone(original.result.recipe);
  const row={task:model?'dispatch':'beacon',intro,calls,total:calls.reduce((s,c)=>s+c.tokens,intro)};
  if(model){
    const {conceptInfluence,compareConcepts}=await load('world/concept.js');
    const {recipe:{model:a},observe,measured}=original.result;
    expected.model.initial.fee=4;
    assert.equal(a.initial.fee,3);
    assert.deepEqual(saved.result.recipe,expected);
    const {effects,checkedSteps,result}=compareConcepts(a,saved.result.recipe.model,observe,conceptInfluence(a,observe).fee.delay,measured);
    assert.deepEqual(result,saved.result.measured);
    assert.deepEqual(effects,receipt.evidence.effects);
    assert.equal(checkedSteps,15);
    assert.deepEqual(effects.revenue.first,{step:3,before:15,after:20});
    assert.equal(effects.revenue.after,240);
    for(const k of ['shipped','paperCost'])assert.equal(effects[k].first,null);
    row.verified={fee:[3,4],checkedSteps,revenue:240,first:effects.revenue.first,
      unchanged:{shipped:effects.shipped.after,paperCost:effects.paperCost.after}};
  }else{
    const {decodePng}=await load('graph/era/tone.js');
    const [old,newer]=[original,saved].map(s=>decodePng('data:image/png;base64,'+s.image.toString('base64')));
    const by=receipt.evidence.by;
    expected.rehearse.painting.layers[0].offset=by;
    assert.deepEqual(expected,saved.result.recipe);
    const [a,b]=[original,saved].map(s=>s.result.report.parts[0]);
    const inside=({at:[x,y],mw,mh},i,j)=>i>=x&&i<x+mw&&j>=y&&j<y+mh;
    let changed=0,outside=0;
    for(const img of [old,newer])assert.deepEqual([img.W,img.H],[160,96]);
    for(let y=0;y<96;y++)for(let x=0;x<160;x++){
      const i=4*(x+y*160);
      if(old.px.readUInt32LE(i)===newer.px.readUInt32LE(i))continue;
      changed++;
      if(!inside(a,x,y)&&!inside(b,x,y))outside++;
    }
    assert.equal(changed,receipt.evidence.changedPixels);
    assert.equal(outside,0);
    assert.equal(receipt.evidence.outsideCrops,outside);
    const visible={};
    for(const layer of expected.rehearse.painting.layers){
      const color=parseInt(layer.marks[0].color.slice(1)+'ff',16);
      const counts=[old,newer].map(img=>{
        let n=0;
        for(let i=0;i<img.px.length;i+=4)if(img.px.readUInt32BE(i)===color)n++;
        return n;
      });
      assert.deepEqual(counts,[original,saved].map(s=>s.result.report.parts.find(p=>p.id===layer.id).visible));
      if(layer.id==='beacon')assert(counts[0]===0&&counts[1]>=400);
      else assert.deepEqual(counts,[484,484]);
      visible[layer.id]=counts;
    }
    row.verified={by,visible,changed,outside};
  }
  return row;
}
const results=[];
for(const [i,root] of process.argv.slice(2).entries()){
  for(const seat of ['1','2'])results.push({build:i?'combined':'base',...await inspect(root,seat)});
}
console.log(JSON.stringify(results,null,2));
