import { familyForm } from './family-form.js';
// Preserve joint centres, cap locations on the trunk, and the names of
// existing stations. Profile strength follows the animal's build.
const runners = new Set(['canine','feline','cervid','equine','giraffid']);
const compact = new Set(['rodent','procyonid','leporid','mustelid','monotreme']);
const heavy = new Set(['bovid','ursine','pachyderm','suid','ceratopsian','sauropod','hadrosaur','thyreophoran']);
const pair = r => Array.isArray(r) ? r : [r,r];
const peak = (x, centre, span) => Math.max(0, 1 - ((x-centre)/span) ** 2) ** 2;

function trunk(torso, hip, shoulder, strength) {
  // The centreline now curves. Keep every dorsal slot facing up through changes of slope.
  if (torso.kind === "loft") torso.frame = "up";
  // Sample by position rather than index. Stripes may subdivide a single
  // interval into many stations. Explicit rings may also be tilted.
  for (const st of torso.stations) {
    const points = st.points && Object.values(st.points);
    const mid = st.at ?? st.points.sideR;
    const t = (mid[1]-hip[1])/(shoulder[1]-hip[1]);
    const croup = peak(t,0,.37), waist = peak(t,.29,.27);
    const ribs = peak(t,.72,.5), withers = peak(t,1,.34);
    const width = 1 + strength*(.12*croup + .16*ribs + .09*withers - .04*waist);
    const depth = points ? (st.points.front[2]-st.points.back[2])/2 : pair(st.r)[1];
    const up = depth*strength*(.12*croup + .13*waist + .1*ribs + .18*withers);
    const down = Math.min(mid[2]*.45, depth*strength*(.07*croup + .19*ribs + .1*withers - .06*waist));
    const shift = (up-down)/2, gain = (up+down)/2;
    if (points) {
      const z = mid[2];
      for (const p of points) {
        p[0] *= width;
        p[2] += shift + (p[2]-z)*gain/depth;
      }
    } else {
      st.at[2] += shift;
      st.r = [pair(st.r)[0]*width, depth+gain];
    }
  }
}

function muscle(s, strength, hind) {
  const a = pair(s.rA), b = pair(s.rB);
  const mid = s.mid ?? .5, m = s.rMid ? pair(s.rMid) : a.map((v,i) => (v+b[i])/2);
  const scale = (r,k) => r.map(v => v*(1+strength*k));
  // Round the root into the rib cage, then taper into the unchanged knee
  // or elbow. Keep pre-existing subdivisions for existing markings.
  s.rA = scale(a,-.08);
  s.rMid = scale(m,hind ? .14 : .12);
  if (s.shape?.length) {
    for (const row of s.shape) row.r = scale(pair(row.r), .18*peak(row.at,.25,.56)-.06*peak(row.at,.88,.23));
  } else {
    s.shape = [
      { at: mid*.39, r: scale(a,hind ? .08 : .06), yc: a[1]*strength*(hind ? -.055 : .045) },
      { at: mid+(1-mid)*.58, r: scale(m.map((v,i) => .42*v+.58*b[i]),-.05) },
    ];
  }
}

// These legacy patterns sit on their own rings, just above the torso.
export const torsoCoats = new Set(['stripes', 'rosettes', 'spots', 'shoulderBand']);

export function sculptBody(plan, family, id) {
  if (familyForm(plan,family,id)) return plan;
  const { hip, shoulder } = plan.joints;
  const byName = Object.fromEntries(plan.segments.map(s => [s.name,s]));
  const strength = runners.has(family) ? 1 : compact.has(family) ? .65 : heavy.has(family) ? .78 : 0;
  if (!strength || !hip || !shoulder || shoulder[1] <= hip[1] ||
      ['neck','upperArmR','thighR'].some(k => byName[k]?.kind !== 'segment')) {
    throw new Error('body: sculpted requires a supported quadruped with a horizontal trunk');
  }
  trunk(byName.torso,hip,shoulder,strength);
  for (const name of torsoCoats) {
    const coat = byName[name];
    if (coat?.kind === 'loft' && coat.bandGroups) trunk(coat,hip,shoulder,strength);
  }
  const neck = byName.neck;
  neck.rA = pair(neck.rA).map(r => r*(1+.20*strength));
  if (neck.rMid) neck.rMid = pair(neck.rMid).map(r => r*(1+.13*strength));
  muscle(byName.upperArmR,strength,false);
  muscle(byName.thighR,strength,true);
  plan.bodyForm = "sculpted";
  return plan;
}
