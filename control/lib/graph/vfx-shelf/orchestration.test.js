import { expect, it } from 'vitest';
import { effectRequest as fx } from './cues.js';
import { lowerPlay } from '../playscape/ui/direction.js';
import { bodyFires } from '../playscape/elements/body-fire.js';
import { orchestrations } from './orchestration.js';

it.each(orchestrations)('lowers %s with deterministic secondary timing and fixed impact', orchestrate => {
  const req = { orchestrate, who: 'hero', world: 17, event: 4 };
  const a = fx(req), b = fx({...req,event:5});
  expect(fx(req)).toEqual(a);
  expect(b.impact).toBe(a.impact);
  expect(a.timing.map(x=>x.at)).not.toEqual(b.timing.map(x=>x.at));
  expect(a.bindings.find(x=>x.cue===a.anchor).at).toBe(a.impact);
  const entities = [{id:'hero',rule:{type:'walk'},transform:{pos:[0,0,.85]},body:{type:'mesh',shape:'box',size:[.6,.6,1.7],collide:{a:.35,c:.85}}}];
  const play = {cues:a.bindings.map(({cue,then})=>({id:cue,when:{on:cue},then}))};
  expect(lowerPlay({entities,play},{player:'hero'}).reactions.length).toBeGreaterThanOrEqual(a.bindings.length);
  if (orchestrate==='look.fire') expect(bodyFires(play,entities)[0]).toMatchObject({fullFigure:true,el:'vfx-fire-column'});
  for(const rate of [.25,4]) for(const hold of [.25,orchestrate==='look.power-up'?4:30]) {
    const plan=fx({...req,hold,style:{rate,anticipation:0}});
    expect(plan.timing.every((x,i,t)=>x.at>=0 && (!i || x.at>=t[i-1].at))).toBe(true);
  }
});
it('moves the thaw with the shell, and never moves its initial seal',()=>{
  const get=hold=>fx({orchestrate:'look.ice',hold}).plan;
  expect(get(2).impact).toBe(get(3).impact);
  const mist=t=>get(t).timing.find(x=>x.cue==='mist').at;
  expect(mist(3)-mist(2)).toBeCloseTo(1);
});
it('takes direction from Studio and keeps opposing spins paired',()=>{
  const req={orchestrate:'look.power-up',who:'mage'};
  const a=fx(req);
  expect(a.impact).toBe(2.667);
  expect(a.bindings[0].then.status.look.wake.hold).toBe(a.impact);
  expect(()=>fx({...req,hold:8})).toThrow(/wake limit/);
  expect(fx({...req,style:{anticipation:0}}).impact).toBeLessThan(a.impact);
  const spin=k=>a.bindings.find(x=>x.cue===k).then.status.look.wake.spin;
  expect(spin('draw')).toBe(-spin('counter'));
  for(const change of [{hold:0},{hold:Infinity},{style:null},{event:{}},{recipe:'ascend'},{orchestrate:'constructor'}])
    expect(()=>fx({...req,...change})).toThrow();
});
