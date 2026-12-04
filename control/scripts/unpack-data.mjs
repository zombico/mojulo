#!/usr/bin/env node
/**
 * unpack-data.mjs — the reverse of pack-data.mjs: a packed studio (`mojulo-data.db.gz`) becomes this machine's
 * database, so work made in one box (a cloud session, a sandbox) carries on in the next, or on the operator's laptop.
 *
 * Usage (from control/, repo-dev sets MOJULO_DATA_DIR; an install: npx mojulo script unpack-data):
 *   node scripts/unpack-data.mjs <file.db.gz> [--force]
 * Prints one JSON line: { restored, rows: { sketches }, moved_aside? }.
 *
 * The file is unzipped beside the database and checked (SQLite's integrity check, a sketches table) before anything is
 * touched. The database it replaces, if any, is moved aside with its write-ahead log, never deleted. A non-empty
 * write-ahead log means a server may have it open: that refuses unless --force (stop the server first). Migrations run
 * on the next open, so a database packed by an older version restores as it is.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { resolveMojuloPaths } from './mojulo-paths.mjs';

const SIDE = ['-wal', '-shm'];

/** A stamp for the moved-aside file, from a Date. Pure. */
export function asideStamp(now) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
}

/**
 * Restore `file` (gzipped SQLite) as `dbPath`. Returns the summary, or throws with what to do. `Database` is
 * better-sqlite3's constructor; `now` stamps the moved-aside copy.
 */
export function unpackData({ file, dbPath, force = false, now = new Date(), Database }) {
  if (!file || !fs.existsSync(file)) throw new Error(`no packed data at ${file}`);
  const wal = `${dbPath}-wal`;
  if (!force && fs.existsSync(wal) && fs.statSync(wal).size > 0) {
    throw new Error(`${dbPath} has a write-ahead log in use: a mojulo server may have it open. Stop it, then run again (or --force)`);
  }
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const incoming = `${dbPath}.incoming`;
  fs.rmSync(incoming, { force: true });
  try {
    fs.writeFileSync(incoming, zlib.gunzipSync(fs.readFileSync(file)));
  } catch (err) {
    fs.rmSync(incoming, { force: true });
    throw new Error(`${file} is not a packed database (gzip): ${err.message}`);
  }
  let sketches;
  try {
    const check = new Database(incoming, { readonly: true });
    try {
      const ok = check.pragma('integrity_check', { simple: true });
      if (ok !== 'ok') throw new Error(`the copy failed its integrity check (${ok})`);
      sketches = check.prepare('SELECT count(*) AS c FROM sketches').get().c;
    } finally {
      check.close();
    }
  } catch (err) {
    fs.rmSync(incoming, { force: true });
    throw new Error(`${file} does not hold a mojulo database: ${err.message}`);
  }
  let movedAside = null;
  if (fs.existsSync(dbPath)) {
    movedAside = `${dbPath}.before-unpack-${asideStamp(now)}`;
    fs.renameSync(dbPath, movedAside);
    for (const s of SIDE) if (fs.existsSync(dbPath + s)) fs.renameSync(dbPath + s, movedAside + s);
  } else {
    for (const s of SIDE) fs.rmSync(dbPath + s, { force: true });
  }
  fs.renameSync(incoming, dbPath);
  return { restored: dbPath, rows: { sketches }, ...(movedAside ? { moved_aside: movedAside } : {}) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { values, positionals } = parseArgs({ options: { force: { type: 'boolean', default: false } }, allowPositionals: true });
  const { dbPath } = resolveMojuloPaths();
  const file = positionals[0] && path.resolve(process.env.MOJULO_INVOKE_CWD || process.cwd(), positionals[0]);
  if (!file) {
    process.stderr.write('Usage: unpack-data <file.db.gz> [--force]\n');
    process.exit(2);
  }
  try {
    const Database = createRequire(import.meta.url)('better-sqlite3');
    process.stdout.write(`${JSON.stringify(unpackData({ file, dbPath, force: values.force, Database }))}\n`);
  } catch (err) {
    process.stderr.write(`unpack-data: ${err.message}\n`);
    process.exit(1);
  }
}
