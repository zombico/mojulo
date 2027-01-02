import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm,writeFile,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import Database from 'better-sqlite3';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'discovery-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const call=work=>modelWork({work});
const find=find=>call({find});
const root=async()=>join(home,'work-v1',(await readdir(join(home,'work-v1')))[0]);
const index=async()=>join(await root(),'discovery.sqlite');
const model={initial:{fee:2,qty:4,paperCost:0,total:0},next:{paperCost:'qty',total:['*','fee','qty']},steps:4,every:4};
const start={start:{model},observe:['paperCost','total']};
const draw=work=>editionWork({work},{},paintingEdition);

it('combines structural clues, isolates titles, and returns inspection with inherited safeguards',async()=>{
  expect((await find('paper')).status).toBe('no match');
  expect(await readdir(home)).toEqual([]);
  const first=await call({...start,title:' Côte du Nord '});
  const child=await call({from:first.from,set:{fee:3},watch:{keep:['paperCost'],book:true}});
  await call({...start,title:'Sud'});
  expect(await find('CÔTE paper cost paper')).toEqual({...await call({from:child.from}),
    status:'found',saved:false,clues:['côte','paper','cost'],title:'Côte du Nord'});
  expect((await find('paper north')).status).toBe('no match');
  expect((await find('paper sud')).from).not.toBe(child.from);
  await expect(call({from:child.from,set:{qty:6}})).rejects.toThrow(/Protected/);
});
it('preserves both children after replay and cold import, including unlabelled legacy work',async()=>{
  const {from}=await call(start);
  const edit={from,set:{fee:3}};
  const one=await call(edit);
  await call({from,set:{fee:7}});
  await call(start);
  await call(edit);
  for(const cold of [false,true]){
    if(cold)await rm(await index());
    const result=await find('paperCost');
    expect(result).toMatchObject({status:'ambiguous',more:false,saved:false});
    expect(result.choices.map(c=>c.last.fee).sort()).toEqual([3,7]);
    expect(JSON.stringify(result)).not.toContain('work_');
    expect((await call({from})).from).toBe(from);
    expect((await call({from:one.from})).from).toBe(one.from);
  }
});
it('bounds ambiguous choices and never infers authority from a match',async()=>{
  for(let i=0;i<7;i++)await call({...start,title:'Project '+i});
  const result=await find('project');
  expect(result.more).toBe(true);
  expect(result.choices).toHaveLength(5);
  for(const find of ['',{},'?!','x'.repeat(193)])await expect(call({find})).rejects.toThrow();
  for(const extra of [{from:'bad'},{set:{fee:8}},{preview:{}},{metacontext:{}},start])
    await expect(call({find:'Project 1',...extra})).rejects.toThrow(/alone/);
  for(const title of [' ','a\nb',42,'x'.repeat(97)])await expect(call({...start,title})).rejects.toThrow(/title/);
  for(const context of [{userRole:'guest'},{userSpaceId:'other'}])
    await expect(modelWork({work:{find:'Project'}},context)).rejects.toThrow(/operator/);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'elsewhere'));
  expect((await find('Project')).status).toBe('no match');
});
it('verifies the work and its local assets on a single match, scoped to the owner',async()=>{
  const {from}=await call({...start,title:'River'});
  const image=await draw({title:'River',start:{rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers:[
    {id:'glow',marks:[{tool:'fill',color:'#ff2200',points:[[12,12],[32,12],[32,32],[12,32]]}]}
  ]}}}});
  expect((await find('River')).from).toBe(from);
  expect((await draw({find:'River'})).from).toBe(image.from);
  await writeFile(image.path,'invalid');
  await expect(draw({find:'glow'})).rejects.toThrow(/unavailable/);
  await writeFile(join(await root(),from),'{}');
  await expect(find('River')).rejects.toThrow(/unavailable/);
});
it('does not trust incorrect cached terms or follow an index symlink',async()=>{
  const {from}=await call(start);
  const path=await index(),db=new Database(path);
  try{db.prepare('INSERT INTO terms VALUES (?,?)').run('elsewhere',from)}finally{db.close()}
  await expect(find('elsewhere')).rejects.toThrow(/disagrees/);
  await rm(path);
  await symlink(join(await root(),from),path);
  await expect(find('paper')).rejects.toThrow(/ordinary/);
  expect((await call({from})).from).toBe(from);
});
