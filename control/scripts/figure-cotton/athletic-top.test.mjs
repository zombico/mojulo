import test from 'node:test';
import assert from 'node:assert/strict';
import {athleticTop} from './athletic-top.js';
import {topCoordinates} from './athletic-trim.js';

const recipe={rig:{joints:{shoulderR:{at:[.16,0,1.3]},navel:{at:[0,0,1]},hipR:{at:[.09,0,.85]}}}};
const mesh={
  vertices:[[-.1,0,.93],[.1,0,.93],[-.1,0,1.2],[.1,0,1.2]],
  provenance:[0,1,2,3].map(station=>({part:'top_body',station})),
  faces:[[0,1,2],[2,1,3]],groups:['Top','Top'],faceIds:['a','b'],
  pointIds:['top_body/scoop.0','b','c','d'],tankPins:[],
};
test('sports hems share one crossing on the diagonal and preserve the scoop',()=>{
  for(const kind of ['crop','bra']) {
    const m=athleticTop(mesh,recipe,kind);
    assert.equal(m.clothPins.length,3);
    assert.equal(new Set(m.pointIds).size,m.vertices.length);
    for(const [i,,weights] of m.clothPins) {
      assert.ok(Math.abs(m.vertices[i][2]-m.athletic.hem)<1e-8);
      assert.equal(weights[0]+weights[1],1);
    }
    assert.ok(m.faces.flat().every(i=>m.vertices[i][2]>=m.athletic.hem-1e-8));
  }
  assert.equal(mesh.vertices.length,4);
  assert.equal(mesh.tankPins.length,0);
});
test('binding follows open rim edges and excludes the lower hem',()=>{
  const p={indices:mesh.faces.flat(),xyz:mesh.vertices.flat().map(x=>x*10000),panels:[0,0,0,0]};
  const {coords}=topCoordinates(p,{hem:.93,span:.159,kind:'tank'});
  assert.equal(coords[11],0);
  assert.ok(coords[3]>40);
  assert.ok(coords.every(Number.isFinite));
});
