// The realistic face's own relations (`face.relations`, layered.js FACE_RELATIONS): a feature said outright, an offset over
// the face's composed relation, held within its reach; a face without it the face as it was. And a DRESSED realistic hero
// keeps its painted brows (`faceHairPaint`, laws 14), which the dressed recipe, rebuilt from its plan, had left behind.
import { describe, expect, it } from 'vitest';
import { heroRecord, realisticFaceOf, expandLayeredManifest, FACE_RELATIONS } from './layered.js';
import { readDermis } from '@/lib/graph/epidermis/dermal-map';

const FACE = { seed: 1, ethnicity: 'western' };
const hero = (face, extra = {}) => ({ form: 'realistic', cast: 'male', head: 'relational', physique: { from: 'athletic', laws: 21 }, face, ...extra });

describe('a face\'s own relations', () => {
  it('offset the composed ones, each feature it names and no other', () => {
    const plain = realisticFaceOf(hero(FACE)), said = realisticFaceOf(hero({ ...FACE, relations: { nasalIndex: -0.1, masseter: 0.3 } }));
    expect(said.relations.nasalIndex).toBeCloseTo(plain.relations.nasalIndex - 0.1, 9);
    expect(said.relations.masseter).toBeCloseTo((plain.relations.masseter ?? 0) + 0.3, 9);
    for (const k of Object.keys(plain.relations)) if (!['nasalIndex', 'masseter'].includes(k)) expect(said.relations[k], k).toBe(plain.relations[k]);
  });

  it('are refused past their reach, or for a relation a face does not say', () => {
    expect(() => heroRecord(hero({ ...FACE, relations: { nasalIndex: FACE_RELATIONS.nasalIndex * 2 } }))).toThrow(/face\.relations\.nasalIndex/);
    expect(() => heroRecord(hero({ ...FACE, relations: { earTilt: 1 } }))).toThrow(/not one a face says/);
  });
});

describe('the brows\' own colour (dermis `browColour`)', () => {
  it('is read as a hair colour, and refused as anything else', () => {
    expect(readDermis({ from: 'male', browColour: '#3b2717' }).browColour).toBe('#3b2717');
    expect(() => readDermis({ from: 'male', browColour: 'teal-ish' })).toThrow(/browColour/);
  });
});

describe('a dressed realistic hero', () => {
  it('keeps its painted brows', () => {
    const m = expandLayeredManifest({ kind: 'layered', hero: heroRecord(hero(FACE, { outfit: { type: 'outfit', style: 'casual' } })) });
    expect(m.recipe.faceHairPaint).toMatchObject({ lashLine: true });
  }, 240_000);
});
