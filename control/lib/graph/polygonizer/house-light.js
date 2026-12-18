// Z up, outward world normals, directions TOWARD the source. Linear RGB gains.
// GeoCube cast values are artistic display multipliers. Decode those separately
// from surface albedo, then expose linear channels to live and baked consumers.
const grey = (x) => [x, x, x];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function unit(v) {
  const length = Math.hypot(...v);
  if (v.length !== 3 || !Number.isFinite(length) || length < 1e-9)
    throw Error('Expected a nonzero finite direction');
  return v.map((x) => x / length);
}
export const linear = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
export const display = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
export const sandToWorld = ([x, y, z]) => [x, -z, y];
export const worldToSand = ([x, y, z]) => [x, z, -y];

export function resolveHouseLight(source, overrides = {}) {
  const cast = source.cast;
  const toLight = unit(overrides.toLight ?? source.toLight);
  const channel = (name, fallback) => {
    const v = overrides[name] ?? (cast ? cast[name].map(linear) : fallback);
    if (!Array.isArray(v) || v.length !== 3 || !v.every((x) => Number.isFinite(x) && x >= 0))
      throw Error('Invalid house light ' + name);
    return [...v];
  };
  const ambient = channel('ambient', grey(linear(source.ambient)));
  const key = channel(
    'key',
    ambient.map((x) => Math.max(0, linear(source.ambient + source.diffuse) - x)),
  );
  const bounce = channel('bounce', grey(0));
  return { ...source, toLight, dir: toLight.map((x) => -x), house: { key, ambient, bounce } };
}

// Preserve the legacy shelf's relative lit and shade strengths. Multiplying
// incident colour keeps a matte object blue under a blue moon.
export function surfaceResponse(normal, light, material = {}, visibility = 1, occlusion = 1, view = null) {
  const n = unit(normal),
    { key, ambient, bounce } = light.house;
  const down = 0.5 - 0.5 * (light.up ? dot(n,light.up) : n[2]),
    m = material ?? {};
  let facing = Math.max(0, dot(n, light.toLight));
  const steps = m.cel || (light.bands && light.bands - 1);
  if (steps) facing = Math.round(facing * steps) / steps;
  const fill = light.fillDiffuse ? light.fillDiffuse * Math.max(0, dot(n, light.fillToLight)) : 0;
  const direct = key.map((x) => (x * facing * visibility * (m.diffuse ?? 0.6)) / 0.6);
  const indirect = ambient.map((x, i) => ((x + bounce[i] * down + fill) * occlusion * (m.ambient ?? 0.46)) / 0.46);
  let gloss = 0;
  if (view && Math.hypot(...view) > 1e-9 && m.specular && facing > 0) {
    const h = unit(view).map((v, i) => v + light.toLight[i]);
    if (Math.hypot(...h) > 1e-9) gloss = m.specular * Math.max(0, dot(n, unit(h))) ** (m.shininess || 16);
  }
  const specular = key.map((x) => x * visibility * gloss);
  return { direct, indirect, specular, visibility };
}

// Colour inputs and outputs here are linear. An authored shade is intrinsic
// artwork, independent of the key visibility supplied by the caller.
export function shadeSurface(
  { normal, albedo, material, view, visibility = 1, occlusion = 1, authoredShade = 1 },
  light,
) {
  const channels = surfaceResponse(normal, light, material, visibility, occlusion, view);
  const { direct, indirect, specular } = channels;
  const e = material?.emissive ?? 0;
  const rgb = albedo.map(
    (x, i) => x * authoredShade * ((direct[i] + indirect[i]) * (1 - e) + e) + specular[i] * (1 - e),
  );
  return { ...channels, rgb };
}
export function houseRgb(rgb, normal, light, material, view) {
  const albedo = rgb.map((x) => linear(x / 255));
  return shadeSurface({ albedo, normal, material, view }, light).rgb.map((x) => 255 * display(x));
}

// A fitted grain may retain source lighting. The strength dial interpolates
// toward the Sand harness's conservative local contrast correction.
export function sandPigment(rgb, mean, strength = 1) {
  const gain = Math.min(1.28, Math.max(0.79, 0.55 + 0.22 / Math.max(0.1, mean)));
  return rgb.map((x) => linear(Math.min(1, x * (1 + strength * (gain - 1)))));
}

// Single-bounce estimate for renderers without a full irradiance solve.
export function floorBounce(floor, key, ambient) {
  return floor.map((v, i) => 0.28 * v * (key[i] + ambient[i]));
}
