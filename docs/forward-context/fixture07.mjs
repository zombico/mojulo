import assert from 'node:assert/strict';
import {digest} from './trials.mjs';

const step=(x,z)=>({op:'boot',x,z});
const load=[{op:'pour',x:-2,z:8,volume:0.01},step(-2,8)];
const soft=value=>({op:'soft',region:'coast',value});
export function plans(x,z) {
  const foot=step(x,z);
  return [[foot],[soft(.15),foot],[soft(1),foot],[...load,foot],[soft(.15),...load,foot]];
}

// A mark at the source is never a mark at the target. Keep branch records
// separate from observations available to the controller.
export function compile07(fresh) {
  const data=[];
  for(const ticks of [0,20,40]) for(const softness of [.35,.84,1]) for(const loaded of [false,true]) {
    const world=fresh();
    const setup=[soft(softness)];
    if(ticks) setup.push({op:'rain',region:'coast',on:true},{op:'wait',ticks},{op:'rain',region:'coast',on:false});
    if(loaded) setup.push(...load);
    assert.ok(world.apply(setup).ok);
    const start=digest(world.state());
    for(const [site,x,z] of [['stone',0,8],['sheltered',5,5],['sand',2,8],['sand-east',8,14]]) {
      const before=world.sample(x,z);
      assert.equal(before.material,site==='stone'?'stone':'sand');
      assert.equal(before.cover,site==='sheltered');
      const records=[];
      for(const actions of plans(x,z)) {
        const result=world.apply(actions);
        assert.ok(result.ok);
        const s=world.state(), after=world.sample(x,z);
        const marks=s.marks.filter(m=>m.x===x && m.z===z);
        assert.ok(marks.length<=1);
        records.push({accepted:result.ok,marks,originalSoft:softness,finalSoft:s.regions.coast.soft,
          before,after,sole:s.player.T,tick:s.tick});
        assert.ok(world.undo());
        assert.equal(digest(world.state()),start);
      }
      data.push({site,ticks,softness,loaded,records});
    }
  }
  return data;
}
