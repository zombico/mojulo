// Compare the two real export_model pages, including packed rows and Rupa.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {mountParticipants,fits} from '../lib/graph/scene/participant-world.js';
import {mountMemoryRuntime,mountStride} from '../lib/graph/rupa/material-memory.js';
import {sceneryActors} from '../lib/graph/rupa/actors.js';

function trace(path){
  const [values,keys]=JSON.parse(readFileSync(path,'utf8').split(')(...')[1].split(');')[0]);
  const read=file=>Buffer.from(values[new Map(keys).get('packs/World/'+file)],'base64');
  const s=JSON.parse(read('scene.json'));
  const rows=new Float32Array(Uint8Array.from(read('scene.bin').subarray(s.vertexBytes+s.indexBytes)).buffer);
  const w=mountParticipants(s,rows,mountMemoryRuntime,mountStride,sceneryActors,fits);
  const [a,b]=w.people,log={};
  function note(k){
    for(const p of w.people)for(const i of [...p.rows,...p.proxyRows])
      p.transform.pos.forEach((x,j)=>assert.ok(Math.abs(x-rows[i*12+j])<.0001));
    log[k]={pilot:w.pilot,gate:w.gate.z,bodies:w.people.map(p=>[p.id,p.support,...p.transform.pos.map(v=>+v.toFixed(4))]),
      marks:w.marks.map(m=>[m.kind,m.x,m.y,m.z])};
  }
  note('start');
  assert.equal(w.gate.z,3.2);
  w.step(4.9/2.45,0,1);
  assert.ok(w.marks.some(m=>m.kind==='wet'));
  const wet=w.marks.filter(m=>m.kind==='wet');
  note('below');
  w.switch();
  const seen=new Set();
  for(let i=0;i<240;i++){
    w.step(1/60,0,1);
    seen.add(b.support);
    if(i===112){w.swap();note('stair');}
  }
  w.step(.3/2.45,0,1);
  assert.equal(seen.size,28);
  assert.equal(b.support,'landing');
  note('top');
  w.step(4.65/2.45,-1,0);
  w.swap();
  for(let i=0;i<2;i++)assert.ok(Math.abs(a.transform.pos[i]-b.transform.pos[i])<.00001);
  assert.equal(b.transform.pos[2]-a.transform.pos[2],5);
  assert.ok(wet.every(m=>w.marks.includes(m)));
  note('stacked');
  w.step(.5,0,-1);
  assert.equal(b.support,'landing');
  w.step(4.65/2.45,1,0);
  w.step(4.2,0,-1);
  assert.equal(b.support,'floor');
  assert.equal(b.transform.pos[2],0);
  note('returned');
  w.switch();w.step(.43,0,1);w.toggle();
  assert.ok(w.gate.blocked);
  w.step(1,0,1);w.toggle();w.step(1,0,0);
  assert.equal(w.gate.z,0);
  note('separated');
  return log;
}
const [gray,built]=process.argv.slice(2).map(trace);
assert.deepEqual(gray,built);
console.log(JSON.stringify(built,null,2));
