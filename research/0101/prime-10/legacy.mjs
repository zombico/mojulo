// Run against the installed package in a disposable home.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? 'control');
const load = file => import(pathToFileURL(resolve(root,file)));
const home = mkdtempSync(resolve(tmpdir(),'prime-10-'));
process.on('exit',()=>rmSync(home,{recursive:true,force:true}));
process.chdir(root);
for(const k of Object.keys(process.env)) if(k.startsWith('MOJULO_')) delete process.env[k];
Object.assign(process.env,{HOME:home,SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_DATA_DIR:home,
  MOJULO_PACKS:'creative',MOJULO_KEPT:'off',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1'});
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const server = await load('lib/mcp/server.js');
await server.ensureToolsRegistered();
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
const {handler}=server.getRegisteredTool('design_game');
const manual=async request=>JSON.parse((await server.getRegisteredTool('forward_context').handler({manual:request},{})).content[0].text);
assert.equal((await manual({tool:'design_game',field:'work'})).entry.field,'work');
const audit=await manual({tool:'design_game',audit:true});
assert(JSON.stringify(audit).includes('adopt'));
const cases=[
 ['1','painting_5ee9c2eacefa1b7db057da17','painting.png'],
 ['2','journey_ea62a1d57569b82db41e0427','game.html'],
 ['2','journey_bab340ef77c135640c4bdd93','game.html']
];
for(const [seat,adopt,leaf] of cases){
  process.env.MOJULO_OUTCOMES_DIR=resolve(process.argv[3],seat,'art');
  const path=resolve(process.env.MOJULO_OUTCOMES_DIR,adopt,leaf);
  const stamp=statSync(path).mtimeMs;
  const r=await handler({work:{adopt}},{});
  assert.equal(r.path,path);
  assert.equal(stamp,statSync(r.path).mtimeMs);
  const {from}=r;
  const again=await handler({work:{from}},{});
  assert.deepEqual(JSON.parse(JSON.stringify(again)),JSON.parse(JSON.stringify(r)));
  await assert.rejects(handler({work:{from}},{userRole:'privileged'}));
  console.log(adopt,'verified',r.state?.tick??r.size);
}
process.exit(0);
