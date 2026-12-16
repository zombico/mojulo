// The same constraints at the game decision and the standalone score doors.
export function cueTuning(spec) {
  const out = {};
  if (spec.bpm !== undefined) {
    if (!Number.isInteger(spec.bpm) || spec.bpm < 40 || spec.bpm > 220)
      throw Error('bpm must be an integer from 40 to 220');
    out.bpm = spec.bpm;
  }
  if (spec.mix !== undefined) {
    const m = spec.mix;
    if (!m || typeof m !== 'object' || Array.isArray(m) ||
      Object.entries(m).some(([key,v])=> !/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(key) ||
        !Number.isFinite(v) || v < -24 || v > 0))
      throw Error('mix needs part names and trims from -24 to 0 dB');
    out.mix = {...m};
  }
  return out;
}
