import { describe, it, expect } from 'vitest';
import { folkBodies, mintKey } from './bodies.js';
import { folkOfTown } from './folk.js';
import { settingOfGame, QUICK_FIGURES } from '../gameworld/cast-setting.js';
import { UNDERLAYERS } from '../gameworld/hero-looks.js';
import { validateOutfitBuild } from '../outfit/expand.js';
import { headgearOf } from '../headgear/wear.js';
import { ANIME_FACE_DEFS } from '../polygonizer/anime-form.js';

// a lot per procedure: two houses, two counters (one uniform, two keepers), a workshop (its apprentice), the tower (its rank)
const lot = (use, s, band = [2, 3]) => ({ use, route: 'lane', side: 'left', s, band });
const LOTS = [lot('dwelling', 1), lot('shop', 8), lot('dwelling', 15), lot('shop', 22), lot('workshop', 30), lot('tower', 40)];
const KIT = 'isekai-meadow';
const made = (lots = LOTS, kit = KIT, folk = { domicile: 'D of F (P + C2)' }, pool) => {
  const setting = settingOfGame({ seed: 8, style: { kit } });
  const F = folkOfTown({ seed: 8, lots }, { setting, folk });
  return { F, B: folkBodies(F, { kit, setting, ...(pool ? { pool } : {}) }) };
};
const { F, B } = made();
const at = (path) => F.people.find((p) => p.path === path);
const mint = (B, key) => B.mints.find((m) => m.key === key);
const CLOTHES = ['outfit', 'detail', 'adorn', 'gear', 'stylism', 'paint', 'kit', 'palette'];
const face = (spec) => Object.fromEntries(Object.entries(spec).filter(([k]) => !CLOTHES.includes(k)));

describe('folk bodies: who gets one of their own', () => {
  it('gives a service\'s first person their own body and pools everyone else, every person wearing a mint', () => {
    for (const p of B.people) {
      const who = at(p.path);
      expect(p.tier).toBe(!who.parent && who.service ? 'own' : 'pooled');
      expect(mint(B, p.body)).toBeTruthy();
    }
    for (const p of B.people.filter((x) => x.tier === 'own')) expect(p.body).toBe(mintKey(p.path));
    expect(B.mints.length).toBeLessThan(B.people.length);
  });

  it('never lends a body across a sex; past the pool, each wears the body nearest their age, the near ones in turn', () => {
    const AGES = ['child', 'youth', 'adult', 'seasoned', 'elder'], age = (p) => AGES.indexOf(p.sheet.facets.age ?? 'adult');
    const big = made(LOTS, KIT, { domicile: 'D of F (P + C2)', cap: 40 }, 1);
    const who = (path) => big.F.people.find((p) => p.path === path), of = (b) => who(big.B.mints.find((m) => m.key === b).of);
    const pooled = big.B.people.filter((x) => x.tier === 'pooled');
    for (const p of pooled) expect(of(p.body).sheet.facets.pole).toBe(who(p.path).sheet.facets.pole);
    // (with one body a pool, no nearer one: each pool's people wear its one, of their own sex)
    const minted = new Set(big.B.mints.map((m) => m.key));
    for (const p of pooled) expect(minted.has(p.body)).toBe(true);
    // with room for three, a pooled person's body is never further from their age than the pool's nearest
    const three = made(LOTS, KIT, { domicile: 'D of F (P + C2)', cap: 40 }, 3);
    const w3 = (path) => three.F.people.find((p) => p.path === path), of3 = (b) => w3(three.B.mints.find((m) => m.key === b).of);
    const key = (p) => `${p.uniform ?? 'plain'}:${p.sheet.facets.age === 'child' ? 'child' : 'grown'}:${p.sheet.facets.pole}`;
    for (const x of three.B.people.filter((q) => q.tier === 'pooled')) {
      const me = w3(x.path), pool = three.B.mints.filter((m) => m.tier === 'pooled' && key(w3(m.of)) === key(me)).map((m) => w3(m.of));
      expect(Math.abs(age(of3(x.body)) - age(me))).toBe(Math.min(...pool.map((q) => Math.abs(age(q) - age(me)))));
    }
  });

  it('never lends a body across a uniform or from a grown person to a child', () => {
    const stage = (p) => (p.sheet.facets.age === 'child' ? 'child' : 'grown');
    for (const p of B.people.filter((x) => x.tier === 'pooled')) {
      const who = at(p.path), of = at(mint(B, p.body).of);
      expect(of.uniform).toBe(who.uniform);
      expect(stage(of)).toBe(stage(who));
    }
  });

  it('mints at most `pool` people of a pool as themselves', () => {
    const one = made(LOTS, KIT, undefined, 1).B, three = made(LOTS, KIT, undefined, 3).B;
    expect(one.mints.length).toBeLessThan(three.mints.length);
    expect(one.people.map((p) => p.path)).toEqual(three.people.map((p) => p.path));
  });
});

