// resolveMojuloPaths seeds every data-path env var the lib reads from ONE home.
// The outcomes and exports dirs were missing (grok-headless-affordances P3):
// their lib fallbacks are cwd-relative and every bin chdirs, so export_model
// wrote into the installed package directory.

import { mkdtempSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { resolveMojuloPaths } from './mojulo-paths.mjs';

const KEYS = [
  'MOJULO_HOME', 'MOJULO_DATA_DIR', 'MOJULO_MODELS_DIR', 'SQLITE_PATH', 'ARTIFACTS_DIR',
  'STORAGE_ROOT', 'MOJULO_OUTCOMES_DIR', 'MOJULO_EXPORTS_DIR', 'MOJULO_SCENE_PNG_DIR',
  'MOJULO_TURNTABLE_DIR', 'MOJULO_CHROMIUM_DIR', 'MOJULO_FFMPEG_DIR', 'MOJULO_FACE_RIG_DIR',
];

function withCleanEnv(fn) {
  const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  for (const k of KEYS) delete process.env[k];
  try {
    return fn();
  } finally {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
}

describe('resolveMojuloPaths', () => {
  it('seeds the outcomes and exports dirs under MOJULO_DATA_DIR beside the db and storage', () => {
    withCleanEnv(() => {
      const home = mkdtempSync(path.join(os.tmpdir(), 'mojulo-paths-'));
      process.env.MOJULO_HOME = home;
      const r = resolveMojuloPaths();
      const data = path.join(home, 'data');
      expect(r.dataDir).toBe(data);
      expect(process.env.SQLITE_PATH).toBe(path.join(data, 'mojulo-lite.db'));
      expect(process.env.MOJULO_OUTCOMES_DIR).toBe(path.join(data, 'outcomes'));
      expect(process.env.MOJULO_EXPORTS_DIR).toBe(path.join(data, 'exports'));
      expect(r.outcomesDir).toBe(process.env.MOJULO_OUTCOMES_DIR);
      expect(r.exportsDir).toBe(process.env.MOJULO_EXPORTS_DIR);
      expect(existsSync(path.join(data, 'storage'))).toBe(true);
    });
  });

  // The browser/ffmpeg caches, the baked-image caches and the figure specs used to
  // default to <cwd>/data/*, which under npx is the _npx cache: a new version
  // re-downloaded Chrome and lost pending specs. Everything now lands under the home.
  it('seeds every lazily written store under MOJULO_HOME', () => {
    withCleanEnv(() => {
      const home = mkdtempSync(path.join(os.tmpdir(), 'mojulo-paths-'));
      process.env.MOJULO_HOME = home;
      const r = resolveMojuloPaths();
      const data = path.join(home, 'data');
      expect(process.env.MOJULO_SCENE_PNG_DIR).toBe(path.join(data, 'scene-png'));
      expect(process.env.MOJULO_TURNTABLE_DIR).toBe(path.join(data, 'turntable'));
      expect(process.env.MOJULO_CHROMIUM_DIR).toBe(path.join(home, 'chromium'));
      expect(process.env.MOJULO_FFMPEG_DIR).toBe(path.join(home, 'ffmpeg'));
      expect(process.env.MOJULO_FACE_RIG_DIR).toBe(path.join(home, 'cache', 'face-rig'));
      for (const dir of [r.scenePngDir, r.turntableDir, r.chromiumDir, r.ffmpegDir, r.faceRigDir]) {
        expect(dir.startsWith(home + path.sep)).toBe(true);
      }
    });
  });

  it('anchors relative data and database paths before a launcher changes directory', () => {
    withCleanEnv(() => {
      const home = mkdtempSync(path.join(os.tmpdir(), 'mojulo-paths-'));
      process.env.MOJULO_HOME = path.relative(process.cwd(), home);
      process.env.MOJULO_DATA_DIR = path.relative(process.cwd(), path.join(home, 'custom'));
      process.env.SQLITE_PATH = path.relative(process.cwd(), path.join(home, 'studio.db'));
      const paths = resolveMojuloPaths();
      expect(paths.home).toBe(home);
      expect(paths.dataDir).toBe(path.join(home, 'custom'));
      expect(paths.dbPath).toBe(path.join(home, 'studio.db'));
      process.env.SQLITE_PATH = ':memory:';
      expect(resolveMojuloPaths().dbPath).toBe(':memory:');
    });
  });

  it('never overrides an explicit MOJULO_OUTCOMES_DIR / MOJULO_EXPORTS_DIR', () => {
    withCleanEnv(() => {
      const home = mkdtempSync(path.join(os.tmpdir(), 'mojulo-paths-'));
      process.env.MOJULO_HOME = home;
      process.env.MOJULO_OUTCOMES_DIR = '/elsewhere/outcomes';
      process.env.MOJULO_EXPORTS_DIR = '/elsewhere/exports';
      const r = resolveMojuloPaths();
      expect(r.outcomesDir).toBe('/elsewhere/outcomes');
      expect(r.exportsDir).toBe('/elsewhere/exports');
    });
  });
});
