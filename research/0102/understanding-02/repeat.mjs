// Replay the exact edit pattern that exposed the reset, independently of
// whether a new operator chooses to repeat or omit the same watch.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const kit=resolve(process.argv[2]);
const load=file=>import(pathToFileURL(resolve(kit,file)));
const home=mkdtempSync(resolve(tmpdir(),'repeat-watch-'));
try{
  Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:resolve(home,'art'),SQLITE_PATH:':memory:'});
  await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
  const {editionWork}=await load('lib/machine/edition-work.mjs');
  const {paintingEdition}=await load('lib/graph/visual-development/edition.js');
  const call=work=>editionWork({work},{},paintingEdition);
  const layer=(id,x,color)=>({id,marks:[{tool:'fill',color,points:[[x,18],[x+22,18],[x+22,40],[x,40]]}]});
  const painting={w:160,h:96,finish:0,layers:[layer('beacon',40,'#ffaa00'),layer('tower',40,'#273c54'),layer('boat',116,'#038889')]};
  const {from}=await call({start:{rehearse:{study:'painting',painting}}});
  const watch={keep:['visible.tower','visible.boat']};
  const move=x=>({layer:'beacon',by:[x,0]});
  const b=await call({from,move:move(22),watch});
  const c=await call({from:b.from,move:move(-22),watch});
  const report=await call({from:c.from,ask:{need:'check'}});
  assert.equal(report.base,from);
  assert.equal(report.edits,2);
  assert.equal(report.verdict,'unchanged');
  assert.deepEqual(report.values,{'visible.tower':484,'visible.boat':484});
  assert.equal(c.from,(await call({from:b.from,move:move(-22)})).from);
  assert.equal(c.values['visible.beacon'],0);
  const reset=await call({from:b.from,move:move(-22),watch:{...watch,restart:true}});
  assert.equal((await call({from:reset.from,ask:{need:'check'}})).base,b.from);
  console.log('Repeated and omitted watches agree over both edits. Explicit restart covers one.');
}finally{rmSync(home,{recursive:true,force:true})}
