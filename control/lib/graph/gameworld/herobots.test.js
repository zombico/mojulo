// The herobots (gameworld/herobots.js): the side scroller's playable heroes. The concepts: each is the herobot body in
// the toy suit under the hero robot's helm, its face window open, the hero door taking it; Galaxy Boy wears the cannon,
// Zero Boy none but a saber in his right hand and a ponytail out of his helm, in his own colours; the same hero, the same
// spec.
import { describe, it, expect } from 'vitest';
import { HEROBOTS, herobotSpec, herobotGalaxy, FULL_POWER, GALAXY_TINTS, GALAXY_GEAR, GALAXY_SUIT } from './herobots.js';
import { ANIME_STYLES } from '../polygonizer/anime-styles.js';
import { heroRecord } from '@/lib/mcp/tools/layered.js';

describe('the herobots', () => {
  it('each the herobot body in the toy suit under the helm, its face open; the hero door takes it', () => {
    for (const id of Object.keys(HEROBOTS)) {
      const S = herobotSpec(id);
      expect(S).toMatchObject({ proportions: 'herobot', adorn: { type: 'armor', style: 'herobot' } });
      expect(S.adorn.with[0].signature.window).toBeDefined();
      expect(() => heroRecord(S)).not.toThrow();
      expect(herobotSpec(id)).toEqual(S);
    }
  });
  it('Galaxy Boy the cannon; Zero Boy a saber in his right hand, a ponytail, his own colours', () => {
    const G = herobotSpec('galaxy-boy'), Z = herobotSpec('zero-boy');
    expect(G.adorn.language.cannon).toBe('R');
    expect(G.adorn.language.brief).toBe('none');
    expect(G.gear).toBeUndefined();
    expect(Z.adorn.language).toBeUndefined();
    expect(Z.gear.right).toMatchObject({ item: 'sword', style: 'saber' });
    expect(Z.adorn.with[0].signature.ponytail).toMatchObject({ group: 'Hair' });
    expect(Z.palette.Armor).not.toBe(G.palette.Armor);
    expect(Z.palette.Hair).toBe(HEROBOTS['zero-boy'].palette.Hair);
  });
  it('Astro Girl her brother\'s colours and saber on her own figure: the female cast, her own line over the kept body, twin tails, fins, a bodice and bare hips', () => {
    const A = herobotSpec('astro-girl'), Z = herobotSpec('zero-boy'), H = HEROBOTS['astro-girl'];
    expect(A.palette).toEqual(Z.palette);
    expect(A.gear).toEqual(Z.gear);
    expect(H.variant).toBe(HEROBOTS['zero-boy'].variant);
    expect(A.cast).toBe('female');
    expect(Z.cast).toBeUndefined();
    // (her own ratios over the cast's undone: the cast's, hers and the spec's multiply to hers)
    for (const [k, v] of Object.entries(ANIME_STYLES[H.animeStyle].female.tune)) expect(A.tune[k] * v).toBeCloseTo(H.tune[k] ?? 1, 3);
    expect(A.sculpt).toEqual(H.sculpt);
    const sig = A.adorn.with[0].signature;
    expect(sig.ponytail.twin).toBeGreaterThan(0);
    expect(sig.horns).toBeDefined();
    expect(A.adorn.language).toEqual({ brief: 'none', chest: 'bodice', orbit: 'comet', collar: 'none' });
    expect(Z.adorn.with[0].signature.horns).toBeUndefined();
  });
  it('a cast\'s face on the hero\'s own body: its face words over the cast\'s, its body tune undone (its height kept)', () => {
    const id = Object.keys(HEROBOTS).find((k) => HEROBOTS[k].keepBody), S = herobotSpec(id), H = HEROBOTS[id];
    expect(S.animeStyle).toBe(H.animeStyle);
    expect(S.face).toEqual(H.face);
    // (each of the cast's body ratios undone: the two multiply to 1)
    for (const [k, v] of Object.entries(ANIME_STYLES[H.animeStyle].male.tune)) expect(S.tune[k] * v).toBeCloseTo(1, 3);
    const plain = Object.keys(HEROBOTS).find((k) => !HEROBOTS[k].animeStyle);
    if (plain) expect(herobotSpec(plain).tune).toBeUndefined();
  });
  it('a hero\'s own suit dials reach its armour (Galaxy Boy\'s plain suit, read at a close-up); one with none takes the style\'s', () => {
    const withDials = Object.keys(HEROBOTS).find((k) => HEROBOTS[k].dials), without = Object.keys(HEROBOTS).find((k) => !HEROBOTS[k].dials);
    expect(herobotSpec(withDials).adorn.dials).toEqual(HEROBOTS[withDials].dials);
    if (without) expect(herobotSpec(without).adorn.dials).toBeUndefined();
    // (the rims lighter than the suit, the suit lighter than the armour: three tones, light at the edges)
    const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.2126 + ((n >> 8) & 255) * 0.7152 + (n & 255) * 0.0722) / 255; };
    for (const k of Object.keys(HEROBOTS)) { const P = HEROBOTS[k].palette; expect(lum(P.Cuff)).toBeGreaterThan(lum(P.Top)); expect(lum(P.Top)).toBeGreaterThan(lum(P.Armor)); }
  });
});

