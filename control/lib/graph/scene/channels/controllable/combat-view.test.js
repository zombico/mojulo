import { expect, it } from 'vitest';
import { combatPose, robotRim } from './combat-view.js';
import { controllableChannelScript } from './index.js';

it('delays torso recoil behind the cannon, then settles both', () => {
  const shot = charged => ({rule:{buster:{}},lastShot:{t:1,charged}});
  const heavy=shot(true), tap=shot(false);
  expect(combatPose(heavy,1.02).kick).toBeGreaterThan(combatPose(tap,1.02).kick);
  expect(combatPose(heavy,1.02).lean).toBe(0);
  expect(combatPose(heavy,1.08).lean).toBeGreaterThan(0);
  expect(combatPose(heavy,1.3)).toEqual({kick:0,lean:0});
});

it('winds up, follows through more on the finisher and leaves the combat clock alone', () => {
  const e=Object.freeze({rule:{},mvMove:'saber-3',mvRole:'finisher',swingT:.6});
  expect(combatPose({...e,swingT:.12},0).lean).toBeGreaterThan(0);
  expect(combatPose(e,0).lean).toBeLessThan(combatPose({...e,mvRole:'opener'},0).lean);
  expect(combatPose({...e,swingT:null},0).lean).toBe(0);
});

it('emits once on combat side maps only, before the rigs are built', () => {
  const pilot={id:'p',pilotable:true,body:{type:'figure-rig',figure:'p'},rule:{type:'platform',buster:{levels:[]}}};
  const camera={rule:'side-map',target:'p',zones:[]};
  const fig={rig:true,toon:true,bones:[],parts:[{colS:'x'}],clips:{}};
  const script=controllableChannelScript([pilot],camera,{p:fig});
  expect(script.match(/const __combat =/g)).toHaveLength(1);
  expect(script).toContain('__combat.light(mesh, b.figure)');
  expect(script.indexOf('const __combat =')).toBeLessThan(script.indexOf('const m = __makeBody(e)'));
  expect(script.indexOf('__combat.tick(__bodies)')).toBeGreaterThan(script.indexOf('for (const e of __world.entities) __syncEntity(e, dt)'));
  expect(controllableChannelScript([pilot],null,{p:fig})).not.toContain('mountCombat');
});

it('selects the orbital robots including both bosses and leaves unrelated rigs alone',()=>{
  const lit=(figure,team='foes')=>robotRim({team,body:{figure}});
  for (const name of ['patrol','spring','rammer','bulldozer','gunner','bunker','wasp','gnat'])
    expect(lit('foe-'+name)).toBe(true);
  expect(lit('mini-bulwark')).toBe(true);
  expect(lit('boss-drake')).toBe(true);
  expect(lit('foe-patrol','friends')).toBe(false);
  expect(lit('foe-wizard')).toBe(false);
  expect(robotRim({team:'foes'})).toBe(false);
});
