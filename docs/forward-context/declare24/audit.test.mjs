import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {score,names} from './run.mjs';
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
test('frozen packets and byte-identical history',()=>{
 for(const l of read('frozen.txt').trim().split('\n')){
  const [digest,f]=l.split('  ');assert.equal(createHash('sha256').update(read(f)).digest('hex'),digest)
 }
 assert.equal(read('history.json'),read('../extract23/A/history.json'));
 for(const [i,k] of names.entries()){
  for(const mode of ['author','direct']){
   assert.equal(read(mode+i+'/history.json'),read('history.json'));
   assert.equal(read(mode+i+'/intent.txt').trim(),json('declarations.json')[k]);
  }
  for(const f of ['SKILL.md','contract.json'])assert.equal(read('author'+i+'/'+f),read('skill'+i+'/'+f));
  json('skill'+i+'/contract.json');
 }
});
test('first programs and receipts replay exactly',async()=>assert.deepEqual(await score(),json('results.json')));
test('counterbalanced orders preserve answers, charges and policy',()=>{
 assert.deepEqual(JSON.parse(execFileSync(process.execPath,['compare.mjs'])),json('comparison.json'))
});
test('same deceptive source, four choices',()=>{
 const r=json('results.json');const a=names.map((_,j)=>r['skill'+j].rows[3]);
 assert.equal(new Set(a.map(x=>JSON.stringify(x.calls))).size,4);
 assert.deepEqual(a.map(x=>x.answer.state),['alert','unknown','audited','direct']);
 assert.deepEqual(a[2].answer.contradicted,['summary']);
});
