// Run against the installed package in a disposable home.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? 'control');
const load = file => import(pathToFileURL(resolve(root,file)));
const home = mkdtempSync(resolve(tmpdir(),'prime-08-'));
process.on('exit',()=>rmSync(home,{recursive:true,force:true}));
process.chdir(root);
for(const k of Object.keys(process.env)) if(k.startsWith('MOJULO_')) delete process.env[k];
Object.assign(process.env,{HOME:home,SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_DATA_DIR:home,
  MOJULO_PACKS:'creative',MOJULO_KEPT:'off',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1'});
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const server = await load('lib/mcp/server.js');
await server.ensureToolsRegistered();
const {getRegisteredTool:get}=server;
import {readFileSync,writeFileSync} from 'node:fs';
const output=resolve(process.argv[3]);
process.env.MOJULO_OUTCOMES_DIR=resolve(home,'art');
const save=(k,x)=>writeFileSync(resolve(output,k+'.json'),JSON.stringify(x,null,2)+'\n');
const fixture=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8'));
const call=async (name,input,ctx={})=>{
 const result=await get(name).handler(input,ctx);
 return result.content?JSON.parse(result.content[0].text):result;
};
const guide=async(topic,ctx)=>call('forward_context',{dependencies:{topic}},ctx);
const {observationBook}=await load('lib/machine/observations.mjs');
const book=observationBook(call);
const flight=fixture('flight'),journey=fixture('journey');
const sweep='run_experiment_sweep',design='design_game';
journey.journey.play=['W100','.40'];
const costs={};
for(const [task,tool,q] of [['flight',sweep,flight],['journey',design,journey]]){
 const started=performance.now();
 await book.measure(tool,q);
 const measured=performance.now();
 const cached=book.recall(tool,q);
 const reused=performance.now();
 costs[task]={measureMs:measured-started,recallMs:reused-measured};
 assert(cached);
 save(task+'-memory',{prior:task==='flight'?'Provided lesson exactly as supplied.':'Supplied rainy checkpoint followed by journey.play '+JSON.stringify(q.journey.play),...cached});
}
const altered=structuredClone(flight);
altered.play.trials[1].craft='jet';
assert.equal(book.recall(sweep,altered).unchanged,1);
altered.play.flight.targets[0][0]++;
assert.equal(book.recall(sweep,altered),null);
const snow=structuredClone(journey);
snow.journey.season='winter';
assert.equal(book.recall(design,snow),null);
snow.journey.season='rain';
snow.journey.world.power='edge';
assert.equal(book.recall(design,snow),null);
assert.equal(observationBook(call).recall(design,journey),null);
const profiles=await guide();
assert.equal(profiles.topics.length,4);
const timings={};
for(const topic of profiles.topics){
 const g=await guide(topic);
 assert(g.full.args.id);
 if(topic==='flight.gates'||topic==='journey.season'){
  const {tool,args}=g.more.mcp;
  const target=topic==='flight.gates'?'flight.landing':'journey.controls';
  assert.equal((await call(tool,args)).topic,target);
  assert.equal(g.more.cli,"mojulo call forward_context --json '"+JSON.stringify(args)+"'");
 }
 const card=await call(g.full.tool,g.full.args);
 assert.equal(card.card.id,g.full.args.id);
 if(g.check&&topic==='flight.landing')assert.equal(g.check,card.card.precision);
 const ms=async(fn)=>{
  const times=[];
  for(let i=0;i<25;i++){
   const t=performance.now();JSON.stringify(await fn());times.push(performance.now()-t);
  }
  return +times.sort((a,b)=>a-b)[12].toFixed(3);
 };
 timings[topic]={guidedMs:await ms(()=>guide(topic)),cardMs:await ms(()=>call(g.full.tool,g.full.args))};
}
for(const input of [{dependencies:null},{dependencies:{topic:'constructor'}},{dependencies:{},manual:{}},{dependencies:{ignored:true}}])
 await assert.rejects(call('forward_context',input));
process.env.MOJULO_ROLES='enabled';
const ctx={userRole:'privileged',userGrants:['pack_game'],userFlags:{}};
await assert.rejects(guide('flight.gates',ctx));
assert(!(await guide(undefined,ctx)).topics.includes('flight.gates'));
delete process.env.MOJULO_ROLES;
process.env.MOJULO_PACKS='recall';
assert.deepEqual((await guide()).topics,[]);
save('costs',{costs,timings});
console.log({costs,timings});
process.exit(0);
