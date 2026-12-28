#!/usr/bin/env node
/**
 * pack-data.mjs — the studio's work as ONE file, to carry it from one machine to another (a cloud box's session to the
 * operator's laptop: the workshop's `local` path, lib/graph/game/workshop.js). The database is written whole and
 * compact (SQLite's VACUUM INTO: every row, the write-ahead log folded in, nothing half-written), then gzipped. The
 * named worlds use private runtime snapshots embedded only in the copy. The
 * storage folder (uploads, renders a sketch keeps) is not in the database: when it holds anything, it is named, to be
 * copied beside it; so are the sketches with a bound mesh (a model brought in from a file keeps its file there).
 *
 * Usage (from control/, repo-dev sets MOJULO_DATA_DIR; an install: npx mojulo script pack-data):
 *   node scripts/pack-data.mjs [--out <file.db.gz>]
 * Prints { file, bytes, rows, worlds, storage?, bound?, restore }. Stop writers before packing.
 * Restoring is unpack-data.mjs (`npx mojulo script unpack-data <file>`): it checks the file, moves the database it
 * replaces aside and puts this one in its place. For the recipes alone, as text, see recipes.mjs.
 */
import { parseArgs } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { createRequire } from 'node:module';
import { resolveMojuloPaths } from './mojulo-paths.mjs';

import {captureWorlds,listWorlds,worldRoot} from './world-archive.mjs';

const { values } = parseArgs({ options: { out: { type: 'string' } } });
const { dbPath, storageRoot, outcomesDir } = resolveMojuloPaths();
const Database = createRequire(import.meta.url)('better-sqlite3');
const out = values.out ? path.resolve(process.env.MOJULO_INVOKE_CWD || process.cwd(), values.out) : path.join(outcomesDir, 'mojulo-data.db.gz');
if (['','-wal','-shm','-journal'].some(s=>out===path.resolve(dbPath+s)) || out.startsWith(path.resolve(worldRoot(dbPath))+path.sep)) throw Error('Choose a backup outside the live database and world save folders.');
fs.mkdirSync(path.dirname(out), { recursive: true });
const work = fs.mkdtempSync(path.join(path.dirname(out),'.mojulo-pack-'));
const tmp = path.join(work,'control.db');
let sketches, worlds;
try {
  if (fs.existsSync(dbPath)) {
    const db = new Database(dbPath, {readonly:true});
    try { db.prepare('VACUUM INTO ?').run(tmp); }
    finally { db.close(); }
  } else {
    if (!listWorlds(dbPath).length) throw Error('pack-data: no database or named worlds at '+dbPath);
    // A user can import named worlds through the runtime before first dashboard
    // launch. Initialize only the transport copy in that case.
    const {registerMojuloLoader} = await import('./register-loader.mjs');
    await registerMojuloLoader();
    const {getDb,closeDb} = await import('../lib/db/index.js');
    const previous = process.env.SQLITE_PATH;
    try { process.env.SQLITE_PATH=tmp; getDb(); }
    finally { closeDb(); process.env.SQLITE_PATH=previous; }
  }
  const check = new Database(tmp, {fileMustExist:true});
  try {
    sketches = check.prepare('SELECT count(*) AS c FROM sketches').get().c;
    worlds = await captureWorlds(check,dbPath,work,Database);
    if (check.pragma('integrity_check',{simple:true})!=='ok') throw Error('The transport copy failed integrity checks.');
  } finally { check.close(); }
  const packed = path.join(work,'backup.gz');
  await pipeline(fs.createReadStream(tmp), zlib.createGzip({level:9}), fs.createWriteStream(packed,{mode:0o600,flags:'wx'}));
  fs.renameSync(packed,out);
} finally { fs.rmSync(work,{recursive:true,force:true}); }
// (the storage folder: named when it holds anything, to be carried beside the database)
const count = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0) : 0);
const stored = count(storageRoot);
// (the bound meshes: a model brought in from a file, a mesh bound back from Blender, live as files under the outcomes
// folder, `<ref>/mesh-<n>.glb` and its sidecar, never in the database: named, each sketch's folder, to be carried too)
const boundRefs = fs.existsSync(outcomesDir) ? fs.readdirSync(outcomesDir, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.readdirSync(path.join(outcomesDir, e.name)).some((f) => /^mesh-\d+\.glb$/.test(f))).map((e) => e.name).sort() : [];
process.stdout.write(`${JSON.stringify({
  file: out, bytes: fs.statSync(out).size, rows: { sketches }, worlds, private: true,
  ...(stored ? { storage: { dir: storageRoot, files: stored, says: 'copy this folder beside the database too' } } : {}),
  ...(boundRefs.length ? { bound: { dir: outcomesDir, refs: boundRefs, says: 'copy these sketches\' folders (their mesh-<n>.glb and its .json: an imported model\'s file) into the outcomes folder beside the database too' } } : {}),
  restore: 'on the next machine or box: `npx mojulo script unpack-data <this file>` (in a checkout: node scripts/unpack-data.mjs), with no mojulo server running there; the database it replaces is moved aside',
})}\n`);
