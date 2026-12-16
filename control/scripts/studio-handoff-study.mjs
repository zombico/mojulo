// node scripts/studio-handoff-study.mjs <timed export directory> <untimed export directory>
// Read only the exported recipes. Replay zone events at the doors, without claiming that a player can walk there.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerMojuloLoader } from './register-loader.mjs';

await registerMojuloLoader();
const { deriveLevelPlayer } = await import('../lib/graph/game/level-synth.js');
const { composeMechanics } = await import('../lib/graph/game/mechanics.js');
const { buildBus } = await import('../lib/graph/worlds/event-bus.js');

function readExport(dir) {
  const read = name => JSON.parse(readFileSync(join(dir, 'recipe', name + '.json'), 'utf8'));
  const game = read('game');
  assert.equal(game.levels.length, 1);
  const ref = game.levels[0].ref;
  assert.match(ref, /^[a-zA-Z0-9_-]+$/);
  const manifest = read(ref);
  const doors = manifest.game.mechanics.filter(m => m.kind === 'deliver');
  assert.equal(new Set(doors.map(d => d.id)).size, 3);
  assert.equal(doors.length, 3);
  return { game, manifest, doors };
}

function trial({ game: { store }, manifest, doors }) {
  const { player, spawn } = deriveLevelPlayer(manifest);
  const { events, on } = composeMechanics(manifest.game.mechanics, { player, spawn, storeSchema: store });
  const outcomes = { ...on, ...manifest.game.on };
  const B = buildBus(), s = B.createBusState(events, events.entities);
  s.vars['held:bag:parcel'] = store.slices.find((x) => x.name === 'bag').init.items.parcel;
  const pump = (list) => {
    B.processEvents(s, list);
    let w = B.watchEvents(s);
    while (w.length) { B.processEvents(s, w); w = B.watchEvents(s); }
  };
  pump([]);
  let prev;
  function visit(i) {
    // Leave the trigger before approaching again, including a repeat at the same house.
    for (const position of [[9999, 9999, 0], doors[i].at]) {
      const z = B.deriveZoneEvents([{ id: player, position }], prev, events.sources);
      prev = z.prev;
      pump(z.events);
    }
  }
  function wait(seconds) {
    for (let i = 0; i < seconds; i++) pump(B.tickTimers(s, 1));
  }
  return { visit, wait, receipts: () => s.vars['held:bag:receipt'],
    end: () => s.log.map(r => outcomes[r.type]?.end).filter(Boolean) };
}

function verify(round, timed) {
  for (const [a, b, c] of ['012', '021', '102', '120', '201', '210']) {
    const t = trial(round);
    t.visit(a);
    t.visit(a);
    assert.equal(t.receipts(), 1);
    t.visit(b);
    assert.equal(t.receipts(), 2);
    assert.deepEqual(t.end(), []);
    t.visit(c);
    assert.equal(t.receipts(), 3);
    assert.deepEqual(t.end(), ['success']);
  }
  const late = trial(round);
  late.visit(0);
  late.wait(119);
  assert.deepEqual(late.end(), []);
  late.wait(1);
  assert.deepEqual(late.end(), timed ? ['fail'] : []);
  if (!timed) {
    late.wait(480);
    late.visit(2);
    late.visit(1);
    assert.deepEqual(late.end(), ['success']);
  }
  return { timed, orders: 6, late: late.end() };
}

const before = readExport(process.argv[2]);
const after = readExport(process.argv[3]);
assert.deepEqual(after.game, before.game, 'game shell, level references and initial inventory');
for (const key of ['level', 'camera', 'entities']) {
  assert.deepEqual(after.manifest[key], before.manifest[key], key);
}
assert.deepEqual(after.doors, before.doors, 'delivery targets and rewards');
assert.ok(before.manifest.game.mechanics.some(m => m.kind === 'clock' && m.dial));
assert.deepEqual(after.manifest.game.mechanics, before.manifest.game.mechanics, 'keep the clock and rules');
assert.match(before.manifest.guide.intro, /18:00/);
assert.doesNotMatch(JSON.stringify(after.manifest.guide), /18:00/);
console.log(JSON.stringify([verify(before, true), verify(after, false)]));
