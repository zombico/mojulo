// Compare complete cuts so the camera stays on one side of the action.
// Return framing words that can be changed before committing the plan.
import { normalizeShoot } from './plan.js';
import { solveFraming } from './framing.js';
import { projectPoint, frameRead, ASPECT, FIGURE_H } from './frame.js';
import { cameraAt, compileCamera } from './sample.js';
import { faceSight } from './clearance.js';
import { boardFrame } from './scout-board.js';
import { sequences, timeCuts } from './scout-cuts.js';

function fixedGroup(faces, group, heading) {
  const lo = [Infinity, Infinity, Infinity],
    hi = lo.map((x) => -x);
  for (const f of faces)
    if (f.group === group)
      for (const p of f.corners)
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], p[i]);
          hi[i] = Math.max(hi[i], p[i]);
        }
  const [len, wid, hgt] = hi.map((x, i) => x - lo[i]);
  if (!(hgt > 0)) throw new Error('scout.group needs a named static face group with height');
  const pos = [lo[0] + len / 2, lo[1] + wid / 2, lo[2]];
  return { kind: 'object', box: { len, wid, hgt }, at: () => ({ pos, heading: (heading * Math.PI) / 180 }) };
}

// Fit the bounding corners for full-object views. A height-only fit can
// clip a long facade or a car, especially on portrait screens.
function fitObject(frame, subject, aspect) {
  const { pos, heading } = subject.at(0);
  const { len, wid, hgt } = subject.box;
  const solved = solveFraming(frame, { pos, heading, height: hgt }, { aspect });
  const hfov = (360 / Math.PI) * Math.atan(18 / solved.focal_mm);
  const look = [pos[0], pos[1], pos[2] + hgt * 0.5];
  const offset = solved.pos.map((v, i) => v - solved.poi[i]);
  const corners = [];
  for (const x of [-len / 2, len / 2])
    for (const y of [-wid / 2, wid / 2]) for (const z of [0, hgt]) corners.push([pos[0] + x, pos[1] + y, pos[2] + z]);
  const margin = { fs: 0.09, ws: 0.22, ews: 0.33 }[frame.size];
  for (let scale = 1; scale < 1e6; scale *= 1.08) {
    const eye = look.map((x, i) => x + offset[i] * scale);
    if (
      corners.every((p) => {
        const uv = projectPoint({ pos: eye, look, hfov }, p, { aspect });
        return uv && Math.min(uv.u, uv.v, 1 - uv.u, 1 - uv.v) >= margin;
      })
    )
      return { pos: eye, poi: look, focal_mm: solved.focal_mm };
  }
  throw new Error('object too wide to frame');
}

