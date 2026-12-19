/**
 * THE BUDGET — a scene's time as a constraint that is solved, not guessed. The person says how long a scene may run
 * (`block.seconds`) or how many lines it may take (`block.lines`), on the block (block.js) beside its in, turn and
 * out. The scene's own clock (actor/scene.js: a line its read and the gap after it, a cross, a turn, a look, a wait,
 * each after the last) is a plain sum, so it is solved both ways:
 *
 *   BEFORE the words: what the time buys. The clock is probed with the scene's own cast (three short scenes played,
 *   the cost of a word and of a sentence read off them), and the seconds are turned into words and lines the writer
 *   may spend. An estimate, said as one: it knows the parts' registers and styles, not the words to come.
 *
 *   AFTER them: what was spent. The scene as played is accounted for exactly (its lines, its crosses, everything
 *   else), set against the budget, and what is over is said in seconds, with the lines that cost most.
 *
 *   speechCosts(cast)              → { pad, sentence, word } seconds: the scene's lead and tail, the gap a sentence
 *                                    adds, a word's time, for this cast (a part's register, style and role)
 *   solveBudget(block, costs)      → { seconds, lines, words, a, from, costs, says } | null: what the block's time or
 *                                    line cap buys (`from` which was given: seconds | lines | both; `a` words a line)
 *   spendOf(S)                     → { seconds, lines, words, speech, moves, rest, each: [{ n, who, seconds, says }] }
 *                                    a played scene's account: its seconds, how many go to lines, to crosses, to
 *                                    everything else (waits, looks, turns, the lead and tail), and each line's cost
 *   overBudget(block, S)           → { over?, extra?, spend, cut } | null: how far a played scene is past its block's
 *                                    seconds (`over`) or lines (`extra`), and how many lines would bring it back
 *
 * THE FILM'S TIME — one total for the whole film (`order.seconds`), shared among its scenes and solved again each
 * time one is written. A scene written has SPENT what it plays. An unwritten scene with seconds of its own HOLDS
 * them. The rest are OPEN and share what is left, each by its block's `weight` (1 where unsaid): so a scene that ran
 * long leaves the ones after it less, and one that ran short leaves them more. A scene's FAIR share is what it would
 * have had before a word was written: what a written scene is measured against when the film runs over.
 *
 *   splitTime(F, played)           → { seconds, spent, held, left, over?, scenes: [{ id, state: 'spent' | 'held' |
 *                                    'open', seconds, fair, weight? }] } | null (no `order.seconds`). `played`
 *                                    { <scene id>: its seconds as played } for the scenes that play; a written scene
 *                                    with none is counted at its fair share
 *
 * Pure and deterministic.
 */
import { actScene, TURN, LOOK, WALK } from '../actor/scene.js';
import { isDraft } from '../film/order.js';

/** how far past its seconds a scene plays before it is said; the shape short dialogue takes (words a sentence, words
 *  a line: what the scripts of scripts/spikes/draft-doctor ran to) */
export const BUDGET = Object.freeze({ slack: 0.5, sentence: 3.5, line: 7 });

const r2 = (v) => Math.round(v * 100) / 100;
const PROBE = ['You', 'were', 'told', 'to', 'wait', 'until', 'morning', 'and', 'nobody', 'came', 'back', 'for', 'the', 'key', 'again', 'tonight'];
const PLAYS = ['register', 'style', 'role'];
const seen = new Map();

/** The cost of speech on this cast's clock (see the header) */
export function speechCosts(cast = {}) {
  const parts = Object.fromEntries(Object.entries(cast).map(([w, C]) => [w.toLowerCase(), Object.fromEntries(PLAYS.filter((k) => C?.[k] !== undefined).map((k) => [k, C[k]]))]));
  const key = JSON.stringify(parts);
  if (seen.has(key)) return seen.get(key);
  const play = (P, lines, words) => {
    const names = Object.keys(P);
    return actScene({ cast: P, script: Array.from({ length: lines }, (_, i) => `${names[i % names.length].toUpperCase()}: ${PROBE.slice(0, words).join(' ')}.`).join('\n') }).seconds;
  };
  let costs;
  // (a part the clock cannot play as given, a style or register it does not know, is probed as a plain reader)
  for (const P of [Object.keys(parts).length ? parts : { a: {}, b: {} }, { a: {}, b: {} }]) {
    try {
      const p1 = play(P, 2, 4), p2 = play(P, 2, 8), p3 = play(P, 4, 4);
      const word = (p2 - p1) / 8, sentence = (p3 - p1) / 2 - 4 * word;
      costs = Object.freeze({ pad: r2(p1 - 2 * sentence - 8 * word), sentence: r2(sentence), word: Math.round(word * 1000) / 1000 });
      break;
    } catch { /* the plain reader next */ }
  }
  seen.set(key, costs);
  return costs;
}

