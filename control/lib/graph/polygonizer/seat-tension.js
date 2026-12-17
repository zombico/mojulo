import {fitBreaks,flexBreaks} from './ankle-folds.js';
import {boneFrames,bindLayered,validateRig} from './station-loft-rig.js';
import {panelFolds,bendFolds} from './knee-folds.js';
import {clothRigidity} from './cloth-law.js';

// The outfit vocabulary includes weaves without a separate motion material.
// These are visual defaults. An explicit panel rigidity takes precedence.
export function kneeResponse(piece={},bottom={}) {
  const words={jersey:.18,knit:.24,cable:.35,denim:.72,twill:.56,canvas:.75,cotton:.45,nylon:.38};
  const stiffness=clothRigidity(piece) ?? clothRigidity({material:bottom.cloth}) ??
    (Object.hasOwn(words,bottom.cloth) ? words[bottom.cloth] : null) ?? (bottom.family==='knit' ? .24 : .5);
  return {give:.26-.21*stiffness,travel:.032+.012*stiffness};
}

const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};

// Store a compact submesh for each fitted region. Never connect nearby
// points across the two legs, or between trousers and a tucked shirt.
export function fitSeatTension(mesh,recipe,bottom) {
  if(!mesh.seatJoin || mesh.seatTension) return mesh;
  const rig=validateRig(recipe.rig);
  const z=rig.joints.hipR[2],leg=z-rig.joints.kneeR[2],rise=rig.joints.navel[2]-z;
  if(!(leg>0 && rise>0)) return mesh;
  const skin=bindLayered(mesh,recipe,rig);
  const seat=zone(mesh,rig,skin,leg,i=>{
    const h=mesh.vertices[i][2]-z;
    return smooth((h/leg+.8)/.28)*smooth((.78-h/rise)/.35);
  });
  if(!seat) return mesh;
  const knee=rig.joints.kneeR[2],calf=knee-rig.joints.ankleR[2];
  const part=recipe.parts.skinBottom_legR??recipe.parts.bottom_legR;
  if(part && calf>0) {
    // Keep the two bands disjoint. Fade well before the shoe or cuff.
    const hinge=zone(mesh,rig,skin,leg,i=>{
      const h=mesh.vertices[i][2]-knee;
      return h>0?smooth((.20-h/leg)/.11):smooth((.33+h/calf)/.18);
    });
    if(hinge) {
      // Carry tension along the length of each panel through fold rows.
      // Use the sewn path length, never a shortcut across the knee.
      const ids=new Map(hinge.ids.map((i,j)=>[mesh.pointIds[i],j]));
      const prefix=recipe.parts.skinBottom_legR?'skinBottom':'bottom';
      hinge.folds=[];
      for(const side of ['R','L']) {
        const name=prefix+'_leg'+side,panel=recipe.parts[name];
        if(!panel) continue;
        const folds=panelFolds(mesh,hinge,ids,name,panel,side,bottom);
        if(folds) hinge.folds.push(folds);
        for(const slot of panel.slots) {
          const path=panel.stations.map(s=>ids.get(name+'/'+s.id+'.'+slot));
          for(let j=3;j<path.length;j++) {
            let length=0;
            for(let k=j-2;k<=j;k++) {
              const a=mesh.vertices[hinge.ids[path[k-1]]],b=mesh.vertices[hinge.ids[path[k]]];
              if(!a || !b) {length=0;break}
              length+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
            }
            if(length) hinge.edges.push(path[j-3],path[j],length);
          }
        }
      }
      seat.knee={...hinge,passes:60,step:.14,...kneeResponse(part,bottom)};
    }
  }
  return fitBreaks({...mesh,seatTension:seat},recipe.parts,recipe.parts.skinBottom_legR?"skinBottom":"bottom",rig,bottom);
}

