// Rebuild the exact paid saves in an isolated studio. References include
// local paths. Resolve each parent locally and verify the replayed receipts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [src,dest,kit]=process.argv.slice(2).map(s=>resolve(s));
const load=file=>import(pathToFileURL(resolve(kit,file)));
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
for(const seat of ['1','2']){
  const home=resolve(dest,seat);
  mkdirSync(home,{recursive:true});
  Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:resolve(home,'art'),SQLITE_PATH:resolve(home,'game.sqlite'),MOJULO_KEPT:'off',MOJULO_UI_NO_FETCH:'1'});
  const read=name=>JSON.parse(readFileSync(resolve(src,seat,name),'utf8'));
  const log=read('log.json').filter(c=>c.turn<3);
  assert.deepEqual(log.map(c=>[c.turn,c.exit]),[[1,0],[1,0],[2,0],[2,0]]);
  const {modelWork}=await load('lib/machine/model-work.mjs');
  const {editionWork}=await load('lib/machine/edition-work.mjs');
  const {paintingEdition}=await load('lib/graph/visual-development/edition.js');
  const refs=[];
  for(const [i,c] of [read('seed-log.json')[0],log[1],log[3]].entries()){
    const q=JSON.parse(c.argv.at(-1));
    const w=(q.args??q).work;
    if(i)w.from=refs.at(-1);
    const reply=seat==='1'?await modelWork({work:w}):await editionWork({work:w},{},paintingEdition);
    const old=read(i?'reply'+c.n+'.txt':'seed-reply1.txt');
    if(i){
      assert.deepEqual({...reply.evidence,parent:null},{...old.evidence,parent:null});
      assert.equal(reply.evidence.parent,refs.at(-1));
      assert.equal(reply.watchEdits,i);
    }
    if(i===2){
      assert.deepEqual({...reply.savedWatch,base:null},{...old.savedWatch,base:null});
      assert.equal(reply.savedWatch.base,refs[0]);
    }
    refs.push(reply.from);
  }
  writeFileSync(resolve(home,'refs.json'),JSON.stringify(refs));
}
