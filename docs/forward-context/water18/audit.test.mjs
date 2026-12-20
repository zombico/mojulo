import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {study,execute} from './run.mjs';
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const {rows,logs}=study();
test('reproduce all archived plans and receipts',()=>{
 assert.deepEqual(rows,json('results.json'));
 assert.deepEqual(logs,json('receipts.json'));
 assert.equal(rows.length,48);assert.equal(Object.keys(logs).length,96);
 assert.ok(rows.every(r=>r.exact&&r.transport&&r.mandala.complete&&r.columns.complete));
});
test('verify refusal, observation and evidence seen by each operator',()=>{
 for(const r of rows){
  const reports=json(r.id+'/observations.json')[r.k];
  for(const a of ['P','Q']){
   const {result,writes,values}=r[(a==='P')===(r.id<=4)?'mandala':'columns'];
   assert.deepEqual(reports[a],{result,writes,values});
  }
  if('MTY'.includes(r.k)){
   assert.equal(r.columns.result,'UNSUPPORTED');
   assert.equal(logs[r.id+r.k+'columns'][1][1].revision,0);
   assert.equal(r.mandala.values.at(-1)[3],0.028327018);
  }
  if(r.k==='T')for(let t=1;t<=9;t++)assert.ok(r.mandala.values.some(([tick,x,z,v])=>tick===t&&x===5.5&&z===3&&v>0));
 }
});
test('changing only binding makes local zero or false refusal possible',()=>{
 for(let id=1;id<=8;id++){
 const plans=json(id+'/plans.json');
 for(const [k,p] of Object.entries(plans)){
 const lateral=p.profiles.includes('lateral/1');
 p.profiles=lateral?p.profiles.filter(x=>x!=='lateral/1'):[...p.profiles,'lateral/1'];
 const c=execute(p,false);
 if(lateral){
  assert.equal(c.result,'ok');assert.ok(c.writes>0);
  assert.equal(c.values.at(-1)[3],0);
 }else{
  assert.equal(c.result,'UNSUPPORTED');assert.equal(c.writes,0);
 }
 }
 }
});
test('no pour leaves doorstep dry for nine ticks',()=>{
 for(const physical of [true,false]){
 const control=execute({profiles:['mandala/1','clock/1','water/1'],steps:[['wait',9],['depth',5.5,3]]},physical);
 assert.deepEqual(control.values,[[9,5.5,3,0]]);
 }
});
