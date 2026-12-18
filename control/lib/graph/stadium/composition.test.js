import {it,expect} from 'vitest';
import {composeVenue,venueParts,layerVenue} from './composition.js';
import {assembleStadium} from './assembly.js';
import {STADIUM_PRESET_IDS,readStadium} from './stadium-words.js';
import {holoManifest} from '../tabletop/holo-arena.js';
import {meetManifest} from '../contest/meet-arena.js';
import {stadiumProgramme} from './programme.js';

it('keeps defaults and validates every part on every base',()=>{
  for(const preset of STADIUM_PRESET_IDS){
    expect(composeVenue(preset)).toEqual({preset});
    for(const [part,choices] of Object.entries(venueParts)){
      for(const value of choices)readStadium(composeVenue(preset,{[part]:value}));
    }
  }
  expect(()=>composeVenue('olympic',{roof:'hat'})).toThrow(/roof/);
  expect(()=>composeVenue('arcade',{unrelated:'dome'})).toThrow(/unrelated/);
});
it('fits the chess and track channels without closing ends or adding spare roof trusses',()=>{
  const events=[{id:'chess',manifest:holoManifest({game:'chess',venue:'patron-dome'})},
    {id:'track',manifest:meetManifest({event:'sprint',venue:'olympic'})}];
  for(const preset of STADIUM_PRESET_IDS){
    const {stadium,slots}=stadiumProgramme(events,composeVenue(preset));
    const {B,bays,screens,towers,treads}=assembleStadium(stadium);
    expect(slots.map(s=>s.field.surface)).toEqual(['holo','track']);
    expect(screens).toHaveLength(B.screens);
    expect(towers).toHaveLength(stadium.masts);
    expect(treads.length).toBeGreaterThan(0);
    expect(bays.every(b=>!!b.a===['canopy','ring'].includes(B.roof))).toBe(true);
    expect(bays.every(b=>!!b.lip===(B.tiers.length===2))).toBe(true);
    if(preset==='municipal')expect(bays).toHaveLength(48);
  }
});
it('moves a complete tier and perimeter to a different footprint without leaking defaults',()=>{
  const parts={tiers:'olympic',footprint:'centre-court',perimeter:'olympic',roof:'dome',skyline:'off',livery:'night',crowd:0};
  const recipe=composeVenue('municipal',parts);
  const S=readStadium(JSON.parse(JSON.stringify(recipe)));
  expect(S.bowl.rows).toEqual([16,14]);
  expect(S.bowl.open).toEqual([]);
  expect(S.bowl.gap).toBe(12);
  expect(S.bowl.crowd).toBe(0);
  expect(S.skyline).toBeNull();
  expect(S.bowl.roof).toBe('dome');
  expect(S.livery).toBe('night');
  expect(readStadium({preset:'municipal'}).bowl.rows).toEqual([6]);
});

it('reopens exported venues and layers edits without mutating the imported recipe',()=>{
  const saved=composeVenue('municipal',{tiers:'olympic',screens:2});
  const loaded=layerVenue(JSON.parse(JSON.stringify(saved)),{roof:'ring'});
  expect(loaded.bowl.rows).toEqual([16,14]);
  expect(loaded.bowl.screens).toBe(2);
  expect(loaded.bowl.roof).toBe('ring');
  expect(saved.bowl.roof).toBeUndefined();
  expect(()=>layerVenue({preset:'anime',bowl:false})).toThrow(/seating/);
});
