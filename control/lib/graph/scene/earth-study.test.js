import {expect,it} from 'vitest';
import {earthInput,trials} from './earth-study.js';
import {tickClock} from './world-clock.js';
import {webgpuPage} from './webgpu-page.js';
import {reachMatter} from '../../../scripts/north-reach-matter.mjs';

it('varies physical inputs without changing the walk or liquid identity',()=>{
  const totals=[];
  for(const trial of trials){
    expect(Object.keys(trial.options).every(k=>['viscosity','bonded','reinforced'].includes(k))).toBe(true);
    let amount=0;
    for(let tick=0;tick<360;tick++){
      const {addDepth=0,y}=earthInput(trial,tick);
      if(y!==Number(tick>=150))throw Error('Different participant input');
      amount+=addDepth;
    }
    totals.push(amount);
  }
  expect(totals).toEqual([0,.0002,.0002,.0002,.0002,.0002]);
  expect(earthInput(trials[2],239).addDepth).toBeUndefined();
  expect(earthInput(trials[2],240).addDepth).toBe(.0002);
});

it('applies a valid dose before stepping and refuses an invalid dose before the tick',()=>{
  const events=[];
  const clock=tickClock({water:{fill:x=>{if(x<0)return false;events.push(x);return true;}},
    step(){events.push('step');}});
  clock.advance(1,()=>({addDepth:.0002}));
  expect(()=>clock.advance(1,()=>({addDepth:-1}))).toThrow('Invalid tray addition');
  expect(clock.tick).toBe(1);
  expect(events).toEqual([.0002,'step']);
});

it('preserves the 02J asset payload and shader sources and rejects auto direction',async()=>{
  const manifest=reachMatter(),walk=manifest.participantWorld;
  walk.independentStudy=walk.depictionStudy=true;
  walk.roleDepiction={props:['iron','lamps','rim','shutter'],axes:true};
  const page=async()=>(await webgpuPage({ref:'study02',title:'Study',manifest})).bytes.toString();
  const before=await page();
  walk.earthStudy=true;
  const after=await page();
  walk.earthStudy="memory";
  const memory=await page();
  for(const [start,end] of [[')(...',');'],['const U_WGSL','const buffer ='],['const SAMPLES = 4','const meter=']]){
    const part=s=>s.split(start)[1].split(end)[0];
    expect(part(after).length).toBeGreaterThan(10000);
    expect(part(after)===part(before)).toBe(true);
    expect(part(memory)===part(before)).toBe(true);
  }
  expect(memory).toContain('function memoryInput(');
  expect(after).not.toContain('function memoryInput(');
  expect(after).toContain('function earthPanel(');
  expect(before).not.toContain('function earthPanel(');
  walk.roleDepiction.adaptive=true;
  await expect(page()).rejects.toThrow('Earth study requires fixed');
},60000);
