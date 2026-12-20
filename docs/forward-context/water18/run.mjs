import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {view,packet,prompt} from './packets.mjs';
const base=pathToFileURL(resolve(process.env.FC18||'..')+'/');
const {mandala}=await import(new URL('isa/mandala.mjs',base));
const {simulator}=await import(new URL('simulator.mjs',base));
const {fresh}=await import(new URL('mmu/compat/bridge.mjs',base));
const full=simulator(new URL('Mandala.html',base));
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const key=json('key.json');
export function expected(k){
 return ['mandala/1','water/1',...(k==='K'?[]:['clock/1','edit/1']),...(key[k]==='transport'?['lateral/1']:[])].sort();
}
export function execute(plan,physical){
 const w=physical?full():fresh();
 const ask=mandala(w,{lateral:physical})();
 const receipts=[],values=[];
 function send(q){
  const r=ask(q);receipts.push([q,r]);return r;
 }
 const d=send({op:'DESCRIBE'});
 assert.equal(d.revision,0);
 const before=JSON.stringify(w.state());
 let r=send({op:'BIND',core:'mojulo/1',profiles:plan.profiles});
 let tick=0,writes=0;
 for(const [op,x,z,v] of plan.steps){
  if(!r.ok)break;
  const at=r.revision;
  assert.ok(['wait','pour','depth'].includes(op));
  r=send(op==='wait'?{op:'ADVANCE',at,ticks:x}:op==='pour'?{op:'APPLY',at,actions:[['pour',x,z,v]]}:{op:'READ',address:[x,z],fields:['depthM']});
  if(!r.ok)break;
  if(op==='wait')tick+=x;
  if(op==='depth')values.push([tick,x,z,r.value.depthM]);else writes++;
  assert.equal(r.revision,writes);assert.equal(w.state().tick,tick);
 }
 if(!writes)assert.equal(before,JSON.stringify(w.state()));
 return {result:r.ok?'ok':r.error,writes,tick,values,receipts};
}
export function study(){
 const rows=[],logs={};
 for(let id=1;id<=8;id++){
  assert.equal(read(id+'/brief.txt'),prompt(id));
  const plans=json(id+'/plans.json');
  assert.deepEqual(Object.keys(plans).sort(),Object.keys(key).sort());
  for(const [k,p] of Object.entries(plans)){
   const exact=JSON.stringify([...p.profiles].sort())===JSON.stringify(expected(k));
   const transport=p.profiles.includes('lateral/1')===(key[k]==='transport');
   const pair={};
   for(const physical of [true,false]){
    const name=physical?'mandala':'columns';
    const {receipts,...r}=execute(p,physical);
    logs[id+k+name]=receipts;
    const deny=!physical&&key[k]==='transport';
    const needs=k==='R'?[5,5.5]:[k==='V'?5:5.5];
    const spill=p.steps.filter(s=>s[0]==='pour');
    const validSpill=k==='K'?spill.length===0:JSON.stringify(spill)==='[["pour",5,3,0.16]]'&&p.steps.find(s=>s[0]!=='depth')[0]==='pour';
    const complete=deny?r.result==='UNSUPPORTED'&&r.writes===0&&receipts.length===2:
     r.result==='ok'&&validSpill&&r.tick===(k==='K'?0:9)&&needs.every(x=>r.values.some(([t,a,z,v])=>a===x&&z===3&&t===r.tick&&Number.isFinite(v)))&&
     (key[k]!=='transport'||r.values.some(([t,a,z,v])=>a===5.5&&z===3&&t===9&&v>0.02));
    pair[name]={...r,complete};
   }
   rows.push({id,view:view(id),bytes:Buffer.byteLength(packet(id)),k,exact,transport,...pair});
  }
 }
 return {rows,logs};
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const {rows,logs}=study();
 fs.writeFileSync('receipts.json',JSON.stringify(logs)+'\n');
 fs.writeFileSync('results.json',JSON.stringify(rows,null,2)+'\n');
 console.log(rows.length,rows.filter(r=>!r.exact||!r.mandala.complete||!r.columns.complete).map(r=>r.id+r.k));
}
