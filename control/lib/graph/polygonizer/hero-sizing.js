// A taut horizontal tape around an animated hero at rest. The body charts
// used by pattern-slopers.js also express girths and vertical drops in cm.
import { convexHull } from './vajra-body.js';
import { draftSloper } from './pattern-slopers.js';

const trunk = /^(torso|pelvis|thigh[RL]|bust[RL]|pectoral[RL])$/;
const cm = m => Math.round(m * 1000) / 10;
const levels = ['bust', 'waist', 'hip'];

export function heroTape(mesh, rig) {
  const joints = rig?.joints;
  const at = k => Array.isArray(joints?.[k]?.at) ? joints[k].at : joints?.[k];
  const hip = at('hipR')?.[2], navel = at('navel')?.[2], top = at('neckHub')?.[2];
  const l = at('shoulderL'), r = at('shoulderR');
  const chest = top - navel, rise = navel - hip;
  if (!mesh?.provenance || !mesh.faces || !mesh.vertices || !l || !r || !(rise > 0 && chest > 0)) return null;

  // Bin intersections in one pass. A convex wrap spans the sternum and
  // gluteal cleft and excludes sleeves, hair and every outer garment.
  const samples = [];
  function band(name, low, high) {
    for (let i=0; i<=12; i++) samples.push({ name, z: low + (high-low)*i/12, points: [] });
  }
  band('hip', hip - rise*.34, hip + rise*.26);
  band('waist', navel - rise*.19, navel + chest*.12);
  const tip = at('bustTipR')?.[2];
  if (tip > navel && tip < top) samples.push({ name:'bust', z:tip, points:[] });
  // No bust landmark: sample up to the pectoral's fullest girth and stop
  // short of the dip under the armpit, where the shoulders begin to flare.
  else band('bust', navel + chest*.36, navel + chest*.64);
  samples.sort((a,b) => a.z-b.z);
  const body = mesh.provenance.map(p => trunk.test(p.part));
  for (const face of mesh.faces) {
    if (!face.every(i => body[i])) continue;
    for (let i=0; i<face.length; i++) {
      const a = mesh.vertices[face[i]], b = mesh.vertices[face[(i+1)%face.length]];
      if (a[2] >= b[2]) continue;
      for (const s of samples) {
        if (s.z < a[2]) continue;
        if (s.z >= b[2]) break;
        const t = (s.z-a[2]) / (b[2]-a[2]);
        s.points.push({ x:a[0]+t*(b[0]-a[0]), y:a[1]+t*(b[1]-a[1]) });
      }
    }
  }
  const girth = {}, drop = {};
  for (const {name,z,points} of samples) {
    const hull = convexHull(points);
    if (hull.length < 3 || hull[0].x >= 0 || !hull.some(p => p.x > 0)) continue;
    let length = 0, prev = hull.at(-1);
    for (const p of hull) {
      length += Math.hypot(p.x-prev.x,p.y-prev.y);
      prev = p;
    }
    const value = cm(length);
    if (girth[name] == null || (name === 'waist' ? value < girth[name] : value > girth[name])) {
      girth[name] = value;
      drop[name] = cm(top-z);
    }
  }
  if (!levels.every(k => girth[k] > 0)) return null;
  return { girth, drop, length:drop.hip, crest:{half_cm:cm(Math.abs(r[0]-l[0])/2), drop_cm:cm(top-(r[2]+l[2])/2)} };
}

// Grade the three finished girths independently. Keep vertical landmarks
// and shoulder slope specific to the wearer.
export function tankGrade(tape) {
  const finished = {}, ease = {};
  for (const key of levels) {
    const body = tape.girth[key];
    finished[key] = 4 * Math.ceil((body + 4) / 4);
    ease[key] = Math.round(10 * (finished[key] - body)) / 10;
  }
  return { code:levels.map(k => finished[k]).join('-'), finished, ease };
}

export function draftTank(tape) {
  const grade = tankGrade(tape);
  const dials = { neck:'scoop', neck_width_cm: tape.crest.half_cm * 1.1, hem:'hip', ease_bust_cm:grade.ease.bust,
    ease_waist_cm:grade.ease.waist, ease_hip_cm:grade.ease.hip };
  const front = draftSloper('bodice-front', tape, { ...dials, neck_drop_cm: Math.min(12, .75*tape.drop.bust) });
  return { grade, front, back:draftSloper('bodice-back', tape, dials) };
}