/** What a block's time or line cap buys (see the header) */
export function solveBudget(block, costs) {
  const S = block?.seconds, L = block?.lines;
  if (S === undefined && L === undefined) return null;
  // (a word's time with its share of the gap its sentence adds: short dialogue runs BUDGET.sentence words a sentence)
  const each = costs.word + costs.sentence / BUDGET.sentence;
  const words = S !== undefined ? Math.max(1, Math.floor((S - costs.pad) / each)) : L * BUDGET.line;
  const lines = L ?? Math.max(1, Math.round(words / BUDGET.line));
  const seconds = S ?? r2(costs.pad + words * each);
  const a = Math.max(1, Math.round(words / lines));
  const from = S !== undefined && L !== undefined ? 'both' : S !== undefined ? 'seconds' : 'lines';
  const moves = `Nothing is free: a wait spends its seconds, a look ${LOOK} s, a turn ${TURN} s, a cross ${TURN} s and its metres at ${WALK} m a second, and a [pause] its own.`;
  const says = from === 'lines' ? `Up to ${lines} lines: about ${words} words, which play about ${seconds} s. ${moves}`
    : `${seconds} s buys about ${words} words${from === 'both' ? ` in up to ${lines} lines, about ${a} a line` : `, about ${lines} lines of ${a}`}, if nobody moves. ${moves} Write under it, then read the film: the scene as played is counted exactly.`;
  return { seconds, lines, words, a, from, costs, says };
}

const wordsOf = (text) => (String(text).replace(/\[pause[^\]]*\]|\*/g, ' ').match(/[A-Za-z0-9']+/g) ?? []).length;

/** A played scene's account (see the header). `S` is the scene as acted (actor/scene.js actScene), or several: the
 * scripts of one game moment, counted as one scene, its lines numbered through */
export function spendOf(S) {
  if (Array.isArray(S)) {
    const P = S.map(spendOf), sum = (k) => r2(P.reduce((x, Q) => x + Q[k], 0));
    return { seconds: sum('seconds'), lines: sum('lines'), words: sum('words'), speech: sum('speech'), moves: sum('moves'), rest: sum('rest'), each: P.flatMap((Q) => Q.each).map((L, i) => ({ ...L, n: i + 1 })) };
  }
  const each = S.turns.map((T, i) => ({ n: i + 1, who: T.who, seconds: r2(T.hold), says: T.text.length > 48 ? `${T.text.slice(0, 47)}…` : T.text }));
  const speech = r2(S.turns.reduce((s, T) => s + T.hold, 0));
  const moves = r2(Object.values(S.actors ?? {}).reduce((s, A) => s + (A.walks ?? []).reduce((x, W) => x + (W.end - W.start), 0), 0));
  return { seconds: S.seconds, lines: S.turns.length, words: S.turns.reduce((s, T) => s + wordsOf(T.text), 0), speech, moves, rest: r2(Math.max(0, S.seconds - speech - moves)), each };
}

/** How far a played scene is past its block's budget (see the header) */
export function overBudget(block, S) {
  if (block?.seconds === undefined && block?.lines === undefined) return null;
  const spend = spendOf(S);
  const over = block.seconds !== undefined && spend.seconds > block.seconds + BUDGET.slack ? r2(spend.seconds - block.seconds) : 0;
  const extra = block.lines !== undefined && spend.lines > block.lines ? spend.lines - block.lines : 0;
  if (!over && !extra) return null;
  // (the dearest lines first: cutting them brings the time back soonest)
  const dear = [...spend.each].sort((a, b) => b.seconds - a.seconds || a.n - b.n);
  let cut = 0, saved = 0;
  while (saved < over && cut < dear.length) { saved += dear[cut].seconds; cut += 1; }
  return { ...(over ? { over } : {}), ...(extra ? { extra } : {}), spend, cut: Math.max(cut, extra), dearest: dear.slice(0, 3) };
}

/** A film's whole time shared among its scenes (see the header) */
export function splitTime(F, played = {}) {
  const total = F.order?.seconds;
  if (total === undefined) return null;
  const events = F.order.events, weight = (E) => E.block?.weight ?? 1, own = (E) => E.block?.seconds;
  // (fair: every scene unwritten, the ones with seconds of their own taking them first)
  const ownSum = events.reduce((s, E) => s + (own(E) ?? 0), 0), freeW = events.reduce((s, E) => s + (own(E) === undefined ? weight(E) : 0), 0);
  const fair = (E) => r2(own(E) ?? (Math.max(0, total - ownSum) * weight(E)) / freeW);
  const rows = events.map((E) => {
    if (!isDraft(F, E.id)) return { id: E.id, state: 'spent', seconds: r2(played[E.id] ?? fair(E)), fair: fair(E) };
    if (own(E) !== undefined) return { id: E.id, state: 'held', seconds: own(E), fair: fair(E) };
    return { id: E.id, state: 'open', weight: weight(E), fair: fair(E) };
  });
  const sum = (state) => r2(rows.reduce((s, R) => s + (R.state === state ? R.seconds : 0), 0));
  const spent = sum('spent'), held = sum('held'), left = r2(total - spent - held), openW = rows.reduce((s, R) => s + (R.state === 'open' ? R.weight : 0), 0);
  for (const R of rows) if (R.state === 'open') R.seconds = r2((Math.max(0, left) * R.weight) / openW);
  return { seconds: total, spent, held, left, ...(spent + held > total + BUDGET.slack ? { over: r2(spent + held - total) } : {}), scenes: rows };
}
