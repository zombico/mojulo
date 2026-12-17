import test from 'node:test';
import assert from 'node:assert/strict';
import {fitLayers} from '../../lib/graph/outfit/layer-fit.js';
import {sleeveGrid} from '../../lib/graph/polygonizer/sleeve-stitch.js';

function fixture() {
  const parts={},rig={joints:{hipR:{at:[0,0,0]},shoulderR:{at:[.2,0,1]}}};
  const mesh={vertices:[],provenance:[],pointIds:[],groups:[],faces:[],faceIds:[]};
  function plane(name,x,w,z) {
    const group=name.split('_')[0];
    parts[name]={group};
    const i=mesh.vertices.length;
    for(const y of [-w,w]) for(const h of [.5-z,.5+z]) {
      mesh.vertices.push([x,y,h]);
      mesh.provenance.push({part:name});
      mesh.pointIds.push(name+'/st'+mesh.vertices.length);
    }
    mesh.faces.push([i,i+1,i+2],[i+1,i+2,i+3]);
    mesh.groups.push(group,group);
    mesh.faceIds.push(name+'0',name+'1');
  }
  plane('top_body',.15,.08,.2);
  plane('vest_body',.149,.04,.1);
  plane('outer_body',.151,.01,.05);
  return {mesh,recipe:{parts,rig},profile:{language:{outer:{},waistcoat:true},value:.5}};
}

test('coat measures the adjusted vest and preserves the source and bindings',()=>{
  const {mesh,recipe,profile}=fixture(),copy=structuredClone(mesh);
  const fit=fitLayers(mesh,recipe,profile);
  assert.deepEqual(mesh,copy);
  assert.equal(fit.faces,mesh.faces);
  assert.equal(fit.layerFit.vest.before,4);
  assert.equal(fit.layerFit.outer.before,4);
  assert.equal(fit.layerFit.outer.after,0);
  assert.ok(fit.vertices[8][0]>fit.vertices[4][0]+.003);
  assert.equal(fitLayers(fit,recipe,profile),fit);
});

test('preserve painted openings and fail closed on missing or malformed panels',()=>{
  const {mesh,recipe,profile}=fixture();
  mesh.groups[4]='Top';
  const fit=fitLayers(mesh,recipe,profile);
  assert.deepEqual(fit.vertices.slice(8,11),mesh.vertices.slice(8,11));
  recipe.parts.outer_body.fronts=['a','b'];
  recipe.parts.outer_body.slots=['a','b'];
  assert.equal(fitLayers(mesh,recipe,profile),mesh);
  delete recipe.parts.vest_body;
  assert.equal(fitLayers(mesh,recipe,profile),mesh);
});

test('long coat socket follows reversed torso rows and rejects missing stations',()=>{
  const stations=['st0','st1','st2','st3'].map(id=>({id}));
  const torso={stations,slots:[1,2],sockets:{R:{start:1,end:3}}};
  const outer_torso={garment:true,stations:[...stations].reverse().concat({id:'stSkirt0'}),slots:torso.slots};
  const grid=sleeveGrid({torso,outer_torso},'outer');
  assert.deepEqual([1,2,3].map(grid.row),[2,1,0]);
  outer_torso.stations.splice(1,1);
  assert.equal(sleeveGrid({torso,outer_torso},'outer'),undefined);
});

test('a folded zip shell uses the full shirt grid at its shoulder socket',()=>{
  const torso={stations:['base','waist','chest','neck'].map(id=>({id})),sockets:{R:{start:1,end:2}}};
  const top_body={stations:['st0','st1','st2','st3'].map(id=>({id}))};
  const slots=Array.from({length:22},(_,i)=>'s'+i);
  const outer_body={garment:true,slots,fronts:['s6','s16'],
    stations:['st0_in','st0','st0f1','st1','st2','st3'].map(id=>({id}))};
  const grid=sleeveGrid({torso,top_body,outer_body},'outer');
  assert.deepEqual([1,2].map(grid.row),[3,4]);
});
