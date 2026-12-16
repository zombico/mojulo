import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineGeneratedFamily, masonrySurface, surfaceTexture } from '../../lib/graph/landscape/surface-textures.js';
import { materialInputs } from './material.mjs';
import sharp from 'sharp';

test('stone joints follow the original wall colour layout and seed', async () => {
  defineGeneratedFamily('relief-check', 'stone-brick', {
    stone: [160, 130, 92], mortar: [60, 60, 55], rows: 4, cols: 2, seed: 43, chips: 0.3,
  });
  const m = masonrySurface('relief-check-a');
  assert.equal(m.base, surfaceTexture('relief-check-a'));
  assert.notEqual(m.normal, masonrySurface('relief-check-b').normal);
  const bytes = url => sharp(Buffer.from(url.split(',')[1], 'base64')).raw().toBuffer();
  const orm = await bytes(m.orm);
  const centre = (32 * 256 + 64) * 3;
  assert.ok(orm[0] < orm[centre]);
  assert.ok(orm[1] > orm[centre+1]);
  assert.equal(orm[centre+2], 0);
});

test('flagstone heights repeat exactly and unrelated tiles stay unchanged', () => {
  const s = masonrySurface('flagstone-d');
  assert.equal(s.base, surfaceTexture('flagstone-d'));
  assert.equal(s.height, masonrySurface('flagstone-d').height);
  assert.equal(masonrySurface('steel-strut'), null);
});

test('the material record carries cloth identity separately from dye', () => {
  for (const fabric of ['velvet', 'woven']) {
    const input = { extras: { mojulo: { fabric } }, pbrMetallicRoughness: { metallicFactor: 0 } };
    assert.equal(materialInputs(input).fabric, fabric);
  }
});
