import { checkLight } from './lighting.js';

// A cut can interrupt a held drawing. Keep all cue times on the event clock.
export function coverage(event) {
  const cuts = event.shots;
  if (cuts === undefined) return [{ start: 0, end: event.frames, camera: event.camera, place: event.place }];
  if (!Array.isArray(cuts) || !cuts.length || cuts[0]?.start !== 0) throw Error('Start shots at zero in ' + event.id);
  return cuts.map((s, i) => {
    if (!Number.isSafeInteger(s?.start) || s.start >= event.frames || (i > 0 && s.start <= cuts[i - 1].start))
      throw Error('Invalid shot time in ' + event.id);
    if (typeof s.camera !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(s.camera))
      throw Error('Invalid camera in ' + event.id);
    if (s.light !== undefined) checkLight(s.light);
    if (s.views !== undefined) {
      if (!s.views || typeof s.views !== 'object' || Array.isArray(s.views)) throw Error('Expected shot view mappings');
      for (const [actor, map] of Object.entries(s.views)) {
        if (!Object.hasOwn(event.tracks ?? {}, actor) || !map || typeof map !== 'object' || Array.isArray(map))
          throw Error('Invalid shot mapping for ' + actor);
        for (const [from, to] of Object.entries(map)) {
          if (
            !Array.isArray(event.tracks[actor]) ||
            !event.tracks[actor].some((c) => c?.[1] === from) ||
            typeof to !== 'string'
          )
            throw Error('Unknown shot cue ' + from);
        }
      }
    }
    return {
      start: s.start,
      end: cuts[i + 1]?.start ?? event.frames,
      camera: s.camera,
      place: s.place === undefined ? event.place : s.place,
      views: s.views,
      light: s.light,
    };
  });
}

export function shotView(shot, actor, view) {
  const map = Object.hasOwn(shot.views ?? {}, actor) ? shot.views[actor] : null;
  return map && Object.hasOwn(map, view) ? map[view] : view;
}
