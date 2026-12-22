import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileEnsoul,bakeEnsoul} from './lib/ensoul.js';
import {knightPose} from './lib/knight.js';
import {rehearse} from './lib/footwork.js';
import {encounter} from './lib/combat.js';

test('explicit posture and finish take precedence, including zero',()=>{
 const s=bakeEnsoul([],{guidance:{tuck:1,shieldWear:.9,hemFade:.5},motion:{tuck:0},materials:{shieldWear:0}});
 assert.equal(s.motion.tuck,0);
 assert.equal(s.materials.shield.wear,0);
 assert.deepEqual(s.materials.shield.marks,[]);
 assert.equal(s.materials.mantle.fade,.5);
 assert.equal(s.sources.hemFade,'guidance');
 assert.equal(s.sources.reserve,'default');
 assert.equal(s.sources.tuck,'direct');
 assert.throws(()=>compileEnsoul({motion:{tuck:1.1}}),RangeError);
 assert.throws(()=>compileEnsoul({materials:{sheildWear:.5}}),/Unknown/);
});

test('Veteran arm lengths remain stable through the four rehearsals',()=>{
 const soul=compileEnsoul(JSON.parse(readFileSync(new URL('./veteran.json',import.meta.url))));
 const duel={hero:{soul,blade:1},moves:[{hazards:[{at:1,for:.5}]}],body:{speed:4.2,dive:{dist:3.2,dur:.667,iframes:.4}},
   plan:{radius:10},phases:[{below:1},{below:.5}]};
 const drill=rehearse(duel,encounter);
 const dist=(a,b)=>Math.hypot(...a.map((x,j)=>x-b[j]));
 for(const [k,len] of drill.lengths.entries()){
   let prev;
   for(let i=0;i<len;i++){
     const m=knightPose(drill.seek(k,i/120),['arm-1','arm1','cap-1','cap1','fist-1','fist1','body']);
     assert.ok(m.every(Number.isFinite));
     const pts=Array.from({length:6},(_,j)=>[3,7,11].map(l=>m[l+20*j]-m[l+120]));
     for(let j=0;j<2;j++){
       assert.ok(Math.abs(dist(pts[j],pts[j+2])-322)<.1);
       assert.ok(Math.abs(dist(pts[j],pts[j+4])-290)<.1);
       if(prev)assert.ok(dist(pts[j],prev[j])<90,drill.labels[k]+' tick '+i);
     }
     prev=pts;
   }
 }
});
