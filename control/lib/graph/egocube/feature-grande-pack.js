// Head units. One rigid accessory on the torso, including the harness. Keep
// the roll behind the neck so it clears the raised head on all fours.
export const packColours = {
  Canvas: '#68703e', Pocket: '#909055', Leather: '#974923', Brass: '#eda541',
  Blanket: '#b33b24', Lining: '#ffbc69',
};

export function grandePack(build, h) {
  const points = {}, faces = {}, groups = {};
  const chest = build.eggs.find(e => e.name === 'chest');
  const depth = chest.r[2] / .648, dz = build.joints.shoulder[2] - 2.256;
  let nv = 0, nf = 0;
  function point(x,y,z,gear) {
    const key = 'p' + nv++;
    points[key] = [x,y*depth-(gear ? .13 : 0),z+dz-(gear ? .25 : 0)].map(v => Math.round(v*h*1e6)/1e6);
    return key;
  }
  // Each section is [centre, two perpendicular half axes]. Follow the
  // path in the direction of their cross product, capping both ends.
  function sweep(group, sections, n = 8, power = .36, gear = true) {
    const face = (...tri) => { const id = 'f' + nf++; faces[id] = tri; groups[id] = group; };
    const shape = v => Math.sign(v) * Math.abs(v)**power;
    const rings = sections.map(([c,u,v]) => Array.from({length:n}, (_,i) => {
      const a = 2*Math.PI*(i+.5)/n;
      return point(...c.map((p,k) => p + u[k]*shape(Math.cos(a)) + v[k]*shape(Math.sin(a))),gear);
    }));
    for (let k=1; k<rings.length; k++) {
      const a = rings[k-1], b = rings[k];
      for (let i=0; i<n; i++) {
        const j = (i+1)%n;
        face(a[i],a[j],b[j]);
        face(a[i],b[j],b[i]);
      }
    }
    const a = rings[0], b = rings.at(-1);
    for (let i=1; i<n-1; i++) {
      face(a[0],a[i+1],a[i]);
      face(b[0],b[i],b[i+1]);
    }
  }
  function pouch(group,x,y,z,w,d,t,gear = true) {
    sweep(group, [[-1,.8],[-.72,1],[.72,1],[1,.8]].map(([s,r]) =>
      [[x,y,z+s*t],[w*r,0,0],[0,d*r,0]]),8,.36,gear);
  }
  pouch('Canvas',0,-.84,1.88,.66,.42,.54);
  pouch('Pocket',0,-1.22,1.78,.47,.15,.29);
  pouch('Canvas',0,-1.31,1.95,.48,.09,.13);
  pouch('Leather',0,-1.39,1.85,.085,.04,.18);
  pouch('Brass',0,-1.43,1.82,.079,.025,.06);
  const roll = (group,x,w,r) => sweep(group, [-1,1].map(s =>
    [[x+s*w,-1.03,2.43],[0,r,0],[0,0,r]]),12,1);
  roll('Blanket',0,.765,.194);
  for (const side of [-1,1]) {
    roll('Leather',side*.42,.056,.207);
    roll('Lining',side*.766,.012,.15);
    roll('Blanket',side*.78,.01,.085);
    pouch('Leather',side*.52,-1.154,1.9,.056,.08,.44);
    pouch('Brass',side*.52,-1.229,2.04,.064,.04,.061);
    // Webbing wraps from the pack over the shoulder, down the chest and
    // under the arm. The width stays across the shoulder at the crest.
    const path = [[.44,-.97,2.02],[.5,-.48,2.46],[.53,-.16,2.63],[.54,.16,2.61],
      [.56,.42,2.44],[.58,.55,2.21],[.69,.68,1.94],[.96,.46,1.72],
      [1.10,.08,1.66],[1.01,-.37,1.63],[.83,-.67,1.6],[.59,-.96,1.54]];
    sweep('Leather',path.map(([x,y,z],i) => {
      const a = path[Math.max(0,i-1)], b = path[Math.min(path.length-1,i+1)];
      const dy = b[1]-a[1], dz = b[2]-a[2], k = (i < 7 ? .038 : .084)/Math.hypot(dy,dz);
      return [[side*x,y,z],[i < 7 ? .092 : .043,0,0],[0,k*dz,-k*dy]];
    }),8,.36,false);
    pouch('Brass',side*.57,.535,2.32,.096,.046,.052,false);
  }
  return { name:'backpack', kind:'mesh', group:'Canvas', closure:'closed',
    mesh:{points,faces,groups}, bind:{bone:'torso'} };
}
