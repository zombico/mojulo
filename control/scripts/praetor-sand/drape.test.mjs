import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drapeSheets} from '../../lib/graph/jigsaw-sand/drape.js';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';
import {stances,attacks} from './performance.mjs';

test('broad cloth stays pinned, preserves the packed folds and loops with the original cue',()=>{
 const b=Buffer.alloc(48);
 for(const [k,y] of [100,0,-100].entries()){
  b.writeInt16LE(y*32,k*16+2);
  b.writeInt16LE(-42*32,k*16+4);
 }
 const node={s:0,at:[0,200,0],offset:[0,0,0],apart:[0,0,0],rotate:[0,0,0],part:'fold',id:'cape'};
 const p={rig:[node],assets:{fold:b.toString('base64')},performanceRig:{stances,attacks}};
 const spec={id:'cape',center:[0,0,-42],length:300,material:'wool',air:3,side:-1};
 drapeSheets(p,[spec]);
 assert.equal(p.rig.length,3);
 for(const n of p.rig)assert.equal(Buffer.from(p.assets[n.part],'base64').length,16);
 const a=createPerformance(p),baked=createPerformance({...p,fringe:null});
 const clip='Gravefall';
 for(const rows of Object.values(p.fringe.clips))assert.deepEqual(rows[0],rows.at(-1));
 const on=a.pose(2,clip,0,0),off=baked.pose(2,clip,0,0);
 assert.deepEqual(on[0],off[0]);
 assert.notDeepEqual(on[2].t,off[2].t);
 for(const {t} of off)assert.deepEqual(t,off[0].t);
 assert.deepEqual(baked.pose(0,"Watch",0,0)[0].t,[0,200,-42]);
 assert.throws(()=>drapeSheets(p,[spec]),/standalone/);
});

import {fabricFrame} from '../../lib/graph/jigsaw-sand/fabric.js';
test('crosswind keeps the yoke still, twists the hem and scrubs deterministically',()=>{
 const bytes=Buffer.alloc(48);
 for(let k=0;k<3;k++)bytes.writeInt16LE((1-k)*3200,k*16+2);
 const p={rig:[{s:0,at:[0,0,0],offset:[0,0,0],apart:[0,0,0],part:'cloth',id:'cape'}],
  assets:{cloth:bytes.toString('base64')},performanceRig:{stances,attacks}};
 drapeSheets(p,[{id:'cape',center:[0,0,0],length:300,material:'wool',air:2,side:-1,crosswind:6}]);
 const on=createPerformance(p),off=createPerformance({...p,fringe:{...p.fringe,lateral:undefined}});
 const sample=(player,t,j,y,x)=>{
  const rows=player.pose(t,'Iron Crescent',0,0);
  const {m,t:offset}=fabricFrame(rows,j,y,p.rig[j].curve,x,0);
  return player.add(offset,player.vec(m,[x,y,0]));
 };
 const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const hem=(player,t,x)=>sample(player,t,2,-139,x);
 for(const x of [-50,50]){
  assert.deepEqual(sample(on,2,0,100,x),sample(off,2,0,100,x));
  assert.ok(gap(hem(on,0,x),hem(on,5,x))<1e-8);
  assert.ok(gap(sample(on,2,1,-50,x),sample(on,2,2,-50,x))<1e-8);
 }
 const edge=x=>on.minus(hem(on,2.4,x),hem(off,2.4,x));
 assert.ok(gap(edge(50),edge(-50))>1);
 const a=hem(on,1.6,0);
 hem(on,4,0);
 assert.deepEqual(hem(on,1.6,0),a);
});