describe('folk bodies: the role\'s uniform, the culture\'s cloth', () => {
  it('dresses a uniform service\'s people in its first person\'s clothes, each on a face of their own', () => {
    const keepers = F.people.filter((p) => p.role === 'keeper').map((p) => mint(B, B.people.find((x) => x.path === p.path).body));
    expect(keepers.length).toBe(2);
    expect(B.uniforms.merchant).toBe(keepers[0].key);
    expect(keepers[1].spec.outfit).toEqual(keepers[0].spec.outfit);
    expect(keepers[1].spec.palette.Top).toBe(keepers[0].spec.palette.Top);
    expect(face(keepers[1].spec)).not.toEqual(face(keepers[0].spec));
  });

  it('leaves a keeper\'s household in its own clothes', () => {
    const keeper = F.people.find((p) => p.role === 'keeper'), partner = F.people.find((p) => p.parent === keeper.path && p.as === 'partner');
    const own = mint(B, B.people.find((x) => x.path === partner.path).body);
    expect(at(own.of).uniform).toBeNull();
  });

  it('arms the watch as the guard for the era', () => {
    const setting = settingOfGame({ seed: 8, style: { kit: KIT } });
    const captain = F.people.find((p) => p.role === 'captain');
    expect(mint(B, mintKey(captain.path)).spec.gear).toEqual(QUICK_FIGURES.guard.era?.[setting.era] ?? QUICK_FIGURES.guard.gear);
  });

  it('dresses the same role in two worlds two ways', () => {
    const other = Object.keys(UNDERLAYERS).find((k) => k !== KIT && UNDERLAYERS[k].style === UNDERLAYERS[KIT].style && JSON.stringify(UNDERLAYERS[k].language) !== JSON.stringify(UNDERLAYERS[KIT].language));
    const there = made(LOTS, other).B, keeper = F.people.find((p) => p.role === 'keeper').path;
    // (the culture the town's: its cloth and its shoes; the cut the role's: the counter's vest over its shirt)
    const here = mint(B, mintKey(keeper)).spec.outfit.language, away = mint(there, mintKey(keeper)).spec.outfit.language;
    for (const [L, kit] of [[here, KIT], [away, other]]) {
      expect(L.top.family).toBe(UNDERLAYERS[kit].language.top.family);
      expect(L.outer).toMatchObject({ sleeve: 'none', open: true });
    }
    expect(away).not.toEqual(here);
  });
});

describe('folk bodies: the wardrobe and the stances (folk/garb.js)', () => {
  it('dresses the roles apart and the townsfolk each by their own dice; each stands one way, every outfit one the outfit door reads', () => {
    const big = made(LOTS, KIT, { domicile: 'D of F (P + C2)', cap: 40 }, 3);
    const who = (path) => big.F.people.find((p) => p.path === path);
    const langs = big.B.mints.map((m) => JSON.stringify(m.spec.outfit.language));
    // (more than one cut in a town: not one outfit repeated)
    expect(new Set(langs).size).toBeGreaterThan(2);
    for (const m of big.B.mints) expect(validateOutfitBuild(m.spec.outfit)).toEqual([]);
    // every grown person holds a stand; a child's is relaxed; how each stands is one of the three
    for (const m of big.B.mints) expect(m.spec.gesture).toBeTruthy();
    for (const m of big.B.mints.filter((x) => who(x.of).sheet.facets.age === 'child')) expect(m.spec.gesture).toEqual(['relaxed']);
    for (const p of big.B.people) expect(['own', 'library', 'crouch']).toContain(p.idle);
    // (the keeper at the counter holds their stand; an elder too)
    for (const p of big.B.people.filter((x) => ['keeper', 'elder'].includes(who(x.path).role) && !who(x.path).as)) expect(p.idle).toBe('own');
  });
});

describe('folk bodies: the fractal', () => {
  it('is the same for the same town, byte for byte, and only grows', () => {
    expect(JSON.stringify(made().B)).toBe(JSON.stringify(B));
    const more = made([...LOTS, lot('dwelling', 50)]).B;
    expect(JSON.stringify(more.people.slice(0, B.people.length))).toBe(JSON.stringify(B.people));
    expect(JSON.stringify(more.mints.slice(0, B.mints.length))).toBe(JSON.stringify(B.mints));
  });
});

