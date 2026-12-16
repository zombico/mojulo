import { describe, it, expect } from 'vitest';
import { gait, sprint, resolveMotion, stampMotion, WALK_DEFAULTS, SPRINT_DEFAULTS, WALK_MINT, SPRINT_MINT, WAVE_MINT, EMOTE_MINT } from './figure-posing.js';
import { stampHeroMotion, motionPlan, validateHeroMotion, MOTION_GAITS } from './hero-motion.js';
import { HERO_WALK, HERO_WALK_POLE, HERO_RUN, HERO_RUN_POLE } from './hero-gaits.js';
import { HERO_LAWS_VERSION } from './hero-form.js';
import { stampAuthoredMotion, stampHero, withDefaultWalk, withDefaultForm } from './motion-stamp.js';

const PHASES = Array.from({ length: 12 }, (_, i) => i / 12);
const same = (a, b) => PHASES.every((u) => JSON.stringify(a(u)) === JSON.stringify(b(u)));

describe('stampMotion — a gait stored by value', () => {
  it("writes every dial of the mint table into 'walk' and 'sprint' / 'run'", () => {
    expect(stampMotion('walk')).toEqual({ walk: { ...WALK_MINT } });
    expect(stampMotion('sprint')).toEqual({ sprint: { ...SPRINT_MINT } });
    expect(stampMotion('run')).toEqual({ sprint: { ...SPRINT_MINT } });
  });

  it('keeps what the author set over the mint table, and the rest of the spec', () => {
    const s = stampMotion({ walk: { armSwing: 30 }, perform: { idle: true } });
    expect(s.walk).toEqual({ ...WALK_MINT, armSwing: 30 });
    expect(s.perform).toEqual({ idle: true });
    expect(stampMotion({ gait: { lean: 0.2 } }).gait).toEqual({ ...WALK_MINT, lean: 0.2 });
    expect(stampMotion({ run: { lean: 0.4 } }).run).toEqual({ ...SPRINT_MINT, lean: 0.4 });
  });

  it('stamps the wave and a timed emote, keeping what the author set', () => {
    expect(stampMotion('wave')).toEqual({ wave: { ...WAVE_MINT } });
    expect(stampMotion({ wave: { waves: 4 } }).wave).toEqual({ ...WAVE_MINT, waves: 4 });
    expect(stampMotion('bow')).toEqual({ emote: 'bow', ...EMOTE_MINT.bow });
    expect(stampMotion({ emote: 'bow', intensity: 1.3, seconds: 5 })).toEqual({ emote: 'bow', intensity: 1.3, seconds: 5, beats: EMOTE_MINT.bow.beats });
  });

  it('passes every other motion through untouched', () => {
    const keys = { keyframes: [{}, { kneeL: 20 }] };
    for (const m of ['nod', 'stretch', { emote: 'nod' }, keys, null, undefined]) expect(stampMotion(m)).toBe(m);
  });

  it('a stamped walk renders the mint table; a bare one renders the frozen defaults', () => {
    expect(same(resolveMotion(stampMotion('walk')), gait(WALK_MINT))).toBe(true);
    expect(same(resolveMotion('walk'), gait(WALK_DEFAULTS))).toBe(true);
    expect(same(resolveMotion(stampMotion('sprint')), sprint(SPRINT_MINT))).toBe(true);
    expect(same(resolveMotion('sprint'), sprint(SPRINT_DEFAULTS))).toBe(true);
  });
});

describe('stampHeroMotion — a hero door gait stored by value', () => {
  it('writes the mint table, the gait base, its seconds and tilt under what the creator set', () => {
    const s = stampHeroMotion({ walk: true, jog: { tilt: 12 }, sprint: { armSwing: 60 } });
    expect(s.walk).toEqual({ ...WALK_MINT, ...HERO_WALK, seconds: MOTION_GAITS.walk.seconds, tilt: MOTION_GAITS.walk.tilt });
    expect(s.jog).toEqual({ ...SPRINT_MINT, ...HERO_RUN, ...MOTION_GAITS.jog.base, seconds: MOTION_GAITS.jog.seconds, tilt: 12 });
    expect(s.sprint.swingFoot).toBe(true);
    expect(s.sprint.armSwing).toBe(60);
    expect(s.sprint.hipDrive).toBe(MOTION_GAITS.sprint.base.hipDrive);
  });

  it('leaves jumps and stops as given, and the hero door still takes the result', () => {
    const s = stampHeroMotion({ walk: true, walkStop: true, leap: { seconds: 1 } });
    expect(s.walkStop).toBe(true);
    expect(s.leap).toEqual({ seconds: 1 });
    expect(validateHeroMotion(stampHeroMotion({ walk: true, jog: true, sprint: true }))).toEqual([]);
  });

  it('a stamped gait plans to the mint table', () => {
    const P = motionPlan(stampHeroMotion({ walk: true, jog: true }));
    expect(same(resolveMotion(P.walk.spec), gait({ ...WALK_MINT, ...HERO_WALK }))).toBe(true);
    expect(same(resolveMotion(P.jog.spec), sprint({ ...SPRINT_MINT, ...MOTION_GAITS.jog.base }))).toBe(true);
  });
});

