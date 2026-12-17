import {test} from 'node:test';
import assert from 'node:assert/strict';
import {garmentLaw,dressFringe} from '../../lib/graph/jigsaw-sand/garment.js';
import {materialParams} from '../../lib/graph/polygonizer/cloth-law.js';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';
import {materials} from '../../lib/graph/jigsaw-sand/field.js';

test('Sand derives its strap motion from the garment register',()=>{
 for(const material of ['leather','silk','mail','steel']){
  const law=garmentLaw(material);
  const params=materialParams(material==='steel'?'shell':material);
  for(const key of Object.keys(params))assert.equal(law[key],params[key]);
 }
 assert.throws(()=>garmentLaw('unknown'));
 assert.equal(garmentLaw('leather','flowing').rigidity,.2);
});

test('three panels keep the same grains and fittings and stay joined through a bend',()=>{
 const data=Buffer.alloc(48);
 for(const [j,y] of [100,0,-136].entries()){
  data.writeInt16LE(32*y,j*16+2);
  data[j*16+10]=j===2?1:4;
 }
 const actor={assets:{tab:data.toString('base64')},rig:[{
  id:'tab',part:'tab',at:[0,0,0],offset:[0,-150,0],apart:[0,0,0],rotate:[0,0,0],hem:{}
 }],fringe:{law:garmentLaw('silk'),links:3,count:1,hz:60,mounts:{tab:{index:0,delta:[0,0,0]}},clips:{test:[[20,15,-30]]}}};
 dressFringe(actor,{});
 assert.equal(actor.rig.length,3);
 const blocks=actor.rig.map(n=>Buffer.from(actor.assets[n.part],'base64'));
 assert.deepEqual(blocks.map(b=>b.length),[16,16,16]);
 assert.equal(blocks[0][10],materials.indexOf('silk'));
 assert.deepEqual(blocks[2],data.subarray(32));
 const m=createPerformance(actor).sample('test',0);
 for(const n of actor.rig.slice(1)){
  const parent=m[n.parentId],point=m[n.id].pivot;
  point.forEach((x,i)=>assert.ok(Math.abs(x-parent.pivot[i]+100*parent.rotation[3*i+1])<1e-5));
 }
});
