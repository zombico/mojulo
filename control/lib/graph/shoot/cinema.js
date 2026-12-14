// Pure shoot-plan vocabulary. Timing and framing are independent of the raster backend.
import { readSakuga } from './sakuga.js';
import { streamOf } from '../city/plan/dice.js';

export const treatments = {
  samurai: { speed: 0.52, kick: 0.009, count: 12, light: '#ffe1a0', ink: '#ad3127', grade: 'mono', arc: 0.38 },
  anime: { speed: 0.17, kick: 0.059, count: 48, light: '#fff088', ink: '#ff722b', grade: 'cel', arc: 1.16 },
  fantasy: { speed: 0.24, kick: 0.032, count: 64, light: '#bcffff', ink: '#67acff', grade: 'night', arc: 0.86 },
  realism: { speed: 0.82, kick: 0.012, count: 18, light: '#fff0c8', ink: '#ffa453', grade: 'film', arc: 0.6 },
  graphic: { speed: 0.21, kick: 0.045, count: 30, light: '#fff7c5', ink: '#ff4263', grade: 'print', arc: 1 },
};

export function cinemaPlan({ seed = 0, style, events, sakuga }) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new Error('cinema.seed needs a uint32');
  const names = Object.keys(treatments);
  if (sakuga) style ??= 'anime';
  style ??= names[Math.floor(streamOf(seed, 'cinema-style')() * names.length)];
  if (!Object.hasOwn(treatments, style)) throw new Error('unknown cinema style');
  if (!Array.isArray(events) || !events.length || events.length > 16) throw new Error('cinema needs 1–16 events');
  return {
    seed,
    ...(sakuga !== undefined && sakuga !== false ? { sakuga: readSakuga(sakuga) } : {}),
    style,
    events: events
      .map((e) => {
        if (
          !Number.isFinite(e?.at) ||
          e.at < 0 ||
          !Array.isArray(e.point) ||
          e.point.length !== 3 ||
          !e.point.every(Number.isFinite)
        )
          throw new Error('cinema event needs world seconds at and point [x,y,z]');
        if (
          e.trails !== undefined &&
          (!Array.isArray(e.trails) ||
            e.trails.length > 8 ||
            e.trails.some((p) => !Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)))
        )
          throw new Error('cinema trails need up to eight world points');
        if (
          e.sweeps !== undefined &&
          (!Array.isArray(e.sweeps) ||
            e.sweeps.length > 32 ||
            e.sweeps.some(
              (q) =>
                !Array.isArray(q) ||
                q.length !== 4 ||
                q.some((p) => !Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)),
            ))
        )
          throw Error('cinema sweeps take up to 32 world-space quads');
        return {
          ...(e.sweeps?.length ? { sweeps: e.sweeps.map((q) => q.map((p) => p.slice())) } : {}),
          at: e.at,
          point: [...e.point],
          ...(e.trails?.length ? { trails: e.trails.map((p) => p.slice()) } : {}),
        };
      })
      .sort((a, b) => a.at - b.at),
  };
}

// Derive ramps at playback so editing the event never leaves stale timing on disk.
// An authored time map always wins. Trim neighbouring windows at their midpoint.
export function cinemaTiming(shot, cinema) {
  if (!cinema || shot.time || cinema.sakuga) return shot;
  const [lo, hi] = shot.span;
  const events = cinema.events.filter((e) => e.at >= lo && e.at < hi);
  const time = [];
  for (const [i, { at }] of events.entries()) {
    const a = Math.max(lo, at - 0.095, i ? (events[i - 1].at + at) / 2 : lo);
    const b = Math.min(hi, at + 0.135, i + 1 < events.length ? (events[i + 1].at + at) / 2 : hi);
    if (b - a > 0.001)
      time.push({ span: [a, b], speed: treatments[cinema.style].speed, ramp: Math.min(0.055, (b - a) / 3) });
  }
  return time.length ? { ...shot, time } : shot;
}

// Damped lens impulse, kept continuous at the onset and independent of fps.
export function cinemaCamera(cam, t, cinema) {
  if (!cinema) return cam;
  let kick = 0;
  for (const { at } of cinema.events) {
    const dt = t - at;
    if (dt >= 0 && dt < 0.38) kick += Math.sin(dt * 35) * Math.exp(-dt * 12) * treatments[cinema.style].kick;
  }
  return kick ? { ...cam, hfov: cam.hfov * (1 - Math.max(-0.1, Math.min(0.1, kick))) } : cam;
}
