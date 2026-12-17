import { directStrike, thrust } from './strike-surface.js';
import { gripPose } from './grip.js';
import { sharedPose } from '../vajra/shared-grip.js';
import { weaponKeys } from './weapon-keys.js';
import { greatsword } from './greatsword.js';
import { slashStudy } from './gesture.js';
import { WEAPONS } from './versus-library.js';

const handTuning = {
  knife: { arc: 0.78, pitch: 6 },
  sword: { arc: 1, pitch: 0 },
  claws: { arc: 0.83, pitch: 0 },
  pipe: { arc: 0.95, pitch: 3 },
};
const define = (mode, form, seconds, load, release, carry, reach, pommel, spacing = 0, level = 3) =>
  Object.freeze({
    mode,
    form,
    seconds,
    beats: Object.freeze([0, load, release, carry, 1]),
    reach,
    pommel,
    spacing,
    level,
  });
export const weaponMotion = Object.freeze({
  knife: define('single', 'Short cut', 1.05, 0.27, 0.44, 0.62, 278, 92, 0, 1),
  sword: define('single', 'Diagonal cut', 1.3, 0.33, 0.51, 0.72, 830, 115),
  katana: define('paired', 'Drawing cut', 1.43, 0.36, 0.51, 0.75, 910, 224, 145),
  axe: define('paired', 'Hooking chop', 1.52, 0.38, 0.55, 0.73, 780, 332, 225),
  spear: define('paired', 'Driving sweep', 1.46, 0.31, 0.49, 0.7, 1140, 498, 325),
  staff: define('paired', 'Cross sweep', 1.47, 0.3, 0.47, 0.69, 825, 595, 310),
  claws: define('mounted', 'Rake', 1.0, 0.25, 0.43, 0.64, 184, 0, 0, 1),
  pipe: define('single', 'Club strike', 1.35, 0.36, 0.52, 0.72, 612, 106, 0, 2),
  greatsword: define(
    'paired',
    'Committed cut',
    1.56,
    13 / 39,
    20 / 39,
    28 / 39,
    greatsword.reach,
    greatsword.pommel,
    greatsword.spacing,
  ),
  warhammer: define('paired', 'Overhead crush', 1.79, 0.4, 0.57, 0.76, 905, 365, 252),
});
const along = (a, b, t) => a.map((x, i) => x + b[i] * t);
const dir = (a, b) => {
  const v = b.map((x, i) => x - a[i]);
  return v.map((x) => x / Math.hypot(...v));
};
export function weaponPose(f, t, id, target) {
  const spec = weaponMotion[id];
  if (!Object.hasOwn(weaponMotion, id)) throw RangeError('Unknown weapon ' + id);
  if (spec.mode === 'paired') return sharedPose(f, t, spec, weaponKeys[id], target);
  const p = { ...f.p },
    g = gripPose(p, t, spec.level, handTuning[id]),
    z = spec.mode === 'mounted' ? dir(p.wristR, p.fistR) : dir(p.fistR, g.tip);
  return {
    ...g,
    p,
    tip: along(p.fistR, z, spec.reach),
    butt: along(p.fistR, z, -spec.pommel),
    guardAxis: spec.mode === 'mounted' ? g.thumb : g.guardAxis,
  };
}
// Map the weapon's clock onto gesture samples. Piecewise Hermite keeps velocity continuous.
export function gestureTime(id, u) {
  const a = weaponMotion[id].beats,
    b = [0, 13, 20, 28, 39];
  u = Math.max(0, Math.min(1, u));
  let i = 0;
  while (i < 3 && u > a[i + 1]) i++;
  const rate = (j) => {
    const l = Math.max(0, j - 1),
      r = Math.min(4, j + 1);
    return (b[r] - b[l]) / (a[r] - a[l]);
  };
  const d = a[i + 1] - a[i],
    q = (u - a[i]) / d;
  return b[i] + q * q * (3 - 2 * q) * (b[i + 1] - b[i]) + q * (1 - q) * d * ((1 - q) * rate(i) - q * rate(i + 1));
}
export function compileWeaponMotion(pair, id, { steps = 156, source, surface = false } = {}) {
  if (!Object.hasOwn(weaponMotion, id) || !Number.isInteger(steps) || steps < 1)
    throw RangeError('Invalid motion recipe');
  const spec = surface && id === 'spear' ? { ...weaponMotion[id], form: 'Driving thrust' } : weaponMotion[id],
    row = (source ?? slashStudy(pair, steps))[spec.level];
  if (row.length !== steps + 1) throw RangeError('Pose count mismatch');
  let frames = row.map((f, i) => weaponPose(f, (i * 39) / steps, id, surface && id === 'spear' ? thrust : null));
  if (surface) frames = directStrike(frames, id);
  return {
    id,
    spec,
    legacy: WEAPONS[id] ?? null,
    frames,
    indexAt: (seconds) => Math.round((steps * gestureTime(id, seconds / spec.seconds)) / 39),
  };
}
