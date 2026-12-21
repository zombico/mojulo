// Ownership comes from the visible plate. A foreground branch keeps its own colour
// even when the subject behind it is lifted.
import { linToOklab } from '../color-theorist/oklab.js';

function subjectId(scene, subject) {
  const matches = scene.standers.filter(s => s.id === subject || (s.name && s.name === subject));
  if (matches.length !== 1) throw Error('emphasis: use a unique stander name or numeric id');
  return matches[0].id;
}

export function directEmphasis(scene, seen, lab, options) {
  const { subject, lift = 0, warmth = 0, quiet = 0 } = options;
  if (Object.keys(options).some(k => !['subject', 'lift', 'warmth', 'quiet'].includes(k)) ||
      ![lift, warmth, quiet].every(Number.isFinite) || Math.abs(lift) > 1 || Math.abs(warmth) > 1 || quiet < 0 || quiet > 1)
    throw Error('emphasis: lift and warmth in [-1,1], quiet in [0,1]');
  const id = subjectId(scene, subject);
  if (!seen.owner.includes(id)) throw Error('emphasis: subject is outside the visible plate');
  if (!lift && !warmth && !quiet) return;
  // Compress the rest around its own mean, preserving the key of the landscape.
  let sum = 0, count = 0;
  for (let k = 0; k < seen.owner.length; k++) if (seen.owner[k] !== id) {
    sum += lab[3 * k];
    count++;
  }
  const mean = sum / Math.max(1, count);
  for (let k = 0; k < seen.owner.length; k++) {
    const i = 3 * k;
    if (seen.owner[k] === id) {
      lab[i] = Math.min(1, Math.max(0, lab[i] + .24 * lift));
      lab[i + 1] += .03 * warmth;
      lab[i + 2] += .09 * warmth;
    } else {
      lab[i] += (mean - lab[i]) * .65 * quiet;
      lab[i + 1] *= 1 - .85 * quiet;
      lab[i + 2] *= 1 - .85 * quiet;
    }
  }
}

const linear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;

// Measure across a few pixels of brush spill. Reject chords crossing a third
// object or returning to the subject. Each accepted pair starts inside it.
export function readEmphasis(scene, picture, painting, subject) {
  const id = subjectId(scene, subject), { w, h, seen } = picture, { rgb } = painting;
  if (painting.w !== w || painting.h !== h || rgb.length !== 3 * w * h) throw Error('emphasis: painting must match plate');
  const lab = k => linToOklab([linear(rgb[3*k]), linear(rgb[3*k+1]), linear(rgb[3*k+2])]);
  const reach = Math.max(2, Math.round(w / 300));
  let pixels = 0, pairs = 0, separation = 0, lift = 0;
  const directions = [[1,0], [-1,0], [0,1], [0,-1]];
  for (let k = 0; k < w * h; k++) {
    if (seen.owner[k] !== id) continue;
    pixels++;
    const x = k % w, y = Math.floor(k / w);
    for (const [dx, dy] of directions) {
      const step = dx + w * dy, other = seen.owner[k + step];
      if (other === id) continue;
      let valid = true;
      for (let j = 1 - reach; j <= reach; j++) {
        const u = x + j * dx, v = y + j * dy;
        if (u < 0 || u >= w || v < 0 || v >= h || seen.owner[k + j * step] !== (j <= 0 ? id : other)) {
          valid = false;
          break;
        }
      }
      if (!valid) continue;
      const a = lab(k + (1 - reach) * step), b = lab(k + reach * step);
      lift += a[0] - b[0];
      separation += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      pairs++;
    }
  }
  return { subject, pixels, pairs, separation: pairs ? separation / pairs : null, deltaL: pairs ? lift / pairs : null };
}
