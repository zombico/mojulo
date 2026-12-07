import { describe, it, expect } from 'vitest';
import { applyManifestPatch } from '../../mcp/tools/manifest-patch.js';
import { readGameworld, readMotion, resolveMotion, motionOrders, heroOrders, AXES, VIBES, AXIS_SPANS, GAIT_BASE } from './index.js';
import { validateHeroMotion } from '../polygonizer/hero-motion.js';

const bad = (m, re) => expect(() => readMotion(m)).toThrow(re);
const world = (motion) => ({ id: 'w', seed: 8, levels: { a: { walk: { nodes: { t: { trail: true } } } } }, characters: { direction: { tradition: 'anime' }, hero: { motion } } });
const at = (res, g, dial) => res.motion?.[g]?.[dial] ?? GAIT_BASE[g][dial];

describe('the hero\'s motion, by vibe', () => {
  it('says what is wrong', () => {
    bad([], /is \{ vibe\?, axes\?/);
    bad({ mood: 'sad' }, /\.mood is not part of the motion page/);
    bad({ vibe: [] }, /a word or a list of words/);
    bad({ vibe: [3] }, /a word or a list of words/);
    bad({ axes: { speed: 1 } }, /axes.speed is not an axis/);
    bad({ axes: { energy: 2 } }, /number from −1 to 1/);
    bad({ from: { ref: 'h' } }, /the base revision it branched from/);
    bad({ clips: { wave: { seconds: 1 } } }, /clips.wave is \{ seconds, keys/);
    expect(() => readGameworld(world({ axes: { energy: 9 } }))).toThrow(/hero.motion.axes.energy/);
  });

  it('a hero with no vibe and no axes has no motion: its clips are untouched', () => {
    // nothing said, or every axis stated neutral over a vibe: no gait moves, no stand is picked
    for (const M of [undefined, {}, { vibe: ['relaxed'], axes: { energy: 0, weight: 0, poise: 0, confidence: 0 } }]) {
      expect(resolveMotion(M), JSON.stringify(M)).toMatchObject({ motion: null, gesture: null });
    }
    const R = resolveMotion({});
    expect(R).toMatchObject({ motion: null, gesture: null, vibe: [], unread: [], errors: [] });
    expect(motionOrders(R)).toBeNull();
    // and a world with no motion orders none
    expect(heroOrders(readGameworld(world(undefined))).motion).toBeUndefined();
  });

  it('a word the lexicon does not know goes unread, not to an error; the words sum and clamp', () => {
    const R = resolveMotion({ vibe: ['cocky', 'bold', 'swagger', 'unhinged'] });
    expect(R.unread).toEqual(['unhinged']);
    expect(R.vibe).toEqual(['cocky', 'bold', 'swagger']);
    expect(R.axes.confidence).toBe(1);
    expect(R.reasons).toContain('cocky → confidence +0.8');
  });

  it('an axis the creator states wins over what the vibe summed, and says so', () => {
    const R = resolveMotion({ vibe: ['bold'], axes: { confidence: -0.5 } });
    expect(R.axes.confidence).toBe(-0.5);
    expect(R.reasons).toContain('confidence: stated -0.5, over the vibe\'s 0.8');
  });

  it('driven pitches the trunk into the run and the sprint, and leaves the walk as it was', () => {
    const base = resolveMotion({ vibe: ['spirited'] }), driven = resolveMotion({ vibe: ['spirited', 'driven'] });
    expect(driven.axes.pitch).toBe(1);
    expect(at(driven, 'jog', 'tilt') - at(base, 'jog', 'tilt')).toBe(AXIS_SPANS.pitch.jog.tilt);
    expect(at(driven, 'sprint', 'tilt')).toBeGreaterThan(at(base, 'sprint', 'tilt'));
    expect(driven.motion.walk).toEqual(base.motion.walk);
    expect(driven.errors).toEqual([]);
    expect(validateHeroMotion(driven.motion)).toEqual([]);
  });

  it('each axis moves its dials in the documented direction across −1 … 1 (the axis ends read as opposites)', () => {
    for (const k of Object.keys(AXES)) {
      const lo = resolveMotion({ axes: { [k]: -1 } }), hi = resolveMotion({ axes: { [k]: 1 } });
      for (const [g, spans] of Object.entries(AXIS_SPANS[k])) {
        let moved = 0;
        for (const [dial, span] of Object.entries(spans)) {
          const d = at(hi, g, dial) - at(lo, g, dial);
          expect(Math.sign(d) * Math.sign(span) >= 0, `${k} ${g}.${dial}`).toBe(true);
          if (d !== 0) moved++;
        }
        expect(moved, `${k} moves the ${g}`).toBeGreaterThan(0);
      }
    }
  });

  it('every axis end, and every corner of all four, is a motion the hero door accepts', () => {
    const ends = [-1, 0, 1];
    let n = 0;
    for (const energy of ends) for (const weight of ends) for (const poise of ends) for (const confidence of ends) {
      const R = resolveMotion({ axes: { energy, weight, poise, confidence } });
      expect(R.errors, JSON.stringify(R.axes)).toEqual([]);
      if (R.motion) expect(validateHeroMotion(R.motion)).toEqual([]);
      n++;
    }
    expect(n).toBe(81);
  });

  it('only the dials that moved are written, each in its own range, and never a pose', () => {
    const R = resolveMotion({ vibe: ['heavy'] });
    expect(Object.keys(R.motion).sort()).toEqual(['jog', 'sprint', 'walk']);
    for (const d of Object.values(R.motion)) for (const v of Object.values(d)) expect(Number.isFinite(v)).toBe(true);
    expect(R.motion.walk.stanceKnee).toBeGreaterThan(GAIT_BASE.walk.stanceKnee);
    expect(R.motion.walk.swingLift).toBeLessThan(GAIT_BASE.walk.swingLift);
    expect(R.motion.walk).not.toHaveProperty('cadence');
  });

  it('the stand is a prior with its reason: rest when sluggish, guard when spirited and bold, else relaxed; none unfelt', () => {
    expect(resolveMotion({ vibe: ['sluggish'] }).gesture).toBe('rest');
    expect(resolveMotion({ vibe: ['spirited', 'bold'] }).gesture).toBe('guard');
    expect(resolveMotion({ vibe: ['graceful'] }).gesture).toBe('relaxed');
    expect(resolveMotion({ vibe: ['graceful'] }).reasons.join('\n')).toMatch(/relaxed stand/);
    expect(resolveMotion({}).gesture).toBeNull();
  });

  it('pure: the same words resolve to the same bytes', () => {
    const M = { vibe: ['floaty', 'noble'], axes: { energy: 0.3 } };
    expect(JSON.stringify(resolveMotion(M))).toBe(JSON.stringify(resolveMotion(M)));
  });

  it('every vibe word is a vector over real axes, in range', () => {
    for (const [w, v] of Object.entries(VIBES)) for (const [k, x] of Object.entries(v)) {
      expect(AXES[k], `${w}.${k}`).toBeTruthy();
      expect(Math.abs(x), `${w}.${k}`).toBeLessThanOrEqual(1);
    }
  });

  it('orders: patches set the gaits and the stand, and each custom clip, branched from the base; a revision keeps each', () => {
    const clips = { greet: { seconds: 2, keys: [{ head: { yaw: 10 } }] } };
    const R = resolveMotion({ vibe: ['cocky'], from: { ref: 'h1', rev: 1 }, clips });
    const O = motionOrders(R, 'h1');
    expect(O).toMatchObject({ tool: 'update_sketch', part: 'hero:motion', branchedFrom: { ref: 'h1', rev: 1 }, args: { ref: 'h1' } });
    expect(O.args.patch.map((p) => p.path)).toEqual(['/hero/motion', '/hero/gesture', '/hero/clips']);
    expect(O.args.patch[2]).toEqual({ op: 'set', path: '/hero/clips', value: clips });
    // the patch applies to a freshly minted base, which has no clips yet (update_sketch creates only the last segment)
    expect(applyManifestPatch({ hero: { cast: 'female' } }, O.args.patch).manifest.hero.clips).toEqual(clips);
    const G = readGameworld(world({ vibe: ['cocky'] }));
    expect(heroOrders(G).motion.args.patch[0].path).toBe('/hero/motion');
  });
  it('athletic is a runner\'s run: the reach axis opens the legs and lengthens the flight, most in the run, and the door takes it', () => {
    const R = resolveMotion({ vibe: ['athletic'] }), plain = resolveMotion({ vibe: ['spirited'] });
    expect(R.axes).toMatchObject({ reach: 1, energy: 0.6, confidence: 0.3 });
    expect(R.errors).toEqual([]);
    // (the run takes far more ground than a spirited one, and more than the walk gains)
    expect(R.motion.jog.strideLength).toBeGreaterThan(plain.motion.jog.strideLength + 0.2);
    expect(R.motion.jog.strideLength - GAIT_BASE.jog.strideLength).toBeGreaterThan(R.motion.walk.strideLength - GAIT_BASE.walk.strideLength);
    expect(R.motion.jog.flightLift).toBeGreaterThan(GAIT_BASE.jog.flightLift);
    expect(R.motion.sprint.strideLength).toBeLessThanOrEqual(0.9);
    // (its ends read as opposites)
    expect(resolveMotion({ axes: { reach: -1 } }).motion.jog.strideLength).toBeLessThan(GAIT_BASE.jog.strideLength);
  });

  it('compact carries the arms close: an athlete\'s run keeps its ground and swings its arms short, and the door takes it', () => {
    const wide = resolveMotion({ vibe: ['bold', 'athletic'] }), R = resolveMotion({ vibe: ['bold', 'athletic', 'compact'] });
    expect(R.axes.arms).toBe(-0.8);
    expect(R.errors).toEqual([]);
    for (const g of ['walk', 'jog', 'sprint']) expect(at(R, g, 'armSwing')).toBeLessThan(at(wide, g, 'armSwing'));
    // (the legs as they were: the run takes the same ground)
    for (const g of ['walk', 'jog', 'sprint']) expect(at(R, g, 'strideLength')).toBe(at(wide, g, 'strideLength'));
    expect(at(R, 'jog', 'armSwing')).toBeLessThan(45);
  });
});

import { resolveMotion as resolveScaled } from './hero-vibe.js';
describe('a vibe\'s gait at the figure\'s own size', () => {
  it('the lengths a vibe sets are taken at the stature; the rest of its dials as at full size', () => {
    const full = resolveScaled({ vibe: ['peppy'] }).motion, half = resolveScaled({ vibe: ['peppy'] }, { scale: 0.5 }).motion;
    expect(half.walk.strideLength).toBeCloseTo(full.walk.strideLength * 0.5, 3);
    for (const [k, v] of Object.entries(full.walk)) if (k !== 'strideLength' && k !== 'flightLift') expect(half.walk[k]).toBe(v);
    expect(resolveScaled({ vibe: ['peppy'] }, { scale: 1 })).toEqual(resolveScaled({ vibe: ['peppy'] }));
  });
});

// THE BASE (the stance's width) and the HERO'S RUN: the feet land apart where a runner's land on one line
describe('the broad base and the heroic run', () => {
  it('base widens the walk and the run past the mint\'s line, within what the gait holds; heroic is the athlete\'s stride on it', () => {
    expect(AXES).toHaveProperty('base');
    const B = resolveMotion(readMotion({ axes: { base: 1 } })).motion;
    for (const g of ['walk', 'jog', 'sprint']) expect(B[g].stepWidth).toBeGreaterThan(GAIT_BASE[g].stepWidth + 0.1);
    expect(resolveMotion(readMotion({ axes: { base: -1 } })).motion.jog.stepWidth).toBeGreaterThanOrEqual(0.02);
    const H = resolveMotion(readMotion({ vibe: ['heroic'] })).motion, A = resolveMotion(readMotion({ vibe: ['athletic'] })).motion;
    expect(H.jog.stepWidth).toBe(B.jog.stepWidth);
    expect(H.jog.strideLength).toBeGreaterThanOrEqual(A.jog.strideLength);
    expect(validateHeroMotion(H)).toEqual([]);
    // (a hero with neither: no width of its own, the silhouette's as it was)
    expect(resolveMotion(readMotion({ vibe: ['athletic'] })).motion.jog.stepWidth).toBeUndefined();
  });
});