describe('stampAuthoredMotion — what is written, and what an edit leaves alone', () => {
  it('stamps a figure at mint', () => {
    expect(stampAuthoredMotion({ kind: 'figure', motion: 'walk' }).motion).toEqual({ walk: { ...WALK_MINT } });
  });

  it('an edit that leaves the motion as stored keeps its bytes (the same object back)', () => {
    const prev = { kind: 'figure', motion: 'walk', garment: 'tee' };
    const next = { ...prev, garment: 'tank' };
    expect(stampAuthoredMotion(next, prev)).toBe(next);
  });

  it('an edit that gives a figure a new walk stamps it', () => {
    const prev = { kind: 'figure' };
    expect(stampAuthoredMotion({ kind: 'figure', motion: { walk: { lean: 0.1 } } }, prev).motion.walk).toEqual({ ...WALK_MINT, lean: 0.1 });
  });

  it("stamps a world's figures and inline heroes, entry by entry", () => {
    const prev = { kind: 'room', figures: { old: { motion: 'walk' } } };
    const next = { kind: 'room', figures: { old: { motion: 'walk' }, fresh: { motion: 'walk' }, hero: { hero: { motion: { walk: true } } } } };
    const m = stampAuthoredMotion(next, prev);
    expect(m.figures.old).toBe(next.figures.old);
    expect(m.figures.fresh.motion).toEqual({ walk: { ...WALK_MINT } });
    expect(m.figures.hero.hero.motion.walk).toMatchObject({ ...WALK_MINT, ...HERO_WALK });
  });

  it('a hero new to a world is minted as the door mints one; one the world already had is left as stored', () => {
    const prev = { kind: 'room', figures: { kept: { hero: { cast: 'male' } } } };
    const next = { kind: 'room', figures: { kept: { hero: { cast: 'male' } }, fresh: { hero: { cast: 'female', form: 'tiered' } }, own: { hero: { cast: 'male', motion: { walk: false } } } } };
    const m = stampAuthoredMotion(next, prev);
    expect(m.figures.kept).toBe(next.figures.kept);
    expect(m.figures.fresh.hero.motion.walk).toMatchObject({ ...WALK_MINT, ...HERO_WALK });
    expect(m.figures.fresh.hero.laws).toBe(HERO_LAWS_VERSION);
    // (on the game body: the tiered form, unless it names one; the kept hero keeps the classic body it has)
    expect(m.figures.own.hero.form).toBe('tiered'); expect(m.figures.kept.hero.form).toBeUndefined();
    expect(m.figures.own.hero.motion.walk).toBe(false);
    expect(m.figures.own.hero.laws).toBe(HERO_LAWS_VERSION);   // a structured-core hero reads the shoulder line (laws 2)
  });

  it("stamps a layered hero's motion, and leaves a hero without one alone", () => {
    const m = stampAuthoredMotion({ kind: 'layered', hero: { cast: 'female', motion: { sprint: true } } });
    expect(m.hero.motion.sprint).toMatchObject(MOTION_GAITS.sprint.base);
    const bare = { cast: 'male' };
    expect(stampHero(bare)).toBe(bare);
  });
});

