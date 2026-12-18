import {it,expect} from 'vitest';
import {trackCalls,matchCall,boardCall,onAir,revealChapter,voiceLines} from './commentary.js';
import {recordRace,recordJump} from '../stadium/race-director.js';
import {meetArenaData} from '../contest/meet-arena.js';

const names=['Vale','Lin','Vega','Park'];
const cfg=event=>meetArenaData({event,players:0,seed:3,register:'realistic'});

it('uses the first crossing, holds the same sound key and reconstructs a seek',()=>{
  const tape=recordRace(cfg('sprint')),calls=trackCalls(tape,names);
  const before=onAir(calls,tape.finish-.05);
  const finish=onAir(calls,tape.finish);
  expect(before).toBeNull();
  expect(finish.text).toBe('Vega wins it!');
  expect(finish.detail).toBe(tape.winningTime.toFixed(3)+' s');
  expect(onAir(calls,tape.finish+.4).key).toBe(finish.key);
  expect(onAir(calls,tape.finish+.4).energy).toBeLessThan(finish.energy);
  expect(onAir(calls,tape.gun).kind).toBe('gun');
  expect(onAir(calls,tape.finish+.5,tape.finish+.1)).toBeNull();
});
it('withholds the winning jump until the result or the replay landing',()=>{
  const tape=recordJump(cfg('longJump'));
  const full=trackCalls(tape,names),short=trackCalls(tape,names,true);
  expect(full.at(-1).at).toBeGreaterThan(tape.finish);
  expect(onAir(short,tape.launch).kind).toBe('takeoff');
  expect(onAir(short,tape.finish).detail).toBe(tape.mark.value.toFixed(3)+' m');
});
it('gives offside priority over the kick on the same frame in either order',()=>{
  const calls=[{kind:'kick',speed:38.4},{kind:'foul',foul:'offside'}].map(c=>matchCall(c,names,4));
  expect(onAir(calls,4).text).toBe('Offside!');
  expect(onAir(calls.reverse(),4).text).toBe('Offside!');
});
it('calls a match once and routes the reaction to the winning side',()=>{
  const calls=['point','game','set','over'].map(kind=>matchCall({kind,side:'b',winner:'b'},names,5));
  const c=onAir(calls,5.25);
  expect(c.text).toBe('Lin wins the match!');
  expect(c.side).toBe(1);
  expect(c.punch).toBeGreaterThan(0);
  expect(voiceLines(names)).toContain(c.text);
});
it('keeps mate out of the capture caption and ignores the duplicate shatter',()=>{
  const clip={kind:'Checkmate',move:{}};
  const attack=boardCall('attack',1,'E5-C3','mate');
  expect(revealChapter(clip,attack)).toBe(false);
  expect(boardCall('destroy',1.45,'E5-C3')).toBeNull();
  expect(revealChapter(clip,boardCall('end',2,'E5-C3','mate'))).toBe(true);
});
it('reveals a group attempt only after all lanes have landed',()=>{
  const clip={at:10};
  expect(revealChapter(clip,{kind:'mark',at:9})).toBe(false);
  expect(revealChapter(clip,{kind:'mark',at:10.3})).toBe(true);
});
