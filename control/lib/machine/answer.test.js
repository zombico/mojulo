import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import { answer } from './answer.mjs';
import { conceptRules,simulateConcept } from '../world/concept.js';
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
const size=v=>Buffer.byteLength(JSON.stringify(v,null,2));
const read=(from,need,options)=>call({from,ask:{need,...options}});
async function revision(){
 const source=await call({start,observe});
 const revision=await call({from:source.from,set:{power:true}});
 return revision.from;
}
it('prices valid complete candidates using UTF-8 bytes, independent of order',()=>{
 const short={k:'abc'},long={k:'🌧'};
 for(const options of [[short,long],[long,short]])expect(answer({bytes:512},options)).toEqual(short);
});
it('keeps exact timing and separates the rule slice from measured differences',async()=>{
 const from=await revision(),old=await files();
 const d=await read(from,'difference',{outputs:['reading']});
 expect(d).toMatchObject({form:'difference',previous:{power:false},changed:{power:true},steps:5,every:5,
   effects:{reading:{first:{step:2,before:0,after:3}}}});
 expect(Object.keys(d.effects)).toEqual(['reading']);
 const why=await read(from,'why',{outputs:['reading']});
 expect(why.rules.initial).toEqual({power:true,gain:3,reading:0,relay:false});
 expect(why.rules.next).toEqual({relay:'power',reading:model.next.reading});
 expect(why.effects).toEqual(d.effects);
 expect((await read(from,'final')).values).toEqual({reading:3,mirror:3});
 expect((await read(from,'full')).result).toEqual(simulateConcept({...model,initial:{...model.initial,power:true}}));
 expect(await files()).toEqual(old);
});
it('traverses a cycle once, including a branch that never fires',async()=>{
 const m={initial:{x:0,y:0,gain:3,on:false,unused:9},next:{x:'y',y:['if','on','gain','x']},steps:10};
 expect(conceptRules(m,['x']).next).toEqual(m.next);
 const a=await call({start:{model:m},observe:['x']});
 const b=await call({from:a.from,set:{gain:7}});
 const why=await read(b.from,'why');
 expect(why.effects.x).toEqual({earliest:2,first:null,before:0,after:0});
 expect(why.rules.initial.unused).toBeUndefined();
});
it('chooses both complete traces only when sufficient and cheaper',async()=>{
 const keys=Array.from({length:10},(_,i)=>'v'+i);
 const initial=Object.fromEntries(keys.map(k=>[k,0]));
 const next=Object.fromEntries(keys.slice(1).map(k=>[k,'v0']));
 for(const [steps,every,expected] of [[1,1,'traces'],[12,1,'difference'],[12,12,'difference']]){
   const model={initial,next,steps,every};
   const a=await call({start:{model},observe:keys});
   const b=await call({from:a.from,set:{v0:1}});
   const r=await read(b.from,'difference',{bytes:11000});
   expect(r.form).toBe(expected);
   if(expected==='traces'){
     expect(r.before).toEqual(simulateConcept(model));
     expect(r.after).toEqual(simulateConcept({...model,initial:{...initial,v0:1}}));
   }
   expect((await read(b.from,'difference',{outputs:['v2']})).effects.v2.first.step).toBe(1);
 }
});
it('can reassemble an exact answer under the minimum budget without splitting a surrogate pair',()=>{
 const obj={form:'full',data:'"🦉\n日本語\\'.repeat(200)};
 let offset=0,text='';
 do{
   const p=answer({bytes:512,offset},[obj]);
   expect(size(p)).toBeLessThanOrEqual(512);
   expect(p.offset).toBe(text.length);
   expect(p.json.isWellFormed()).toBe(true);
   text+=p.json;
   offset=p.nextOffset;
 }while(offset!==null);
 expect(JSON.parse(text)).toEqual(obj);
});
it('rejects unsupported readings without a new save or invented evidence',async()=>{
 const {from}=await call({start,observe});
 const old=await files();
 for(const ask of [null,{}, {need:'difference'}, {need:'why'}, {need:'full',outputs:['reading']},
  {need:'final',outputs:['power']},{need:'final',outputs:['mirror','mirror']},{need:'final',outputs:[]},
  {need:'final',bytes:511},{need:'full',bytes:11001},{need:'full',bytes:512.5},
  {need:'full',offset:100000},{need:'full',offset:-1},{need:'random'},{need:'full',x:true}]){
    await expect(call({from,ask})).rejects.toThrow();
 }
 await expect(call({from,ask:{need:'full'},set:{power:true}})).rejects.toThrow();
 expect(await files()).toEqual(old);
});
it('distinguishes receipt reads from budgeted pages in the model handoff',async()=>{
 const {next}=await call({from:await revision()});
 expect(next).toContain('follow next until null');
 expect(next).toContain('ask.offset to nextOffset');
 expect(next).toContain('why directly');
});
it('quotes sibling reviews from live instructions without changing a source',async()=>{
 const base=await call({start,observe});
 const changed=await call({from:base.from,set:{power:true}});
 const saved=await files();
 for(const {from,evidence} of [base,changed]){
  const guide=await call({from,read:'guide'});
  expect(guide.outputs).toEqual(observe);
  expect(guide.changes).toEqual((await call({from,read:'changes'})).changes);
  expect(guide.next).toContain('since:TICKET');
  expect(await call(guide.example.work)).toMatchObject({form:evidence?'dependencies':'final'});
  expect(await call(guide.priceReview.work)).toMatchObject({form:'quote',rounds:3});
  for(const extra of [{offset:0},{set:{gain:7}},{preview:{set:{gain:7}}},{ask:{need:'why'}}])
   await expect(call({from,read:'guide',...extra})).rejects.toThrow();
  await expect(modelWork({work:{from,read:'guide'}},{userSpaceId:'other'})).rejects.toThrow();
 }
 expect(await files()).toEqual(saved);
});