describe('folk bodies: one met in every town', () => {
  it('gives them a body of their own, the same face in every town, the town\'s cloth', () => {
    const at = (kit, s0) => {
      const setting = settingOfGame({ seed: 8, style: { kit } });
      const F2 = folkOfTown({ seed: s0, lots: [lot('shop', 1)] }, { setting, gameSeed: 3, folk: { recurring: { joy: { role: 'keeper' } } } });
      return folkBodies(F2, { kit, setting }).mints.find((m) => m.recurring === 'joy');
    };
    const a = at(KIT, 8), b = at(KIT, 21);
    const other = Object.keys(UNDERLAYERS).find((k) => k !== KIT && UNDERLAYERS[k].style === UNDERLAYERS[KIT].style && JSON.stringify(UNDERLAYERS[k].language) !== JSON.stringify(UNDERLAYERS[KIT].language));
    const c = at(other, 8);
    expect(a.tier).toBe('own');
    expect(b.spec).toEqual(a.spec);
    expect(face(c.spec)).toEqual(face(a.spec));
    expect(c.spec.outfit.language.top.family).toBe(UNDERLAYERS[other].language.top.family);
    expect(c.spec.outfit.language).not.toEqual(a.spec.outfit.language);
  });
});


describe('folk bodies: a place\'s wardrobe and each one\'s figure (dress, vary)', () => {
  const setting = settingOfGame({ seed: 8, style: { kit: KIT } });
  const dressed = (opts) => folkBodies(F, { kit: KIT, setting, ...opts });
  it('absent, they add nothing: the bodies as before, byte for byte', () => {
    expect(JSON.stringify(dressed({ dress: null, vary: false }))).toBe(JSON.stringify(B));
  });
  it('a wardrobe cuts everyone\'s clothes its way and colours their layers from its own (a cold country: a closed wool coat on all)', () => {
    const W = dressed({ dress: 'northern' });
    for (const m of W.mints) {
      expect(validateOutfitBuild(m.spec.outfit), m.of).toEqual([]);
      expect(m.spec.outfit.language.outer).toMatchObject({ sleeve: 'long', open: false, cloth: 'wool' });
      expect(m.spec.palette.Outer).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(dressed({ dress: 'northern' })).toEqual(W);
  });
  it('a wardrobe finishes every one at the waist and puts its headwear on: a desert\'s headscarf over no hair, a cold country\'s fur hat', () => {
    const grownOf = (W) => W.mints.filter((m) => at(m.of).sheet.facets.age !== 'child');
    for (const w of ['desert', 'northern']) for (const m of dressed({ dress: w }).mints) expect(m.spec.outfit.pieces.some((P) => P.kind === 'belt' || P.kind === 'sash'), `${w} ${m.of}`).toBe(true);
    const D = dressed({ dress: 'desert' });
    for (const m of D.mints.filter((x) => x.spec.outfit.pieces.some((P) => P.kind === 'cloak'))) {
      expect(m.spec.hair, m.of).toBe('none');
      expect(m.spec.outfit.pieces.find((P) => P.kind === 'cloak').hood).toMatchObject({ worn: 'up' });
    }
    const hats = grownOf(dressed({ dress: 'northern' })).map((m) => m.spec.headgear).filter(Boolean);
    expect(new Set(hats)).toEqual(new Set(['furHat']));
    expect(headgearOf('furHat')).toMatchObject({ family: 'hat', fits: ['tiered'] });
  });
  it('vary: each figure their build\'s and their own, within the tune\'s ranges, and the same on every read', () => {
    const V = dressed({ vary: true }), st = V.mints.map((m) => m.spec.tune.stature);
    expect(new Set(st).size).toBeGreaterThan(1);
    for (const s of st) expect(s >= 0.85 && s <= 1.15).toBe(true);
    // (only the figure and the head move: the clothes as they were)
    const rest = (spec) => ({ ...spec, tune: null, hair: null, face: null, palette: { ...spec.palette, Hair: null } });
    for (const m of V.mints) expect(rest(m.spec)).toEqual(rest(mint(B, m.key).spec));
    // (and the heads are many: their hair styles and their faces differ across the town, each dial within its range)
    expect(new Set(V.mints.map((m) => m.spec.hair[0])).size).toBeGreaterThan(1);
    expect(new Set(V.mints.map((m) => JSON.stringify(m.spec.face))).size).toBe(V.mints.length);
    for (const m of V.mints) for (const [k, x] of Object.entries(m.spec.face)) { const [, , lo, hi] = ANIME_FACE_DEFS.find((d) => d[0] === k); expect(x >= lo && x <= hi, `${m.of} face.${k}`).toBe(true); }
    expect(dressed({ vary: true })).toEqual(V);
  });
});
