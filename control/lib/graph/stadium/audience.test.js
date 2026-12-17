import {manifestAudience} from './manifest-audience.js';
import {teamManifest,teamArenaData} from '../contest/team-arena.js';
import {audienceStyle,supporter,audienceResponse,spectators} from './audience.js';
import {readStadium} from './stadium-words.js';
import {it,expect} from 'vitest';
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

it('binds the crowd to resolved game colours independently of the stadium look',()=>{
  const cfg={broadcast:{colors:[{base:'#f23950'},{base:'#247dc9'}]},register:'action'};
  const s=readStadium({preset:'anime'});
  const game=audienceStyle(s,'pitch',cfg);
  expect(game.look).toBe('anime');
  expect(audienceStyle(s,"pitch",{...cfg,look:"voxel"}).look).toBe("voxel");
  expect(game.motion).toBe('chant');
  expect(game.pace).toBeGreaterThan(1);
  expect(supporter(game,{at:[-2,3],kit:.2,phase:.5}).shirt).toBe('#f23950');
  expect(supporter(game,{at:[2,3],kit:.2,phase:.5}).shirt).toBe('#247dc9');
  expect(audienceStyle(s,'court',cfg).motion).toBe('clap');
  const h=audienceStyle(readStadium({preset:'arcade'}),'holo',{duelists:[{colour:'#aaaa00'},{colour:'#aabbcc'}]});
  expect(h.look).toBe('voxel');
  expect(h.teams).toEqual(['#aaaa00','#aabbcc']);
  expect(h.motion).toBe('pulse');
});

it('uses the same channel palette in the native bowl and the interactive crowd',()=>{
  const input={sport:'soccer',venue:'anime',broadcast:{sides:['#205724','#b562cf']}};
  const m=teamManifest(input), S=readStadium(m);
  const resolved=audienceStyle(S,'pitch',teamArenaData(input));
  expect(manifestAudience(S,m)).toEqual(resolved);
  expect(manifestAudience(S,{})).toBeNull();
});
