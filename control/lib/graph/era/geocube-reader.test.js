import { expect, it } from 'vitest';
import {
  sceneCubeReader, geocubeEraOf, geocubeRegisterOf, geocubeContrastOf,
  geocubeAirOf, geocubeGlowFinishOf, geocubeCalmOf,
} from './geocube.js';

const queries = [geocubeEraOf, geocubeRegisterOf, geocubeContrastOf,
  geocubeAirOf, geocubeGlowFinishOf, geocubeCalmOf];

it('shares a checked cube only inside one scene and retries invalid documents', () => {
  const readCube = sceneCubeReader();
  const spec = { from: 'limestone-crags', calm: { near: 3 } };
  const first = readCube(spec);
  expect(readCube(spec)).toBe(first);
  for (let i = 0; i < 2; i++) expect(() => readCube('unknown-cube')).toThrow(/not a preset/);
  expect(readCube(spec)).toBe(first);
  expect(readCube({ ...spec })).not.toBe(first);
  spec.calm.near = 5;
  expect(sceneCubeReader()(spec).calm.near).toBe(5);
  expect(first.calm.near).toBe(3);
});

it('preserves independent style decisions across domains and scene forms', () => {
  for (const m of [
    { kind: 'geocube', cube: 'limestone-crags', domain: 'cove-dusk' },
    { kind: 'stage', geocube: 'limestone-crags', domain: 'temple-hall' },
    { kind: 'city', paint: { geocube: 'gothic-night' } },
    { kind: 'map', level: { grid: {}, geocube: { from: 'limestone-crags', calm: true } } },
    { kind: 'stage' },
  ]) {
    const readCube = sceneCubeReader();
    for (const query of queries) expect(query(m, { readCube })).toEqual(query(m));
  }
});
