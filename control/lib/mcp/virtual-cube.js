// Read installed design data only after the game route and rehearsal port
// have been selected. The choice of study never supplies executable rules.
import { FACETS } from '../graph/cosmos/facets/index.js';
import { suggestGenres, genreCube } from '../graph/gameworld/intent.js';
import { concernsOf } from '../graph/gameworld/concerns.js';

export function cubeOrientation(brief) {
  const positive = brief.toLowerCase().replaceAll('’', "'")
    .replace(/\b(?:do not|don't|never|avoid|without|no)\b[^.!?;]*/g, '');
  const lines = ['Virtual Cosmos Cube · Name the player’s choice, the evidence available before it and what changes afterwards.',
    FACETS.map(f => f.id + ' ' + f.asks).join(' / ')];
  // An explicit pair is stronger evidence than a generic combat word.
  const pair = /\b(?:duels?|1v1|one[- ]on[- ]one)\b/.test(positive) ||
    (/\b(?:faces|facing|against) (?:a|an|one) \w+\b/.test(positive) &&
     /\b(?:combat|fight|battle)\b/.test(positive) && !/\b(?:team|army|horde|group|squad|crowd|free.for.all)\b/.test(positive));
  const [study] = suggestGenres(pair ? 'one-on-one' : positive, 1);
  if (study && !/\b(?:from scratch|no (?:examples|studies|recipes))\b/i.test(brief)) {
    const concern = concernsOf(genreCube(study.id))[0];
    lines.push('Optional study · ' + study.id + ' (' + (pair ? 'possible one-on-one contest' : study.matched[0]) +
      '). ' + (concern?.asks || study.why) + '. Adapt or ignore it.');
  }
  lines.push('Rehearse your own rules without graphics. You can start immediately without a card, intake or game book. Compare choices from the same start and vary one condition. Keep the JSON to revise or replay. No save or export.',
    'run_experiment_sweep({"play":{"rules":{"actions":"AB","initial":{"x":0},"next":{"x":["+","x","action"]},"see":["x"],"win":[">=","x",2],"lose":false},"locations":{"start":{}},"trials":[{"at":"start","keys":"AB"}]}})',
    'Pass play alone. Use 2–8 distinct letters or dots. action is the key index from 0, turn starts at 1. Declare up to 28 numbers or booleans in initial. Reserve action, turn, victory, defeat. Locations override initial values. All next rules read the old state and current input together. Omitted fields hold. Boolean win and lose read the updated state. Both true is invalid.',
    'Expressions use variable names, constants, ["if",test,yes,no], ["not",test] or [op,a,b]. Numeric + - * / min max pow, comparisons < <= > >=, logic and or. No equality or modulo. Limit next to 256 nodes, depth 16.',
    'Give 1–8 locations and 1–12 independent trials of 1–24 keys. Trace shows see fields initially and after each turn until win or loss. Short unfinished runs stay open, turn 24 times out. Check a failure and a recovery. Human experience needs playtesting.');
  return lines.join('\n');
}
