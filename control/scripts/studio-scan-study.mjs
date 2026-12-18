// Study 33. Read only the pinned export's JSON, never execute its scripts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { recover } from './studio-smart-clone-study.mjs';
import { buildBus } from '../lib/graph/worlds/event-bus.js';

const root = process.argv[2];
const { ref, scans } = recover(root).levels[0];
assert.deepEqual(scans.map(s => [s.task, s.seconds, s.gauge]), [['t8',10,10], ['t9',10,10], ['t12',10,10]]);
const original = JSON.parse(readFileSync(join(root, 'recipe', ref + '.json')));
const page = readFileSync(join(root, 'levels', ref + '.html'), 'utf8');
const packed = JSON.parse(page.match(/^const EVENTS = (.+);$/m)[1]);
const bus = buildBus();

function replay(index, seconds, guard, delay, interrupt) {
  const level = structuredClone(original), events = structuredClone(packed);
  const tasks = level.game.mechanics[0].tasks;
  const lines = level.comms.lines;
  if (seconds === 6) {
    tasks[7].seconds = level.camera.scanTimes[7] = 6;
    lines['l1-hold'].text = lines['l1-hold'].text.replace('ten seconds', 'six seconds');
    events.watches.find(w => w.when.var === '__obj_held7').when.gte = 6;
    events.hud.find(h => h.id === 'obj-scan-7').max = 6;
  }
  assert.ok(lines['l1-hold'].text.includes(seconds === 6 ? 'six seconds' : 'ten seconds'));
  assert.deepEqual(tasks.slice(8), original.game.mechanics[0].tasks.slice(8));
  if (guard) {
    for (const id of ['l1-wait1', 'l1-wait2']) {
      const emit = events.sequences.find(s => s.id === 'script:' + id).steps.at(-1);
      const type = emit.type;
      emit.type = 'due:' + id;
      events.reactions.push({ on: emit.type, if: { var: '__obj', eq: 7 }, do: 'emit', type });
    }
  }
  const task = tasks[index], state = bus.createBusState(events, []);
  assert.equal(events.hud.find(h => h.id === 'obj-scan-' + index).max, task.seconds);
  assert.equal(level.camera.scanTimes[index], task.seconds);
  state.vars.__obj = index;
  function pump(list) {
    for (let n = 0; n < 32; n++) {
      bus.processEvents(state, list);
      list = bus.watchEvents(state);
      if (!list.length) return;
    }
    assert.fail('watchers did not settle');
  }
  pump([{ type: '__obj:begin:' + index }]);
  let prev;
  const hints = [], finds = [];
  for (let t = 1; t <= 30; t++) {
    const inside = t > delay && !(interrupt && t > 3 && t <= 8);
    const z = bus.deriveZoneEvents([{ id: 'player', position: inside ? task.at : [9999,9999,0] }], prev, events.sources);
    prev = z.prev;
    pump(z.events);
    pump(bus.tickTimers(state, 1));
    pump(bus.stepTime(state, 1));
    for (const e of state.log.splice(0)) {
      if (['comms:l1-wait1', 'comms:l1-wait2'].includes(e.type)) hints.push(t);
      if (e.type === 'objective:found:' + task.id) finds.push(t);
    }
  }
  const finish = delay + task.seconds + (interrupt ? 5 : 0);
  assert.deepEqual(finds, [finish]);
  assert.equal(state.vars.__obj, index + 1);
  assert.deepEqual(hints, index === 7 ? [6,12].filter(t => !guard || t < finish) : []);
  console.log(seconds, guard, task.id, delay, interrupt, finds, hints);
}
for (const [seconds, guard] of [[10,false],[6,false],[6,true]]) {
  for (const index of [7,8,11]) {
    for (const [delay, interrupt] of [[0,false],[0,true],[14,false]]) replay(index, seconds, guard, delay, interrupt);
  }
}
