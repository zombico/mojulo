import { describe, it, expect } from 'vitest';
import { readHeroWardrobe, skinSpec, wearSkins, wornSkin, skinBakes, wardrobeMenu, wearOpening, dressedLater, SKINNED_STEP, skinStepKey } from './hero-wardrobe.js';
import { ARTESIA_WARDROBE } from './artesia.js';
import { validateGameManifest } from '../game/game-manifest.js';
import { MADE_KEY } from './made.js';

// the smallest wardrobe: one outfit from the start, one behind a carried item
const OUTFIT = { type: 'outfit', style: { id: 'designed', dials: { stylize: 0.4 }, language: { top: { family: 'woven', sleeve: 'long', hem: 'hip' }, feet: 'boots' } } };
const W = { plain: { name: 'Plain', looks: { underlayer: OUTFIT } }, fur: { name: 'Fur', unlock: { has: 'shard', slice: 'bag' }, looks: { underlayer: OUTFIT, colour: { palette: { Top: '#112233' } }, headgear: 'furHat' } } };
const err = (m) => new Error(m);

describe('the hero\'s wardrobe: outfits over the hero\'s own body', () => {
  it('reads a wardrobe, and teaches a skin that would change the body or names a gate badly', () => {
    expect(readHeroWardrobe(W, err)).toBe(W);
    expect(readHeroWardrobe(ARTESIA_WARDROBE, err)).toBe(ARTESIA_WARDROBE);
    expect(() => readHeroWardrobe({ x: { name: 'X', looks: { body: { cast: 'male' } } } }, err)).toThrow(/never the body/);
    expect(() => readHeroWardrobe({ x: { name: 'X', unlock: { has: 'a', flag: 'b' }, looks: { underlayer: OUTFIT } } }, err)).toThrow(/one of has, flag or completed/);
    expect(() => readHeroWardrobe({ x: { name: 'X', looks: { headgear: 'tophat9' } } }, err)).toThrow(/not a headgear word/);
  });
  it('a skin keeps the figure\'s body, face, gear and motion, and changes only its clothes, colours, hair and headgear', () => {
    const spec = { cast: 'female', tune: { stature: 1 }, face: { jaw: 0.9 }, hair: { style: 'bob' }, gear: { right: { item: 'sword' } }, motion: { walk: {} }, palette: { Skin: '#f7ead0', Top: '#c83a38' }, outfit: { type: 'outfit', style: 'adventurer' } };
    const S = skinSpec(spec, W.fur);
    const kept = ({ outfit: _o, palette: _p, hair: _h, headgear: _g, ...rest }) => rest;
    expect(kept(S)).toEqual(kept(spec));
    expect(S.outfit).toEqual(OUTFIT);
    expect(S.palette).toEqual({ Skin: '#f7ead0', Top: '#112233' });
    expect(S.headgear).toBe('furHat');
    expect(S.hair).toEqual({ style: 'bob' });
  });
  it('is made for each hero the levels play, and each skin\'s copy keyed beside it', () => {
    expect(['hero-equipped', 'hero-sheathed', 'hero-held-bow', 'hero', 'cast-rhayu'].filter(SKINNED_STEP)).toEqual(['hero-equipped', 'hero-sheathed', 'hero-held-bow']);
    expect(skinStepKey('hero-sheathed', 'fur')).toBe('hero-sheathed-skin-fur');
    // (and a run records it as it records the hero it copies: made.js MADE_KEY, design_game's hero steps)
    for (const k of ['hero-equipped', 'hero-sheathed', 'hero-held-bow']) expect(MADE_KEY.test(skinStepKey(k, 'fur')), k).toBe(true);
  });
  it('lays each skin\'s figures on the level beside the hero\'s, the pilot mapping each of its own to them; nothing else moves', () => {
    const fig = (heroRef) => ({ heroRef, library: 'quaternius-ual', clips: { forward: 'run' } });
    const M = { figures: { hero: fig('r-eq'), 'hero-sheathed': fig('r-sh'), rhayu: fig('r-rhayu') },
      entities: [{ id: 'hero', pilotable: true, body: { type: 'figure-rig', figure: 'hero-sheathed' } }, { id: 'rhayu', body: { type: 'figure-rig', figure: 'rhayu' } }] };
    const refs = { fur: { 'r-eq': 'r-eq-fur', 'r-sh': 'r-sh-fur' } };
    const L = wearSkins(M, refs);
    expect(L.figures['hero~fur']).toEqual({ ...fig('r-eq-fur') });
    expect(L.figures['hero-sheathed~fur']).toEqual({ ...fig('r-sh-fur') });
    expect(L.figures['rhayu~fur']).toBeUndefined();
    expect(L.entities[0].skins).toEqual({ fur: { hero: 'hero~fur', 'hero-sheathed': 'hero-sheathed~fur' } });
    expect(L.entities[1]).toBe(M.entities[1]);
    // (no skins, the level as it was)
    expect(wearSkins(M, {})).toBe(M);
  });
  it('a level is made in the skin worn and carries it alone, under the hero\'s own names; none worn, the hero\'s own and no skin', () => {
    const fig = (heroRef) => ({ heroRef, library: 'quaternius-ual' });
    const M = wearSkins({ figures: { hero: fig('r-eq'), 'hero-sheathed': fig('r-sh') }, entities: [{ id: 'hero', pilotable: true, body: { type: 'figure-rig', figure: 'hero-sheathed' }, rule: { combat: { drawn: 'hero', sheathed: 'hero-sheathed' } } }] },
      { fur: { 'r-eq': 'r-eq-fur', 'r-sh': 'r-sh-fur' }, sea: { 'r-eq': 'r-eq-sea', 'r-sh': 'r-sh-sea' } });
    const fur = wornSkin(M, 'fur');
    expect(fur.figures).toEqual({ hero: fig('r-eq-fur'), 'hero-sheathed': fig('r-sh-fur') });
    expect(fur.entities[0]).toEqual({ id: 'hero', pilotable: true, body: { type: 'figure-rig', figure: 'hero-sheathed' }, rule: { combat: { drawn: 'hero', sheathed: 'hero-sheathed' } } });
    const own = wornSkin(M, null);
    expect(own.figures).toEqual({ hero: fig('r-eq'), 'hero-sheathed': fig('r-sh') });
    expect(wornSkin(M, 'nope').figures).toEqual(own.figures);
    // (an export bakes every skin to its own file, the pilot's map off it, the loader's map beside)
    const B = skinBakes(M);
    expect(Object.keys(B.manifest.figures).sort()).toEqual(Object.keys(M.figures).sort());
    expect(B.manifest.entities[0].skins).toBeUndefined();
    expect(B.alts).toEqual({ fur: { hero: 'hero~fur', 'hero-sheathed': 'hero-sheathed~fur' }, sea: { hero: 'hero~sea', 'hero-sheathed': 'hero-sheathed~sea' } });
    // (a level with no skins: as it is, both ways)
    const plain = { figures: { hero: fig('r') }, entities: [{ id: 'hero', pilotable: true, body: { figure: 'hero' } }] };
    expect(wornSkin(plain, 'fur')).toBe(plain);
    expect(skinBakes(plain)).toEqual({ manifest: plain, alts: null });
  });
  it('an opening outfit is worn from the level\'s start and cast off, with a puff, on its flag; the gate is taught', () => {
    expect(() => readHeroWardrobe({ x: { name: 'X', opening: { level: 'l1' }, looks: { underlayer: OUTFIT } } }, err)).toThrow(/opening is \{ level, until \}/);
    const fig = (heroRef) => ({ heroRef });
    const M = wearSkins({ figures: { hero: fig('r-eq'), 'hero-sheathed': fig('r-sh') }, entities: [{ id: 'hero', pilotable: true, body: { figure: 'hero-sheathed' }, rule: { combat: { drawn: 'hero', sheathed: 'hero-sheathed' } } }] },
      { robe: { 'r-eq': 'r-eq-robe', 'r-sh': 'r-sh-robe' } });
    const O = wearOpening(M, 'robe', 'robe-off'), P = O.entities[0];
    expect(O.figures['hero-sheathed-in-robe']).toEqual(fig('r-sh-robe'));
    expect(P.body.figure).toBe('hero-sheathed-in-robe');
    expect(P.rule.combat).toEqual({ drawn: 'hero-in-robe', sheathed: 'hero-sheathed-in-robe' });
    expect(P.wears).toEqual(['hero', 'hero-sheathed']);
    expect(O.events.reactions).toEqual([
      { on: 'flag:robe-off', do: 'ctrl', op: 'wear', who: 'hero', figures: { 'hero-in-robe': 'hero', 'hero-sheathed-in-robe': 'hero-sheathed' } },
      { on: 'flag:robe-off', do: 'ctrl', op: 'puff', who: 'hero', is: 'smoke' },
      // (carried in already cast off: the hero's own from the start, no puff)
      { on: 'flag-carried:robe-off', do: 'ctrl', op: 'wear', who: 'hero', figures: { 'hero-in-robe': 'hero', 'hero-sheathed-in-robe': 'hero-sheathed' } },
    ]);
    // (the worn skin still carries the hero's own names; a skin the pilot lacks leaves the level as it is)
    expect(wornSkin(O, 'robe').figures['hero-sheathed-in-robe']).toEqual(fig('r-sh-robe'));
    expect(wearOpening(M, 'nope', 'x')).toBe(M);
    // (and as it will be dressed: what is baked for the cloak's figures (a swing) is baked for her own, world-scene.js)
    expect(dressedLater(O.entities, O.events.reactions)).toEqual([{ ...P, body: { figure: 'hero-sheathed' }, rule: { combat: { drawn: 'hero', sheathed: 'hero-sheathed' } } }]);
    expect(dressedLater(M.entities, [])).toEqual([]);
  });
  it('is the shell\'s menu: each skin its id, name and gate, which the game manifest reads as a store gate', () => {
    const menu = wardrobeMenu({ characters: { hero: { wardrobe: W } } });
    expect(menu).toEqual([{ id: 'plain', name: 'Plain' }, { id: 'fur', name: 'Fur', unlock: { has: 'shard', slice: 'bag' } }]);
    expect(wardrobeMenu({ characters: { hero: {} } })).toBeNull();
    const game = (wardrobe) => ({ kind: 'game', title: 't', store: { slices: [{ name: 'bag', kind: 'inventory' }, { name: 'story', kind: 'flags' }] }, levels: [{ ref: 'l1' }], wardrobe });
    const errs = (g) => validateGameManifest(g).errors ?? [];
    expect(errs(game(menu)).filter((e) => /wardrobe/.test(e))).toEqual([]);
    expect(errs(game([{ id: 'x', name: 'X', unlock: { has: 'shard', slice: 'story' } }])).some((e) => /wardrobe\[0\]\.unlock\.slice/.test(e))).toBe(true);
  });
});
