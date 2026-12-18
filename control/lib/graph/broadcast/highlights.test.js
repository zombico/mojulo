import {it,expect} from 'vitest';
import {selectClips,ballHighlights,meetHighlights} from './highlights.js';
import {exhibitionHighlights} from './exhibition.js';
import {recordJump,recordRace} from '../stadium/race-director.js';
import {meetArenaData} from '../contest/meet-arena.js';
import {teamArenaData} from '../contest/team-arena.js';

it('balances types, drops overlaps and leaves the source in its original order',()=>{
  const candidates=['save','goal','goal','kick','foul'].map((kind,i)=>({kind,at:i*3,start:i*3-1,out:i*3+1,rank:10-i}));
  candidates[4].start=9;
  const before=structuredClone(candidates);
  expect(selectClips(candidates,3).map(c=>c.kind)).toEqual(['save','goal','kick']);
  expect(selectClips(candidates,5)).toHaveLength(4);
  expect(candidates).toEqual(before);
});

it('coalesces a point, game, set and match into a single result',()=>{
  const calls=['point','game','set','over'].map(kind=>({kind,f:78,side:'a',winner:'a'}));
  const clips=ballHighlights(calls,['Sun','Sky']);
  expect(clips).toHaveLength(1);
  expect(clips[0].title).toBe('Match · Sun');
  expect(clips[0].start).toBe(0);
});

it('uses the winning mark as the last replay even when it was the first attempt',()=>{
  const tape=recordJump(meetArenaData({event:'longJump',players:0,seed:3,register:'realistic'}));
  const clips=meetHighlights(tape);
  expect(clips.at(-1).at).toBe(tape.finish);
  expect(clips.at(-1).highlight).toBe(true);
  expect(clips.filter(c=>c.highlight)).toHaveLength(1);
});

it('uses the gun and actual hurdles before the photo finish',()=>{
  const tape=recordRace(meetArenaData({event:'hurdles',players:0,seed:3}));
  const clips=meetHighlights(tape);
  expect(clips.map(c=>c.title)).toEqual(['Start','Hurdles','Finish']);
  expect(clips[0].at).toBe(tape.gun);
  expect(clips[2].at).toBe(tape.finish);
});

it('builds the seeded football result and never substitutes an AI game for a player',()=>{
  const cfg=teamArenaData({sport:'soccer',players:0,periods:1,seconds:60,seed:3,register:'realistic',broadcast:{package:'clean',names:['Sun','Sky']}});
  const clips=exhibitionHighlights('pitch',cfg);
  expect(clips.some(c=>c.kind==='goal')).toBe(true);
  expect(clips.at(-1).title).toBe('Full time · Sky');
  expect(()=>exhibitionHighlights('pitch',{...cfg,players:1})).toThrow('computer seats');
});
