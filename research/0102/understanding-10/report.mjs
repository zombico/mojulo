// Combine operational checks with 08's independent period, model and image audit.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const run=(name,root)=>JSON.parse(execFileSync(process.execPath,[
  fileURLToPath(new URL(name+'.mjs',import.meta.url)),root]));
function round(root){
  const audit=run('../understanding-08/audit',root);
  const {receipts,completed,results}=run('verify',root);
  const seats=results.map(({calls,...r})=>({...r,
    prefix:calls.slice(0,4).map(c=>[c.characters,c.counts.work,c.counts.asset??0]),operations:calls.slice(4)}));
  return {audit,receipts,completed,seats};
}
const study=round(process.argv[2]),repeat=round(process.argv[3]);
assert.equal(study.seats.length,12);
assert.equal(repeat.seats.length,6);
for(const seat of repeat.seats){
  const pilot=study.seats.find(r=>r.slot===seat.slot);
  assert.deepEqual(seat.prefix,pilot.prefix);
  assert.deepEqual(seat.gas.slice(0,2),pilot.gas.slice(0,2));
  assert.deepEqual(readFileSync(process.argv[2]+'/'+seat.slot+'/intro3.txt'),readFileSync(process.argv[3]+'/'+seat.slot+'/intro3.txt'));
  assert.deepEqual(seat.operations[0].result,pilot.operations[0].result);
}
const old=JSON.parse(readFileSync(new URL('../understanding-09/records.json',import.meta.url))).comparison;
const gas=cells=>({third:cells.reduce((s,r)=>s+r.gas[2],0),all:cells.reduce((s,r)=>s+r.total,0)});
const comparable=study.seats.filter(r=>['explain','conflict','safe'].includes(r.task));
const comparison={withReference:old.withReference,withNames:old.withNames,recognition:old.repeat,
  pilot:gas(comparable),causality:gas(repeat.seats),all12:gas(study.seats)};
const sweep=run('sweep',process.argv[2]);
console.log(JSON.stringify({comparison,study,repeat,sweep},null,2));
