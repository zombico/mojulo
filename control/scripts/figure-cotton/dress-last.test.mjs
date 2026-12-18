import test from 'node:test';
import assert from 'node:assert/strict';
import {fitDressShoes} from '../../lib/graph/footwear/dress-last.js';
import {compileLayered} from '../../lib/graph/polygonizer/station-loft.js';

function pair() {
  const parts={},joints={};
  for(const side of ['R','L']) {
    const x=side==='R'?.08:-.08;
    joints['ankle'+side]={at:[x,0,.04]};
    joints['toeBase'+side]={at:[x,.085,.02]};
    const slots=['front','s01R','back','s01L'];
    const row=(y,z,i)=>({id:'st'+i,points:Object.fromEntries(slots.map((s,j)=>
      [s,[x+[0,.06,0,-.06][j],y+[.05,0,-.05,0][j],z]]))});
    parts['shoes_foot'+side]={group:'Shoes',slots,bind:{blend:{}},stations:[0,1,2,3].map(i=>row(-.023,.103-i*.01,i))};
    parts['shoes_toes'+side]={stations:[row(.124,.04,0)]};
    parts['shoesSole_foot'+side]={stations:[row(0,0,0)]};
    parts['shoesBuckle0_foot'+side]={};
  }
  return {schema:'layered-v1',frame:{up:'z'},parts,rig:{joints},
    dials:{stance:{op:'scale',axis:'x',pivot:0,min:.8,max:1.35,rest:1,parts:Object.keys(parts),blend:{st6:0,back:1,tip:1}}}};
}

test('other footwear and incomplete pairs pass through untouched',()=>{
  const recipe=pair();
  delete recipe.parts.shoesBuckle0_footL;
  assert.equal(fitDressShoes(recipe),recipe);
});

test('dress last is reversible by retaining the input and fits only once',()=>{
  const original=pair(),next=fitDressShoes(original);
  assert.ok(original.parts.shoes_toesR);
  assert.equal(next.parts.shoes_toesR,undefined);
  assert.equal(fitDressShoes(next),next);
  for(const side of ['R','L']) {
    const sole=next.parts['shoesSole_foot'+side],cap=next.parts['shoesCap_foot'+side];
    assert.equal(sole.bind.bone,'foot'+side);
    assert.equal(sole.bind.blend.tip['toes'+side],1);
    assert.equal(cap.bind.blend.tip['toes'+side],1);
    assert.ok(Math.abs(sole.caps.tip[1]-cap.caps.tip[1])<.002);
    assert.equal(next.parts['shoesHeel_foot'+side].stations[0].points.back[2],0);
  }
});

test('every layer follows the stance dial including the sixth station',()=>{
  const {rig,...recipe}=fitDressShoes(pair());
  const base=compileLayered(recipe,{}),wide=compileLayered(recipe,{stance:1.2});
  assert.equal(base.faces.length,wide.faces.length);
  base.vertices.forEach(([x,y,z],i)=>{
    const p=wide.vertices[i];
    assert.ok(Math.abs(p[0]-x*1.2)<.000001);
    assert.equal(p[1],y);
    assert.equal(p[2],z);
  });
});
