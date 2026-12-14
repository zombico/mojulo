import { streamOf } from '../city/plan/dice.js';
import { sequences } from './scout-cuts.js';

// The first part is the viewpoint character. A second part owns the reveal.
const events = {
  'boss-entrance': ['confrontation', 'low', 'close'],
  discovery: ['discovery', 'over', 'close'],
  transformation: ['product', 'close', 'low'],
  victory: ['classic', 'low', 'wide'],
};
// Reproducible cut points. Jitter never changes the duration or the order.
export function cutTimes(sequence, duration, seed, key) {
  const dice = streamOf(seed, 'cut-timing', key);
  const [a, b] = sequences[sequence][0];
  return [0, a + (dice() - 0.5) * 0.08, b + (dice() - 0.5) * 0.08, 1].map((t) => Math.round(t * duration * 1000));
}
const rhythms = { delay: [0.53, 0.82], rush: [0.2, 0.59], linger: [0.18, 0.43], withhold: [0.45, 0.83] };
export function direct(intent, cast) {
  if (
    !intent ||
    typeof intent !== 'object' ||
    Array.isArray(intent) ||
    Object.keys(intent).some(
      (k) => !['event', 'duration', 'seed', 'treatment', 'blocking', 'performance', 'rhythm', 'accent'].includes(k),
    )
  )
    throw Error('cinematic takes event, duration, seed, treatment, blocking, performance, rhythm and accent');
  const { event, duration = 8, seed = 0, treatment = 'classic' } = intent;
  const { rhythm = 'classic', accent } = intent;
  if (rhythm !== 'classic' && (typeof rhythm !== 'string' || !Object.hasOwn(rhythms, rhythm)))
    throw Error('unknown cinematic rhythm');
  if (accent !== undefined && !['ink', 'hold'].includes(accent)) throw Error('cinematic accent takes ink or hold');
  const minimum = intent.rhythm && !intent.blocking ? 2 : 4;
  if (typeof event !== 'string' || !Object.hasOwn(events, event))
    throw Error('cinematic event must be ' + Object.keys(events).join(', '));
  if (
    !['classic', 'intimidation', 'wonder'].includes(treatment) ||
    !Number.isInteger(seed) ||
    !Number.isFinite(duration) ||
    duration < minimum ||
    duration > 60
  )
    throw Error('cinematic needs ' + minimum + '–60 seconds, integer seed and classic, intimidation or wonder');
  if (!cast.length || new Set(cast).size !== cast.length || (event === 'boss-entrance' && cast.length < 2))
    throw Error('cinematic needs distinct cast members and a second character for boss-entrance');
  if (intent.blocking !== undefined && (typeof intent.blocking !== 'boolean' || (intent.blocking && cast.length < 2)))
    throw Error('blocking is a boolean and needs a second character when enabled');
  if (intent.performance !== undefined && ![true, false, 'restrained', 'expressive'].includes(intent.performance))
    throw Error('performance takes true, false, restrained or expressive');
  const [pov, target = pov] = cast;
  const [sequence, feature, resolve] = events[event];
  const dice = streamOf(seed, 'director', event);
  const side = dice() < 0.5 ? -1 : 1;
  const times = cutTimes(sequence, duration, seed, event);
  if (rhythm !== 'classic') {
    const jitter = streamOf(seed, 'rhythm', event);
    rhythms[rhythm].forEach((fraction, i) => {
      times[i + 1] = Math.round((fraction + (jitter() - 0.5) * 0.05) * duration * 1000);
    });
  }
  const reveal = treatment === 'intimidation' ? 'low' : treatment === 'wonder' ? 'profile' : feature;
  const frames =
    rhythm === 'withhold'
      ? ['profile', 'close', 'low']
      : [dice() < 0.5 ? 'wide' : 'corner', reveal === 'over' && target === pov ? 'close' : reveal, resolve];
  // A shared action needs both silhouettes. A single low angle can hide the partner behind the lead.
  const paired =
    intent.rhythm && rhythm !== 'withhold' && cast.length > 1 && ['boss-entrance', 'transformation'].includes(event);
  if (paired) {
    frames[1] = treatment === 'wonder' ? 'two' : 'low';
    frames[2] = treatment === 'classic' ? 'close' : 'profile';
  }
  return frames.map((frame, i) => {
    const on =
      rhythm === 'withhold'
        ? [pov]
        : paired && i === 1
          ? [pov, target]
          : i === 0 || frame === 'wide'
            ? cast.slice()
            : frame === 'over'
              ? [target, pov]
              : [i === 1 || event === 'transformation' ? target : pov];
    const fov = Math.round((frame === 'close' ? 39 : frame === 'wide' ? 58 : 49) + dice() * 8);
    return {
      shot: {
        frame,
        on,
        side,
        fov,
        move: i === 1 ? 'push' : i === 2 && frame === 'wide' ? 'pull' : 'hold',
        ...(frame === 'close' ? { lookH: 1.52 } : {}),
      },
      for: (times[i + 1] - times[i]) / 1000,
    };
  });
}
