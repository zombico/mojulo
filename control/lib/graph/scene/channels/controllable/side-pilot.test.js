import {it,expect} from 'vitest';
import {bindSidePilot} from './side-pilot.js';

it('moves the entire lives loop with a side-map pilot, preserving actor-specific triggers',()=>{
  const bus={reactions:[
    {on:'hit:a',do:'inc',var:'energy'},
    {on:'drained',do:'move',target:'a'},
    {on:'hit:a',do:'inc',var:'score'},
    {on:'hit:b',do:'inc',var:'energy'}
  ]};
  const zones=[{zone:'side-fall',watch:'a'},{zone:'gate',watch:'a'}];
  bindSidePilot(bus,zones,'a','c');
  bindSidePilot(bus,zones,'c','d');
  expect(zones.map(s=>s.watch)).toEqual(['d','a']);
  expect(bus.reactions.map(r=>r.on)).toEqual(['hit:d','drained','hit:a','hit:b']);
  expect(bus.reactions[1].target).toBe('d');
});
