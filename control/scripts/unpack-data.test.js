import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { unpackData, asideStamp } from './unpack-data.mjs';

const Database = createRequire(import.meta.url)('better-sqlite3');

// A database with `n` sketches rows, gzipped as pack-data writes it.
let made = 0;
function packed(dir, n) {
  const db = path.join(dir, `src-${made++}.db`);
  const h = new Database(db);
  h.exec('CREATE TABLE sketches (id INTEGER PRIMARY KEY, ref TEXT)');
  for (let i = 0; i < n; i++) h.prepare('INSERT INTO sketches (ref) VALUES (?)').run(`r${i}`);
  h.close();
  const gz = `${db}.gz`;
  fs.writeFileSync(gz, zlib.gzipSync(fs.readFileSync(db)));
  return gz;
}

describe('asideStamp', () => {
  it('stamps to the second, in UTC', () => {
    expect(asideStamp(new Date('2026-12-04T00:46:37.123Z'))).toBe('20261204T004637Z');
  });
});

describe('unpackData', () => {
  it('restores into an empty place, then moves the database it replaces aside; refuses a non-database and a live log', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mojulo-unpack-'));
    try {
      const dbPath = path.join(dir, 'data', 'mojulo-lite.db');
      expect(unpackData({ file: packed(dir, 2), dbPath, Database })).toEqual({ restored: dbPath, rows: { sketches: 2 } });

      const now = new Date('2026-12-04T00:00:00Z');
      const second = unpackData({ file: packed(dir, 3), dbPath, Database, now });
      expect(second.rows.sketches).toBe(3);
      expect(second.moved_aside).toBe(`${dbPath}.before-unpack-20261204T000000Z`);
      const aside = new Database(second.moved_aside, { readonly: true });
      expect(aside.prepare('SELECT count(*) AS c FROM sketches').get().c).toBe(2);
      aside.close();

      const bad = path.join(dir, 'bad.gz');
      fs.writeFileSync(bad, 'not gzip');
      expect(() => unpackData({ file: bad, dbPath, Database })).toThrow(/not a packed database/);
      fs.writeFileSync(bad, zlib.gzipSync(Buffer.from('not sqlite either')));
      expect(() => unpackData({ file: bad, dbPath, Database })).toThrow(/does not hold a mojulo database/);
      expect(fs.existsSync(`${dbPath}.incoming`)).toBe(false);

      fs.writeFileSync(`${dbPath}-wal`, 'in use');
      expect(() => unpackData({ file: packed(dir, 1), dbPath, Database })).toThrow(/write-ahead log in use/);
      expect(unpackData({ file: packed(dir, 1), dbPath, Database, force: true, now: new Date('2026-12-05T00:00:00Z') }).rows.sketches).toBe(1);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
