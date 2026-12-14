import { it, expect } from 'vitest';
import { strideSample } from './pilot-motion.js';

const frame=(y,vz=0,grounded=true)=>Object.freeze({transform:{pos:[0,y,0]},vel:[0,0,vz],grounded});

it('derives the stride from travel, freezes in hitstop and resets after teleports',()=>{
  const s={};
  strideSample(s,frame(0),0,false);
  const run=strideSample(s,frame(.55),.1,false);
  expect(run.run).toBeGreaterThan(.8);
  expect(strideSample(s,frame(.55),.1,false)).toEqual(run);
  expect(strideSample(s,frame(4),.12,false).run).toBe(0);
});

it('catches a stop and a direction change without moving the player',()=>{
  const s={};
  strideSample(s,frame(0),0,false);
  strideSample(s,frame(.5),.1,false);
  strideSample(s,frame(.5),.12,false);
  expect(strideSample(s,frame(.5),.21,false).lean).toBeGreaterThan(0);
  strideSample(s,frame(.42),.23,false);
  expect(strideSample(s,frame(.1),.31,false).turn).toBeCloseTo(1);
});

it('tucks the flight suit and extends the comet at the apex',()=>{
  const apex=frame(0,0,false);
  const a=strideSample({},apex,1,false), b=strideSample({},apex,1,true);
  expect(a.legs[0].knee).toBeLessThan(b.legs[0].knee);
  expect(b.legs[0].hip).toBeLessThan(a.legs[0].hip);
});

it('absorbs harder falls more deeply, then recovers',()=>{
  const land=(speed,comet)=>{
    const s={};
    strideSample(s,frame(0,-speed,false),.1,comet);
    strideSample(s,frame(0),.12,comet);
    const p=strideSample(s,frame(0),.21,comet);
    expect(strideSample(s,frame(0),.36,comet).land).toBe(0);
    return p.sink;
  };
  expect(land(11,false)).toBeGreaterThan(land(3,false));
  expect(land(11,false)).toBeGreaterThan(land(11,true));
});

it('leads the dash with opposite arms and suppresses aerial tucking',()=>{
  const dash={...frame(0,0,false),dashLen:.4,dashT:.2};
  const a=strideSample({},dash,1,false), b=strideSample({},dash,1,true);
  expect(a.air).toBe(0);
  expect(a.arms[0].shoulder).toBeGreaterThan(0);
  expect(b.arms[0].shoulder).toBeLessThan(0);
});
