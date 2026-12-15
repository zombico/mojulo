// Law 90. Approximate the study's socket arc with the existing half-angle
// fold and bake its remaining contact displacement into two pose targets.
import { hipContact } from './hip-contact.js';
import { hipArc, hipRotor } from './hip-rotor.js';
import { r6 } from './body-relational-vec.js';

const ease = x => { const t = Math.min(1, Math.max(0,x)); return t*t*(3-2*t); };
// In deep flexion the front of the thigh faces up. Spread compression
// across the socket and first exposed rows, fading clear of the midline.
function thighRelief(p, hip, length) {
  if (!(length > 0)) return 0;
  const down = (hip[2]-p[2])/length, forward = (p[1]-hip[1])/length;
  const x = Math.abs(p[0]), across = Math.abs(x-hip[0])/length;
  const mask = ease(forward/.17)*ease((.37-across)/.28)*ease(x/(.6*hip[0]));
  const band = ease((down-.035)/.18)*ease((.49-down)/.28);
  return length*mask*band*(.046+.021*ease((forward-.14)/.075));
}

const full = 105, flex = full*Math.PI/180;
const c = Math.cos(flex), s = Math.sin(flex), ch = Math.cos(flex/2), sh = Math.sin(flex/2);

export function fitHipSupport(recipe) {
  const {rig} = recipe, folds = { ...rig.folds };
  if (!recipe.parts.pelvis?.sharedHip || !folds.hipFoldR || !folds.hipFoldL) return recipe;
  const hip = rig.joints.hipR.at, span = hip[0]*2;
  if (!(span > 0)) return recipe;
  const thighLength = Math.hypot(...rig.joints.kneeR.at.map((v,i)=>v-hip[i]));
  const parts = {...recipe.parts}, offsets = {R:{},L:{}};
  const push = .095*span, contact = hipContact(hip,span,flex,0,flex);
  // Ease pelvic rotation up through the lumbar span on both sides of
  // the waist seam, using height rather than the two lofts' row numbers.
  const height = rig.joints.navel.at[2]-hip[2];
  for (const key of ['pelvis','torso']) {
    const part = parts[key], bind = part.bind, blend = {...bind.blend};
    for (const row of part.stations) for (const slot of part.slots) {
      const t = (row.points[slot][2]-hip[2])/height;
      if (t <= .06 || t >= 1) continue;
      const id = row.id+'.'+slot, old = blend[id] ?? blend[row.id] ?? {[bind.bone]:1};
      if (Object.keys(old).some(k=>!['pelvis','lumbar','torso'].includes(k))) continue;
      const pelvis = 1-ease((t-.06)/.94), torso = Math.min(old.torso??0,1-pelvis);
      blend[id] = {pelvis, lumbar:1-pelvis-torso, torso};
    }
    parts[key] = {...part,bind:{...bind,blend}};
  }
  for (const key of ['hipFoldR','hipFoldL']) folds[key] = {...folds[key],push:r6(push)};
  for (const key of ['pelvis','thighR','thighL']) {
    const part = parts[key], bind = part.bind, blend = {...bind.blend};
    for (const row of part.stations) for (const slot of part.slots) {
      const p = row.points[slot], x = p[0], side = key === 'pelvis' ? (x < 0 ? 'L' : 'R') : key.at(-1);
      const { down:d, rear, influence:original, back, arc } = hipArc(p,hip,span);
      // The pelvic bridge and inner leg need the same weights even near
      // the midline, where the lateral rotor alone would fall back to
      // two different rigid bindings. Hand off to the femur gradually.
      // Carry the rear mass on the half-angle fold, fading into the
      // lumbar belt above and the ordinary femur blend below.
      const glute = ease((rear-.23)/.43)*ease(Math.abs(x)/(.8*hip[0]))*
        ease((d+.58)/.62)*ease((.82-d)/.68);
      const w = Math.max(glute,original, ease((d+.12)/.25)*ease((1.32-d)/.32));
      if (!w) continue;
      const id = row.id+'.'+slot, fold = 'hipFold'+side, leg = 'thigh'+side;
      const old = blend[id] ?? blend[row.id] ?? {[bind.bone]:1};
      // Let the front of the thigh turn a little later than the socket.
      // Share the middle of the arc across all three bones so the fold
      // cannot gather an entire band of skin at one angle.
      const front = ease((.13-rear)/.36);
      const lateral = ease(Math.abs(x)/(.96*hip[0]));
      const inner = ease((d-.26+.15*front)/(.94-.24*front));
      const share = Math.max(0, arc*lateral+(1-lateral)*inner - .084*front*ease(d/.39)*ease((1.2-d)/.81));
      const middle = 2*share*(1-share)*(1.63-.58*back);
      const hinge = Math.min(2*share,2*(1-share),middle);
      const target = {pelvis:1-share-hinge/2,[fold]:hinge,[leg]:share-hinge/2};
      const carry = Math.min(target.pelvis,.40*glute);
      target.pelvis -= carry;
      target[fold] += carry;
      const weights = {};
      for (const name of new Set([...Object.keys(old),...Object.keys(target)])) {
        const value = (old[name]??0)*(1-w)+(target[name]??0)*w;
        if (value > 0) weights[name] = value;
      }
      if (Object.keys(weights).length > 4) continue;
      blend[id] = weights;

      // Invert the sagittal blend at full flexion. The target is a rest
      // offset, so it follows the socket through turns and root motion.
      const half = weights[fold]??0, thigh = weights[leg]??0;
      const a = 1-half*(1-ch)-thigh*(1-c), b = half*sh+thigh*s;
      const shift = half*push*Math.min(folds[fold].cap??.6,1/ch-1);
      const current = [x,hip[1]+span*(b*d-a*rear)-shift*ch,hip[2]-span*(b*rear+a*d)-shift*sh];
      const goal = contact(p,hipRotor(p,current,hip,span,flex,true,false));
      const dy = goal[1]-current[1], dz = goal[2]-current[2];
      // Avoid restoring the whole reference bulge after the skeletal
      // adjustment. Ease the compressed front toward the knee.
      const gain = .82*(1-.85*back-.43*front)*lateral/Math.max(.5,a*a+b*b);
      const release = span*front*ease((d-.04)/.5)*ease((1.3-d)/.91)*lateral;
      const delta = [.43*(goal[0]-x),gain*(a*dy+b*dz)-.046*release,gain*(a*dz-b*dy)-.02*release];
      const relief = thighRelief(p,hip,thighLength);
      delta[1] -= .84*relief;
      delta[2] -= .38*relief;
      if (Math.hypot(...delta) > .0001) offsets[side][key+'/'+id] = delta.map(r6);
    }
    parts[key] = {...part,bind:{...bind,blend}};
  }
  const targets = ['R','L'].map(side=>({id:'hipSupport'+side,
    driver:{joint:'hip'+side,to:'knee'+side,from:35,full},d:offsets[side]}));
  return {...recipe,parts,rig:{...rig,folds,pelvicRoll:true},correctives:[...(recipe.correctives??[]),...targets]};
}

// Shared-ring midpoints are created after the recipe is made. Follow
// their insertion order, just as bindLayered does for bone weights.
export function hipOffsets(mesh, target) {
  if (!mesh.hipRings || !/^hipSupport[RL]$/.test(target.id)) return target.d;
  const d = {...target.d};
  for (let i=0; i<mesh.pointIds.length; i++) {
    const key = mesh.pointIds[i];
    if (!key.startsWith('pelvis/bridge') || d[key]) continue;
    const mix = mesh.provenance[i].mix;
    if (!mix) continue;
    const [a,b] = mix.map(v=>d[mesh.pointIds[v]]);
    if (a || b) d[key] = [0,1,2].map(j=>((a?.[j]??0)+(b?.[j]??0))/2);
  }
  if (mesh.clothHip) for (const [from,to] of mesh.clothHip) {
    d[mesh.pointIds[to]] = d[mesh.pointIds[from]] ?? [0,0,0];
  }
  return d;
}
