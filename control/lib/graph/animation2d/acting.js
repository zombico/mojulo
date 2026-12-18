const pair = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
export function gazeAt(eyes, target, focus = 106) {
  if (!pair(target) || !Number.isFinite(focus) || focus <= 0 || !Array.isArray(eyes)) throw Error('Invalid gaze');
  return eyes.map((eye) => {
    if (!Array.isArray(eye) || eye.length !== 8) throw Error('Invalid eye map');
    const [path, x, y, rx, ry, mx, my, roll] = eye;
    if (
      typeof path !== 'string' ||
      !path.trim() ||
      !eye.slice(1).every(Number.isFinite) ||
      rx <= 0 ||
      ry <= 0 ||
      mx < 0 ||
      my < 0
    )
      throw Error('Invalid eye aperture');
    const u = target[0] - x,
      v = target[1] - y,
      d = Math.hypot(u, v, focus);
    return { path, center: [x + (mx * u) / d, y + (my * v) / d], radii: [rx, ry], roll };
  });
}
export function actingTracks(event) {
  const tracks = event.acting ?? {};
  if (typeof tracks !== 'object' || Array.isArray(tracks)) throw Error('Expected actor tracks');
  for (const [actor, list] of Object.entries(tracks)) {
    if (
      (!Object.hasOwn(event.tracks ?? {}, actor) && !event.rigs?.some((r) => r.who === actor)) ||
      !Array.isArray(list) ||
      !list.length ||
      list[0]?.frame !== 0
    )
      throw Error('Expected actor and first cue at zero');
    list.forEach((cue, i) => {
      if (!Number.isSafeInteger(cue?.frame) || cue.frame >= event.frames || (i && cue.frame <= list[i - 1].frame))
        throw Error('Invalid acting cue time');
      if (cue.target !== undefined && !pair(cue.target)) throw Error('Invalid target');
      for (const k of ['blink', 'mouth', 'brow'])
        if (cue[k] !== undefined && (!Number.isFinite(cue[k]) || cue[k] > 1 || cue[k] < (k === 'brow' ? -1 : 0)))
          throw Error('Invalid ' + k);
    });
  }
  return tracks;
}
export function actingAt(list, frame) {
  const state = { blink: 0, mouth: 0, brow: 0 };
  for (const cue of list) {
    if (cue.frame > frame) break;
    for (const k of ['target', 'mouth', 'blink', 'brow']) if (cue[k] !== undefined) state[k] = cue[k];
  }
  return state;
}
