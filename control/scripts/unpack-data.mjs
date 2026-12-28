#!/usr/bin/env node
/**
 * unpack-data.mjs — the reverse of pack-data.mjs: a packed studio (`mojulo-data.db.gz`) becomes this machine's
 * database, so work made in one box (a cloud session, a sandbox) carries on in the next, or on the operator's laptop.
 *
 * Usage (from control/, repo-dev sets MOJULO_DATA_DIR; an install: npx mojulo script unpack-data):
 *   node scripts/unpack-data.mjs <file.db.gz> [--force]
 * Validates private world snapshots in staging before moving the prior control database and world directory aside.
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

import {stageWorlds, worldRoot} from './world-archive.mjs';
const SIDE = ['-wal', '-shm', '-journal'];
const exists = p => fs.lstatSync(p,{throwIfNoEntry:false}) !== undefined;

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
  const root=worldRoot(dbPath);
  const current=fs.lstatSync(root,{throwIfNoEntry:false});
  if (current && !current.isDirectory()) throw Error('Expected a local world directory');
  if (exists(dbPath) && !fs.lstatSync(dbPath).isFile()) throw Error('Expected a local control database');
  const work=fs.mkdtempSync(path.join(path.dirname(dbPath),'.mojulo-restore-'));
  const incoming=path.join(work,'control.db');
  const incomingWorlds=worldRoot(incoming);
  try {
    try {
      fs.writeFileSync(incoming,zlib.gunzipSync(fs.readFileSync(file)),{flag:'wx',mode:0o600});
    } catch (err) { throw Error('Input is not a packed database (gzip): '+err.message); }
    let sketches,worlds;
    try {
      const check=new Database(incoming,{fileMustExist:true});
      try {
        if (check.pragma('integrity_check',{simple:true})!=='ok') throw Error('Failed integrity check');
        sketches=check.prepare('SELECT count(*) AS c FROM sketches').get().c;
        worlds=stageWorlds(check,incomingWorlds,Database);
        if (check.pragma('integrity_check',{simple:true})!=='ok') throw Error('Failed staged integrity check');
      } finally {check.close();}
    } catch(err) { throw Error('Input does not hold a mojulo database and valid worlds: '+err.message); }
    if (worlds===null && current && fs.readdirSync(root).length) throw Error('Legacy backup has no world catalog. Restore it into an empty home.');
    // Validate everything before changing any existing path. Never reuse an
    // aside name, even on two restores in the same second.
    const suffixes=['',...SIDE,'.prime-world'];
    const stamp=dbPath+'.before-unpack-'+asideStamp(now);
    let aside=stamp;
    for(let n=1;suffixes.some(s=>exists(aside+s));n++) aside=stamp+'-'+n;
    const old=suffixes.filter(s=>exists(dbPath+s));
    const moved=[];
    const move=(from,to)=>{fs.renameSync(from,to);moved.push([from,to]);};
    try {
      for(const suffix of old) move(dbPath+suffix,aside+suffix);
      move(incoming,dbPath);
      if(worlds!==null) move(incomingWorlds,root);
    } catch(err) {
      for(const [from,to] of moved.reverse()) fs.renameSync(to,from);
      throw err;
    }
    return {restored:dbPath,rows:{sketches},...(worlds!==null?{worlds}:{}),
      ...(old.includes('')?{moved_aside:aside}:{}),...(old.includes('.prime-world')?{worlds_moved_aside:worldRoot(aside)}:{})};
  } finally { fs.rmSync(work,{recursive:true,force:true}); }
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
