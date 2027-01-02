import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {journeyEdition} from '../world/journey/edition.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'understanding-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true})});

const model=work=>modelWork({work});
const edition=work=>editionWork({work},{},q=>q.journey?journeyEdition(q):paintingEdition(q));
async function revise(call,from,seek){
  const trial=await call({from,seek});
  expect(trial.status).toBe('found');
  expect(trial.saved).toBe(false);
  expect(trial.proposal.work.from).toBe(from);
  await expect(call(trial.review.work)).rejects.toThrow();
  const saved=await call(trial.proposal.work);
  const read={...trial.review.work,from:saved.from};
  const report=await call(read);
  const actual=await call({from:saved.from,seek:{}});
  expect(actual.values[seek.target]).toBe(trial.after);
  expect((await call({from,seek:{}})).values[seek.target]).toBe(trial.before);
  return {trial,saved,read,report};
}

it('selects target and protected model fields and traces an undone change across revisions',async()=>{
  const {from}=await model({start:{model:{initial:{rate:2,count:0,rent:1,other:0},
    next:{count:['+','count','rate'],other:'rate'},steps:4,every:4}},observe:['count','rent','other']});
  const seek={target:'count',eq:16,keep:['rent']};
  const {trial,saved,read,report}=await revise(model,from,seek);
  expect(trial.review.work.ask.outputs).toEqual(['count','rent']);
  expect(JSON.stringify(report)).not.toContain('other');
  expect((await model({...read,ask:{...read.ask,quote:true}})).selected).toBe(report.form);
  const back=await revise(model,saved.from,{...seek,eq:8});
  const span=await model({...back.read,ask:{...back.read.ask,base:from}});
  expect(span.form).toBe('impact');
  expect(span.inherit).toContain('rent');
  expect(span.changed.count).toMatchObject({edit:1,step:1});
  expect(span.edits).toHaveLength(2);
});

it('keeps the pixel check local to the requested region after applying a visibility goal',async()=>{
  const layer=id=>({id,marks:[{tool:'fill',color:'#ffaa22',points:[[10,10],[30,10],[30,30],[10,30]]}]});
  const {from}=await edition({start:{rehearse:{study:'painting',painting:{w:96,h:80,finish:0,
    layers:[layer('light'),layer('cover')]}}}});
  const {read,saved}=await revise(edition,from,{target:'visible.light',atLeast:200,keep:['visible.cover']});
  expect(saved.evidence.outsideCrops).toBe(0);
  const box=region=>edition({...read,ask:{...read.ask,box:region}});
  expect((await box([0,60,96,10])).inherit).toContain('box');
  expect((await box([12,12,5,5])).review).toContain('box');
});

it('reviews the changed checkpoint even when the journey loses no HP',async()=>{
  const {from}=await edition({start:{journey:{world:{side:'right'},play:['W20']}}});
  const {report}=await revise(edition,from,{target:'discovered',eq:true,keep:['hp']});
  expect(report.form).toBe('impact');
  expect(report.changed.recording.edit).toBe(1);
  expect(report.inherit).toContain('rules');
  expect(report.sameThisRun).toContain('state.hp');
});
