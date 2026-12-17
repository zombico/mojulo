import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';
import {bakeUpper} from '../../lib/graph/jigsaw-sand/vajra-upper.js';

test('native upper tracks bypass Sand shoulder rhythm and keep arms attached between frames',()=>{
 const dir=mkdtempSync(join(tmpdir(),'body-'));
 try{
  const local=name=>fileURLToPath(new URL(name,import.meta.url));
  execFileSync(process.execPath,[local('first.mjs'),dir,local('volgoth.json')]);
  execFileSync(process.execPath,[local('bind.mjs'),join(dir,'first.json')]);
  const plan=JSON.parse(readFileSync(join(dir,'drill.json')));
  const assets={ribs:readFileSync(join(dir,'ribs.sand')).toString('base64')};
  const upperBinding=bakeUpper(plan,assets);
  const p=createPerformance({...plan,upperBinding},()=>assert.fail('unexpected fallback'));
  const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
  const clip='Brace and thrust';
  const initial=p.sample(clip,1.35);
  for(const action of Object.keys(upperBinding.clips)){
   for(let t=0;t<=300;t+=3){
    const m=p.sample(action,t/60);
    for(const k of ['L','R']){
     const pos=n=>m[n+k].pivot;
     assert.ok(Math.abs(dist(pos('arm'),pos('wrist'))-373)<1e-5);
     assert.ok(Math.abs(dist(pos('wrist'),pos('grip'))-321)<1e-5);
     assert.deepEqual(pos('arm'),pos('cap'));
    }
   }
  }
  const a=p.pose(0,clip,0,0).landmarks,b=p.pose(2.7,clip,0,0).landmarks;
  assert.ok(dist(a.scapulaInfR,b.scapulaInfR)>30);
  assert.ok(Math.abs(dist(a.scapulaInfR,a.scapulaAcrR)-dist(b.scapulaInfR,b.scapulaAcrR))<.005);
  assert.deepEqual(initial,p.sample(clip,1.35));
 }finally{rmSync(dir,{recursive:true,force:true})}
});
