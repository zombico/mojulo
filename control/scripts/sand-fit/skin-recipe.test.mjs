import test from 'node:test';
import assert from 'node:assert/strict';
import {skinRecipe,seedNeck} from './skin-recipe.mjs';
test('a flat swatch stays flat and one outlier cannot tint the recipe',()=>{
 const rgb=new Uint8Array(3*160*160).fill(102);
 rgb[3*(80*160+120)]=255;
 assert.deepEqual(skinRecipe(rgb,160,[80,40,35,110]),{tone:[.4,.4,.4],fine:0,broad:0,flush:0});
});
test('microcontrast is measured separately from skin colour',()=>{
 const rgb=Uint8Array.from({length:160*160*3},(_,i)=>100+10*(Math.floor(i/3)%2));
 const r=skinRecipe(rgb,160,[80,40,35,110]);
 assert.ok(r.fine>r.broad); assert.equal(r.flush,0);
});
test('new points stay on the neck triangle and preserve input vertices',()=>{
 const v=new Float32Array(1000);
 v[10]=10;v[21]=10;v[9]=v[19]=v[29]=2;
 const old=v.slice(0,30),other=v.slice();
 const n=seedNeck(v,[0,1,2],3,900);
 assert.equal(n,50);
 assert.deepEqual(v.slice(0,30),old);
 seedNeck(other,[0,1,2],3,900);
 assert.deepEqual(v,other);
 for(let j=30;j<n*10;j+=10){
  assert.ok(v[j]>=0&&v[j+1]>=0&&v[j]+v[j+1]<=10.00001);
  assert.equal(v[j+9],2);
 }
 v[9]=0;assert.equal(seedNeck(v,[0,1,2],3,900),3);
});
