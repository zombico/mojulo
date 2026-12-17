import test from 'node:test';
import assert from 'node:assert/strict';
import {fitLayerMotion} from '../../lib/graph/outfit/layer-motion.js';

const recipe={rig:{joints:{shoulderR:{at:[.2,0,1.5]},navel:{at:[0,0,1.1]}}}};
const vertices=[[.1,.1,1.4],[.16,.1,1.4],[.13,.11,1.4],[.13,.11,1.4],
  [.13,.11,1.1],[.5,.1,1.4],[.13,.11,1.4],[.13,.11,1.4]];
const parts=['torso','torso','vest_body','outer_torso','outer_body','top_body','outer_armL','outerZipTape'];
const mesh={layerFit:{outer:{}},vertices,pointIds:parts.map((p,i)=>p+'/st'+i),
  provenance:parts.map(part=>({part})),clothPins:[[4,[1],[1]]]};

test('coincident layers sample the same torso motion and preserve old pins',()=>{
  const before=structuredClone(mesh);
  const fit=fitLayerMotion(mesh,recipe);
  assert.deepEqual(mesh,before);
  assert.equal(fit.vertices,mesh.vertices);
  assert.equal(fit.layerMotion,2);
  assert.equal(fit.clothPins[0],mesh.clothPins[0]);
  for(const [i,src,w] of fit.clothPins.slice(1)) {
    assert.deepEqual(src,[i,0,1]);
    assert.ok(Math.abs(w[1]-.5)<1e-9 && Math.abs(w[2]-.5)<1e-9);
    assert.ok(Math.abs(w.reduce((s,x)=>s+x)-1)<1e-9);
  }
  assert.equal(fitLayerMotion(fit,recipe),fit);
});

test('no changes for a dedicated zip fit, missing rig or missing body surface',()=>{
  for(const m of [{...mesh,layerFit:null,jacketFit:true},{...mesh,provenance:parts.map(()=>({part:'outer_body'}))}])
    assert.equal(fitLayerMotion(m,recipe),m);
  assert.equal(fitLayerMotion(mesh,{}),mesh);
});
