import test from 'node:test';
import assert from 'node:assert/strict';
import {closeToSoil,patch,scoop,strokes} from './dig.mjs';
import {backpack,collect,nextNight} from './pack.mjs';

test('the dirt leaves the trailing paw during each alternating scrape',()=>{
 strokes.forEach((t,i)=>{
  const side=i%2?-1:1;
  assert.ok(scoop(t,side).y<scoop(t-.09,side).y);
  assert.ok(scoop(t,side).z<.12);
  assert.ok(scoop(t,-side).z>.12);
 });
});
test('loose soil is reachable from the path but not the fence or beds',()=>{
 assert.ok(closeToSoil(patch.x,patch.y-1.11,0));
 assert.ok(!closeToSoil(patch.x,patch.y,1.52));
 assert.ok(!closeToSoil(14.9,5.1,0));
});
test('a buried find survives reload and never displaces a bin reward',()=>{
 const p=backpack(JSON.stringify({kept:['acorn','acorn']}));
 assert.deepEqual(p.kept,['acorn']);
 for(let night=0;night<4;night++){
  for(let i=0;i<3;i++)assert.notEqual(collect(p,i).extra,'acorn');
  nextNight(p);
 }
 assert.equal(p.kept.length,5);
 assert.deepEqual(p.eaten,[]);
});
