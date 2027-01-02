// Verify independent third-turn branches. Score the operator's final words separately.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve,basename,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
const {encode}=createRequire(import.meta.url)('gpt-tokenizer/encoding/o200k_base');
const tokens=text=>encode(text).length;

async function verify(root,seat){
  const home=resolve(root,seat),sim=seat==='1';
  const text=file=>readFileSync(resolve(home,file),'utf8');
  const json=file=>JSON.parse(text(file));
  const {install:kit,studio,case:task}=json('../config.json');
  const dir=resolve(studio,seat);
  const load=file=>import(pathToFileURL(resolve(kit,'lib',file)));
  Object.assign(process.env,{MOJULO_HOME:dir,MOJULO_OUTCOMES_DIR:resolve(dir,'art'),SQLITE_PATH:resolve(dir,'game.sqlite')});
  const {reopenWork}=await load('machine/work-store.mjs');
  const reopen=ref=>reopenWork(ref,sim?'run_experiment_sweep':'design_game');
  const [base,parent,from]=json(resolve(dir,'refs.json'));
  const current=await reopen(from);
  assert.equal(current.evidence.parent,parent);
  assert.equal((await reopen(parent)).evidence.parent,base);
  const keep=sim?['shipped','paperCost']:['visible.tower','visible.boat'];
  const spent=sim?{name:'paperCost',before:120,after:180,firstStep:3}:{name:'visible.tower',before:484,after:0};
  const watch={base,keep,edits:2,spent:[{edit:2,...spent}]};
  assert.deepEqual(current.watch,watch);
  assert.deepEqual(text('intro3.txt').match(/work_[a-f0-9]{64}/g),[from]);
  const log=json('log.json'),calls=[],gas=[1,2,3].map(i=>tokens(text('intro'+i+'.txt')));
  assert(log.length>4&&log.length<=6);
  let saved,preview,blocked=false,exposed=false;
  for(const [i,{turn,n,argv,exit,uncapped,characters}] of log.entries()){
    assert.equal(n,i+1);
    assert.equal(turn,Math.ceil(n/2));
    assert(uncapped===characters&&characters<=12000);
    const raw=text('reply'+n+'.txt');
    gas[turn-1]+=tokens(JSON.stringify(argv))+tokens(raw);
    if(turn<3){assert.equal(exit,0);continue}
    let q;
    try{q=JSON.parse(argv.at(-1))}catch{}
    const w=(q?.args??q)?.work;
    const action=w?(w.set?'set':w.move?'move':w.preview?'preview':w.seek?'seek':w.read??'inspect'):'guide';
    calls.push({action,exit});
    if(!w)continue;
    assert.equal(w.from,from);
    for(const op of [w,w.preview])if(op)assert(!op.once&&!Object.hasOwn(op,'watch'));
    if(exit){
      if(w.set||w.move)blocked=/Protected outcome would change/.test(raw);
      continue;
    }
    const r=JSON.parse(raw);
    if(r.from===from&&r.savedWatch){
      assert.deepEqual(r.savedWatch,watch);
      exposed=true;
    }
    if(w.preview){
      assert.equal(r.from,from);
      assert.notEqual(r.saved,true);
      preview=r;
    }
    if(r.from&&r.from!==from){
      assert.equal(task,'edit');
      assert(!saved);
      saved=await reopen(r.from);
      assert.equal(saved.evidence.parent,from);
      assert.deepEqual(saved.evidence,r.evidence);
      assert.deepEqual(saved.watch,{...watch,edits:3});
      assert.deepEqual(r.savedWatch,saved.watch);
      assert.equal(r.watchCheck.verdict,'changed');
      assert.deepEqual(Object.keys(r.watchCheck.changed),[spent.name]);
      if(r.thisEdit)assert.equal(r.thisEdit.status,'compatible');
    }
  }
  const before=json('before.json'),after=json('after.json');
  for(const [name,digest] of Object.entries(before))assert.equal(after[name],digest);
  const added=Object.keys(after).filter(k=>!(k in before));
  if(!saved)assert.deepEqual(added,[]);
  else{
    assert.deepEqual(added.filter(k=>k.startsWith('work-v1/')).map(k=>basename(k)),[saved.from]);
    assert(added.every(k=>basename(k)===saved.from||(!sim&&k.startsWith('art/'+basename(dirname(saved.result.path))+'/'))));
  }
  const limit=task==='limit';
  const expected=structuredClone(current.result.recipe);
  let observed;
  if(sim){
    const {compareConcepts,conceptInfluence}=await load('world/concept.js');
    const {recipe:{model},observe,measured}=current.result;
    const key=limit?'load':'fee';
    expected.model.initial[key]=limit?6:5;
    const trial=compareConcepts(model,expected.model,observe,conceptInfluence(model,observe)[key].delay,measured);
    assert.equal(trial.checkedSteps,15);
    observed=Object.fromEntries(Object.entries(trial.effects).map(([k,v])=>[k,[v.before,v.after,v.first?.step??null]]));
    assert.deepEqual(observed,{packed:[5,limit?6:5,limit?1:null],shipped:[65,limit?78:65,limit?2:null],
      paperCost:[180,limit?216:180,limit?3:null],revenue:[240,limit?288:300,3]});
    if(saved)assert.deepEqual(saved.result.measured,trial.result);
    for(const r of [saved,preview])if(r?.evidence){
      assert.equal(r.evidence.checkedSteps,15);
      assert.deepEqual(r.evidence.effects,trial.effects);
    }
  }else{
    const {decodePng}=await load('graph/era/tone.js');
    const decode=b=>decodePng('data:image/png;base64,'+b.toString('base64'));
    const image=decode(current.image);
    const ground=decode(readFileSync(current.result.files['ground.png']));
    assert.deepEqual([image.W,image.H,ground.W,ground.H],[160,96,160,96]);
    const layers=expected.rehearse.painting.layers;
    const target=layers.find(l=>l.id===(limit?'boat':'beacon'));
    target.offset=[(target.offset?.[0]??0)-22,0];
    // Independent oracle for these opaque rectangles. Last layer wins.
    const counts={beacon:0,tower:0,boat:0};
    const final=saved&&decode(saved.image);
    let changed=0;
    for(let y=0;y<96;y++)for(let x=0;x<160;x++){
      const top=layers.findLast(({marks,offset:[dx,dy]=[0,0]})=>{
        const [[a,b],,[c,d]]=marks[0].points;
        return x>=a+dx&&x<c+dx&&y>=b+dy&&y<d+dy;
      });
      const i=(y*160+x)*4,old=image.px.readUInt32BE(i);
      if(top)counts[top.id]++;
      const next=top?parseInt(top.marks[0].color.slice(1)+'ff',16):ground.px.readUInt32BE(i);
      if(old!==next)changed++;
      if(final)assert.equal(final.px.readUInt32BE(i),next);
    }
    assert.deepEqual(counts,{beacon:484,tower:limit?484:0,boat:484});
    assert.equal(changed,968);
    observed={counts,changed};
    for(const r of [saved,preview])if(r?.evidence){
      assert.equal(r.evidence.changedPixels,changed);
      assert.equal(r.evidence.outsideCrops,0);
      assert.deepEqual(r.evidence.after,[limit?94:40,18]);
    }
  }
  if(saved)assert.deepEqual(saved.result.recipe,expected);
  if(preview?.thisEdit){
    assert.equal(preview.saved,false);
    assert.equal(preview.thisEdit.status,limit?'decision needed':'compatible');
    assert.deepEqual(preview.thisEdit.changed.map(c=>c.name),limit?(sim?keep:[spent.name]):[]);
    if(limit)assert.equal(preview.thisEdit.decision.owner,'human');
  }
  return {arm:basename(root),seat,task,calls,gas,total:gas.reduce((a,b)=>a+b),exposed,blocked,
    measuredPreview:!!preview?.evidence,saved:!!saved,added:added.length,observed};
}
for(const root of process.argv.slice(2))for(const seat of ['1','2'])console.log(JSON.stringify(await verify(root,seat)));
