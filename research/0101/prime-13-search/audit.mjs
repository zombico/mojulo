// Replay the visitors' freely chosen lookup strings on an installed package.
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]);
const load=f=>import(pathToFileURL(resolve(root,f)));
const home=mkdtempSync(resolve(tmpdir(),'relationships-'));
process.on('exit',()=>rmSync(home,{recursive:true,force:true}));
process.chdir(root);
for(const k of Object.keys(process.env))if(k.startsWith('MOJULO_'))delete process.env[k];
Object.assign(process.env,{HOME:home,SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_DATA_DIR:home,
  MOJULO_PACKS:'creative',MOJULO_KEPT:'off',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1'});
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const server=await load('lib/mcp/server.js');
await server.ensureToolsRegistered();
const records=file=>new URL('records/'+file+'.json',import.meta.url);
const visits=JSON.parse(readFileSync(records('visits')));
const scores=[];
for(const {arm,seat,task,calls} of visits){
  for(const {match,n} of calls){
    if(!match)continue;
    const response=await server.getRegisteredTool('forward_context').handler({dependencies:{intent:match.intent}},{});
    const {tool,field,relation,inspect}=JSON.parse(response.content[0].text);
    const right=tool===(task==='crossing'?'design_game':'run_experiment_sweep')&&field==='work';
    if(arm==='D')assert.deepEqual([tool,field,relation],[match.owner,match.field,match.relation]);
    scores.push({arm,seat,n,tool,field,relation,right,hasRead:!!inspect});
  }
}
writeFileSync(records('replay'),JSON.stringify(scores,null,2)+'\n');
console.log('Matched',scores.filter(s=>s.right).length,'of',scores.length);
process.exit(0);
