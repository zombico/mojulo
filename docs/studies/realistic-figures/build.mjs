// Restore the archived single-file viewers without a browser build chain.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';

const read = name => readFileSync(new URL(name, import.meta.url));
const renderer = read('renderer-prefix.txt').toString();
const fixtures = gunzipSync(read('fixtures.json.gz')).toString();
const hashes = JSON.parse(read('checksums.json'));
const output = process.argv[2];
if (output) mkdirSync(output, { recursive: true });
for (const [name, expected] of Object.entries(hashes)) {
  const html = read(name + '.in').toString()
    .replace('<!--RENDERER-->', () => renderer)
    .replace('<!--FIXTURES-->', () => fixtures);
  if (createHash('sha256').update(html).digest('hex') !== expected) {
    throw new Error('Checkpoint mismatch in ' + name);
  }
  if (output) writeFileSync(resolve(output, name), html);
  console.log('Verified', name);
}
