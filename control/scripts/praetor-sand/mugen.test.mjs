import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';
import {bakeLower} from '../../lib/graph/jigsaw-sand/vajra-lower.js';

import {bakeFringe} from '../../lib/graph/jigsaw-sand/mugen.js';

// Independent separating-axis check on all 190 pairs and four thigh spheres per leg.
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const rad=(a,n)=>a.axes.reduce((s,v,i)=>s+Math.abs(dot(n,v))*a.d[i],0)
function hit(a,b){
const delta=sub(a.p,b.p)
return [...a.axes,...b.axes,...a.axes.flatMap(v=>b.axes.map(w=>cross(v,w)))].every(n=>Math.hypot(...n)<1e-7||Math.abs(dot(delta,n))<rad(a,n)+rad(b,n)-1e-7)
}
function audit(m,tabs){
const boxes=tabs.map(n=>{const t=m[n.id],axes=[0,1,2].map(i=>[0,3,6].map(j=>t.rotation[j+i]));return {axes,p:t.pivot.map((x,i)=>x+axes[1][i]*n.offset[1]),d:[n.hem.width/2,-n.offset[1],7.5]}})
let adj=0,other=0,legs=0
for(let i=0;i<boxes.length;i++){
 const a=boxes[i]
 for(let k=i+1;k<boxes.length;k++)if(hit(a,boxes[k])){
  if(k-i===1||k-i===19)adj++;else other++
 }
 for(const side of ['R','L']){
 const hip=m['leg'+side].pivot,knee=m['calf'+side].pivot
 for(const [u,r] of tabs[i].hem.clearance){
 const v=sub(hip.map((x,j)=>x+u*(knee[j]-x)),a.p)
 if(Math.hypot(...a.axes.map((ax,j)=>Math.max(0,Math.abs(dot(v,ax))-a.d[j])))<r)legs++
 }
 }
}
return [adj,other,legs]
}
test('leather tiers clear each other and the thigh proxies through the planted drill',()=>{
 const dir=mkdtempSync(join(tmpdir(),'body-'));
 try{
  const local=name=>fileURLToPath(new URL(name,import.meta.url));
  execFileSync(process.execPath,[local('first.mjs'),dir,local('volgoth.json')]);
  execFileSync(process.execPath,[local('bind.mjs'),join(dir,'first.json')]);
  const plan=JSON.parse(readFileSync(join(dir,'drill.json')));
  const options={lead:'L',turn:{L:23,R:-9},lift:90,transfer:65};
  const lowerBinding=bakeLower(plan,options);
  const actor={...plan,lowerBinding},tabs=plan.rig.filter(n=>n.hem);
  const fringe=bakeFringe(actor,{rise:50,stagger:22});
  const before=createPerformance(actor),after=createPerformance({...actor,fringe});
  const name='Brace and thrust';
  assert.equal(audit(before.sample(name,0),tabs)[0],20);
  for(let i=0;i<=300;i++){
   const m=after.sample(name,i/60);
   assert.deepEqual(audit(m,tabs),[0,0,0],'frame '+i);
  }
  for(const rows of Object.values(fringe.clips))assert.deepEqual(rows[0],rows.at(-1));
  assert.deepEqual(before.sample(name,2.7).waist,after.sample(name,2.7).waist);
  assert.throws(()=>bakeFringe(actor,{gap:-1}),/Mugen/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
