// Local anatomy changes in the head's unpitched frame, before figure scale.
// Keep the face surface, UVs, neck registration and bone hierarchy intact.
export const WARP_KEYS = ['horns', 'chinSpikes', 'browRidges', 'ears'];

export function warpErrors(spec, label = 'formWarps') {
  if (spec === undefined) return [];
  if (!spec || typeof spec !== 'object' || Array.isArray(spec) || !Object.keys(spec).length)
    return [label + ': expected one or more feature strengths'];
  return Object.entries(spec).flatMap(([k,v]) => WARP_KEYS.includes(k) && Number.isFinite(v) && v >= 0 && v <= 1
    ? [] : [label + '.' + k + ': expected horns, chinSpikes, browRidges or ears in 0..1']);
}

// Closed tapered rings along a curved centre line. The first ring sits
// inside the skin. End caps share the same vertices as the side walls.
function taper(path, axes, group, back) {
  const points = [], faces = [], n = 8;
  for (const [x,y,z,r] of path) {
    const start = points.length;
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n, u = Math.cos(a)*r, v = Math.sin(a)*r;
      points.push(back([x,y,z].map((q,k) => q + u*axes[0][k] + v*axes[1][k])));
      const j = start + i, next = start + (i+1)%n;
      if (start) faces.push([j-n,next-n,j], [j,next-n,next]);
    }
  }
  const end = points.length-n;
  for (let i = 1; i < n-1; i++) faces.push([0,i+1,i], [end,end+i,end+i+1]);
  return { points, faces, groups: faces.map(() => group) };
}

export function warpHead(meshes, { formWarps = {}, hairLift = 0, pivot, pitch, eye }) {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  const turn = sin => ([x,y,z]) => [x, pivot[1]+c*(y-pivot[1])-sin*(z-pivot[2]), pivot[2]+sin*(y-pivot[1])+c*(z-pivot[2])];
  const flat = turn(-s), back = turn(s);
  const skin = meshes.face.points.map(flat);
  const chin = skin.reduce((a,b) => a[2] < b[2] ? a : b);
  const h = Math.max(...skin.map(p => p[2])) - chin[2];
  const w = Math.max(...skin.map(p => Math.abs(p[0])));
  const { horns, chinSpikes, ears, browRidges } = formWarps;
  // Find the front of this particular skull at the requested height and
  // lateral position. Hair, glasses and the eye slabs cannot become anchors.
  const front = (x,z) => {
    let depth = -Infinity;
    for (const [i,j,k] of meshes.face.faces) {
      const a = skin[i], b = skin[j], d = skin[k];
      const bx = b[0]-a[0], bz = b[2]-a[2], dx = d[0]-a[0], dz = d[2]-a[2];
      const det = bx*dz - bz*dx;
      if (Math.abs(det) < 1e-12) continue;
      const u = ((x-a[0])*dz - (z-a[2])*dx)/det, v = (bx*(z-a[2]) - bz*(x-a[0]))/det;
      if (u >= 0 && v >= 0 && u+v <= 1) depth = Math.max(depth, a[1]*(1-u-v)+b[1]*u+d[1]*v);
    }
    return depth;
  };
  const vertical = [[1,0,0],[0,1,-.4]];
  if (hairLift) for (const [name,m] of Object.entries(meshes)) {
    if (!name.startsWith('hair')) continue;
    m.points = m.points.map(flat).map(([x,y,z]) => {
      const t = Math.max(0, (z-chin[2])/h - .58);
      return back([x*(1+.12*t*hairLift), y, z + h*.29*t*t*hairLift]);
    });
  }
  for (const [suffix,sign] of [['L',-1],['R',1]]) {
    const ear = meshes['ear'+suffix];
    if (ears && ear) {
      const pts = ear.points.map(flat), zs = pts.map(p => p[2]), low = Math.min(...zs), height = Math.max(...zs)-low;
      ear.points = pts.map(([x,y,z]) => {
        const t = Math.max(0, ((z-low)/height-.34)/.66);
        const reach = t*t*height*ears;
        return back([x+sign*reach*1.22, y-reach*.36, z+reach*.46]);
      });
    }
    if (horns) {
      const x = sign*w*.49, z = chin[2]+h*.73, y = front(x,z);
      const length = h*horns, radius = h*.077*Math.sqrt(horns);
      if (Number.isFinite(y)) meshes['horn'+suffix] = taper([
        [x,y-radius*.86,z-radius*.54,radius*.77],
        [x,y+length*.024,z,radius],
        [x+sign*length*.061,y+length*.083,z+length*.115,radius*.76],
        [x+sign*length*.094,y+length*.09,z+length*.23,radius*.45],
        [x+sign*length*.105,y+length*.026,z+length*.35,radius*.04],
      ], vertical, 'Horn', back);
    }
    if (browRidges && eye) {
      const [ex,,ez] = flat(eye), path = [];
      for (const [u,v,r] of [[.2,.075,.12],[.6,.094,.83],[1,.108,1],[1.42,.11,.77],[1.77,.09,.12]]) {
        const x = sign*Math.min(w*.82, Math.abs(ex)*u), z = ez+h*v, y = front(x,z);
        if (Number.isFinite(y)) path.push([x,y-h*.004,z,h*.032*r*browRidges]);
      }
      if (path.length > 1) meshes['browRidge'+suffix] = taper(path, [[0,1,0],[0,0,.62]], 'Skin', back);
    }
  }
  if (chinSpikes) {
    const a = h*chinSpikes, r = .043*h*Math.sqrt(chinSpikes);
    const z = chin[2]+h*.035, y = front(0,z);
    if (Number.isFinite(y)) meshes.chinSpike = taper([
      [0,y-r,z+r*.26,r*.7], [0,y,z,r], [0,y+a*.048,z-a*.056,r*.64],
      [0,y+a*.07,z-a*.146,r*.05],
    ], [[1,0,0],[0,1,.52]], 'Horn', back);
  }
}
