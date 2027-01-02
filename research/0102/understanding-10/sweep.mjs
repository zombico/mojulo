// Test the cost of importing pre-directory receipts separately from lookup.
// Use the original outcomes root for verification and a disposable work store.
import fs from 'node:fs';
import asyncFs from 'node:fs/promises';
import {syncBuiltinESMExports,createRequire} from 'node:module';
import {resolve,basename} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs';
await registerMojuloLoader();
const Database=createRequire(new URL('../../../control/package.json',import.meta.url))('better-sqlite3');
const root=resolve(process.argv[2]),seed=JSON.parse(fs.readFileSync(resolve(root,'seed.json')));
const studio=resolve(root,'studio'),store=resolve(studio,'work-v1'),scope=fs.readdirSync(store)[0];
const home=fs.mkdtempSync(resolve(tmpdir(),'import-')),art=resolve(studio,'art');
Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:art,SQLITE_PATH:':memory:'});
const sync=fs.openSync,open=asyncFs.open;
let counts;
function meter(p){
  const kind=/^(work|close|reason)_[a-f0-9]{64}$/.exec(basename(String(p)))?.[1];
  if(kind)counts[kind]++;
  else if(String(p).startsWith(art+'/'))counts.asset++;
}
fs.openSync=function(p,...args){meter(p);return sync(p,...args)};
asyncFs.open=async function(p,...args){meter(p);return open(p,...args)};
syncBuiltinESMExports();
try{
  const {modelWork}=await import('../../../control/lib/machine/model-work.mjs');
  const {editionWork}=await import('../../../control/lib/machine/edition-work.mjs');
  const dir=resolve(home,'work-v1',scope),results=[];
  fs.mkdirSync(dir,{recursive:true});
  for(const period of [1,10,100]){
    const refs=Object.values(seed).flatMap(h=>[...h.refs.slice(0,8*period+1),...h.neighbours]);
    for(const ref of refs)fs.copyFileSync(resolve(store,scope,ref),resolve(dir,ref));
    const file=resolve(dir,'discovery.sqlite');
    fs.rmSync(file,{force:true});
    const reset=()=>counts={work:0,close:0,reason:0,asset:0};
    reset();
    // A miss triggers the entire one-time import, with no matching asset reads.
    assert.equal((await modelWork({work:{find:'copper ridge'}})).status,'no match');
    assert.deepEqual(counts,{work:refs.length,close:0,reason:0,asset:0});
    const imported={...counts};
    const db=new Database(file);
    const count=table=>db.prepare('SELECT count(*) FROM '+table).pluck().get();
    const tips=count('tips'),terms=count('terms');
    assert.equal(count('revisions'),refs.length);
    assert.equal(tips,10);
    db.close();
    const {simulateConcept}=await import('../../../control/lib/world/concept.js');
    const {behavior}=await import('../../../control/lib/machine/recognition.mjs');
    const {createHash}=await import('node:crypto');
    const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const snapshot=()=>[dir,art].flatMap(d=>fs.readdirSync(d,{recursive:true})
      .filter(f=>fs.statSync(resolve(d,f)).isFile()&&!f.includes('discovery.sqlite'))
      .sort().map(f=>[f,digest(resolve(d,f))]));
    const before=snapshot(),warm=[];
    for(const [medium,h] of Object.entries(seed)){
      const sim=medium==='dispatch';
      const call=find=>sim?modelWork({work:{find}}):editionWork({work:{find}},{});
      const live=[h.refs[8*period],...h.neighbours];
      const sources=live.map(ref=>JSON.parse(fs.readFileSync(resolve(dir,ref))));
      const [first]=sources;
      const observed=r=>sim?simulateConcept({...r.recipe.model,every:1}).trace:{
        png:digest(r.files['painting.png']),layers:r.report.parts.map(({id,visible,at,mw,mh})=>[id,visible,at,mw,mh])};
      const initial=observed(first.result),facts=behavior(first.result);
      const response=[];
      for(const {title,result:r} of sources){
        assert.equal(title,first.title);
        assert.deepEqual(observed(r),initial);
        assert.deepEqual(behavior(r),facts);
        if(sim){
          const m=structuredClone(r.recipe.model);
          m.initial.load=6;
          response.push(simulateConcept(m).trace.at(-1).state.paperCost);
        }else{
          // Count opaque rectangle cells after moving the foreground, without the renderer.
          const cells=new Map();
          for(const {id,marks,offset:[dx,dy]=[0,0]} of r.recipe.rehearse.painting.layers){
            for(const {points:[[x,y],,[right,bottom]]} of marks)
              for(let i=x;i<right;i++)for(let j=y;j<bottom;j++)
                cells.set((j+dy)*160+i+dx-(id==='boat'?22:0),id);
          }
          response.push([...cells.values()].filter(id=>id==='tower').length);
        }
      }
      assert.deepEqual(response,sim?[216,180,144,198,198]:[484,88,352,242,242]);
      for(const clue of ['Untitled',facts]){
        reset();
        const tie=await call(clue);
        assert.equal(tie.status,'ambiguous');
        assert.equal(tie.choices.length,5);
        assert.deepEqual(counts,{work:0,asset:0,close:0,reason:0});
      }
      const checks=[];
      for(const [effect,matches,index] of [
        [sim?[180,216]:[0,484],1,0],[sim?[180,144]:[0,352],1,2],
        [sim?[65,78]:[32,64],5],[sim?[180,198]:[0,242],2],[sim?[180,200]:[0,300],0]
      ]){
        reset();
        const r=await call(sim?{set:[5,6],effect}:{move:[-22,0],effect});
        assert.equal(r.status,matches===1?'found':matches?'ambiguous':'no match');
        assert.equal(r.matches,matches);
        assert.equal(r.saved,false);
        assert.equal(r.tested,sim?5:25);
        if(matches===1)assert.equal(r.from,live[index]);
        else assert(!JSON.stringify(r).includes('work_'));
        assert.deepEqual(counts,{work:5,asset:sim?0:25,close:0,reason:0});
        checks.push({effect,matches,index,tested:r.tested,...counts});
      }
      warm.push({medium,facts,identical:live.length,steps:sim?initial.length:undefined,png:initial.png,response,checks});
    }
    assert.deepEqual(snapshot(),before);
    results.push({period,imported,tips,terms,warm});
  }
  console.log(JSON.stringify(results,null,2));
}finally{fs.rmSync(home,{recursive:true,force:true})}
