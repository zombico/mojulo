import { it, expect } from 'vitest';
import { effectRequest } from './cues.js';
import { orchestrations } from './orchestration.js';
import { lowerCues } from '../playscape/ui/cues.js';
import { createBusState, processEvents, stepTime } from '../worlds/event-bus.js';

function playback(then, extra = [], fxStyle) {
  const cues = [{id:'spell', when:{on:'go'}, then}, ...extra];
  const state = createBusState(lowerCues({cues}, {fxStyle}));
  return dt => {
    processEvents(state, dt === undefined ? [{type:'go'}] : stepTime(state, dt));
    return (state._ctrlOps || []).splice(0);
  };
}

it.each(orchestrations)('dispatches %s on the simulation clock', orchestrate => {
  const {plan} = effectRequest({orchestrate});
  const score = effectRequest({orchestrate, who:'hero', ...(plan.targeted ? {to:'foe'} : {})});
  const tick = playback(score.then);
  let ops = tick(), at = 0;
  for (const beat of score.bindings) {
    if (beat.at > at) {
      ops.push(...tick(beat.at - at + .000001));
      at = beat.at;
    }
    expect(ops.some(op => op.on === 'vfx:spell:0:' + beat.cue)).toBe(true);
  }
  expect(ops).toHaveLength(score.bindings.length);
});

it('shares impact with the environment, follows Studio rate and re-arms after dispatch', () => {
  const vfx = {orchestrate:'look.ice', who:'hero', attach:{seal:[3,4,1], mist:'foe'},
    links:{mist:{parent:'shell.end', offset:.2}}};
  const score = effectRequest({...vfx, style:{rate:2}});
  const tick = playback({vfx}, [{id:'pool', when:{on:'vfx:spell:0:seal'},
    then:{puff:{at:[3,4,0], is:'splash', shake:.1}}}], {rate:2});
  expect(tick()).toHaveLength(1);
  expect(tick()).toEqual([]);
  expect(tick(score.impact - .01)).toEqual([]);
  expect(tick(.011)).toMatchObject([{is:'freeze',at:[3,4,1]}, {is:'splash',shake:.1}]);
  const shell = score.timing.find(b => b.cue === 'shell');
  expect(tick(10)).toMatchObject([{for:shell.seconds},{is:'vfx-ice-rime'},{who:'foe'}]);
  expect(tick()).toHaveLength(1);
});

it('rejects anchor edits, forward links and static status positions', () => {
  const run = opts => effectRequest({orchestrate:'look.ice', who:'hero', ...opts});
  expect(() => run({links:{seal:{parent:'start',offset:1}}})).toThrow();
  expect(() => run({links:{shell:{parent:'mist',offset:1}}})).toThrow();
  expect(() => run({attach:{shell:[1,2,3]}})).toThrow();
});

it('leaves the parry award on the game event across effect changes and replay', () => {
  function run(orchestrate) {
    const cues = [{id:'award', when:{on:'parry'}, then:{add:'score', by:1}}];
    if (orchestrate) cues.push({id:'flash', when:{on:'parry'},
      then:{vfx:{orchestrate,who:'hero',world:17,event:'parry'}}});
    const state = createBusState(lowerCues({cues}));
    const scores = [];
    for (const type of ['miss','parry','miss','parry']) {
      processEvents(state,[{type}]);
      scores.push(state.vars.score ?? 0);
      processEvents(state,stepTime(state,5));
      scores.push(state.vars.score ?? 0);
    }
    return {scores,ops:state._ctrlOps || []};
  }
  const off = run(), flash = run('moment.sparks'), ice = run('look.ice');
  expect(off.scores).toEqual([0,0,1,1,1,1,2,2]);
  expect(off.ops).toEqual([]);
  expect(flash.ops.length).toBeGreaterThan(0);
  expect(ice.ops.length).toBeGreaterThan(0);
  expect(ice.ops).not.toEqual(flash.ops);
  expect(run('moment.sparks')).toEqual(flash);
  expect(flash.scores).toEqual(off.scores);
  expect(ice.scores).toEqual(off.scores);
});
