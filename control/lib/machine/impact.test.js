import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {journeyEdition} from '../world/journey/edition.mjs';
import {runWithScope} from '../roles/scope.js';
import {size} from './answer.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'impact-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const call=work=>modelWork({work});
const edition=(work,execute=()=>{throw Error('Read dispatched a creator');})=>editionWork({work},{},execute);
const read=(from,options={})=>({from,ask:{need:'impact',...options}});
const start={model:{initial:{rate:2,waiting:8,disabled:false,bonus:0,rent:3},
  next:{waiting:['max',0,['-','waiting','rate']],bonus:['if','disabled','rate',0]},
  every:8,steps:8}};
const observe=['waiting','bonus','rent'];
const origin=()=>call({start,observe});

it('preserves a transient difference between samples across a reversal',async()=>{
  const a=await origin(),b=await call({from:a.from,set:{rate:4}});
  const c=await call({from:b.from,set:{rate:2}});
  const files=await readdir(home,{recursive:true});
  const result=await call(read(c.from,{base:a.from}));
  expect(result).toMatchObject({kind:'model',inherit:['rent'],sameThisRun:['bonus'],
    edits:[{set:{rate:4}},{set:{rate:2}}],
    changed:{waiting:{edit:1,step:1,before:6,after:4}}});
  expect((await call(read(c.from))).changed.waiting).toMatchObject({before:4,after:6});
  expect((await call(read(c.from,{base:a.from,outputs:['rent']}))).changed).toEqual({});
  expect(await readdir(home,{recursive:true})).toEqual(files);
  expect((await call({from:c.from,read:'guide'})).impact).toContain('ask');
});

it('requires an unbroken parent chain, the local operator and independent reads',async()=>{
  const {from}=await origin();
  const child=await call({from,set:{rate:3}}),sibling=await call({from,set:{rate:6}});
  await expect(call(read(from))).rejects.toThrow(/revision/);
  for(const opt of [{base:sibling.from},{base:child.from},{base:'bad'},{box:[0,0,1,1]},
    {outputs:['rate']},{carry:true},{since:'test'},{rounds:2},{bytes:511}]){
    await expect(call(read(child.from,opt))).rejects.toThrow();
  }
  await expect(call(read(child.from,{need:'final',base:from}))).rejects.toThrow();
  await expect(call({...read(child.from),set:{rate:6}})).rejects.toThrow();
  await expect(runWithScope({spaceId:'guest'},()=>call(read(child.from)))).rejects.toThrow(/operator/);
  await expect(edition(read(child.from))).rejects.toThrow(/unavailable/);
  const receipt=(await readdir(home,{recursive:true})).find(f=>f.endsWith(from));
  await writeFile(join(home,receipt),'{}');
  await expect(call(read(child.from))).rejects.toThrow(/changed/);
});

it('bounds the chain and reassembles exact pages with no truncated claims',async()=>{
  const {from:base}=await origin();
  let from=base;
  for(let rate=3;rate<=10;rate++)({from}=await call({from,set:{rate}}));
  const full=await call(read(from,{base}));
  expect(full.edits).toHaveLength(8);
  let offset=0,json='';
  do{
    const page=await call(read(from,{base,offset,bytes:512}));
    expect(size(page)).toBeLessThanOrEqual(512);
    expect(page.offset).toBe(json.length);
    json+=page.json;
    offset=page.nextOffset;
  }while(offset!==null);
  expect(JSON.parse(json)).toEqual(full);
  const ninth=await call({from,set:{rate:11}});
  await expect(call(read(ninth.from,{base}))).rejects.toThrow(/eight/);
});

it('tests both crop positions across all moves and refuses a tampered ancestor',async()=>{
  const start={rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers:[
    {id:'glow',marks:[{tool:'fill',color:'#ff2200',points:[[12,12],[32,12],[32,32],[12,32]]}]}
  ]}}};
  const a=await edition({start},paintingEdition);
  const move={layer:'glow',by:[40,0]};
  const b=await edition({from:a.from,move},paintingEdition);
  const c=await edition({from:b.from,move},paintingEdition);
  const inspect=box=>edition(read(c.from,{base:a.from,box}));
  for(const x of [14,54,94])expect((await inspect([x,14,4,4])).review).toContain('box');
  expect((await inspect([0,88,128,8])).inherit).toContain('box');
  for(const box of [[0,0,0,1],[126,0,3,4],[-1,3,2,2],null])
    await expect(inspect(box)).rejects.toThrow(/box/);
  await writeFile(b.path,'damaged');
  await expect(inspect([0,88,128,8])).rejects.toThrow(/changed/);
});

it('distinguishes an unchanged controller recording from equal HP after play',async()=>{
  const a=await edition({start:{journey:{}}},journeyEdition);
  const b=await edition({from:a.from,season:'winter'},journeyEdition);
  const fixed=await edition(read(b.from));
  expect(fixed.inherit).toEqual(expect.arrayContaining(['recording','state.hp','rules']));
  expect(fixed.review).toEqual(['appearance']);
  const c=await edition({from:b.from,play:['W20']},journeyEdition);
  const mixed=await edition(read(c.from,{base:a.from}));
  expect(mixed.changed).toMatchObject({season:{edit:1},recording:{edit:2},'state.position':{edit:2}});
  expect(mixed.sameThisRun).toContain('state.hp');
  expect(mixed.inherit).toEqual(expect.arrayContaining(['world','rules']));
  await expect(edition(read(b.from,{box:[0,0,4,4]}))).rejects.toThrow(/painting/);
  await expect(edition(read(b.from,{outputs:['hp']}))).rejects.toThrow();
},90000);

it('limits structural inheritance to the recorded horizon, including step zero',async()=>{
  const model={initial:{rate:3,nextRate:0,later:0},next:{nextRate:'rate',later:'nextRate'},steps:1};
  const a=await call({start:{model},observe:['rate','nextRate','later']});
  const b=await call({from:a.from,set:{rate:5}});
  const result=await call(read(b.from));
  expect(result.inherit).toEqual(['later']);
  expect(result.changed).toMatchObject({rate:{step:0},nextRate:{step:1}});
  expect(result.edits[0].throughStep).toBe(1);
});
