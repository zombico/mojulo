import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {size} from './answer.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {journeyEdition} from '../world/journey/edition.mjs';
import {decodePng} from '../graph/era/tone.js';
import {runWithScope} from '../roles/scope.js';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'protection-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const model=work=>modelWork({work});
const edition=(work,create=()=>{throw Error('Check invoked a creator');})=>editionWork({work},{},create);
const ask=(from,options)=>({from,ask:{need:'check',...options}});
const start={model:{initial:{rate:2,waiting:8,disabled:false,bonus:0,rent:3},
  next:{waiting:['max',0,['-','waiting','rate']],bonus:['if','disabled','rate',0]},
  every:8,steps:8}};
const origin=()=>model({start,observe:['waiting','bonus','rent']});

it('checks only protected outputs, including unsampled steps and undone changes',async()=>{
  const {from:base}=await origin();
  const first=await model({from:base,set:{rate:4}});
  const {from}=await model({from:first.from,set:{rate:2}});
  const read=keep=>model(ask(from,{base,keep}));
  expect(await read(['rent','bonus'])).toMatchObject({verdict:'unchanged',edits:2,
    inherit:['rent'],sameThisRun:['bonus'],changed:{}});
  expect(await read(['waiting'])).toMatchObject({verdict:'changed',inherit:[],sameThisRun:[],
    changed:{waiting:{edit:1,step:1,before:6,after:4}}});
  expect((await model({from,read:'guide'})).check).toContain('watched');
});

it('rejects invalid selections, sibling bases, unavailable ancestors and foreign scopes',async()=>{
  const {from:base}=await origin();
  const {from}=await model({from:base,set:{rate:4}});
  const sibling=await model({from:base,set:{rate:5}});
  const keep=['rent'];
  for(const other of [{keep:[]},{keep:null},{keep:['rate']},{keep:['rent','rent']},{keep:'rent'},
    {keep:['constructor']},{outputs:keep},{base:sibling.from},{since:'x'},{carry:true},
    {quote:true},{box:[0,0,2,2]},{need:'impact'},{need:'review'},{need:'final'}])
    await expect(model(ask(from,{keep,...other}))).rejects.toThrow();
  await expect(model(ask(from,{}))).rejects.toThrow();
  await expect(model(ask(base,{keep}))).rejects.toThrow(/revision/);
  await expect(runWithScope({spaceId:'guest'},()=>model(ask(from,{keep})))).rejects.toThrow(/operator/);
  await expect(edition(ask(from,{keep}))).rejects.toThrow(/unavailable/);
  const paths=await readdir(home,{recursive:true});
  await writeFile(join(home,paths.find(f=>f.endsWith(base))),'{}');
  await expect(model(ask(from,{keep}))).rejects.toThrow(/changed/);
});

it('bounds facts and revisions and delivers the same evidence across small pages',async()=>{
  const observe=Array.from({length:9},(_,i)=>'output_'+i);
  const initial=Object.fromEntries(observe.map(k=>[k,0]));
  const next=Object.fromEntries(observe.map(k=>[k,'rate']));
  const {from:base}=await model({start:{model:{initial:{...initial,rate:1},next,steps:1}},observe});
  let from=base;
  for(let rate=2;rate<=9;rate++)({from}=await model({from,set:{rate}}));
  const keep=observe.slice(0,8);
  const read=options=>model(ask(from,{base,keep,...options}));
  const full=await read({});
  expect(full.edits).toBe(8);
  expect(Object.keys(full.changed)).toEqual(keep);
  let offset=0,json='';
  do{
    const page=await read({offset,bytes:512});
    expect(size(page)).toBeLessThanOrEqual(512);
    expect(page.offset).toBe(json.length);
    json+=page.json;
    offset=page.nextOffset;
  }while(offset!==null);
  expect(JSON.parse(json)).toEqual(full);
  await expect(read({keep:observe})).rejects.toThrow(/eight/);
  ({from}=await model({from,set:{rate:10}}));
  await expect(read({})).rejects.toThrow(/eight/);
});

