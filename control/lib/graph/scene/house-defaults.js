import { sceneHouseLight } from './house-context.js';
import { pageLight, shadowToLight } from './page-light.js';
import { linear, display } from '../polygonizer/house-light.js';
import { hexToRgb, rgbToHex, newellNormal } from '../polygonizer/vexar.js';

const authored = [
  'light',
  'lights',
  'lighting',
  'shadows',
  'occlusion',
  'form',
  'hour',
  'finish',
  'unshaded',
  'toon',
  'look',
  'cast',
  'shot',
  'portrait',
  'bake',
  'ao',
  'sun',
  'sky',
  'weather',
  'groundShadows',
];
export function automaticHouse(m, opts = {}, p = {}) {
  if (
    !Array.isArray(p.faces) ||
    !p.faces.length ||
    !opts.live ||
    opts.houseLighting !== undefined ||
    opts.light != null ||
    opts.unshaded ||
    opts.handoff ||
    opts.paint ||
    opts.era != null ||
    opts.render ||
    opts.shadows != null ||
    opts.xr ||
    opts.shot ||
    opts.form ||
    opts.portrait
  )
    return null;
  const studio = m.kind === 'layered' || m.kind === 'vehicle-instance';
  const interior = m.kind === 'interior' || m.kind === 'store';
  const town = m.kind === 'geocube' && m.show === 'geotown' && typeof m.cube === 'string';
  if (!studio && !interior && !town) return null;
  if (
    [m, m.scene, m.house, m.geotown, m.recipe].some((v) => v && authored.some((k) => v[k] != null)) ||
    // On a hero these describe the body, not the scene's lighting or renderer.
    authored.some((k) => k !== 'cast' && k !== 'look' && k !== 'form' && m.hero?.[k] != null) ||
    m.hero?.geocube ||
    m.geocube ||
    m.entities ||
    m.motion ||
    m.screen ||
    m.era ||
    p.form ||
    p.shadows != null ||
    p.occlusion != null ||
    p.finish ||
    p.lightTier ||
    p.shot ||
    p.lights ||
    p.light?.flat ||
    p.light?.house ||
    p.light?.cast
  )
    return null;
  const source = town ? p.sky?.sun?.dir : null;
  if (town && !(Array.isArray(source) && source.length === 3 && source.every(Number.isFinite) && source[2] > 0.05))
    return null;
  // The workbench bake points below the horizon. Its old key cannot cast a floor shadow.
  // Keep its lateral direction and use an above-ground studio key for the live pass.
  const light = sceneHouseLight({
    overrides: source ? { toLight: source } : studio ? { toLight: [-0.4, 0.5, 0.76] } : {},
  });
  const direction = shadowToLight(pageLight({ light }));
  const profile = { toLight: direction, studio, indoor: interior, street: town };
  return {
    houseLighting: true,
    light,
    faces: finishBakedFaces(p.faces ?? [], profile),
    shadows: {
      hour: true,
      ...(interior ? { noCastGroups: ['shell:ceiling'] } : {}),
      toLight: direction,
      alpha: studio ? 0.24 : interior ? 0.27 : 0.25,
      mapSize: studio ? 1024 : 2048,
      fitMin: studio ? 0.5 : 2,
    },
    ...(!p.ao ? { occlusion: { strength: 0.44, reach: 0.14, samples: 8 } } : {}),
  };
}

// Baked colours already contain a diffuse solve. Leave their painted detail
// intact and recover a bounded amount of indirect light in scene-linear RGB.
export function finishBakedFaces(faces, profile) {
  const { toLight, indoor, studio, street } = profile;
  return faces.map((f) => {
    if (
      !f?.corners?.length ||
      f.cornerLight ||
      f.sunShare ||
      f.emissive ||
      f.glow ||
      f.water ||
      f.blend ||
      f.alpha < 1
    )
      return f;
    const n = f.outNormal ?? f.normal ?? newellNormal(f.corners);
    if (!Array.isArray(n) || n.length !== 3 || !n.every(Number.isFinite)) return f;
    const len = Math.hypot(...n);
    if (!len) return f;
    const up = n[2] / len,
      facing = Math.max(0, n.reduce((v, x, i) => v + x * toLight[i], 0) / len);
    const base = indoor ? 1.72 : street ? 1.02 : 1.09;
    const direct = (indoor ? 1.95 : street ? 0.22 : 0.66) * facing;
    const gain = [
      base + direct * 1.18 + 0.12 * (1 - up),
      base + direct,
      base + direct * 0.76 + 0.22 * (1 - facing),
    ];
    const paint = (h) => {
      if (!/^#[a-f0-9]{6}$/i.test(h)) return h;
      return rgbToHex(
        hexToRgb(h).map((v, i) => {
          const c = linear(v / 255);
          const k = f.studio && studio ? 1.65 : gain[i];
          return 255 * display((c * k) / (1 + c * (k - 1)));
        }),
      );
    };
    return {
      ...f,
      fill: paint(f.fill),
      ...(Array.isArray(f.cornerFills) ? { cornerFills: f.cornerFills.map(paint) } : {}),
    };
  });
}
