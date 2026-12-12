/**
 * Hard-surface art direction for static object studies. A finish is a material
 * reference, not a new shader. The same face tags feed World and GLB. A shot
 * couples a z-up key and fill to a short-range, baked contact pass. No sky,
 * reflection, bloom or global material defaults change.
 */
import { resolveMaterial, tagFacesWithMaterial } from '../polygonizer/materials.js';
import { makeLight, newellNormal, norm3, shadeHexMat } from '../polygonizer/vexar.js';

const FINISHES = {
  // Keep the legacy material alias 'enamel' (= satin) untouched. Here a
  // lacquered paint gets a narrower highlight than the soft plastic keys.
  enamel: { preset: 'satin', specular: 0.42, shininess: 52 },
  matte: 'matte',
  rubber: 'rubber',
  glass: 'glass',
  brushed: { metal: 'aluminium', finish: 'brushed' },
  bare: { metal: 'steel', finish: 'blasted' },
};

const SHOTS = {
  studio:   { direction: [0.52, -0.56, -0.75], ambient: 0.39, diffuse: 0.66, fill: 0.23, contact: 0.56 },
  grazing:  { direction: [0.92, -0.20, -0.32], ambient: 0.31, diffuse: 0.72, fill: 0.15, contact: 0.65 },
  overcast: { direction: [0.22, -0.32, -0.96], ambient: 0.66, diffuse: 0.36, fill: 0.26, contact: 0.38 },
};

function named(rows, key, kind) {
  if (typeof key !== 'string' || !Object.hasOwn(rows, key)) {
    throw new Error(`hardSurface: unknown ${kind}; choose ${Object.keys(rows).join(', ')}`);
  }
  return rows[key];
}

/** A native material reference usable on a monomer, including its own toolpath. */
export function hardSurfaceFinish(name) {
  const ref = named(FINISHES, name, 'finish');
  return typeof ref === 'object' ? { ...ref } : ref;
}

/** Give the generator this light before baking and the exporter the same one. */
export function hardSurfaceShot(name) {
  const { direction, ambient, diffuse, fill, contact } = named(SHOTS, name, 'shot');
  return {
    light: makeLight({ direction, ambient, diffuse, fill: { direction: [-0.85, 0.38, -0.28], diffuse: fill } }),
    ao: { strength: contact, steps: 4, minAo: 0.42 },
  };
}

const direction = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
  && Math.hypot(...v) > 1e-6 && Math.hypot(...v) < 1e6;
const record = (x) => x && typeof x === 'object' && !Array.isArray(x);

/** Validate before storing a recipe; explicit monomer materials win unless replaced. */
export function checkHardSurface(opts) {
  if (opts == null) return;
  if (!record(opts)) throw new Error('hardSurface must be { shot?, finishes?, replace?, smooth? }');
  for (const key of Object.keys(opts)) {
    if (!['shot', 'finishes', 'replace', 'smooth'].includes(key)) throw new Error(`unknown hardSurface setting: ${key}`);
  }
  if (opts.shot != null) named(SHOTS, opts.shot, 'shot');
  if (opts.finishes != null) {
    if (!record(opts.finishes)) throw new Error('hardSurface.finishes maps render group names to finishes');
    for (const [group, value] of Object.entries(opts.finishes)) {
      if (!group.trim()) throw new Error('hardSurface.finishes requires a group name');
      named(FINISHES, value, 'finish');
    }
  }
  for (const key of ['smooth', 'replace']) {
    if (opts[key] !== undefined && typeof opts[key] !== 'boolean') throw new Error(`hardSurface.${key} must be boolean`);
  }
}

/**
 * Non-mutating, before the studio floor joins the object. Existing baked
 * colours are kept. For raw albedo geometry only, shade:true bakes the selected
 * groups under the named shot. An omitted shot leaves scene lighting alone.
 */
export function applyHardSurface(faces, { shade = false, ...opts } = {}) {
  checkHardSurface(opts);
  const shot = opts.shot == null ? {} : hardSurfaceShot(opts.shot);
  if (shade && !shot.light) throw new Error('hardSurface: shade requires a shot');
  const byGroup = new Map(Object.entries(opts.finishes || {}).map(([g, key]) => [g, resolveMaterial(hardSurfaceFinish(key))]));
  if (!byGroup.size) return { faces, ...shot };
  const styled = faces.map((f) => {
    const mat = byGroup.get(f?.group);
    if (!mat || !Array.isArray(f.corners) || f.corners.length < 3 || f.studio || f.decal || f.water || f.crystal || f.texture) return f;
    if (!opts.replace && (f.spec || f.pbr || f.metal)) return f;
    const out = { ...f };
    // A metal runs its own material channel. Never stack a white dielectric
    // highlight on it or leave stale gloss on a newly matte face.
    delete out.spec;
    delete out.metal;
    delete out.smoothSpec;
    const smooth = opts.smooth !== false && !f.clip && !f.radius && !(f.alpha < 1)
      && Array.isArray(f.cornerNormals) && f.cornerNormals.length === f.corners.length && f.cornerNormals.every(direction);
    if (shade && /^#[0-9a-f]{6}$/i.test(f.fill)) {
      const n = direction(f.outNormal) ? norm3(f.outNormal) : newellNormal(f.corners);
      out.fill = shadeHexMat(f.fill, n, mat, shot);
      if (smooth && f.cornerFills == null) {
        out.cornerFills = f.cornerNormals.map((v) => shadeHexMat(f.fill, norm3(v), mat, shot));
      }
    }
    tagFacesWithMaterial([out], mat);
    if (out.spec && smooth) out.smoothSpec = true;
    return out;
  });
  return { faces: styled, ...shot };
}
