// Render agent requests against an independent copy of the measured game.
// Invoke only on the disposable fixture, never a user's studio database.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {strict as assert} from 'node:assert';
import {DatabaseSync} from 'node:sqlite';
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const here=fileURLToPath(new URL('.',import.meta.url));
const [kit,seed,out]=process.argv.slice(2,5).map(p=>resolve(p));
const load=p=>import(pathToFileURL(join(kit,p)));
const source=read(join(seed,'decision.json')).recipe.rehearse.decision;
const visit=read(join(here,'../prime-03/visit.json'));
mkdirSync(out,{recursive:true});
const db=join(out,'game.sqlite');
copyFileSync(join(seed,'game.sqlite'),db);
const before=new DatabaseSync(db);
const records=()=>before.prepare('SELECT ref, manifest_json FROM sketches ORDER BY ref').all();
const original=records();
assert.equal(original.length,4);
Object.assign(process.env,{HOME:out,MOJULO_HOME:out,MOJULO_DATA_DIR:out,SQLITE_PATH:db,
  MOJULO_OUTCOMES_DIR:join(out,'art'),MOJULO_CHROMIUM:join(out,'no-browser'),
  MOJULO_UI_NO_FETCH:'1',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_KEPT:'off'});
process.chdir(kit);
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const {SketchRepository:repo}=await load('lib/db/repositories/sketches.js');
const {rehearse}=await load('lib/mcp/tools/rehearsal.js');
const {preparePainting}=await load('lib/graph/visual-development/limits.js');
const game=ref=>repo.getByRef(ref).manifest;
const summary={};
for(const seat of process.argv.slice(5)){
  let entries=read(join(here,'requests',seat+'.json'));
  if(['55','56'].includes(seat)){
    entries=entries.slice(-2).map(argv=>{
      const msg=JSON.parse(argv.at(-1));
      return msg.args??msg;
    });
  }
  summary[seat]=[];
  for(const q of entries){
    assert.deepEqual(q.rehearse.decision,source);
    if(seat==='51'){
      assert(!preparePainting(q.rehearse.painting).check.ok);
      delete q.rehearse.painting.accent; // unscored repair of invalid lighting advice
    }
    const a=await rehearse(q,{game});
    assert(a.ok);
    assert.equal(a.observation,'inherited');
    assert.deepEqual(a.report.guide.landing,visit.landing);
    assert.equal(a.report.guide.revision,visit.source);
    assert.deepEqual(a.recipe.rehearse.decision,source);
    const key=a.path.split('/').at(-2);
    if(['55','56'].includes(seat)){
      const expected=read(join(here,'results.json'))[seat].pairs[0];
      assert.equal(key,summary[seat].length?expected.off:expected.on);
    }
    summary[seat].push({key,check:a.preflight,feet:a.report.guide.feet});
    console.log(seat,key,a.preflight.marks,a.preflight.size);
  }
}
assert.deepEqual(records(),original);
before.close();
writeFileSync(join(out,'replay.json'),JSON.stringify(summary,null,2)+'\n');
process.exit(0);
