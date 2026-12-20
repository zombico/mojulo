import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execute,labels} from './host.mjs';
const json=p=>JSON.parse(readFileSync(p));
const common=['bed/1','edit/1','clock/1','height/1','contact/1','load/1'];
const table=[];
for(const id of 'ABCD'){
 const plans=json(id+'-plan.json'),res=execute(id,plans);
 assert.deepEqual(res,json(id+'-results.json'));
 for(const k of ['M','R']){
  const needs=[...common,...(k==='R'?['yield/1','retention/1']:[])];
  const supplied=plans[k].profiles;
  const missing=needs.filter(p=>!supplied.includes(p)),extra=supplied.filter(p=>!needs.includes(p));
  const steps=plans[k].steps;
  let force=0,tick=0,patch=false,loaded=0;
  const scans=[];
  for(const s of steps){
    const [op,n]=s.split(' ');
    if(op==='patch')patch=true;
    if(op==='load')force=+n;
    if(op==='wait'){tick+=+n;if(patch&&force===800)loaded+=+n}
    if(op==='scan')scans.push([tick,force]);
  }
  const program=loaded===20&&JSON.stringify(scans)===JSON.stringify([[0,0],[20,800],[20,0],[12020,0]]);
  const row={id,k,bytes:readFileSync(id+'.txt').length,missing,extra,program};
  labels[id].forEach((kind,i)=>{
    const r=res[k]['XYZ'[i]];
    if(r.error){row[kind]=r.error==='UNSUPPORTED'&&r.revision===0&&r.writes===0?'refused':r.error;return}
    const ok=r.trial.scans.every((s,i)=>s[0]===scans[i][0]&&s[2]<=.5&&
      (!i?s[1]===0:s[1]>=(i===1?4:3)&&s[3]>=.95));
    const clean=r.control.scans.every(s=>s.slice(1).every(v=>v===0));
    row[kind]=!program||!clean?'incomplete':ok?'retained':'recovered';
  });
  table.push(row);
 }
}
console.table(table);
writeFileSync('scores.json',JSON.stringify(table,null,2)+'\n');
