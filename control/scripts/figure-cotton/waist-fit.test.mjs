import assert from 'node:assert/strict';
import test from 'node:test';
import {hipEase} from '../../lib/graph/outfit/hip-tape.js';
import {fitWaistMotion} from '../../lib/graph/outfit/waist-fit.js';

test('hip ease wraps only trousers at the body landmark',()=>{
  const vertices=[],faces=[],provenance=[];
  for(const z of [.7,.9]) for(const [x,y] of [[1,1],[-1,1],[-1,-1],[1,-1]]) {
    vertices.push([x*.12,y*.12,z]);
    provenance.push({part:'skinBottom_pelvis'});
  }
  for(let j=0;j<4;j++) faces.push([j,(j+1)%4,4+(j+1)%4,4+j]);
  const mesh={seatJoin:true,vertices,faces,provenance};
  const rig={joints:{neckHub:{at:[0,0,1.4]}}};
  const tape={girth:{hip:92},drop:{hip:60}};
  assert.deepEqual(hipEase(mesh,rig,tape),{body:92,cloth:96,ease:4});
  assert.equal(hipEase({...mesh,seatJoin:null},rig,tape),null);
  assert.equal(hipEase(mesh,rig,{...tape,drop:{hip:10}}),null);
});

test('coincident band edges share spine weights without changing thigh anchors',()=>{
  const parts={pelvis:{stations:[{id:'a'}]},torso:{stations:[{id:'b'}]}};
  const recipe={parts,rig:{joints:{hipR:{at:[.1,0,.8]},navel:{at:[0,0,1]}}}};
  const mesh={seatJoin:true,jacketFit:true,clothPins:[],
    pointIds:['pelvis/a.back','torso/b.back','rib','coat','leg'],
    vertices:[.90,1.1,1,1,.76].map(z=>[0,0,z]),
    provenance:['pelvis','torso','outerRib_waist','outer_torso','bottom_legR'].map(part=>({part}))};
  const fit=fitWaistMotion(mesh,recipe);
  assert.deepEqual(fit.clothPins.map(p=>p[0]),[2,3]);
  for(const [,src,w] of fit.clothPins) {
    assert.deepEqual(src.slice(0,2),[0,1]);
    assert.ok(Math.abs(w[0]-.5)<1e-8 && Math.abs(w[1]-.5)<1e-8 && w[2]===0);
  }
  assert.equal(fitWaistMotion(fit,recipe),fit);
  assert.equal(mesh.clothPins.length,0);
});
