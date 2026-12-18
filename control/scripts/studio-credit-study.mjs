// Study 33. Exercise the compiled bus independently of travel and rendering.
import assert from 'node:assert/strict';
import world from './fixtures/studio-round.json' with { type: 'json' };
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
const { runSteps } = await import('../lib/graph/gameworld/runner.js');
const { deriveLevelPlayer } = await import('../lib/graph/game/level-synth.js');
const { composeMechanics } = await import('../lib/graph/game/mechanics.js');
const { buildBus } = await import('../lib/graph/worlds/event-bus.js');

function play(order, adapter) {
  const book = structuredClone(world);
  book.intent.cube = { soul: { seats: 'two', frame: 'follow-all', contest: 'co-op' } };
  const steps = runSteps(book, { ref: 'sk_post' });
  const { manifest } = steps.find(s => s.key === 'level-harbor-0').order;
  const { store } = steps.find(s => s.key === 'game').order;
  const { player, spawn } = deriveLevelPlayer(manifest);
  const seats = manifest.seats.bodies;
  assert.equal(seats.length, 1);
  const { events, on } = composeMechanics(manifest.game.mechanics, { player, spawn, seats, storeSchema: store });
  const outcomes = { ...on, ...manifest.game.on };
  const bus = buildBus(), state = bus.createBusState(events, events.entities);
  state.vars['held:bag:parcel'] = store.slices.find(x => x.name === 'bag').init.items.parcel;
  const doors = events.sources.filter(s => s.zone?.startsWith('deliver-'));
  assert.equal(doors.length, 3);
  let prev;
  function pump(list) {
    bus.processEvents(state, list);
    for (let n = 0; n < 30; n++) {
      const more = bus.watchEvents(state);
      if (!more.length) return;
      bus.processEvents(state, more);
    }
    assert.fail('watchers did not settle');
  }
  pump([]);
  function visit(who, position) {
    const id = [player, seats[0], 'bystander'][who - 1];
    const z = bus.deriveZoneEvents([{ id: adapter && id === seats[0] ? player : id, position }], prev, doors);
    prev = z.prev;
    pump(z.events);
  }
  doors.forEach(({ at }, i) => {
    visit(+order[i], at);
    visit(1, [999, 999, 999]);
    visit(+order[i], at);
  });
  return [state.vars['held:bag:receipt'] ?? 0, state.vars['held:bag:parcel'],
    state.log.filter(r => outcomes[r.type]?.end === 'success').length];
}
for (const adapter of [false, true]) {
  for (const order of ['111', '222', '121', '333']) {
    const result = play(order, adapter);
    console.log(adapter ? 'project' : 'generic', order, result);
    const n = [...order].filter(c => c === '1' || (adapter && c === '2')).length;
    assert.deepEqual(result, [n, 3 - n, Number(n === 3)]);
  }
}
