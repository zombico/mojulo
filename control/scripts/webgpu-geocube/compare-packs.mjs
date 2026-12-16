// Compare the served pack directories from the original and material bakers.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const [before, after] = process.argv.slice(2);
if (!after) throw Error('usage: node compare-packs.mjs <old pack directory> <new pack directory>');
const scene = dir => JSON.parse(readFileSync(join(dir, 'scene.json'), 'utf8'));
const original = scene(before), current = scene(after);
const digest = (dir, file) => createHash('sha256').update(readFileSync(join(dir, file))).digest('hex');
let versioned = 0;
for (const material of current.materials) {
  const { surface } = material;
  if (!surface) continue; // Generated understory materials have no glTF input.
  assert.equal(surface.version, 1);
  for (const map of [surface.occlusion, surface.metallicRoughness]) {
    if (map) assert.ok(readFileSync(join(after, map)).length, map);
  }
  versioned++;
  delete material.surface;
}
assert.ok(versioned > 0);
assert.deepEqual(current, original);
const files = readdirSync(before, { recursive: true, withFileTypes: true });
for (const entry of files) {
  if (!entry.isFile() || entry.name === 'scene.json') continue;
  const file = join(entry.parentPath, entry.name);
  const key = relative(before, file);
  assert.equal(digest(after, key), digest(before, key), key);
}
console.log({ versioned, draws: current.draws.length, geometry: digest(after, 'scene.bin') });
