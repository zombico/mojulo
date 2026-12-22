// Extracted from Mojulo actor/tracks.js and actor/body.js. See README for provenance.
export const FPS = 30;
const smooth = (u) => u * u * (3 - 2 * u);
/** a track's value at t (keys sorted by t), eased key to key (smoothstep); `dflt` for a track with no key */
export function trackAt(keys, t, dflt = 0) {
  if (!keys?.length) return dflt;
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) if (t <= keys[i].t) { const a = keys[i - 1], b = keys[i], u = (t - a.t) / Math.max(1e-6, b.t - a.t); return a.v + (b.v - a.v) * smooth(u); }
  return keys.at(-1).v;
}

export function poseAt(take,t){
 return take.sample(t)
}
export function actClip(take) {
  const fn = (u) => poseAt(take, u * take.seconds);
  fn.keys = Math.max(2, Math.round(take.seconds * FPS) + 1);
  fn.once = true;
  return fn;
}

