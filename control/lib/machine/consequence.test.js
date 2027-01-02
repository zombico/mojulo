import {it,expect,vi} from 'vitest';
import {seekWork} from './consequence.mjs';

const source={from:'example',result:{recipe:{power:0}}};
const ops={set:{resolve(value){return {path:['power'],value}}}};
const ask=(seek,evaluate)=>seekWork(source,{from:source.from,seek},ops,{
  values:{lit:false,heat:0},scope:'fixture',controls:['power'],
  *propose(){for(const n of [1,1,2,3,4,5,6,7,8,9])yield {set:n}},
  evaluate
});

it('tests each distinct edit once and advances past an otherwise successful conflict',async()=>{
  const measure=vi.fn(({request:{power}})=>({values:{lit:true,heat:power===1?1:0}}));
  const q=await ask({target:'lit',eq:true,keep:['heat']},measure);
  expect(q).toMatchObject({status:'found',tried:2,conflicts:1,lastConflict:['heat'],saved:false,
    proposal:{work:{from:'example',set:2}}});
  expect(measure).toHaveBeenCalledTimes(2);
  expect(source.result.recipe.power).toBe(0);
});

it('distinguishes no work, exhausted search and a failed evaluator',async()=>{
  const measure=vi.fn(()=>({values:{lit:false,heat:0}}));
  expect((await ask({},measure)).limit).toBe(8);
  expect((await ask({target:'heat',atMost:1},measure)).status).toBe('already met');
  expect(measure).not.toHaveBeenCalled();
  const miss=await ask({target:'lit',eq:true},measure);
  expect(miss.status).toBe('no match found');
  expect(miss.proposal).toBeUndefined();
  expect(measure).toHaveBeenCalledTimes(8);
  await expect(ask({target:'lit',eq:true},()=>({values:{}}))).rejects.toThrow(/measurement/);
  await expect(ask({target:'lit',eq:true},()=>{throw Error('stale')})).rejects.toThrow(/stale/);
});

it('searches past a watched conflict and does not confuse an exhausted search with a decision',async()=>{
  const watched={...source,watch:{base:'seed',edits:1,keep:['heat']}};
  const trial=(limit,evaluate)=>seekWork(watched,{from:source.from,seek:{target:'lit',eq:true,limit}},ops,{
    values:{lit:false,heat:0},*propose(){yield {set:1};yield {set:2}},evaluate});
  const measure=({request:{power}})=>({values:{lit:true,heat:power===1?1:0}});
  expect((await trial(1,measure)).decision.reason).toBe('observed side effect');
  const safe=await trial(2,measure);
  expect(safe.proposal.work.set).toBe(2);
  expect(safe.decision).toBeUndefined();
  const miss=await trial(2,()=>({values:{lit:false,heat:1}}));
  expect(miss.status).toBe('no match found');
  expect(miss.decision).toBeUndefined();
  await expect(trial(2,()=>({values:{lit:true}}))).rejects.toThrow(/protected measurement/);
});

it('identifies a disturbance even if the final measurement recovers',async()=>{
  const watched={...source,watch:{base:'seed',edits:1,keep:['heat']}};
  const q=await seekWork(watched,{from:source.from,seek:{target:'lit',eq:true}},ops,{
    values:{lit:false,heat:0},*propose(){yield {set:1}},
    evaluate:()=>({values:{lit:true,heat:0},disturbed:new Set(['heat']),evidence:{firstChanges:{heat:2}}})});
  expect(q.decision.trial.effects.heat).toEqual({before:0,after:0,firstStep:2});
  expect(q.proposal).toBeUndefined();
});
