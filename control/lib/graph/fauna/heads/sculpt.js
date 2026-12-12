import { catPlan } from './cat.js';
// Optional mammal portraits. Keep the species' ring indices, expression addresses,
// nape, jaw hinge and body bindings. Dimensions below are in the family's head
// frame, before headScale and the whole-animal scale.
import { speciesParams } from '../species.js';
import { buildFauna } from '../build.js';
import { shapeMouth } from './mouth.js';

const profiles = {
  wolf: { chin: .012, cheek: 1.14, dome: 1.12, stop: 1.18, bridge: 0.89, eye: [2.79, 2.44], radius: .022, gaze: 18, aperture: [.55, .42],
    pad: [.019, -.026, .022], leather: [.032, .002], ear: 1.05 },
  lion: { chin: .007, cheek: 1.1, dome: 1.05, stop: 1.34, bridge: .84, eye: [2.78, 2.5], radius: .025, gaze: 16, aperture: [.6, .46],
    pad: [.033, -.034, .036], leather: [.038, -.003], ear: 1, cup: [.081, -.038, .042, .075, .029, .036] },
  brownBear: { chin: .009, cheek: 1.08, dome: 1.08, stop: 1.28, bridge: .92, eye: [2.78, 2.32], radius: .02, gaze: 10, aperture: [.73, .61],
    pad: [.025, -.026, .032], leather: [.046, .019], ear: 1, cup: [.099, -.05, .072, .098, .046, .049] },
  rabbit: { chin: .012, cheek: 1.16, dome: 1.22, stop: 1.12, bridge: .95, eye: [2.53, 2.41], radius: .032, gaze: 7, aperture: [.98, .9],
    pad: [.025, -.032, .03], leather: [.023, .001], ear: 1, cup: [.039, -.044, .058, .284, .087, .053] },
  horse: { cheek: 1.22, dome: 1.12, stop: 1.05, bridge: 1, eye: [1.46, 2.38], radius: .03, aperture: [.68, .52],
    pad: [.025, -.036, .031], ear: 1, cup: [.057, -.065, .026, .143, .035, .036, -.126] },
};

export function sculptedPlan(id, colors) {
  const p = speciesParams(id), s = profiles[id];
  if (id === 'houseCat') return catPlan(p, colors);
  if (!p || !s) throw new Error('Sculpted faces support ' + ['houseCat', ...Object.keys(profiles)].join(', '));
  const c = colors || p.colors, k = p.headScale * (p.scale ?? 1);
  const hk = p.headRelative ? k / (p.headRelative === true ? 1 : p.headRelative) : 1;
  const rows = p.craniumRows;
  for (const i of [1, 2, 3]) {
    const r = rows[i];
    r[2] *= i === 3 ? s.stop : s.dome;
    r[3][1] *= i === 3 ? s.stop : s.dome;
    r[3][0] *= 1.2;
    r[5][0] *= i === 3 ? s.bridge : s.cheek;
    r[6][0] *= s.cheek;
  }
  rows[2][4][0] *= 1.1;
  rows[3][4][0] *= s.bridge;
  // Deepen the mandible progressively toward the chin. Keep the bite line
  // and hinge fixed so the mouth web follows the same opening arc.
  const last = p.jawRows.length - 1;
  for (const [i, [, , row]] of p.jawRows.entries()) {
    if (i < 2) continue;  // the throat seats on row 1
    const extra = (s.chin ?? 0) * i / last;
    row.jaw[1] -= extra * .7;
    row.bottom -= extra;
    row.jaw[0] += extra * .42;
  }
  p.jawCaps.tip[2] -= (s.chin ?? 0) * .5;
  for (const point of p.browStrip) point[1] -= .20;
  const plan = buildFauna({ ...p, colors: c, eyeStyle: 'set', eyeAt: [...s.eye], eyeR: s.radius * k / hk,
    eyeSet: { sink: .32, pupil: 27, open: [...s.aperture] }, nosePad: false, nostrilR: s.leather ? .001 * k / hk : .016,
    earR: p.earR.map(r => r * s.ear), orbitFallback: true });
  const head = plan.heads[0].plan;
  if (s.gaze) head.eye.gaze = [s.gaze, 0];
  head.palette.Brow = c.coat;
  head.palette.LidRim = c.ink;
  head.palette.EarInner = c.ashAlt;
  head.regions.brow.w = .008 * k;
  head.regions.brow.h = .005 * k;
  // Outer cup and inset share a central axis. Bury the root in the crown.
  if (s.cup) {
    const [x, y, z, rise, spread, width, forward = -.1 * rise] = s.cup;
    for (const o of head.ornaments.filter(o => o.name === 'ear' || o.name === 'earInner')) {
      const inner = o.name === 'earInner';
      o.space = 'head';
      o.spine = [0, .32, .65, .88, 1].map(t => {
        const u = inner ? .18 + t * .69 : t;
        return [x + spread * u, y + (inner ? width * .32 : 0) + forward * u, z + rise * u];
      });
      o.radii = [.55, .94, 1, .69].map(r => r * width * k * (inner ? .69 : 1));
      o.squash = [inner ? .25 : .45, 1];
      o.m = 10;
    }
  }
  const tip = head.parts.cranium.caps.tip[1];
  // Paired closed sweeps define the lobes of the upper lip. The nose crosses
  // the mirror plane once. Head-space centres scale on expansion, radii are metres.
  function volume(name, group, x, y, z, width, height, depth, single = false) {
    head.ornaments.push({ kind: 'sweep', name, group, at: [5.5, 2.5], space: 'head', m: 10, ...(single ? { side: 'R' } : {}),
      spine: [-.95, -.55, 0, .65, .91, 1].map(t => [x, y + depth * t, z]),
      radii: [.36, .86, 1, .8, .44].map(r => r * width * k), squash: [height / width, 1] });
  }
  const [x, z, r] = s.pad;
  volume('muzzlePad', 'Cheek', x, tip - r * (s.leather ? .78 : 1.54), z, r, r * .93, r * 1.15);
  if (s.leather) {
    const [w, h] = s.leather;
    volume('leather', 'NosePad', 0, tip, h, w, .61 * w, .76 * w, true);
    volume('naris', 'Nostrils', w * .49, tip + w * .60, h, .19 * w, .16 * w, w * .11);
  }
  shapeMouth(head, id);
  // seatOrbit expanded the old include. Give the edited head a fresh cache key.
  plan.heads[0] = { ...plan.heads[0] };
  return plan;
}
