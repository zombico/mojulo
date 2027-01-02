import {it,expect} from 'vitest';
import {discernIntent} from './intention.js';
import {intentionGuide} from './machine-guide.js';
import {compactWorld} from '../prime-world/compact.mjs';
import {primeWorldHandler} from './tools/prime-world.js';

const available = () => ({schema:{properties:{work:{}}}});
it('links plain noun pairs to available public tools only',()=>{
  for (const [brief, tool] of [
    ['a case for my Raspberry Pi 4','mint_solid'], ['a lake in the hills at sunset','create_sketch'],
    ['make me a kart racer','design_game'], ['design a house','mint_building'],
    ['3d print a phone stand','mint_solid'], ['a tablet holder','mint_solid'],
    ['a forest at dawn','create_sketch'], ['please plan a cottage','mint_building'],
    ['build an arcade racer','design_game'],
  ]) {
    expect(intentionGuide(brief,available),brief).toContain(tool);
    expect(intentionGuide(brief,()=>null)).toContain('unavailable');
  }
  for(const brief of ['a stand','a case','never design a house','no kart racer',
    'a lake at sunset or a tablet holder','design a house and a phone stand','a house at sunset',
    'make it winter then start over','do not make it winter'])
    expect(discernIntent(brief).mode,brief).toBe('clarify');
});
it('checks which original to use before offering journey guidance',()=>{
  const brief='Make it winter. Keep what I have already accomplished.';
  expect(intentionGuide(brief,available)).toMatch(/ambiguous.*\ndesign_game.*\n.*checkpoint/);
  expect(intentionGuide('Make it winter',()=>null)).not.toContain('design_game');
  expect(intentionGuide('Make me a game',available)).toContain('design_game');
});
it('keeps clocks, errors and a full read handle even with oversized observations',()=>{
  const huge='雪'.repeat(5000);
  const r=compactWorld({ref:'duo',tick:3,revision:1,state:{ok:false,reason:'blocked',who:'Ren',
    at:'Quay',local:{data:huge},context:{exits:[huge],nearby:['Iva']}}});
  expect(Buffer.byteLength(JSON.stringify(r))).toBeLessThanOrEqual(1536);
  expect(r).toMatchObject({tick:3,revision:1,state:{reason:'blocked',context:{nearby:['Iva']}},
    full:{op:'inspect',ref:'duo',compact:false}});
  expect(r.state.context).not.toHaveProperty('exits');
});
it('rejects unsupported options by name and protects the operator boundary',async()=>{
  await expect(primeWorldHandler({op:'inspect',compcat:true})).rejects.toThrow(/inspect.*compcat/);
  await expect(primeWorldHandler({op:'act',compact:'yes'})).rejects.toThrow(/compact.*boolean/);
  await expect(primeWorldHandler({op:'edit',compact:true})).rejects.toThrow(/edit.*compact/);
  await expect(primeWorldHandler({op:'list',compact:true},{userSpaceId:'x'})).rejects.toThrow(/local operator/);
});
