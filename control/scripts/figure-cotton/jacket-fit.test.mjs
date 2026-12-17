import test from 'node:test';
import assert from 'node:assert/strict';
import {fitJacket} from '../../lib/graph/outfit/jacket-fit.js';
import {fitGarments} from '../../lib/graph/outfit/fit-garments.js';

function fixture() {
  const mesh={vertices:[],pointIds:[],provenance:[],faces:[],faceIds:[],groups:[],
    sleeveJoins:['L','R'].map(side=>({side,trunk:'outer_torso'}))};
  const parts={torso:{stations:[{id:'st1'},{id:'st2'},{id:'st3'}]}};
  const point=(name,key,p)=>{
    mesh.pointIds.push(name+'/'+key);
    mesh.provenance.push({part:name});
    return mesh.vertices.push(p)-1;
  };
  function piece(name,rows,z,n) {
    const slots=Array.from({length:n},(_,i)=>'p'+i);
    const stations=rows.map((id,r)=>{
      const points={};
      slots.forEach((s,i)=>{
        points[s]=[(i===0 ? .012 : .04),.1,z+r*.01];
        point(name,id+'.'+s,points[s]);
      });
      return {id,points};
    });
    point(name,'back',[0,.1,z]);
    parts[name]={slots,stations,fronts:['p6','p16']};
  }
  piece('outer_torso',['in','st1','fold','st2','st3'],1.12,22);
  piece('outerRib_waist',['in','st0','st1','st2','st3'],1,22);
  for(const name of ['outerZipTape','outerZipTeeth']) piece(name,['a','b','c'],1.13,4);
  for(const z of [1,1.2]) {
    mesh.faces.push([0,1,2].map(x=>point('top_body',z+'-'+x,[x,.1,z])));
    mesh.groups.push('Top');
    mesh.faceIds.push(String(z));
  }
  return {mesh,recipe:{parts}};
}

test('gathering preserves the source, shirt tail, rig indices and aligned zip start',()=>{
  const {mesh,recipe}=fixture();
  const before=structuredClone(mesh);
  const fit=fitJacket(mesh,recipe);
  assert.deepEqual(mesh,before);
  assert.equal(fitJacket(fit,recipe),fit);
  assert.deepEqual(fit.faceIds,['1']);
  assert.equal(fit.groups.length,fit.faces.length);
  const at=id=>fit.vertices[fit.pointIds.indexOf(id)];
  assert.deepEqual(at('outer_torso/st1.p6'),at('outerRib_waist/st3.p6'));
  assert.equal(at('outerZipTeeth/a.p0')[2],at('outer_torso/st1.p6')[2]);
  for(const [i,src,w] of fit.clothPins) {
    assert.ok([i,...src].every(j=>fit.vertices[j]?.every(Number.isFinite)));
    assert.ok(Math.abs(w.reduce((a,b)=>a+b)-1)<1e-8);
  }
});

test('open jackets and unmatched zipper rows retain the original mesh',()=>{
  const {mesh,recipe}=fixture();
  const profile={language:{outer:{front:'zip',open:true}},outfit:{}};
  assert.equal(fitGarments(mesh,recipe,profile).mesh,mesh);
  recipe.parts.outerZipTape.stations.pop();
  assert.equal(fitJacket(mesh,recipe),mesh);
});
