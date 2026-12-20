import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {session,bytes} from '../mmu.mjs';
import {branches,restore,snapshot} from './world.mjs';

const note=readFileSync('handoff.txt','utf8').trimEnd();
assert(Buffer.byteLength(note)<=96 && readFileSync('SHIFT.md','utf8').includes(note));
const fixes={
  roof:{op:'move',id:'pavilion',...snapshot.pavilion},
  rain:{op:'rain',region:'coast',on:snapshot.regions.coast.rain},
  soft:{op:'soft',region:'inland',value:snapshot.regions.inland.soft}
};
const wait={op:'wait',ticks:20};
function changes(s){
  const a=[];
  if(s.pavilion.x!==fixes.roof.x||s.pavilion.z!==fixes.roof.z)a.push('roof');
  if(s.regions.coast.rain!==fixes.rain.on)a.push('rain');
  if(s.regions.inland.soft!==fixes.soft.value)a.push('soft');
  return a.sort();
}
function runCase(id,log){
  const w=restore(id),start=w.state(),run=session(w,'paged',180);
  const expected=changes(start);
  const repairs=expected.map(k=>fixes[k]);
  const reference=restore(id);
  assert(reference.apply([...repairs,wait]).ok);
  const target=reference.state();
  let diagnosis,used=0;
  const writes=[],before=new Set(),after=new Set();
  assert(log.length<=14);
  for(const {q,result} of log){
    const [op,x,z]=q.split(/\s+/);
    if(op==='diagnose'){
      assert(!diagnosis && result==='recorded');
      diagnosis=q.slice(9).trim().split(/\s+/).sort();
      assert.deepEqual(diagnosis,expected.length?expected:['none']);
      continue;
    }
    if(op==='do'){
      assert(diagnosis);
      writes.push(...q.slice(3).split(';').map(s=>s.trim()));
    } else assert.equal(op,'read');
    const actual=run(q);
    assert.deepEqual(actual,result);
    assert(!actual.denied && !actual.payload.error);
    used+=bytes(actual.payload);
    if(op==='do'){assert(actual.payload.ok);continue}
    const r=actual.payload, cell=w.sample(+x,+z);
    const seen=diagnosis?after:before;
    if(diagnosis && w.state().tick!==target.tick)continue;
    for(const field of ['roofX','roofZ','tick'])if(Object.hasOwn(r,field))seen.add(field);
    if(+z<0 && cell.material==='sand' && Object.hasOwn(r,'softness'))seen.add('soft');
    if(+z>=0 && !cell.cover && Object.hasOwn(r,'directRain'))seen.add('rain');
  }
  assert(used<=180);
  for(const field of ['roofX','roofZ','soft','rain']){
    assert(before.has(field));assert(after.has(field));
  }
  assert(after.has('tick'));
  assert.equal(writes.pop(),'wait 20');
  const edits={roof:'move 6 -12',rain:'rain coast off',soft:'soft inland 0.35'};
  assert.deepEqual(writes.sort(),expected.map(k=>edits[k]).sort());
  assert.deepEqual(w.state(),target);
  const late=restore(id);
  assert(late.apply([wait,...repairs]).ok);
  const delayed=late.state();
  assert.deepEqual(changes(delayed),[]);
  const differing=target.grid.d.filter((d,i)=>Math.abs(d-delayed.grid.d[i])>1e-9 ||
    Math.abs(target.grid.W[i]-delayed.grid.W[i])>1e-9).length;
  const litres=target.grid.d.reduce((acc,d,i)=>acc+(delayed.grid.d[i]-d)*250,0);
  return [id,diagnosis.join('+'),used,log.length,differing,litres.toFixed(3)];
}
console.log('handoff bytes',Buffer.byteLength(note),'snapshot bytes',bytes(snapshot));
console.log('case diagnosis payloadBytes calls lateCells lateExtraLitres');
for(const id of Object.keys(branches)){
 const log=readFileSync(id+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
 console.log(...runCase(id,log));
}
