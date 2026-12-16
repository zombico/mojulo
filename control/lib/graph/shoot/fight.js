// Paired blocking for the camera department. Variation is sampled per beat,
// never per frame. Every camera stays on one side of the actors' shared axis.
import { cinemaPlan, treatments } from './cinema.js';
import { streamOf } from '../city/plan/dice.js';
import { joints, placed, dummyFaces } from './action-pose.js';
import { fit } from './action-camera.js';
import { projectPoint, FIGURE_H } from './frame.js';
import { faceSight } from './clearance.js';
import { timeCuts } from './scout-cuts.js';

const beats = [
  ['face-off', 'ready', 'ready', [30, 38, 46], 0.135],
  ['exchange', 'reach', 'cover', [36, 50, 62], 0.07],
  ['response', 'recoil', 'return', [28, 40, 55], 0.085],
];
const rad = Math.PI / 180;
export function pairAt(options, ctx, index, t) {
  const { subjects, metersPerUnit = 1 } = ctx;
  const actors = [options.on, options.against].map((id, i) => {
    const subject = subjects?.get(id);
    if (!subject || !['walker', 'entity', 'figure'].includes(subject.kind))
      throw new Error('fight needs two figure subjects: on and against');
    const height = subject.box?.hgt ?? FIGURE_H / metersPerUnit;
    const state = subject.at(t);
    const pose = options.pairs?.[index]?.[i] ?? beats[index][1 + i];
    return { state, points: joints(pose, height), height, fill: i ? '#35d5db' : options.fill };
  });
  const [a, b] = actors.map((x) => x.state.pos);
  const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
  if (Math.hypot(b[1] - a[1], b[0] - a[0]) < 0.001 / metersPerUnit) throw new Error('fight needs distinct actor marks');
  // The dummy faces its scene partner. This never edits actor animation.
  actors.forEach((actor, i) => {
    actor.state = { ...actor.state, heading: heading + i * Math.PI };
  });
  const points = {};
  actors.forEach(({ state, points: p }, i) => {
    for (const [name, v] of Object.entries(p)) points[i + name] = placed(v, state);
  });
  return { actors, heading, points, height: Math.max(...actors.map((a) => a.height)), floor: Math.min(a[2], b[2]) };
}

export function pairFaces(options, ctx, index, t) {
  return pairAt(options, ctx, index, t).actors.flatMap((a) => dummyFaces(a.points, a.state, a.height, a.fill));
}

