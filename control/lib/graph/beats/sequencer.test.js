import {it,expect} from 'vitest';
import {buildBeatsKernel,emitBeatsKernel} from './beats-kernel.js';
import {beatsFeatures} from './beats-features.js';
import {validateBeatsManifest, normalizeBeatsManifest} from './beats-manifest.js';
import {diffBeatsManifests} from './beats-diff.js';
import {renderBeatsPlan,renderBeatsOffline,renderWithKernel} from './beats-render.js';
import {directPattern,varyPattern,patternToScore} from './pattern-arranger.js';

const k=buildBeatsKernel();
const make=(fields={})=>({kind:'beats-pattern',title:'One note',bpm:120,steps:8,seed:7,
  tracks:[{name:'bass',patch:'acidBass',note:'D2',mask:[.7,.6,0,0],...fields}]});
const live=m=>Function('return ('+emitBeatsKernel(beatsFeatures(m))+')')()();
it('reports changes even when pitch and velocity masks are identical',()=>{
  const old=normalizeBeatsManifest(make());
  for (const [key,v] of Object.entries({prob:0,slide:[1,0],accent:1,ratchet:2,glide:.04,
    patchParams:{release:.4},gate:{mask:[1,0]},lengths:[2],locks:[{cutoff:900}]})){
    const next=normalizeBeatsManifest(make({[key]:v}));
    expect(diffBeatsManifests(old,next).rows.changed.bass[key]).toBeDefined();
  }
  expect(diffBeatsManifests(old,structuredClone(old)).same).toBe(true);
});
it('validates ranges and rests',()=>{
  for(const x of [{lengths:-1},{lengths:[]},{locks:[{wrong:1}]},{locks:{decay:0}},
    {locks:[{cutoff:22000}]},{locks:{resonance:25}},{duck:{by:'bass',source:'oops'}}])
    expect(validateBeatsManifest(make(x)).ok).toBe(false);
});
it('wraps lanes, preserves retrigger positions and leaves the loop clock alone',()=>{
  const m=make({lengths:[2,0],ratchet:2,locks:[{decay:.18},null]});
  const pat=k.patternEvents(m);
  expect(live(m).patternEvents(m)).toEqual(pat);
  expect(pat.duration).toBe(1);
  expect(pat.events.map(e=>e.t)).toEqual([0,.0625,.5,.5625]);
  expect(pat.events.every(e=>e.dur===.1125 && e.pp.stepLock.decay===.18)).toBe(true);
});
it('emits length-only playback for a legacy patch, including zero-length rests', async () => {
  const m = normalizeBeatsManifest(make({ patch: 'sinePluck', lengths: [2, 0] }));
  expect(beatsFeatures(make({ patch: 'sinePluck' }))).toEqual([]);
  expect(beatsFeatures(m)).toContain('sequencer');
  const full = k.patternEvents(m);
  const emitted = live(m);
  const page = emitted.patternEvents(m);
  expect(page).toEqual(full);
  expect(page.events.map(({ t, dur }) => [t, dur])).toEqual([[0, .25], [.5, .25]]);
  const opts = { loops: 2, tail: .1 };
  expect((await renderWithKernel(emitted, m, opts)).wav.equals((await renderBeatsOffline(m, opts)).wav)).toBe(true);
});
it('changes the actual WAV and does not mutate a neighbouring render',async()=>{
  const wav=async fields=>(await renderBeatsOffline(normalizeBeatsManifest(make(fields)),{loops:1,tail:.1})).wav;
  const a=await wav({});
  const b=await wav({locks:[{cutoff:430,resonance:6,decay:.07},null]});
  expect(a.equals(b)).toBe(false);
  expect(a.equals(await wav({}))).toBe(true);
});
it('keeps grid ducking by default and follows seeded hits across loops on request',()=>{
  const m=make({duck:{by:'kick'},mask:[1,0,0,0]});
  m.tracks.push({name:'kick',patch:'kick',mask:[1,0,0,0],prob:0});
  const notes=()=>renderBeatsPlan(m,{loops:4}).entries;
  expect(notes()[0].pp.amp[1][1]).toBeLessThan(1);
  m.tracks[0].duck.source='played';
  expect(notes().every(e=>!e.pp?.amp)).toBe(true);
  m.tracks[1].prob=.5;
  const page=live(m),pat=page.patternEvents(m);
  const rendered=notes();
  for(let loop=0;loop<4;loop++){
    const events=page.patternLoop(m,pat,loop);
    expect(events).toEqual(k.patternLoop(m,k.patternEvents(m),loop));
    for(const e of events.filter(e=>e.channel==='bass')){
      const t=loop+e.t;
      const dipped=e.pp?.amp?.some(([dt,v])=>dt<.01 && v<1)??false;
      expect(dipped).toBe(rendered.some(x=>x.channel==='kick' && x.t===t));
      expect(e.pp).toEqual(rendered.find(x=>x.channel==='bass' && x.t===t).pp);
    }
  }
});
it('edits only specified cells and unfolds a fill into a directed score',()=>{
  const m=make(),fill=[{track:'bass',step:6,mask:.8,ratchet:2}];
  const out=varyPattern(m,fill);
  expect(out.tracks[0].mask[2]).toBe(0);
  expect(out.tracks[0].mask[6]).toBe(.8);
  expect(m).toEqual(make());
  const {score,report}=patternToScore(m,[[],fill],{style:'acid',roles:{bass:{role:'foundation',anchors:[[0,'G2']],gapMs:0}}});
  expect(report.gridQuarters).toBe(4);
  expect(score.parts[0].events).toHaveLength(10);
  expect(score.parts[0].events.every(e=>e.n==='G2')).toBe(true);
  expect(()=>varyPattern(m,[{track:'bass',step:10,mask:1}])).toThrow();
});
it('directs a grid without losing locks, fills or source notes',()=>{
  const original=make({locks:[{cutoff:960},null],ratchet:[2,1]});
  const {pattern}=directPattern(original,{style:'acid',roles:{bass:{role:'foundation',anchors:[[0,'C2']]}}});
  expect(pattern.tracks[0].mask).toEqual([.7,0,0,0,.7,0,0,0]);
  const hits=k.patternEvents(pattern).events;
  expect(hits).toHaveLength(4);
  expect(hits.every(e=>e.notes[0]==='C2' && e.pp.stepLock.cutoff===960)).toBe(true);
  expect(original.tracks[0].note).toBe('D2');
});
