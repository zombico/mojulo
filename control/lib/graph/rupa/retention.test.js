import {it,expect} from 'vitest';
import {prepareRetention,mountRetention} from './retention.js';

const strips=[{matter:'sand',capacity:.0016},{matter:'concrete',capacity:.00048},{matter:'steel',capacity:.00008}];
function setup(order=strips){
  const retention=prepareRetention({strips:order,uptake:.0008,evaporation:.00004},3);
  const water=new Float64Array(3).fill(.01);
  const bed=mountRetention({nx:1,ny:3,cell:1,retention},water);
  return {bed,water};
}
it('follows the local capacity under equal supply even if locations change',()=>{
  for(const order of [strips,strips.slice().reverse()]){
    const {water,bed}=setup(order);
    bed.step(3);
    expect([...bed.held]).toEqual(order.map(x=>x.capacity));
    water.forEach((x,i)=>expect(x+bed.held[i]).toBeCloseTo(.01,12));
    water.fill(0);bed.step(3);
    expect(bed.held[order.findIndex(x=>x.matter==='steel')]).toBe(0);
    expect(bed.report().evaporated+bed.held.reduce((x,y)=>x+y)).toBeCloseTo(.00216,12);
    bed.step(40);
    expect([...bed.held]).toEqual([0,0,0]);
  }
});
it('limits storage to available liquid and clears every ledger on reset',()=>{
  const {bed,water}=setup();
  water.set([.00001,0,0]);bed.step(1);
  expect([...bed.held]).toEqual([.00001,0,0]);
  expect([...water]).toEqual([0,0,0]);
  bed.touch();bed.step(1);bed.reset(false);water.fill(.01);bed.step(3);
  expect(bed.report()).toMatchObject({evaporated:0,dampPlants:0});
  expect([...water]).toEqual([.01,.01,.01]);
});
it('rejects invalid physical inputs',()=>{
  for(const override of [{uptake:NaN},{evaporation:-1},{strips:[]},{strips:[{matter:'steel',capacity:-1}]}])
    expect(()=>prepareRetention({strips,uptake:.01,evaporation:0,...override},3)).toThrow();
});
