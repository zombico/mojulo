import test from 'node:test';
import assert from 'node:assert/strict';
import {plan} from './plan04.mjs';
import {readFileSync} from 'node:fs';
import {readPCB} from './pcb.mjs';
import {rankings} from './ranking.mjs';

test('walks only upstream, with cycle and horizon guards',()=>{
  const visited=[];
  function ask(q) {
    if(q.op==='locate') return {matches:[{id:'mark'}]};
    if(q.op==='inspect') {
      visited.push(q.id);
      return {choices:q.id==='contact'?[{op:'press'}]:[],
        edges:[['contact','leaves','mark'],['mark','signals','out'],['mark','cycle','contact']]};
    }
    return {ok:true,sample:{visible:true}};
  }
  const brief={text:'mark',goal:{visible:true}};
  assert.equal(plan(brief,ask,0),null);
  assert.deepEqual(plan(brief,ask,4),[{op:'press'}]);
  assert.deepEqual(visited,['mark','mark','contact']);
});
test('rejects a locally successful action when the control fails',()=>{
  const ask=q=>q.op==='catalog'?{choices:['stop','shield']}:
    {ok:true,sample:{dry:true,rainElsewhere:q.actions[0]==='shield'}};
  assert.deepEqual(plan({goal:{dry:true,rainElsewhere:true}},ask,-1),['shield']);
});
test('a short budget does not authorize an unpreviewed plan',()=>{
  assert.equal(plan({text:'unknown',goal:{a:1}},()=>null,2),null);
  assert.equal(plan({goal:{a:1}},q=>q.op==='catalog'?{choices:['try']}:null,-1),null);
});
if (process.env.PCB) test('all policies face identical requests and the original score is reproduced',()=>{
  const log=[];
  const totals=rankings(readPCB(readFileSync(process.env.PCB,'utf8')),log);
  assert.equal(totals[0].correct,5);
  assert.equal(log.length,108);
  for(const method of ['keys','titles']) {
    const briefs=m=>log.filter(t=>t.method===m).map(t=>[t.brief,t.reference]);
    assert.deepEqual(briefs(method),briefs('original'));
  }
});
