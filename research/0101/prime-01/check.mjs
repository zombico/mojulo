// Run in a disposable process. Registry changes below are in memory only.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? 'control');
const load = file => import(pathToFileURL(resolve(root,file)));
const home = mkdtempSync(resolve(tmpdir(),'prime-01-'));
process.on('exit',()=>rmSync(home,{recursive:true,force:true}));
process.chdir(root);
for(const k of Object.keys(process.env)) if(k.startsWith('MOJULO_')) delete process.env[k];
Object.assign(process.env,{HOME:home,SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_DATA_DIR:home,
  MOJULO_PACKS:'creative',MOJULO_KEPT:'off',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1'});
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const server = await load('lib/mcp/server.js');
await server.ensureToolsRegistered();
const {getRegisteredTool:get,listTools,SERVER_INSTRUCTIONS:intro,PLUGIN_PROFILE_INSTRUCTIONS:profile} = server;
const {dispatchTargets,getPack,FOLDED} = await load('lib/mcp/packs.js');
const {authNotice} = await load('lib/roles/enforce.js');
const read = get('forward_context').handler;
const manual = async (manual,ctx={}) => JSON.parse((await read({manual},ctx)).content[0].text);
assert(intro.length<3400 && profile.length<intro.length/3);
for(const path of get('forward_context').inputSchema.properties.path.enum){
  const text=(await read({path},{})).content[0].text;
  assert(text.length<1700 && !text.includes('unavailable here'),path+' '+text.length);
}
console.log('Opening characters',intro.length,profile.length);
async function audit(label,context={},deep=false) {
  process.env.MOJULO_TOOL_PACKS='off';
  const flat=listTools({context}).filter(t=>!authNotice(t.name,context));
  process.env.MOJULO_TOOL_PACKS='on';
  const packs=listTools({context}).map(t=>t.name);
  const opening=await manual({},context);
  assert.equal(opening.total,flat.length,label);
  assert.equal(Object.values(opening.packs).reduce((a,b)=>a+b,0),flat.length);
  const rows=[];
  let offset=0,largest=0;
  do {
    const page=await manual({offset,digest:opening.digest},context);
    assert.equal(page.digest,opening.digest);
    assert(page.entries.length<=10 && (page.next===null || page.next>offset));
    largest=Math.max(largest,JSON.stringify(page).length);
    rows.push(...page.entries);
    offset=page.next;
  } while(offset!==null);
  assert.deepEqual(rows.map(r=>r.name),flat.map(t=>t.name).sort());
  for(const row of rows) {
    const tool=flat.find(t=>t.name===row.name);
    assert.deepEqual(row.requires,tool.inputSchema.required??[]);
    if(row.pack){
      assert(packs.includes(row.pack),row.pack);
      assert(dispatchTargets(getPack(row.pack)).includes(row.name));
    } else if(!FOLDED.includes(row.name)) assert(packs.includes(row.name));
    if(!deep)continue;
    const {entry}=await manual({tool:row.name,digest:opening.digest},context);
    assert.deepEqual(entry.fields,Object.keys(tool.inputSchema.properties??{}));
    assert.deepEqual(entry.hints,tool.annotations);
    assert.deepEqual(entry.outputs,tool.outputSchema?Object.keys(tool.outputSchema.properties??{}):null);
    assert.equal(entry.purpose,tool.description.length>420?tool.description.slice(0,419)+'…':tool.description);
  }
  console.log(label,rows.length,'tools, largest page',largest,'characters');
  return opening;
}
const full=await audit('creative',{},true);
const {entry:prime}=await manual({tool:'prime_world'});
assert.deepEqual(Object.keys(prime.operations),get('prime_world').inputSchema.properties.op.enum);
const legacy=await get('prime_world').handler({op:'faculties'},{});
assert.equal(legacy.total,full.total);
const game=(await manual({tool:'design_game'})).entry;
assert.deepEqual(game.choices['rehearse.study'],(await manual({tool:'design_game',field:'rehearse.study'})).entry.enum);
assert.equal((await manual({tool:'run_experiment_sweep',field:'gameplay.preset'})).entry.enum[0],'third-person-sword');
assert.equal((await manual({tool:'prime_world'},{userSpaceId:'a'})).entry,null);
assert.equal((await manual({tool:'absent'})).entry,null);
for(const request of [null,[],{offset:-1},{offset:99999},{tool:'prime_world',field:'constructor'},
  {field:'id'},{unexpected:true},{query:' '},{tool:'design_game',query:'bad'}])
  await assert.rejects(manual(request));
await assert.rejects(read({manual:{},intent:'paint'},{}));
const instrument=get('update_sketch'),old=instrument.handler;
try {
  instrument.handler=undefined;
  assert.equal((await manual({digest:full.digest})).stale,true);
  assert.equal((await manual({tool:'update_sketch'})).entry,null);
  instrument.handler=()=>{throw Error('Inventory must never invoke a handler');};
  const changed=await manual({digest:full.digest,tool:'update_sketch'});
  assert.equal(changed.stale,true);
  assert.equal(changed.total,full.total);
  assert.equal(changed.entry,undefined);
  assert.equal((await manual({tool:'update_sketch'})).entry.name,'update_sketch');
} finally { instrument.handler=old; }
assert.equal((await manual({})).digest,full.digest);
process.env.MOJULO_DISTRIBUTION='claude-plugin';
const reduced=await audit('plugin profile',{},true);
assert(reduced.total<full.total);
assert.equal((await manual({tool:'create_voice'})).entry,null);
assert.equal((await manual({digest:full.digest})).stale,true);
delete process.env.MOJULO_DISTRIBUTION;
process.env.MOJULO_PACKS='recall';
await audit('without creative');
assert.equal((await manual({tool:'design_game'})).entry,null);
process.env.MOJULO_PACKS='creative';
process.env.MOJULO_ROLES='enabled';
const delegate={userRole:'privileged',userGrants:['pack_game'],userFlags:{}};
await audit('game grant',delegate);
assert.equal((await manual({tool:'prime_world'},delegate)).entry,null);
assert.equal((await manual({tool:'create_character'},delegate)).entry,null);
const limited=await manual({tool:'design_game',field:'rehearse.painting'},delegate);
assert.equal(limited.entry.guide,undefined);
console.log('PASS · registration, profiles, grant, nested fields, digest and no dispatch');
process.exit(0);
