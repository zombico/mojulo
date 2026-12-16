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
