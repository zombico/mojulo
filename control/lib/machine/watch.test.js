import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {journeyEdition} from '../world/journey/edition.mjs';
import {runWithScope} from '../roles/scope.js';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'watch-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const model=work=>modelWork({work});
const edition=(work,creator=()=>{throw Error('Unexpected render');})=>editionWork({work},{},creator);
const check=(from,options)=>({from,ask:{need:'check',...options}});
const guide=from=>({from,read:'guide'});
const files=()=>readdir(home,{recursive:true});
const start={model:{initial:{rate:2,waiting:8,rent:3},next:{waiting:['max',0,['-','waiting','rate']]},every:8,steps:8}};
const origin=()=>model({start,observe:['waiting','rent']});
const watch={keep:['waiting','rent']};

it('keeps the original baseline across an undo, preview and independent read',async()=>{
  const {from:base}=await origin();
  const change={set:{rate:4},watch};
  const paths=await files();
  const preview=await model({from:base,preview:change});
  expect(preview.preview.watch).toEqual({...watch,base,edits:1});
  expect(await files()).toEqual(paths);
  const b=await model({from:base,...change});
  const c=await model({from:b.from,set:{rate:2}});
  expect(b.watchEdits).toBe(1);
  expect(c.watchEdits).toBe(2);
  const saved=await files();
  const read=await model(check(c.from));
  expect(read).toEqual(await model(check(c.from,{base,...watch})));
  expect(read).toMatchObject({edits:2,base,verdict:'changed',inherit:['rent'],
    changed:{waiting:{edit:1,step:1,before:6,after:4}}});
  expect((await model(check(c.from,{keep:['rent']}))).base).toBe(b.from);
  expect((await model(guide(c.from))).watch).toEqual({...watch,base,edits:2});
  expect((await model(guide(base))).watch).toBeUndefined();
  expect(JSON.parse((await model({from:c.from,read:'recipe'})).json)).toEqual(start);
  expect(await files()).toEqual(saved);
});

it('distinguishes otherwise identical branches, stopping and resetting locally',async()=>{
  const {from}=await origin();
  const edit={from,set:{rate:4}};
  const plain=await model(edit),b=await model({...edit,watch}),sibling=await model({...edit,watch:{keep:['rent']}});
  expect(new Set([plain.from,b.from,sibling.from]).size).toBe(3);
  expect((await model(edit)).from).toBe(plain.from);
  expect(plain.evidence).toEqual(b.evidence);
  expect(plain.watchEdits).toBeUndefined();
  expect((await model({from:plain.from})).savedWatch).toBeUndefined();
  expect((await model({from:b.from})).savedWatch.keep).toEqual(watch.keep);
  expect((await model({from:sibling.from})).savedWatch.keep).toEqual(['rent']);
  expect((await model({from:plain.from,set:{rate:2}})).watchCheck).toBeUndefined();
  await expect(model(check(plain.from))).rejects.toThrow();
  expect((await model(check(sibling.from))).verdict).toBe('unchanged');
  const reset=await model({from:b.from,set:{rate:5},watch:{keep:['rent']}});
  expect(await model(check(reset.from))).toMatchObject({base:b.from,edits:1,verdict:'unchanged'});
  const stopped=await model({from:b.from,set:{rate:5},watch:false});
  expect((await model(guide(stopped.from))).watch).toBeUndefined();
  await expect(model(check(stopped.from))).rejects.toThrow();
  expect((await model(check(b.from))).verdict).toBe('changed');
});

it('fails closed on expired spans, preserves the last readable span and supports a new baseline',async()=>{
  const {from:base}=await origin();
  let {from}=await model({from:base,set:{rate:3},watch});
  for(let rate=4;rate<=10;rate++)({from}=await model({from,set:{rate}}));
  expect((await model(check(from))).edits).toBe(8);
  const next=await model({from,set:{rate:11}});
  expect(next.watchExpired).toBe(true);
  expect(next.watchCheck).toBeUndefined();
  expect((await model({from:next.from})).savedWatch).toBeUndefined();
  await expect(model(check(next.from))).rejects.toThrow(/eight/);
  expect((await model(check(next.from,watch))).edits).toBe(1);
  expect((await model(check(from))).base).toBe(base);
  const fresh=await model({from:next.from,set:{rate:12},watch});
  expect((await model(check(fresh.from))).base).toBe(next.from);
});

