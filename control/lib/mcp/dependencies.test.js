import {beforeEach,expect,it,vi} from 'vitest';
import {explainDependencies as ask} from './dependencies.js';
import {runWithScope} from '../roles/scope.js';

const registry=vi.hoisted(()=>({items:[]}));
vi.mock('./operating-manual.js',()=>({publicFaculties:()=>registry.items.map(item=>({...item}))}));
const owner=(name='design_game')=>({
  face:{name,inputSchema:{properties:{work:{type:'object'},fire:{type:'object'}}}},
  pack:'pack_example',handler(){throw Error('No dispatch during lookup');},
  extra:{fields:{fire:{properties:{glaze:{guide:{tool:'read_kiln',args:{id:'glaze'}}}}}},
    handoffs:{work:{changes:'move',preserve:'source',outcome:'pixels'},
      'fire.glaze':{preserve:'body',outcome:'colour',inherit:'recipe',limits:{max:5}}}}
});
const painting={intent:'move my saved painting layer'};
const direct={tool:'design_game',field:'fire.glaze'};
beforeEach(()=>{registry.items=[owner(),owner('read_kiln'),owner('run_experiment_sweep')];});

it('compares only current guidance and sends fresh match evidence on a rephrasing',async()=>{
  const full=await ask(painting);
  const {ticket,...rest}=await ask({...painting,carry:true});
  expect(rest).toEqual(full);
  const next=await ask({intent:'shift my saved illustration',since:ticket});
  expect(next).toMatchObject({unchanged:'guidance only',ticket,matched:['illustration','shift']});
  expect(next.guide).toBeUndefined();
  expect(await ask(painting)).toEqual(full);
  const other=await ask({intent:'continue my saved adventure in winter',since:ticket});
  expect(other.relation).toBe('journey');
  expect(other.ticket).not.toBe(ticket);
  expect(other.unchanged).toBeUndefined();
});

it('resolves a new nested handoff, losing reuse when its bounds or notes change',async()=>{
  const first=await ask({...direct,carry:true});
  expect(first).toMatchObject({keep:'body',check:'colour',inherit:'recipe',full:{tool:'read_kiln'}});
  const repeat={...direct,since:first.ticket};
  const item=registry.items[0];
  item.face.inputSchema.properties.work.description='unrelated';
  expect((await ask(repeat)).unchanged).toBe('guidance only');
  item.extra.fields.fire.properties.glaze.maximum=9;
  const changed=await ask(repeat);
  expect(changed.ticket).not.toBe(first.ticket);
  expect(changed.keep).toBe('body');
  item.extra.handoffs['fire.glaze'].preserve='revised';
  expect((await ask({...direct,since:changed.ticket})).keep).toBe('revised');
});

it('never inherits past missing readers, fields, permissions or handoffs',async()=>{
  const {ticket}=await ask({...direct,carry:true});
  for(const drop of [
    ()=>registry.items.splice(1,1),
    ()=>delete registry.items[0].face.inputSchema.properties.fire,
    ()=>delete registry.items[0].extra.fields.fire.properties.glaze,
    ()=>delete registry.items[0].extra,
    ()=>registry.items.shift()
  ]){
    registry.items=[owner(),owner('read_kiln')];
    drop();
    const result=await ask({...direct,since:ticket});
    expect(result.ticket).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/glaze|body|read_kiln/);
  }
});

it('keeps operator notes private across scopes and leaves the registry intact',async()=>{
  const q={tool:'design_game',field:'work'};
  const {ticket}=await ask({...q,carry:true});
  const scoped={...q,since:ticket};
  for(const ctx of [{userSpaceId:'other'},{userRole:'privileged'}])
    expect((await ask(scoped,ctx)).tool).toBeUndefined();
  await runWithScope({spaceId:'other'},async()=>expect((await ask(scoped)).tool).toBeUndefined());
  expect((await ask(scoped)).unchanged).toBe('guidance only');
});

it('never resolves ties through a previous ticket and rejects mixed requests',async()=>{
  const {ticket}=await ask({...painting,carry:true});
  const both=await ask({intent:'move my saved painting layer and compare queue capacity',since:ticket});
  expect(both.choices).toEqual(['model','painting']);
  expect(both.ticket).toBeUndefined();
  for(const q of [null,[],{carry:true},{...painting,carry:false},{...painting,since:'bad'},
    {...painting,since:ticket,carry:true},{...painting,topic:'journey.controls'},
    {...direct,field:[]},{tool:'test'},{field:'work'},{'field,tool':true}])
    await expect(ask(q)).rejects.toThrow();
});
