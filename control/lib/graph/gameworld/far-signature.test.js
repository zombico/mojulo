import { describe, it, expect } from 'vitest';
import { farSignature, farSignatures, farLaws, FAR_SILHOUETTES, FAR_RISE } from './far-signature.js';
import { stampMegaworld, readMegaworld } from './megaworld.js';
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

  it('stands as high as its land or its landmark, the higher: what decides whether it is seen from afar', () => {
    const sig = (manifest, level = 'woods') => farSignature(world, level, [trail(level, manifest)]);
    const peak = sig({ kit: 'isekai-meadow' });
    expect(peak.rise).toBe(peak.ridge);
    // (a mesa land lower than its ridge; a wood its canopy; the sea none)
    const mesa = sig({ kit: 'airless-plain' });
    expect(mesa.rise).toBeCloseTo(mesa.ridge * FAR_RISE.mesa, 1);
    const wood = sig({ kit: 'isekai-bamboo' });
    expect(wood.rise).toBe(wood.trees[1]);
    expect(sig({ geocube: { from: presetWhere((c) => c.biocube === 'meadow'), outside: { water: { coast: true } } } }).rise).toBe(0);
    // (a crypt's ruin does not stand over its land's ridge; a keep over a coast does)
    expect(farSignature(world, 'crypt', []).rise).toBe(farSignature(world, 'crypt', []).ridge);
    expect(FAR_RISE.keep).toBeGreaterThan(FAR_RISE.ruin);
  });

  it('takes a far look the megaworld says over what is read, only with why, and says where one restates it', () => {
    const say = (far) => stampMegaworld({ id: 'w', levels, megaworld: { ...M, far } });
    // (the citadel on a mountain its map does not show: a keep standing high, seen from the rings)
    const W = say({ citadel: { landmark: 'keep', rise: 220, why: 'the citadel stands on a mountain the map does not show' } });
    const S = farSignature(W, 'citadel', gameStages(W));
    expect(S).toMatchObject({ landmark: 'keep', rise: 220, said: { sets: ['landmark', 'rise'], why: expect.stringMatching(/mountain/) } });
    expect(S.said.restates).toBeUndefined();
    expect(farLaws(W, gameStages(W))).toEqual([expect.objectContaining({ law: 'far-said', ok: true })]);
    // (seen in another kit's colours; its rise read anew from what it sets when it names none)
    const D = say({ woods: { look: 'airless-plain', silhouette: 'mesa', why: 'a dead land the war left, past the ridge' } }), w = farSignature(D, 'woods', [trail('woods', { kit: 'isekai-meadow' })]);
    expect(w.look.grass).toEqual(farSignature(world, 'woods', [trail('woods', { kit: 'airless-plain' })]).look.grass);
    expect(w.rise).toBeCloseTo(w.ridge * FAR_RISE.mesa, 1);
    // (one that restates what is read is said to: it advises)
    const R = say({ woods: { silhouette: 'peak', why: 'the woods are mountains seen from far' } });
    const law = farLaws(R, [trail('woods', { kit: 'isekai-meadow' })])[0];
    expect(law).toMatchObject({ ok: false });
    expect(law.says).toMatch(/restates.*silhouette/);
    // (refused, by name: no why, a why that says nothing, nothing set, no such zone or kind)
    const bad = (far, re) => expect(() => readMegaworld({ ...M, far }, levels)).toThrow(re);
    bad({ citadel: { landmark: 'keep' } }, /\.why says why/);
    bad({ citadel: { landmark: 'keep', why: 'looks better' } }, /\.why says why/);
    bad({ citadel: { why: 'the citadel stands on a mountain' } }, /changes nothing/);
    bad({ nowhere: { rise: 9, why: 'a place far beyond the rings' } }, /no such zone/);
    bad({ citadel: { silhouette: 'volcano', why: 'the citadel is a volcano here' } }, /\.silhouette is/);
    expect(() => farSignature(say({ woods: { look: 'plaid', why: 'a land of plaid and tartan' } }), 'woods', [])).toThrow(/neither a kit/);
  });
});
