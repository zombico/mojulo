import {it,expect} from 'vitest';
import {stadiumProgramme} from './programme.js';
import {meetManifest} from '../contest/meet-arena.js';
import {matchManifest} from '../contest/match-arena.js';
import {teamManifest} from '../contest/team-arena.js';
const events = [
  {id:'track',manifest:meetManifest({event:'hurdles',venue:'olympic'})},
  {id:'court',manifest:matchManifest({sport:'tennis',venue:'centre-court'})},
  {id:'pitch',manifest:teamManifest({sport:'soccer',venue:'football'})},
];
it('fits fields and cameras in a single shell independent of scheduling order',()=>{
  const before=JSON.stringify(events);
  const {stadium,slots}=stadiumProgramme(events);
  expect(stadiumProgramme([...events].reverse()).stadium).toEqual(stadium);
  expect(stadium.preset).toBe('olympic');
  slots.forEach(({field,offset},i)=>{
    expect(field.surface).toBe(events[i].manifest.field.surface);
    for(const k of [0,1]){
      const size=k? 'd':'w';
      expect((k?field.y:field.x)+offset[k]+field[size]/2).toBeCloseTo(0);
      expect(field[size]).toBeLessThanOrEqual(stadium.field[size]);
      expect(Math.abs(events[i].manifest.camera.worldFraming.cameraPosition[k]+offset[k])+3).toBeLessThanOrEqual(stadium.field[size]/2);
    }
  });
  expect(JSON.stringify(events)).toBe(before);
});
it('rejects ambiguous programmes',()=>{
  expect(()=>stadiumProgramme([])).toThrow(/event/);
  expect(()=>stadiumProgramme([events[0],events[0]])).toThrow(/unique/);
  expect(()=>stadiumProgramme([{id:'stage',manifest:{kind:'stage'}}])).toThrow(/venue/);
});
