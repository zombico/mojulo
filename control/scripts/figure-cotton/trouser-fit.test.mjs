import test from 'node:test';
import assert from 'node:assert/strict';
import { fitTrousers } from '../../lib/graph/outfit/trouser-fit.js';

function fixture() {
  const slots=Array.from({length:48},(_,j)=>'s'+j);
  const belt={slots,stations:Array.from({length:6},(_,i)=>({id:'r'+i}))};
  const parts={belt_bottom:belt,bottom_pelvis:{},bottom_legL:{},bottom_legR:{},
    top_body:{slots,stations:[{id:'hem'}]}};
  const mesh={vertices:[],pointIds:[],provenance:[],faces:[],faceIds:[],groups:[]};
  for(const name of ['belt_bottom','top_body']) {
    parts[name].stations.forEach(({id},row)=>slots.forEach((slot,j)=>{
      const a=j*Math.PI/24,shirt=name==='top_body';
      mesh.vertices.push([.16*Math.sin(a),(shirt?.12:.11)*Math.cos(a),shirt?.99:1+row*.008]);
      mesh.pointIds.push(name+'/'+id+'.'+slot);
      mesh.provenance.push({part:name});
    }));
  }
  return {mesh,recipe:{parts}};
}

test('seven belt loops share belt anchors without altering the source',()=>{
  const {mesh,recipe}=fixture();
  const fitted=fitTrousers(mesh,recipe);
  assert.equal(fitted.faces.length,140);
  assert.equal(fitted.tailoring.loopIndices,420);
  assert.equal(fitted.clothPins.length,126);
  for(const [i,[source]] of fitted.clothPins) {
    assert.equal(fitted.provenance[i].part,'bottom_pelvis');
    assert.equal(mesh.provenance[source].part,'belt_bottom');
    assert.ok(fitted.vertices[i].every(Number.isFinite));
  }
  assert.equal(mesh.faces.length,0);
  assert.equal(fitTrousers(fitted,recipe),fitted);
  assert.deepEqual(fitted.vertices.slice(0,mesh.vertices.length),mesh.vertices);
});

test('inspection tuck moves the hem inside the belt and skirts are skipped',()=>{
  const {mesh,recipe}=fixture();
  const tucked=fitTrousers(mesh,recipe,{tuck:true});
  const hem=mesh.pointIds.indexOf('top_body/hem.s0');
  assert.ok(tucked.vertices[hem][1]<.11);
  assert.equal(mesh.vertices[hem][1],.12);
  delete recipe.parts.bottom_legL;
  assert.equal(fitTrousers(mesh,recipe),mesh);
});
