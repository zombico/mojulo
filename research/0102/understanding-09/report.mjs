// Combine operational checks with 08's independent period, model and image audit.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const run=(name,root)=>JSON.parse(execFileSync(process.execPath,[
  fileURLToPath(new URL(name+'.mjs',import.meta.url)),root]));
function round(root){
  const audit=run('../understanding-08/audit',root);
  const {receipts,completed,interrupted,results}=run('verify',root);
  const seats=results.map(({calls,...r})=>({...r,
    prefix:calls.slice(0,4).map(c=>[c.characters,c.counts.work,c.counts.asset??0]),operations:calls.slice(4)}));
  return {audit,receipts,completed,interrupted,seats};
}
const [first,second]=process.argv.slice(2);
const pilot=round(first),repeat=round(second);
assert.equal(pilot.seats.length,12);
assert.equal(repeat.seats.length,6);
for(const seat of repeat.seats){
  const original=pilot.seats.find(r=>r.slot===seat.slot);
  assert.deepEqual(seat.prefix,original.prefix);
  assert.deepEqual(seat.gas.slice(0,2),original.gas.slice(0,2));
  assert.deepEqual(readFileSync(first+'/'+seat.slot+'/intro3.txt'),readFileSync(second+'/'+seat.slot+'/intro3.txt'));
  if(seat.found)assert(seat.operations[seat.found-5].result.matched);
}
const old=JSON.parse(readFileSync(new URL('../understanding-08/records.json',import.meta.url)));
const gas=cells=>({third:cells.reduce((s,r)=>s+r.gas[2],0),all:cells.reduce((s,r)=>s+r.total,0)});
const comparable=rows=>gas(rows.filter(r=>['explain','conflict','safe'].includes(r.task)));
const comparison={withReference:old.comparison.withRef,withNames:comparable(old.repeat.results),
  pilot:comparable(pilot.seats),repeat:comparable(repeat.seats),pilotAll12:gas(pilot.seats)};
const sweep=run('sweep',first);
console.log(JSON.stringify({comparison,pilot,repeat,sweep},null,2));
