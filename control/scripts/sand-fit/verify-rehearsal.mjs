// Check the generated artifact in a second process with no project DB.
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';

const page=readFileSync(process.argv[2],'utf8');
function payload(prefix) {
  const line=page.split('\n').find(s=>s.trimStart().startsWith(prefix));
  assert.ok(line,'missing '+prefix);
  return JSON.parse(line.slice(line.indexOf('=')+1,-1));
}
const {track,portrait}=payload('const {subject,portrait,');
const rig=payload('const rig=');
const unpack=(name,Type)=>new Type(Uint8Array.from(inflateSync(Buffer.from(rig[name],"base64"))).buffer);
assert.equal(portrait,'lin');
assert.equal(rig.roots.length,Math.ceil(track.seconds*rig.hz)+1);
const joints=unpack('joints',Uint16Array),weights=unpack('weights',Float32Array);
const positions=unpack('pos',Float32Array),indices=unpack('indices',Uint32Array);
const keys=unpack('keys',Float32Array);
assert.ok(keys.every(Number.isFinite)&&rig.roots.flat().every(Number.isFinite));
assert.equal(keys.length,rig.bones*12*rig.roots.length);
assert.equal(weights.length,positions.length/3*4);
assert.equal(joints.length,weights.length);
assert.ok(indices.length>0&&indices.every(i=>i<positions.length/3));
for(let i=0;i<weights.length;i+=4){
  assert.ok(Math.abs(weights.slice(i,i+4).reduce((a,b)=>a+b)-1)<.001);
  for(let k=i;k<i+4;k++)if(weights[k])assert.ok(joints[k]<rig.bones);
}
const [start,end]=[rig.roots[0],rig.roots.at(-1)];
assert.ok(start[1]<end[1]&&rig.roots.some(r=>r[2]>30));
assert.deepEqual(end.slice(0,3),[0,0,0]);
assert.ok(rig.cues.length===2&&rig.cues.every(c=>c.start<c.end&&c.end<=track.seconds));
assert.ok(rig.roots[Math.floor(rig.cues[0].start*rig.hz)][2]===0);
console.log({portrait,seconds:track.seconds,keys:rig.roots.length,triangles:indices.length/3,cues:rig.cues});
if(rig.originalKeys){
  const original=unpack('originalKeys',Float32Array);
  assert.equal(original.length,keys.length);
  assert.equal(rig.originalRoots.length,rig.roots.length);
  assert.ok(original.every(Number.isFinite));
  for(let i=0;i<rig.roots.length;i++){
    assert.deepEqual(rig.roots[i].slice(0,3),rig.originalRoots[i].slice(0,3));
  }
  assert.notDeepEqual(original,keys);
  assert.ok(page.includes('id=stance'));
}
