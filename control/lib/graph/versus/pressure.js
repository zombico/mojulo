// Ratios are authored gameplay values. Speed is projected onto the engagement line in m/s.
export function resistance({ mass = 75, rigidity = 0.6, brace = 0.6 } = {}, support = 1, approach = 0) {
  if (
    ![mass, rigidity, brace, support, approach].every(Number.isFinite) ||
    mass <= 0 ||
    [rigidity, brace, support].some((v) => v < 0 || v > 1)
  )
    throw RangeError('Invalid contact profile');
  return (
    mass *
    (0.55 + 0.65 * rigidity) *
    (0.6 + 0.55 * support) *
    (0.65 + 0.65 * brace) *
    (1 + 0.18 * Math.max(0, Math.min(3, approach)))
  );
}
export function negotiate(a, b) {
  if (!(a > 0 && b > 0)) throw RangeError('Positive resistance required');
  const share = Math.max(0.2, Math.min(0.8, b / (a + b)));
  return [share, 1 - share];
}
export const profiles = {
  Sentinel: { mass: 79, rigidity: 0.78, brace: 0.88 },
  Duelist: { mass: 71, rigidity: 0.55, brace: 0.57 },
  Conqueror: { mass: 94, rigidity: 0.86, brace: 0.82 },
  Dancer: { mass: 66, rigidity: 0.44, brace: 0.39 },
};
