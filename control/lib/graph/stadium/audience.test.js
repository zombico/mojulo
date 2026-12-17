import {it,expect} from 'vitest';
import {audienceResponse,spectators} from './audience.js';
it('seeds stable rows along the tread and leaves empty seating empty',()=>{
  const t=[[[0,0,1],[7,0,1],[7,1.64,1],[0,1.64,1]]];
  expect(spectators(t,1,1)).toHaveLength(20);
  expect(spectators(t,0,1)).toHaveLength(0);
  expect(spectators(t,.7,2)).toEqual(spectators(t,.7,2));
});
it('reacts once, preserves a pause and clears stale calls on a rematch',()=>{
  const react=audienceResponse(), calls=[{kind:'goal',side:'b'}];
  expect(react(calls,1)).toEqual({energy:1,side:1});
  const quiet=react(calls,4);
  expect(quiet.energy).toBeLessThan(.2);
  expect(react(calls,4)).toEqual(quiet);
  calls.push({kind:'point',side:'a'});
  expect(react(calls,5).side).toBe(-1);
  expect(react([],0)).toEqual({energy:0,side:0});
});
