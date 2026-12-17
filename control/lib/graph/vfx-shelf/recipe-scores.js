// Derive dependencies from the existing authored recipe timings. In particular,
// gate openings and reveals must stay in sync with the unit spawn.
import { OEM } from './index.js';
import { score } from './registry.js';
import { familyScores } from './family-scores.js';

export function recipeScores() {
  const result = {};
  for (const [id, recipe] of Object.entries(OEM)) {
    const key = 'recipe.' + id;
    const sources = recipe.layers.map(l => l.kind + '.' + l.name);
    if (recipe.family === 'attack') {
      result[key] = familyScores[sources[0]];
      continue;
    }
    const timings = score(id);
    const anchor = ({summon:'reveal', movement:'stop', impact:'contact', signal:'confirm',
      transform:'reveal', status:'enter'})[recipe.family] ?? (id === 'portal' ? 'close' : 'sustain');
    const hold = timings.find(b => ['travel','sustain','idle'].includes(b.cue) && b.seconds
      && recipe.family !== 'transform') ?? (recipe.family === 'signal' ? timings[0] : null);
    const beats = timings.map(({cue, at, seconds}, i) => {
      const prev = timings[i-1];
      const tail = ['exit','stop','confirm','close'].includes(cue) && prev?.seconds;
      const parent = !prev ? 'start' : prev.cue + (tail ? '.end' : '');
      const lag = at - (prev?.at ?? 0) - (tail ? prev.seconds : 0);
      const relation = cue === anchor ? 'impulse' :
        ['exit','after'].includes(cue) ? 'dissipation' :
        ['gather','open'].includes(cue) ? 'attraction' :
        cue === 'sustain' ? 'suspension' : 'propagation';
      return [cue, sources[i], relation, parent, lag, cue === hold?.cue ? 'hold' : seconds,
        relation === 'dissipation' && lag > .09 ? .028 : 0];
    });
    result[key] = { anchor, beats, hold: hold?.seconds, fixed: recipe.family === 'summon' };
  }
  return result;
}
