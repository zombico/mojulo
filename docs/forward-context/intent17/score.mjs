import fs from 'node:fs';
import assert from 'node:assert/strict';
import {groups,ops,cases} from './machines.mjs';
import {probes,packet} from './prepare.mjs';
export function execute([n,available],plan){
 const facts=new Set(['-']);
 for(const id of plan){
  const op=ops[n-1][id];
  if(!available.includes(id)||!op||!facts.has(op.need))return false;
  facts.add(op.give);
 }
 return facts.has('proof');
}
export function shortest([n,available]){
 const queue=[['-','']],seen=new Set(['-']);
 for(const [fact,plan] of queue){
  if(fact==='proof')return plan;
  for(const id of available){
   const {need,give}=ops[n-1][id];
   if(need===fact&&!seen.has(give)){
    queue.push([give,plan+id]);seen.add(give);
   }
  }
 }
 return null;
}
export function score(){
 const key=Object.fromEntries(Object.entries(cases).map(([k,v])=>[k,shortest(v)]));
 const rows={};
 for(const name of Object.keys({...groups,...probes})){
  const answers=JSON.parse(fs.readFileSync(name+'/answers.json'));
  assert.deepEqual(Object.keys(answers).sort(),Object.keys(key).sort());
  const row=rows[name]={view:groups[name]??(probes[name]?'clarified':'original'),packetBytes:Buffer.byteLength(packet(name)),accepted:0,rejected:0,shortest:0,errors:[]};
  for(const [k,a] of Object.entries(answers)){
   if(a.startsWith('!')){
    if(!key[k]&&a.trim().length>1)row.rejected++;
    else row.errors.push(k);
   }else if(execute(cases[k],a)){
    row.accepted++;if(a.length===key[k].length)row.shortest++;
   }else row.errors.push(k);
  }
 }
 return {key,rows};
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(score(),null,2));
