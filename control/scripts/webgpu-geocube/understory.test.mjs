import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const s=readFileSync(new URL('./geocube.html',import.meta.url),'utf8');
const {woodlandFloor,floorModel}=runInNewContext(s.slice(s.indexOf('function woodlandFloor('),s.indexOf('const region=basin'))+'\n;({woodlandFloor,floorModel})');
function fixture(){
  const vertex=(x,y)=>[x,y,10+x*.15-y*.12,x,y+300,-18];
  const a=vertex(-60,-60),b=vertex(60,-60),c=vertex(60,60),d=vertex(-60,60);
  return woodlandFloor({data:new Float32Array([...a,...b,...c,...a,...c,...d]),
    lots:[[20,5,4,5]],plants:[[12,0,11.8,5,11,1,0,.5],[],[]].map(a=>new Float32Array(a))},1);
}
test('all five ground meshes have finite complete triangles',()=>{
  for(let k=0;k<5;k++){
    const a=floorModel(k);
    assert.ok(a.length>0 && a.length%18===0 && a.every(Number.isFinite));
  }
});
test('sloping terrain is continuous on either side of the diagonal',()=>{
  const f=fixture();
  for(const [x,y] of [[-8,2],[1,-2],[6,6]]){
    const p=f.sample(x,y);
    assert.ok(Math.abs(p.z-(10+.15*x-.12*y))<.00001);
    assert.ok(Math.abs(p.sx-.15)<.00001 && Math.abs(p.sy+.12)<.00001);
  }
  assert.equal(f.sample(89,0),undefined);
});
test('no instances on pavement or house lots, no airborne anchors',()=>{
  const f=fixture();
  for(const [k,a] of f.plantsAt(0,0,10).entries()){
    assert.ok(a.length && a.length%9===0);
    for(let i=0;i<a.length;i+=9){
      const [x,y,z]=a.subarray(i,i+3),p=f.sample(x,y);
      assert.ok(!p.built && p.road>=1.5499);
      assert.ok(Math.abs(p.z-z)<.00001);
      if(k===1)assert.ok(p.canopy<.241);
      if(k===3)assert.ok(p.canopy>.129);
      if(k===4)assert.ok(Math.hypot(x-12,y)<2.6);
    }
  }
});
test('moving away and back reproduces the same plants',()=>{
  const f=fixture(),a=f.plantsAt(0,0,10);
  f.plantsAt(30,-10,12);
  assert.deepEqual(f.plantsAt(0,0,10),a);
  for(const p of [[0,0,300],[500,500,10]])assert.ok(f.plantsAt(...p).every(g=>!g.length));
});
