import test from 'node:test';
import assert from 'node:assert/strict';
import {fitBreaks,flexBreaks,breakDepth} from '../../lib/graph/polygonizer/ankle-folds.js';

const joints={},parts={},mesh={pointIds:[],vertices:[],seatTension:{knee:{}}};
for(const side of ['R','L']) {
  const x=side==='R'?1:-1,name='bottom_leg'+side;
  joints['knee'+side]=[x,0,.5];
  joints['ankle'+side]=[x,0,0];
  joints['toeBase'+side]=[x,.1,0];
  const slots=['outer','front','inner','back'],stations=[];
  parts[name]={slots,stations};
  for(const [id,z] of [['upper',.4],['fold',.09],['hem',.05],['inside',.08]]){
    stations.push({id});
    for(const [i,[dx,y]] of [[.06*x,0],[0,.06],[-.06*x,0],[0,-.06]].entries()){
      mesh.pointIds.push(name+'/'+id+'.'+slots[i]);
      mesh.vertices.push([x+dx,y,z]);
    }
  }
}
const fit=bottom=>fitBreaks(mesh,parts,'bottom',{joints},bottom);

test('long trouser breaks preserve the actual hem, inner return and upper leg',()=>{
  const result=fit({cloth:'denim'});
  for(const i of mesh.vertices.keys()) if(!mesh.pointIds[i].includes('/fold.'))
    assert.equal(result.vertices[i],mesh.vertices[i]);
  assert.equal(result.vertices[4][0],-result.vertices[20][0]);
  assert.ok(result.vertices[5][1]>mesh.vertices[5][1]);
  assert.equal(result.seatTension.knee,mesh.seatTension.knee);
  assert.equal(mesh.vertices[5][1],.06);
});

test('ankle loading is local, bounded and reversible',()=>{
  const {vertices,seatTension:{breaks}}=fit({cloth:'denim'});
  assert.equal(flexBreaks(vertices,joints,breaks),vertices);
  const posed=flexBreaks(vertices,{...joints,kneeR:[1,.5,.1]},breaks);
  assert.ok(posed[5][1]>vertices[5][1]);
  assert.ok(posed[7][1]>vertices[7][1]);
  assert.ok(Math.abs((posed[5][1]-.06)/(vertices[5][1]-.06)-1.6)<1e-8);
  assert.equal(posed[21],vertices[21]);
  assert.equal(posed[9],vertices[9]);
});

test('cloth controls relief and unrelated cuts keep their geometry',()=>{
  for(const bottom of [{},{cloth:'twill'},{cloth:'denim',leg:'short'},{cloth:'wool',into:true}])
    assert.equal(fit(bottom),mesh);
  assert.equal(breakDepth('wool',.114,0,-1),0);
  assert.ok(breakDepth('wool',.114,0,1)>breakDepth('jersey',.114,0,1));
  assert.ok(breakDepth('denim',.21,0,1)>breakDepth('wool',.21,0,1));
});
