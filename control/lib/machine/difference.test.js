import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {planDifference} from './difference.mjs';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {conceptInfluence,simulateConcept,compareConcepts} from '../world/concept.js';

let home;
beforeEach(async()=>{
 home=await mkdtemp(join(tmpdir(),'difference-'));
 vi.stubEnv('MOJULO_HOME',home);
 vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{
 vi.unstubAllEnvs();
 await rm(home,{recursive:true,force:true});
});
const call=work=>modelWork({work});
const model={initial:{power:false,gain:3,relay:false,reading:0,mirror:0,fixed:6},
  next:{relay:'power',reading:['if','relay','gain',0],mirror:'reading'},steps:5,every:5};
const start={model},observe=['reading','mirror'];
const files=async()=>readdir(home,{recursive:true});
it('derives adjustable constants, possible paths and locked inputs from compiled rules',async()=>{
 const {from}=await call({start,observe});
 const r=await call({from,read:'changes'});
 expect(r.changes.set.oneOf).toEqual({power:false,gain:3});
 const original=await files();
 const p=await call({from,preview:{set:{power:true}}});
 expect(p.preview).toMatchObject({writes:'model.initial.power',earliestPossible:{reading:2,mirror:3},
   via:{relay:'power',reading:'relay',mirror:'reading'}});
 expect(await files()).toEqual(original);
 const b=await call({from,set:{power:true}});
 expect(b.evidence).toMatchObject({checkedSteps:6,effects:{reading:{first:{step:2,after:3}},mirror:{first:{step:3}}}});
 expect((await call({from})).final).toEqual({reading:0,mirror:0});
 const full=await call({from:b.from,read:'full'});
 expect(JSON.parse(full.json)).toEqual(simulateConcept({...model,initial:{...model.initial,power:true}}));
 expect(full.use).toContain('run_experiment_sweep');
 expect(JSON.parse((await call({from,read:'recipe'})).json)).toEqual(start);
});
it('a reachable input in a dormant branch can have no measured effect',async()=>{
 const {from}=await call({start,observe});
 const r=await call({from,set:{gain:17}});
 expect(r.evidence.effects.reading).toEqual({earliest:1,first:null,before:0,after:0});
});
it('refuses multiple, unrelated, protected and mistyped changes before persisting',async()=>{
 const {from}=await call({start,observe});
 const old=await files();
 for(const set of [{power:1},{reading:1},{mirror:2},{fixed:7},{gain:4,power:true},{gain:3},{bad:9},{}]){
  await expect(call({from,set})).rejects.toThrow();
  await expect(call({from,preview:{set}})).rejects.toThrow();
 }
 await expect(call({from,preview:{set:{gain:4}},set:{gain:4}})).rejects.toThrow();
 await expect(call({start,observe:['bad']})).rejects.toThrow();
 await expect(modelWork({work:{from}},{userRole:'privileged'})).rejects.toThrow(/operator/);
 await expect(modelWork({work:{from}},{userSpaceId:'other'})).rejects.toThrow(/operator/);
 await expect(editionWork({work:{from}},{})).rejects.toThrow(/unavailable/);
 expect(await files()).toEqual(old);
});
it('retains only parameters that can reach an observation within the requested horizon',()=>{
 expect(conceptInfluence({...model,steps:1},['mirror'])).toEqual({});
 const m={initial:{a:2,b:0,c:0},next:{b:['+','c','a'],c:'b'},steps:10};
 expect(conceptInfluence(m,['c']).a).toEqual({delay:{a:0,b:1,c:2},via:{b:'a',c:'b'}});
 expect(conceptInfluence(m,['a']).a.delay.a).toBe(0);
});
it('fails a bad forecast even for changes hidden between sampled rows',()=>{
 const altered={...model,initial:{...model.initial,power:true}};
 expect(()=>compareConcepts(model,altered,observe,{power:0,relay:1,reading:3,mirror:3},simulateConcept(model))).toThrow(/step 2/);
 expect(()=>compareConcepts(model,altered,observe,{},{})).toThrow(/trace changed/);
});
it('does not issue a new receipt for a simulation failing at a later step',async()=>{
 const q={initial:{n:1,rate:2},next:{n:['/','n','rate']},steps:2};
 const {from}=await call({start:{model:q},observe:['n']});
 const old=await files();
 await expect(call({from,set:{rate:0}})).rejects.toThrow(/Non-finite/);
 expect(await files()).toEqual(old);
});
it('seals the untouched fields before dispatch and rejects a mutated return',()=>{
 const source={task:{count:1,unit:'m'}};
 const op={resolve:value=>({path:['task','count'],value})};
 const p=planDifference(source,{set:op},{set:2});
 p.request.task.unit='cm';
 expect(()=>p.verify(p.request)).toThrow(/differed/);
 expect(()=>planDifference(source,{set:{...op,project:q=>({...q,other:true})}},{set:2})).toThrow(/boundary/);
 expect(source.task.count).toBe(1);
});
it('uses actual layer offsets and never paints during a preview',async()=>{
 const recipe={rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers:[
  {id:'beacon',offset:[1,0],marks:[{tool:'fill',color:'#ff2200',points:[[12,12],[32,12],[32,32],[12,32]]}]}
 ]}}};
 const {from}=await editionWork({work:{start:recipe}},{},paintingEdition);
 const never=vi.fn();
 const inspect=work=>editionWork({work:{from,...work}},{},never);
 const {changes}=await inspect({read:'changes'});
 const move=dx=>({move:{layer:'beacon',by:[dx,0]}});
 expect(changes.move.layers).toEqual([{id:'beacon',offset:[1,0]}]);
 const before=await files();
 expect((await inspect({preview:move(8)})).preview.after).toEqual([9,0]);
 await expect(inspect({preview:move(changes.move.absoluteLimit)})).rejects.toThrow(/offset/);
 await expect(inspect(move(changes.move.absoluteLimit))).rejects.toThrow(/offset/);
 expect(never).not.toHaveBeenCalled();
 expect(await files()).toEqual(before);
 await expect(call({from,read:'full'})).rejects.toThrow(/unavailable/);
});
