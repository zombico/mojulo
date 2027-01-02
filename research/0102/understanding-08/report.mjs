// Regenerate the comparative evidence from two completed, isolated rounds.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const run=(name,root)=>JSON.parse(execFileSync(process.execPath,[
  fileURLToPath(new URL(name+'.mjs',import.meta.url)),root]));
function round(root){
  const audit=run('audit',root),{receipts,completed,results}=run('verify',root);
  assert.equal(results.length,12);
  return {audit,receipts,completed,results:results.map(({calls,...r})=>({
    ...r,prefix:calls.slice(0,4).map(c=>[c.characters,c.counts.work,c.counts.asset??0]),operations:calls.slice(4)
  }))};
}
const pilot=round(process.argv[2]),repeat=round(process.argv[3]);
const old=JSON.parse(readFileSync(new URL('../understanding-07/records.json',import.meta.url)));
const gas=cells=>({third:cells.reduce((s,r)=>s+r.gas[2],0),all:cells.reduce((s,r)=>s+r.total,0)});
const six=repeat.results.filter(r=>['explain','conflict','safe'].includes(r.task));
const comparison={withRef:gas(old.results.filter(r=>r.period===100)),withoutRef:gas(six)};
const sweep=run('sweep',process.argv[3]);
console.log(JSON.stringify({comparison,pilot,repeat,sweep},null,2));
