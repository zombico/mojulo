// The tarball carries nothing the repo ignores. `files` in package.json overrides .gitignore, so a
// gitignored tree on the packing machine's disk rides along: a checkout holding the operator-local
// mobile-suit content pack packed all of it, plans included. Packing is a dry run with scripts off;
// a gitignored file is allowed only when `files` names it literally (the prepack outputs: the
// CreationMap twin, LICENSE, NOTICE). The check means most on a checkout that has such trees on disk,
// and CI's clean checkout keeps the list honest.

import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const isCheckout = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { encoding: 'utf8' }).stdout?.trim() === 'true';

describe.skipIf(!isCheckout)('npm package contents', () => {
  it('keeps creative tools and excludes unnamed gitignored files', () => {
    const pack = spawnSync(NPM, ['pack', '--dry-run', '--json', '--ignore-scripts'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    expect(pack.status, pack.stderr).toBe(0);
    const packed = JSON.parse(pack.stdout)[0].files.map((f) => f.path);
    // This dry run skips generated pages. Their exports run in smoke-cold-install.
    expect(packed).toEqual(expect.arrayContaining([
      'scripts/paint-2d.mjs', 'scripts/from-memory/horse.mjs', 'scripts/from-memory/wait.mjs',
      'scripts/from-memory/brush.mjs', 'scripts/from-memory/readings.mjs',
      'scripts/publication.mjs', 'scripts/lorecube-diagrams.mjs', 'scripts/drawn-plate.mjs',
      'scripts/table-rpg.mjs', 'scripts/export-wire-svg.mjs',
      'lib/graph/pixelizer/asset-painter.js', 'lib/graph/scene/studio-looks.js',
      'lib/graph/film/order.js', 'lib/graph/face-acting/sand/player.html',
      'lib/mcp/tools/film-narration.js', 'lib/graph/geocity/museum.js',
    ]));
    const check = spawnSync('git', ['check-ignore', '--stdin'], { input: packed.join('\n'), encoding: 'utf8' });
    const named = new Set(JSON.parse(readFileSync('package.json', 'utf8')).files);
    const ignored = check.stdout.split('\n').filter(Boolean).filter((p) => !named.has(p));
    expect(ignored).toEqual([]);
  });

  it('carries nothing from the mobile-suit tree (its behavior modules are engine: controllable/maneuvers.js, mind.js)', () => {
    const pack = spawnSync(NPM, ['pack', '--dry-run', '--json', '--ignore-scripts'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const suit = JSON.parse(pack.stdout)[0].files.map((f) => f.path).filter((p) => p.startsWith('lib/graph/mobile-suit/'));
    expect(suit).toEqual([]);
  });
});
