import {it,expect} from 'vitest';
import {readTour} from '../exhibit/tour.js';
import {tourScore} from '../exhibit/soundtrack.js';
import {tourScript} from '../scene/channels/tour.js';
import {MEADOWMARK} from '../gameworld/examples.js';
import {scoreBook,scoreBookHtml} from '../gameworld/score-book.js';
import {levelScore} from '../gameworld/cue-sheet.js';
import {resolveWorldAudio} from './beats-world.js';
import {readMusic} from '../gameworld/audio-direction.js';
import {parseFieldSpec} from './field-cue.js';

const stops=[{caption:'Study the curve',camera:{pos:[1,2,3],target:[0,0,0]}}];
it('keeps tours silent by default and captures free of music code',()=>{
  const plain=readTour({stops});
  expect(plain.soundtrack).toBeUndefined();
  expect(tourScript(plain)).not.toContain('Music off');
  for(const soundtrack of ['still','tide','dusk']){
    const tour=readTour({stops,soundtrack});
    expect(tourScore(tour.soundtrack).kind).toBe('beats-ambient');
    expect(tourScript(tour)).toContain('Music off');
    expect(tourScript(tour,{capture:true})).not.toContain('Music off');
  }
  expect(()=>readTour({stops,soundtrack:'absent'})).toThrow(/soundtrack/);
});
it('keeps the step locks in an inline exhibit groove',()=>{
  const soundtrack={kind:'beats-pattern',title:'Test',bpm:82,steps:16,
    tracks:[{name:'pulse',patch:'acidBass',mask:[1,0,0,0],locks:[{cutoff:540}]}]};
  expect(tourScript(readTour({stops,soundtrack}))).toContain('stepLock');
});
it('rejects invalid tuning at the game and Beats doors',()=>{
  for(const value of [{bpm:0},{bpm:95.3},{mix:{ground:8}},{mix:{pad:-25}},{mix:[]}]) {
    const spec={mood:'plains',...value};
    expect(()=>readMusic({cues:{menu:spec}})).toThrow();
    expect(()=>parseFieldSpec(spec)).toThrow();
  }
});
it('plays the same tuned parts in the bible and the level',()=>{
  for(const [style,mood] of [['field','night'],['club','ambient']]){
    const key='level:meadow-ascent';
    const music={direction:{identity:124},cues:{[key]:{mood,style,bpm:72,seed:19}}};
    const w={...MEADOWMARK,music};
    const original=scoreBook(w).cues[key];
    const name=original.parts[0].name;
    music.cues[key].mix={[name]:-7};
    const book=scoreBook(w), cue=book.cues[key];
    const actual=resolveWorldAudio(levelScore(w,'meadow-ascent'),{ref:'other-ref'}).soundtrack;
    expect(cue.bpm).toBe(72);
    expect(cue.parts[0].trim).toBe((original.parts[0].trim||0)-7);
    expect(actual.parts).toEqual(cue.parts);
    expect(actual.bpm).toEqual(cue.bpm);
    expect(scoreBookHtml(w)).toContain('Download music.json');
  }
});
