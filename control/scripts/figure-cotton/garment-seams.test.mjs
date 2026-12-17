import assert from 'node:assert/strict';
import test from 'node:test';
import { seamCoordinates } from './garment-seams.js';

test('shoulder curves mirror and use the actual hem height',()=>{
  const xyz=Int16Array.of(-1746,0,13000,1746,0,13000,900,600,10060);
  const coords=seamCoordinates({xyz,panels:[1,1,0]},{hem:1006},[.18,0,1.3]);
  assert.deepEqual(coords.slice(0,4),coords.slice(4,8));
  assert.ok(Math.abs(coords[0])<.001);
  assert.equal(coords[9],0);
});

test('each trouser leg follows its own side profile and cuff',()=>{
  const paths=[[800,0,1300,100],[900,10,1400,70]];
  const xyz=Int16Array.of(-800,50,1050,800,40,1150,800,110,1600,-800,-50,800);
  const coords=seamCoordinates({xyz,panels:[2,2,2,2]},{paths});
  assert.deepEqual([...coords],[0,25,105,-80,0,25,115,80,4,70,160,80,-5,0,80,-80]);
});
