// The combat clock stays authoritative. Sample the extended pose at the first
// contact frame, hold briefly on a confirmed hit, then return to the clip.
export function fistPhase(e, phase) {
  if (!e.rule?.fistActing || e.swingT == null || e.locomotion !== e.swingClip ||
      !e.swingClip?.startsWith('mv_fist_')) return phase;
  const from = e.strikeParams?.from;
  if (!(from > 0 && from < 0.85)) return phase;
  const peak = e.mvMove === 'uppercut' ? 0.7 : 13/24;
  const beat = e.fistBeat;
  const hold = beat && beat.count === e.swingCount ? (e.mvMove === 'hook' ? 0.09 : 0.055) : 0;
  if (phase < from) return peak * Math.pow(phase/from, 1.22);
  return peak + (1-peak)*Math.max(0,phase-from-hold)/(1-from-hold);
}

// Rig keys are absolute in figure space (+Y forward). Rotate complete chains
// around the sampled joint so the hands, fingers and sleeves move together.
export function contactActing(THREE, e, now) {
  const lead = e.td && e.rule.takedown?.paired;
  const t = lead ? e.td.t : e.pairPhase;
  const hit = e.fistReaction, age = hit ? now-hit.t : Infinity;
  if (t == null && (age < 0 || age >= 0.33)) return null;
  function ramp(a,b,x) {
    const v = Math.max(0,Math.min(1,(x-a)/(b-a)));
    return v*v*(3-2*v);
  }
  const ops = [];
  function rotate(root, chain, x, y, z) {
    ops.push({root,chain,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'ZYX'))});
  }
  const upper = /^(lumbar|torso|neck|head|jaw|clavicle|upperArm|foreArm|elbowFold|hand|thumb|index|middle|ring|little)/;
  if (lead) {
    const reach = ramp(0.04,0.31,t)*(1-ramp(0.49,0.82,t));
    const sink = ramp(0.31,0.62,t)*(1-ramp(0.66,0.99,t));
    rotate('lumbar',upper,-0.26*reach-0.44*sink,0.17*sink,-0.38*sink);
    rotate('neck',/^(neck|head|jaw)/,0.19*reach+0.22*sink,0,0);
    for(const side of ['R','L']) {
      const sign = side==='R'?1:-1;
      const w = reach*(side==='R'?1:0.92);
      rotate('upperArm'+side,new RegExp('^(upperArm|foreArm|elbowFold|hand|thumb|index|middle|ring|little).*'+side+'$'),
        (side==='R'?1.78:1.31)*w,0,sign*0.12*w);
      rotate('foreArm'+side,new RegExp('^(foreArm|hand|thumb|index|middle|ring|little).*'+side+'$'),
        0.21*w,0,sign*0.45*w);
    }
  } else if(t != null) {
    const fold = ramp(0.24,0.5,t)*(1-ramp(0.52,0.88,t));
    rotate('lumbar',upper,-0.51*fold,0.21*fold,0.32*fold);
    rotate('neck',/^(neck|head|jaw)/,-0.18*fold,0,0);
  } else {
    const heavy = hit.move==='hook' || hit.move==='uppercut';
    const w = ramp(0,0.055,age)*(1-ramp(0.065,heavy?0.33:0.24,age));
    const twist = (hit.move==='cross'?-1:1)*w;
    rotate('lumbar',upper,(heavy?0.29:0.15)*w,0.06*twist,(heavy?0.38:0.19)*twist);
    rotate('neck',/^(neck|head|jaw)/,0.11*w,0,0.16*twist);
  }
  const v = new THREE.Vector3();
  return (id,q,p)=>{
    for(const op of ops) {
      if(id===op.root) op.pivot = new THREE.Vector3(...p);
      if(!op.pivot || !op.chain.test(id)) continue;
      v.fromArray(p).sub(op.pivot).applyQuaternion(op.q).add(op.pivot).toArray(p);
      q.premultiply(op.q);
    }
  };
}
