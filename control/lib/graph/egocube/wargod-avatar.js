// EgoCube advisory layer. A directed lesson overrides the character sheet.
export const schools = {
  Sentinel: ['boxing', 'combatives', 'AL BM BL AH', 'Recover behind the lead hand after the hook.'],
  Duelist: ['karate', 'savate', 'AL BM AM AH', 'Re-chamber the kick before settling back into guard.'],
  Conqueror: ['muay-thai', 'brawler', 'AL BM AM BH', 'Return the rear shoulder after the haymaker.'],
  Dancer: ['capoeira', 'kung-fu', 'BL AM BH AH', 'Complete the turn and find the guard without an extra sway.'],
};
const byRole = { frontline: 'Sentinel', flanker: 'Dancer', ranged: 'Duelist', controller: 'Conqueror' };
export function wargodOf(f = {}, input = {}) {
  const training = f.wargod ?? {};
  const style = input.style ?? training.style ?? byRole[f.role] ?? 'Sentinel';
  if (f.role === 'non-combatant' && !input.style) return null;
  if (!Object.hasOwn(schools, style)) throw Error('Unknown school');
  const xp = input.xp ?? training.xp ?? 0;
  if (!Number.isInteger(xp) || xp < 0) throw RangeError('Expected nonnegative integer practice points');
  const rank = xp >= 100 ? 2 : xp >= 40 ? 1 : 0;
  const [a, b, pattern, lesson] = schools[style];
  const focus = [
    'Reduce the wind-up while keeping the striking line.',
    lesson,
    'Maintain form while changing distance.',
  ][rank];
  return {
    style,
    xp,
    rank,
    level: ['Initiate', 'Practised', 'Adept'][rank],
    next: rank === 2 ? null : [40, 100][rank] - xp,
    focus,
    traditions: [a, b],
    pattern: pattern.split(' '),
    blend: [0.18, 0.28, 0.36][rank],
    windup: [1.22, 1.08, 1][rank],
    recovery: [1.32, 1.13, 1][rank],
    excess: [1, 0.42, 0][rank],
  };
}
// External rehearsal supplies observations. Deliberately no passive XP for time.
export function practice(w, { onLine, balanced, returned }) {
  if (![onLine, balanced, returned].every((x) => typeof x === 'boolean'))
    throw TypeError('Three drill observations required');
  const earned = onLine && balanced && returned ? 10 : 0;
  return {
    wargod: { style: w.style, xp: w.xp + earned },
    earned,
    suggestion: !balanced
      ? 'Hold the finish over the supporting foot.'
      : !onLine
        ? 'Repeat the strike on the target line.'
        : !returned
          ? schools[w.style][3]
          : wargodOf({}, { style: w.style, xp: w.xp + earned }).focus,
  };
}
