import {heroTape} from '../../lib/graph/polygonizer/hero-sizing.js';
import {hipEase} from './hip-tape.js';

const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};

// Positive ease of the *worn* mesh in cm. A stretch pattern may be cut
// smaller than its wearer, but the rendered surface still needs clearance.
export function hipTarget(bottom,fit,body) {
  if(!bottom || bottom.kind==='skirt' || bottom.leg!=='long' || bottom.into ||
      (bottom.pockets && bottom.pockets!=='none') || ['wide','breeches'].includes(bottom.cut) ||
      !['woven','knit'].includes(bottom.family) || !(body>0) || !Number.isFinite(fit)) return null;
  const stretch=bottom.cloth==='jersey'||bottom.family==='knit';
  const skin=bottom.fit==='skin';
  const cut=bottom.cut==='straight'?1:bottom.cut==='skinny'?-1:0;
  const bias=bottom.fit==='loose'?3:bottom.fit==='fitted'?-1:0;
  const cm=skin?(stretch?2.5:4)+fit*2:(stretch?3:5)+fit*6+cut+bias;
  return Math.round(10*cm*Math.sqrt(body/100))/10;
}

const directions=Array.from({length:40},(_,i)=>[Math.cos(i*Math.PI/20),Math.sin(i*Math.PI/20)]);
// Half planes of the underlying body at evenly spaced heights. Read from
// the intact mesh before covered skin is removed in the fixed export.
export function envelope(source,z0,step,parts=/^(pelvis|thigh[LR]|torso)$/) {
  const rows=Array.from({length:25},()=>new Float64Array(directions.length).fill(-Infinity));
  const body=source.provenance.map(p=>parts.test(p.part));
  for(const f of source.faces) {
    if(!f.every(i=>body[i])) continue;
    for(let j=0;j<f.length;j++) {
      const a=source.vertices[f[j]],b=source.vertices[f[(j+1)%f.length]];
      if(a[2]>=b[2]) continue;
      for(let r=Math.max(0,Math.ceil((a[2]-z0)/step));r<rows.length && z0+r*step<b[2];r++) {
        const t=(z0+r*step-a[2])/(b[2]-a[2]);
        const x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
        directions.forEach(([u,v],k)=>{rows[r][k]=Math.max(rows[r][k],u*x+v*y)});
      }
    }
  }
  return ([x,y,z])=>{
    const q=(z-z0)/step,r=Math.floor(q),t=q-r;
    if(r<0 || r+1>=rows.length || !Number.isFinite(rows[r][0]+rows[r+1][0])) return 0;
    let gap=0;
    directions.forEach(([u,v],k)=>{
      gap=Math.max(gap,u*x+v*y-rows[r][k]*(1-t)-rows[r+1][k]*t);
    });
    return gap;
  };
}

export function fitHipEase(mesh,source,rig,profile,tape) {
  const bottom=profile.language.bottom;
  if(!mesh.seatJoin || mesh.fabricEase || hipTarget(bottom,profile.value,100)==null) return mesh;
  if(tape===undefined) tape=heroTape(source,rig);
  const before=hipEase(mesh,rig,tape);
  if(!before) return mesh;
  const target=hipTarget(bottom,profile.value,before.body);
  if(before.ease<=target) return mesh;
  const z=rig.joints.neckHub.at[2]-tape.drop.hip/100;
  const radius=before.body/(200*Math.PI);
  const gap=envelope(source,z-radius*1.4,radius/10);
  const take=(before.ease-target)/(200*Math.PI);
  const clothPins=[...mesh.clothPins];
  const anchor=mesh.pointIds.indexOf('pelvis/back');
  const vertices=mesh.vertices.map((p,i)=>{
    if(!/^(bottom|skinBottom)_(pelvis|leg[RL])$/.test(mesh.provenance[i].part)) return p;
    const [x,y,h]=p, dist=Math.hypot(x,y);
    if(!dist) return p;
    const height=(h-z)/radius;
    const weight=smooth((.68-height)/.57)*smooth((1.28+height)/.98);
    if(!weight) return p;
    // Keep a small share of the support on the pelvic floor as the
    // upper thigh rotates. Fade it before the free leg and waistband.
    const stiffness=bottom.family==='woven' && bottom.cloth!=='jersey' ? 7 : 3;
    const support=Math.min(.16,take/radius*stiffness)*weight;
    if(anchor>=0) clothPins.push([i,[i,anchor],[1-support,support]]);
    const available=Math.max(0,gap(p)-.003);
    // Keep the fold mobile. Prefer taking excess at the outer side seams.
    const side=Math.abs(x)/dist;
    const shift=Math.min(take*(.35+side*side),available)*weight;
    return [x-x*shift/dist,y-y*shift/dist,h];
  });
  return {...mesh,vertices,clothPins,fabricEase:{target,before:before.ease}};
}
