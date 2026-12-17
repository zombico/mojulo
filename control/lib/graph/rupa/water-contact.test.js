import {expect,it} from 'vitest';
import {waterContact} from './water-contact.js';

it('a pulse travels through a confluence but cannot jump to an isolated pool',()=>{
  const wet=(x,y)=>x===4 || (x<4&&y===0) || (x>=6&&x<9);
  const mask=waterContact([0,0],15,wet);
  const reached=(x,y)=>!!(mask[(y+15)*2+((x+15)>>4)]&(1<<((x+15)&15)));
  expect(reached(4,7)).toBe(true);
  expect(reached(7,0)).toBe(false);
  expect(reached(3,1)).toBe(false);
  expect(reached(4,15)).toBe(false);
});
it('does not conduct through diagonally adjacent dry banks or a dry source',()=>{
  const mask=waterContact([0,0],15,(x,y)=>x===y);
  expect([...mask].filter(Boolean)).toEqual([32768]);
  expect(waterContact([0,0],6,()=>false).some(Boolean)).toBe(false);
});

import {spillReach} from './water-contact.js';
it('only routes a release along a continuous downstream outlet',()=>{
  const a=[3,1,0],m=[[4,10,1,1]];
  expect(spillReach(a,m,.5,()=>true)).toBe(7);
  expect(spillReach(a,m,.5,x=>Math.abs(x-7)>.2)).toBe(0);
  expect(spillReach([11,1],m,.5,()=>true)).toBe(0);
  expect(spillReach(a,[],.5,()=>true)).toBe(0);
});
