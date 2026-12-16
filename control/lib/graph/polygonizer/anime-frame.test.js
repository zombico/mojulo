// the anime frame (hero laws 22, hero-form.js ANIME_FRAME): the anime proportions' structured body, refined where it read
// thin or as boxes. The concepts: a hero minted now is stamped laws 22; on the anime head the wrist is deeper through the
// hand, the shoe's section round with a heel ring, and the shoulder's cone held under the torso's skin; laws 21 builds
// it as it was; a hero on the landmark head (the hero proportions) is untouched by it.
import { describe, it, expect } from 'vitest';
import { HERO_LAWS_VERSION, ANIME_FRAME, isAnimeFrame } from './hero-form.js';
import { heroHand } from './hero-hand.js';
import { heroRecord, heroPlanOf, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { withDefaultForm } from './motion-stamp.js';
import { torsoSection } from './tiered-form.js';

const recipeOf = (spec) => expandLayeredManifest({ kind: 'layered', hero: heroRecord(withDefaultForm(spec)) }).recipe;
const A22 = recipeOf({ head: 'anime', laws: 22 }), A21 = recipeOf({ head: 'anime', laws: 21 });

describe('the anime frame', () => {
  it('is minted now, on the anime proportions\' structured core only', () => {
    expect(HERO_LAWS_VERSION).toBeGreaterThanOrEqual(22);   // (laws 23, 2026-11-14: the cloth on strings, read at the pack, over the frame)
    expect(heroRecord(withDefaultForm({ head: 'anime' })).laws).toBe(HERO_LAWS_VERSION);
    expect(isAnimeFrame({ laws: 22, proportions: 'anime', core: 'structured' })).toBe(true);
    expect(isAnimeFrame({ laws: 21, proportions: 'anime', core: 'structured' })).toBe(false);
    expect(isAnimeFrame({ laws: 22, proportions: 'hero', core: 'structured' })).toBe(false);
  });
  it('deepens the wrist through the hand, across it as it was', () => {
    const base = { wrist: [0.3, 0, 0.8], elbow: [0.29, 0, 1.06], len: 0.09 };
    const [through0, across0] = heroHand(base).wrist, [through1, across1] = heroHand({ ...base, wristDepth: ANIME_FRAME.wrist }).wrist;
    expect(through1 / through0).toBeGreaterThan(1.2);
    expect(across1).toBe(across0);
  });
  it('a hand stood off its wrist (`wristLen`): the wrist\'s first ring at the joint, the palm and the digits further out by that share of its length; absent, as it was', () => {
    const base = { wrist: [0.3, 0, 0.8], elbow: [0.3, 0, 1.05], len: 0.09 };
    const H0 = heroHand(base), H1 = heroHand({ ...base, wristLen: 0.3 }), H00 = heroHand({ ...base, wristLen: 0 });
    expect(H00).toEqual(H0);
    const st = (H, i) => Object.values(H.segments[0].stations[i].points)[0];
    expect(st(H1, 0)).toEqual(st(H0, 0));
    // (down the arm: z falls along the hand; the second ring 0.3 of the palm's length further)
    expect(st(H0, 1)[2] - st(H1, 1)[2]).toBeCloseTo(0.3 * 0.09, 4);
  });
  it('rounds the shoe and gives it a heel ring; laws 21 keeps the box', () => {
    expect(A22.parts.footR.slots.length).toBe(10);
    expect(A21.parts.footR.slots.length).toBe(6);
    expect(A22.parts.footR.stations.length).toBe(A21.parts.footR.stations.length + 1);
  });
  it('puts the shoulder cone under the torso at the clavicle while leaving the outer join', () => {
    const exposure = (laws) => {
      const plan = heroPlanOf(heroRecord(withDefaultForm({ head: 'anime', laws })));
      const { hold } = torsoSection(plan, plan.segments);
      return plan.segments.find(p => p.name === 'shoulderConeR').stations.slice(1, 4).map(st =>
        Math.max(...Object.values(st.points).map(p => Math.hypot(...hold(p, 1).map((x, k) => x - p[k])))));
    };
    const before = exposure(21), after = exposure(22);
    for (let i = 0; i < 2; i++) {
      expect(before[i]).toBeGreaterThan(0.005);
      expect(after[i]).toBeLessThan(0.00001);
    }
    const outer = A22.parts.shoulderConeR.stations[3].points, oldOuter = A21.parts.shoulderConeR.stations[3].points;
    expect(Math.max(...Object.entries(outer).map(([slot, p]) => Math.hypot(...p.map((x, k) => x - oldOuter[slot][k]))))).toBeLessThan(0.005);
  });
  it('leaves the landmark head\'s body as laws 21 built it', () => {
    const L21 = recipeOf({}), L20 = recipeOf({ laws: 21 });
    for (const n of ['footR', 'handR', 'foreArmR', 'shoulderConeR']) expect(JSON.stringify(L21.parts[n])).toBe(JSON.stringify(L20.parts[n]));
  });
});
