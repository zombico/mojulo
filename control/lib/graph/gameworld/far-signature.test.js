import { describe, it, expect } from 'vitest';
import { farSignature, farSignatures, FAR_SILHOUETTES } from './far-signature.js';
import { stampMegaworld } from './megaworld.js';
import { gameStages } from './levels.js';
import { GEOCUBE_PRESETS, readGeocube } from '../era/geocube.js';

// A ZONE'S FAR SIGNATURE: what a megaworld's zone looks like from afar, read from its own level, never written by hand.

const zone = (goal) => ({ glyphs: { tile: 24, plan: { size: 3, rows: ['A B'], route: ['A', 'B'], key: { A: { name: 'near' }, B: { name: 'far', ...(goal ? { goal: { use: goal } } : {}) } } } } });
const levels = { town: zone(), woods: zone(), meadows: zone(), citadel: zone('temple'), crypt: { building: { use: 'crypt', kit: 'gothic-stone' } } };
const M = { shape: 'mandala', rings: [['town'], ['woods', 'meadows'], ['citadel']], crossings: [{ from: 'town', to: 'crypt', by: 'ship' }] };
const world = stampMegaworld({ id: 'w', levels, megaworld: M });
// (a trail stage written by hand: the signature reads only its manifest's ground)
const trail = (level, manifest) => ({ level, section: 'trail', manifest: { kind: 'stage', trail: {}, ...manifest } });
// (a cube from the catalog by what it carries, so a new preset needs no new case)
const presetWhere = (ok) => Object.keys(GEOCUBE_PRESETS).find((id) => ok(readGeocube(id)));

describe('a zone\'s far signature', () => {
  it('reads a glyph map zone\'s ground and its goal\'s place; a building zone stands as its landmark in the world\'s look', () => {
    const stages = gameStages(world), F = farSignatures(world, stages);
    expect(Object.keys(F).sort()).toEqual(['citadel', 'crypt', 'meadows', 'town', 'woods']);
    expect(F.woods).toMatchObject({ green: true, silhouette: 'peak', landmark: null, inside: false, water: null, snow: false });
    expect(F.woods.ridge).toBeGreaterThan(0);
    expect(F.woods.trees).toHaveLength(2);
    for (const k of ['rock', 'grass', 'far', 'foliage', 'sky', 'roof']) for (const h of F.woods.look[k]) expect(h).toMatch(/^#[0-9a-f]{6}$/);
    // (the core's goal is a temple: a tower on the horizon)
    expect(F.citadel.landmark).toBe('tower');
    // (a crypt has no ground of its own outdoors: its ruin, in the world's look)
    expect(F.crypt).toMatchObject({ landmark: 'ruin', inside: true });
    const marsWorld = { ...world, style: { geocube: presetWhere((c) => !!c.outside?.dunes) } };
    expect(farSignature(marsWorld, 'crypt', stages)).toMatchObject({ silhouette: 'mesa', inside: true });
    // (pure: the same world, the same signatures; a world without a megaworld, none)
    expect(farSignatures(world, stages)).toEqual(F);
    expect(farSignatures({ id: 'w', levels })).toEqual({});
    expect(farSignature(world, 'nowhere', stages)).toBeNull();
  });

  it('takes its silhouette from its ground, each by the first that holds', () => {
    const sil = (manifest) => farSignature(world, 'woods', [trail('woods', manifest)]);
    // (an airless kit: mesas, bare, no green; a dune world: mesas)
    expect(sil({ kit: 'airless-plain' })).toMatchObject({ silhouette: 'mesa', green: false, snow: false });
    expect(sil({ geocube: presetWhere((c) => !!c.outside?.dunes) }).silhouette).toBe('mesa');
    // (a grove's cube: a deep tree line; an upland's: a massif)
    expect(sil({ geocube: presetWhere((c) => c.biocube === 'grove' || c.biocube === 'forest') }).silhouette).toBe('trees');
    expect(sil({ geocube: presetWhere((c) => c.biocube === 'upland') }).silhouette).toBe('massif');
    // (a coast: the sea to the horizon; snow on a green land)
    const green = presetWhere((c) => c.biocube === 'meadow');
    expect(sil({ geocube: { from: green, outside: { water: { coast: true } } } })).toMatchObject({ silhouette: 'sea', water: 'sea' });
    expect(sil({ geocube: { from: green, snow: true } })).toMatchObject({ silhouette: 'peak', snow: true, green: true });
    expect(sil({ geocube: { from: green, outside: { water: { lake: true } } } })).toMatchObject({ silhouette: 'peak', water: 'lake' });
    for (const s of [sil({ kit: 'isekai-bamboo' }), sil({ kit: 'isekai-meadow' })]) expect(FAR_SILHOUETTES).toContain(s.silhouette);
    expect(sil({ kit: 'isekai-bamboo' }).silhouette).toBe('trees');
    // (each zone in its own colours: two kits, two looks)
    expect(sil({ kit: 'airless-plain' }).look.grass).not.toEqual(sil({ kit: 'isekai-meadow' }).look.grass);
  });
});
