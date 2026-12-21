// Shared rBrush geometry. Both vector expansion and pigment transfer use these functions.
import { normalize, dot } from '../neo-rembrandt/geometry.js';

export function rBrush2DProfileConfig(profile) {
  const configs = {
    'ink-pen': {
      width: 9,
      points: 28,
      noise: 0.16,
      taper: 0.35,
      pressure: [0.86, 1.08],
      opacity: 0.92,
      blur: 0.18,
      ink: '#19140f',
      loadCount: 5,
      loadJitter: 0.18,
      loadAlignment: 0.9,
      loadOpacity: 0.22,
      loadStrokeScale: 0.11,
      chiselAngle: 0,
      chiselStrength: 0,
    },
    'brush-pen': {
      width: 16,
      points: 38,
      noise: 0.28,
      taper: 0.55,
      pressure: [0.72, 1.28],
      opacity: 0.88,
      blur: 0.28,
      ink: '#1c130f',
      loadCount: 10,
      loadJitter: 0.28,
      loadAlignment: 0.84,
      loadOpacity: 0.26,
      loadStrokeScale: 0.09,
      chiselAngle: 0,
      chiselStrength: 0,
    },
    'dry-brush': {
      width: 18,
      points: 44,
      noise: 0.72,
      taper: 0.48,
      pressure: [0.46, 1.18],
      opacity: 0.62,
      blur: 0.08,
      ink: '#2a1d15',
      loadCount: 18,
      loadJitter: 0.42,
      loadAlignment: 0.76,
      loadOpacity: 0.36,
      loadStrokeScale: 0.08,
      chiselAngle: 0,
      chiselStrength: 0,
    },
    marker: {
      width: 20,
      points: 30,
      noise: 0.06,
      taper: 0.12,
      pressure: [0.94, 1.04],
      opacity: 0.52,
      blur: 0.22,
      ink: '#314f7a',
      loadCount: 3,
      loadJitter: 0.1,
      loadAlignment: 0.96,
      loadOpacity: 0.12,
      loadStrokeScale: 0.08,
      chiselAngle: 0,
      chiselStrength: 0,
    },
    calligraphy: {
      width: 18,
      points: 36,
      noise: 0.1,
      taper: 0.32,
      pressure: [0.78, 1.12],
      opacity: 0.9,
      blur: 0.1,
      ink: '#211711',
      loadCount: 4,
      loadJitter: 0.12,
      loadAlignment: 0.95,
      loadOpacity: 0.16,
      loadStrokeScale: 0.08,
      chiselAngle: -0.72,
      chiselStrength: 0.55,
    },
  };
  return configs[profile] || configs['ink-pen'];
}

export function rBrush2DStrokeEnvelope({ points, width, samples, noise, taper, pressure, seed, chiselAngle = 0, chiselStrength = 0 }) {
  const left = [];
  const right = [];
  const nib = [Math.cos(chiselAngle), Math.sin(chiselAngle)];
  for (let i = 0; i < samples; i++) {
    const u = samples === 1 ? 0.5 : i / (samples - 1);
    const sample = sampleGesture(points, u);
    if (!sample) continue;
    const normal = normalize([-sample.tangent[1], sample.tangent[0]]);
    const endTaper = lerp(1 - taper, 1, Math.sin(u * Math.PI));
    const pressureT = lerp(pressure[0], pressure[1], 0.5 + 0.5 * deterministicWave(seed, 15, u * Math.PI * 2));
    const chiselT = chiselStrength
      ? lerp(1 - chiselStrength * 0.45, 1 + chiselStrength * 0.5, Math.abs(dot(sample.tangent, nib)))
      : 1;
    const edgeNoise = deterministicWave(seed, i + 31, u * Math.PI * 4) * width * noise * 0.18;
    const half = Math.max((width * 0.5 * endTaper * pressureT * chiselT) + edgeNoise, 0.2);
    left.push([roundPoint(sample.point[0] + normal[0] * half), roundPoint(sample.point[1] + normal[1] * half)]);
    right.push([roundPoint(sample.point[0] - normal[0] * half), roundPoint(sample.point[1] - normal[1] * half)]);
  }
  return { points: [...left, ...right.reverse()], left, right };
}

export function sampleGesture(points, t) {
  const clean = points.filter(
    (p) => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]),
  );
  if (clean.length < 2) return null;
  const clampedT = clamp(t, 0, 1);
  const segments = [];
  let total = 0;
  for (let i = 0; i < clean.length - 1; i++) {
    const a = clean[i];
    const b = clean[i + 1];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length <= 1e-9) continue;
    segments.push({ a, b, length });
    total += length;
  }
  if (!segments.length) return null;

  let remaining = clampedT * total;
  for (const segment of segments) {
    if (remaining > segment.length) {
      remaining -= segment.length;
      continue;
    }
    const localT = segment.length <= 1e-9 ? 0 : remaining / segment.length;
    return {
      point: [
        segment.a[0] + (segment.b[0] - segment.a[0]) * localT,
        segment.a[1] + (segment.b[1] - segment.a[1]) * localT,
      ],
      tangent: normalize([segment.b[0] - segment.a[0], segment.b[1] - segment.a[1]]),
    };
  }

  const last = segments[segments.length - 1];
  return {
    point: last.b,
    tangent: normalize([last.b[0] - last.a[0], last.b[1] - last.a[1]]),
  };
}

export function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function deterministicWave(seed, index, t) {
  const a = ((seed % 17) + 3) * 0.017;
  const b = ((seed % 29) + 5) * 0.013;
  const c = ((seed % 37) + 7) * 0.011;
  return (
    Math.sin(t * 3 + seed * a + index * 0.13) * 0.48 +
    Math.sin(t * 5 + seed * b) * 0.32 +
    Math.cos(t * 2 + seed * c) * 0.2
  );
}

export function roundPoint(n) {
  return Math.round(n * 100) / 100;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
