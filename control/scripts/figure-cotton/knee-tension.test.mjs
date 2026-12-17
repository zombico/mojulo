import test from 'node:test';
import assert from 'node:assert/strict';
import {kneeResponse,relaxSeat} from '../../lib/graph/polygonizer/seat-tension.js';

test('the panel overrides the outfit and stiffer trousers transfer load sooner',()=>{
  const denim=kneeResponse({},{cloth:'denim'});
  const jersey=kneeResponse({},{cloth:'jersey'});
  assert.ok(denim.give<jersey.give && denim.travel>jersey.travel);
  assert.deepEqual(kneeResponse({rigidity:.18},{cloth:'denim'}),jersey);
  assert.deepEqual(kneeResponse({material:'wool'},{cloth:'denim'}),kneeResponse({},{cloth:'wool'}));
  assert.deepEqual(kneeResponse({},{cloth:'unknown',family:'knit'}),kneeResponse({},{cloth:'knit'}));
});

test('an independent knee band draws from mobile rows and leaves the seat and cuff fixed',()=>{
  const rig={joints:{a:[0,0,0],b:[0,0,1],c:[.02,0,0],d:[.02,0,1]},
    bones:[{id:'fixed',head:'a',tail:'b'},{id:'moving',head:'c',tail:'d'}]};
  const rest=[[0,0,.3],[0,0,0],[.02,0,0],[.02,0,-.2]];
  const knee={ids:[1,2,3],joints:[[0],[1],[1]],weights:[[1],[1],[1]],
    edges:[0,1,.02,1,2,.2],mobility:[0,1,0],leg:.4};
  const seat={rig,ids:[0],joints:[[0]],weights:[[1]],edges:[],mobility:[1],leg:.4};
  const solve=(cloth,dx)=>relaxSeat(rest,{...rig.joints,c:[.02+dx,0,0],d:[.02+dx,0,1]},
    {...seat,knee:{...knee,...kneeResponse({},{cloth})}});
  assert.equal(solve('denim',0),rest);
  assert.equal(solve('jersey',.004),rest);
  assert.ok(solve('denim',.004)[2][0]<.02);
  const bent=solve('denim',.08);
  for(const i of [0,1,3]) assert.equal(bent[i],rest[i]);
  assert.ok(Math.abs(.02-bent[2][0]-knee.leg*kneeResponse({},{cloth:'denim'}).travel)<1e-8);
});
