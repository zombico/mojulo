// Run from control with node scripts/figure-cotton/study.mjs [output.html].
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { assemble } from './assemble.mjs';

const dir = import.meta.dirname;
const file = (n) => join(dir, n);

const out = resolve(process.argv[2] || 'Cotton-Study.html');
if (!out.endsWith('.html')) throw Error('Expected an HTML output file');
const tmp = mkdtempSync(join(tmpdir(), 'mojulo-cotton-'));
function run(script, ...args) {
  execFileSync(process.execPath, ['--import', file('register.mjs'), file(script), ...args], {
    stdio: 'inherit',
    env: { ...process.env, COTTON_DIR: tmp },
  });
}
try {
  for (const cast of ['female', 'male']) {
    run('build.mjs', cast);
    run('pack.mjs', cast);
  }
  run('fit.mjs');
  await assemble(tmp, out);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
