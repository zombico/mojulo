import {watch} from '../skill22/1/operator.mjs';
import {measure,tests,names} from './run.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const original=JSON.parse(readFileSync('results.json'));
const fixed=api=>({...watch(api),contradicted:[],incomplete:[]});
const historical=tests.map(t=>measure(fixed,'threshold',t));
const samples=names.map((_,i)=>original['skill'+i].rows);
const fingerprint=(s,i,sort=false)=>JSON.stringify(sort?s[i].calls.toSorted():s[i].calls);
const differences=sort=>samples.map(s=>samples.map(z=>tests.filter((_,i)=>fingerprint(s,i,sort)!==fingerprint(z,i,sort)).length));
const different=sort=>tests.filter((_,i)=>new Set(samples.map(s=>fingerprint(s,i,sort))).size>1).map(t=>t[0]);
const replay=[];
for(const mode of ['skill','direct'])for(const [j,name] of names.entries()){
 const {perform}=await import('./'+mode+j+'/operator.mjs');
 for(const [i,t] of tests.entries()){
  const [id,...rest]=t;
  const flipped=measure(perform,name,[String(+id+101),...rest]);
  const orig=original[mode+j].rows[i];
  assert.deepEqual(flipped.answer,orig.answer);
  assert.equal(flipped.total,orig.total);
  assert.ok(flipped.pass);
  replay.push({mode,name,id,pass:flipped.pass});
 }
}
const summary={names,differentOrderOrSet:different(false),differentSet:different(true),orderedMatrix:differences(false),setMatrix:differences(true),reversed:replay.length,
 oldAlarmFailures:historical.filter(r=>!r.pass).map(x=>x.case),oldTraceMatches:names.map((name,j)=>tests.filter((_,i)=>fingerprint(historical,i,name==='audit')===fingerprint(samples[j],i,name==='audit')).length)};
console.log(JSON.stringify(summary,null,2));