export function scoutShots(options = {}, { subjects, faces = [], metersPerUnit = 1, aspect = ASPECT } = {}) {
  const { on, group, heading = 0, start = 0, seconds = 6, side, preset = 'classic', gestures, motion, fill } = options;
  if (group && on !== undefined) throw new Error('scout takes one subject: on or group');
  if (!Number.isFinite(heading) || !Object.hasOwn(sequences, preset)) throw new Error('invalid scout heading or preset');
  if (fill !== undefined && !/^#[0-9a-f]{6}$/i.test(fill)) throw new Error('scout.fill expects #rrggbb');
  if (group !== undefined && (typeof group !== 'string' || !group)) throw new Error('scout.group expects a name');
  const subject = group ? fixedGroup(faces, group, heading) : subjects?.get(on);
  if (!subject) throw new Error('scout.on needs a subject id from shoot: {}');
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(seconds) || seconds < 1 || seconds > 60)
    throw new Error('scout needs a nonnegative start and 1–60 seconds');
  if (side !== undefined && !['left', 'right'].includes(side)) throw new Error('scout.side is left or right');
  const sight = faceSight(group ? faces.filter((f) => f.group !== group) : faces);
  const ctx = { subjects, metersPerUnit, aspect };
  const figure = ['walker', 'entity', 'figure'].includes(subject.kind);
  const height = subject.box?.hgt ?? FIGURE_H / metersPerUnit;
  const [fractions, ...beats] = sequences[preset];
  const { cuts, decisions } = timeCuts(subject, start, seconds, fractions, gestures, motion);
  const target = group ? { on: subject.at().pos, height: height * metersPerUnit, heading } : { on };
  const scene = { faces, subject, height, group, aspect, fill };
  // Don't allocate multiple projected copies of a whole metropolis.
  const visual = faces.length <= 30000 && aspect >= 0.25 && aspect <= 4;
  function evaluate(hand) {
    const sign = hand === 'left' ? 1 : -1;
    const raw = {
      cameras: beats.map(([id, scale, angle, degrees], i) => {
        const size =
          !figure && preset === 'classic' ? ['ws', 'fs', 'mls'][i] : !figure && ['cu', 'mcu'].includes(scale) ? 'ms' : scale;
        const frame = { ...target, size, angle, side: sign * degrees, place: figure ? 'lead' : 'centre' };
        const key = group && ['fs', 'ws', 'ews'].includes(size) ? fitObject(frame, subject, aspect) : { frame };
        return { id, keys: [{ t: cuts[i], ...key }] };
      }),
      shots: beats.map(([name], i) => ({ name, camera: name, span: cuts.slice(i, i + 2) })),
    };
    const { plan, warnings } = normalizeShoot(raw, ctx);
    if (plan?.shots.length !== beats.length) throw new Error('Cannot frame scout: ' + warnings.join(', '));
    const composition = frameRead(plan, ctx);
    const blocked = [],
      readings = [];
    for (const shot of plan.shots) {
      const track = compileCamera(
        plan.cameras.find((c) => c.id === shot.camera),
        ctx,
      );
      for (const fraction of [0, 0.25, 0.5, 0.75, 0.999]) {
        const t = shot.span[0] + (shot.span[1] - shot.span[0]) * fraction;
        const cam = cameraAt(track, t);
        const aim = [...subject.at(t).pos];
        aim[2] += height * (figure ? 0.92 : 0.5);
        const hit = sight(cam.pos, aim);
        if (hit >= 0 && hit < 0.9) blocked.push({ shot: shot.name, t });
        if (visual && fraction === 0.5) {
          const m = boardFrame(cam, t, scene).metrics;
          const score = m.coverage
            ? Math.round(
                100 *
                  (0.45 * m.separation +
                    0.3 * m.contrast +
                    0.2 * Math.max(0, 1 - 5 * m.clutter) +
                    0.05 * Math.min(1, m.foreground / 0.08)),
              )
            : 0;
          readings.push({ shot: shot.name, ...m, score });
        }
      }
    }
    const score = visual ? Math.round(readings.reduce((sum, r) => sum + r.score, 0) / readings.length) : null;
    return { side: hand, blocked, notes: composition.notes, warnings, score, readings, plan: raw, composition };
  }
  const takes = (side ? [side] : ['left', 'right']).map(evaluate);
  takes.sort((a, b) => a.blocked.length - b.blocked.length || a.notes.length - b.notes.length || b.score - a.score);
  const { plan, composition } = takes[0];
  return {
    side: takes[0].side,
    preset,
    decisions,
    plan,
    composition,
    comparisons: takes.map(({ side, blocked, notes, warnings, score, readings }) => ({
      side,
      blocked,
      notes,
      warnings,
      score,
      readings,
    })),
    advice:
      'Fewest blocked samples, then fewest composition notes, then highest midpoint score. Static faces only, live actors at spawn. ' +
      (visual
        ? group
          ? 'Flat colours.'
          : 'Motion uses a proxy silhouette and estimated colour.'
        : 'Visual pass skipped: over 30000 faces or aspect outside 1:4 to 4:1.'),
  };
}

// Render only the selected take. Moving subjects get extra samples at a
// detected cut or on a risky shot. Static groups need one frame per angle.
export async function scoutPreview(result, options, ctx) {
  const { group, heading = 0, on, fill } = options;
  const { faces = [], subjects, metersPerUnit = 1, aspect = ASPECT } = ctx;
  const best = result.comparisons[0];
  if (best.score === null) return { skipped: result.advice };
  const subject = group ? fixedGroup(faces, group, heading) : subjects.get(on);
  const height = subject.box?.hgt ?? FIGURE_H / metersPerUnit;
  const { plan } = normalizeShoot(result.plan, ctx);
  const { default: sharp } = await import('sharp');
  const { composeContactSheet } = await import('../../motion/contact-sheet.js');
  const rows = [],
    pngs = [];
  let width, frameHeight;
  for (const [i, shot] of plan.shots.entries()) {
    const track = compileCamera(
      plan.cameras.find((c) => c.id === shot.camera),
      ctx,
    );
    const risk =
      best.blocked.some((b) => b.shot === shot.name) ||
      best.readings[i].score < 45 ||
      result.decisions.slice(Math.max(0, i - 1), i + 1).some((d) => d.reason !== 'rhythm');
    const samples = group || subject.live ? [0.5] : risk ? [0, 0.5, 0.999] : [0, 0.999];
    const frames = [];
    for (const fraction of samples) {
      const t = shot.span[0] + fraction * (shot.span[1] - shot.span[0]);
      const f = boardFrame(cameraAt(track, t), t, { faces, subject, height, group, aspect, fill }, 480);
      width = f.width;
      frameHeight = f.height;
      pngs.push(
        await sharp(f.rgb, { raw: { width, height: f.height, channels: 3 } })
          .png()
          .toBuffer(),
      );
      frames.push({ at: fraction === 0 ? 'start' : fraction === 0.5 ? 'middle' : 'end', world_t: t });
    }
    rows.push({
      shot: shot.name,
      camera: result.plan.cameras[i].keys[0].frame?.size ?? sequences[result.preset][i + 1][1],
      frames,
      notes: [],
    });
  }
  const png = await composeContactSheet(rows, pngs, {
    width,
    height: frameHeight,
    cell: Math.min(width, 420),
    thirds: false,
  });
  return { png, rows, frames: pngs.length };
}
