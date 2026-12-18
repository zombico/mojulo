import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patternTile } from '../../lib/graph/finishes/patterns.js';
import { packedPlank } from './plank.mjs';

test('only the original opaque repeating floor can drop its embedded map', () => {
  const key = 'finish:wide-plank:#000000:#ffffff';
  const png = Buffer.from(patternTile(key).split(',')[1], 'base64');
  const bin = Buffer.concat([Buffer.alloc(4), png, Buffer.alloc(3)]);
  const gltf = {
    textures: [{ source: 0, sampler: 0 }], samplers: [{}],
    images: [{ mimeType: 'image/png', bufferView: 0 }],
    bufferViews: [{ byteOffset: 4, byteLength: png.length }],
  };
  const tex = { index: 0 };
  const mat = { name: 'floor:skin:' + key, pbrMetallicRoughness: { baseColorTexture: tex } };
  const read = extra => packedPlank(gltf, bin, { ...mat, ...extra });
  assert.deepEqual(read(), [0, 0xffffff]);
  assert.equal(read({ name: 'wall:skin:' + key }), null);
  assert.equal(read({ alphaMode: 'MASK' }), null);
  tex.extensions = { KHR_texture_transform: { rotation: 1 } };
  assert.equal(read(), null);
  delete tex.extensions;
  gltf.samplers[0] = { wrapT: 33071 };
  assert.equal(read(), null);
  gltf.samplers[0] = {};
  bin[8] ^= 1;
  assert.equal(read(), null);
});

import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bakePack } from './pack.mjs';

test('packing the same floor with and without widePlank preserves geometry and material factors', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'mojulo-plank-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const key = 'finish:wide-plank:#cfb894:#b39c78';
  const png = Buffer.from(patternTile(key).split(',')[1], 'base64');
  const points = Buffer.from(new Float32Array([0,0,0, 2,0,0, 0,2,0]).buffer);
  const bin = Buffer.concat([points, png, Buffer.alloc((4 - png.length % 4) % 4)]);
  const json = JSON.stringify({
    asset: { version: '2.0' }, scenes: [{ nodes: [0] }], nodes: [{ children: [1] }, { name: 'floor', mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    accessors: [{ bufferView: 0, componentType: 5126, type: 'VEC3', count: 3, min: [0,0,0], max: [2,2,0] }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: points.length }, { buffer: 0, byteOffset: points.length, byteLength: png.length }],
    images: [{ mimeType: 'image/png', bufferView: 1 }], textures: [{ source: 0 }],
    materials: [{ name: 'floor:skin:' + key, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, roughnessFactor: 0.31 } }],
  });
  const data = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4));
  const words = (...values) => Buffer.from(new Uint32Array(values).buffer);
  writeFileSync(join(dir, 'level.glb'), Buffer.concat([
    words(0x46546c67, 2, 28 + data.length + bin.length, data.length, 0x4e4f534a), data,
    words(bin.length, 0x004e4942), bin,
  ]));
  writeFileSync(join(dir, 'handoff.json'), '{}');
  const read = (name, file) => readFileSync(join(dir, 'packs', name, file));
  const floor = name => JSON.parse(read(name, 'scene.json')).materials[0];
  await bakePack(dir, 'plain', dir);
  await bakePack(dir, 'field', dir, { widePlank: true, roomLight: true });
  assert.equal(floor('plain').tex, 'tex/0.png');
  assert.equal(floor('plain').plank, undefined);
  assert.equal(floor('field').tex, null);
  assert.deepEqual(floor('field').plank, [0xcfb894, 0xb39c78]);
  assert.deepEqual(floor('field').surface, floor('plain').surface);
  assert.deepEqual(read('field', 'scene.bin'), read('plain', 'scene.bin'));
});
