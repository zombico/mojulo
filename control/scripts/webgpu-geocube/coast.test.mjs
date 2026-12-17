import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bakeCity,section} from './coast.mjs';

test('a tangency or a flat surface produces no phantom shoreline',()=>{
  assert.equal(section([[0,0,0],[1,0,1],[0,1,1]],0),null);
  assert.equal(section([[0,0,0],[1,0,0],[0,1,0]],0),null);
});

test('water height comes from the mesh and only a bank contributes a shoreline',t=>{
  const dir=mkdtempSync(join(tmpdir(),'coast-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const v=Buffer.alloc(28*4);
  [[0,0,2],[0,0,1],[1,0,3],[0,1,3]].forEach((p,i)=>p.forEach((x,j)=>v.writeFloatLE(x,28*i+4*j)));
  const tri={baseVertex:1,firstIndex:0,indexCount:3,vertices:3};
  const s={materials:[{name:'geocity:water'}],meshes:[{...tri,name:'geocity:sand'},{...tri,name:'geocity:tower'}]};
  bakeCity(s,v,[0,1,2],dir);
  assert.equal(s.coast,undefined);
  s.meshes.push({name:'geocity:water',baseVertex:0,vertices:1});
  bakeCity(s,v,[0,1,2],dir);
  assert.equal(s.coast.z,2);
  assert.equal(s.coast.segments,1);
  assert.equal(s.materials[0].lake,true);
  assert.equal(readFileSync(join(dir,s.coast.map.file)).toString('ascii',1,4),'PNG');
});
