// Compile phrase contours into the same dynamics lanes a musician can edit.
// Boundaries are bar numbers, so a meter change or tempo ramp stays on the score.
import { buildBeatsKernel } from './beats-kernel.js';

const { scoreClock } = buildBeatsKernel();
const shapes = {
  intimate: [0.52, 0.93, 0.43],
  cinematic: [0.46, 1, 0.63],
  swing: [0.67, 0.95, 0.56],
  drive: [0.72, 1, 0.68],
};
const weights = { melody: 1, support: 0.62, pulse: 0.36, fixed: 0 };
export function checkExpression(m, errors) {
  const x = m.expression;
  if (x === undefined) return;
  if (m.kind !== 'beats-composition' || !x || typeof x.style !== 'string' || !Object.hasOwn(shapes, x.style)) {
    errors.push('expression needs a composition and style intimate, cinematic, swing or drive');
    return;
  }
  if (!Array.isArray(x.bars) || x.bars.length < 2 || x.bars[0] !== 0 ||
      x.bars.some((b, i) => !Number.isSafeInteger(b) || (i && b <= x.bars[i - 1]))) {
    errors.push('expression.bars must be increasing bar boundaries from zero, e.g. [0, 2, 4, 8]');
  }
  if (x.roles !== undefined && (!x.roles || typeof x.roles !== 'object' || Array.isArray(x.roles) ||
      Object.entries(x.roles).some(([name, role]) => !Array.isArray(m.parts) || !m.parts.some((p) => p?.name === name) ||
        typeof role !== 'string' || !Object.hasOwn(weights, role)))) {
    errors.push('expression.roles maps part names to melody, support, pulse or fixed');
  }
}

export function applyExpression(m) {
  const x = m.expression;
  if (!x) return;
  const clock = scoreClock(m);
  const [start, high, end] = shapes[x.style];
  const bars = x.bars.map((b) => clock.bar(b)[0]);
  for (const part of m.parts) {
    if (part.cue || part.gesture || part.dynamics) continue;
    const name = part.name, voice = part.patch || '';
    const role = Object.hasOwn(x.roles || {}, name) ? x.roles[name]
      : /drum|perc|kit|kick|snare/i.test(voice) ? 'fixed'
      : /bass|pulse|ground|motion/i.test(name + ' ' + voice) ? 'pulse'
      : /pad|harmony|chord|support/i.test(name + ' ' + voice) ? 'support' : 'melody';
    if (!weights[role]) continue;
    const level = (v) => +(.8 + weights[role] * (v - .8)).toFixed(4);
    const lane = [];
    let from = level(start);
    for (let i = 1; i < bars.length; i++) {
      const at = bars[i - 1], span = bars[i] - at;
      // One longer arc across the piece. The penultimate phrase crests highest.
      const distance = Math.abs(i - Math.max(1, bars.length - 2));
      const crest = level(high - Math.min(.16, distance * .075));
      const landing = level(end + (i === bars.length - 1 ? 0 : .12));
      const rise = span * (x.style === 'drive' ? .75 : x.style === 'swing' ? .375 : .625);
      lane.push({ at, from, to: crest, over: rise }, { at: at + rise, from: crest, to: landing, over: span - rise });
      from = landing;
    }
    part.dynamics = lane;
  }
  delete m.expression;
}