function zone(mesh,rig,skin,leg,weight) {
  const map=new Map(),ids=[],mobility=[],edges=[],seen=new Set();
  function index(i) {
    if(!map.has(i)) {map.set(i,ids.length);ids.push(i);mobility.push(weight(i))}
    return map.get(i);
  }
  for(const f of mesh.faces) {
    if(!f.every(i=>/^(bottom|skinBottom)_(pelvis|leg[RL])$/.test(mesh.provenance[i].part))) continue;
    for(let k=0;k<3;k++) {
      const i=f[k],j=f[(k+1)%3];
      if(!weight(i)&&!weight(j)) continue;
      const key=Math.min(i,j)*mesh.vertices.length+Math.max(i,j);
      if(seen.has(key)) continue;
      seen.add(key);
      const a=mesh.vertices[i],b=mesh.vertices[j];
      const length=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      if(length>.0001) edges.push(index(i),index(j),length);
    }
  }
  if(!ids.length) return null;
  const joints=ids.map(i=>skin.joints[i]),weights=ids.map(i=>skin.weights[i]);
  return {rig,ids,mobility,edges,joints,weights,leg};
}

// Solve in posed space so the two sides of a raised thigh can slide
// independently. Map the small displacements back into the existing
// sparse rest-offset stream for export.
export function relaxSeat(rest,nodes,seat) {
  const frames=boneFrames(seat.rig,seat.rig.joints,nodes);
  const upper=relaxZone(flexBreaks(rest,nodes,seat.breaks??[]),frames,seat);
  if(!seat.knee) return upper;
  const folded=bendFolds(upper,nodes,seat.knee.folds??[]);
  return relaxZone(folded,frames,seat.knee);
}

function relaxZone(rest,frames,{ids,mobility,edges,joints,weights,leg,give=.22,travel=.064,passes=80,step=.20}) {
  const pos=new Float64Array(ids.length*3),matrix=new Float64Array(ids.length*9);
  for(let i=0;i<ids.length;i++) {
    const p=rest[ids[i]];
    for(let k=0;k<4;k++) {
      const w=weights[i][k];
      if(!w) continue;
      const {head,restHead,m}=frames[joints[i][k]];
      for(let j=0;j<3;j++) {
        pos[i*3+j]+=w*head[j];
        for(let c=0;c<3;c++) {
          const a=w*m[j][c];
          matrix[9*i+3*j+c]+=a;
          pos[i*3+j]+=a*(p[c]-restHead[c]);
        }
      }
    }
  }
  const start=pos.slice(),shift=new Float64Array(pos.length);
  // Jacobi relaxation keeps the result independent of the order in which
  // panels were sewn. Transfer only the extension above the allowance.
  for(let pass=0;pass<passes;pass++) {
    let active=false;
    shift.fill(0);
    for(let e=0;e<edges.length;e+=3) {
      const a=edges[e]*3,b=edges[e+1]*3;
      const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
      const d=Math.sqrt(x*x+y*y+z*z),limit=edges[e+2]*(1+give);
      if(d<=limit) continue;
      active=true;
      const t=step*(1-limit/d);
      shift[a]+=t*x;shift[a+1]+=t*y;shift[a+2]+=t*z;
      shift[b]-=t*x;shift[b+1]-=t*y;shift[b+2]-=t*z;
    }
    if(!active) break;
    for(let j=0;j<pos.length;j+=3) {
      const w=mobility[j/3];
      for(let c=j;c<j+3;c++) pos[c]+=shift[c]*w;
      const x=pos[j]-start[j],y=pos[j+1]-start[j+1],z=pos[j+2]-start[j+2];
      const d=Math.sqrt(x*x+y*y+z*z),limit=w*leg*travel;
      if(d>limit) for(let c=j;c<j+3;c++) pos[c]=start[c]+(pos[c]-start[c])*limit/d;
    }
  }
  let out;
  for(let n=0;n<ids.length;n++) {
    const j=n*3,x=pos[j]-start[j],y=pos[j+1]-start[j+1],z=pos[j+2]-start[j+2];
    if(x*x+y*y+z*z<1e-10) continue;
    const [a,b,c,d,e,f,g,h,i]=matrix.subarray(n*9,n*9+9);
    const det=a*(e*i-f*h)+b*(f*g-d*i)+c*(d*h-e*g);
    // Leave the original skinning alone at a nearly singular fold.
    if(Math.abs(det)<.12) continue;
    const p=rest[ids[n]];
    out??=rest.slice();
    out[ids[n]]=[p[0]+((e*i-f*h)*x+(c*h-b*i)*y+(b*f-c*e)*z)/det,
      p[1]+((f*g-d*i)*x+(a*i-c*g)*y+(c*d-a*f)*z)/det,
      p[2]+((d*h-e*g)*x+(b*g-a*h)*y+(a*e-b*d)*z)/det];
  }
  return out??rest;
}
