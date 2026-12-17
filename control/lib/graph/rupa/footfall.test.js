import {expect,it} from 'vitest';
import {waterSteps,claySteps} from './footfall.js';

const frame=(toe,heel=toe)=>({target:{toeL:[0,100,toe],heelL:[0,0,heel],toeR:[120,100,0],heelR:[120,0,0]}});
it('splashes at first immersion and last release with no repeat for planted feet',()=>{
  const t=[frame(90),frame(0,80),frame(0),frame(0),frame(60,0),frame(90)];
  const e=waterSteps(t);
  expect(e).toHaveLength(2);
  expect(e[0].time).toBeCloseTo(.5/30);
  expect(e[0].at).toEqual([0,.1,.045]);
  expect(e[1].at).toEqual([0,0,.045]);
  expect(e[1].strength).toBeLessThan(e[0].strength);
  expect(e[0].entry).toBe(true);
  expect(e[1].entry).toBe(false);
  expect(waterSteps(t)).toEqual(e);
});
it('treats a slide below the waterline as continuous contact and scales entry by speed',()=>{
  expect(waterSteps([frame(0),frame(0),frame(30)])).toEqual([]);
  const slow=waterSteps([frame(50),frame(40)])[0],hard=waterSteps([frame(170),frame(0)])[0];
  expect(hard.strength).toBeGreaterThan(slow.strength);
  expect(hard.drops.length).toBeGreaterThan(slow.drops.length);
  expect(()=>waterSteps([],{depth:0})).toThrow();
});
it('feeds the depressed bed into the planted leg without moving the anchor or editing the source',()=>{
  const row=frame(0);row.contacts={L:true,R:true};row.gameplay={landed:['L']};
  for(const s of ['L','R']){
    const x=row.target['heel'+s][0];
    Object.assign(row.target,{['hip'+s]:[x,0,800],['knee'+s]:[x,110,400],['ankle'+s]:[x,0,0]});
  }
  const [result]=claySteps([row],(hip,ankle)=>hip.map((x,i)=>(x+ankle[i])/2));
  expect(result.p.toeL[2]).toBeLessThan(0);
  expect(result.p.toeR[2]).toBe(0);
  expect(result.p.toeL.slice(0,2)).toEqual([0,100]);
  expect(row.target.toeL[2]).toBe(0);
});
