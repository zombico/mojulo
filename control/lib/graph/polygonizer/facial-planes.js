// Law 90. Sample the front envelope in reference millimetres. The eyes
// remain separate rigid parts. Refit the skin before pinning hair to it.
import * as DM from '../../util/dmath.js';

const ease = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bell = x => DM.exp(-x * x);

function deform(mesh, mm, local, offset) {
  const points = { ...mesh.points }, normals = { ...mesh.normals };
  for (const [id,p] of Object.entries(points)) {
    const [x,y,z] = local(p), [dx,dy] = offset(x,y,z);
    if (!dx && !dy) continue;
    points[id] = [p[0] + mm * dx, p[1] + mm * dy, p[2]];
    // Inverse transpose of the local deformation. Height is unchanged.
    const diff = (i,j,k) => {
      const a = offset(x+i,y+j,z+k), b = offset(x-i,y-j,z-k);
      return [2*(a[0]-b[0]), 2*(a[1]-b[1])];
    };
    const [a,b] = diff(.25,0,0), [c,d] = diff(0,.25,0), [e,f] = diff(0,0,.25);
    const [u,v,t] = normals[id], det = (1+a)*(1+d)-b*c;
    const nx = ((1+d)*u-b*v)/det, ny = ((1+a)*v-c*u)/det;
    const nz = t-e*nx-f*ny, len = Math.hypot(nx,ny,nz);
    if (len) normals[id] = [nx/len,ny/len,nz/len];
  }
  return { ...mesh, points, normals };
}

function envelope(mesh, local) {
  const samples = Object.values(mesh.points).map(local).filter(p => p[1] >= 55);
  return (left,right,bottom,top,measure = (a,y) => y) => {
    let peak = -Infinity;
    for (const [x,y,z] of samples) {
      const a = Math.abs(x);
      if (a >= left && a <= right && z >= bottom && z <= top) peak = Math.max(peak, measure(a,y,z));
    }
    return peak;
  };
}
const lateral = a => a;
const weight = (delta,a,b) => Number.isFinite(delta) ? ease(a,b,delta) : 0;

function femalePlanes(mesh, mm, men) {
  const local = ([x,y,z]) => [x/mm,y/mm,(z-men)/mm];
  const at = envelope(mesh,local);
  const inner = at(16,23,66,80), outer = at(48,54,66,80);
  if (!Number.isFinite(inner + outer)) return mesh;
  const flat = 1 - ease(0,10,inner-outer), wide = ease(57,67,at(0,Infinity,66,80,lateral));
  const arch = weight(at(24,36,111,122)-at(24,36,94,104),6,1.5);
  const bridge = weight(at(0,4,95,102)-at(8,13,95,102),5.5,1.5);
  const fullness = weight(at(38,46,36,49)-at(38,46,60,72),-6,0);
  if (!flat && !wide && !arch && !bridge && !fullness) return mesh;
  return deform(mesh,mm,local,(x,y,z) => {
    const a = Math.abs(x), sign = Math.sign(x);
    const w = ease(30,78,y)*ease(32,55,z)*(1-ease(78,94,z));
    let dx = -sign*2.5*wide*ease(34,67,a)*w;
    let dy = w*flat*(2.3*bell(x/14)*bell((z-70)/19)-4.3*ease(27,61,a)*bell((z-72)/39));
    if (arch && z > 104 && z < 164) {
      const mask = arch*ease(45,86,y)*ease(104,115,z)*(1-ease(145,164,z));
      const ridge = bell((z-115-3*bell((a-28)/19))/10)*(0.45+3.25*bell((a-24)/19))*(1-ease(36,56,a));
      const frontal = 2.35*bell((z-141)/21)*bell(a/55);
      const temple = ease(106,120,z)*bell((z-119)/21);
      dx -= sign*1.6*mask*ease(43,66,a)*temple;
      dy += mask*(ridge+frontal-3.7*ease(39,66,a)*temple);
    }
    if (bridge && a < 17 && z > 68 && z < 116) {
      const mask = bridge*ease(83,98,y)*ease(68,78,z)*(1-ease(107,116,z))*(1-ease(11,17,a));
      dx -= mask*0.95*sign*ease(0,8,a)*bell((z-86)/14);
      dy -= mask*(2.95*bell((z-98)/10)*bell(x/14)+2.3*bell((a-9)/5)*bell((z-92)/14));
    }
    if (fullness && a > 23 && z > 20 && z < 75) {
      const cheek = fullness*ease(55,88,y)*ease(23,42,a)*(1-ease(47,65,a))*ease(20,39,z)*(1-ease(48,75,z));
      dx -= sign*1.9*cheek;
      dy -= 3.4*cheek;
    }
    return [dx,dy];
  });
}

// Fit the brow against the finished nasal root, preserving the lid margins.
function balanceBrow(mesh,mm,local) {
  const at = envelope(mesh,local);
  const gap = at(14,32,6,17)-at(0,4,-9,-3);
  if (!Number.isFinite(gap) || gap <= 1) return mesh;
  const strength = Math.min(1,(gap-1)/4.4);
  return deform(mesh,mm,local,(x,y,z) => {
    const a = Math.abs(x);
    if (a >= 49 || y <= 74 || z <= -35 || z >= 48) return [0,0];
    const ridge = 2.75*bell((a-22)/17)*bell((z-7.3)/12)*(1-ease(36,49,a))*ease(-3.7,4.3,z);
    const inner = 2.35*bell((a-17)/9)*bell((z+3.7)/10)*(1-ease(20,26,a));
    const bridge = (2.2*bell((z+10.7)/11)+1.05*bell((z+18.7)/8))*bell(x/9)*(1-ease(12,19,a))*ease(-34.7,-23.7,z);
    const clearance = 1-ease(19,25,a)*(1-ease(3,10,z));
    const mask = strength*clearance*ease(74,94,y)*ease(-35,-29,z)*(1-ease(38,48,z));
    return [0,mask*(bridge-ridge-inner)];
  });
}

