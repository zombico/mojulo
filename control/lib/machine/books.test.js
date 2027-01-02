import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {reopenWork} from './work-store.mjs';
import {filePeriod} from './books.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'books-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const call=work=>modelWork({work});
const names=async()=> (await readdir(home,{recursive:true})).sort();
const keep=['cost','stock'];
const start=()=>call({start:{model:{initial:{unit:2,qty:4,fee:1,cost:0,stock:0,total:0},
  next:{cost:['*','unit','qty'],stock:'qty',total:['*','fee','qty']},steps:4,every:4}},observe:[...keep,'total']});
const once={name:'cost',before:8,after:12,reason:'Linen stock for the invitation.'};
const approved={set:{unit:3},once};
const reason={metacontext:{name:'cost'}};
async function history(n=8){
  const list=[await start()];
  for(let i=1;i<=n;i++){
    const edit=i===1?{set:{fee:2},watch:{keep,book:true}}:i===2?approved:{set:{fee:i}};
    list.push(await call({from:list.at(-1).from,...edit}));
  }
  return list.map(r=>r.from);
}
it('guards the first edit and all later ones, and does not convert an observation to a commitment',async()=>{
  const {from}=await start();
  const before=await names();
  await expect(call({from,set:{unit:3},watch:{keep,book:true}})).rejects.toThrow(/Protected/);
  expect(await names()).toEqual(before);
  const old=await call({from,set:{fee:2},watch:{keep}});
  await expect(call({from:old.from,set:{fee:4},watch:{keep,book:true}})).rejects.toThrow();
  const direct=await call({from:old.from,set:{unit:3}});
  expect(direct.watchCheck.verdict).toBe('changed');
});
it('distinguishes an explicit receipt from a new grant, and branches by immutable parent',async()=>{
  const refs=await history(1),from=refs[1];
  const before=await names();
  for(const change of [{set:{qty:5}}, {...approved,once:{...once,reason:''}}, {...approved,watch:false},
    {set:{qty:5},once:{...once,after:10}},{set:{unit:3},watch:{keep,restart:true}}])
    await expect(call({from,...change})).rejects.toThrow();
  expect((await call({from,preview:approved})).saved).toBe(false);
  expect(await names()).toEqual(before);
  const a=await call({from,...approved}),b=await call({from,set:{fee:3}});
  expect(JSON.stringify(a)).not.toContain(once.reason);
  expect((await call({from:b.from,...reason})).recorded).toBe(false);
  expect((await call({from:a.from,...reason})).note.reason).toBe(once.reason);
  expect((await call({from,...approved})).from).toBe(a.from);
});
it('executes the exact safe proposal after eight edits, carrying the facts and spent history',async()=>{
  const from=(await history()).at(-1);
  const {proposal}=await call({from,seek:{target:'total',eq:40}});
  const child=await call(proposal.work);
  expect(child).toMatchObject({watchEdits:1,closedPeriods:1,savedWatch:{base:from,keep,spent:[]}});
  const next=child.from;
  expect((await call({from:next,...reason})).note).toMatchObject({...once,period:1,edit:2});
  expect((await call({from:next,metacontext:{close:true}})).close).toMatchObject({opening:{cost:8},closing:{cost:12},edits:8});
  const before=await names();
  await expect(call({from:next,set:{unit:2}})).rejects.toThrow();
  await expect(call({from:next,set:{unit:4},once})).rejects.toThrow();
  await expect(call({from:next,...reason,set:{fee:8}})).rejects.toThrow();
  await expect(call({from:next,metacontext:{name:'total'}})).rejects.toThrow();
  expect(await names()).toEqual(before);
});
it('refuses a close if an intermediate receipt vanished',async()=>{
  const refs=await history(7);
  const file=(await names()).find(p=>p.endsWith(refs[4]));
  await rm(join(home,file));
  const before=await names();
  await expect(call({from:refs[7],set:{fee:8}})).rejects.toThrow(/unavailable/);
  expect(await names()).toEqual(before);
});
it('cannot hide a temporary violation by restoring the closing value',async()=>{
  const refs=await history(2);
  let child=await call({from:refs[2],set:{unit:2},once:{name:'cost',before:12,after:8,reason:'Back to regular paper.'}});
  for(let i=4;i<=8;i++)child=await call({from:child.from,set:{fee:i}});
  const {close}=await call({from:child.from,metacontext:{close:true}});
  expect(close.opening).toEqual(close.closing);
  expect(close.spent.map(x=>x.edit)).toEqual([2,3]);
  const pending=await reopenWork(child.from,'run_experiment_sweep');
  pending.watch.book={closed:0,last:null,notes:{}};
  pending.watch.spent.pop();
  await expect(filePeriod(pending)).rejects.toThrow(/Cannot close/);
});
it('does not load the cold notes to enforce commitments and refuses corrupted explanations',async()=>{
  const from=(await history(16)).at(-1);
  const file=join(home,(await names()).find(p=>p.includes('/reason_')));
  const data=await readFile(file);
  await writeFile(file,Buffer.concat([data,Buffer.from(' ')]));
  const preview=await call({from,preview:{set:{unit:4}}});
  expect(preview.thisEdit.status).toBe('decision needed');
  expect((await call({from,set:{fee:20}})).saved).toBe(true);
  await expect(call({from,...reason})).rejects.toThrow(/unavailable/);
  const {close}=await call({from,metacontext:{close:true}});
  expect(close.period).toBe(2);
  expect(close.previous).toMatch(/^close_/);
});
it('reveals only the requested reason as of that branch and keeps private pointers out of guidance',async()=>{
  const from=(await history(8)).at(-1);
  const later=await call({from,set:{unit:4},once:{name:'cost',before:12,after:16,reason:'Holiday run'}});
  const newer=await call({from:later.from,...reason});
  expect(newer.note).toMatchObject({period:2,edit:1,reason:'Holiday run'});
  expect((await call({from,...reason})).note.reason).toBe(once.reason);
  expect((await call({from:later.from,metacontext:{name:'stock'}})).recorded).toBe(false);
  for(const op of [{read:'guide'},{seek:{target:'total',eq:40}}]){
    const raw=JSON.stringify(await call({from:later.from,...op}));
    expect(raw).not.toMatch(/reason_[a-f0-9]{64}|Holiday run|Linen stock/);
  }
});
