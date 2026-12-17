import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hull,silhouette} from '../../lib/graph/jigsaw-sand/field.js';
const make=(r,cut=false)=>{
 const data=Buffer.alloc(40*40*4);
 for(let i=0;i<1600;i++){
   if(cut&&i%40>9&&i%40<30&&i<800)continue;
   data.set([r,50,20,255],4*i);
 }
 return silhouette({width:40,height:40,data});
};
const part={material:'velvet',size:[80,80,60],rearTone:[27,21,36],ember:true};
function scan(bytes){
 const rows=[];
 for(let i=0;i<bytes.length;i+=16)rows.push({z:bytes.readInt16LE(i+4)/32,y:bytes.readInt16LE(i+2)/32,r:bytes[i+6],mask:bytes[i+15]});
 return rows;
}
test('light stays on the front and an explicit back outranks the rear tone',()=>{
 const pixels=scan(hull(part,{front:make(222)},3).bytes);
 assert.ok(pixels.some(p=>p.mask===255));
 assert.ok(pixels.filter(p=>p.z<0).every(p=>p.mask===0));
 assert.ok(pixels.filter(p=>p.z< -12).every(p=>p.r<34));
 const reverse=scan(hull(part,{front:make(222),back:make(99)},3).bytes);
 assert.ok(reverse.some(p=>p.z< -15&&p.r===99));
 assert.throws(()=>hull({...part,rearTone:[2,3,266]},{front:make(9)},2),/rearTone/);
});
test('separate horns have independent depth without thinning the base',()=>{
 const depth=(roundLobes,above)=>Math.max(...scan(hull({...part,roundLobes},{front:make(110,true)},2).bytes)
   .filter(p=>above?p.y>20:p.y< -15).map(p=>p.z));
 assert.ok(depth(true,true)<depth(false,true));
 assert.ok(Math.abs(depth(true,false)-depth(false,false))<2);
});

import {blacken} from '../../lib/graph/jigsaw-sand/compile.js';
import {mantlePoint} from './trimmings.mjs';
test('finish keeps emissive grains intact and leaves the source reusable',()=>{
 const src=Buffer.alloc(32);
 src.set([65,32,92,52,3],6);src.set([199,80,10,48,1],22);src[31]=255;
 const copy=Buffer.from(src),out=blacken(src);
 assert.deepEqual(src,copy);
 assert.deepEqual(out.subarray(16),src.subarray(16));
 assert.ok(out[8]-out[6]<5&&out[8]<40);
 assert.equal(out[10],3);
});
test('mantle turns from inside the shoulder line onto the back without a break',()=>{
 for(let i=-10;i<=10;i++){
   const a=i/10,[x,y,z]=mantlePoint(a,0);
   assert.ok(Math.abs(x)<=402&&Math.abs(y-800)<70&&Math.abs(z)<100);
   assert.ok(mantlePoint(a,.15)[2]<-170);
   for(let j=1;j<=360;j++){
     const prev=mantlePoint(a,(j-1)/360);
     assert.ok(Math.hypot(...mantlePoint(a,j/360).map((v,k)=>v-prev[k]))<13);
   }
 }
});

import { frame, garment } from './harness.mjs';
import { validateAssembly } from '../../lib/graph/jigsaw-sand/compile.js';
test('mail extends across the bends even when the limb lengths change',()=>{
 for(const scale of [.85,1,1.12]){
   const f={...frame};
   for(const k of ['upper','lower','thigh','shin'])f[k]*=scale;
   const rows=garment(f);
   for(const [part,profile] of Object.entries(rows)){
     assert.ok(profile.every(([y,w,d],i)=>w>0&&d>0&&(!i||y>profile[i-1][0])),part);
   }
   for(const [part,length] of [['bicep',f.upper],['radius',f.lower],['cuisse',f.thigh],['tibia',f.shin]]){
     assert.ok(rows[part][0][0]<-length&&rows[part].at(-1)[0]>0);
   }
 }
});
test('coverage hides an underlayer only after the covering shell is fitted',()=>{
 const z=[0,0,0],node={id:'head',part:'coif',at:z,offset:z,apart:z,s:0,layer:0,coveredAt:2};
 const plan={version:1,parts:{coif:{}},rig:[node]};
 validateAssembly(plan);
 for(const layer of [2,3,-1,1.5])assert.throws(()=>validateAssembly({...plan,rig:[{...node,layer}]}),/layer/);
});

