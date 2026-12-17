import test from 'node:test';
import assert from 'node:assert/strict';
import {fitOutfit} from '../../lib/graph/outfit/fit.js';
import {heroTape} from '../../lib/graph/polygonizer/hero-sizing.js';
import {hipEase} from '../../lib/graph/outfit/hip-tape.js';
import {fitHipEase,hipTarget} from '../../lib/graph/outfit/fabric-ease.js';

test('material, cut and grade influence the hip target without naming a style',()=>{
  const base={leg:'long',family:'woven'};
  const cm=(changes,fit=.5)=>hipTarget({...base,...changes},fit,100);
  assert.ok(cm({cloth:'jersey'})<cm({cloth:'cotton'}));
  assert.ok(cm({family:'knit',fit:'skin'})<cm({family:'knit',fit:'eased'}));
  assert.ok(cm({cut:'skinny'})<cm({cut:'straight'}));
  assert.ok(cm({},.3)<cm({},.5) && cm({},.5)<cm({},.7));
  for(const change of [{leg:'short'},{cut:'wide'},{kind:'skirt'},{into:'boots'},{pockets:'cargo'}])
    assert.equal(cm(change),null);
});

function tube(radius,part) {
  const vertices=[],faces=[],provenance=[],pointIds=[];
  for(let r=0;r<9;r++) for(let k=0;k<32;k++) {
    const t=k*Math.PI/16;
    vertices.push([radius*Math.cos(t),radius*Math.sin(t),.6+.1*r]);
    provenance.push({part});
    pointIds.push(part+'/'+r+'.'+k);
    if(r>0) {
      const a=r*32+k,b=r*32+(k+1)%32;
      faces.push([a-32,b-32,b],[b,a,a-32]);
    }
  }
  return {vertices,faces,provenance,pointIds};
}
test('fitting takes in surplus without consuming clearance or moving ends',()=>{
  const rig={joints:{hipR:{at:[.1,0,.9]},navel:{at:[0,0,1.1]},neckHub:{at:[0,0,1.35]},
    shoulderR:{at:[.15,0,1.3]},shoulderL:{at:[-.15,0,1.3]}}};
  const source=tube(.15,'pelvis'),tape=heroTape(source,rig);
  const mesh={...tube(.17,'skinBottom_pelvis'),seatJoin:true,clothPins:[]};
  const profile=fitOutfit('yoga');
  const fit=fitHipEase(mesh,source,rig,profile);
  assert.ok(hipEase(fit,rig,tape).ease<hipEase(mesh,rig,tape).ease);
  assert.equal(fit.vertices[0],mesh.vertices[0]);
  assert.equal(fit.vertices.at(-1),mesh.vertices.at(-1));
  assert.ok(fit.vertices.every(([x,y])=>Math.hypot(x,y)>=.153-1e-8));
  assert.equal(fitHipEase(fit,source,rig,profile),fit);
  assert.equal(fitHipEase(mesh,source,rig,fitOutfit('lounge')),mesh);
  const close={...mesh,...tube(.151,'skinBottom_pelvis')};
  assert.equal(fitHipEase(close,source,rig,profile),close);
});
