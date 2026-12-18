import test from 'node:test';
import assert from 'node:assert/strict';
import {fitHighHeels} from '../../lib/graph/footwear/heel-last.js';
import {compileLayered} from '../../lib/graph/polygonizer/station-loft.js';

function fixture(id,pitch,toe) {
  const joints={},parts={};
  for(const side of ['R','L']){
    const x=side==='R'?.066:-.066;
    joints['toeBase'+side]={at:[x,.075,.019]};
    joints['toeTip'+side]={at:[x,.1502,.015]};
    const slots=['front','s01R','back','s01L'];
    const ring=(y,z)=>Object.fromEntries(slots.map((name,i)=>[name,[x+[0,.0425,0,-.0425][i],y,z+[.01,0,-.01,0][i]]]));
    parts['foot'+side]={group:'Shoes'};
    parts['toes'+side]={layer:1,closure:'closed',slots,stations:[.08,.13].map((y,i)=>({id:'st'+i,points:ring(y,.02)})),caps:{back:[x,.08,.02],tip:[x,.13,.02]}};
    parts[id+'_foot'+side]={group:'Shoes'};
    parts[id+'Sole_toes'+side]={group:'Sole',stations:[{points:{front:[x,.12,-.022-toe]}}]};
    if(id!=='wedges') parts[id+'Heel_foot'+side]={group:'Heel'};
  }
  return {parts,rig:{joints,stance:{pitch,toe}},dials:{stance:{parts:Object.keys(parts),blend:{}}}};
}

for(const [id,pitch,toe] of [['pumps',38,.0054],['blockHeels',24,.0073],['platforms',41,.032],['wedges',27,.011]]){
  test(id+' keeps a continuous sole with a planted heel and a rigid toe box',()=>{
    const base=fixture(id,pitch,toe),r=fitHighHeels(base,id);
    assert.equal(fitHighHeels(r,id),r);
    assert.equal(r.rig,base.rig);
    assert.equal(base.parts.footR.group,'Shoes');
    assert.ok(r.dials.stance.parts.every(k=>r.parts[k]));
    const a=pitch*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    for(const side of ['R','L']){
      const foot='foot'+side,sole=r.parts[id+'Sole_'+foot],heel=r.parts[id+'Heel_'+foot];
      assert.equal(r.parts[foot].group,'Skin');
      assert.equal(r.parts['toes'+side].bind.bone,foot);
      assert.equal(sole.bind.bone,foot);
      assert.ok(!r.parts[id+'Sole_toes'+side]);
      const world=([x,y,z])=>[x,(y-.075)*c+(z-.019)*s,.019+toe-(y-.075)*s+(z-.019)*c];
      const centers=sole.stations.map(st=>world(st.points.front)[1]);
      assert.ok(centers.every((v,i)=>!i||v>centers[i-1]));
      const min=p=>Math.min(...p.stations.flatMap(st=>Object.values(st.points).map(q=>world(q)[2])));
      assert.ok(Math.abs(min(sole)+.022)<.000002);
      if(heel) {
        assert.ok(Math.abs(min(heel)-min(sole))<.000002);
        assert.ok(Math.abs(world(heel.caps.tip)[1]-world(heel.caps.back)[1])<.000002);
      }
    }
    const parts=Object.fromEntries(Object.entries(r.parts).filter(([k])=>k.startsWith(id)));
    const mesh=compileLayered({schema:'layered-v1',frame:{up:'z'},parts,dials:{}},{});
    assert.ok(mesh.vertices.every(p=>p.every(Number.isFinite)));
  });
}
test('flat shoes and incomplete pairs stay unchanged',()=>{
  const r=fixture('pumps',38,.005);
  assert.equal(fitHighHeels(r,'shoes'),r);
  delete r.parts.pumpsHeel_footL;
  assert.equal(fitHighHeels(r,'pumps'),r);
});
