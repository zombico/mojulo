// Run against the installed package in a disposable home.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? 'control');
const load = file => import(pathToFileURL(resolve(root,file)));
const home = mkdtempSync(resolve(tmpdir(),'prime-09-'));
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
import {readFileSync,writeFileSync} from 'node:fs';
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const read=async(input,ctx={})=>(await server.getRegisteredTool('forward_context').handler(input,ctx)).content[0].text;
const guide=async(intent,ctx)=>JSON.parse(await read({dependencies:{intent}},ctx));
const {publicFaculties}=await load('lib/mcp/operating-manual.js');
const {getRoutingCardCatalog}=await load('lib/mcp/routing-cards/loader.js');
const visible=publicFaculties({});
const names=visible.map(t=>t.face.name);
const cards=[...getRoutingCardCatalog().values()];
const rows=[];
for(const [name,port,brief] of JSON.parse(file('tasks.json'))){
 const intent=brief??file('../prime-08/'+name+'.txt').trim();
 const before=await read({intent});
 const r=await guide(intent);
 const owners={flight:'run_experiment_sweep',journey:'design_game',painting:'design_game',
   character:'create_character',science:'create_exhibit',diagram:'create_sketch'};
 const choices=(r.choices??[]).filter(c=>c?.tool).map(c=>c.tool);
 for(const entry of choices.length?r.choices:[r]) {
  if(entry.tool)assert(names.includes(entry.tool));
  const next=entry.more?.mcp??entry.more;
  if(next){
   assert.equal(next.tool,'forward_context');
   const recovered=JSON.parse(await read(next.args));
   if(next.args.manual?.tool)assert.equal(recovered.entry.name,entry.tool);
   if(next.args.dependencies)assert.equal(recovered.topic,next.args.dependencies.topic);
  }
 }
 const times=[];
 for(let i=0;i<9;i++){
   const t=performance.now();
   assert.deepEqual(await guide(intent),r);
   times.push(performance.now()-t);
 }
 rows.push({name,expected:owners[name],direct:r.tool===owners[name],choices,
   priorBytes:Buffer.byteLength(before),priorStart:before.split('\n')[0],bytes:Buffer.byteLength(JSON.stringify(r)),ms:+times.sort((a,b)=>a-b)[4].toFixed(2),reply:r});
}
console.log(rows.map(({name,direct,choices,bytes,reply})=>[name,direct,choices,bytes,reply.tool]));
const letters={};
for(const c of cards){
 if(!names.includes(c.entry))continue;
 const r=await guide(c.name);
 const label=r.tool===c.entry?'first':r.choices?.some(q=>q.tool===c.entry)?'choice':r.tool?'other':'unresolved';
 (letters[label]??=[]).push(c.id);
}
console.log(Object.fromEntries(Object.entries(letters).map(([k,v])=>[k,v.length])));
const sample='What are the precision landing criteria on the runway?';
assert.equal((await guide(sample)).topic,'flight.landing');
assert.equal((await guide('Do not paint a landscape')).tool,undefined);
assert.equal((await guide('xyzzy')).tool,undefined);
for(const dependencies of [{intent:null},{intent:'  '},{intent:'fox',topic:'flight.gates'},{intent:'x'.repeat(2001)}])
 await assert.rejects(read({dependencies}));
process.env.MOJULO_ROLES='enabled';
const restricted={userRole:'privileged',userGrants:['pack_game'],userFlags:{}};
assert(!JSON.stringify(await guide(sample,restricted)).includes('run_experiment_sweep'));
delete process.env.MOJULO_ROLES;
process.env.MOJULO_PACKS='recall';
for(const [name,port,brief] of JSON.parse(file("tasks.json"))){
 const result=JSON.stringify(await guide(brief??file("../prime-08/"+name+".txt"),{}));
 assert(!result.includes('play.flight'));
 assert(!result.includes('flight.gates'));
}
const output={visible:names.length,handOffs:visible.flatMap(t=>Object.keys(t.extra?.handoffs??{}).map(key=>t.face.name+'.'+key)),cards:cards.length,rows,titleReplay:letters};
writeFileSync(resolve(process.argv[3]),JSON.stringify(output,null,2)+'\n');
process.exit(0)
