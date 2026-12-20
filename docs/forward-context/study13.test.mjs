import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import {build,query,signature} from './index13.mjs';
import {makeHost} from './host13.mjs';
const root=process.env.STUDY13;
const cwd=fileURLToPath(new URL('.',import.meta.url));
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const trial=(s,f)=>test(s,{skip:!root},f);
const index=root&&build(root);
trial('manifest includes evidence, excludes protocol files and stays frozen',()=>{
  assert.deepEqual(signature(index),JSON.parse(read('freeze13.json')));
  assert.ok(index.files.some(f=>f.path==='sky/evidence.json'));
  assert.ok(!index.files.some(f=>/key13\.json|host13\.mjs/.test(f.path)));
});
trial('both groups can open identical exact source',()=>{
  const a=makeHost('P',index),b=makeHost('Q',index);
  for(const [path,n,v] of JSON.parse(read('key13.json'))) {
    const i=index.files.findIndex(f=>f.path===path);
    const cmd=['read',String(i),String(n)];
    assert.deepEqual(a(cmd),b(cmd));
    assert.ok(a(cmd)[0][1].includes(String(v).replace(/^0\./,'.')));
  }
});
trial('source text supplies a route through prose',()=>{
  assert.ok(query(index,true)('lighthouse').some(r=>index.files[r.id].path==='sky/README.md'));
  assert.ok(!query(index,false)('lighthouse').some(r=>index.files[r.id].path.startsWith('sky/')));
});
trial('cap ends discovery but permits final submission',()=>{
  const h=makeHost('U',index);
  for(let i=0;i<20;i++)h(['outline','0']);
  assert.equal(h(['read','0','1']),'Budget exhausted');
  assert.equal(h(['submit',...Array(6).fill('?')]),'Recorded');
  assert.equal(h(['start']),'Closed');
});
for(const file of ['run13','probe13']) trial('replay '+file,()=>{
  const out=execFileSync(process.execPath,[file+'.mjs',root],{cwd,encoding:'utf8'});
  assert.equal(out,read(file==='run13'?'study13.json':'probe13.json'));
});
