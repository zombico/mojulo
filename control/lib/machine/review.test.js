import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {journeyEdition} from '../world/journey/edition.mjs';
import {runWithScope} from '../roles/scope.js';
import {answer,size} from './answer.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'review-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const model=work=>modelWork({work});
const edition=(work,execute=()=>{throw Error('Reading invoked a creator');})=>editionWork({work},{},execute);
const ask=(from,options={})=>({from,ask:{need:'review',...options}});
const compact=data=>Buffer.byteLength(JSON.stringify(data));

async function fixture(count){
  const observe=Array.from({length:count},(_,i)=>'x'+i);
  const initial=Object.fromEntries(observe.map(k=>[k,0]));
  initial.rate=1;
  const next=Object.fromEntries(observe.map((k,i)=>[k,i%3?k:'rate']));
  const {from:base}=await model({start:{model:{initial,next,steps:10,every:10}},observe});
  const {from}=await model({from:base,set:{rate:2}});
  return {from,base};
}

// Independent accounting of the actual request and every delivered page.
async function collect(work,read){
  let calls=0,bytes=0,json='',request=work;
  for(;;){
    const part=await read(request);
    calls++;
    expect(size(part)).toBeLessThanOrEqual(work.ask.bytes);
    bytes+=compact({work:request})+size(part);
    if(part.form!=='page')return {value:part,price:{calls,bytes}};
    expect(part.offset).toBe(json.length);
    json+=part.json;
    if(part.nextOffset===null)return {value:JSON.parse(json),price:{calls,bytes}};
    request={from:work.from,ask:{...work.ask,offset:part.nextOffset}};
  }
}

it('uses the shortest eligible delivery, including page overhead and continuations',async()=>{
  for(const count of [1,3,12,31]){
    const {from}=await fixture(count);
    const candidates=await Promise.all(['difference','impact'].map(need=>model(ask(from,{need,bytes:11000}))));
    for(const bytes of [512,800,4096]){
      const work=ask(from,{bytes});
      const quote=await model(ask(from,{bytes,quote:true}));
      const choices=await Promise.all(candidates.map(value=>collect(work,
        ({ask:q})=>answer(q,[value]))));
      choices.sort((a,b)=>a.price.calls-b.price.calls||a.price.bytes-b.price.bytes);
      const actual=await collect(work,model);
      expect(actual).toEqual(choices[0]);
      expect(quote.selected).toBe(actual.value.form);
      expect(quote[quote.selected]).toEqual(actual.price);
      if(quote.reason==='lower bound'){
        expect(quote.minimumImpactReplyBytes).toBeLessThanOrEqual(size(candidates[1]));
        expect(quote.impact).toBeUndefined();
      }
    }
  }
});

it('narrows a broad read and never trades away an earlier reversal',async()=>{
  const {base,from}=await fixture(12);
  expect((await model(ask(from))).form).toBe('impact');
  const narrow=await model(ask(from,{base,outputs:['x0']}));
  expect(narrow.form).toBe('difference');
  expect(Object.keys(narrow.effects)).toEqual(['x0']);
  expect(narrow.effects.x0.first).toEqual({step:1,before:1,after:2});
  const next=await model({from,set:{rate:1}});
  const chain=await model(ask(next.from,{base,outputs:['x0']}));
  expect(chain).toEqual(await model(ask(next.from,{need:'impact',base,outputs:['x0']})));
  expect(chain.changed.x0).toEqual({edit:1,step:1,before:1,after:2});
  expect((await model(ask(next.from,{base,quote:true}))).reason).toBe('history');
  expect((await model({from,read:'guide'})).review).toContain('quote');
});

it('refuses unavailable evidence, mixed controls, siblings and restricted scopes',async()=>{
  const {base,from}=await fixture(1);
  const sibling=await model({from:base,set:{rate:9}});
  const paths=await readdir(home,{recursive:true});
  for(const opts of [{base:sibling.from},{base:from},{base:'bad'},{box:[0,0,1,1]},
    {quote:false},{quote:'yes'},{since:'fake'},{rounds:1},{carry:true},{outputs:['other']},
    {need:'impact',quote:true},{bytes:511},{offset:100000}]){
    await expect(model(ask(from,opts))).rejects.toThrow();
  }
  await expect(model(ask(base))).rejects.toThrow(/revision/);
  await expect(model({...ask(from),set:{rate:7}})).rejects.toThrow();
  await expect(runWithScope({spaceId:'guest'},()=>model(ask(from)))).rejects.toThrow(/operator/);
  await expect(edition(ask(from))).rejects.toThrow(/unavailable/);
  expect(await readdir(home,{recursive:true})).toEqual(paths);
  await writeFile(join(home,paths.find(f=>f.endsWith(base))),'{}');
  await expect(model(ask(from))).rejects.toThrow(/changed/);
  await expect(model(ask(from,{quote:true}))).rejects.toThrow(/changed/);
});

it('skips classification for a move but requires it for a protected region',async()=>{
  const lamp={id:'lamp',marks:[{tool:'fill',color:'#ff2200',points:[[12,12],[32,12],[32,32],[12,32]]}]};
  const start={rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers:[lamp]}}};
  const base=await edition({start},paintingEdition);
  const {from}=await edition({from:base.from,move:{layer:'lamp',by:[40,0]}},paintingEdition);
  const quote=await edition(ask(from,{quote:true}));
  expect(quote).toMatchObject({selected:'difference',reason:'lower bound'});
  expect(await edition(ask(from))).toEqual(await edition(ask(from,{need:'difference'})));
  expect((await edition(ask(from,{box:[13,13,5,5]}))).review).toContain('box');
  expect((await edition(ask(from,{box:[0,80,20,8]}))).inherit).toContain('box');
  await writeFile(base.path,'bad image');
  await expect(edition(ask(from))).rejects.toThrow(/changed/);
});

it('uses a season receipt but never infers an unchanged checkpoint from zero losses',async()=>{
  const base=await edition({start:{journey:{}}},journeyEdition);
  const winter=await edition({from:base.from,season:'winter'},journeyEdition);
  expect((await edition(ask(winter.from))).form).toBe('difference');
  const {from}=await edition({from:winter.from,play:['W20']},journeyEdition);
  expect((await edition(ask(from,{quote:true}))).reason).toBe('play');
  const result=await edition(ask(from));
  expect(result.changed['state.position']).toEqual({edit:1});
  expect(result.sameThisRun).toContain('state.hp');
  expect(result.review).toEqual(['appearance']);
},90000);
