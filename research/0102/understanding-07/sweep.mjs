// Matched reads across every close. Same validation as work owners, same
// local work directories. The first period has one extra exception.
import {readFileSync,writeFileSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs';
await registerMojuloLoader();
const dest=resolve(process.argv[2]);
process.env.BOOK_METER=resolve(dest,'sweep-opens.jsonl');
await import('./meter.mjs');
const {modelWork}=await import('../../../control/lib/machine/model-work.mjs');
const {editionWork}=await import('../../../control/lib/machine/edition-work.mjs');
const {paintingEdition}=await import('../../../control/lib/graph/visual-development/edition.js');
const rows=[];
for(const medium of ['dispatch','harbour']){
  const home=resolve(dest,medium),sim=medium==='dispatch';
  Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:resolve(home,'art')});
  const {refs}=JSON.parse(readFileSync(resolve(home,'seed.json')));
  const call=work=>sim?modelWork({work}):editionWork({work},{},paintingEdition);
  const primary=sim?'paperCost':'visible.tower',secondary=sim?'tapeCost':'visible.flag',absent=sim?'shipped':'visible.boat';
  for(let p=1;p<=100;p++){
    const from=refs[p*8];
    const operations={inspect:{},first:{metacontext:{name:primary}},latest:{metacontext:{name:secondary}},
      absent:{metacontext:{name:absent}},close:{metacontext:{close:true}}};
    for(const [action,op] of Object.entries(operations)){
      rmSync(process.env.BOOK_METER,{force:true});
      const r=await call({from,...op});
      const files=readFileSync(process.env.BOOK_METER,'utf8').trim().split('\n').map(l=>JSON.parse(l));
      const cold=files.filter(f=>f.kind==='reason'||f.kind==='close');
      assert.equal(r.closedPeriods,p);
      assert.equal(files.filter(f=>f.kind==='work').length,1);
      assert.deepEqual(cold.map(f=>f.kind),['first','latest'].includes(action)?['reason']:action==='close'?['close']:[]);
      if(action==='first')assert.equal(r.note.period,1);
      if(action==='latest'){assert.equal(r.note.period,p);assert.equal(r.note.edit,4)}
      if(action==='absent')assert.equal(r.recorded,false);
      if(action==='close')assert.equal(r.close.period,p);
      rows.push({medium,p,action,warm:files.filter(f=>f.kind==='work')[0].bytes,bytes:Buffer.byteLength(JSON.stringify(r)),
        cold:cold.length});
    }
  }
}
for(const medium of ['dispatch','harbour'])for(const action of ['inspect','first','latest','absent','close']){
  const batch=rows.filter(r=>r.medium===medium&&r.action===action);
  assert.equal(batch.length,100);
  console.log(medium,action,batch.reduce((a,r)=>a+r.cold,0),[1,2,10,50,100].map(p=>batch[p-1].bytes));
}
writeFileSync(resolve(dest,'sweep.json'),JSON.stringify(rows));
