import test from 'node:test';
import assert from 'node:assert/strict';
import {fitOutfit} from '../../lib/graph/outfit/fit.js';
import {SEEDED_OUTFITS} from '../../lib/graph/outfit/styles.js';
import {inspectEdges} from './audit-mesh.mjs';
import {assess,compareFits} from './audit-report.mjs';

test('all cards retain their cut and layer intent across relative sizes',()=>{
  for(const name of Object.keys(SEEDED_OUTFITS)) {
    const [a,b,c]=['slim','regular','relaxed'].map(fit=>fitOutfit(name,fit));
    assert.deepEqual(a.language,c.language);
    assert.deepEqual(b.outfit,{type:'outfit',style:name});
    assert.ok(a.value<=b.value && b.value<=c.value && a.value<c.value);
  }
});
test('input overrides and version survive fitting without mutation',()=>{
  const source={type:'outfit',style:'bikeShorts',laws:19,dials:{fit:.9,coverage:.8}};
  const out=fitOutfit(source,'relaxed');
  assert.equal(out.value,1);
  assert.equal(out.outfit.laws,19);
  assert.equal(out.outfit.dials.coverage,.8);
  assert.equal(source.dials.fit,.9);
  assert.equal(out.language.bottom.fit,'skin');
  assert.equal(out.language.top.fit,'loose');
  assert.throws(()=>fitOutfit(source,'extra'));
});
test('open hems, reversed seams and non-manifold seams are distinct',()=>{
  const edges=faces=>inspectEdges({vertices:Array(5),faces,groups:faces.map(()=>'Top')});
  assert.equal(edges([[0,1,2],[1,0,3]]).boundary,4);
  assert.equal(edges([[0,1,2],[0,1,3]]).reversed,1);
  assert.equal(edges([[0,1,2],[0,1,3],[1,0,4]]).nonManifold,1);
});
test('inner layer overlap is reviewable even with no visible skin',()=>{
  const pose={name:'Reach',nearSkinPixels:0,nearOuterPixels:15,stretched:0};
  const r=assess({review:[],edges:{},poses:[pose]});
  assert.equal(r.status,'review');
  assert.match(r.review[0],/inner layer/);
  assert.equal(assess({error:'missing hip'}).status,'error');
});

test('waist comparison requires corresponding bodies and both endpoints',()=>{
  const make=(id,waistWidthMm)=>({id,waistWidthMm,edges:{},review:[],
    poses:[{name:'Rest',nearSkinPixels:0,nearOuterPixels:0,stretched:0}]});
  const rows=compareFits([make('male-heavyset-casual-slim',391),make('male-heavyset-casual-relaxed',393),
    make('male-athletic-casual-slim',342)]);
  assert.equal(rows[0].waistSpreadMm,2);
  assert.equal(rows[1].status,'review');
  assert.equal(rows[2].status,'no flags');
});
