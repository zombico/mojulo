process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
import { it, expect } from 'vitest';
import { dispatchMcpRequest, ensureToolsRegistered } from '@/lib/mcp/server';

it('discovers and binds a seeded effect via the existing motion manual', async()=>{
  await ensureToolsRegistered();
  async function call(vfx) {
    const reply = await dispatchMcpRequest({
      jsonrpc:'2.0', id:1, method:'tools/call',
      params:{name:'get_motion_vocab',arguments:{id:'effect',vfx}},
    }, {mcpSessionId:'motion-vfx-test'});
    expect(reply.result.isError).not.toBe(true);
    return JSON.parse(reply.result.content[0].text);
  }
  const {oem}=await call({oem:{family:'ward'}});
  expect(oem[0].base).toBe('look.ward');
  expect(oem[0].members.find(x=>x.id==='swirl.ward').anchor).toBe('ground');
  const {catalog}=await call({catalog:{name:'ward'}});
  expect(catalog.map(x=>x.route)).toContain('then.status.look');
  const barrier=await call({recipe:'sun-ward',who:'hero'});
  expect(barrier.bindings[1]).toMatchObject({at:.11,then:{status:{look:'ward',for:3.75}}});
  const list=await call({filter:{family:'attack'}});
  expect((await call({})).orchestrations).toContain('look.ice');
  const directed=await call({orchestrate:'look.ice',who:'hero',hold:2});
  expect(directed.bindings.find(b=>b.cue==='shell').then.status).toMatchObject({look:'ice',for:2});
  expect(list.recipes.some(r=>r.id==='azure-helix')).toBe(true);
  const cast=await call({recipe:'azure-helix',who:'hero',to:'foe',event:1});
  expect(cast.bindings[0].then.beam).toMatchObject({who:'hero',to:'foe',is:'braid',visualSeed:expect.any(Number)});
  const ward=await call({swirl:"ward",seed:17,who:"hero"});
  expect(ward.bindings[0].then.puff.swirl.layers).toHaveLength(3);
  const solar=await call({recipe:'solar-invocation',who:'hero',event:1,fineness:.65});
  expect(solar.spectacle).toMatchObject({duration:7,reveal:2.68,then:{puff:{who:'hero',is:'radiance',fineness:.65,solarSeed:expect.any(Number)}}});
},60000);
