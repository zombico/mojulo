import test from 'node:test';
import assert from 'node:assert/strict';
import {bakeFibres,finishLocks} from './strand-tattoo.mjs';
test('the two-channel fibre tile is deterministic and independent of head count',()=>{
 const tile=bakeFibres();
 assert.equal(tile.length,512*256*2);
 assert.deepEqual(tile,bakeFibres());
 assert.notDeepEqual(tile,bakeFibres(72));
 for(const offset of [0,1]){
  let lo=255,hi=0;
  for(let j=offset;j<tile.length;j+=2){lo=Math.min(lo,tile[j]);hi=Math.max(hi,tile[j]);}
  assert.ok(hi-lo>100);
 }
});
test('tips taper and only parted styles get hanging locks',()=>{
 for(const mode of [0,1,2,3,4]){
  let temple=0,locks=0,initial;
  finishLocks(mode,{seed:711,age:46},()=>103,(j,x,y,z,nx,ny,nz,dx,dy,dz,w,g,t,root)=>{
    assert.ok([x,y,z,w].every(Number.isFinite));
    if(!j){initial=w;if(root)temple++;else locks++}
    if(t===1)assert.ok(w<initial*.05);
  },()=>.35);
  assert.equal(temple,64);
  assert.equal(locks,mode===1||mode===2?336:0);
 }
});
