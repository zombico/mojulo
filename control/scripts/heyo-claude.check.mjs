// Offline process boundary test. No Claude credentials or network required.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const cwd = mkdtempSync(join(tmpdir(), 'heyo-check-'));
const script = fileURLToPath(new URL('./heyo-claude.mjs', import.meta.url));
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const run = (...args) => spawnSync(process.execPath, [script, ...args], {
  cwd, encoding: 'utf8', timeout: 10000,
  env: { ...process.env, PATH: cwd + ':' + process.env.PATH, MOJULO_ROLES: 'enabled' },
});
function success(...args) {
  const r = run(...args);
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
try {
  writeFileSync(join(cwd, 'claude'), `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const resume = args.includes('--resume');
const session_id = args[args.indexOf(resume ? '--resume' : '--session-id') + 1];
fs.appendFileSync('calls', JSON.stringify({ session_id, resume, input }) + '\\n');
console.log(JSON.stringify({ type: 'system' }));
console.log(JSON.stringify({ type: 'result', subtype: 'success', session_id,
  result: resume ? 'fixture critique' : 'fixture prompt' }));
`, { mode: 0o700 });
  const { dir, prompt } = success('ask');
  assert.equal(prompt, 'fixture prompt');
  const pic = join(cwd, 'test picture.png');
  writeFileSync(pic, 'invalid');
  assert.match(run('show', dir, pic).stderr, /Expected PNG/);
  writeFileSync(pic, Buffer.from(png, 'base64'));
  const result = success('show', dir, pic);
  assert.equal(result.second.reply, 'fixture critique');
  assert.notEqual(result.first.request_id, result.second.request_id);
  assert.deepEqual(success('show', dir, pic), result);
  const calls = readFileSync(join(dir, 'calls'), 'utf8').trim().split('\n').map(s => JSON.parse(s));
  assert.deepEqual(calls.map(c => c.resume), [false, true]);
  assert.ok(calls.every(c => c.session_id === result.session));
  assert.deepEqual(calls[0].input.message.content, [{ type: 'text', text: 'heyo claude, want me to draw a picture for you?' }]);
  assert.deepEqual(calls[1].input.message.content[1], {
    type: 'image', source: { type: 'base64', media_type: 'image/png', data: png },
  });
  assert.equal(readFileSync(join(dir, result.picture)).toString('base64'), png);
  console.log('PASS: queue, greeting, resume, image, reply, duplicate protection');
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
