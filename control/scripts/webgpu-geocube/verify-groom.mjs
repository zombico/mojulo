// Exercise the portable curve generator on a baked actor.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {guidedGroom} from '../../lib/graph/face-acting/sand/guide-groom.js';
import {hybridGroom} from '../../lib/graph/face-acting/sand/hybrid-groom.js';
import {sandHair} from '../../lib/graph/face-acting/sand/sand-hair.js';
import {shortGroom} from '../../lib/graph/face-acting/sand/short-groom.js';
const page=readFileSync(process.argv[2],'utf8');
const data=JSON.parse(page.split('const data=')[1].split(', $=s=>')[0]);
assert.ok(data.crop);
const raw=(key,T=Float32Array)=>new T(Uint8Array.from(inflateSync(Buffer.from(data[key],'base64'))).buffer);
const original=raw('indices',Uint32Array);
const arrays={xyz:raw('xyz'),normal:raw('normal'),uv:raw('uv'),weights:raw('weights'),bones:raw('bones',Uint16Array),color:raw('color',Uint8Array)};
const start=arrays.xyz.length/3;
const {k,ty,men,marks,crop}=data;
let generated;
const groom=crop.hybrid?hybridGroom:crop.locks?guidedGroom:shortGroom;
const indices=groom(arrays,original,{...crop,k,ty,men,marks},(...args)=>generated=sandHair(...args));
if(crop.hybrid){
 assert.equal(inflateSync(Buffer.from(crop.hybrid.fibres,'base64')).length,512*256*2);
 assert.ok(generated.massCount>0 && generated.strands>0);
 assert.ok(generated.vertices.every(Number.isFinite));
}
const count=arrays.xyz.length/3;
assert.ok(count>start);
assert.ok(indices.every(i=>i<count && arrays.uv[3*i+2]!==4));
assert.ok(arrays.xyz.every(Number.isFinite)&&arrays.normal.every(Number.isFinite));
let strands=0,other=0;
for(let i=start;i<count;i++){
 let total=0;
 for(let j=i*4;j<i*4+4;j++){
   assert.ok(arrays.bones[j]<data.rig.bones);
   total+=arrays.weights[j];
   if(arrays.weights[j]>0&&arrays.bones[j]!==crop.bone)other++;
 }
 assert.ok(Math.abs(total-1)<1e-5);
 if(arrays.uv[i*3+1]===0&&arrays.uv[i*3]<0)strands++;
 const tag=arrays.uv[i*3+2];
 if(crop.hybrid)assert.ok(tag>=6&&tag<10);
 else assert.equal(tag,5);
}
const removed=original.filter(i=>arrays.uv[3*i+2]===4).length;
if(!crop.shell)assert.ok(removed>0);
if(!crop.locks)assert.equal(other,0);
if(crop.style==="long")assert.ok(other>0);
assert.equal(indices.filter(i=>i<start).length,original.length-removed);
console.log({strands:generated?.strands??strands,massTriangles:generated?.massCount/3||0,other,removedTriangles:removed/3,drawTriangles:indices.length/3});
