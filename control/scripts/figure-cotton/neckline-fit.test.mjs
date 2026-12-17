import test from 'node:test';
import assert from 'node:assert/strict';
import { fitNeckline } from '../../lib/graph/polygonizer/neckline-fit.js';

test('shared cut edges reuse their crossings and remove the whole unsupported stud',()=>{
  const recipe={rig:{joints:{shoulderR:{at:[1,0,1]}}},parts:{top_body:{}}};
  const vertices=[[-.1,.5,.6],[.1,.5,.6],[.1,.5,1.2],[-.1,.5,1.2],
    [0,.5,1],[0,.5,.5],[0,.5,.51],[.01,.5,.5]];
  const mesh={vertices,faces:[[0,1,2],[2,3,0],[4,5,6],[5,6,7]],clothPins:[],
    pointIds:vertices.map((_,i)=>String(i)),groups:['Top','Top','Button','Button'],
    faceIds:['a','b','c','d'],provenance:vertices.map((_,i)=>({part:i<4?'top_body':'stud.top_body.1'}))};
  const fitted=fitNeckline(mesh,recipe,'blouse');
  assert.equal(fitted.groups.includes('Button'),false);
  assert.equal(fitted.clothPins.filter(([,ids])=>ids.length===2).length,3);
  assert.equal(fitted.clothPins.filter(([,ids])=>ids.length===1).length,3);
  assert.equal(mesh.vertices.length,8);
  assert.equal(fitted.faces.length,7);
});

test('upper cloth follows the matching skin station without moving the placket or skin',()=>{
  const slots=['front','side'];
  const torso={slots,stations:[{id:'neck'}]};
  const top_body={slots,stations:[{id:'hem'},{id:'collar'}]};
  const recipe={rig:{joints:{shoulderR:{at:[1,0,1]}}},parts:{torso,top_body}};
  const vertices=[[0,.4,1.3],[.5,.2,1.3],[0,.5,1.3],[.5,.3,1.3]];
  const pointIds=['torso/neck.front','torso/neck.side','top_body/collar.front','top_body/collar.side'];
  const mesh={vertices,pointIds,faces:[],clothPins:[],provenance:pointIds.map(id=>({part:id.split('/')[0]}))};
  const fitted=fitNeckline(mesh,recipe,'casual');
  assert.deepEqual(fitted.vertices.slice(0,3),vertices.slice(0,3));
  assert.ok(Math.abs(fitted.vertices[3][1]-.231)<1e-9);
  assert.deepEqual(fitted.clothPins[0][1],[1,3]);
  assert.equal(vertices[3][1],.3);
});
