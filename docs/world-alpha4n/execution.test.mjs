import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { machine } from '../../control/lib/machine/command.mjs';

const ledger = JSON.parse(readFileSync(new URL('../world-alpha4m/results.json', import.meta.url)));
const run = (...args) => machine(['execution', ...args.map(String)]);

test('replay agrees with the original published ledger', () => {
  for (const row of ledger.slice(1)) {
    const r = run(row.rev);
    assert.equal(r.publishedHead, row.rev);
    assert.equal(r.published, row.changed);
    assert.equal(r.staged, row.changed);
    assert.equal(r.open, row.open);
    assert.equal(r.wrong, row.wrong);
    assert.equal(r.permissionErrors, row.menuErrors + row.pathErrors);
    assert.equal(r.replayDifferences, 0);
    assert.equal(r.hits, row.hits);
    assert.equal(r.evaluated, row.evaluated);
    assert.equal(r.lookups, row.evaluated + row.hits);
    assert.deepEqual(r.active, row.active);
    assert.deepEqual(r.expired, row.expired);
  }
});

test('every operation has a stable command and source', () => {
  let count = 0;
  for (let i = 1; i <= 14; i++) {
    const { events } = run(i);
    assert.deepEqual(events.slice(-3).map(e => e.operation), [i === 14 ? 'rollback' : 'commit', 'replay', 'creator']);
    for (const event of events) {
      const result = run(i, event.step);
      assert.deepEqual(result.event, event);
      assert.ok(event.component && result.source && event.count > 0);
      count++;
    }
    assert.throws(() => run(i, events.length + 1));
  }
  assert.equal(count, 163);
  for (const bad of [0, 15, '1.5', 'no']) assert.throws(() => run(bad));
  assert.throws(() => run(3, 0));
});

test('cached changes, quiet edits and fresh evaluations remain distinct', () => {
  assert.deepEqual(run(), run(3));
  assert.equal(run(3, 8).event.operation, 'compute');
  assert.equal(run(3).evaluated, 80);
  assert.equal(run(10).hits, 80);
  assert.equal(run(10).published, 66);
  assert.equal(run(12).lookups, 0);
  for (const i of [10, 12]) assert.ok(!run(i).events.some(e => ['rank','compute','save'].includes(e.operation)));
});

test('wrong scope publishes faithfully while an aborted edit leaves no changes', () => {
  const narrow = run(13), abort = run(14);
  assert.equal(narrow.publishedHead, 3);
  assert.equal(narrow.replayDifferences, 0);
  assert.equal(narrow.wrong, 30);
  assert.equal(narrow.open, run(3).open + 1);
  assert.equal(abort.publishedHead, 2);
  assert.equal(abort.staged, 66);
  assert.equal(abort.published, 0);
  assert.deepEqual(abort.active, run(2).active);
  assert.ok(!abort.events.some(e => e.operation === 'commit'));
});
