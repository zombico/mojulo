// Exploratory capability filter. The original solver and all plans stay unchanged.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {bed} from '../provider.mjs';
import {grid,sole} from '../fixtures.mjs';
const output={};
for(const id of 'ABCD'){
 const plans=JSON.parse(readFileSync(id+'-plan.json'));
 output[id]={};
 for(const [name,p] of Object.entries({...plans,withoutYield:{...plans.M,profiles:plans.M.profiles.filter(k=>k!=='yield/1')}})){
  const ask=bed({retains:false})() ;
  const offered=ask({op:'DESCRIBE'}).value.profiles.filter(k=>k!=='yield/1');
  const missing=p.profiles.filter(k=>!offered.includes(k));
  if(missing.length){output[id][name]={missing,writes:0};continue}
  assert(ask({op:'BIND',core:'mojulo/1',profiles:p.profiles}).ok);
  let at=0;
  const observations=[];
  for(const cmd of p.steps){
   const [op,n]=cmd.split(' ');
   if(op==='scan'){
    const rows=grid.map(address=>ask({op:'READ',address,fields:['tick','heightM']}));
    assert(rows.every(r=>r.ok));
    observations.push(rows.map(r=>r.value));
   }else{
    const r=ask(op==='wait'?{op:'ADVANCE',at,ticks:+n}:{op:'APPLY',at,actions:[op==='patch'?['patch',sole]:['load',+n]]});
    assert(r.ok);at=r.revision;
   }
  }
  assert.deepEqual(observations.map(s=>s[0].tick),[0,20,20,12020]);
  output[id][name]={writes:at,minElevation:observations.map(s=>Math.min(...s.map(r=>r.heightM)))};
 }
 assert.equal(output[id].withoutYield.writes,5);
 assert.equal(output[id].R.writes,0);
}
assert.deepEqual(Object.values(output).map(r=>r.M.writes),[5,0,5,5]);
writeFileSync('ablation.json',JSON.stringify(output,null,2)+'\n');
