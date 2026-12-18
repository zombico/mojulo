import { jawPresets } from './depiction.js';
function presets(names, faithful, soft, graphic) {
  const make = (values) => Object.freeze(Object.fromEntries(names.map((name, i) => [name, values[i]])));
  return Object.freeze({ faithful: make(faithful), soft: make(soft), graphic: make(graphic) });
}
export const portraitPresets = Object.freeze({
  eyes: presets(['depth', 'glow', 'glint'], [0.5, 0.5, 0], [0.23, 0.6, 0.36], [0.88, 0.92, 0.84]),
  nose: presets(['width', 'length', 'ink'], [0.5, 0.5, 0.7], [0.4, 0.28, 0.37], [0.63, 0.94, 0.94]),
  cheekbones: presets(['plane', 'height', 'blush'], [0.5, 0.5, 0.47], [0.14, 0.39, 0.58], [0.89, 0.74, 0.35]),
  hair: presets(['contrast', 'band', 'shine'], [0.5, 0.5, 0.5], [0.29, 0.79, 0.32], [0.9, 0.36, 0.9]),
  jaw: jawPresets,
});
export function portraitSettings(input = {}) {
  const out = {};
  for (const [region, p] of Object.entries(portraitPresets)) out[region] = { ...p.faithful };
  for (const [region, values] of Object.entries(input)) {
    if (!Object.hasOwn(out, region) || !values || typeof values !== 'object' || Array.isArray(values))
      throw Error('Invalid portrait region ' + region);
    for (const [k, v] of Object.entries(values)) {
      if (!Object.hasOwn(out[region], k) || !Number.isFinite(v) || v < 0 || v > 1)
        throw Error('Invalid portrait setting ' + region + '.' + k);
      out[region][k] = v;
    }
  }
  return out;
}
// Each region occupies one aligned GPU vector. Jaw stays in the existing cast plane.
export function packPortrait(input) {
  const { eyes, nose, cheekbones, hair } = portraitSettings(input);
  return new Float32Array([
    eyes.depth,
    eyes.glow,
    eyes.glint,
    0,
    nose.width,
    nose.length,
    nose.ink,
    0,
    cheekbones.plane,
    cheekbones.height,
    cheekbones.blush,
    0,
    hair.contrast,
    hair.band,
    hair.shine,
    0,
  ]);
}
