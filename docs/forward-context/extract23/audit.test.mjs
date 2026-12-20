import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {score,cases,evaluate} from './run.mjs';
const json=p=>JSON.parse(fs.readFileSync(p));
const hash=s=>createHash('sha256').update(s).digest('hex');
test('frozen protocol and holdouts',()=>{
 for(const l of fs.readFileSync('frozen.txt','utf8').trim().split('\n')){
  const [digest,file]=l.split('  ');assert.equal(hash(fs.readFileSync(file)),digest);
 }
});
test('reconstructed SATI content and chain match the three projections',()=>{
 const db=new DatabaseSync('history.db',{readOnly:true});
 const rows=db.prepare('SELECT * FROM turns ORDER BY turn').all();db.close();
 let prev='0';const turns=[];
 for(const x of rows){
  const digest=hash(JSON.stringify({turn:x.turn,userPrompt:x.user_prompt,llmResponse:x.llm_response,machineState:x.machine_state}));
  assert.equal(digest,x.content_hash);prev=hash(digest+prev);assert.equal(prev,x.chain_hash);
  turns.push({answer:JSON.parse(x.llm_response),...JSON.parse(x.machine_state)});
 }
 assert.equal(turns.length,10);
 for(const arm of ['A','B','C']){
  const h=json(arm+'/history.json');
  assert.deepEqual(h.turns,turns.slice(0,arm==='C'?10:5));assert.equal(h.request,arm==='A'?undefined:rows[0].user_prompt);
  for(const j of [1,2])for(const f of ['SKILL.md','contract.json'])assert.deepEqual(fs.readFileSync(arm+'/'+f),fs.readFileSync(arm+j+'/'+f));
 }
});
test('multiple distinct cutoff rules agree with the action evidence',()=>{
 const decisions=json('A/history.json').turns.map(x=>x.answer).filter(x=>x.min!==null);
 for(const threshold of [80,90,95])assert.ok(decisions.every(x=>x.state===(x.min<threshold?'alert':'clear')));
});
test('primary answers and exact traces',async()=>assert.deepEqual(await score(),json('primary.json')));
test('two new operators with only the clarification added',async()=>{
 for(const j of [1,2]){
  for(const f of ['contract.json','SKILL.md','api.txt'])assert.deepEqual(fs.readFileSync('A/'+f),fs.readFileSync('E'+j+'/'+f));
  const {watch}=await import('./E'+j+'/operator.mjs');
  assert.deepEqual(cases.map(c=>evaluate(watch,c)),json('clarified.json')[j-1]);
 }
});
