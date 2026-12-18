import { it, expect } from 'vitest';
import { broadcastView } from './broadcast-view.js';

const feed = {
  places: [{lane:2,value:11.02},{lane:1,value:11.033}],
  gun:3, frames:[[0,0],[10,20]], end:{winner:0}, final:[],
  moves:Array.from({length:7},(_,i)=>({move:{cap:i===5?[1]:[]},pieces:[i]})),
};
it('derives timing and the winning margin from official marks',()=>{
  const v = broadcastView(feed,'track',16);
  expect(v.stage).toBe(3);
  expect(v.gap).toBe('0.013');
  expect(v.winner).toBe(1);
  expect(v.clock).toBe('11.020');
  expect(broadcastView(feed,'track',0).clock).toBe('0.000');
});
it('seeks to the first capture and restores the same position after results',()=>{
  const v = broadcastView(feed,'board',25);
  expect(v.pieces).toEqual([]);
  const capture = broadcastView(feed,'board',v.marks[2]+1.55);
  expect(capture.pieces).toEqual([5]);
  expect(capture.progress).toBe(1);
  expect(broadcastView(feed,'board',25)).toEqual(v);
});

it('clamps a street replay to its recorded samples and marks the goal before full time',()=>{
  const game = {street:{samples:[{clock:32},{clock:31}],winner:1}};
  expect(broadcastView(game,'street',0).sample.clock).toBe(32);
  expect(broadcastView(game,'street',13).stage).toBe(3);
  expect(broadcastView(game,'street',13).winner).toBe(1);
  expect(broadcastView(game,'street',20).sample.clock).toBe(31);
  expect(broadcastView(game,'street',20).stage).toBe(4);
});
