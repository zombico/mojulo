// Work in output ticks after the authored time map. Never cross a source cut.
import { streamOf } from '../city/plan/dice.js';
import { projectPoint } from './frame.js';

export function readSakuga(value) {
  if (value === true) value = {};
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !['intensity', 'impactFrames', 'smear', 'cuts'].includes(k))
  )
    throw Error('invalid cinema.sakuga');
  const { intensity = 0.85, impactFrames = true, smear = true, cuts = true } = value;
  if (
    !Number.isFinite(intensity) ||
    intensity < 0 ||
    intensity > 1 ||
    ![impactFrames, smear, cuts].every((v) => typeof v === 'boolean')
  )
    throw Error('sakuga needs intensity 0–1 and boolean impactFrames, smear and cuts');
  return { intensity, impactFrames, smear, cuts };
}

// A swept strip between adjacent poses, in world space. The source bones stay untouched.
export function skeletalSmear(before, after, chains, fill = '#ffe993') {
  const faces = [];
  for (const chain of chains)
    for (let j = 1; j < chain.length; j++) {
      const a = chain[j - 1],
        b = chain[j];
      const corners = [before[a], before[b], after[b], after[a]];
      if (!corners.every((p) => p?.length === 3 && p.every(Number.isFinite))) continue;
      const delta = Math.hypot(...after[b].map((v, k) => v - before[b][k]));
      if (delta < 1e-5) continue;
      faces.push({ corners, fill });
    }
  return faces;
}

export function directFrames(frames, plan, fps, indices) {
  const { sakuga: settings, events, seed } = plan.cinema;
  if (!settings.intensity) return frames;
  let previousImpact = -Infinity;
  const sources = plan.shots.filter((s) => !s.cue);
  for (let lo = 0; lo < frames.length;) {
    let hi = lo + 1;
    while (hi < frames.length && indices[hi] === indices[lo]) hi++;
    const source = sources[indices[lo]];
    const marks = [];
    for (const [index, e] of events.entries()) {
      if (e.at < source.span[0] || e.at >= source.span[1]) continue;
      let tick = lo;
      while (tick + 1 < hi && frames[tick].world_t < e.at) tick++;
      const rng = streamOf(seed, 'sakuga-edit', index);
      const hold = Math.round((0.11 + 0.12 * rng()) * fps * settings.intensity);
      const graphic = settings.impactFrames && tick - previousImpact >= Math.ceil(fps * 0.5);
      if (graphic) previousImpact = tick;
      marks.push({
        tick,
        e,
        index,
        hold,
        graphic,
        zoom: 0.43 + 0.26 * rng(),
        insert: 6 + Math.floor(rng() * 4),
        negative: rng() < 0.5,
      });
    }
    if (!marks.length) {
      if (!source.time && !source.grain) {
        const stride = Math.max(1, Math.round(fps / 8));
        for (let i = lo; i < hi - 1; i++) {
          const f = frames[i];
          f.camera_t ??= f.world_t;
          f.world_t = frames[i - ((i - lo) % stride)].world_t;
        }
      }
      lo = hi;
      continue;
    }
    const original = frames.slice(lo, hi).map((f) => f.world_t);
    let held = lo,
      which = 0;
    for (let i = lo; i < hi; i++) {
      while (which + 1 < marks.length && i > (marks[which].tick + marks[which + 1].tick) / 2) {
        which++;
        held = i;
      }
      const m = marks[which],
        d = i - m.tick,
        u = (d * 24) / fps;
      const f = frames[i],
        w = f.worldFraming;
      const hold = d >= 0 && d < m.hold;
      const step = Math.max(1, Math.round((fps / 24) * (u < -10 ? 3 : u < -4 || u > 6 ? 2 : 1)));
      // Respect explicit holds, grain and speed maps. Keep the last sampled instant exact.
      if (!source.time && !source.grain && i < hi - 1) {
        if (d === 0 || (!hold && (i - held >= step || d === m.hold))) held = i;
        f.camera_t ??= original[i - lo];
        f.world_t = hold || d === 0 ? m.e.at : original[held - lo];
        // Repay the held ticks gradually, landing exactly at the next cut.
        if (d >= m.hold && d > 0 && m.hold > 1) {
          const end = marks[which + 1] ? Math.floor((m.tick + marks[which + 1].tick) / 2) : hi - 1;
          const left = m.tick + m.hold - 1;
          const fraction = Math.min(1, Math.max(0, (held - left) / Math.max(1, end - left)));
          f.world_t = +(m.e.at + (original[end - lo] - m.e.at) * fraction).toFixed(4);
        }
      }
      const beat = { event: m.index, phase: hold ? 'hold' : u < -4 ? 'anticipation' : u < 0 ? 'rush' : 'release' };
      const cam = { pos: w.cameraPosition, look: w.lookAt, hfov: w.horizontalFov, roll: f.roll };
      const p = projectPoint(cam, m.e.point, { aspect: 1 });
      if (p && Math.abs(p.u - 0.5) < 0.5 && Math.abs(p.v - 0.5) < 0.5) {
        if (settings.cuts && ((u >= -m.insert && u < -4) || (u >= -2 && u < 4))) {
          const close = u >= -2;
          const factor = 1 - settings.intensity * (close ? m.zoom : 0.29);
          w.horizontalFov = Math.max(8, w.horizontalFov * factor);
          w.lookAt = w.lookAt.map((x, k) => x + (m.e.point[k] - x) * (close ? 0.92 : 0.65));
          beat.insert = close ? 'impact' : 'detail';
        }
        if (m.graphic && d === 0) beat.ink = m.negative ? 'reverse' : 'positive';
        if (settings.smear && u < 0 && u >= -2) beat.smear = true;
      }
      f.sakuga = beat;
    }
    lo = hi;
  }
  return frames;
}
