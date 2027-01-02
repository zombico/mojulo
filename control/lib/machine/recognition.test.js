import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import Database from 'better-sqlite3';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {behavior,behaviorTerms,behaviorQuery} from './recognition.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'recognize-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const call=work=>modelWork({work});
const find=find=>call({find});
const draw=work=>editionWork({work},{},paintingEdition);
const store=async()=>join(home,'work-v1',(await readdir(join(home,'work-v1')))[0]);
const start=(next,step=1)=>({title:'flat',start:{model:{initial:{rising:0,step},next:{rising:next},steps:4,every:2}},observe:['rising']});
const grows=start(['+','rising','step']);
const steady=start(['*','step',4]);
const current={rising:1,flat:0,settling:0,falling:0,reversing:0};

it('classifies recorded samples with reversal before plateau and excludes absent evidence',()=>{
  const values=[[1,2,3,3],[1,3,2,2],[5,5,5,5],[4,4,3,1],[1,1,2,3],[true,true,false,false]];
  const observe=values.map((_,i)=>'a'+i);
  const trace=values[0].map((_,t)=>({state:Object.fromEntries(observe.map((k,i)=>[k,values[i][t]]))}));
  const read=(trace,keys=observe)=>behavior({recipe:{},observe:keys,measured:{trace}});
  expect(read(trace)).toEqual({rising:1,falling:1,flat:1,settling:1,reversing:1});
  expect(read(trace.slice(0,1))).toBeUndefined();
  expect(read(trace,['a5'])).toBeUndefined();
  expect(behavior({recipe:{journey:{}}})).toBeUndefined();
  expect(behavior({recipe:{},report:{parts:[{visible:0,covered:0}]}})).toBeUndefined();
  expect(behaviorTerms(undefined)).toEqual([]);
  expect(behaviorQuery('design_game',{partial:0,hidden:true})).toEqual(behaviorQuery('design_game',{hidden:true,partial:false}));
});
it('separates identical titles, field names and terminal readings without matching keywords',async()=>{
  const a=await call(grows),b=await call(steady);
  expect(a.final).toEqual(b.final);
  expect((await find('rising flat')).status).toBe('ambiguous');
  expect(await find({rising:true,settling:0})).toMatchObject({from:a.from,measured:current,final:{rising:4}});
  expect((await find({settling:1})).from).toBe(b.from);
  expect((await find({rising:true,settling:true})).status).toBe('no match');
  const tie=await find({falling:false});
  expect(tie.status).toBe('ambiguous');
  expect(tie.choices.map(c=>c.measured.settling).sort()).toEqual([0,1]);
  expect(JSON.stringify(tie)).not.toContain('work_');
});
it('retires stale behavior, preserves siblings, and migrates only current 08 receipts',async()=>{
  const {from}=await call(grows);
  const child=await call({from,set:{step:-1}});
  expect((await find({rising:true})).status).toBe('no match');
  await call(grows);
  await call({from,set:{step:0}});
  const dir=await store(),file=join(dir,'discovery.sqlite');
  const db=new Database(file);
  try{db.exec("DELETE FROM terms WHERE word GLOB '@*'; PRAGMA user_version=1")}finally{db.close()}
  const parent=await readFile(join(dir,from));
  await writeFile(join(dir,from),'bad ancestor');
  const path=join(dir,child.from),original=await readFile(path);
  await writeFile(path,'bad tip');
  await expect(find({falling:true})).rejects.toThrow(/Changed/);
  await writeFile(path,original);
  expect((await find({falling:1})).from).toBe(child.from);
  expect((await find('flat')).choices).toHaveLength(2);
  await writeFile(join(dir,from),parent);
  await rm(file);
  expect((await find({falling:true})).from).toBe(child.from);
  expect((await find({flat:true})).status).toBe('found');
  expect((await find({rising:true})).status).toBe('no match');
});
it('never permits a fabricated observation or a write disguised as a search',async()=>{
  const {from}=await call(grows);
  for(const key of [null,[],{}, {rising:-1},{rising:1.1},{hidden:true},{rising:'yes'},{rising:1,bogus:0}])
    await expect(find(key)).rejects.toThrow();
  for(const extra of [{from},{set:{step:2}},{preview:{}},{metacontext:{}}])
    await expect(call({find:{rising:true},...extra})).rejects.toThrow(/alone/);
  await expect(modelWork({work:{find:{rising:true}}},{userSpaceId:'guest'})).rejects.toThrow(/operator/);
  const db=new Database(join(await store(),'discovery.sqlite'));
  try{db.prepare('INSERT INTO terms VALUES (?,?)').run('@falling',from)}finally{db.close()}
  await expect(find({falling:true})).rejects.toThrow(/disagrees/);
});
it('counts composited marks, rechecks the current assets and separates owners',async()=>{
  const marks=x=>[{tool:'fill',color:'#de2244',points:[[x,12],[x+20,12],[x+20,32],[x,32]]}];
  const layers=[12,22,22].map((x,i)=>({id:'s'+i,marks:marks(x)}));
  const image=await draw({start:{rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers}}}});
  const find={partial:true,hidden:1,exposed:1};
  expect(await draw({find})).toMatchObject({from:image.from,measured:{partial:1,hidden:1,exposed:1}});
  await expect(draw({find:{rising:true}})).rejects.toThrow();
  await writeFile(image.path,'bad pixels');
  await expect(draw({find})).rejects.toThrow(/unavailable/);
});
it('links the recognized facts to the current inspection without injecting unrelated exceptions',async()=>{
  const root=await call({start:{model:{initial:{x:0,a:1,b:2,y:0},next:{x:['+','x','a'],y:'b'},steps:4,every:2}},observe:['x','y']});
  const kept=await call({from:root.from,set:{a:2},watch:{keep:['y'],book:true}});
  const saved=await call({from:kept.from,set:{b:3},once:{name:'y',before:2,after:3,reason:'Fixture exception.'}});
  const reply=await find({rising:true});
  expect(reply.from).toBe(saved.from);
  expect(reply.matched).toEqual({rising:['x']});
  expect(reply.savedWatch).toMatchObject({keep:['y'],spentCount:1});
  expect(reply.savedWatch.spent).toBeUndefined();
  expect(JSON.stringify(reply)).not.toContain('Fixture exception.');
  expect((await call({from:reply.from})).savedWatch.spent).toHaveLength(1);
  await expect(call({from:reply.from,set:{b:4}})).rejects.toThrow(/Protected/);
});
