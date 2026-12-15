import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,crossing,traverse} from './crossings.mjs';

const reach={body:1.055,step:.367,hand:1.321};
const paths=courses.map((_,i)=>crossing(i,reach));
test('the four reachable surfaces use distinct strategies',()=>{
 assert.deepEqual(paths.map(c=>c.mode),['step','bridge','stretch','hop',null]);
 for(const c of paths.slice(0,-1)){
  const start=traverse(c,0),end=traverse(c,2.5);
  assert.ok(start.pads.every(p=>p.y<0&&p.z===0));
  assert.ok(end.pads.every(p=>p.y>c.gap&&p.z===c.rise));
  assert.equal(end.up,c.rise);
 }
});

test('only the long hop has an unsupported flight phase',()=>{
 for(const c of paths){
  let flight=false,overlap=false;
  for(let frame=0;frame<=250;frame++){
   const {pads}=traverse(c,frame/100);
   const origin=pads.some(p=>p.y<0&&p.z===0);
   const target=pads.some(p=>p.y>=c.gap&&p.z===c.rise);
   flight||=!origin&&!target;
   overlap||=origin&&target;
  }
  assert.equal(flight,c.mode==='hop',c.title);
  assert.equal(overlap,!!c.mode&&c.mode!=='hop',c.title);
 }
});

test('at the widest gap Grande feels ahead and withdraws',()=>{
 const c=paths.at(-1);
 assert.ok(traverse(c,1).pads[0].z>.1);
 assert.deepEqual(traverse(c,2.5),traverse(c,0));
});
