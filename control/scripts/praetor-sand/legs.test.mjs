import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';
import {bakeLower} from '../../lib/graph/jigsaw-sand/vajra-lower.js';

test('native pelvic track keeps a support boot planted through stance changes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'body-'));
 try{
  const local=name=>fileURLToPath(new URL(name,import.meta.url));
  execFileSync(process.execPath,[local('first.mjs'),dir,local('volgoth.json')]);
  execFileSync(process.execPath,[local('bind.mjs'),join(dir,'first.json')]);
  const plan=JSON.parse(readFileSync(join(dir,'drill.json')));
  const options={lead:'L',turn:{L:23,R:-9},lift:90,transfer:65};
  const lowerBinding=bakeLower(plan,options);
  const player=createPerformance({...plan,lowerBinding});
  const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
  const clip='Brace and thrust',peak={L:0,R:0};
  let prev;
  for(let i=0;i<=600;i++){
   const frame=player.sample(clip,i/120);
   assert.ok(Math.abs(Math.min(frame.footL.pivot[1],frame.footR.pivot[1])-122)<1e-6);
   for(const k of ['L','R']){
    const [hip,knee,ankle]=['leg','calf','foot'].map(n=>frame[n+k].pivot);
    assert.ok(Math.abs(dist(hip,knee)-520)<.3);
    assert.ok(Math.abs(dist(knee,ankle)-496)<.3);
    const last=prev?.['foot'+k].pivot;
    if(last&&last[1]===122&&ankle[1]===122)assert.ok(dist(last,ankle)<1e-5);
    peak[k]=Math.max(peak[k],ankle[1]-122);
   }
   prev=frame;
  }
  for(const k of ['L','R'])assert.ok(Math.abs(peak[k]-90)<1);
  assert.deepEqual(player.sample(clip,0).waist,prev.waist);
  assert.throws(()=>bakeLower(plan,{...options,lift:-1}),/positive lift/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
