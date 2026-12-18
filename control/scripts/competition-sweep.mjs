// Run from control/ with node scripts/competition-sweep.mjs. CPU only.
// Separate the balance study from the short regression suite. No render clock.
import assert from 'node:assert/strict';
import { meetArenaData } from '../lib/graph/contest/meet-arena.js';
import { meetContext, newMeet, stepMeet } from '../lib/graph/contest/meet-sim.js';
import { matchArenaData } from '../lib/graph/contest/match-arena.js';
import { matchContext, newMatch, stepMatch, MATCH_REGISTER_IDS } from '../lib/graph/contest/match-sim.js';
import { contestStats, statCompact } from '../lib/graph/contest/contest-stats.js';

function heat(event, seed, register) {
  const ctx = meetContext(meetArenaData({ event, seed, register, lanes: 4, players: 0 }));
  const S = newMeet(ctx);
  while (!S.over && S.f < 3000) stepMeet(S, [], ctx);
  assert.ok(S.over, event + ' exceeded budget at seed ' + seed);
  return S;
}

for (const register of ['realistic', 'action']) {
  const summary = { register, pairs: 100, sameLeader: 0, sameOrder: 0, sprintTies: 0, clips: 0 };
  for (let seed = 1; seed <= summary.pairs; seed++) {
    const a = heat('sprint', seed, register), b = heat('hurdles', seed, register);
    // Report the first listed entrant for comparison with the original study.
    // This metric alone does not distinguish a co-winner.
    if (a.placings[0].who === b.placings[0].who) summary.sameLeader++;
    if (a.placings.every((p, i) => p.who === b.placings[i].who)) summary.sameOrder++;
    if (a.placings[0].value === a.placings[1].value) summary.sprintTies++;
    summary.clips += b.calls.filter((c) => c.kind === 'clip').length;
  }
  console.log(JSON.stringify(summary));
}

for (const register of MATCH_REGISTER_IDS) {
  const summary = { register, matches: 10, points: 0, aces: 0, cappedSeeds: [] };
  for (let seed = 1; seed <= summary.matches; seed++) {
    const ctx = matchContext(matchArenaData({ sport: 'tennis', seed, register, players: 0 }));
    const S = newMatch(ctx);
    while (!S.over && S.f < 150000) stepMatch(S, [], ctx);
    if (!S.over) { summary.cappedSeeds.push(seed); continue; }
    const { points, aces } = statCompact(contestStats(S, 'match'));
    summary.points += points.a + points.b;
    summary.aces += aces.a + aces.b;
  }
  console.log(JSON.stringify(summary));
  if (summary.cappedSeeds.length) process.exitCode = 1;
}
