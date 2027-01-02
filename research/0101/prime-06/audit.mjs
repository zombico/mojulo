// Run against the installed package in a disposable home.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? 'control');
const load = file => import(pathToFileURL(resolve(root,file)));
const home = mkdtempSync(resolve(tmpdir(),'prime-06-'));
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
const start=await manual({});
const keys=['capability','inputs','knowledge','limits','changes','preserve','outcome','inherit'];
const rows=[];
let offset=0;
do {
  const page=await manual({offset,digest:start.digest});
  for (const {name,pack,requires} of page.entries) {
    const {entry}=await manual({tool:name,audit:true,digest:start.digest});
    const a=entry.audit;
    assert.deepEqual(Object.keys(a),keys);
    assert.equal(a.capability,name);
    assert.deepEqual(a.inputs.required,requires);
    assert.deepEqual(a.inputs.fields,entry.fields);
    assert.deepEqual(a.outcome.declared,entry.outputs);
    assert.equal(a.changes.readOnlyHint,entry.hints?.readOnlyHint??null);
    assert(!('audit' in (await manual({tool:name})).entry));
    for (const field of Object.keys(a.inherit??{})) {
      const detail=(await manual({tool:name,field})).entry;
      assert.equal(detail.field,field);
      assert(a.preserve[field] && a.knowledge[field] && a.changes.byMode[field] && a.outcome.check[field]);
    }
    rows.push({name,pack:pack??(FOLDED.includes(name)?'flat':'direct'),a});
  }
  offset=page.next;
} while(offset!==null);
assert.equal(new Set(rows.map(x=>x.name)).size,start.total);
const lookup=name=>rows.find(r=>r.name===name).a;
assert.equal(lookup('design_game').limits.byMode['rehearse.painting'].work,64000000);
const flight=lookup('run_experiment_sweep').limits.byMode['play.flight']['play.trials'];
assert.deepEqual(flight,{minItems:1,maxItems:8});
const link=(await manual({query:'flight-handling'})).entries.find(x=>x.field==='play.flight');
assert.equal(link.guide.args.id,'flight-handling');
assert.equal(link.name,'run_experiment_sweep');
for (const req of [{audit:true},{audit:1,tool:'design_game'},{tool:'design_game',field:'rehearse',audit:true}])
  await assert.rejects(manual(req));
assert.equal((await manual({tool:'absent',audit:true})).entry,null);
assert.equal((await manual({tool:'prime_world',audit:true},{userSpaceId:'other'})).entry,null);
assert.equal((await manual({tool:'design_game',audit:true,digest:'old'})).stale,true);
process.env.MOJULO_ROLES='enabled';
const ctx={userRole:'privileged',userGrants:['pack_game'],userFlags:{}};
assert.equal((await manual({tool:'run_experiment_sweep',audit:true},ctx)).entry,null);
assert.equal((await manual({tool:'design_game',field:'rehearse.painting'},ctx)).entry.guide,undefined);
delete process.env.MOJULO_ROLES;
const count=fn=>rows.filter(({a})=>fn(a)).length;
const out=['# Prime 06 · Installed faculties','',
  'Creative profile · Node '+process.versions.node+' · manual digest `'+start.digest+'`','',
  'All '+start.total+' public handlers were inspected without invoking them. The schema exposes bounds or enumerated choices for '+count(a=>a.limits.boundedFields)+' handlers. '+count(a=>a.changes.readOnlyHint!==null)+' give a read-only hint and '+count(a=>a.outcome.declared!==null)+' declare an output schema. '+count(a=>a.inherit)+' have explicit handoff notes below.','',
  'Use `forward_context` with `{"manual":{"tool":"run_experiment_sweep","audit":true}}`. Follow a field with `{"manual":{"tool":"run_experiment_sweep","field":"play.flight"}}`. An em dash means undeclared in this view. A hint cannot establish what ran.','',
  'Inputs show unconditional requirements / public fields. Bounds count direct schema paths with a range, pattern, constant or enum. A plus adds mode limits. Notes carry observations to consult, edits, invariants, checks and handoffs. Output counts are declared fields.',''];
const mark=v=>v?'notes':'—';
for(const pack of [...new Set(rows.map(r=>r.pack))].sort()){
  out.push('## '+pack,'','| Capability | Inputs | Known | Bounds | Changes | Preserve | Outcome | Inherit |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |');
  for(const {name,a} of rows.filter(r=>r.pack===pack)){
    const hint=a.changes.readOnlyHint;
    out.push('| '+['`'+name+'`',a.inputs.required.length+' / '+a.inputs.fields.length,mark(a.knowledge),
      a.limits.boundedFields+(a.limits.byMode?' +':''),
      [hint===null?'':hint?'read hint':'write possible',a.changes.byMode?'notes':''].filter(Boolean).join(', ')||'—',
      mark(a.preserve),[a.outcome.declared?.length,a.outcome.check?'check':null].filter(v=>v!=null).join(', ')||'—',mark(a.inherit)].join(' | ')+' |');
  }
  out.push('');
}
out.push('## Mode guidance','');
for(const {name,a} of rows)for(const field of Object.keys(a.inherit??{})){
  out.push('### '+name+' · '+field,'',a.knowledge[field],'');
  if(a.limits.byMode?.[field])out.push('Limits `'+JSON.stringify(a.limits.byMode[field])+'`','');
  out.push(a.changes.byMode[field]+' '+a.preserve[field],'',a.outcome.check[field]+' '+a.inherit[field],'');
}
process.stdout.write(out.join('\n'),()=>process.exit(0));
