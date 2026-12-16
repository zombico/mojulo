// Pose-space soft tissue study, +Y forward and +Z up. Approximate contact
// by the closing angle between the thigh and chest, independent of pelvic
// pitch. Call once per side, passing that thigh's lift and the total
// forward chest lean in radians. Apply to body vertices before lumbar bend.
import { hipRoot } from './hip-rotor.js';

function ease(v) {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
}

export function hipContact(hip, span, lift, lean, flex) {
  const load = ease((lift + lean - 1.55) / 0.73) * ease((lift - 0.72) / 0.68);
  // Retain support at the root as the pelvis rolls under the torso.
  const support = flex + load * Math.max(0, 1.76 - flex);
  return (rest, rotated) => {
    const q = hipRoot(rest, rotated, hip, span, support);
    if (!load) return q;
    const [x, y, z] = rest;
    const h = (z - hip[2]) / span;
    if (h <= -1.15 || h >= 1.22 || y <= hip[1] - 0.09 * span) return q;
    const side = Math.abs(x / hip[0]);
    const pressure = load * ease((y - hip[1] + 0.09 * span) / (0.33 * span))
      * (1 - ease((side - 1.15) / 0.8));
    const abdomen = ease((h + 0.1) / 0.49) * ease((1.22 - h) / 0.68);
    const thigh = ease((-h - 0.05) / 0.32) * ease((h + 1.15) / 0.74) * ease(side / 0.65);
    const amount = span * pressure;
    return [
      q[0] + amount * 0.042 * (abdomen + thigh) * Math.sign(x) * ease(side),
      q[1] + amount * (0.102 * abdomen - 0.036 * thigh),
      q[2] - amount * (0.066 * abdomen + 0.018 * thigh),
    ];
  };
}
