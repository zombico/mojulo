import { test } from 'node:test';
import assert from 'node:assert/strict';
import { materialInputs } from './material.mjs';

const image = index => 'tex/' + index + '.png';

test('missing factors use glTF defaults without inventing maps', () => {
  assert.deepEqual(materialInputs({}, image), {
    version: 1, metallic: 1, roughness: 1, metallicRoughness: null,
    occlusion: null, occlusionStrength: 1, normalScale: 1, emissiveStrength: 1,
  });
});

test('independent maps and explicit zeros survive', () => {
  const surface = materialInputs({
    pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0, metallicRoughnessTexture: { index: 0 } },
    occlusionTexture: { index: 3, strength: 0 }, normalTexture: { scale: 0 },
    extensions: { KHR_materials_emissive_strength: { emissiveStrength: 4 } },
  }, image);
  assert.deepEqual(surface, {
    version: 1, metallic: 0, roughness: 0, metallicRoughness: 'tex/0.png',
    occlusion: 'tex/3.png', occlusionStrength: 0, normalScale: 0, emissiveStrength: 4,
  });
});

test('a shared packed image stays shared with distinct factors', () => {
  const s = materialInputs({
    pbrMetallicRoughness: { metallicFactor: 0.8, roughnessFactor: 0.23, metallicRoughnessTexture: { index: 1 } },
    occlusionTexture: { index: 1, strength: 0.3 },
  }, image);
  assert.equal(s.occlusion, s.metallicRoughness);
  assert.deepEqual([s.metallic, s.roughness, s.occlusionStrength], [0.8, 0.23, 0.3]);
});
