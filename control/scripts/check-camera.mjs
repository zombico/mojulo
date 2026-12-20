// Exercise the actual packed scene and resolve a moving camera on every
// published observation. No GPU is required for this second history check.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {visibilityProbe,resolveView} from '../lib/graph/scene/webgpu-adaptive.js';
import {runWorld} from '../lib/graph/scene/world-clock.js';
import {bindPose} from '../lib/graph/scene/participant-world.js';

const html=readFileSync(process.argv[2],'utf8');
const [values,keys]=JSON.parse(html.split(')(...')[1].split(');')[0]);
const file=ext=>Buffer.from(values[new Map(keys).get('packs/World/scene.'+ext)],'base64');
const scene=JSON.parse(file('json'));
const bytes=Uint8Array.from(file('bin')).buffer;
const slots=JSON.parse(html.match(/const roleSlots=(\[.*?\]);/)[1]);
const probe=visibilityProbe(scene,bytes,slots);
const rows=new Float32Array(bytes,scene.vertexBytes+scene.indexBytes,scene.instanceBytes/4).slice();
const pose=bindPose(scene,rows);
const hidden=new Set(scene.participants.flatMap(p=>p.proxyRows));
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const input=i=>({y:i>=150?1:0});
const hashes=[];
const control=runWorld(scene,r=>hashes.push(digest(r)));
control.restart({sea:true});
control.advance(360,input);
if(process.argv[3])assert.deepEqual(hashes,JSON.parse(readFileSync(process.argv[3])).hashes);
const c=scene.cameras.find(v=>v.name==='Tray');
const dir=c.look.map((x,i)=>x-c.at[i]),f=dir.map(x=>x/Math.hypot(...dir));
const yaw=Math.atan2(f[1],f[0]),r=[Math.sin(yaw),-Math.cos(yaw),0];
const up=[-Math.cos(yaw)*f[2],-Math.sin(yaw)*f[2],Math.hypot(f[0],f[1])];
const seen=Array.from({length:4},()=>({form:new Set(),capture:new Set()}));
const switches=[0,0,0,0];
let previous;
const trace=[];
const active=runWorld(scene,record=>{
  const range=.55+3.45*(1-Math.cos(2*Math.PI*(record.tick-1)/359))/2;
  const eye=c.at.map((v,i)=>c.look[i]+(v-c.look[i])*range);
  pose(record);
  const sample=probe({eye,f,r,up,t:Math.tan(c.yfov/2),aspect:640/368},rows,record.depth,hidden);
  const axes=resolveView(sample,previous);
  for(const [i,item] of seen.entries()){
    item.form.add(axes.form[i]);item.capture.add(axes.capture[i]);
    if(previous&&(axes.form[i]!==previous.form[i]||axes.capture[i]!==previous.capture[i]))switches[i]++;
  }
  if(process.argv[4])trace.push({tick:record.tick,range,...axes});
  previous=axes;
  assert.equal(digest(record),hashes[record.tick-1]);
});
active.restart({sea:true});
active.advance(360,input);
assert.deepEqual(active.read(),control.read());
const roles=seen.map(({form,capture},i)=>{
  assert.equal(form.size,2);assert.ok(capture.size>1);
  return {form:[...form].sort(),capture:[...capture].sort(),switches:switches[i]};
});
console.log(JSON.stringify({ticks:active.tick,roles},null,2));
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(trace),{flag:'wx'});
