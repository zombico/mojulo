import test from 'node:test';
import assert from 'node:assert/strict';
import {fitSeatTension,relaxSeat} from '../../lib/graph/polygonizer/seat-tension.js';

const rig={joints:{a:[0,0,0],b:[0,0,1],c:[.02,0,0],d:[.02,0,1]},
  bones:[{id:'fixed',head:'a',tail:'b'},{id:'moving',head:'c',tail:'d'}]};
const rest=[[0,0,0],[.02,0,0],[.021,0,0]];
const seat={rig,ids:[0,1,2],joints:[[0],[1],[1]],weights:[[1],[1],[1]],
  edges:[0,1,.02],mobility:[0,1,1],leg:.4};

test('unjoined outfits and unstressed poses stay unchanged',()=>{
  const mesh={vertices:rest};
  assert.equal(fitSeatTension(mesh,{}),mesh);
  assert.equal(relaxSeat(rest,rig.joints,seat),rest);
});

test('only connected fabric takes load, with a bounded correction and a fixed waist',()=>{
  const moved={...rig.joints,c:[.09,0,0],d:[.09,0,1]};
  const result=relaxSeat(rest,moved,seat);
  assert.equal(result[0],rest[0]);
  assert.equal(result[2],rest[2]);
  assert.ok(result[1][0]<.02 && result[1][0]>=.02-.064*seat.leg-1e-9);
  assert.deepEqual(rest[1],[.02,0,0]);
});

test('a rotated thigh receives the displacement in its local frame',()=>{
  const moved={...rig.joints,c:[.04,0,0],d:[1.04,0,0]};
  const result=relaxSeat(rest,moved,seat);
  assert.ok(Math.abs(result[1][0]-.02)<1e-9);
  assert.ok(result[1][2]<-.015);
});
