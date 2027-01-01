// Designer diagnostics. A line may specify both seats, including sealed actions.
// Never use this omniscient log as the in-game view for a player.
import { resolveTabletop } from './tabletop-manifest.js';
import { tabletopGame } from './tabletop.js';
import { buildTabletop } from './tabletop-kernel.js';
import { buildTabletopMind } from './tabletop-mind.js';

export function rehearseTabletop(play) {
  const { tabletop, trials } = play;
  if (Object.keys(play).some(k => !['tabletop', 'trials'].includes(k)))
    throw Error('Pass only tabletop and trials in play.');
  if (!Array.isArray(trials) || !trials.length || trials.length > 12 ||
      trials.some(line => !Array.isArray(line) || line.length > 24 ||
        line.some(n => n !== 'auto' && !(Number.isInteger(n) && n >= 0))))
    throw Error('Supply 1–12 arrays of up to 24 zero-based move indices or "auto".');
  if (tabletop?.clock || tabletop?.game?.clock) throw Error('Rehearse without a clock.');
  const { G, opts } = resolveTabletop(tabletop);
  const { K } = tabletopGame(G);
  const T = buildTabletop(), M = buildTabletopMind(T);
  const players = K.players.map(p => p.id);
  // Include the position at the end of an input prefix. No hands, decks or
  // future draws. The designer can compare resource costs with remaining options.
  function position(s) {
    if (G.round?.workers) {
      const spaces = G.round.spaces || {};
      return { round: s.round + 1, first: players[s.first], claimedFirst: players[s.nextFirst] ?? null,
        pools: s.pools, points: s.score,
        occupied: s.pieces.filter(p => p.zone === 'space').map(p => [p.space, players[p.side]]),
        costs: Object.fromEntries(Object.entries(spaces).filter(([, v]) => v.cost).map(([k, v]) => [k, v.cost])) };
    }
    if (K.round || K.card || K.tile || K.euro) return undefined;
    return { pieces: s.pieces.filter(p => p.at >= 0).map(p => [K.L.cells[p.at].name, players[p.side] ?? null, p.kind]),
      ...(G.end?.score ? { scores: T.scores(K, s) } : {}) };
  }
  const results = trials.map(line => {
    let state = T.start(K);
    const trace = [];
    for (;;) {
      const legal = T.legal(K, state), outcome = T.outcome(K, state, legal);
      if (outcome) return { trace, outcome };
      const seat = T.actor(state), actor = players[seat];
      const stop = reason => ({ trace, outcome: null, reason, actor, legal: legal.map(m => m.name), position: position(state) });
      if (!legal.length) return stop('stalled');
      if (trace.length === line.length) return stop('open');
      const pick = line[trace.length];
      let index = pick;
      if (pick === 'auto') {
        // A bounded reference opponent. The exported page has its own difficulty settings.
        const reply = M.think(K, state, { seed: opts.seed + trace.length * 31 + seat,
          depth: 1, quiet: 0, nodes: 400, search: 'plan' });
        if (!reply?.move) return stop('no reply');
        index = legal.findIndex(m => JSON.stringify(m) === JSON.stringify(reply.move));
        if (index < 0) throw Error('Computer reply is outside the legal moves.');
      }
      if (!legal[index]) return stop('illegal');
      const move = legal[index];
      state = T.apply(K, state, move);
      trace.push({ actor, index, move: move.name });
    }
  });
  return { players, results };
}
