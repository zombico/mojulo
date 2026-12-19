import {collect} from './surface.mjs';
import {project} from './exposure.mjs';
import {simulate,setup} from './history.mjs';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const g=collect(),{points:p}=g;
const write=(name,x)=>fs.writeFileSync('records/'+name,JSON.stringify(x));
console.log(p.length);
const sources=setup.centres.map(z=>[g.bank(z)+setup.offset[0],setup.offset[1],z]);
const [a,b]=sources.map(s=>project(g,s,setup.reach));
const stats={},fields={};
for(const [key,src,params] of [['dry',a,{dry:true}],['native',a,{workPerCycle:0}],['near',a,{}],['far',b,{}],['single',a,{continuous:true}],['uniform',a,{weakening:0}],['strong',a,{matter:'stone'}]]){
 const r=simulate(p,src,params);
 const changed=p.map((_,i)=>i).filter(i=>r.loss[i]>0);
 assert.ok(r.depth.every(x=>x===0));
 const total=changed.reduce((s,i)=>s+r.loss[i],0);
 stats[key]={source:src===a?0:1,params,mat:r.mat,steps:r.steps,n:changed.length,max:r.loss.reduce((s,x)=>Math.max(s,x),0),mean:total/(changed.length||1),z:total?changed.reduce((s,i)=>s+r.loss[i]*p[i].p[2],0)/total:null,
 count:Object.fromEntries(['wall','shelf','face','waterline'].map(k=>[k,changed.filter(i=>k==='waterline'?p[i].kind==='face'&&Math.abs(p[i].p[1])<=.3:p[i].kind===k).length])),
 wet:src.filter(x=>!params.dry&&x[1]>0).length,history:r.trace};
 console.log(key,stats[key].n,stats[key].count,stats[key].max,stats[key].z);
 fields[key]=r.loss;
 if(['near','far','dry','native','single'].includes(key)){
  const rows=p.map(({p,q,f,kind,dir,j},i)=>[i,kind,j??null,...q,...p,...dir,f.b,f.j,f.bed,f.crack,params.dry?0:src[i][0],params.dry?0:src[i][1],r.dose[i],r.excursion[i],r.barrier[i],r.first[i]||null,0,r.depth[i],0,r.loss[i],...p.map((x,k)=>x+r.loss[i]*dir[k])]);
  fs.writeFileSync('records/'+key+'.json.gz',gzipSync(JSON.stringify({key,setup,source:sources[src===a?0:1],...stats[key],
   columns:'id kind slot refX refY refZ x y z dx dy dz b j bed crack ray exposure doseM cycles2 thresholdJm2 firstFailureStep heldBeforeM heldAfterM lossBeforeM proxyRetreatM afterX afterY afterZ'.split(' '),rows})));
 }
}
assert.equal(stats.dry.n+stats.native.n,0);
assert.ok(stats.far.z>stats.near.z);
write('summary.json',{setup,sources,stats,samples:p.length});
write('fields.json',fields);
