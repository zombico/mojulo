import test from 'node:test';
import assert from 'node:assert/strict';
import {tattoo} from './tattoo.mjs';

test('only the selected range contributes and baked head, ear and neck charts stay separate',()=>{
 const points=new Float32Array(40);
 points[1]=95;
 points[10]=64;points[19]=1;
 points[20]=-64;points[29]=1;
 points[31]=40;points[32]=-90;points[39]=2;
 const t=tattoo(points,0,4);
 assert.equal(t.length,1024*768);
 for(const [x,y] of [[512,256],[928,640],[736,640],[320,628]])assert.notEqual(t[1024*y+x],128);
 assert.deepEqual(t,tattoo(points,0,4));
 assert.equal(tattoo(points,1,4)[256*1024+512],128);
});
