import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {simulator} from '../../simulator.mjs';
import {session} from '../mmu.mjs';
const fresh=simulator('../../Mandala.html');
const [config,...log]=readFileSync('../D.jsonl','utf8').trim().split('\n').map(JSON.parse);
const predecessor=fresh(),run=session(predecessor,config.mode,config.budget);
for(const {q,result} of log) assert.deepEqual(run(q),result);
export const snapshot=predecessor.state();
const rain={op:'rain',region:'coast',on:true};
const roof={op:'move',id:'pavilion',x:5,z:3};
const sand={op:'soft',region:'inland',value:.72};
export const branches={
 K:[roof], L:[], M:[sand], N:[rain,roof,sand],
 P:[{op:'soft',region:'coast',value:.57}], Q:[rain]
};
export function restore(id) {
  assert(Object.hasOwn(branches,id));
  const w=fresh();
  assert(w.load(JSON.parse(JSON.stringify(snapshot))).ok);
  assert.deepEqual(w.state(),snapshot);
  if(branches[id].length) assert(w.apply(branches[id]).ok);
  return w;
}
