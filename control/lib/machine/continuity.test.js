import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {size} from './answer.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'continuity-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{
  vi.unstubAllEnvs();
  await rm(home,{recursive:true,force:true});
});
const call=work=>modelWork({work});
async function create(steps=20){
  const model={
    initial:{gate:true,amount:9,pump:false,flow:false,fruit:0,sold:0,cash:0,lease:6,rent:0},
    next:{pump:['and','gate',['>=','amount',5]],flow:'pump',fruit:['+','fruit',['if','flow',3,0]],
      sold:'fruit',cash:['*','sold',2],rent:['+','rent','lease']},steps,every:4};
  const {from}=await call({start:{model},observe:['flow','fruit','sold','cash','rent']});
  const edit=async amount=>(await call({from,set:{amount}})).from;
  return {from,edit};
}
const read=(from,opts={})=>call({from,ask:{need:'why',...opts}});
const quote=(from,opts={})=>read(from,{rounds:3,quote:true,...opts});

it('prices the reachable rule slice before any alternatives exist',async()=>{
  const {edit}=await create();
  const a=await edit(7);
  const before=await readdir(home,{recursive:true});
  const plan=await quote(a);
  expect(plan).toMatchObject({depth:5,policy:'anchor',breakEven:2});
  expect(plan.units.standalone-plan.units.later).toBeGreaterThan(plan.units.setup);
  expect((await read(a,{rounds:3})).anchor).toMatch(/^a1_/);
  expect(await readdir(home,{recursive:true})).toEqual(before);
  await edit(3);
  expect(await quote(a)).toEqual(plan);
  expect((await quote(a,{outputs:['fruit']})).depth).toBe(3);
  expect((await quote(a,{need:'difference',outputs:['fruit']})).policy).toBe('independent');
  expect((await quote(a,{need:'final'})).reason).toBe('no stable comparison');
});
it('does not charge an extra page for the optional handle or spend a final round on retention',async()=>{
  const {edit}=await create(),a=await edit(7);
  const plain=await read(a);
  expect(await read(a,{rounds:1})).toEqual(plain);
  expect(await read(a,{rounds:3,bytes:size(plain)})).toEqual(plain);
  expect((await quote(a,{bytes:size(plain)})).reason).toBe('reply limit');
  const {bytes:{opening,future}}=await quote(a);
  expect(await read(a,{rounds:3,remaining:opening+future-1})).toEqual(plain);
  expect((await quote(a,{remaining:opening+future-1})).reason).toBe('remaining budget');
  expect((await read(a,{rounds:3,remaining:opening+future})).anchor).toBeTruthy();
});
it('uses one original answer even if a middle revision was skipped or read out of order',async()=>{
  const {edit}=await create(),a=await edit(7),b=await edit(3),c=await edit(8);
  const {anchor}=await read(a,{rounds:3});
  const third=await read(c,{against:anchor});
  expect(third).toEqual({ok:true,form:'update',basis:'anchor',remove:[],
    replace:{'/changed/amount':8,'/rules/initial/amount':8}});
  const second=await read(b,{against:anchor});
  expect(second.replace['/effects/fruit/first'].step).toBe(3);
  expect(await read(c,{against:anchor})).toEqual(third);
  expect((await read(c)).effects.fruit.first).toBeNull();
  expect((await read(b,{against:anchor,need:'final'})).form).toBe('final');
});
it('respects the remaining reply budget, including the fallback after a large update',async()=>{
  const {edit}=await create(),a=await edit(7),b=await edit(3);
  const {anchor}=await read(a,{rounds:3});
  const plain=await read(b);
  for(const options of [{rounds:3},{against:anchor}]){
    let offset=0,json='';
    do{
      const page=await read(b,{...options,remaining:512,offset});
      expect(page.form).toBe('page');
      expect(size(page)).toBeLessThanOrEqual(512);
      expect(page.anchor).toBeUndefined();
      json+=page.json;
      offset=page.nextOffset;
    }while(offset!==null);
    expect(JSON.parse(json)).toEqual(plain);
  }
});
it('rejects incompatible modes, unrelated records and corrupt handles',async()=>{
  const {edit}=await create(),a=await edit(7);
  const other=await (await create(19)).edit(7);
  const {anchor}=await read(a,{rounds:3}),{ticket}=await read(a,{carry:true});
  for(const opts of [{rounds:0},{rounds:1.5},{rounds:true},{remaining:511},{remaining:'800'},
    {rounds:2,carry:true},{against:anchor,rounds:2},{rounds:3,since:ticket},{against:anchor,since:ticket},
    {quote:true},{rounds:3,quote:'yes'},{against:ticket},{since:anchor},{against:anchor+'X'},
    {rounds:2,need:'full'},{against:anchor,need:'full'}]){
    await expect(read(a,opts)).rejects.toThrow();
  }
  await expect(read(other,{against:anchor})).rejects.toThrow(/without against/);
  expect((await read(other)).form).toBe('dependencies');
});

it('charges for actual dependency depth even with one watched output and constant model size',async()=>{
  async function chain(depth){
    const initial={control:1},next={};
    let input='control';
    for(let i=1;i<=16;i++){
      const name='stage'+String(i).padStart(2,'0');
      initial[name]=0;
      next[name]=input;
      input=name;
    }
    const model={initial,next,steps:20,every:5};
    const {from}=await call({start:{model},observe:['stage'+String(depth).padStart(2,'0')]});
    const revision=await call({from,set:{control:2}});
    return [await quote(revision.from),await quote(revision.from,{rounds:2})];
  }
  const [short,twoShort]=await chain(1),[long,twoLong]=await chain(16);
  expect([short.depth,long.depth]).toEqual([1,16]);
  expect(long.units.standalone).toBeGreaterThan(short.units.standalone);
  expect([short.breakEven,long.breakEven]).toEqual([3,2]);
  expect([short.policy,long.policy]).toEqual(['anchor','anchor']);
  expect([twoShort.policy,twoLong.policy]).toEqual(['independent','anchor']);
});
