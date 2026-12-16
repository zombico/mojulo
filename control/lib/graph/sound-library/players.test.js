import { expect, it } from 'vitest';
import { castScore } from './score-cast.js';
import { developTheme } from '../beats/develop-theme.js';
import { validateBeatsManifest, normalizeBeatsManifest } from '../beats/beats-manifest.js';
import { renderBeatsOffline, renderBeatsPlan, encodeWavPcm16, renderWithKernel } from '../beats/beats-render.js';
import { emitBeatsKernel } from '../beats/beats-kernel.js';
import { beatsFeatures } from '../beats/beats-features.js';

const band = {kind:'beats-composition',title:'Cast',seed:7,bpm:120,
  parts:['bassPick','guitarMuted','drumKit','rhodes'].map(patch=>({name:patch,patch,events:[[0,'C2',.5,.7]]}))};
const stock = {groups:['bass','guitar','kick','snare','hat-closed','rhodes'].map(name=>({name,state:'ready'}))};
it('casts by availability and keeps the original editable',()=>{
  const before = JSON.stringify(band);
  const natural = castScore(band,'natural',stock).score;
  expect(natural.parts.map(p=>p.patch)).toEqual(['bassPickRec','guitarMutedRec','recRockKit','rhodesRec']);
  expect(castScore(band,'hybrid',stock).score.parts[0].patchParams.synthLayerDb).toBe(-9);
  for (const score of [castScore(band,'natural',{groups:[]}).score,castScore(band,'electronic',stock).score]) {
    expect(score.parts.map(p=>p.patch)).toEqual(band.parts.map(p=>p.patch));
  }
  expect(JSON.stringify(band)).toBe(before);
});
it('honours explicit part choices',()=>{
  const fixed={...band,parts:band.parts.map(p=>({...p,recorded:false}))};
  expect(castScore(fixed,'natural',stock).score.parts).toEqual(fixed.parts);
});
it('develops a repeatable score from a motif and resolves on the tonic',()=>{
  const t={tonic:'D',degrees:[1,3,5,6,4,3]}, score=developTheme(t);
  expect(developTheme(t)).toEqual(score);
  expect(validateBeatsManifest(score).ok).toBe(true);
  expect(score.phrases.cadence.at(-1)[1]).toBe('D4');
  expect(renderBeatsPlan(normalizeBeatsManifest(score)).duration).toBeCloseTo(60);
  expect(()=>developTheme({degrees:[1,2]})).toThrow();
});
const pcm = encodeWavPcm16({sampleRate:44100,numberOfChannels:1,length:11025,
  getChannelData:()=>Float32Array.from({length:11025},(_,i)=>.3*Math.sin(i*.04))});
const samples={cards:{bass:['one']},bytes:{one:pcm},roots:{one:36}};
const single = params => normalizeBeatsManifest({...band,parts:[{...band.parts[0],patch:'bassPickRec',patchParams:params}]});
it.each([[{},samples,'recorded'],[{},null,'fallback'],[{synthLayerDb:-8},samples,'layered'],
  [{maxSampleShift:2},{...samples,roots:{one:48}},'fallback']])('counts actual note outcomes %j',async(params,slice,source)=>{
  const result=await renderBeatsOffline(single(params),{reportPlayback:true,samples:slice,tail:.1});
  expect(result.meta.playback[0][source]).toBe(1);
  if (params.maxSampleShift) expect(result.meta.playback[0].reasons['pitch limit']).toBe(1);
});
it('matches page playback with layering and touch, and telemetry is transparent',async()=>{
  const m=single({sampleTouch:'pluck',synthLayerDb:-8});
  const K=new Function('return ('+emitBeatsKernel(beatsFeatures(m))+')')()();
  const a=await renderBeatsOffline(m,{samples,tail:.1});
  const b=await renderWithKernel(K,m,{samples,tail:.1,reportPlayback:true});
  expect(b.wav.equals(a.wav)).toBe(true);
  expect(b.meta.playback[0].layered).toBe(1);
});
it('rejects invalid sampler controls',()=>{
  expect(validateBeatsManifest(single({sampleTouch:'fast',maxSampleShift:-1,synthLayerDb:3})).errors.length).toBeGreaterThanOrEqual(3);
});
