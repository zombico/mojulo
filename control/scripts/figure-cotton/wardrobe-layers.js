import { tankPrintUV } from '../../lib/graph/polygonizer/tank-fit.js';
// Classify the visible surface, including an inner shirt painted onto
// a closed jacket. A one-piece dress uses Top for both bodice and skirt.
export function wardrobeLayer(mesh,recipe,fi) {
  const name=mesh.provenance[mesh.faces[fi][0]].part;
  const part=recipe.parts[name];
  if (!part?.garment) return 'body';
  switch(mesh.groups[fi]) {
    case 'Top': case 'Collar': return 'top';
    case 'Bottom': return 'bottom';
    case 'Outer': case 'Lapel': return 'outer';
    case 'Waistcoat': return 'waistcoat';
    default: return 'body';
  }
}

// First differences keep nearby indices and coordinates small. A typed
// array wraps at the same bit depth on both sides, including at 32768.
export function differences(values,stride) {
  for(let i=values.length-1;i>=stride;i--) values[i]-=values[i-stride];
  return values;
}
export function restore(values,stride) {
  for(let i=stride;i<values.length;i++) values[i]+=values[i-stride];
  return values;
}

// Generate print coordinates from the quantized rest mesh once per panel.
// The long grain is shared through the waist, with a local axis per sleeve.
export function printUV([x,y,z],rig,panel) {
  const hip=rig.joints.hipR.at, shoulder=rig.joints.shoulderR.at;
  if(panel===2) {
    const offset=x-Math.sign(x)*hip[0];
    const flank=Math.max(0,Math.abs(offset)-Math.abs(y));
    return [x+Math.sign(offset)*.5*flank*flank/hip[0],z-hip[2]];
  }
  // Through the join, both panels share the centre-front grain. A local
  // sleeve origin here would interpolate across several repeats in one face.
  const t=Math.max(0,Math.min(1,(shoulder[2]-z)/shoulder[0]-.44));
  const fade=t*t*(3-2*t);
  if(panel===1) {
    const offset=x-Math.sign(x)*shoulder[0];
    const flank=Math.max(0,Math.abs(offset)-Math.abs(y));
    return [x+fade*Math.sign(offset)*.5*flank*flank/(shoulder[0]*.55),z-hip[2]];
  }
  const [u,v]=tankPrintUV([x,y,z],rig);
  return [x+fade*(u-x),v];
}
