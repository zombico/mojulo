import { it, expect } from 'vitest';
import { buildBeatsKernel, emitBeatsKernel } from './beats-kernel.js';
import { beatsFeatures, audioFeatures } from './beats-features.js';
import { validateBeatsManifest } from './beats-manifest.js';
import { renderBeatsMidi } from './beats-midi.js';

const kernel = buildBeatsKernel();
const phrase = {bars:[0,2], solo:'lead', space:['keys'], reply:'guitar'};
const fill = {bars:[0,2], fill:'kit', simplify:['bass']};
const make = (...arrangement) => ({
  title:'Exchange', kind:'beats-composition', seed:11, bpm:60, loop:true, arrangement,
  phrases:{call:[[0,'C4',.5],[.5,'E4',.5],[1,'G4',1]]},
  parts:[
    {name:'lead',patch:'flute3',form:[{phrase:'call',at:1},{phrase:'call',at:5}]},
    {name:'keys',patch:'rhodes',events:[[0,'F4',2],[2,'G4',1],[4,'A4',1]]},
    {name:'guitar',patch:'guitarMuted',events:[[1,'E4',.5]]},
    {name:'kit',patch:'drumKit',events:[[2,['D2','F2','A2'],.1],[6,'D2',.1],[6.5,'F2',.1],[7,'A2',.1]]},
    {name:'bass',patch:'bassPick',events:Array.from({length:16},(_,i)=>[i/2,'C2',.5])}
  ],
});
const line=(m,name)=>kernel.compositionEvents(m).events.filter(e=>e.channel===name);
it('copies the played fragment inside a rest and trims the overlapping chord',()=>{
  const m=make(phrase), before=JSON.stringify(m);
  expect(validateBeatsManifest(m).ok).toBe(true);
  const answers=line(m,'guitar');
  expect(answers.map(e=>e.notes[0])).toEqual(['C4','E4','G4','C4','E4','G4']);
  expect(answers.every(e=>e.t>=3 && e.t+e.dur<5 || e.t>=7 && e.t+e.dur<8)).toBe(true);
  expect(line(m,'keys').map(e=>[e.t,e.dur])).toEqual([[0,1],[4,1]]);
  expect(JSON.stringify(m)).toBe(before);
});
it('uses only two pitches for half a beat',()=>{
  const m=make(phrase);
  m.parts[0].form[1].at=3.5;
  expect(line(m,'guitar').filter(e=>e.t<3.5).map(e=>e.notes[0])).toEqual(['E4','G4']);
});
it('counts distinct kit onsets and retains the first bass attack in a fill',()=>{
  const m=make(fill);
  expect(line(m,'bass').map(e=>e.t)).toEqual(Array.from({length:13},(_,i)=>i/2));
  expect(line(m,'kit')).toEqual(line(make(phrase),'kit'));
  expect(kernel.compositionEvents(m).duration).toBe(8);
});
it('observes rule order and leaves accompaniment alone for an absent solo',()=>{
  const m=make({rest:['lead'],bars:[0,2]},phrase);
  expect(line(m,'lead')).toEqual([]);
  expect(line(m,'guitar')[0].notes).toEqual(['E4']);
  expect(line(m,'keys')).toHaveLength(3);
});
it('supports meter changes and re-entry at the exact boundary',()=>{
  const m=make({rest:['bass'],bars:[0,1]});
  m.meter='3/4';
  m.meters=[{at:1,meter:'4/4'}];
  expect(line(m,'bass')[0].t).toBe(3);
});
it('matches the embedded kernels and changes the exported MIDI',()=>{
  const m=make(phrase,fill);
  for (const features of [beatsFeatures(m),audioFeatures({soundtrack:m})]) {
    const text=emitBeatsKernel(features);
    expect(text).not.toContain('/*@');
    const page=new Function('return ('+text+')')()();
    expect(page.compositionEvents(m)).toEqual(kernel.compositionEvents(m));
  }
  const a=renderBeatsMidi(m).mid;
  delete m.arrangement;
  expect(a.equals(renderBeatsMidi(m).mid)).toBe(false);
  expect(emitBeatsKernel(beatsFeatures(m))).not.toContain('arrangeRows');
});
it.each([{bars:[2,2],rest:['lead']},{bars:[0,1],rest:['missing']},{...phrase,reply:'lead'},{...fill,simplify:[]},{...phrase,typo:true}])('rejects invalid rules %j',r=>{
  expect(validateBeatsManifest(make(r)).errors.join(' ')).toContain('arrangement');
});