describe('Galaxy Gear on a herobot', () => {
  it('worn, its pieces named in the suit and the Galaxy colour in the palette; not worn, neither', () => {
    const plain = herobotSpec('galaxy-boy'), worn = herobotSpec('galaxy-boy', { gear: ['boots'] });
    expect(plain.palette.Galaxy).toBeUndefined();
    expect(plain.adorn.language.gear).toBeUndefined();
    expect(worn.adorn.language.gear).toEqual(['boots']);
    expect(worn.palette.Galaxy).toMatch(/^#/);
    expect({ ...worn, palette: plain.palette, adorn: { ...worn.adorn, language: plain.adorn.language } }).toEqual(plain);
  });
});

describe('the head\'s Galaxy Gear', () => {
  const helm = (spec) => spec.adorn.with[0];
  it('keeps the clear flight window and extends rear pods on head upgrade', () => {
    const plain = herobotSpec('galaxy-boy'), worn = herobotSpec('galaxy-boy', { gear: ['head'] }), H0 = helm(plain), H1 = helm(worn);
    expect(H0.signature.flight.powered).toBe(false);
    expect(H1.signature.flight.powered).toBe(true);
    expect(H1.group).toBe('Galaxy'); expect(H1.signature.group).toBe('Galaxy');
    expect(H1.signature.window).toEqual(H0.signature.window);
    expect(H1.signature.window.v).toBeUndefined();
    expect(H1.signature.gem).toBeUndefined();
    const base=helm(herobotSpec('astro-girl')).signature;
    const powered=helm(herobotSpec('astro-girl',{full:true})).signature;
    expect(base.gem.shape).toBe('diamond');
    expect(powered.window.v).toEqual(base.window.v);
    expect(powered.horns.len).toBeGreaterThan(base.horns.len);
    expect(powered.crest).toBeUndefined();
    expect(helm(herobotSpec('zero-boy')).signature.flight).toBeUndefined();
    // (the head is the helm's, not the suit's: the suit wears no gear for it)
    expect(worn.adorn.language.gear).toBeUndefined();
    expect(worn.palette.Galaxy).toMatch(/^#/);
  });
  it('the gear is a list of its parts; any other word is refused', () => {
    expect(GALAXY_GEAR).toEqual(['boots', 'buster', 'chest', 'head']);
    expect(() => herobotSpec('galaxy-boy', { gear: ['cape'] })).toThrow(/gear/);
  });
});

describe('Galaxy Boy in full gear', () => {
  it('all four parts worn, his suit in the gear\'s plum violet, his gem his own; a part short, his green', () => {
    const full = herobotSpec('galaxy-boy', { gear: [...GALAXY_GEAR] }), most = herobotSpec('galaxy-boy', { gear: GALAXY_GEAR.slice(0, 3) });
    expect(full.palette).toMatchObject(GALAXY_SUIT);
    expect(full.palette.Gem).toBe(HEROBOTS['galaxy-boy'].palette.Gem);
    expect(most.palette.Armor).toBe(HEROBOTS['galaxy-boy'].palette.Armor);
    expect(most.palette.Top).toBe(HEROBOTS['galaxy-boy'].palette.Top);
  });
});

describe('full power', () => {
  it('Astro Girl full: her gear whole, stockings rose, her galaxy red; the plain hero untouched, and no full form refused', () => {
    const plain = herobotSpec('astro-girl'), full = herobotSpec('astro-girl', { full: true });
    expect(full.adorn.language.gear).toEqual(FULL_POWER['astro-girl'].gear.filter((g) => g !== 'head'));   // (the head's is the helm's)
    expect(full.adorn.with[0].group).toBe('Galaxy');
    expect(full.palette.Bottom).toBe(FULL_POWER['astro-girl'].palette.Bottom);
    expect(plain.palette.Bottom).not.toBe(full.palette.Bottom);
    const T = herobotGalaxy('astro-girl', { full: true });
    expect(T).toBe(GALAXY_TINTS.rose);
    expect(T.nebula[0]).toBeGreaterThan(T.nebula[2]);   // (red over blue: the red galaxy)
    expect(herobotGalaxy('astro-girl')).toBeNull();
    expect(herobotGalaxy('galaxy-boy', { full: true })).toBeNull();   // (his is the page's own night)
    const other = Object.keys(HEROBOTS).find((k) => !FULL_POWER[k]);
    if (other) expect(() => herobotSpec(other, { full: true })).toThrow(/full power/);
  });
});
