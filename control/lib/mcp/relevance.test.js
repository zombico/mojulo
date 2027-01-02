import {expect,it} from 'vitest';
import {readingFor} from './relevance.js';
const face=(name,description='')=>({face:{name,description,inputSchema:{properties:{}}},pack:'pack_test',
  handler:()=>{throw Error('A reading must not dispatch');}});
const kiln=face('fire_pottery','Select the clay body.');
const book=[{entry:'fire_pottery',id:'porcelain',name:'Porcelain kiln curves',when:'firing bowls',summary:'Check the glaze.'}];
const ask=(text,list=[kiln],cards=book)=>readingFor(text,list,cards,{},()=>{throw Error('No specialist topics');});
it('transfers to a new owner with no special case or topic',async()=>{
 const r=await ask('Which kiln for porcelain bowls?');
 expect(r.tool).toBe('fire_pottery');
 expect(r.more.args.manual.tool).toBe('fire_pottery');
 expect(r.matched).toContain('porcelain');
 expect(r.reading).toBe('Check the glaze.');
});
it('never offers an invisible entry or a negated task',async()=>{
 for(const q of ['Do not fire porcelain','Report only on kiln curves','A song without porcelain bowls','unknown']){
  expect((await ask(q)).tool).toBeUndefined();
 }
 expect(JSON.stringify(await ask('porcelain kiln',[]))).not.toContain('pottery');
});
it('keeps a positive request apart from excluded subject matter',async()=>{
 const r=await ask('Porcelain kiln without glass tempering',[kiln,face('glass_tempering')]);
 expect(r.tool).toBe('fire_pottery');
});
it('declines to choose between equally supported owners',async()=>{
 const r=await ask('Polish copper and polish marble',[face('polish_copper'),face('polish_marble')],[]);
 expect(r.choices).toHaveLength(2);
 expect(r.tool).toBeUndefined();
});
it('rejects empty and oversized requests',async()=>{
 for(const q of [null,{},'   ','z'.repeat(2001)])await expect(ask(q)).rejects.toThrow();
});
it('derives preservation and checks from visible handoffs only',async()=>{
 const item=face('workbench');
 item.extra={handoffs:{firing:{preserve:'Hold glaze',outcome:'Check cracking'}}};
 expect((await ask('firing',[item],[])).tool).toBeUndefined();
 item.face.inputSchema.properties.firing={type:'object'};
 expect(await ask('firing',[item],[])).toMatchObject({field:'firing',keep:'Hold glaze',check:'Check cracking'});
});
it('uses the opening request over incidental labels in later sentences',async()=>{
 const items=[face('create_sketch'),face('create_character')];
 const cards=[{entry:'create_character',when:'screen test of my lead'},
    {entry:'create_sketch',when:'draw a flowchart'}];
 const r=await ask('Draw a flowchart. Two paths lead to Test.',items,cards);
 expect(r.tool).toBe('create_sketch');
});
