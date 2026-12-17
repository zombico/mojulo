import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { bakeRoom, reduceLight } from './room-light.mjs';

test('a thin sheet keeps its colour and opacity at lower resolution', () => {
  const block = Buffer.alloc(32);
  for (let i=0; i<4; i++) block.set([70,15,5,255], i*4);
  assert.deepEqual([...reduceLight(block,[2,2,2])], [70,15,5,255]);
  assert.deepEqual([...reduceLight(Buffer.alloc(32),[2,2,2])], [0,0,0,0]);
});

test('fields and stages without local lights do not allocate a lighting grid', async () => {
  assert.equal(await bakeRoom({field:{}}), null);
  assert.equal(await bakeRoom({lights:[]}), null);
});

test('a translated red tile returns red light and a transparent tile does not occlude', async t => {
  const dir = mkdtempSync(join(tmpdir(),'room-light-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const tile = { name:'stage:floor:test', surface:{metallic:0} };
  const scene = {
    environment:{}, bounds:{ min:[0,0,0], max:[2,2,2] },
    draws:[{mesh:0,first:0,count:1}], materials:[tile],
    meshes:[{material:0,baseVertex:0,firstIndex:0,indexCount:3}],
    lights:[{at:[1,1,1],range:3,intensity:2,color:[1,1,1]}],
  };
  const v = Buffer.alloc(3*28);
  v.writeFloatLE(1,28); v.writeFloatLE(1,60);
  for (let i=0;i<3;i++) v[i*28+16]=255;
  const run = async () => {
    const meta = await bakeRoom(scene,v,[0,1,2],[[1,1,0,0,0,0,0,1,1,1,1,0]],dir);
    const data = gunzipSync(readFileSync(join(dir,meta.file)));
    const [x,y,z] = [1,1,0].map((n,i)=>Math.floor((n-meta.origin[i])/meta.cell));
    const k = 4*(x+meta.size[0]*(y+meta.size[1]*z));
    return [...data.subarray(k,k+4)];
  };
  const pixel = await run();
  assert.ok(pixel[0] > 0);
  assert.deepEqual(pixel.slice(1),[0,0,255]);
  assert.deepEqual(await run(),pixel);
  tile.blend = true;
  assert.deepEqual(await run(),[0,0,0,0]);
});
