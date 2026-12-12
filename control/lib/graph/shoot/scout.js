// Compare complete cuts so the camera stays on one side of the action.
// Return framing words that can be changed before committing the plan.
import { normalizeShoot } from './plan.js';
import { frameRead, ASPECT, FIGURE_H } from './frame.js';
import { cameraAt, compileCamera } from './sample.js';
import { faceSight } from './clearance.js';

export function scoutShots({ on, start = 0, seconds = 6, side } = {}, {
  subjects, faces = [], metersPerUnit = 1, aspect = ASPECT,
} = {}) {
  const subject = subjects?.get(on);
  if (!subject) throw new Error('scout.on needs a subject id from shoot: {}');
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(seconds) || seconds < 1 || seconds > 60)
    throw new Error('scout needs a nonnegative start and 1–60 seconds');
  if (side !== undefined && !['left', 'right'].includes(side)) throw new Error('scout.side is left or right');
  const sight = faceSight(faces);
  const ctx = { subjects, metersPerUnit, aspect };
  const figure = ['walker', 'entity', 'figure'].includes(subject.kind);
  const height = subject.box?.hgt ?? FIGURE_H / metersPerUnit;
  const cuts = [0, 0.3, 0.7, 1].map(f => start + f * seconds);
  function evaluate(hand) {
    const beats = [
      ['establish', 'ws', 'high', 40],
      ['track', figure ? 'ms' : 'fs', 'eye', 85],
      ['resolve', figure ? 'cu' : 'mls', 'eye', 25],
    ];
    const sign = hand === 'left' ? 1 : -1;
    const raw = {
      cameras: beats.map(([id, size, angle, degrees], i) => ({
        id, keys: [{ t: cuts[i], frame: { on, size, angle, side: sign * degrees, place: 'lead' } }],
      })),
      shots: beats.map(([name], i) => ({ name, camera: name, span: cuts.slice(i, i + 2) })),
    };
    const { plan, warnings } = normalizeShoot(raw, ctx);
    if (plan?.shots.length !== beats.length) throw new Error('Cannot frame scout: ' + warnings.join(', '));
    const composition = frameRead(plan, ctx);
    const blocked = [];
    for (const shot of plan.shots) {
      const track = compileCamera(plan.cameras.find(c => c.id === shot.camera), ctx);
      for (const fraction of [0, .25, .5, .75, .999]) {
        const t = shot.span[0] + (shot.span[1] - shot.span[0]) * fraction;
        const eye = cameraAt(track, t).pos;
        // Lead room shifts the optical axis. Test the subject itself.
        const target = [...subject.at(t).pos];
        target[2] += height * (figure ? 0.92 : 0.5);
        const hit = sight(eye, target);
        if (hit >= 0 && hit < 0.9) blocked.push({ shot: shot.name, t });
      }
    }
    return { side: hand, blocked, notes: composition.notes, warnings, plan: raw, composition };
  }
  const takes = (side ? [side] : ['left', 'right']).map(evaluate);
  takes.sort((a, b) => a.blocked.length - b.blocked.length || a.notes.length - b.notes.length);
  const { plan, composition } = takes[0];
  return {
    side: takes[0].side, plan, composition,
    comparisons: takes.map(({ side, blocked, notes, warnings }) => ({ side, blocked, notes, warnings })),
    advice: 'Fewest blocked samples, then fewest composition notes. Static faces only, live actors at spawn. Inspect a contact sheet for actual visibility and timing.',
  };
}
