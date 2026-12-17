import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fabricFrame} from '../../lib/graph/jigsaw-sand/fabric.js';

test('strap centreline, edges and shading agree at the seam and preserve the fitting',()=>{
 const angle=.55,c=Math.cos(angle),s=Math.sin(angle);
 const rows=[
  {m:[1,0,0,0,1,0,0,0,1],t:[0,0,0]},
  {m:[1,0,0,0,c,-s,0,s,c],t:[0,50*(1-c),-50*s]}
 ];
 const sample=(i,y)=>fabricFrame(rows,i,y,[i,300,.14]);
 const point=(i,y,z=0)=>{
  const {m,t}=sample(i,y);
  return t.map((x,j)=>x+m[j*3+1]*y+m[j*3+2]*z);
 };
 const l=sample(0,50),r=sample(1,50);
 assert.notDeepEqual(l.m,rows[0].m);
 assert.deepEqual(l.m,r.m);
 for(const z of [-7.5,0,7.5]){
  const a=point(0,50,z),b=point(1,50,z);
  const left=point(0,50.001,z),right=point(1,49.999,z);
  for(let j=0;j<3;j++){
   assert.ok(Math.abs(a[j]-b[j])<1e-9);
   assert.ok(Math.abs(left[j]-2*a[j]+right[j])<1e-7);
  }
 }
 assert.equal(sample(0,140),rows[0]);
 assert.equal(fabricFrame(rows,1,-149,[2,300,.14]),rows[1]);
 assert.equal(fabricFrame(rows,0,50,null),rows[0]);
});
