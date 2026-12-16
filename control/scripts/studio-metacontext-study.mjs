// Study 30. Run with a database path, exact world ref, JSON pointer and optional comparison book.
// This reads existing rows only. A job's rationale is historical, even when the two books agree.
import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { tracedJob } from '../lib/graph/gameworld/asks.js';

// Fingerprint the selected JSON value only. Reordering object keys is not a design change.
function fingerprint(field) {
  const json = JSON.stringify(field, (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]]))
      : value);
  return createHash('sha256').update(json).digest('hex');
}

function readAt(root, pointer) {
  if (!pointer.startsWith('/') || /~(?![01])/.test(pointer)) throw Error('Expected a JSON pointer such as /loop/session');
  let value = root;
  for (const token of pointer.slice(1).split('/')) {
    const part = token.replaceAll('~1', '/').replaceAll('~0', '~');
    if (value == null || !Object.hasOwn(value, part)) return { present: false };
    value = value[part];
  }
  return { present: true, value };
}

const overlaps = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');

export function brief(db, ref, pointer, comparison) {
  const row = db.prepare("SELECT manifest_json FROM sketches WHERE ref=? AND kind='gameworld' AND workshop_space_id IS NULL").get(ref);
  if (!row) throw Error('No saved gameworld for this exact ref in this database');
  const book = JSON.parse(row.manifest_json);
  const saved = readAt(book, pointer);
  const result = { ref, pointer, purpose: book.intent?.why ?? null, saved, fingerprint: fingerprint(saved), history: [], runtime: 'unverified' };
  if (comparison !== undefined) {
    const other = comparison?.world ?? comparison;
    if (!book.id || other?.id !== book.id) throw Error('Comparison requires matching book IDs');
    const candidate = readAt(other, pointer);
    result.comparison = { ...candidate, same: isDeepStrictEqual(saved, candidate) };
  }
  // Scope both sides of every join. r1 and j1 can recur in every world.
  const patches = db.prepare(`
    SELECT a.seq, a.intent, l.target, l.detail_json FROM gameworld_ask_links l
    JOIN gameworld_asks a ON a.world_ref=l.world_ref AND a.seq=l.ask_seq
    WHERE l.world_ref=? AND l.kind='patch' ORDER BY l.rowid`).all(ref);
  result.patches = [];
  for (const patch of patches) {
    const paths = JSON.parse(patch.detail_json)?.paths ?? [];
    const writes = paths.filter(path => overlaps(path, pointer));
    if (writes.length) result.patches.push({
      ask: 'a'+patch.seq, intent: patch.intent, rev: Number(patch.target), writes,
    });
  }
  const reports = db.prepare(`
    SELECT j.req_seq, j.n, j.kind, j.status, j.report_json, r.unit, r.verdict_json
    FROM gameworld_req_jobs j JOIN gameworld_reqs r
      ON r.world_ref=j.world_ref AND r.seq=j.req_seq
    WHERE j.world_ref=? AND j.report_json IS NOT NULL
    ORDER BY j.req_seq, j.n`).all(ref);
  const tickets = db.prepare(`
    SELECT DISTINCT a.seq, a.intent FROM gameworld_ask_links l JOIN gameworld_asks a
      ON a.world_ref=l.world_ref AND a.seq=l.ask_seq
    WHERE l.world_ref=? AND l.kind='req' AND l.target=? ORDER BY a.seq`);
  for (const {req_seq, n, kind, status, report_json, unit, verdict_json} of reports) {
    const job = tracedJob({id: 'j'+n, kind, status, report: JSON.parse(report_json)});
    const writes = job.wrote?.filter(path => overlaps(path, pointer));
    if (!writes?.length) continue;
    const req = 'r'+req_seq;
    result.history.push({
      job: req+'.'+job.id, unit, status, rev: job.rev, writes,
      linkedAsks: tickets.all(ref, req).map(a => ({id:'a'+a.seq, intent:a.intent})),
      jobDecisions: job.decisions ?? [], verdictRecorded: verdict_json != null && JSON.parse(verdict_json) != null,
    });
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file, ref, pointer, other] = process.argv.slice(2);
  if (!file || !ref || !pointer) throw Error('Usage: node scripts/studio-metacontext-study.mjs DB REF /path [book.json]');
  const db = new Database(file, {readonly:true, fileMustExist:true});
  try {
    const compare = other ? JSON.parse(readFileSync(other, 'utf8')) : undefined;
    const result = db.transaction(brief)(db, ref, pointer, compare);
    console.error('Local history depends on retaining this SQLite database. A temporary workspace can expire.');
    console.log(JSON.stringify(result));
  } finally {
    db.close();
  }
}
