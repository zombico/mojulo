import { posePortrait } from './expression.js';
import { herbivorePlan } from './herbivores.js';
import { catPlan } from './cat.js';
// Optional mammal portraits. Keep the species' ring indices, expression addresses,
// nape, jaw hinge and body bindings. Dimensions below are in the family's head
// frame, before headScale and the whole-animal scale.
import { bodyParams } from '../body.js';
import { dogStyleOf, dogEars } from '../dog-styles.js';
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

// Only share a mouth between compatible row layouts. A family name alone
// isn't enough: camel and llama have a different jaw from the horse.
const templates = {
  canine: 'wolf', feline: 'lion', ursine: 'brownBear', leporid: 'rabbit',
  cervid: 'deer', mustelid: 'otter',
};
const extensions = {
  deer: { chin: .008, cheek: 1.09, dome: 1.08, stop: 1.08, bridge: .94, eye: [2.49,2.5],
    radius: .029, gaze: 5, aperture: [.81,.65], pad: [.017,-.029,.024], leather: [.033,-.006], ear: 1 },
  otter: { chin: .006, cheek: 1.15, dome: 1.16, stop: 1.14, bridge: .94, eye: [2.39,2.34],
    radius: .028, gaze: 12, aperture: [.81,.72], pad: [.029,-.024,.032], leather: [.032,.001], ear: 1 },
};

function portrait(id, p) {
  if (profiles[id]) return [id, profiles[id]];
  const key = ['donkey','zebra'].includes(id) ? 'horse' : templates[p?.family];
  if (!key) throw new Error('Sculpted faces support canines, felines, ursines, deer, mustelids, pachyderms, bovids, rodents, leporids, horse, donkey and zebra');
  const s = { ...(profiles[key] || extensions[key]) };
  const rise = p.earH ?? 1;
  switch (key) {
    case 'wolf':
      if (id === 'fox') Object.assign(s, { cheek: 1.24, radius: .026, leather: [.026,0], aperture: [.67,.51] });
      if (id === 'dog') Object.assign(s, { dome: 1.19, radius: .027, aperture: [.78,.66], leather: [.038,0] });
      if (id === 'hyena') s.cup = [.085,-.05,.056,.125,.041,.055];
      break;
    case 'lion':
      s.cup = [.081,-.038,.042,.078*rise,.032,p.earR[1]*.87];
      if (id === 'lynx') Object.assign(s, { cheek: 1.23, cup: [.081,-.038,.042,.131,.045,.037] });
      if (id === 'cheetah') Object.assign(s, { cheek: 1, pad: [.028,-.033,.032], radius: .028 });
      if (id === 'jaguar') s.cheek = 1.21;
      break;
    case 'brownBear':
      s.cup = [.105,-.05,.073,.093*rise,.036,p.earR[1]];
      if (id === 'giantPanda' || id === 'koala') Object.assign(s, { cheek: 1.19, dome: 1.16, radius: .026, aperture: [.84,.73] });
      break;
    case 'horse':
      s.cup = [.057,-.065,.026,.143*rise,.035*rise,.043,-.126];
      break;
    case 'rabbit':
      s.cup = [.039,-.044,.058,.36,.096,.057,-.06];
      break;
    case 'deer':
      s.cup = [.068,-.056,.039,.132*rise,.113,.052,-.023];
      if (id === 'moose') s.leather = [.048,-.008];
      break;
    case 'otter':
      s.cup = [.085,-.046,.047,.065*rise,.028,p.earR[1]];
      if (id === 'meerkat') s.radius = .034;
      break;
  }
  return [key,s];
}

export function sculptedPlan(id, colors, pose) {
  const plan = portraitPlan(id, colors, pose);
  if (pose && id !== 'houseCat') posePortrait(plan,pose);
  return plan;
}

function portraitPlan(id, colors, pose) {
  const p = bodyParams(id), dog = dogStyleOf(id);
  if (id === 'houseCat') return catPlan(p, colors, undefined, undefined, pose);
  if (['pachyderm','bovid','rodent'].includes(p?.family)) return herbivorePlan(id,p,colors);
  const [key,s] = portrait(dog ? 'dog' : id,p);
  if (dog) {
    // Round the forehead and seat the eye above the bridge of the nose.
    Object.assign(s,{ eye:[2.58,2.29], chin:.003, dome:1.04, bridge:.76,
      radius:.026, aperture:[.83,.71], gaze:14, pad:[.024,-.036,.031] });
  }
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
  for (const point of p.browStrip) point[1] -= dog ? .52 : .20;
  const plan = buildFauna({ ...p, colors: c, eyeStyle: 'set', eyeAt: [...s.eye], eyeR: s.radius * k / hk,
    eyeSet: { sink: dog ? .25 : .32, pupil: 27, open: [...s.aperture] }, nosePad: false, nostrilR: s.leather ? .001 * k / hk : .016,
    earR: p.earR.map(r => r * s.ear), orbitFallback: true });
  const head = plan.heads[0].plan;
  if (s.gaze) head.eye.gaze = [s.gaze, 0];
  head.palette.Brow = c.coat;
  if (id === 'giantPanda') Object.assign(head.palette, { Brow: c.brow, Pad: c.brow, Lids: c.brow });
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
  if (id === 'lynx') head.ornaments.push({ kind: 'sweep', name: 'earTuft', group: 'Nostrils',
    at: [1,2], space: 'head', m: 6, spine: [[.119,-.048,.143],[.126,-.05,.17],[.132,-.052,.2],[.136,-.057,.235]],
    radii: [.012*k,.009*k,.004*k] });
  if (dog) {
    plan.segments.find(s=>s.name==='tail').frame='keep';
    dogEars(head,dog,k);
  }
  shapeMouth(head, key);
  if (dog) {
    // Keep the tips behind the lip at rest, even on the shorter muzzles.
    for (const o of head.ornaments.filter(o=>o.group==='Teeth')) {
      const z = o.spine[0][2];
      for (const v of o.spine) {
        v[0]*=.87;
        v[2]=z+.76*(v[2]-z);
      }
    }
  }
  // seatOrbit expanded the old include. Give the edited head a fresh cache key.
  plan.heads[0] = { ...plan.heads[0] };
  return plan;
}
