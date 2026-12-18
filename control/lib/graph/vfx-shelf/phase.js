// Self-contained for page emission. The cast retains the original spec and hit time.
// Advance both strands together so they stay opposite. A repeated authored event
// uses simulation time, never the presentation frame or a random global stream.
export function phaseAtCast(spec, t0) {
  if (spec.visualSeed === undefined) return spec;
  let h = (spec.visualSeed ^ Math.round(t0 * 1000)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  const offset = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  return { ...spec, strands: spec.strands.map(s => s.twist ? { ...s, phase: s.phase + offset } : s) };
}
