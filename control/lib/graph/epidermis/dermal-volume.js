// The full beard grows down from the chin and stays close to the cheek.
// Distances are in the head chart's metre frame, before the hero is scaled.
const ramp = t => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

export const isFullBeard = D => (D.beardStyle?.style ?? D.beardStyle) === 'full';

export function beardDrape({ chin, corner, jaw, lengths }) {
  const width = Math.max(0.01, Math.abs(jaw[0]));
  const height = Math.max(0.01, corner[2] - chin[2]);
  const drop = Math.min(0.045, lengths.chin * 0.00067);
  const cheek = Math.min(0.010, lengths.cheek * 0.00034);
  return (p, normal, reach, fade) => {
    const side = ramp(Math.abs(p[0]) / width);
    const lower = ramp((corner[2] - p[2]) / height);
    const front = ramp((p[1] - jaw[1]) / Math.max(0.01, chin[1] - jaw[1]));
    const hang = lower * (1 - 0.45 * side) * front;
    const depth = Math.min(0.014, reach * 0.45 + cheek * (0.42 + 0.58 * lower)) * fade;
    const azimuth = Math.atan2(p[0], p[1] - jaw[1]);
    const wave = 0.06 * Math.sin(20 * azimuth) + 0.045 * Math.sin(37 * azimuth + 1);
    const swing = hang * fade * drop * (1 + wave);
    return [
      p[0] + depth * (normal[0] * 0.42 + 0.58 * p[0] / width),
      p[1] + depth * (0.4 * normal[1] + 0.6 * front) + 0.12 * swing,
      p[2] + depth * normal[2] * 0.25 - swing,
    ];
  };
}
