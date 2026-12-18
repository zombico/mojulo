process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
import { describe, it, expect } from 'vitest';
import { REALISTIC_BODY_VERSION } from '@/lib/graph/polygonizer/figure-defaults.js';
import { heroMintArgs, heroRemakeOps } from './hero-mint.js';
import { mintSolidHandler } from './mint-solid.js';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { HALDEN_REACH, MEADOWMARK_HERO } from '@/lib/graph/gameworld/index.js';
import { runSteps } from '@/lib/graph/gameworld/runner.js';
import { quickWorld } from '@/lib/graph/gameworld/quick.js';

const OWN_GUARD = { cast: 'male', palette: { Top: '#3a4660' }, gear: { right: { item: 'sword' } } };
import { fingerprint } from '@/lib/graph/gameworld/review.js';

const book = { ...HALDEN_REACH, characters: MEADOWMARK_HERO.characters, equipment: MEADOWMARK_HERO.equipment };
const heroStep = () => runSteps(book, { ref: 'gw' }).find((s) => s.key === 'hero');

describe('the grown fall is the mint\'s default: stamped on the landmark head\'s falling styles, never on a cap or the anime head', () => {
  const stored = async (ref, spec) => { const r = await mintSolidHandler({ kind: 'layered', via: 'hero', ref, spec }); expect(r.ok, JSON.stringify(r).slice(0, 200)).toBe(true); return SketchRepository.getByRef(ref).manifest.hero.hair; };
  it('a long fall, a word or a list, is stored with spine elastica; a cap and a bun are stored as given; a spine named is kept', async () => {
    expect(await stored('gf_long', { cast: 'female', hair: 'long' })).toMatchObject({ style: 'long', spine: { law: 'elastica' } });
    expect(await stored('gf_list', { cast: 'female', hair: ['wavy', { length: 1.1 }] })).toMatchObject({ style: 'wavy', length: 1.1, spine: { law: 'elastica' } });
    expect((await stored('gf_crop', { cast: 'male', hair: 'crop' })).spine).toBeUndefined();
    expect((await stored('gf_bun', { cast: 'female', hair: 'bun' })).spine).toBeUndefined();
    expect((await stored('gf_stiff', { cast: 'female', hair: ['long', { spine: { stiffness: 'stiff' } }] })).spine).toEqual({ law: 'elastica', stiffness: 'stiff' });
  });
  it('the anime head\'s hair is left as given', async () => {
    expect((await stored('gf_anime', { cast: 'female', head: 'anime', hair: 'long' })).spine).toBeUndefined();
  });
});

