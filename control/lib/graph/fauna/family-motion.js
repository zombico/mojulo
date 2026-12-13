import { SPECIES } from './species.js';
import { add, sub, mv, mm, rotY, rotZ } from './vec.js';

// A small steering stroke sits over the swimming spine. Rotate the distal
// flipper with its base to keep their common joint intact.
export function finMotion(bones) {
  const fins = bones.filter(b => /^(pectoral|pelvic|foreFlip)[RL]$/.test(b.id));
  if (!fins.length) return;
  return { bones,pose(frame,loop,t) {
    if (loop!=='swim') return frame.bones;
    const out = {...frame.bones};
    for (const fin of fins) {
      const p = out[fin.id], sign = fin.id.endsWith('R') ? 1 : -1;
      const phase = 2*Math.PI*t - (fin.id.startsWith('pelvic') ? 1.4 : 0);
      const swing = mm(rotY(sign*.18*Math.sin(phase)),rotZ(sign*.09*Math.cos(phase)));
      out[fin.id] = {head:p.head,m:mm(swing,p.m)};
      for (const child of bones) if (child.parent===fin.id) {
        const c = out[child.id];
        out[child.id] = {head:add(p.head,mv(swing,sub(c.head,p.head))),m:mm(swing,c.m)};
      }
    }
    return out;
  }};
}

// Modulate existing pigments at bind-space corners. No UVs or texture files.
// Coarse rings give a lateral glint on fish and irregular flecks on dry skin.
export function familyTint(mesh,id,opts) {
  const family = SPECIES[id]?.family;
  const fish = family==='teleost' || family==='chondrichthyan';
  const mottled = ['squamate','anuran','crocodilian','cephalopod','theropod'].includes(family);
  const tint = opts.tint?.slice() ?? [];
  for (const [i,tri] of mesh.faces.entries()) {
    const part = mesh.provenance[tri[0]].part;
    if (!/^(torso|trunk|body\d*|coils|arm\d+[RL]|tail\w*|upperArm[RL]|thigh[RL]|foreArm[RL]|neck)$/.test(part)) continue;
    if (id==='nautilus' && part==='torso') continue;
    tint[i] = tri.map((v,k)=>{
      const key = mesh.pointIds[v], slot = key.split('.').pop();
      const side = /^side[RL]$/.test(slot), top = /^front[RL]?$/.test(slot);
      const fleck = ((Math.imul(v+73,2654435761)>>>0)/4294967296)-.5;
      const light = 1 + (mottled ? .29 : .075)*fleck - (top ? .12 : 0);
      const tone = fish && side ? [1.06,1.16,1.23] : [1,.99,.97];
      return tone.map((x,c)=>x*light*(opts.tint?.[i]?.[k]?.[c]??1));
    });
  }
  return {...opts,tint};
}
