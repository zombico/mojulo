// Adult anime fit, applied once to the expanded loft. Keep the original
// point IDs, rig and skin format so bindLayered and GLB use the same fit.
import { exp, pow } from '../../util/dmath.js';
import { loftPart, pinFrame } from './station-loft.js';
import { placeSurfaceOffset, surfaceLocalOffset } from './surface-pin.js';

const mix = (a,b,t) => a + (b-a)*t;
const bell = x => exp(-x*x);
const station = (part,id) => part?.stations?.find(s => s.id === id);
const copy = part => JSON.parse(JSON.stringify(part));

// The face is pinned in a local frame. Fit in head-relative units and
// return only the affected offsets to that frame. Preserve the chin tip.
export function fitAnimeUnderside(face, cranium, { base, span, broad }) {
  const frame = pinFrame(loftPart('cranium',cranium),face.pin);
  const offsets = { ...face.offsets };
  for (const [id,offset] of Object.entries(offsets)) {
    const p = placeSurfaceOffset(frame,offset);
    const [x,y,z] = p.map((v,i) => (v-base[i])/span);
    if (Math.abs(x)>.65 || z>.42 || y>.58) continue;
    if (y<0) {
      const w = span*bell(x/.31)*bell((y+.32)/.155)*bell((z-.07)/.14);
      p[1] += .055*w;
      p[2] += .044*w;
    } else if (z<0) {
      p[2] -= span*.023*bell(x/.19)*bell((z+.235)/.07)*bell((y-.29-.07*broad)/.13);
    } else continue;
    offsets[id] = surfaceLocalOffset(frame,p);
  }
  return { ...face, offsets };
}

// Hold the neckline on the trunk. Keep the clavicle contributions on
// the shoulder slope, transferring only its former neck share.
function anchor(part) {
  for (const [key,weights] of Object.entries(part.bind.blend)) {
    if (!weights.neck) continue;
    const { neck, ...rest } = weights;
    part.bind.blend[key] = { ...rest, torso:(rest.torso||0)+neck };
  }
}

function fitRoot(neck,torso,top,rib,broad) {
  const [root,lower] = neck.stations;
  const shoulder = station(torso,'st3').points;
  const z = station(torso,'st4').points.sideR[2], h = z-shoulder.front[2];
  const [width,cy] = lower.points.sideR;
  const depth = lower.points.front[1]-cy, y = -.26*width;
  const layers = top ? [torso,top] : [torso];
  for (const slot of neck.slots) {
    const p = lower.points[slot], b = root.points[slot];
    const c = (p[1]-cy)/depth, front = Math.max(0,c);
    const lift = z+h*(.13-.60*pow(front,1.45)+.05*Math.max(0,-c));
    p[0] *= 1.15-.15*broad;
    p[1] = y+width*c*(.98-.12*broad+.08*Math.max(0,-c));
    p[2] = lift;
    b[0] *= .95-.18*broad;
    b[1] = y+.82*width*c;
    if (slot==='frontR'||slot==='frontL') p[1]+=width*.085;
    for (const piece of layers) {
      const ease = piece===top ? .082 : 0;
      const rim = station(piece,'st4').points[slot];
      const mid = station(piece,'st3_st4_50').points[slot];
      rim[0]=p[0]*(.97+ease);
      rim[1]=y+(p[1]-y)*(.97+ease);
      rim[2]=lift-h*(.16-ease);
      mid[2]=mix(mid[2],mix(shoulder[slot][2],rim[2],.36)+ease*width,.75);
      if (slot==='frontR'||slot==='frontL') { mid[2]+=h*.095; mid[1]+=width*.052; }
      if (slot.startsWith('frontSide')) mid[2]+=h*.055;
      if (slot.startsWith('back')) mid[1]=mix(mid[1],mix(shoulder[slot][1],rim[1],.52)-ease*width,.7);
      if (piece===top) {
        for (const [u,a,d] of [[3.75,mid,rim],[3.25,station(top,'st3').points[slot],mid]]) {
          const v=top.stations.find(s=>s.u===u).points[slot];
          for (let k=0;k<3;k++) v[k]=mix(a[k],d[k],.5)+(k===2?width*.022:0);
        }
      }
    }
    if (rib) for (const [i,row] of rib.stations.entries()) {
      const scale=[1.04,1.155,1.115,1.07][i];
      row.points[slot]=[p[0]*scale,y+(p[1]-y)*scale,lift+h*([-.26,-.10,.02,.105][i]-.34*(1-front)*front)];
    }
  }
  for(const piece of layers) {
    piece.caps.tip=[0,-.25*width,z+.12*h];
    anchor(piece);
  }
  if (rib) {
    rib.caps.tip=[0,-.25*width,z+.12*h];
    rib.bind='torso';
  }
  Object.assign(neck.bind.blend,{st0:{torso:1},st1:{torso:1},st2:{torso:.28,neck:.72}});
}

export function withAnimeNeck(recipe,hero) {
  if (!hero?.animeNeck || hero.head!=='anime' || hero.form==='realistic') return recipe;
  const parts = {...recipe.parts}, joints = recipe.rig.joints;
  const base = joints.headBase.at, span = base[2]-joints.neckHub.at[2];
  if (!(span>0) || !station(parts.neck,'st4') || !station(parts.torso,'st3')) return recipe;
  const neck = parts.neck = copy(parts.neck);
  const lower = station(recipe.parts.neck,'st1').points;
  const [width,cy] = lower.sideR;
  const shoulder = station(parts.torso,'st3').points;
  const halfSpan = shoulder.sideR?.[0] ?? Math.max(...Object.values(shoulder).map(p=>p[0]));
  const broad = Math.min(1,Math.max(0,(width/halfSpan-.20)/.06));
  const matches = part => neck.slots.every(slot=>part?.slots?.includes(slot));
  // Only reshape a matching crew pattern or exposed root. Other garments
  // keep their authored collar and get the upper-neck treatment alone.
  const top=parts.top_torso, rib=parts.topRib_neck;
  const crew = matches(top) && matches(rib) && rib.stations.length===4 && station(top,'st3') && station(top,'st4') && station(top,'st3_st4_50')
    && [3.25,3.75].every(u=>top.stations.some(s=>s.u===u));
  if (matches(parts.torso) && station(parts.torso,'st4') && station(parts.torso,'st3_st4_50') && (crew || (!hero.outfit && !hero.kit))) {
    parts.torso=copy(parts.torso);
    if (crew) { parts.top_torso=copy(top); parts.topRib_neck=copy(rib); }
    fitRoot(neck,parts.torso,crew && parts.top_torso,crew && parts.topRib_neck,broad);
  }
  for (const slot of neck.slots) {
    const q=station(neck,'st2').points[slot];
    const c=(lower[slot][1]-cy)/(lower.front[1]-cy);
    q[0]*=.96-.055*broad;
    q[1]+=width*((.14+.12*c)*(1-.58*broad)+(slot.startsWith('frontSide') ? .095 : slot==='front' ? .04 : 0));
    const upper=station(neck,'st3').points[slot];
    upper[1]-=span*.056*Math.max(0,-c)*(1-.76*broad);
  }
  if (parts.face?.pin?.parent==='cranium' && parts.face.offsets) {
    // fitRoot changes the width. Save the original fit for rebuilding expression targets.
    const animeFaceFit = { base, span, broad };
    parts.face = fitAnimeUnderside(parts.face, parts.cranium, animeFaceFit);
    return { ...recipe, parts, animeFaceFit };
  }
  return {...recipe,parts};
}
