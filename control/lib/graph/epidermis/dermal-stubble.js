import { hash3, vnoise } from '../era/dirt.js';

const clamp = x => Math.max(0, Math.min(1, x));

// Fixed head-chart coordinates, in mm. Density changes the contribution
// of each follicle without rescaling the field at the edges of the beard.
export function stubbleAt(X, Y, density, length, texel, seed, flow) {
  if (density <= 0 || length <= 0) return 0;
  const patch = vnoise(X / 4, Y / 4, seed + 83);
  const mass = Math.min(1.45, density / 55) * (0.78 + 0.4 * patch);
  const growth = clamp(length / 4);
  const shadow = mass * growth * growth * (0.32 + 0.14 * patch);
  const mean = shadow + mass * growth * 0.24;
  if (texel >= 1.1) return clamp(mean);
  const x = X / 1.5, y = Y / 1.5;
  const angle = flow + (patch - 0.5) * 0.6;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  let coverage = 0;
  // Two independently placed hairs per cell. Project onto each shaft
  // and narrow its radius toward the tip, filtering at the atlas scale.
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
      for (let k = 0; k < 2; k++) {
        const s = seed + k * 101;
        const dx = (x - i - hash3(i, j, s)) * 1.5;
        const dy = (y - j - hash3(i, j, s + 1)) * 1.5;
        if (dx * dx + dy * dy > 2.25) continue;
        const tilt = (hash3(i, j, s + 2) - 0.5) * 0.92;
        const norm = 1 / Math.sqrt(1 + tilt * tilt);
        const along = ((sin + tilt * cos) * dx + (cos - tilt * sin) * dy) * norm;
        const half = 0.06 + growth * (0.4 + 0.58 * hash3(i, j, s + 3));
        const t = clamp(0.5 + along / (2 * half));
        const a = (2 * t - 1) * half;
        const d = Math.sqrt(Math.max(0, dx * dx + dy * dy + a * (a - 2 * along)));
        const radius = (0.07 + growth * 0.17) * (1.15 - 0.75 * t);
        const opacity = clamp((radius - d) / texel + 0.5) * Math.min(1, 2 * radius / texel);
        coverage += (1 - coverage) * opacity * (0.72 + 0.28 * hash3(i, j, s + 4));
      }
    }
  }
  const fine = shadow + (1 - shadow) * coverage * Math.min(1, mass * (0.8 + 0.55 * growth));
  return clamp(fine + (mean - fine) * clamp((texel - 0.65) / 0.45));
}
