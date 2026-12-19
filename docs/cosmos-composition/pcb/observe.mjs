// Execute only in a trusted checkout. Keep observed function hits separate from static edges.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const [src = 'pcb.json', dest = 'observed.json'] = process.argv.slice(2);
const g = JSON.parse(fs.readFileSync(src));
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), g.rev);
assert.equal(execFileSync('git', ['status', '--porcelain', '-uno']).length, 0);
const tests = {
  'Signal Point': ['docs/cosmos-composition/study-00.mjs'],
  GeoCube: g.files.filter((f) => /^control\/scripts\/webgpu-geocube\/[^/]+\.test\.mjs$/.test(f)),
  Sand: ['control/scripts/sand-fit/hair-mass.test.mjs', 'control/scripts/sand-fit/skin-recipe.test.mjs'],
  Outfit: ['control/scripts/figure-cotton/upper-ease.test.mjs'],
};
g.runs = [];
for (const [name, roots] of Object.entries(tests)) {
  assert(roots.length);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mojulo-pcb-'));
  try {
    const stdout = execFileSync(process.execPath, ['--test', '--test-reporter=tap', ...roots], {
      encoding: 'utf8',
      env: { ...process.env, NODE_V8_COVERAGE: dir },
    });
    const pass = Number(stdout.match(/# pass (\d+)/)?.[1]);
    assert(pass > 0);
    const files = {};
    for (const f of fs.readdirSync(dir).sort())
      for (const s of JSON.parse(fs.readFileSync(path.join(dir, f))).result) {
        if (!s.url.startsWith('file:')) continue;
        const i = g.files.indexOf(path.relative('.', fileURLToPath(s.url)).split(path.sep).join('/'));
        if (i < 0) continue;
        const hits = (files[i] ??= new Set());
        for (const fn of s.functions) if (fn.functionName && fn.ranges[0].count > 0) hits.add(fn.functionName);
      }
    const observed = Object.fromEntries(Object.entries(files).map(([i, h]) => [i, [...h].sort()]));
    console.log(name, pass, Object.keys(files).length);
    g.runs.push({ name, roots, pass, observed });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
fs.writeFileSync(dest, JSON.stringify(g));
