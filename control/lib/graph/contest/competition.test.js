// Phase 1 regressions. Seed 17 is a genuine tie, 68 only looked tied at 60 Hz.
import { describe, expect, it } from 'vitest';
import { contestApply, contestStart } from './contest-kernel.js';
import { meetArenaData } from './meet-arena.js';
import { newMeet, meetContext, stepMeet } from './meet-sim.js';
import { matchArenaData } from './match-arena.js';
import { newMatch, matchContext, stepMatch } from './match-sim.js';
import { contestStats, statCompact } from './contest-stats.js';

function heat(seed, event = 'sprint') {
  const ctx = meetContext(meetArenaData({ seed, event, players: 0, lanes: 4 }));
  const S = newMeet(ctx);
  while (!S.over && S.f < 3000) stepMeet(S, [], ctx);
  expect(S.over).toBe(true);
  return S;
}

describe('meet adjudication', () => {
  it('keeps the same rank for equal marks and skips the occupied place', () => {
    const S = heat(17);
    expect(S.placings.map((p) => p.place)).toEqual([1, 1, 3, 4]);
    expect(S.placings[0].value).toBe(S.placings[1].value);
    expect(S.calls).toEqual(heat(17).calls);
  });
  it('awards the closer crossing to lane three and gives the broadcast the same time', () => {
    const S = heat(68), [a, b] = S.placings;
    expect([a.who, b.who]).toEqual(['r3', 'r1']);
    expect(a.value).toBeLessThan(b.value);
    expect(S.calls.find((c) => c.kind === 'finish')).toMatchObject({ who: a.who, t: a.value });
    expect(statCompact(contestStats(S, 'meet')).time.r3).toBe(a.value);
  });
  it('orders same-frame crossings by time even when the lower lane is visited first', () => {
    const ctx = meetContext(meetArenaData({ lanes: 2, players: 0, seed: 3 }));
    const S = newMeet(ctx);
    while (S.K.phase !== 'live' && S.f < 400) stepMeet(S, [], ctx);
    S.r.forEach((r, i) => { r.x = ctx.event.distance - (i ? 0.01 : 0.08); r.v = 6; });
    stepMeet(S, [], ctx);
    expect(S.calls.filter((c) => c.kind === 'finish').map((c) => c.who)).toEqual(['r2', 'r1']);
    expect(S.placings[0].who).toBe('r2');
  });
  it('refuses a crossing outside the tick', () => {
    const { C } = meetArenaData({ lanes: 2 });
    const set = contestApply(C, contestStart(C, 3), { kind: 'set' }).S;
    const live = contestApply(C, set, { kind: 'tick', dt: 4 }).S;
    for (const fraction of [-0.1, 1.1, NaN]) {
      expect(() => contestApply(C, live, { kind: 'finish', who: 'r1', fraction })).toThrow(/fraction/);
    }
  });
  it('a seeded hurdler can beat the faster sprinter on technique', () => {
    const hurdles = heat(3, 'hurdles');
    expect(heat(3).placings[0].who).toBe('r3');
    expect(hurdles.placings[0].who).toBe('r2');
    expect(hurdles.calls).toEqual(heat(3, 'hurdles').calls);
  });
});

describe('tennis returns', () => {
  it('returns a majority of serves in the realistic regression match', () => {
    const ctx = matchContext(matchArenaData({ sport: 'tennis', players: 0, register: 'realistic', seed: 3 }));
    const S = newMatch(ctx);
    while (!S.over && S.f < 150000) stepMatch(S, [], ctx);
    expect(S.over).toBe(true);
    const { points, aces } = statCompact(contestStats(S, 'match'));
    expect(aces.a + aces.b).toBeLessThan((points.a + points.b) / 2);
  });
  it('plays out a previously long floaty exhibition and repeats the same scoring calls', () => {
    const ctx = matchContext(matchArenaData({ sport: 'tennis', players: 0, register: 'platformer', seed: 2 }));
    const run = () => {
      const S = newMatch(ctx);
      while (!S.over && S.f < 150000) stepMatch(S, [], ctx);
      expect(S.over).toBe(true);
      expect(S.calls.some((c) => c.kind === 'hit' && c.verb !== 'serve')).toBe(true);
      return S.calls.filter((c) => c.kind === 'point' || c.kind === 'over');
    };
    expect(run()).toEqual(run());
  }, 20000);
});
