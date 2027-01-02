import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
let home;
beforeEach(async()=>{
 home=await mkdtemp(join(tmpdir(),"answer-context-"));
 vi.stubEnv('MOJULO_HOME',home);
 vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{
 vi.unstubAllEnvs();
 await rm(home,{recursive:true,force:true});
});
const call=work=>modelWork({work});
import { readFile, writeFile } from 'node:fs/promises';
import { changedAnswer } from './answer-context.mjs';
import { size } from './answer.mjs';
const fixture={initial:{gate:true,amount:9,pump:false,flow:false,fruit:0,lease:6,rent:0},
 next:{pump:['and','gate',['>=','amount',5]],flow:'pump',fruit:['+','fruit',['if','flow',3,0]],rent:['+','rent','lease']},steps:24,every:4};
async function create(amount=9){
 const model=structuredClone(fixture);
 model.initial.amount=amount;
 const {from}=await call({start:{model},observe:['flow','fruit','rent']});
 const revision=async n=>(await call({from,set:{amount:n}})).from;
 return {from,a:await revision(7),b:await revision(3),c:await revision(8)};
}
const read=(from,opts={})=>call({from,ask:{need:'why',...opts}});
function apply(before,{ticket,form,replace,remove,...fields}){
 if(form!=='update')return {form,...fields};
 const result=structuredClone(before);
 for(const key of [...remove,...Object.keys(replace)]){
   const parts=key.slice(1).split('/').map(s=>s.replaceAll('~1','/').replaceAll('~0','~'));
   const last=parts.pop(),container=parts.reduce((obj,k)=>obj[k],result);
   if(Object.hasOwn(replace,key))container[last]=replace[key];
   else delete container[last];
 }
 return result;
}
it('recovers three exact answers and clears a first divergence when the gate reopens',async()=>{
 const {a,b,c}=await create();
 const files=await readdir(home,{recursive:true});
 const first=await read(a,{carry:true});
 const second=await read(b,{since:first.ticket});
 expect(second.form).toBe('update');
 expect(second.replace['/effects/fruit/first']).toEqual({step:3,before:3,after:0});
 expect(second.replace['/rules/initial/amount']).toBe(3);
 const third=await read(c,{since:second.ticket});
 expect(third.replace['/effects/fruit/first']).toBeNull();
 let previous;
 for(const [id,r] of [[a,first],[b,second],[c,third]]){
   const cold=await read(id);
   expect(cold.ticket).toBeUndefined();
   previous=apply(previous,r);
   expect(previous).toEqual(cold);
 }
 expect(await readdir(home,{recursive:true})).toEqual(files);
});
it('does not omit an unacknowledged output and removes facts outside a narrower question',async()=>{
 const {a}=await create();
 const first=await read(a,{carry:true,outputs:['fruit']});
 const wide=await read(a,{since:first.ticket,outputs:['fruit','rent']});
 const wideValue=apply(apply(null,first),wide);
 expect(wideValue).toEqual(await read(a,{outputs:['fruit','rent']}));
 expect(wideValue.effects.rent.first).toBeNull();
 const narrow=await read(a,{since:wide.ticket,outputs:['fruit']});
 expect(narrow.remove).toContain('/effects/rent');
 expect(apply(wideValue,narrow)).toEqual(apply(null,first));
 const unchanged=await read(a,{since:narrow.ticket,outputs:['fruit']});
 expect(unchanged).toMatchObject({form:'update',replace:{},remove:[]});
 expect(unchanged.ticket).toBe(first.ticket);
});
it('rebuilds changes of question and a direct child without a global session',async()=>{
 const {a}=await create();
 const b=(await call({from:a,set:{amount:1}})).from;
 const first=await read(a,{need:'difference',carry:true});
 const next=await read(b,{since:first.ticket});
 expect(apply(apply(null,first),next)).toEqual(await read(b));
 expect((await read(b)).form).toBe('dependencies');
});
it('refuses corrupted receipts, unrelated work, unauthorized reads and incompatible modes',async()=>{
 const {a,b}=await create();
 const other=await create(10);
 const {ticket}=await read(a,{carry:true});
 for(const since of ['',null,42,ticket.slice(0,-1),ticket.slice(0,20)+'!'+ticket.slice(21),
     ticket.slice(0,-3)+(ticket.at(-3)==='A'?'B':'A')+ticket.slice(-2)]){
   await expect(read(b,{since})).rejects.toThrow();
 }
 await expect(read(other.a,{since:ticket})).rejects.toThrow(/without since/);
 for(const opts of [{carry:false},{carry:true,since:ticket},{need:'full',carry:true},{need:'full',since:ticket}]){
   await expect(read(b,opts)).rejects.toThrow();
 }
 await expect(modelWork({work:{from:b,ask:{need:'why',since:ticket}}},{userSpaceId:'other'})).rejects.toThrow(/operator/);
});
it('never acknowledges a partial page or creates an extra page for a ticket',async()=>{
 const {a}=await create();
 const plain=await read(a);
 expect(await read(a,{bytes:size(plain),carry:true})).toEqual(plain);
 let offset=0,text='';
 do{
   const p=await read(a,{bytes:512,carry:true,offset});
   expect(p.ticket).toBeUndefined();
   expect(p.form).toBe('page');
   expect(size(p)).toBeLessThanOrEqual(512);
   text+=p.json;
   offset=p.nextOffset;
 }while(offset!==null);
 expect(JSON.parse(text)).toEqual(plain);
});
it('supports explicit removals, escaped keys, nulls and whole arrays',()=>{
 const a={'a/~':{x:1,y:2},z:[1,2]},b={'a/~':{x:null},z:[1,3]};
 const r=changedAnswer(a,b);
 expect(r.replace).toEqual({'/a~1~0/x':null,'/z':[1,3]});
 expect(r.remove).toEqual(['/a~1~0/y']);
 expect(apply(a,r)).toEqual(b);
});
it('a missing or damaged basis cannot silently stand in for today’s answer',async()=>{
 const {a,b}=await create();
 const {ticket}=await read(a,{carry:true});
 const path=join(home,(await readdir(home,{recursive:true})).find(s=>s.endsWith('/'+a)));
 const body=await readFile(path);
 await writeFile(path,'{}');
 await expect(read(b,{since:ticket})).rejects.toThrow(/without since/);
 expect((await read(b)).form).toBe('dependencies');
 await writeFile(path,body);
 expect((await read(b,{since:ticket})).form).toBe('update');
});