export function fightScout(options, ctx) {
  const { on, against, side, seed = 0, start = 0, seconds = 6, pairs } = options;
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new Error('fight seed must be a uint32');
  if (!against || on === against || options.action || options.group)
    throw new Error('fight needs distinct on and against IDs, without group or action');
  if (
    pairs !== undefined &&
    (!Array.isArray(pairs) || pairs.length !== 3 || pairs.some((p) => !Array.isArray(p) || p.length !== 2))
  )
    throw new Error('pairs needs three pairs of poses');
  pairAt(options, ctx, 0, start);
  const sight = faceSight(ctx.faces);
  const { cuts, decisions } = timeCuts(ctx.subjects.get(on), start, seconds, options.direction?.timing ?? [0.31, 0.64], options.gestures, options.motion);
  const cinema = options.cinema ? cinemaPlan({ seed, ...options.cinema }) : undefined;
  const treatment = cinema && treatments[cinema.style];
  const samples = beats.map((_, i) =>
    [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const t = cuts[i] + (cuts[i + 1] - cuts[i]) * f;
      return { t, ...pairAt(options, ctx, i, t) };
    }),
  );
  function take(hand) {
    const sign = hand === 'left' ? 1 : -1;
    const cameras = [],
      shots = [],
      readings = [],
      blocked = [];
    let previous;
    for (const [i, [name, , , lenses, margin]] of beats.entries()) {
      const dice = streamOf(seed, 'fight-camera', name);
      const preferred = 40 + 100 * dice() + (options.direction?.offset ?? 0),
        tilt = -12 + 32 * dice() + (options.direction?.style === 'heroic' ? -9 : 0);
      const mm = lenses[Math.floor(dice() * lenses.length)];
      const pad = margin + 0.035 * dice();
      // Draw one smooth arc per shot. Limit angular velocity for short beats.
      const motion = streamOf(seed, 'fight-motion', name);
      const arc =
        (treatment?.arc ?? 1) * (motion() < 0.5 ? -1 : 1) * Math.min(9 + motion() * 17, 16 * (cuts[i + 1] - cuts[i]));
      const pull = (motion() < 0.5 ? -1 : 1) * (0.02 + 0.04 * motion());
      const lift = (motion() - 0.5) * 8;
      const candidates = [];
      for (const az of [40, 52, 64, 76, 90, 104, 116, 128, 140])
        for (const el of [-12, -5, 2, 10, 20]) {
          const hits = [],
            keys = [];
          let separation = 1,
            visibility = 1;
          for (const { t, points, heading, height, floor } of samples[i]) {
            const focus = Object.fromEntries(Object.entries(points).filter(([k]) => i !== 1 || !/(Leg|Foot|Toes)$/.test(k)));
            const phase = (t - cuts[i]) / (cuts[i + 1] - cuts[i]);
            const eased = phase * phase * (3 - 2 * phase) - 0.5;
            const cam = fit(
              focus,
              height,
              ctx.aspect,
              heading + sign * (az + arc * eased) * rad,
              (el + lift * eased) * rad,
              mm,
              pad + pull * eased,
              0,
            );
            if (cam.pos[2] < floor + 0.045 * height) break;
            const project = (k) => projectPoint(cam, points[k], { aspect: ctx.aspect });
            const heads = [project('0head'), project('1head')];
            const gap = (heads[0].u - heads[1].u) * sign;
            if (gap < 0.085) break;
            separation = Math.min(separation, gap);
            for (const k of ['0head', '1head', '0chest', '1chest']) {
              const hit = sight(cam.pos, points[k]);
              if (hit >= 0 && hit < 0.94) hits.push({ shot: name, t, joint: k });
            }
            for (const h of heads)
              for (const k of ['0leftHand', '0rightHand', '1leftHand', '1rightHand']) {
                const p = project(k);
                visibility = Math.min(visibility, Math.hypot((h.u - p.u) * ctx.aspect, h.v - p.v) / 0.15);
              }
            keys.push({ t, pos: cam.pos, poi: cam.look, focal_mm: mm });
          }
          if (keys.length !== samples[i].length) continue;
          const jump = previous !== undefined && Math.abs(previous - (az - arc / 2)) < 30;
          const score =
            0.28 * visibility +
            0.38 * Math.min(1, separation / 0.36) -
            0.004 * Math.abs(az - preferred) -
            0.008 * Math.abs(el - tilt) -
            (jump ? 0.25 : 0);
          candidates.push({ keys, hits, score, az, el, mm, arc, lift, pull, separation, visibility });
        }
      candidates.sort((a, b) => a.hits.length - b.hits.length || b.score - a.score);
      if (!candidates.length) throw new Error('No separated fight view. Check marks and aspect.');
      const { keys, hits, ...reading } = candidates[0];
      previous = reading.az + arc / 2;
      cameras.push({ id: name, path: 'linear', keys });
      shots.push({ name, camera: name, span: cuts.slice(i, i + 2) });
      readings.push({ shot: name, ...reading });
      blocked.push(...hits);
    }
    return {
      side: hand,
      blocked,
      readings,
      score: readings.reduce((s, r) => s + r.score, 0),
      plan: { cameras, shots, ...(cinema ? { cinema } : {}) },
    };
  }
  const hands = side ? [side] : streamOf(seed, 'fight-side')() < 0.5 ? ['left', 'right'] : ['right', 'left'];
  const takes = hands.map(take).sort((a, b) => a.blocked.length - b.blocked.length || b.score - a.score);
  const { plan, side: chosen } = takes[0];
  return {
    seed,
    preset: 'fight',
    side: chosen,
    decisions,
    plan,
    comparisons: takes.map(({ plan, ...rest }) => rest),
    advice:
      'Paired dummies face each other. Five marks per shot, live actors at spawn. Check crossings and actual acting before rendering. No animation changes.',
  };
}
