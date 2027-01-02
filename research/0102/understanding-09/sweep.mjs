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
    const imported=counts;
    const db=new Database(file);
    const count=table=>db.prepare('SELECT count(*) FROM '+table).pluck().get();
    const tips=count('tips'),terms=count('terms');
    assert.equal(count('revisions'),refs.length);
    assert.equal(tips,10);
    // Reproduce v1 by removing only the reserved postings. All original
    // title and field tokens, cards and parent edges remain as in 08.
    db.exec("DELETE FROM terms WHERE word GLOB '@*'; PRAGMA user_version=1");
    db.close();
    reset();
    assert.equal((await modelWork({work:{find:{falling:true}}})).status,'no match');
    assert.deepEqual(counts,{work:10,close:0,reason:0,asset:0});
    const upgrade={...counts};
    const warm=[];
    for(const [medium,h] of Object.entries(seed)){
      const sim=medium==='dispatch';
      const call=find=>sim?modelWork({work:{find}}):editionWork({work:{find}},{});
      const load=ref=>JSON.parse(fs.readFileSync(resolve(dir,ref)));
      const primary=load(h.refs[8*period]),r=primary.result;
      const fields=v=>sim?Object.keys(v.recipe.model.initial):v.report.parts.map(p=>p.id);
      for(const ref of h.neighbours){
        const other=load(ref);
        assert.equal(primary.title,other.title);
        assert.deepEqual(fields(r),fields(other.result));
      }
      if(sim)for(const ref of h.neighbours.slice(0,2)){
        const other=load(ref).result;
        assert.deepEqual(r.measured.trace.at(-1),other.measured.trace.at(-1));
        assert.notDeepEqual(r.measured.trace[1],other.measured.trace[1]);
      }
      const entries=[
        ['Untitled','ambiguous',5],[sim?'paper tape':'tower flag','ambiguous',5],
        [sim?{rising:true}:{hidden:true},'ambiguous',sim?2:4],
        [sim?{settling:true}:{partial:true},'ambiguous',2],
        [sim?{rising:true,settling:true}:{hidden:true,partial:true},'found'],
        [sim?{settling:2,rising:3}:{partial:1,hidden:1},'found'],
        [sim?{reversing:true}:{hidden:2},'ambiguous',2],
        [sim?{falling:true}:{hidden:false,partial:false},'no match'],
        [sim?'envelopes':'dusk','no match']
      ];
      for(const [query,status,choices] of entries){
        reset();
        const r=await call(query);
        assert.equal(r.status,status);
        assert.equal(r.choices?.length,choices);
        const hit=status==='found';
        if(hit)assert.equal(r.from,h.refs[8*period]);
        assert.deepEqual(counts,{work:hit?1:0,asset:hit&&!sim?5:0,close:0,reason:0});
        warm.push({medium,query,status,choices,...counts});
      }
    }
    results.push({period,imported,upgrade,tips,terms,warm});
  }
  console.log(JSON.stringify(results,null,2));
}finally{fs.rmSync(home,{recursive:true,force:true})}
