import assert from 'node:assert/strict';
import test from 'node:test';
import {correctiveRest} from '../../lib/graph/polygonizer/body-relational-correctives.js';
import {sleeveGrid} from '../../lib/graph/polygonizer/sleeve-stitch.js';
import {fitReach} from '../../lib/graph/outfit/reach-fit.js';
import {inspectView} from './audit-mesh.mjs';

const recipe={parts:{},rig:{joints:{shoulderR:{at:[.18,0,1.4]},navel:{at:[0,0,1.1]}}}};
const nodes={shoulderR:[.18,0,1.4],shoulderL:[-.18,0,1.4],neckHub:[0,0,1.45],navel:[0,0,1.1],
  elbowR:[.18,0,1.1],elbowL:[-.18,0,1.1]};
const mesh={layerMotion:2,vertices:[[.15,.05,1.35],[-.15,.05,1.35],[0,.13,1.35]],
  provenance:[0,1,2].map(()=>({part:'outer_body'})),pointIds:['outer_body/a','outer_body/b','outer_body/c']};

test('reach clearance is independent per arm and leaves the opening and rest pose intact',()=>{
  const profile={language:{outer:{sleeve:'none'}}};
  const m=fitReach(mesh,recipe,profile);
  assert.equal(fitReach(m,recipe,profile),m);
  assert.equal(correctiveRest(m,recipe,nodes),mesh.vertices);
  const points=correctiveRest(m,recipe,{...nodes,elbowR:[.35,0,1.65]});
  assert.ok(points[0][0]>.15 && points[0][0]<.16);
  assert.deepEqual(points.slice(1),mesh.vertices.slice(1));
  assert.equal(mesh.vertices[0][0],.15);
  assert.equal(fitReach(mesh,recipe,{language:{outer:{sleeve:'elbow'}}}),mesh);
});

test('reversed lined fronts map the shoulder by station name and reject gaps',()=>{
  const stations=['a','b','c'].map(id=>({id}));
  const torso={stations,sockets:{R:{start:0,end:2}}};
  const slots=Array.from({length:22},(_,k)=>'s'+k);
  const outer_torso={garment:true,slots,fronts:['s6','s16'],stations:[...stations].reverse().concat({id:'stSkirt0'})};
  const grid=sleeveGrid({torso,outer_torso},'outer');
  assert.deepEqual([0,1,2].map(grid.row),[2,1,0]);
  outer_torso.stations.splice(1,1);
  assert.equal(sleeveGrid({torso,outer_torso},'outer'),undefined);
});

test('separate underlayer depth excludes a painted opening on the coat',async()=>{
  const points=[0,.003].flatMap(y=>[[-.2,y,1],[.2,y,1],[0,y,1.3]]);
  const view=part=>inspectView({faces:[[0,1,2],[3,4,5]],groups:['Outer','Top'],
    provenance:points.map((_,i)=>({part:i<3?'outer_body':part}))},
    {...recipe,palette:{Outer:'#000000',Top:'#ffffff'}},points,0);
  const painted=await view('outer_body'),shirt=await view('skinTop_body');
  assert.ok(shirt.underlayerPixels>0);
  assert.equal(shirt.underlayerPixels,painted.nearOuterPixels);
  assert.equal(painted.underlayerPixels,0);
});