export function fitFacialPlanes(mesh,fit,globe) {
  if (!mesh?.normals || !fit?.k || !globe?.points) return mesh;
  const mm = fit.k/1700;
  let low = Infinity, high = -Infinity, front = -Infinity;
  for (const [,y,z] of Object.values(globe.points)) {
    low = Math.min(low,z);
    high = Math.max(high,z);
    front = Math.max(front,y/mm);
  }
  if (!(high > low)) return mesh;
  const eye = (low+high)/2;
  const local = ([x,y,z]) => [x/mm,y/mm,(z-eye)/mm];
  if (fit.sex === 'female') mesh = femalePlanes(mesh,mm,fit.men);
  mesh = balanceBrow(mesh,mm,local);
  const at = envelope(mesh,local);
  const excess = at(40,Infinity,4,14,lateral)-at(40,Infinity,-24,-17,lateral);
  const taper = Number.isFinite(excess) ? Math.min(5.2,Math.max(0,excess)) : 0;
  const ramp = ease(2,8,at(17,24,-7,0)-front);
  const narrow = (a,y,z) => taper*ease(49,67,a)*ease(-10,52,y)*ease(-24,5,z)*(1-ease(22,77,z));
  // Measure the 35-degree silhouette after narrowing the temples.
  const extent = (a,y,z) => {
    const dx = narrow(a,y,z);
    return 0.819*(a-dx)+0.574*(y-0.26*dx*ease(55,85,y));
  };
  const peak = at(40,Infinity,-20,-14,extent)-(at(40,Infinity,-32,-28,extent)+at(40,Infinity,-6,-2,extent))/2;
  const rounding = weight(peak,2,5);
  if (!taper && !ramp && !rounding) return mesh;
  const fitted = deform(mesh,mm,local,(x,y,z) => {
    if (y <= -10 || z <= -44 || z >= 77) return [0,0];
    const a = Math.abs(x), dx = narrow(a,y,z);
    const inner = 4.7*ramp*ease(1,22,a)*(1-ease(23,29,a))*bell((z+3.7)/12.5)
      *ease(-40,-28,z)*(1-ease(22,34,z))*ease(front-8,front+6,y);
    const pad = rounding*ease(39,59,a)*ease(50,85,y)*bell((z+17)/10)*ease(-44,-34,z)*(1-ease(-8,0,z));
    return [-Math.sign(x)*(dx+1.5*pad),-inner-0.26*dx*ease(55,85,y)-2.4*pad];
  });
  if (!ramp) return fitted;
  // Remove only the residual wall between the fixed bridge and inner lid.
  const after = envelope(fitted,local);
  const anchor = after(8,12,-7,-2), corner = after(20,24,-7,-2);
  if (!Number.isFinite(anchor+corner) || Math.min(anchor,corner) < front-8) return fitted;
  const depth = Math.min(3.6,Math.max(0,corner-front+1))*ramp;
  return deform(fitted,mm,local,(x,y,z) => {
    const a = Math.abs(x);
    if (a <= 9 || a >= 30 || z <= -24 || z >= 17) return [0,0];
    const span = ease(9,22,a)*(1-ease(23,30,a));
    const height = bell((z+3.5)/9)*ease(-24,-17,z)*(1-ease(10,17,z));
    return [0,-depth*span*height*ease(anchor-12,anchor-1,y)];
  });
}

// Keep the existing male pole's fifth as a reference independent of lid width.
// The wider female lids use a head-height reference with partial width scaling.
export const orbitalSpacing = sex => sex === 'female' ? { orbitalCenter: 0.1463 } : { orbitalFifths: 0.215 };

// Continue the nape towards the occiput. A shallow waist under the upper
// pad gives compression room. Fade out before the ears and the shared rim.
export function fitNape(mesh, rig) {
  if (!rig?.segmentedNeck || !mesh?.normals) return mesh;
  const hub = rig.joints.neckHub.at, span = rig.joints.headBase.at[2] - hub[2];
  const local = p => p.map((v, i) => (v - hub[i]) / span);
  const edge = new Set(mesh.boundary?.flat());
  const low = Math.max(0.58, ...[...edge].map(id => local(mesh.points[id])).filter(p => p[1] < -0.1).map(p => p[2]));
  if (low >= 0.94) return mesh;
  return deform(mesh, span / 1000, p => local(p).map(v => 1000 * v), (x,y,z) => {
    if (y >= -35 || z <= low * 1000 || z >= 1470) return [0,0];
    const a = Math.abs(x);
    const mask = ease(low*1000, 940, z) * (1-ease(1190,1470,z)) * (1-ease(290,455,a))
      * ease(35,225,-y) * (1-ease(445,610,-y));
    const ridge = 91 * bell((z-1100)/245) - 19 * bell((z-900)/82);
    const side = bell((a-249)/110) * bell((z-1030)/240);
    return [Math.sign(x) * mask * 28 * side, -mask * (ridge + 18 * side)];
  });
}
