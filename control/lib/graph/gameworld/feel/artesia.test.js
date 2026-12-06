import { describe, it, expect } from 'vitest';
import { poleCard } from './cards.js';
import { suggestFeels, feelSuggestion } from './suggest.js';
import { feelRule, rollingHero } from './lower.js';
import { rollingLevel } from '../levels.js';

// FABLE OF ARTESIA (the practice room, 1108): the action-adventure's sword between Ebon Spirits (the Souls knight) and
// Fallen Angel (the stylish action game), on every dial that tells the three apart.
const between = (x, a, b) => x > Math.min(a, b) && x < Math.max(a, b);
describe('the Zelda-like template', () => {
  it('stands between the knight and the stylish game: the run, the gather, the first cut, the freeze', () => {
    const [K, Z, D] = ['ebon-spirits', 'fable-of-artesia', 'fallen-angel'].map((id) => poleCard(id));
    const dials = (c) => ({ run: c.ground.run, accel: c.ground.accel, commit: c.jump.commit, height: c.jump.height, startup: c.moves.string[0].startup, freeze: c.hit.hitstop.max });
    const [k, z, d] = [K, Z, D].map(dials);
    for (const key of Object.keys(z)) expect([key, between(z[key], k[key], d[key])]).toEqual([key, true]);
    // (a sword and shield's: a string of three, the shield's perfect guard, no air string and no dash)
    expect(Z.moves.string).toHaveLength(3);
    expect(Z.guard.perfect).toBeTruthy();
    expect(Z.air).toBeNull(); expect(Z.dash).toBeNull();
  });

  it('sprints over her run on F, on a stamina her rolls spend: a quarter a roll, none when winded', () => {
    const R = feelRule('fable-of-artesia');
    expect(R.stamina).toBe(true); expect(R.runSprint).toBeUndefined();
    expect(R.boostSpeed).toBeGreaterThan(R.speed * 1.3);
    // (a roll a quarter of the pool, so four from full; never the overheat that dumps it: the roll waits for the cost)
    expect(R.dodgeBoostCost / R.boostMax).toBeCloseTo(0.25, 3); expect(R.dodgeOverheat).toBe(false);
    // (a breath after a spend before it refills, so the bar is seen to empty and fill)
    expect(R.boostDelay).toBeGreaterThan(0);
  });

  it('is what a Zelda-like brief or an adventure points at', () => {
    expect(suggestFeels('a zelda-like with a sword and shield')[0].pole).toBe('fable-of-artesia');
    expect(feelSuggestion({ intent: { from: 'top-down-adventure' } })).toMatchObject({ feel: 'fable-of-artesia', from: 'genre' });
  });

  it('rolls at half its first pace and a little further, through its own dive-and-tuck clip where the figure carries it', () => {
    const R = feelRule('fable-of-artesia');
    // (the sin envelope's reach: speed × time × 2/π; the first cut, 6.5 m/s over 22 frames, reached ~1.52 m)
    const reach = (speed, dur) => speed * dur * 2 / Math.PI;
    expect(R.dodgeDur).toBeCloseTo(2 * 22 / 60, 3);
    expect(reach(R.dodgeSpeed, R.dodgeDur)).toBeGreaterThan(2.2); expect(reach(R.dodgeSpeed, R.dodgeDur)).toBeLessThan(2.4);
    expect(R.rollClip).toBe('diveRoll');
    expect(feelRule('ebon-spirits').rollClip).toBeUndefined();   // (absent from a card that names no clip)
    // (a figure that carries the clip plays it through the roll, the page's whole-body tumble off; one that does not, as before)
    const on = rollingHero(R, { walk: 'walk' }, true);
    expect(on.rule).toMatchObject({ dodgeTurns: 0, dive: { clip: true } }); expect(on.clips).toEqual({ walk: 'walk', dodge_roll: 'diveRoll' });
    expect(rollingHero(R, { walk: 'walk' }, false)).toEqual({ rule: R, clips: { walk: 'walk' } });
    // (a level: the pilot's rule and its figures' roll, only when the hero was minted with the clip)
    const level = { entities: [{ id: 'foe', rule: {} }, { id: 'hero', pilotable: true, rule: R, body: { figure: 'h' } }], figures: { h: { clips: { walk: 'walk' } }, f: { clips: {} } } };
    const L = rollingLevel(level, ['walk', 'diveRoll']);
    expect(L.entities[1].rule.dive.clip).toBe(true); expect(L.figures.h.clips.dodge_roll).toBe('diveRoll'); expect(L.figures.f.clips.dodge_roll).toBeUndefined();
    expect(rollingLevel(level, ['walk'])).toBe(level);
  });
});