const lamp={id:'lamp',marks:[{tool:'fill',color:'#ff2200',points:[[12,12],[32,12],[32,32],[12,32]]}]};
const paint=()=>edition({start:{rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers:[lamp]}}}},paintingEdition);
const move=(from,x)=>edition({from,move:{layer:'lamp',by:[x,0]}},paintingEdition);

it('checks a box only where needed, including after a move is undone',async()=>{
  const a=await paint(),b=await move(a.from,10),c=await move(b.from,-10);
  const paths=await readdir(home,{recursive:true});
  const inspect=(box,options)=>edition(ask(c.from,{base:a.from,box,...options}));
  const box=[14,14,4,4];
  expect((await inspect(box,{need:'impact'})).review).toEqual(['box']);
  expect(await inspect(box)).toMatchObject({verdict:'changed',pixelChecks:2,
    changed:{box:{edit:1,pixel:[14,14],before:'ff2200ff'}}});
  expect(await inspect([24,14,3,3])).toMatchObject({verdict:'unchanged',pixelChecks:2,sameThisRun:['box']});
  expect(await inspect([0,80,128,16])).toMatchObject({verdict:'unchanged',pixelChecks:0,inherit:['box']});
  expect(await inspect([24,14,3,3],{keep:['canvasSize','box','image']})).toMatchObject({
    verdict:'changed',changed:{image:{edit:1}},inherit:['canvasSize'],sameThisRun:['box']});
  for(const opts of [{keep:['box']},{keep:['image'],box},{keep:['state.hp']},{box:[128,0,1,1]},{box:[0,0,0,1]}])
    await expect(edition(ask(c.from,opts))).rejects.toThrow();
  expect(await readdir(home,{recursive:true})).toEqual(paths);
  await writeFile(b.path,'damaged');
  await expect(inspect([0,80,128,16])).rejects.toThrow(/changed/);
});

it('agrees with an independent grid comparison of three retained images',async()=>{
  const a=await paint(),b=await move(a.from,10),c=await move(b.from,30);
  const images=await Promise.all([a,b,c].map(async r=>decodePng('data:image/png;base64,'+(await readFile(r.path)).toString('base64')).px));
  for(let y=0;y<96;y+=16)for(let x=0;x<128;x+=16){
    const read=image=>Array.from({length:16},(_,dy)=>{
      const first=4*((y+dy)*128+x);
      return image.subarray(first,first+64);
    });
    const [before,middle,after]=images.map(image=>Buffer.concat(read(image)));
    const edit=!before.equals(middle)?1:!middle.equals(after)?2:undefined;
    const result=await edition(ask(c.from,{base:a.from,box:[x,y,16,16]}));
    expect(result.changed.box?.edit).toBe(edit);
    expect(result.verdict).toBe(edit?'changed':'unchanged');
  }
});

it('distinguishes a checkpoint change from an unseen appearance',async()=>{
  const a=await edition({start:{journey:{}}},journeyEdition);
  const b=await edition({from:a.from,season:'winter'},journeyEdition);
  const {from}=await edition({from:b.from,play:['W20']},journeyEdition);
  const read=keep=>edition(ask(from,{base:a.from,keep}));
  expect(await read(['world','state.hp'])).toMatchObject({verdict:'unchanged',inherit:['world'],sameThisRun:['state.hp']});
  expect(await read(['appearance','state.hp'])).toMatchObject({verdict:'unresolved',review:['appearance']});
  expect(await read(['appearance','state.position','season'])).toMatchObject({verdict:'changed',
    changed:{'state.position':{edit:2},season:{edit:1}},review:['appearance']});
  for(const key of ['state.missing','state.hp.value','state.__proto__','health','box'])
    await expect(read([key])).rejects.toThrow();
},90000);
