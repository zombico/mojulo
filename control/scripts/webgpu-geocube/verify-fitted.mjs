// Validate the actual portable page without evaluating embedded JavaScript.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import assert from 'node:assert/strict';
const html=readFileSync(process.argv[2],'utf8');
const payload=html.split('rig,title}=')[1].split(';\nconst actors=')[0];
const {actor,track,rig,tattoo}=JSON.parse(payload);
const data=(s,T)=>new T(Uint8Array.from(inflateSync(Buffer.from(s,'base64'))).buffer);
const field=data(tattoo,Uint8Array);
assert.equal(field.length,1024*768);
assert.ok(field.some(v=>v!==128));
assert.equal(data(rig.map,Uint8Array).length,rig.page*rig.pageH);
assert.equal(data(rig.rough,Uint8Array).length,rig.page*rig.pageH);
const xyz=data(rig.pos,Float32Array), indices=data(rig.indices,Uint32Array);
const joints=data(rig.joints,Uint16Array), weights=data(rig.weights,Float32Array);
const keys=data(rig.keys,Float32Array),colors=data(rig.colors,Float32Array);
const count=xyz.length/3;
assert.ok(xyz.every(Number.isFinite) && keys.every(Number.isFinite));
assert.ok(indices.every(i=>i<count));
assert.equal(keys.length,rig.bones*12*rig.roots.length);
assert.equal(joints.length,4*count);
assert.equal(weights.length,4*count);
assert.equal(colors.length,xyz.length);
assert.equal(rig.roots.length,Math.ceil(track.seconds*rig.hz)+1);
assert.equal(rig.unreachable,0);
let throat=0,skin=0;
for(let i=0;i<count;i++){
  let sum=0;
  for(let k=4*i;k<4*i+4;k++){
    assert.ok(joints[k]<rig.bones);
    sum+=weights[k];
  }
  assert.ok(Math.abs(sum-1)<.001);
  if(colors[i*3]===-2)throat++;
  if(colors[i*3]===-1)skin++;
}
assert.ok(throat>0 && skin>0);
console.log({plate:actor.name,frames:track.frames,bones:rig.bones,bodyFrames:rig.roots.length,
  page:[rig.page,rig.pageH],count,skin,throat,triangles:indices.length/3});
