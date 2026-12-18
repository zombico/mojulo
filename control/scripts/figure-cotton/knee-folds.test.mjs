import test from 'node:test';
import assert from 'node:assert/strict';
import {bendFolds,foldDepth,panelFolds} from '../../lib/graph/polygonizer/knee-folds.js';

test('fabric relief stays on the compression side and varies with material',()=>{
  for(const cloth of ['denim','wool','jersey']) {
    assert.equal(foldDepth(cloth,.07,0,1),0);
    assert.ok(foldDepth(cloth,0,0,-1)>0);
  }
  assert.equal(foldDepth('unknown',0,0,-1),0);
  assert.ok(foldDepth('denim',.069,0,-1)>foldDepth('wool',.069,0,-1));
  assert.ok(foldDepth('wool',-.118,0,-1)>foldDepth('jersey',-.118,0,-1));
});

test('right and left panels mirror, bend independently and return to neutral',()=>{
  const joints={},vertices=[],folds=[];
  for(const side of ['R','L']) {
    const sign=side==='R'?1:-1;
    for(const [key,z] of [['hip',1],['knee',.5],['ankle',0]]) joints[key+side]=[sign,0,z];
    const name='bottom_leg'+side,ids=new Map(),slots=['outer','back','inner','front'];
    const zone={rig:{joints},leg:.5,mobility:[1,1,1,1],ids:[]};
    for(const [i,[x,y]] of [[.07*sign,0],[0,-.07],[-.07*sign,0],[0,.07]].entries()){
      ids.set(name+'/row.'+slots[i],i);
      zone.ids.push(vertices.length);
      vertices.push([sign+x,y,.52]);
    }
    const panel={slots,stations:[{id:'row'}]};
    assert.equal(panelFolds({vertices},zone,ids,name,panel,side,{family:'woven'}),null);
    folds.push(panelFolds({vertices},zone,ids,name,panel,side,{cloth:'denim'}));
  }
  assert.equal(bendFolds(vertices,joints,folds),vertices);
  const bent={...joints,ankleR:[1,-.5,.5]};
  const one=bendFolds(vertices,bent,folds);
  assert.ok(one[0][0]>vertices[0][0]);
  assert.equal(one[3],vertices[3]);
  assert.equal(one[4],vertices[4]);
  const both=bendFolds(vertices,{...bent,ankleL:[-1,-.5,.5]},folds);
  assert.equal(both[0][0],-both[4][0]);
  assert.equal(both[1][1],both[5][1]);
  assert.deepEqual(vertices[0],[1.07,0,.52]);
});
