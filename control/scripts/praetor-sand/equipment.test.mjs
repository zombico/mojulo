import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fitEquipment} from '../../lib/graph/jigsaw-sand/equipment.js';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';

test('two opposite tools retain a fixed hand socket and a level guard across a stroke',()=>{
 const dir=mkdtempSync(join(tmpdir(),'equipment-'));
 try{
  const local=name=>fileURLToPath(new URL(name,import.meta.url));
  execFileSync(process.execPath,[local('first.mjs'),dir,local('volgoth.json')]);
  execFileSync(process.execPath,[local('bind.mjs'),join(dir,'first.json')]);
  const plan=JSON.parse(readFileSync(join(dir,'drill.json')));
  const {rig,equipment}=plan,original=structuredClone(rig);
  // Synthetic Sand envelopes for the two atlas assets, real packed glove and pole.
  function box(x,y,z){
   const a=[];
   for(const i of [-x,x])for(let j=-y;j<=y;j+=4)for(const k of [-z,z]){
    const b=Buffer.alloc(16);
    [i,j,k].forEach((v,l)=>b.writeInt16LE(v*32,l*2));
    a.push(b);
   }
   return Buffer.concat(a).toString('base64');
  }
  const block=id=>readFileSync(join(dir,plan.parts[id].block)).toString('base64');
  const assets={closedGlove:block('closedGlove'),shaft:block('shaft'),blade:box(60,244,24),shield:box(240,738,43)};
  const fit=fitEquipment(rig,assets,equipment,plan);
  assert.deepEqual(rig,original);
  const player=createPerformance({...plan,rig:fit.rig});
  const shaft=fit.bindings[0];
  assert.ok(shaft.grip<shaft.before);
  const action='Brace and thrust';
  for(let i=0;i<=300;i++){
   const {tower,pole,tip,gripR,wristL,gripL}=player.sample(action,i/60);
   assert.ok(pole.pivot[1]+shaft.butt*pole.rotation[5]>=shaft.clearance-1e-6);
   assert.ok(Math.abs(tower.rotation[3])<1e-7);
   for(let j=0;j<3;j++){
    // Sampled right hand matrices include the mesh reflection in column zero.
    const m=gripR.rotation.slice(j*3,j*3+3);
    assert.ok(Math.abs(pole.pivot[j]+shaft.grip*m[2]-gripR.pivot[j]+39*m[0]+147*m[1])<1e-6);
    assert.ok(Math.abs(tip.pivot[j]-pole.pivot[j]-1182*m[2])<1e-6);
    assert.ok(Math.abs(tower.rotation[3*j+2]+wristL.rotation[3*j+1])<1e-6);
    assert.ok(Math.abs(tower.pivot[j]-gripL.pivot[j]+39*gripL.rotation[3*j]+147*gripL.rotation[3*j+1])<1e-6);
   }
  }
  assert.throws(()=>fitEquipment(rig,assets,[equipment[1],equipment[1]],plan),/socket/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
