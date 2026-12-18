// Temple coordinates, mm. Sign is relative to the weapon's guard axis.
import { overlap } from './contact.js';
export const surfaces = {
  sword: { kind: 'double edge', offset: 23, station: 0.72 },
  katana: { kind: 'single edge', offset: 23, station: 0.72 },
  axe: { kind: 'axe bit', offset: 171, inset: 68 },
  warhammer: { kind: 'hammer face', offset: 165, inset: 68 },
  spear: { kind: 'spear point', offset: 0, station: 1 },
};
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0),
  sub = (a, b) => a.map((x, i) => x - b[i]),
  add = (a, b, k) => a.map((x, i) => x + k * b[i]);
const unit = (a) => a.map((x) => x / (Math.hypot(...a) || 1));
const ease = (u) => {
  u = Math.max(0, Math.min(1, u));
  return u * u * (3 - 2 * u);
};
// Reuse groundfall, square the shoulders for a two-hand drive and hold the
// point on a horizontal line during extension. t is the 39-beat gesture clock.
export function thrust(t, center, z, normal, mid, p) {
  const d = ease((t - 12) / 11) * (1 - ease((t - 25) / 11));
  const k = ease((t - 13) / 5) * (1 - ease((t - 22) / 6));
  const yaw = 0.54 + 0.27 * d;
  for (const [side, sign] of [
    ['R', 1],
    ['L', -1],
  ])
    p['shoulder' + side] = add(mid, [Math.cos(yaw), Math.sin(yaw), 0], 182 * sign);
  const start = add(mid, [-230, 260 + 112 * d, -200], 1);
  const target = [-240, 460 + 370 * ease((t - 16) / 8), 1070];
  return { center: add(start, sub(target, start), k), z: [0, 1, 0], normal: [1, 0, 0], R: 0, L: 60 };
}
function station(f, s) {
  return add(f.p.fistR, sub(f.tip, f.p.fistR), s.station ?? 1 - s.inset / Math.hypot(...sub(f.tip, f.p.fistR)));
}
export function directStrike(frames, id, s = surfaces[id]) {
  if (!s || frames.length < 40) throw RangeError('Expected a supported surface and at least 40 poses');
  const end = frames.length - 1,
    lo = Math.ceil((end * 18) / 39),
    hi = Math.floor((end * 22) / 39);
  const roll = [],
    signs = [];
  for (let i = lo; i <= hi; i++) {
    const f = frames[i],
      v = sub(station(frames[i + 1], s), station(frames[i - 1], s));
    let a = Math.atan2(-dot(v, f.normal), -dot(v, f.guardAxis));
    const double = s.kind === 'double edge' || s.kind === 'hammer face',
      period = double ? Math.PI : 2 * Math.PI;
    a += period * Math.round(((roll[i - 1] ?? 0) - a) / period);
    roll[i] = id === 'spear' ? 0 : a;
    signs[i] = double && dot(v, f.guardAxis) * Math.cos(a) + dot(v, f.normal) * Math.sin(a) > 0 ? 1 : -1;
  }
  const out = frames.map((f, i) => {
    const j = Math.max(lo, Math.min(i, hi)),
      r = roll[j] * ease(i / lo) * ease((end - i) / (end - hi)),
      side = signs[j];
    const rot = (a) => f.guardAxis.map((x, k) => x * Math.cos(a) + f.normal[k] * Math.sin(a));
    const guardAxis = rot(r),
      normal = rot(r + Math.PI / 2),
      axis = unit(sub(f.tip, f.p.fistR));
    const direction = id === 'spear' ? axis : guardAxis.map((x) => x * side);
    const point = add(station(f, s), direction, s.offset);
    return {
      ...f,
      guardAxis,
      normal,
      strike: { kind: s.kind, point, direction, side, roll: r, active: i >= lo && i <= hi },
    };
  });
  for (let i = lo; i <= hi; i++) {
    const a = out[i].strike,
      v = sub(out[i + 1].strike.point, out[i - 1].strike.point),
      z = unit(sub(out[i].tip, out[i].p.fistR));
    const travel = id === 'spear' || id === 'warhammer' ? v : add(v, z, -dot(v, z));
    a.degrees = (Math.acos(Math.max(-1, Math.min(1, dot(unit(travel), a.direction)))) * 180) / Math.PI;
    a.eligible = dot(v, a.direction) > 0 && a.degrees <= (id === 'warhammer' ? 30 : 12);
  }
  return out;
}
// Sample the working geometry at ~10 mm spacing. The center station provides
// the roll cue, while each contact sample sweeps its own path.
export function strikeSamples(f) {
  const { kind, point, direction } = f.strike,
    axis = unit(sub(f.tip, f.p.fistR));
  const reach = Math.hypot(...sub(f.tip, f.p.fistR));
  const points = [point];
  if (kind === 'double edge' || kind === 'single edge') {
    for (let i = 0; i <= 90; i++) {
      const t = 106 + ((reach - 106) * i) / 90;
      const w = t <= reach * 0.8 ? 30 - (8 * (t - 106)) / (reach * 0.8 - 106) : (22 * (reach - t)) / (0.2 * reach);
      points.push(add(add(f.p.fistR, axis, t), direction, w));
    }
  } else if (kind === 'axe bit') {
    for (let i = -12; i <= 12; i++) {
      const u = i / 12;
      points.push(add(add(point, axis, 119 * u), direction, -30 * u * u));
    }
  } else if (kind === 'hammer face') {
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++)
        if (i * i + j * j <= 64) points.push(add(add(point, axis, i * 10), f.normal, j * 10));
  }
  return points;
}
// Reject backswings and inert parts. Caller owns target identity and hit deduplication.
export function strikeContact(prev, next, a, b, r) {
  const q = next.strike;
  if (!q?.active || !q.eligible || !prev?.strike || prev.strike.kind !== q.kind) return null;
  // Never connect opposite sides through the flat when the leading edge changes.
  if (prev.strike.side !== q.side) {
    if (q.kind !== 'double edge' && q.kind !== 'hammer face') return null;
    const direction = prev.guardAxis.map((x) => x * q.side);
    const shape = q.kind === 'double edge' ? surfaces.sword : surfaces.warhammer;
    prev = {
      ...prev,
      strike: { ...prev.strike, direction, point: add(station(prev, shape), direction, shape.offset) },
    };
  }
  const from = strikeSamples(prev),
    to = strikeSamples(next);
  let first = null;
  for (let i = 0; i < from.length; i++) {
    if (dot(sub(to[i], from[i]), q.direction) <= 0) continue;
    const hit = overlap(from[i], to[i], a, b, r);
    if (hit && (!first || hit.s < first.s)) first = { ...hit, kind: q.kind, sample: i };
  }
  return first;
}

// Attach an already aligned, double-edged rail pose to the same contact path.
export function swordSurface(f) {
  const s = surfaces.sword,
    side = f.leading || 1,
    direction = f.guardAxis.map((x) => x * side);
  const point = add(station(f, s), direction, s.offset);
  return {
    ...f,
    strike: {
      kind: s.kind,
      point,
      direction,
      side,
      active: f.active,
      degrees: f.errorDeg,
      eligible: f.active && f.errorDeg !== null && f.errorDeg <= 12,
    },
  };
}
