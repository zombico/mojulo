import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import {mkdtemp,rm,writeFile,readFile,unlink,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {editionWork} from './edition-work.mjs';
import {workPage} from './work-store.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';

let home;
beforeEach(async()=>{
 home=await mkdtemp(join(tmpdir(),'edition-test-'));
 vi.stubEnv('MOJULO_HOME',home);
 vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{
 vi.unstubAllEnvs();
 await rm(home,{recursive:true,force:true});
});
const start={rehearse:{study:'painting',painting:{w:128,h:96,finish:0,layers:[
 {id:'glow',marks:[{tool:'fill',color:'#ff2200',points:[[12,12],[32,12],[32,32],[12,32]]}]}
]}}};
const run=(work,creator=paintingEdition)=>editionWork({work},{},creator);
const move={layer:'glow',by:[45,0]};
it('moves a named layer without losing the source and recovers the complete receipt without rendering',async()=>{
 const a=await run({start}),original=await readFile(a.path);
 const b=await run({from:a.from,move});
 expect(b.evidence).toMatchObject({parent:a.from,otherRecipeFieldsUnchanged:true,outsideCrops:0});
 expect(b.evidence.changedPixels).toBeGreaterThan(0);
 expect(await readFile(a.path)).toEqual(original);
 expect(b.path).not.toBe(a.path);
 const never=vi.fn();
 expect((await run({from:a.from},never)).path).toBe(a.path);
 let page={work:{from:b.from,read:'full'}},json='';
 while(page){
  const p=await run(page.work,never);json+=p.json;page=p.next;
 }
 expect(JSON.parse(json).recipe.rehearse.painting.layers[0].offset).toEqual(move.by);
 expect(never).not.toHaveBeenCalled();
});
it('rejects untrusted path inputs, unknown layers, mixed operations, unsupported instruments and caller scopes',async()=>{
 const {from}=await run({start});
 for(const w of [{from:'../art'},{from:'work_'+'0'.repeat(64)},{from,move,play:['W1']},
  {from,move:{...move,layer:'no'}},{from,move:{...move,by:[1.3,1]}},{from,season:'winter'},
  {from,read:'recipe',offset:-1},{start:{ref:'old',...start}},{start:{work:{from}}}])
  await expect(run(w)).rejects.toThrow();
 for(const ctx of [{userRole:'privileged'},{userSpaceId:'other'}])
  await expect(editionWork({work:{from}},ctx,paintingEdition)).rejects.toThrow(/operator/);
 await expect(editionWork({work:{from},run:true},{},paintingEdition)).rejects.toThrow();
 vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'elsewhere'));
 await expect(run({from})).rejects.toThrow(/unavailable/);
});
it('refuses changed or linked source files before executing a revision',async()=>{
 const a=await run({start});
 const create=vi.fn(),original=await readFile(a.recipeFile);
 await writeFile(a.recipeFile,'{}');
 await expect(run({from:a.from,move},create)).rejects.toThrow(/changed/);
 await writeFile(join(home,'copy'),original);
 await unlink(a.recipeFile);
 await symlink(join(home,'copy'),a.recipeFile);
 await expect(run({from:a.from,move},create)).rejects.toThrow(/changed/);
 expect(create).not.toHaveBeenCalled();
});
it('reassembles quote-heavy and Unicode pages within the delivery cap',()=>{
 const data={from:'example',result:{recipe:{label:'🌊"'.repeat(8500)}}};
 let json='',input={offset:0};
 while(input){
   const page=workPage(data,'recipe',input.offset);
   expect(JSON.stringify(page).length).toBeLessThan(10000);
   json+=page.json;input=page.next?.work;
 }
 expect(JSON.parse(json)).toEqual(data.result.recipe);
});
it('adopts an ordinary edition without rewriting it and refuses a modified source',async()=>{
 const r=await paintingEdition(start);
 const adopt=r.url.split('/')[2];
 const a=await run({adopt});
 expect(a.path).toBe(r.path);
 expect((await run({from:a.from,move})).evidence.outsideCrops).toBe(0);
 await writeFile(r.path,'edited');
 await expect(run({adopt})).rejects.toThrow(/verify/);
 expect(await readFile(r.path,'utf8')).toBe('edited');
 await expect(run({adopt:'../../'+adopt})).rejects.toThrow();
});
it('uses verified layer limits and never renders while reading instructions',async()=>{
 const {from}=await run({start});
 const create=vi.fn();
 const guide=await run({from,read:'guide'},create);
 expect(guide.changes).toEqual((await run({from,read:'changes'},create)).changes);
 expect(guide.recover).toContain('since:TICKET');
 expect(await run(guide.example.work,create)).toMatchObject({form:'final'});
 await expect(run({from,read:'guide',move},create)).rejects.toThrow();
 await expect(editionWork({work:{from,read:'guide'}},{userRole:'viewer'},create)).rejects.toThrow();
 expect(guide.example.work.from).toBe(from);
 await writeFile((await run({from},create)).path,'changed');
 await expect(run({from,read:'guide'},create)).rejects.toThrow();
 expect(create).not.toHaveBeenCalled();
});
