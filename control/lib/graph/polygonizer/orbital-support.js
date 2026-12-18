// The 4 mm reserve and the 12 mm limit are visual tuning for 218 mm portrait heads.
// Measure the *visible* surface rather than comparing skeletal control points.
export function measureOrbit(vertices, eyeX) {
  let brow=-Infinity, pad=-Infinity;
  for (const [x,y,z] of vertices) {
    if (Math.abs(Math.abs(x)-eyeX)>=3 || y<=50) continue;
    if (z>22 && z<34) brow=Math.max(brow,y);
    if (z>-17 && z< -9) pad=Math.max(pad,y);
  }
  if (!Number.isFinite(brow+pad)) throw Error('Missing brow or cheek samples');
  return {brow,pad,setback:Math.min(12,Math.max(0,Math.round(pad-brow+4)))};
}

function smooth(a,b,n) {
  const t=Math.max(0,Math.min(1,(n-a)/(b-a)));
  return t*t*(3-2*t);
}
const mix=(a,b,t)=>a+(b-a)*t;

// Rest surface equivalent of orbit.glsl at full blend. Apply before normals
// and skin attachments. Landmarks remain rig anchors in the original frame.
export function fitOrbitalSurface(head) {
  if (head.orbitalFit) throw Error('Orbital surface already fitted');
  const {eyeR:[cx,,cz],chR:[mouth]}=head.marks;
  const fit=measureOrbit(head.verts,cx);
  const verts=head.verts.map(([px,y,z])=>{
    const x=Math.abs(px), d=cz-z;
    const lateral=1-smooth(cx+4,cx+34,x);
    const old=smooth(5,22,d);
    const width=mix(smooth(6,cx*.96,x),smooth(mouth*.67,mouth+10,x),smooth(34,65,d));
    const base=width*old*(1-smooth(53,83,d));
    const pad=mix(smooth(1,19,d),old,smooth(15,26,d));
    const blend=(1-smooth(22,36,d))*smooth(2,7,d);
    const shape=mix(base,smooth(3,cx-1,x)*pad,blend);
    const shift=fit.setback*lateral*(1-.39*smooth(22,54,d))*smooth(37,80,y)*shape;
    return [px,y-shift,z];
  });
  return {...head,verts,orbitalFit:fit};
}