describe('withDefaultWalk — a new hero walks with the calibrated gait', () => {
  it('a hero that says nothing of its walk gets one; its other gaits stay', () => {
    expect(withDefaultWalk({ cast: 'female' }).motion).toEqual({ walk: true });
    expect(withDefaultWalk({ cast: 'male', motion: { sprint: true } }).motion).toEqual({ sprint: true, walk: true });
    expect(stampHero(withDefaultWalk({ cast: 'male' })).motion.walk).toMatchObject({ ...WALK_MINT, ...HERO_WALK, ...HERO_WALK_POLE.male });
  });

  it('the man walks his own wider base, the woman, a child and a chibi the narrow one; a creator\'s step width is kept', () => {
    const width = (spec) => stampHero(withDefaultWalk(withDefaultForm(spec))).motion.walk.stepWidth;
    expect(HERO_WALK_POLE.male.stepWidth).toBeGreaterThan(WALK_MINT.stepWidth);
    for (const spec of [{ cast: 'male' }, { cast: 'male', form: 'realistic' }, { cast: { pole: 'male', build: 'brute' } }]) expect(width(spec)).toBe(HERO_WALK_POLE.male.stepWidth);
    for (const spec of [{ cast: 'female' }, { cast: 'female', form: 'realistic' }, { cast: 'chibi' }, { cast: 'child' }]) expect(width(spec)).toBe(WALK_MINT.stepWidth);
    expect(width({ cast: 'male', motion: { walk: { stepWidth: 0.07 } } })).toBe(0.07);
    // (stored by value: a walk already stamped keeps its width when the hero is written again)
    const stored = { cast: 'male', motion: { walk: { ...WALK_MINT, ...HERO_WALK } } };
    expect(stampHero(stored).motion.walk.stepWidth).toBe(WALK_MINT.stepWidth);
  });

  it('the man runs his own wider base, his pelvis steadier; the woman the run as minted; a stored run kept', () => {
    const run = (spec, g = 'jog') => stampHero(withDefaultForm({ ...spec, motion: { [g]: true } })).motion[g];
    for (const g of ['jog', 'sprint']) {
      expect(run({ cast: 'male' }, g)).toMatchObject(HERO_RUN_POLE.male);
      expect(run({ cast: 'male', form: 'realistic' }, g).stepWidth).toBe(HERO_RUN_POLE.male.stepWidth);
      expect(run({ cast: 'female' }, g)).toMatchObject({ stepWidth: SPRINT_MINT.stepWidth, pelvisRot: SPRINT_MINT.pelvisRot });
    }
    expect(HERO_RUN_POLE.male.stepWidth).toBeGreaterThan(SPRINT_MINT.stepWidth); expect(HERO_RUN_POLE.male.pelvisRot).toBeLessThan(SPRINT_MINT.pelvisRot);
    const stored = { cast: 'male', motion: { jog: { ...SPRINT_MINT, ...HERO_RUN } } };
    expect(stampHero(stored).motion.jog.stepWidth).toBe(SPRINT_MINT.stepWidth);
  });

  it('a creator\'s own walk, a door clip named walk, and a statue are left as they are', () => {
    for (const spec of [{ cast: 'male', motion: { walk: { lean: 0.1 } } }, { cast: 'male', clips: { walk: [{}, {}] } }, { cast: 'male', statue: 'roman' }]) {
      expect(withDefaultWalk(spec)).toBe(spec);
    }
  });
});

describe('withDefaultForm — a new hero is built on the game body, the tiered form', () => {
  it('a hero that names no form is stamped tiered; a named form, a stored null aside, and the deprecated streamlined core are left', () => {
    expect(withDefaultForm({ cast: 'female' })).toEqual({ cast: 'female', form: 'tiered' });
    expect(withDefaultForm({ cast: { pole: 'male', build: 'brute' }, form: null }).form).toBe('tiered');
    for (const spec of [{ cast: 'male', form: 'classic' }, { cast: 'male', form: 'realistic' }, { cast: 'male', core: 'streamlined' }]) expect(withDefaultForm(spec)).toBe(spec);
  });
  it('a chibi minted on it wears the anime head, unless it names a head or says a landmark head\'s word; another cast does not', () => {
    expect(withDefaultForm({ cast: 'chibi' })).toEqual({ cast: 'chibi', form: 'tiered', head: 'anime' });
    expect(withDefaultForm({ cast: { pole: 'female', build: 'chibi' } }).head).toBe('anime');
    for (const cast of ['child', { build: 'child' }]) expect(withDefaultForm({ cast }).head).toBe('anime');
    for (const spec of [{ cast: 'chibi', head: 'landmark' }, { cast: 'chibi', hair: 'swept' }, { cast: 'chibi', form: 'classic' }, { cast: 'male' }]) expect(withDefaultForm(spec).head).toBe(spec.head);
  });
});

