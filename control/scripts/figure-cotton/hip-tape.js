import {convexHull} from '../../lib/graph/polygonizer/vajra-body.js';

// Measure a taut wrap across both legs, like heroTape. Use its body
// landmark so changing a cut cannot move the measurement up or down.
export function hipEase(mesh,rig,tape) {
  if(!mesh.seatJoin || !tape?.girth?.hip) return null;
  const z=rig.joints.neckHub.at[2]-tape.drop.hip/100;
  const cloth=wrapCm(mesh,z,part=>/^(bottom|skinBottom)_(pelvis|leg[RL])$/.test(part));
  if(cloth==null) return null;
  const body=tape.girth.hip;
  return {body,cloth,ease:Math.round((cloth-body)*10)/10};
}

export function wrapCm(mesh,z,include) {
  const points=[];
  for(const face of mesh.faces) {
    if(!face.every(i=>include(mesh.provenance[i].part))) continue;
    for(let i=0;i<face.length;i++) {
      const a=mesh.vertices[face[i]],b=mesh.vertices[face[(i+1)%face.length]];
      if(!(a[2]<=z && z<b[2])) continue;
      const t=(z-a[2])/(b[2]-a[2]);
      points.push({x:a[0]+t*(b[0]-a[0]),y:a[1]+t*(b[1]-a[1])});
    }
  }
  const ring=convexHull(points);
  if(ring.length<3 || !ring.some(p=>p.x<0) || !ring.some(p=>p.x>0)) return null;
  let m=0,prev=ring.at(-1);
  for(const p of ring) {m+=Math.hypot(p.x-prev.x,p.y-prev.y);prev=p}
  return Math.round(m*1000)/10;
}
