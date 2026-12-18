import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, bindAssembly } from '../../lib/graph/jigsaw-sand/compile.js';
import { adornBlock } from '../../lib/graph/jigsaw-sand/adorn.js';
import { planSheets } from '../../lib/graph/jigsaw-sand/sheets.js';
import { createPerformance } from '../../lib/graph/jigsaw-sand/performance.js';

test('a packed plate can be finished without altering the source, normals, back or emission', () => {
  const b = Buffer.alloc(48);
  for (const i of [0,16,32]) {
    b.writeInt16LE(32,i+4);
    b.writeInt8(i === 16 ? -127 : 127,i+14);
    b[i+9] = 38;
  }
  b[47] = 255;
  const before = Buffer.from(b);
  const gold = adornBlock(b,{size:[200,200,100],adorn:{motif:'sun'}});
  assert.deepEqual(b,before);
  assert.equal(gold[10],1);
  assert.deepEqual(gold.subarray(12),b.subarray(12));
  assert.deepEqual(gold.subarray(0,6),b.subarray(0,6));
  assert.equal(gold[9],b[9]);
  assert.throws(()=>adornBlock(b,{size:[1,1,1],adorn:{motif:'unknown'}}),/Expected sun/);
});

test('a procedural guard keeps the same harness, attacks and untouched blocks across a one-slot replacement', async t => {
  const dir = mkdtempSync(join(tmpdir(),'solstice-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const build = sheetParts => {
    const spec = JSON.parse(readFileSync(new URL('solstice.json',import.meta.url)));
    spec.regalia.sheetParts = sheetParts;
    const path = join(dir,'spec.json');
    writeFileSync(path,JSON.stringify(spec));
    execFileSync(process.execPath,[fileURLToPath(new URL('first.mjs',import.meta.url)),dir,path]);
    return planSheets(JSON.parse(readFileSync(join(dir,'first.json'))));
  };
  const block = file => readFileSync(join(dir,file));
  const plain = build([]);
  assert.deepEqual(plain.sheets,[]);
  const {payload} = await assemble(plain.recipe,{block,image:()=>assert.fail('unexpected image request')});
  const mixed = build(['bell']);
  assert.deepEqual(mixed.sheets.flatMap(s=>s.slots.filter(v=>v.used).map(v=>v.id)),['bell']);
  const cache = new Map();
  const image = ref => {
    assert.equal(ref.slot,'bell');
    const data = Buffer.alloc(48*48*4,255);
    return {width:48,height:48,data};
  };
  const {payload:other} = await assemble(mixed.recipe,{block,image,cache});
  assert.deepEqual(payload.rig,other.rig);
  assert.deepEqual(payload.performanceRig,other.performanceRig);
  assert.deepEqual(Object.keys(payload.assets).filter(k=>payload.assets[k]!==other.assets[k]),['bell']);
  assert.deepEqual(createPerformance(payload).sample('Gravefall',2.34),
    createPerformance(other).sample('Gravefall',2.34));
  const rebound = bindAssembly(plain.recipe,payload.assets).payload;
  assert.deepEqual(rebound.assets,payload.assets);
  const base = Buffer.from([...cache.values()][0].bytes);
  delete mixed.recipe.parts.bell.adorn;
  const again = await assemble(mixed.recipe,{block,image,cache});
  assert.equal(again.report.parts.bell.hit,true);
  assert.deepEqual([...cache.values()][0].bytes,base);
  assert.ok(again.payload.assets.bell!==other.assets.bell);
});

test('Reed Keeper changes silhouette and staff while preserving the Solstice rig without a sheet', async t => {
  const dir=mkdtempSync(join(tmpdir(),'reed-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  async function generate(name){
    const local = file => fileURLToPath(new URL(file,import.meta.url));
    execFileSync(process.execPath,[local('first.mjs'),dir,local(name+'.json')]);
    const {recipe,sheets}=planSheets(JSON.parse(readFileSync(join(dir,'first.json'))));
    assert.deepEqual(sheets,[]);
    const {payload}=await assemble(recipe,{
      block:file=>readFileSync(join(dir,file)),
      image:()=>assert.fail('unexpected sheet'),
    });
    return payload;
  }
  const guard=await generate('solstice'), reed=await generate('reed');
  assert.deepEqual(guard.rig,reed.rig);
  assert.deepEqual(createPerformance(guard).sample('Salute',1),createPerformance(reed).sample('Salute',1));
  function span(payload,part,axis){
    const block=Buffer.from(payload.assets[part],'base64');
    let lo=Infinity,hi=-Infinity;
    for(let i=2*axis;i<block.length;i+=16){
      const p=block.readInt16LE(i);
      lo=Math.min(p,lo);hi=Math.max(p,hi);
    }
    return (hi-lo)/32;
  }
  assert.ok(span(reed,'hood',0)>2*span(guard,'hood',0));
  assert.ok(span(reed,'haft',2)>2*span(guard,'haft',2));
});
