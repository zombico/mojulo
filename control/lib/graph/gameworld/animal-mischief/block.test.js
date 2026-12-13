import { it, expect } from 'vitest';
import { startRound, updateRound, focus, den, shelters, sightDistance } from './block.js';
import { quickWorld, quickStore, goalMechanics } from '../quick.js';
import { mischiefHero } from './recipe.js';
import { rollMascot } from '../../egocube/mascot.js';
import { mascotPlanFromSheet } from '../../egocube/mascot-form.js';
import { lowerMechanic } from '../../game/mechanics.js';

it('sends a feature raccoon to a town with a bag and an exit gated on the loot', () => {
  const world = quickWorld({ id:'mews', quick:{goal:'animal-mischief'} });
  expect(world.quick.hero.mascot.tune.portrait).toBe('grande');
  expect(world.levels.run.geotown.neighbourhood).toBe('annex');
  expect(quickStore(world.quick).slices).toContainEqual({ name:'bag',kind:'inventory' });
  const ends = { spawn:[0,0,0], exit:[99,0,0], beats:Array.from({length:7},(_,i)=>({beat:'along',at:[(i+1)*12,0,0]})) };
  const [watch,collect,bag,exit] = goalMechanics(world.quick,ends);
  expect(watch).toEqual({kind:'unseen',alarms:3});
  expect(collect.pickups).toHaveLength(3);
  expect(bag.slice).toBe('bag');
  const way = lowerMechanic('reach-exit',exit,{});
  expect(way.world.reactions[0].if).toEqual({var:'held:bag:pastry',gte:3});
});

it('lets the animal complete all three activities and return without walking through a hedge', () => {
  const s=startRound();
  expect(focus(s)).toBeNull();
  for(const [x,y,use] of [[0,-2],[10,-2],[10,-7.9,true],[10,0],[22,0],[22,7,true],[22,0],[34,0],[34,-7.9,true],[34,0],[0,0],[...den,true]]) {
    for(let i=0;i<140 && Math.hypot(x-s.at[0],y-s.at[1])>.24;i++)
      updateRound(s,1/30,{x:x-s.at[0],y:y-s.at[1],sprint:true});
    expect(Math.hypot(x-s.at[0],y-s.at[1])).toBeLessThan(.25);
    if(use) updateRound(s,1/30,{use:true});
  }
  expect(s.done).toEqual([0,1,2]);
  expect(s.won).toBe(true);
});
it('breaks sight behind cover, diverts a neighbour and hides in a bin',()=>{
  const s=startRound();
  expect(sightDistance({at:[8,-3]},-Math.PI/2)).toBeLessThan(3);
  s.at=[shelters[0][0]-1,shelters[0][1]];
  updateRound(s,.02,{call:true});
  expect(s.watchers[0].target).toEqual(s.at);
  updateRound(s,.02,{use:true});
  for(let i=0;i<180;i++)updateRound(s,.02,{x:1});
  expect(s.hidden).toBe(true);
  expect(s.heat).toBe(0);
  updateRound(s,.02,{use:true});
  expect(s.hidden).toBe(false);
});
it('returns the haul after three sightings',()=>{
  const s=startRound();s.done.push(0);
  for(let i=0;i<3;i++){
    s.at=[...s.watchers[0].at];s.heat=.999;
    updateRound(s,.04);
    expect(s.at).toEqual(den);
  }
  expect(s.done).toEqual([]);
});

it('keeps both heels planted throughout Grande’s standing idle', () => {
  const sheet = rollMascot({ ...mischiefHero(), seed: 1 });
  const { idle } = mascotPlanFromSheet(sheet).create.spec.plan.clips;
  expect(idle.length).toBeGreaterThan(1);
  for (const frame of idle) {
    expect([frame.heelR ?? 0, frame.heelL ?? 0, frame.lift ?? 0, frame.crouch ?? 0]).toEqual([0, 0, 0, 0]);
  }
});
