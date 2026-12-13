import {it,expect} from 'vitest';
import {directScore,directAdaptive} from './direct-score.js';
import {buildBeatsKernel} from './beats-kernel.js';
import {developTheme} from './develop-theme.js';
import {renderBeatsMidi} from './beats-midi.js';

const make=()=>({kind:'beats-composition',title:'Pulse',bpm:120,seed:7,parts:[
  {name:'bass',patch:'acidBass',events:[[0,'A2',.2],[.25,'C3',.2],[.5,'E2',.2],[1,'A2',.2]]},
  {name:'lead',patch:'sinePluck',events:[[0,'D4',1],[2,'G4',2]]},
  {name:'keys',patch:'rhodes',events:[[0,['D4','F4'],1,.7],[1,'G3',.5,.7]]},
  {name:'kit',patch:'drumKit',events:[[0,'C2',.1],[.25,'C2',.1]]}
]});
const plan={style:'acid',roles:{bass:{role:'foundation',anchors:[[0,'D2'],[1,'C2']]},
  lead:'melody',keys:'harmony',kit:'pulse'}};
it('anchors on changes, leaves space and preserves drums and the source',()=>{
  const src=make(), out=directScore(src,plan);
  expect(src).toEqual(make());
  expect(out).toEqual(directScore(src,plan));
  expect(out.score.parts[0].events.map(e=>e.n)).toEqual(['D2','D2','C2']);
  expect(out.score.parts[3]).toEqual(src.parts[3]);
  expect(out.score.parts[2].events[0].v).toBeCloseTo(.7*.62);
  expect(out.score.parts[2].events[1].v).toBe(.7);
  expect(out.report.changes.some(x=>x.action==='rest')).toBe(true);
  expect(renderBeatsMidi(out.score).mid.length).toBeGreaterThan(20);
});
it('retains slides and fast melodic lines, warns on two competing leads',()=>{
  const src=make();
  src.parts[0].events[1].push(.8,'legato');
  src.parts[0].events[2].push(.8,'legato');
  const {score,report}=directScore(src,{style:'ambient',roles:{bass:'foundation',lead:'melody',keys:'melody'}});
  expect(score.parts[0].events.filter(e=>e.art==='legato').map(e=>[e.at,e.n]))
    .toEqual([[.25,'C3'],[.5,'E2']]);
  expect(report.changes.some(x=>x.action==='rest' && x.at===1)).toBe(true);
  expect(report.changes.some(x=>x.reason==='competing melodies')).toBe(true);
  expect(score.parts[2]).toEqual(src.parts[2]);
});
it('uses time in seconds and the patch envelope, with an explicit opt out',()=>{
  const src=make();
  const count=()=>directScore(src,plan).score.parts[0].events.length;
  src.bpm=60;
  expect(count()).toBe(4);
  src.parts[0].patchParams={attack:.5};
  expect(count()).toBe(3);
  expect(directScore(src,{style:'acid',roles:{bass:{role:'foundation',gapMs:0}}}).score).toEqual(src);
});
it('expands phrases only on edited parts, across all styles',()=>{
  const src=developTheme({tonic:'D',degrees:[1,3,5,6,4,3]});
  for(const style of ['acid','ambient','orchestral','jazz','rock','cinematic']){
    const {score}=directScore(src,{style,roles:{line:'melody',answer:{role:'response',gapMs:900}}});
    expect(score.parts[0].form).toEqual(src.parts[0].form);
    expect(score.parts[1].form).toBeUndefined();
    expect(score.parts[1].events.length).toBeGreaterThan(1);
  }
});
it('outputs aligned state loops with different densities',()=>{
  const src=make();
  src.bpm=90;
  const {audio}=directAdaptive(src,plan);
  const k=buildBeatsKernel();
  expect(Object.values(audio).map(m=>k.compositionEvents(m).duration)).toEqual(Array(3).fill(4*60/90));
  expect(audio.soundtrack.parts[0].events.length).toBeLessThan(audio.boss.parts[0].events.length);
});
it('rejects unknown names and invalid anchors',()=>{
  for(const roles of [{bad:'pulse'},{bass:'magic'},{bass:{role:'foundation',anchors:[[1,'D2']]}}])
    expect(()=>directScore(make(),{style:'acid',roles})).toThrow();
});
it('keeps simultaneous harmony attacks together and protects root changes',()=>{
  const src=make();
  src.parts[2].events.push([0,'A4',1]);
  const {score}=directScore(src,{style:'ambient',roles:{...plan.roles,bass:{
    role:'foundation',anchors:[[0,'D2'],[.25,'A1']]}}});
  expect(score.parts[2].events.filter(e=>e.at===0)).toHaveLength(2);
  expect(score.parts[0].events[1].n).toBe('A1');
});
