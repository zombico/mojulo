import test from 'node:test';
import assert from 'node:assert/strict';
import {coatZone,coatAttribute} from './fur.mjs';

test('the face keeps clean eyes, lids and mouth',()=>{
 for(const name of ['eyeR','lidLowL','jawOpen','mouthCornerL','handR','digit2aR']){
  assert.equal(coatZone(name,.3,.2,.15,0),0);
 }
 assert.equal(coatZone('head',.31,.2,.15,.094),2);
 assert.equal(coatZone('tail',.31,.2,.15,-.38),3);
 assert.equal(coatZone('tailEnd',.31,.2,.15,-.61),3);
});

test('brush, cheeks and chest get distinct marks without changing the rig',()=>{
 const attr=values=>({getX:i=>values[i][0],getY:i=>values[i][1],getZ:i=>values[i][2]});
 const bones=['body:head','bodytail','body:torso','bodytorso','bodytorso','bodytorso'].map(name=>({name}));
 const m={skeleton:{bones},geometry:{attributes:{
  position:{count:6,getY:i=>i===5?-.3:.1},
  color:attr([[.4,.3,.2],[.3,.2,.14],[.7,.55,.34],[.6,.14,.05],[.13,.17,.04],[.21,.18,.07]]),
  skinIndex:{getX:i=>i}
 }}};
 const before=JSON.stringify(m);
 assert.deepEqual([...coatAttribute(m)],[2,3,1,0,0,0]);
 assert.equal(JSON.stringify(m),before);
});
