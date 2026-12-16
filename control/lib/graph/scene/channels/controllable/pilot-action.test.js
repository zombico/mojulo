import {it,expect} from 'vitest';
import {strideSample} from './pilot-motion.js';
import {actionSample} from './pilot-action.js';

function pose(extra={},spans=[],world={},s={},now=1) {
  const e={transform:{pos:[0,0,.012],heading:Math.PI/2},vel:[0,0,0],rule:{},grounded:true,...extra};
  const before=structuredClone(e);
  const p=strideSample(s,e,now,false);
  s.fade=1;
  actionSample(p,s,e,now,world,spans);
  expect(e).toEqual(before);
  return p;
}
it('braces during charge, absorbs recoil and relaxes after release',()=>{
  const rule={buster:true};
  const held=pose({rule,busterOn:true,busterT:.5});
  const lastShot={charged:true,t:.92};
  expect(held.brace).toBe(1);
  expect(pose({rule,lastShot}).sink).toBeGreaterThan(held.sink);
  expect(pose({rule,lastShot,grounded:false}).legs[0].hip).toBeLessThan(0);
  expect(pose({rule,lastShot:{charged:true,t:.4}})).toEqual(pose());
});
it('reverses the second cut and follows through on the third',()=>{
  const cut=n=>pose({mvMove:'saber-'+n,swingT:.4});
  expect(cut(1).twist).toBeGreaterThan(0);
  expect(cut(2).twist).toEqual(-cut(1).twist);
  expect(cut(3).twist).toBeGreaterThan(cut(1).twist);
});
it('balances only at a drop, ignoring a flush seam',()=>{
  const floor=[-1,.15,0,0];
  expect(pose({},[floor]).spread).toBeGreaterThan(0);
  expect(pose({},[floor,[.15,1,0,0]]).spread).toBe(0);
});
it('adds a push off the wall and absorbs a hard landing',()=>{
  const air={grounded:false};
  expect(pose({...air,kickT:.12}).lean).toBeLessThan(pose(air).lean);
  const s={};
  pose({...air,vel:[0,0,-12]},[],{},s);
  pose({},[],{},s,1.02);
  expect(pose({},[],{},s,1.13).sink).toBeGreaterThan(.16);
});
it('ducks only for a passing hostile projectile at head height',()=>{
  const pass=(team,z)=>pose({},[],{byId:{a:{team}},projectiles:[{owner:'a',pos:[0,.1,z],vel:[0,-5,0]}]});
  expect(pass('foes',1.6).pitch).toBeLessThan(pose().pitch);
  expect(pass('friends',1.6)).toEqual(pose());
  expect(pass('foes',.6)).toEqual(pose());
});
