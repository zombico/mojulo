import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,stream,move,dt} from './stream.mjs';

function run(s,seconds,rate){
  for(let i=0;i<Math.round(seconds/dt);i++)advance(s,rate);
  assert.ok(Math.abs(s.input-s.stored-s.out)<1e-9);
  return s;
}

test('wet paths on either side of the dry boulder meet downstream',()=>{
  const s=run(stream(),8);
  assert.ok(s.upper>.3&&s.lower>.3);
  const {nx,ny,fluid:{d}}=s.field;
  assert.equal(d[27*nx+40],0);
  // Restrict the flood fill to the downstream half, excluding a connection
  // through the spring. Do not allow diagonal shortcuts or sub-mm films.
  const todo=[18*nx+40],seen=new Set();
  while(todo.length){
    const k=todo.pop();
    if(k<0||k>=nx*ny||k%nx<40||seen.has(k)||d[k]<.01)continue;
    seen.add(k);
    todo.push(k+1,k-1,k+nx,k-nx);
  }
  assert.ok(seen.has(36*nx+40));
  assert.ok(seen.has(27*nx+58));
});

test('offsetting the boulder reverses the dominant branch at eight seconds',()=>{
  const n=run(stream(-.85),8),s=run(stream(.85),8);
  assert.ok(n.lower>9*n.upper&&s.upper>9*s.lower);
  assert.equal(n.input,s.input);
});

test('moving and removing the stone and closing the spring preserve the water budget',()=>{
  const s=run(stream(),10);
  const input=s.input;
  move(s,-.85);
  run(s,2,0);
  move(s,null);
  run(s,4,0);
  assert.equal(input,s.input);
  assert.ok(s.out>0);
  assert.ok(s.field.fluid.d.every(x=>x>=0));
});