it('never trusts a caller baseline, mixed read, restricted scope or damaged link',async()=>{
  const {from}=await origin();
  const b=await model({from,set:{rate:3},watch});
  const c=await model({from:b.from,set:{rate:4}});
  const paths=await files();
  for(const value of [true,null,{},[],{...watch,base:from},{...watch,edits:2},{keep:['bad']},{keep:['rent','rent']},{box:[0,0,2,2]}])
    await expect(model({from,set:{rate:4},watch:value})).rejects.toThrow();
  for(const w of [{from,watch},{from,watch,read:'guide'},{...check(c.from),watch:false},check(c.from,{base:from}),check(c.from,{quote:true})])
    await expect(model(w)).rejects.toThrow();
  await expect(runWithScope({spaceId:'x'},()=>model(check(c.from)))).rejects.toThrow(/operator/);
  await expect(edition(check(c.from))).rejects.toThrow(/unavailable/);
  expect(await files()).toEqual(paths);
  await writeFile(join(home,paths.find(p=>p.endsWith(b.from))),'{}');
  await expect(model(check(c.from))).rejects.toThrow(/changed/);
});

it('resumes a paged check with no supplied facts',async()=>{
  const observe=Array.from({length:8},(_,i)=>'load'+i);
  const initial=Object.fromEntries(observe.map(k=>[k,0]));
  const next=Object.fromEntries(observe.map(k=>[k,'rate']));
  const a=await model({start:{model:{initial:{...initial,rate:1},next,steps:3}},observe});
  const {from}=await model({from:a.from,set:{rate:2},watch:{keep:observe}});
  let offset=0,json='';
  do{
    const part=await model(check(from,{offset,bytes:512}));
    expect(part.form).toBe('page');
    json+=part.json;
    offset=part.nextOffset;
  }while(offset!==null);
  expect(JSON.parse(json)).toEqual(await model(check(from,{keep:observe})));
});

it('validates the box before rendering and checks the same pixels after undo',async()=>{
  const lamp={id:'lamp',marks:[{tool:'fill',color:'#ff2200',points:[[12,12],[32,12],[32,32],[12,32]]}]};
  const painting={w:128,h:96,finish:0,layers:[lamp]};
  const a=await edition({start:{rehearse:{study:'painting',painting}}},paintingEdition);
  const move={layer:'lamp',by:[10,0]},box=[14,14,4,4];
  const render=vi.fn();
  await expect(edition({from:a.from,move,watch:{box:[128,0,1,1]}},render)).rejects.toThrow(/inside/);
  expect(render).not.toHaveBeenCalled();
  const b=await edition({from:a.from,move,watch:{box}},paintingEdition);
  const c=await edition({from:b.from,move:{layer:'lamp',by:[-10,0]}},paintingEdition);
  expect((await edition(guide(c.from))).watch).toMatchObject({box,base:a.from,edits:2});
  expect(await edition(check(c.from))).toMatchObject({box,verdict:'changed',changed:{box:{edit:1,pixel:[14,14]}}});
  await writeFile(b.path,'changed');
  await expect(edition(check(c.from))).rejects.toThrow(/changed/);
});

it('inherits checkpoint facts across a season and play without assuming visual equality',async()=>{
  const a=await edition({start:{journey:{}}},journeyEdition);
  const keep=['state.hp','appearance'];
  const b=await edition({from:a.from,season:'winter',watch:{keep}},journeyEdition);
  const c=await edition({from:b.from,play:['W20']},journeyEdition);
  expect(c.watchCheck).toEqual(await edition(check(c.from)));
  expect(await edition(check(c.from))).toMatchObject({base:a.from,edits:2,verdict:'unresolved',
    sameThisRun:['state.hp'],review:['appearance']});
  expect((await edition(check(c.from,{keep:['state.position']}))).verdict).toBe('changed');
},90000);

it('keeps the saved reference but withholds a verdict when the original disappears',async()=>{
  const {from}=await origin();
  const b=await model({from,set:{rate:4},watch});
  const paths=await files();
  await rm(join(home,paths.find(p=>p.endsWith(from))));
  const c=await model({from:b.from,set:{rate:2}});
  expect(c.ok).toBe(true);
  expect(c.watchCheck.verdict).toBe('unresolved');
  expect((await model({from:c.from})).savedWatch).toEqual({...watch,base:from,edits:2});
  await expect(model(check(c.from))).rejects.toThrow();
});
