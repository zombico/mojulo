import test from 'node:test';
import assert from 'node:assert/strict';
import {riverUV} from './channel.mjs';

test('runs downstream on either bend orientation and between rows',()=>{
  const up=riverUV([[0,0],[3,4],[3,6]]);
  const down=riverUV([[3,6],[3,4],[0,0]]);
  assert.deepEqual(up(2,2),[.5,2.5]);
  assert.deepEqual(down(2,2),[.5,4.5]);
  assert.deepEqual(down(3,6.5),[0,-.5]);
  assert.deepEqual(up(3,6),[0,7]);
  assert.equal(riverUV([]),undefined);
});

import {waterVelocity} from './channel.mjs';
test('a feeder turns into the river and follows its downstream direction',()=>{
  for(const sign of [-1,1]){
    const sample=waterVelocity({line:[[6,0],[6,sign*10]],speed:4,brook:2,mouths:[[0,4,0,1]]});
    assert.equal(sample(0,0)[0],2);
    assert.ok(sample(4,0)[0]>0&&sample(4,0)[1]*sign>0);
    assert.equal(sample(6,0)[1],4*sign);
    assert.equal(sample(4,2)[1],4*sign);
  }
});
