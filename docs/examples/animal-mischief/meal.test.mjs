import test from 'node:test';
import assert from 'node:assert/strict';
import {meals,bitePose} from './meal.mjs';
import {menu} from './pack.mjs';

test('every dish has a completed meal with a final swallow',()=>{
 assert.deepEqual(Object.keys(meals).sort(),Object.keys(menu).sort());
 for(const [id,{beats}] of Object.entries(meals)){
  assert.equal(bitePose(id,0).scale,0);
  for(const at of beats){
   const p=bitePose(id,at);
   assert.ok(p.reach>.95&&p.blink>.9&&p.scale>0);
   assert.ok(bitePose(id,at-.07).open>p.open);
  }
  const end=beats.at(-1);
  assert.equal(bitePose(id,end+.46).swallow,1);
  const done=bitePose(id,end+1);
  assert.ok(done.done&&!done.scale&&!done.hold&&!done.blink);
 }
});
test('repeat meals switch hands and the cob travels across the muzzle',()=>{
 assert.equal(bitePose('chicken',.5,0).side,-bitePose('chicken',.5,1).side);
 const shifts=meals.corn.beats.map(t=>bitePose('corn',t).slide);
 assert.ok(shifts.every((x,i)=>!i||x<shifts[i-1]));
 assert.ok(shifts[0]>0&&shifts.at(-1)<0);
});