describe('hero-mint: the one way a run mints or remakes a hero', () => {
  it('the character light reaches the door: the book\'s anime hero is stored with it', async () => {
    const { order } = heroStep();
    expect(order.mint.toon).toEqual({ light: true });
    expect(heroMintArgs(order.mint).spec.toon).toEqual({ light: true });
    expect(heroMintArgs(order.mint).toon).toBeUndefined();
    await mintSolidHandler({ ...heroMintArgs(order.mint), ref: 'hm_anime' });
    expect(SketchRepository.getByRef('hm_anime').manifest.toon).toEqual({ light: true });
  }, 180_000);

  it('a remake keeps the stored walk of a figure with no motion page, and carries the light', () => {
    const walk = { walk: { seconds: 1.1 } };
    const order = { spec: { cast: 'male' }, mint: { kind: 'layered', via: 'hero', spec: { cast: 'male' } }, motion: null };
    const ops = heroRemakeOps(order, { hero: { cast: 'male', motion: walk } });
    expect(ops[0].value.motion).toEqual(walk);
    expect(ops).toHaveLength(1);
    // nothing stored to keep: the calibrated walk, as a mint gives it
    expect(heroRemakeOps(order, null)[0].value.motion.walk).toBeTruthy();
    // a motion page follows: the base is remade as a mint makes it, not from the old motion
    const paged = heroRemakeOps({ ...order, motion: [{ op: 'set', path: '/hero/motion', value: {} }] }, { hero: { cast: 'male', motion: { jog: true } } });
    expect(paged[0].value.motion.jog).toBeUndefined();
    expect(paged[0].value.motion.walk).toBeTruthy();
    // the body: a new figure on the tiered game body, a stored one on the body it was minted on, a named one as named
    expect(heroRemakeOps(order, null)[0].value.form).toBe('tiered');
    expect(heroRemakeOps(order, { hero: { cast: 'male' } })[0].value.form).toBeUndefined();
    expect(heroRemakeOps(order, { hero: { cast: 'male', form: 'tiered' } })[0].value.form).toBe('tiered');
    expect(heroRemakeOps({ ...order, spec: { ...order.spec, form: 'classic' } }, null)[0].value.form).toBe('classic');
    // (the door's finish words in a spec, the bake and the rim, are the row's: set beside the hero, never in its record)
    const fin = heroRemakeOps({ ...order, spec: { ...order.spec, bake: { finish: { Plate: 'metal' } }, rim: [0.7, 0.8, 0.9, 0.5, 2] } }, null);
    expect(fin[0].value).not.toHaveProperty('bake'); expect(fin[0].value).not.toHaveProperty('rim');
    expect(fin).toContainEqual({ op: 'set', path: '/bake', value: { finish: { Plate: 'metal' } } });
    expect(fin).toContainEqual({ op: 'set', path: '/rim', value: [0.7, 0.8, 0.9, 0.5, 2] });
    const lit = heroRemakeOps({ ...order, mint: { ...order.mint, toon: { light: true } } }, null);
    expect(lit[1]).toEqual({ op: 'set', path: '/toon', value: { light: true } });
  });

  it('an order with a light prints anew (a run remakes it once, with its light); one without prints as before', () => {
    const s = heroStep();
    expect(s.print).not.toBe(fingerprint({ spec: s.order.spec, motion: s.order.motion, toon: s.order.mint.toon }));
    // the game's own guard, unlit, prints as before
    const guard = runSteps(quickWorld({ id: 'w', quick: { goal: 'sneak', guard: OWN_GUARD } }), { ref: 'q' }).find((x) => x.key === 'guard');
    expect(guard.order.spec).toEqual(OWN_GUARD);
    expect(guard.print).toBe(fingerprint({ spec: OWN_GUARD, toon: null }));
    // one rolled in an anime game's setting (cast-setting.js) carries the character light, and prints with it
    const rolled = runSteps(quickWorld({ id: 'w', quick: { goal: 'sneak' } }), { ref: 'q' }).find((x) => x.key === 'guard');
    expect(rolled.order.mint.toon).toEqual({ light: true });
    expect(rolled.print).toBe(fingerprint({ spec: rolled.order.spec, light: { light: true } }));
  }, 120_000);
});

describe('figure generation at the hero door', () => {
  for (const [ref,spec] of [
    ['hm_real_current',{cast:'female',form:'realistic',physique:'athletic',face:{seed:7,ethnicity:'east-asian'}}],
    ['hm_anime_fit',{cast:'female',head:'anime'}],
  ]) it('stores the current generation and retains it through a remake '+ref, async () => {
    const result = await mintSolidHandler({kind:'layered',via:'hero',ref,spec});
    expect(result.ok).toBe(true);
    const saved = SketchRepository.getByRef(ref).manifest;
    const expected = spec.head === 'anime' ? {animeNeck:'segmented',animeElbows:'rotor',
      animeShoulders:true,animeWrists:true,animeKnees:true,animePelvis:true} :
      {physique:{from:'athletic',laws:REALISTIC_BODY_VERSION}};
    expect(saved.hero).toMatchObject(expected);
    expect(heroRemakeOps({spec},saved)[0].value).toMatchObject(expected);
  // The full realistic mint took 242s on a busy runner. Keep the anime budget unchanged.
  }, spec.form === 'realistic' ? 360_000 : 240_000);

  it('retains older and partially upgraded bodies unless explicitly changed', () => {
    const spec = {head:'anime',cast:'female',form:'tiered'};
    const old = {hero:{...spec,laws:24,animeKnees:true}};
    const kept = heroRemakeOps({spec},old)[0].value;
    expect(kept.laws).toBe(24);
    expect(kept.animeKnees).toBe(true);
    expect(kept.animePelvis).toBeUndefined();
    const real = {cast:'male',form:'realistic',head:'landmark'};
    const saved = {hero:{...real,physique:{from:'heavyset',laws:77}}};
    expect(heroRemakeOps({spec:real},saved)[0].value.physique).toEqual(saved.hero.physique);
    expect(heroRemakeOps({spec:{...real,physique:'athletic'}},saved)[0].value.physique.laws).toBe(77);
  });
});
