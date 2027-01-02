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
