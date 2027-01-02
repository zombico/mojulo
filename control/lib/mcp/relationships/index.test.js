import { it, expect } from 'vitest';
import { parseRelation, shippedRelations, relationIndex, relatedWork } from './index.js';
import { runWithScope } from '../../roles/scope.js';

const tool = name => ({
  face:{name,inputSchema:{properties:{work:{}}}},pack:'pack_x',
  extra:{handoffs:{work:{changes:'live change',preserve:'live constraint',outcome:'live test'}}},
  handler(){ throw Error('Guidance dispatched a tool'); }
});
const game = tool('design_game');
const model = tool('run_experiment_sweep');
const visible = [game,model];
const journey = 'continue the quest in winter';

it('links shipped docs to live, visible fields and owner checks',()=>{
  const match=relatedWork(journey,visible);
  expect(match).toMatchObject({relation:'journey',tool:'design_game',field:'work',pack:'pack_x',
    inspect:{work:{from:'REFERENCE'}},change:'live change',preserve:'live constraint',verify:'live test'});
  expect(relatedWork('shift pixels of the existing artwork',visible).relation).toBe('painting');
  expect(relatedWork('compare stored simulations',visible).relation).toBe('model');
  for(const goal of ['revise my saved simulation','saved simulation changing only load']){
    const result=relatedWork(goal,visible);
    expect(result.tool).toBe('run_experiment_sweep');
    expect(result.guide).toContain('using:[INPUT]');
  }
  expect(relatedWork('revise a saved model of a ship',visible)).toBeNull();
});
it('does not read operator-only notes in a restricted space or with a reduced contract',()=>{
  for (const ctx of [{userRole:'privileged'},{userSpaceId:'office'}])
    expect(relatedWork(journey,visible,ctx)).toBeNull();
  runWithScope({spaceId:'abc'},()=>expect(relatedWork(journey,visible)).toBeNull());
  for (const list of [[],[model],[{...game,extra:undefined}],[{...game,face:{name:'design_game',inputSchema:{properties:{}}}}]])
    expect(relatedWork(journey,list)).toBeNull();
});
it('defers weak or negative requests and surfaces multiple matches',()=>{
  for (const q of ['saved layer','a new winter adventure','no changes to saved model inputs',
    'retained painting','local model','do not move my existing painting','resume','x'.repeat(2001)])
    expect(relatedWork(q,visible)).toBeNull();
  const both=relatedWork('compare saved model inputs and move existing painting layers',visible);
  expect(both.choices).toEqual(['model','painting']);
  expect(both.tool).toBeUndefined();
});
it('rebuilds the same index and follows a new relation with no code changes',()=>{
  const data={owner:'fire_pottery',field:'work',subject:['kiln'],goal:['glaze'],keep:['body'],check:['temperature']};
  const doc='---\n'+JSON.stringify(data)+'\n---\nCheck firing.';
  const rows=[...shippedRelations(),parseRelation('pottery',doc)];
  const q='saved kiln glaze';
  const found=relatedWork(q,[tool('fire_pottery')],{},relationIndex(rows));
  expect(found.tool).toBe('fire_pottery');
  expect(relatedWork(q,[tool('fire_pottery')],{},relationIndex(rows.reverse()))).toEqual(found);
  for(const bad of ['x',doc.replace('"kiln"','"kiln","kiln"'),doc.replace('"work"','"bogus"'),doc.replace('"goal"','"oops"')])
    expect(()=>parseRelation('bad',bad)).toThrow();
});
it('requires at least one distinctive clue for the matched discipline',()=>{
  for (const q of ['A hit song with a saved bridge','compare my previous model of a ship','move an existing picture'])
    expect(relatedWork(q,visible)).toBeNull();
  expect(relatedWork('compare my saved model inputs',visible)?.relation).toBe('model');
});