import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('fitted hand and foot blocks, reproducible flail motion and scrape contact',()=>{
 const dir=mkdtempSync(join(tmpdir(),'praetor-'));
 try{
  execFileSync(process.execPath,[fileURLToPath(new URL('./first.mjs',import.meta.url)),dir]);
  const plan=JSON.parse(readFileSync(join(dir,'first.json')));
  validateAssembly(plan);
  const node=id=>plan.rig.find(n=>n.id===id);
  assert.equal(node('fistL').part,'closedSteel');
  assert.equal(node('fistR').part,'freeSteel');
  assert.equal(node('toeR').part,'platedBoot');
  assert.equal(node('flail').parentId,'gripL');
  const script=readFileSync(new URL('../../lib/graph/jigsaw-sand/viewer.html',import.meta.url),'utf8');
  const math=script.slice(script.indexOf('const rad='),script.indexOf('const room='));
  const {pose,chainAt}=Function('{rig,origin,center,motion,performanceRig}',
    'const dragIndex=rig.findIndex(n=>n.drag);'+math.replace('export function','function')+';return {pose,chainAt}')(plan);
  const {radius,links}=node('flail').drag;
  let scrape=false,air=false;
  for(let i=0;i<=300;i+=3){
   const t=i/60,{pts,sparks}=chainAt(t,'March',0);
   assert.equal(pts.length,links+1);
   assert.deepEqual(pts[0],pose(t,'March',0,0,0,true));
   const ball=pts.at(-1);
   assert.ok(ball[1]>=radius);
   for(let j=1;j<pts.length;j++){
    const d=Math.hypot(...pts[j].map((x,k)=>x-pts[j-1][k]));
    assert.ok(d>43&&d<66,'link length '+d);
   }
   scrape||=sparks.length>0;
   air||=ball[1]>radius+5;
  }
  assert.ok(scrape&&air);
  const before=pose(.75,'March',0,22);
  pose(3,'Salute',0,-15);
  assert.deepEqual(pose(.75,'March',0,22),before);
  const row=(p,id)=>p[plan.rig.findIndex(n=>n.id===id)];
  for(const action of ['Sentinel','Beckon','Brace']){
   const initial=pose(0,action,0,0);
   for(let i=0;i<=20;i++){
    const current=pose(i/4,action,0,0);
    for(const id of ['footL','footR']){
     const delta=row(current,id).anchor.map((v,k)=>v-row(initial,id).anchor[k]);
     assert.ok(Math.hypot(...delta)<1e-6,action+' '+id+' foot slide');
     assert.ok(Math.abs(row(current,id).anchor[1]+plan.center[1]-122)<1e-6);
    }
   }
  }
  const open=pose(1,'Beckon',0,0,0,false,0),closed=pose(1,'Beckon',0,0,0,false,1);
  for(const name of ['thumb','index','middle','ring','little']){
   for(let j=0;j<3;j++){
    const key='freeSteel'+name+j;
    assert.notDeepEqual(row(open,key).m,row(closed,key).m);
    assert.deepEqual(row(open,key).m,row(open,'freeGlove'+name+j).m);
   }
  }
  for(const id of ['gripR','gripL','flail','closedSteelindex1','drag20'])
    assert.deepEqual(row(open,id),row(closed,id));
  for(const name of ['Gravefall','Iron Crescent']){
   const start=pose(0,name,0,0);
   const trajectory=[];
   for(let frame=0;frame<=300;frame++){
    const time=frame/60;
    const {pts}=chainAt(time,name,0);
    const ball=pts.at(-1);
    assert.ok(ball.every(Number.isFinite)&&ball[1]>=radius);
    trajectory.push(ball);
    if(frame%5===0){
     const sample=pose(time,name,0,0);
     for(const foot of ['footR','footL']){
      const drift=row(sample,foot).anchor.map((v,k)=>v-row(start,foot).anchor[k]);
      assert.ok(Math.hypot(...drift)<.01,name+' ankle drift');
     }
    }
   }
   if(name==='Gravefall'){
    assert.ok(Math.max(...trajectory.map(b=>b[1]))>2700);
    assert.ok(trajectory.slice(138,156).some(([,y,z])=>y<=radius+3&&z>1500));
   }else{
    assert.ok(trajectory[132][0]>900&&trajectory[150][0]<-1500);
    assert.ok(trajectory.slice(132,151).every(([,y])=>y>850&&y<1650));
   }
   assert.deepEqual(chainAt(2.5,name,0).pts.at(-1),trajectory[150]);
  }
  node('flail').drag.links=999;
  assert.throws(()=>validateAssembly(plan),/dragged/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
