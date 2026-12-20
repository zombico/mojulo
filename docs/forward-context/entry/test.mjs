import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('fc.mjs',import.meta.url));
function fixture(t){
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'fc-'));
 t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
 return {cwd,run:(args='',provider='columns',status=0)=>{
  const r=spawnSync(process.execPath,[cli,...args.split(' ').filter(Boolean)],{cwd,encoding:'utf8',env:{...process.env,FC_PROVIDER:provider}});
  assert.equal(r.status,status,r.stdout+r.stderr);return JSON.parse(r.stdout);
 }};
}
test('read-only startup has no writes and keeps depth',t=>{
 const {cwd,run}=fixture(t);
 assert.deepEqual(run('','readonly').next,['depth','map','skill']);
 assert.deepEqual(run('rain','readonly',2).reason.missing,['clock/1','edit/1']);
 assert.equal(run('depth','readonly').receipt.value.depthM,0);
 assert.deepEqual(fs.readdirSync(cwd),[]);
});
test('different minimum bindings per goal',t=>{
 const {run}=fixture(t);
 const {plans}=run('map');
 assert.deepEqual(plans.depth.bind.profiles,['bytes/1','mandala/1','water/1']);
 assert.deepEqual(plans.rain.bind.profiles,['bytes/1','clock/1','edit/1','mandala/1']);
 assert.equal(run().status,'idle');
});
test('cross-process continuation and stale decisions',t=>{
 const {run}=fixture(t);
 const a=run('rain');assert.equal(a.packet,'S0024');assert.deepEqual(run(),a);
 assert.equal(run('decide 0 F').packet,'F4420');
 assert.match(run('decide 0 S','columns',1).reason,/Stale/);
 assert.equal(run('auto 1').protected,653);
 assert.equal(run().status,'complete');
 assert.equal(run('verify').worldRevision,1440);
 assert.equal(run('rain','columns',1).status,'stopped');
});
test('no silent provider switch or changed packet',t=>{
 const {cwd,run}=fixture(t);
 run('rain');run('decide 0 F');
 assert.equal(run('','mandala',1).status,'stopped');
 const file=path.join(cwd,'.forward/1.json');
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('S0024','F0024'));
 assert.equal(run('','columns',1).status,'stopped');
});
test('replay checks saved meter receipts',t=>{
 const {cwd,run}=fixture(t);
 run('rain');run('auto 0');
 const file=path.join(cwd,'.forward/1.json'),s=JSON.parse(fs.readFileSync(file));
 s.take.readBytes=0;fs.writeFileSync(file,JSON.stringify(s));
 assert.match(run('verify','columns',1).reason,/mismatch/);
});
