// Inputs are the outputs of existing solvers. Work in world Z-up until the
// renderer boundary. Keep local lamps available to spatial renderers.
import { DEFAULT_LIGHT, FLAT_LIGHT, houseLight, hexToRgb } from '../polygonizer/vexar.js';
import { linear } from '../polygonizer/house-light.js';
import { falloff } from '../form/room-falloff.js';
import { pageLight } from './page-light.js';
const tint = (hex, gain) => hexToRgb(hex).map((c) => linear(c / 255) * gain);
const toward = (p, at) => p.map((v, k) => v - at[k]);

export function sceneHouseLight({
  unshaded,
  light,
  shot,
  portrait,
  form,
  cast,
  at = [0, 0, 0],
  overrides = {},
} = {}) {
  if (unshaded || light?.flat) return FLAT_LIGHT;
  let source = DEFAULT_LIGHT,
    from = 'studio',
    channels = {},
    lamps = [];
  if (light) {
    source = light;
    from = 'explicit';
    channels = light.house ?? {};
  } else if (shot) {
    from = 'shot';
    const gain = shot.key.energy / 300;
    channels = {
      toLight: toward(shot.key.pos, shot.subject),
      key: tint(shot.key.color, gain),
      ambient: tint(shot.fill.color, shot.fill.energy / 300),
    };
    lamps = [shot.key, shot.fill, shot.rim].filter(Boolean);
  } else if (form?.room && !form.room.sun) {
    from = 'room';
    lamps = form.room.lights ?? [];
    const ranked = lamps
      .map((l) => {
        const delta = toward(l.at, at),
          distance = Math.hypot(...delta);
        const fall = falloff(distance, l.radius, form.room.fall);
        return { delta, key: l.key.map((c) => c * fall), power: distance > 1e-6 ? Math.max(...l.key) * fall : 0 };
      })
      .sort((a, b) => b.power - a.power);
    const main = ranked[0];
    channels = { key: main?.power ? main.key : [0, 0, 0], ambient: form.room.ambient ?? [0, 0, 0] };
    if (main?.power) channels.toLight = main.delta;
  } else if (form && pageLight({ form }).from !== 'default') {
    const p = pageLight({ form });
    from = p.from;
    channels = { toLight: p.toLight, key: p.sun, ambient: p.ambient };
  } else if (cast) {
    source = cast;
    from = 'geocube';
    channels = cast.house ?? {};
  } else if (portrait) {
    const { key, fill, exposure = 1 } = portrait.rig ?? portrait;
    from = 'portrait';
    channels = {
      toLight: key.toLight,
      key: tint(key.color, key.intensity * exposure),
      ambient: tint(fill.sky, fill.intensity * exposure),
      bounce: tint(fill.ground, fill.intensity * exposure * 0.5),
    };
  }
  const solved = houseLight(source, { ...channels, ...overrides });
  return { ...solved, houseFrom: from, lamps: lamps.length ? lamps : (source.lamps ?? []) };
}
