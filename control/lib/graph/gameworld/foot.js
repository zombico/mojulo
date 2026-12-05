/**
 * HOW THE HERO GOES ON FOOT (a world's `foot`): a person's pace and weight, over the hero's platform rule. Without it a
 * played city's hero is an arcade runner, at its full run the frame a key goes down (the city's run, 5.5 m/s and up),
 * stopped dead the frame it comes up, spun on the spot at one rate whatever its pace. A PERSON jogs on the key, sprints
 * with Shift held (the sprint's own clip), walks with Z, and carries its weight: it takes a couple of steps to reach its
 * pace and a step or two to stop (`accel`, `decel`, the rule's DRIVE), its turn builds and settles rather than snapping
 * (`turnAccel`), and it turns wider the faster it goes (`turnRun`, the turn at the sprint's speed). Its clips keep pace
 * with the ground at every speed (their cadence the drive's speed over their stride), so a start is a few quickening
 * steps and a stop a few slowing ones.
 *
 *   foot: 'person' | { from?: 'person', jog?, sprint?, walk?, accel?, decel?, turn?, turnRun?, turnAccel? }
 *     jog       m/s, the run on the key (W)            sprint   m/s, Shift held (forward)      walk   m/s, Z held
 *     accel     m/s², how fast the pace builds          decel    m/s², how fast it is shed
 *     turn      rad/s, the turn at rest (A / D)         turnRun  rad/s, the turn at the sprint's speed
 *     turnAccel rad/s², how fast the turn builds and settles
 *
 *   FOOT                   the presets, by word
 *   readFoot(v)            → the foot, its numbers whole | null; refused (malformed) with the words it takes
 *   footRule(F)            → the platform rule's fields (speed, sprintSpeed, walkSpeed, accel, decel, turn, turnRun,
 *                            turnAccel): laid over the hero's own (gameworld/levels.js)
 *
 * Pure, no dice.
 */

// a person in a city: a jog of under 4 m/s, a sprint of 6.5 (the run the city's long streets used to ask of every key
// press), a walk of 1.5; up to the jog in about half a second, stopped in about a third; a turn of about 150° a second
// standing, built in a fifth of a second, a little over half that at a sprint
export const FOOT = Object.freeze({
  person: Object.freeze({ jog: 3.8, sprint: 6.5, walk: 1.5, accel: 8, decel: 12, turn: 2.6, turnRun: 1.5, turnAccel: 14 }),
});
const NUMS = Object.freeze({ jog: [1, 12], sprint: [1.5, 15], walk: [0.5, 3], accel: [1, 120], decel: [1, 120], turn: [0.5, 12], turnRun: [0.3, 12], turnAccel: [2, 200] });
const KEYS = ['from', ...Object.keys(NUMS)];
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const err = (m) => new Error(`gameworld: foot${m}`);

export function readFoot(v) {
  if (v === undefined || v === null || v === false) return null;
  const F = typeof v === 'string' ? { from: v } : v;
  if (!isObj(F)) throw err(` is a word (${Object.keys(FOOT).join(', ')}) or { ${KEYS.join('?, ')}? }: how the hero goes on foot`);
  for (const k of Object.keys(F)) if (!KEYS.includes(k)) throw err(`.${k} is not part of how the hero goes on foot (${KEYS.join(', ')})`);
  const from = F.from ?? 'person';
  if (!FOOT[from]) throw err(`.from is ${Object.keys(FOOT).join(', ')}`);
  const out = { ...FOOT[from] };
  for (const [k, [lo, hi]] of Object.entries(NUMS)) {
    if (F[k] === undefined) continue;
    if (!(typeof F[k] === 'number' && F[k] >= lo && F[k] <= hi)) throw err(`.${k} is a number from ${lo} to ${hi}`);
    out[k] = F[k];
  }
  if (!(out.walk < out.jog && out.jog < out.sprint)) throw err(': a walk is slower than the jog, and the jog than the sprint');
  return out;
}

export function footRule(F) {
  if (!F) return null;
  return { speed: F.jog, sprintSpeed: F.sprint, walkSpeed: F.walk, accel: F.accel, decel: F.decel, turn: F.turn, turnRun: F.turnRun, turnAccel: F.turnAccel };
}
