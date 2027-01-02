import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'causality-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const call=work=>modelWork({work});
const find=find=>call({find});
const draw=work=>editionWork({work},{},paintingEdition);
const store=async()=>join(home,'work-v1',(await readdir(join(home,'work-v1')))[0]);
const create=(y,initial={a:1})=>call({title:'same',start:{model:{initial:{...initial,y:0},next:{y},steps:4,every:2}},observe:['y']});
const query={set:[1,2],effect:[4,8]};
it('checks actual effects even on structurally connected but dormant paths',async()=>{
  const first=await create(['*','a',4]),second=await create(['min',4,['*','a',4]]);
  expect(first.final).toEqual(second.final);
  expect((await find({settling:true})).status).toBe('ambiguous');
  const dir=await store(),prior=await readdir(dir);
  const hit=await find(query);
  expect(hit).toMatchObject({saved:false,status:'found',from:first.from,candidates:2,tested:2,
    intervention:{set:{a:2}},effect:{name:'y',before:4,after:8,firstStep:1}});
  expect(await find(query)).toEqual(hit);
  expect(await readdir(dir)).toEqual(prior);
  await call({from:first.from,set:{a:3}});
  expect((await find(query)).status).toBe('no match');
  await writeFile(join(dir,second.from),'corrupt');
  await expect(find(query)).rejects.toThrow(/unavailable/);
});
it('withholds the reference when two inputs fit even within one work',async()=>{
  await create(['*',['+','a','b'],2],{a:1,b:1});
  const reply=await find({set:[1,2],effect:[4,6]});
  expect(reply).toMatchObject({matches:1,witnesses:2,status:'ambiguous'});
  expect(JSON.stringify(reply)).not.toContain('work_');
});
it('counts only the response of a different layer and verifies every candidate',async()=>{
  const paint=w=>draw({start:{rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers:
    [w,20].map((width,i)=>({id:'p'+i,marks:[{tool:'fill',color:i?'#004488':'#aabbcc',
      points:[[12,12],[12+width,12],[12+width,32],[12,32]]}]}))}}}});
  const a=await paint(20),b=await paint(10);
  const find={move:[20,0],effect:[0,400]};
  expect(await readFile(a.path)).toEqual(await readFile(b.path));
  expect(await draw({find})).toMatchObject({from:a.from,tested:2,intervention:{move:{layer:'p1',by:[20,0]}}});
  expect(await draw({find:{move:[-22,0],effect:[400,200]}})).toMatchObject({status:'no match'});
  await writeFile(b.path,'changed');
  await expect(draw({find})).rejects.toThrow(/unavailable/);
});
it('guards local scope, syntax, and the read boundary',async()=>{
  for(const q of [ {...query,set:[1,1]}, {...query,effect:[4,4]}, {...query,set:[1,Infinity]},
    {set:[1,2]}, {...query,move:[1,2]}, {...query,once:{}}, {...query,effect:[4,'8']}])
    await expect(find(q)).rejects.toThrow();
  await expect(call({find:query,from:'x'})).rejects.toThrow(/alone/);
  await expect(draw({find:query})).rejects.toThrow();
  await expect(draw({find:{move:[0,0],effect:[0,2]}})).rejects.toThrow();
  await expect(modelWork({work:{find:query}},{userSpaceId:'visitor'})).rejects.toThrow(/operator/);
  await expect(editionWork({work:{find:{move:[2,0],effect:[0,2]}}},{userRole:'guest'})).rejects.toThrow(/operator/);
});
it('never reports a unique match if the search cannot be completed',async()=>{
  for(let i=0;i<9;i++)await create(['*','a',4],{a:i+1});
  const r=await find(query);
  expect(r).toMatchObject({status:'incomplete',saved:false});
  expect(r.from).toBeUndefined();
});
