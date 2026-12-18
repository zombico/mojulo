import { actingAt } from './acting.js';
// A rig is a performance source on the same event clock as held drawings.
// Switching a pass at a cut never restarts its clip.
export const rigRegisters = Object.freeze(['cel', 'world']);
export function rigRegister(name) {
  if (name === 'cels') return 'cel';
  if (!rigRegisters.includes(name)) throw Error('rigRegister must be cel or world');
  return name;
}
export function rigTracks(event, bible) {
  if (event.rigs === undefined) return [];
  if (!Array.isArray(event.rigs)) throw Error('Expected an array of rig tracks');
  const tracks = [];
  for (const cue of event.rigs) {
    const { who, clip, start = 0, end = event.frames, depth = 2, step = 1, register } = cue ?? {};
    const model = Object.hasOwn(bible.cast, who) && bible.cast[who];
    if (
      !model?.rig?.ref ||
      typeof model.rig.ref !== 'string' ||
      !model.rig.ref.trim() ||
      !model.identity ||
      !model.revision
    )
      throw Error('Missing rig for ' + who);
    if (typeof clip !== 'string' || !clip.trim()) throw Error('Missing rig clip for ' + who);
    if (
      ![start, end, step].every(Number.isSafeInteger) ||
      start < 0 ||
      end > event.frames ||
      end <= start ||
      step < 1 ||
      !Number.isFinite(depth)
    )
      throw Error('Invalid rig timing or depth for ' + who);
    if (event.tracks?.[who] || tracks.some((t) => t.who === who && start < t.end && end > t.start))
      throw Error('Overlapping performance for ' + who);
    tracks.push({
      who,
      ref: model.rig.ref,
      ...(characterRegister(model.rig) ? { native: characterRegister(model.rig) } : {}),
      revision: model.revision,
      clip,
      start,
      end,
      step,
      depth,
      ...(register !== undefined ? { register: rigRegister(register) } : {}),
    });
  }
  return tracks;
}
export function rigsAt(event, shot, frame) {
  return event.rigs
    .filter((t) => frame >= t.start && frame < t.end)
    .map((t) => {
      const local = frame - t.start,
        sample = local - (local % t.step);
      return {
        ...t,
        ...(Object.hasOwn(event.acting ?? {}, t.who)
          ? { acting: actingAt(event.acting[t.who], t.start + sample) }
          : {}),
        register: t.register ?? shot?.rigRegister ?? event.rigRegister ?? t.native ?? 'cel',
        sample,
        phase: sample / Math.max(1, t.end - t.start - 1),
      };
    });
}

export function characterRegister(model) {
  if (model?.form === 'realistic' || model?.head === 'relational') return 'world';
  return model?.head === 'anime' ? 'cel' : null;
}
