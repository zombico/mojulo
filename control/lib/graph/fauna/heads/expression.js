// Aperture and pupil are ratios of the species' own measurements.
// Ear sweep is a rotation in radians about the root of the paired shells.
import { cos, sin } from '../../../util/dmath.js';

const poses = {
  curiosity:   { open:1.12, pupil:1.14, ear:-.23, pitch:5, raise:.55, tilt:.04 },
  fear:        { open:1.27, pupil:1.43, ear:.96, pitch:8, raise:.95, tilt:-.1 },
  aggression:  { open:.59, pupil:.69, ear:.69, pitch:-7, raise:-.42, tilt:.33 },
  contentment: { open:.35, pupil:.96, ear:.18, pitch:4, raise:.08, tilt:0 },
  fatigue:     { open:.52, pupil:.92, ear:.42, pitch:-13, raise:-.22, tilt:-.28 },
};

export function expressionPose(name) {
  if (name == null) return;
  if (typeof name !== 'string' || !Object.hasOwn(poses,name))
    throw new Error('Choose an animal expression from '+Object.keys(poses).join(', '));
  return poses[name];
}

export function posePortrait(plan, pose) {
  const head = plan.heads[0], h = head.plan;
  const scale = Math.min(1,h.regions.eye.R/.025);
  head.pitch = (head.pitch ?? 0)+pose.pitch;
  head.expression = {
    browRaise: pose.raise*scale, browFurrow: Math.max(0,pose.tilt)*2*scale,
    eyeGaze:[0,-pose.pitch*.6],
  };
  h.regions.orbit.open = h.regions.orbit.open.map(r=>r*pose.open);
  h.eye.pupilAngle = Math.min((h.eye.irisAngle ?? 36)-3,(h.eye.pupilAngle ?? 15)*pose.pupil);
  const shell = h.ornaments.find(o=>o.name==='ear' || o.name==='fanEar');
  if (!shell?.spine) return;
  // Local sweeps point forward along the pin tangent (x). Absolute
  // sweeps use the head's forward axis (y). Rotate both shells together.
  const forward = shell.space === 'local' ? 0 : 1;
  const root = shell.spine[0], a = pose.ear*(shell.name==='fanEar' ? .28 : forward ? 1 : .63);
  const c = cos(a), s = sin(a);
  for (const o of h.ornaments) {
    if (!o.spine || o.space!==shell.space || ![shell.name,'earInner','earTuft'].includes(o.name)) continue;
    o.spine = o.spine.map(point=>{
      const p = [...point], u = p[forward]-root[forward], v = p[2]-root[2];
      p[forward] = root[forward]+c*u-s*v;
      p[2] = root[2]+s*u+c*v;
      return p;
    });
  }
}
