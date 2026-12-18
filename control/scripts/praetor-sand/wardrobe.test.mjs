import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindAssembly,renderAssembly} from '../../lib/graph/jigsaw-sand/compile.js';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';
import {wardrobeOf} from '../../lib/graph/jigsaw-sand/wardrobe.js';

// A small independent fixture: four repeated leather guards and a back sheet.
// No Praetor assets, IDs, attack names or external images.
function fixture(){
 const zero=[0,0,0],rig=[];
 const mount=(id,parentId,at,extra={})=>rig.push({id,part:'fold',parentId,at,s:0,offset:zero,apart:zero,rotate:zero,...extra});
 mount('root',null,zero,{role:'pelvis'});
 mount('sail','root',[0,300,-140]);
 for(let i=0;i<4;i++){
  const angle=i*Math.PI/2;
  mount('petal'+i,'root',[140*Math.sin(angle),0,140*Math.cos(angle)],{
   offset:[0,-150,0],rotate:[-7,90*i,0],hem:{width:40,clearance:[]}
  });
 }
 const bytes=Buffer.alloc(48);
 for(let i=0;i<3;i++){
  bytes.writeInt16LE(3200*(1-i),16*i+2);
  bytes[16*i+9]=12;
  bytes[16*i+10]=4;
 }
 const st={turn:0,torso:zero,head:zero,height:450,shift:0};
 const plan={version:1,motion:'biped',parts:{fold:{block:'fold.sand'}},rig,
  performanceRig:{stances:{Wait:st},attacks:{}},
  garments:[{kind:'fringe',material:'leather',continuous:true},
   {kind:'sheet',id:'sail',length:300,center:zero,material:'wool',side:-1,air:3,crosswind:4}]};
 return {plan,assets:{fold:bytes.toString('base64')}};
}
test('packed rebinding composes sheets and a ring without mutating shared source data',()=>{
 const {plan,assets}=fixture(),snapshot=structuredClone({plan,assets});
 const {payload}=bindAssembly(plan,assets);
 assert.deepEqual({plan,assets},snapshot);
 assert.equal(payload.fringe.count,5);
 assert.equal(payload.rig.length,16);
 assert.equal(payload.grains,18);
 const rows=payload.fringe.clips.Wait;
 assert.ok(rows.every(row=>row.length===15&&row.every(Number.isFinite)));
 const p=createPerformance(payload),frame=p.pose(1,'Wait',0,0);
 assert.ok(frame.every(({m,t})=>[...m,...t].every(Number.isFinite)));
 assert.equal(frame.filter(n=>n.wind).length,3);
 assert.ok(rows.some(r=>Math.abs(r[9])>.1&&Math.abs(r[5])>.1));
 assert.match(renderAssembly(payload),/After · Billow and twist/);
 const [ring,sheet]=plan.garments;
 delete plan.garments;
 assert.deepEqual(bindAssembly({...plan,mugenFringe:ring,drapeSheets:[sheet]},assets).payload,payload);
});
test('invalid or ambiguous garment bindings fail before playback',()=>{
 const {plan,assets}=fixture();
 assert.throws(()=>wardrobeOf({...plan,drapeSheets:[]}),/legacy/);
 assert.throws(()=>wardrobeOf({garments:[{kind:'unknown'}]}),/one fringe/);
 assert.throws(()=>bindAssembly({...plan,garments:[{kind:'sheet',id:'petal0'}]},assets),/separate garment/);
 assert.throws(()=>bindAssembly(plan,{fold:''}),/Invalid packed/);
});
