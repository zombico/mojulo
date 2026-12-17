import { describe, expect, it } from 'vitest';
import { patternTile } from '../finishes/patterns.js';
import { emitThreeWorld } from './scene-three.js';

const key = 'finish:wide-plank:#cfb894:#b39c78';
const tile = patternTile(key);
const floor = {
  corners: [[0, 0, 0], [9, 0, 0], [9, 9, 0], [0, 9, 0]],
  uv: [[0, 0], [1, 0], [1, 1], [0, 1]],
  group: 'floor:skin', fill: '#ece2da', texture: key, textureLit: true,
};
const payload = { faces: [floor], textures: Object.freeze({ [key]: tile }) };
const live = { widePlank: true };

describe('WebGL wide-plank field', () => {
  it('replaces only the canonical floor tile while preserving the source payload', () => {
    const other = 'finish:straight-plank:#ebccad:#b39c78';
    const source = { ...payload, textures: Object.freeze({ ...payload.textures, [other]: patternTile(other) }),
      faces: [floor, { ...floor, group: 'elsewhere', texture: other }] };
    const page = emitThreeWorld({ ...source, surfaceFields: live });
    expect(page).toContain('function __livePlank(');
    expect(page).toContain('diffuseColor.rgb *= plank(vUv)');
    expect(page).toContain('"plank":[[');
    expect(page).not.toContain(tile);
    expect(page).toContain(source.textures[other]);
    const original = emitThreeWorld(source);
    expect(original).toContain(tile);
    expect(original).not.toContain('__livePlank');
    expect(emitThreeWorld({ ...source, surfaceFields: { widePlank: false } })).toBe(original);
  });

  it.each([
    { textures: { [key]: 'custom-image' } },
    { faces: [{ ...floor, textureLit: false }] },
    { faces: [floor, { ...floor, group: 'other' }] },
    { cutouts: [key] },
    { textures: {} },
  ])('falls back byte-for-byte when the tile cannot safely change', (change) => {
    const source = { ...payload, ...change };
    expect(emitThreeWorld({ ...source, surfaceFields: live })).toBe(emitThreeWorld(source));
  });
});