describe('adult anime posture in locomotion', () => {
  const base = { head: 'anime', cast: 'female', motion: { walk: true, jog: true, sprint: true } };
  const gait = gesture => stampHero({ ...base, gesture }).motion;
  it('keeps relaxed and other forms intact and scales an override only once', () => {
    const old = stampHero(base).motion;
    expect(gait('relaxed')).toEqual(old);
    for (const opts of [{ cast: 'child' }, { cast: 'chibi' }, { head: 'landmark' }, { animeStyle: 'school-kid-hero' }]) {
      const h = { ...base, ...opts };
      expect(stampHero({ ...h, gesture: 'proud' }).motion).toEqual(stampHero(h).motion);
    }
    const h = stampHero({ ...base, gesture: ['proud', { head: { pitch: 4 } }], tune: { stature: 1.1 },
      motion: { walk: { armSwing: 31 }, sprint: { strideLength: .71 } } });
    expect(h.motion.walk.strideLength).toBeCloseTo(gait('proud').walk.strideLength * 1.1);
    expect(h.motion.walk.armSwing).toBe(31);
    expect(h.motion.sprint.strideLength).toBe(.71);
    expect(stampHero(h)).toBe(h);
    expect(gait(['proud', 'rest'])).toEqual(old);
  });
  it('preserves authored timing on posture edits and leaves unrelated edits alone', () => {
    const old = stampHero({ ...base, gesture: 'proud', motion: { walk: { seconds: 1.3 } } });
    const next = stampHero({ ...old, gesture: 'reserved' }, old);
    expect(next.motion.walk).toEqual({ ...gait('reserved').walk, seconds: 1.3 });
    expect(stampHero({ ...next, gesture: 'relaxed' }, next).motion.walk).toEqual({ ...gait('relaxed').walk, seconds: 1.3 });
    const edit = { ...next, hair: 'bob' };
    expect(stampHero(edit, next)).toBe(edit);
  });
  it('varies all three calibrated cycles while retaining the planted gait settings', () => {
    for (const name of ['walk','jog','sprint']) {
      const [a,b,c] = ['proud','relaxed','reserved'].map(w => gait(w)[name]);
      expect(a.strideLength).toBeGreaterThan(b.strideLength);
      expect(c.strideLength).toBeLessThan(b.strideLength);
      expect(c.armSwing).toBeLessThan(a.armSwing);
      for (const g of [a,c]) {
        expect(g.stepWidth).toBe(b.stepWidth);
        expect(validateHeroMotion({ [name]: g })).toEqual([]);
      }
    }
  });
});

it('fits new adult anime tracks without reinterpreting saved widths or crossover walks', () => {
  const base = { head: 'anime', cast: 'male', motion: { walk: true, jog: true, sprint: true } };
  const male = stampHero(base).motion, female = stampHero({ ...base, cast: 'female' }).motion;
  for (const name of Object.keys(male)) {
    expect(male[name].trackFeet).toBe(true);
    expect(male[name].stepWidth).toBeGreaterThan(female[name].stepWidth);
  }
  const stored = { ...base, motion: stampHeroMotion(base.motion, { pole: 'male' }) };
  expect(stampHero(stored)).toBe(stored);
  for (const walk of [{ cross: .06 }, { stepWidth: .08 }]) {
    expect(stampHero({ ...base, motion: { walk } }).motion.walk.trackFeet).toBeUndefined();
  }
});

describe('adult anime upper-body timing', () => {
  const spec = { head: 'anime', cast: 'female', motion: { walk: true, jog: true, sprint: true } };
  const { motion } = stampHero(spec);
  for (const name of Object.keys(motion)) it(`${name} follows the trunk and preserves contacts`, () => {
    const g = motion[name], move = name === 'walk' ? gait : sprint;
    const cycle = move(g), direct = move({ ...g, armLag: 0 });
    expect(cycle(0)).toEqual(cycle(1));
    expect(cycle(g.armLag).shR.pitch).toBeGreaterThan(cycle(0).shR.pitch);
    expect(cycle(1.5 * g.armLag).elbowR).toBeGreaterThan(cycle(.5 + 1.5 * g.armLag).elbowR);
    for (const t of PHASES) {
      const a = cycle(t), b = cycle(t + .5), c = direct(t);
      expect(a.shL.pitch).toBeCloseTo(b.shR.pitch, 5);
      expect(a.elbowL).toBeCloseTo(b.elbowR, 5);
      for (const k of ['hipL', 'hipR', 'kneeL', 'kneeR', 'plant', 'lift', 'pelvis']) expect(a[k]).toEqual(c[k]);
    }
  });
  it('allows authored timing, rejects invalid offsets and leaves classic gaits alone', () => {
    expect(stampHero({ ...spec, motion: { walk: { armLag: .02 } } }).motion.walk.armLag).toBe(.02);
    expect(stampHero({ ...spec, head: 'landmark' }).motion.jog.armLag).toBeUndefined();
    for (const v of [-1, .2, NaN]) expect(validateHeroMotion({ walk: { armLag: v } }).join()).toMatch(/armLag/);
    expect(validateHeroMotion({ sprint: { elbowSwing: 50 } }).join()).toMatch(/elbowSwing/);
    expect(sprint({ elbowBend: 77 })(.2).elbowL).toBe(77);
  });
});
