// Resolve independent treatment strengths per role. Order is shared with WGSL.
export const roles = Object.freeze(['cast', 'props', 'room', 'vista']);
const looks = {
  continuous: [0, 0, 0, 0],
  animation: [1, 0, 0, 0.95],
  pigment: [0, 1, 0, 0.17],
  sculpt: [0, 0, 1, 0.04],
};
export const ensemble = Object.freeze({ cast: 'animation', props: 'sculpt', room: 'pigment', vista: 'pigment' });
export function depiction(spec = 'continuous') {
  const recipe = typeof spec === 'string' ? { all: spec } : spec;
  for (const key of Object.keys(recipe))
    if (key !== 'all' && !roles.includes(key)) throw Error('Unknown depiction role ' + key);
  return Object.fromEntries(
    roles.map((role) => {
      const choice = recipe[role] ?? recipe.all ?? 'continuous';
      // Keep the role-aware treatment intact through recipe round trips.
      if (choice === 'imperfect-cel' || choice === 'cels') return [role, 'cels'];
      if (choice === 'anime') return [role, choice];
      const values = typeof choice === 'string' ? looks[choice] : choice;
      if (
        !Array.isArray(values) ||
        values.length !== 4 ||
        values.some((x) => !Number.isFinite(x) || x < 0 || x > 1) ||
        values[0] + values[1] + values[2] > 1.000001
      )
        throw Error('Invalid depiction for ' + role);
      return [role, [...values]];
    }),
  );
}
export const jawPresets = Object.freeze({
  faithful: Object.freeze({ shadow: 0.16, angle: 0.15, ink: 0.22 }),
  soft: Object.freeze({ shadow: 0.45, angle: 0, ink: 0.38 }),
  graphic: Object.freeze({ shadow: 1, angle: 1, ink: 1 }),
});
export function jawSettings(input = {}) {
  const result = { ...jawPresets.faithful };
  for (const [k, v] of Object.entries(input)) {
    if (!Object.hasOwn(result, k) || !Number.isFinite(v) || v < 0 || v > 1)
      throw Error('Invalid jaw setting ' + k);
    result[k] = v;
  }
  return result;
}
export function packDepiction(recipe, cut = 0, separation = 1, jaw) {
  const planes = depiction(recipe);
  const mask = roles.reduce(
    (bits, r, i) => bits | (planes[r] === 'anime' ? 1 << i : planes[r] === 'cels' ? 16 << i : 0),
    0,
  );
  if (!Number.isFinite(separation) || separation < 0 || separation > 1)
    throw Error('Background separation must be in [0,1]');
  // The Cels cast has no blend weights. Use its plane for drawing controls.
  if (planes.cast === 'cels') {
    const { shadow, angle, ink } = jawSettings(jaw);
    planes.cast = [shadow, angle, ink, 0];
  }
  return new Float32Array([
    ...roles.flatMap((r) => (typeof planes[r] === 'string' ? looks.continuous : planes[r])),
    cut,
    0,
    mask,
    mask ? separation : 0,
  ]);
}
