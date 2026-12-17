// Node 22+. Exercise the Study 30 projection with isolated, synthetic records.
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { brief } from './studio-metacontext-study.mjs';

const db = new Database(':memory:');
db.exec(`
  CREATE TABLE sketches(ref, kind, manifest_json, workshop_space_id);
  CREATE TABLE gameworld_reqs(world_ref, seq, unit, verdict_json);
  CREATE TABLE gameworld_req_jobs(world_ref, req_seq, n, kind, status, report_json);
  CREATE TABLE gameworld_asks(world_ref, seq, intent);
  CREATE TABLE gameworld_ask_links(world_ref, ask_seq, kind, target, detail_json);
`);
for (const ref of ['bay', 'bay-east']) {
  const book = {id: ref, name: 'The Bay', intent: {why: 'Meet at dusk'}, loop: {session: 2, other: null}};
  db.prepare("INSERT INTO sketches VALUES (?, 'gameworld', ?, NULL)").run(ref, JSON.stringify(book));
  db.prepare("INSERT INTO gameworld_reqs VALUES (?, 1, 'intent', NULL)").run(ref);
  const report = {
    patch: [{op: 'set', path: '/loop', value: {session: 3}}],
    decisions: [{slot: 'loop', value: 3, because: 'Prior reason in '+ref}],
    rev: 1,
  };
  db.prepare("INSERT INTO gameworld_req_jobs VALUES (?,1,1,'author','kept',?)").run(ref, JSON.stringify(report));
  db.prepare('INSERT INTO gameworld_asks VALUES (?,1,?)').run(ref, 'Change in '+ref);
  db.prepare("INSERT INTO gameworld_ask_links VALUES (?,1,'patch','2',?)").run(ref, JSON.stringify({paths:['/loop/session','/music']}));
}
db.exec("INSERT INTO gameworld_ask_links VALUES ('bay-east',1,'req','r1',NULL)");
db.exec("INSERT INTO sketches VALUES ('private','gameworld','{}','other')");
const previous = brief(db, 'bay', '/loop/session');
db.exec(`UPDATE sketches SET manifest_json='{"id":"bay","loop":{"session":3}}' WHERE ref='bay'`);
assert.notEqual(brief(db, 'bay', '/loop/session').fingerprint, previous.fingerprint);
db.exec(`UPDATE sketches SET manifest_json='{"id":"bay","loop":{"other":null,"session":2}}' WHERE ref='bay'`);
assert.equal(brief(db, 'bay', '/loop/session').fingerprint, previous.fingerprint);
db.pragma('query_only = ON');
assert.throws(() => brief(db, 'private', '/loop'), /exact ref/);
const result = brief(db, 'bay', '/loop/session', {id:'bay', loop:{session:3}});
assert.equal(result.comparison.same, false);
assert.equal(result.saved.value, 2);
assert.equal(result.history.length, 1);
assert.equal(result.history[0].jobDecisions[0].value, 3);
assert.deepEqual(result.history[0].linkedAsks, []);
assert.equal(result.history[0].verdictRecorded, false);
assert.deepEqual(result.patches, [{ask:'a1', intent:'Change in bay', rev:2, writes:['/loop/session']}]);
assert.equal(JSON.stringify(result).includes('bay-east'), false);
assert.equal(result.runtime, 'unverified');
const east = brief(db, 'bay-east', '/loop');
assert.deepEqual(east.history[0].linkedAsks, [{id:'a1',intent:'Change in bay-east'}]);
assert.equal(east.patches.length, 1);
assert.deepEqual(brief(db, 'bay', '/loops').history, []);
assert.deepEqual(brief(db, 'bay', '/loop/sess').patches, []);
assert.equal(brief(db, 'bay', '/loop/other', {id:'bay'}).comparison.same, false);
assert.throws(() => brief(db, 'The Bay', '/loop'), /exact ref/);
assert.throws(() => brief(db, 'bay', '/loop', {id:'bay-east'}), /matching/);
assert.throws(() => brief(db, 'bay', 'loop'), /pointer/);
db.close();
console.log('Study 30 checks passed');
