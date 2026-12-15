// Law 90. The limb lofts already meet at the same ring. Use the same
// indices at the joint so its normal follows both sides of the bend.
import { validateRig, rigNodesAt, boneFrames } from './station-loft-rig.js';
import { add, sub, scl, dot, len, unit, r6 } from './body-relational-vec.js';

const ease = x => { const t = Math.min(1,Math.max(0,x)); return t*t*(3-2*t); };
const arm = { proximal:'upperArm', distal:'foreArm', start:'shoulder', joint:'elbow', end:'wrist', flag:'sharedElbow' };
const leg = { proximal:'thigh', distal:'shank', start:'hip', joint:'knee', end:'ankle', flag:'sharedKnee' };
export function stitchHinges(mesh,parts) {
  const active=[arm,leg].filter(({proximal,flag})=>
    parts[proximal+'R']?.[flag] || parts[proximal+'L']?.[flag]);
  if (!active.length) return mesh;
  const ids = new Map(mesh.pointIds.map((id,i)=>[id,i])), shared = new Map(), caps = new Set();
  for (const {proximal,distal,flag} of active) for (const side of ['R','L']) {
    const upper = proximal+side, lower = distal+side;
    const a = parts[upper], b = parts[lower];
    // A marked distal ring already has an anime bridge across the joint.
    if (!a?.[flag] || !b?.slots || b[flag]) continue;
    for (const slot of a.slots) shared.set(ids.get(lower+'/'+b.stations[0].id+'.'+slot),
      ids.get(upper+'/'+a.stations.at(-1).id+'.'+slot));
    caps.add(ids.get(upper+'/tip'));
    caps.add(ids.get(lower+'/back'));
  }
  const faces=[],faceIds=[],groups=[];
  mesh.faces.forEach((tri,i)=>{
    if (tri.some(v=>caps.has(v))) return;
    faces.push(tri.map(v=>shared.get(v)??v));
    faceIds.push(mesh.faceIds[i]);
    groups.push(mesh.groups[i]);
  });
  return {...mesh,faces,faceIds,groups};
}

export const fitHinges = recipe=>fitHinge(fitHinge(recipe,arm),leg);

// Retain an intermediate ring on each side of the patella. The
// reduced loft otherwise spans the whole corner with two long strips.
function kneeBand(limb,upper) {
  const stations=limb.stations.slice(), i=upper ? stations.length-1 : 1;
  const a=stations[i-1], b=stations[i], blend={...limb.bind.blend};
  const mid={id:'stKnee',u:r6((a.u+b.u)/2),points:{}};
  for (const slot of limb.slots) {
    mid.points[slot]=scl(add(a.points[slot],b.points[slot]),.5).map(r6);
    const weights={};
    for (const row of [a,b]) {
      const w=blend[row.id+'.'+slot]??blend[row.id]??{[limb.bind.bone]:1};
      for (const [bone,v] of Object.entries(w)) weights[bone]=(weights[bone]??0)+v*.5;
    }
    blend[mid.id+'.'+slot]=weights;
  }
  stations.splice(i,0,mid);
  return {...limb,stations,bind:{...limb.bind,blend}};
}

function fitHinge(recipe,limbSpec) {
  const {proximal,distal,start,joint,end,flag}=limbSpec;
  const knee=limbSpec===leg;
  const parts = {...recipe.parts}, folds = {...recipe.rig.folds};
  const sides = ['R','L'].filter(side=>{
    const a = parts[proximal+side], b = parts[distal+side];
    if (a?.[flag]) return false;
    return folds[joint+'Fold'+side] && a?.slots && b?.slots && a.slots.length===b.slots.length &&
      a.slots.every(k=>b.slots.includes(k) && len(sub(a.stations.at(-1).points[k],b.stations[0].points[k]))<1e-6);
  });
  if (!sides.length) return recipe;
  for (const side of sides) {
    const name=proximal+side, fold=joint+'Fold'+side;
    parts[name]={...parts[name],[flag]:true};
    folds[fold]={...folds[fold],push:r6(folds[fold].push*(knee ? .16 : .24))};
  }
  const rig={...recipe.rig,folds}, R=validateRig(rig), correctives=[...(recipe.correctives??[])];
  for (const side of sides) {
    const root=start+side, pivotId=joint+side, tip=end+side;
    const pivot=R.joints[pivotId], span=len(sub(R.joints[root],pivot));
    const first={}, deep={}, folded={};
    const limit=knee ? .89 : .8;
    const poses=(knee ? [90,135,150] : [105,145]).map(angle=>{
      // Free the foot to measure the actual fold, including the rest bend.
      const nodes=rigNodesAt(R,knee ? {support:'none',[pivotId]:angle} : {[pivotId]:angle}).nodes;
      const up=unit(sub(nodes[root],nodes[pivotId])), down=unit(sub(nodes[tip],nodes[pivotId]));
      return {angle:Math.acos(Math.max(-1,Math.min(1,-dot(up,down))))*180/Math.PI,frames:boneFrames(R,R.joints,nodes),axis:unit(sub(up,down)),origin:nodes[pivotId]};
    });
    for (const upper of [true,false]) {
      const part=(upper?proximal:distal)+side;
      const limb=knee ? kneeBand(parts[part],upper) : parts[part], bind=limb.bind;
      const dir=unit(sub(R.joints[upper?root:tip],pivot));
      const blend={...bind.blend};
      if (knee) parts[part]={...limb,bind:{...bind,blend}};
      for (const row of limb.stations) for (const slot of limb.slots) {
        const p=row.points[slot], t=dot(sub(p,pivot),dir)/span;
        if (t>=limit) continue;
        const local=row.id+'.'+slot, id=part+'/'+local;

        const rad=sub(sub(p,pivot),scl(dir,t*span));
        const front=ease(rad[1]/(.14*span));
        // The patellar ridge rides the rotating fold. Taper into the
        // quadriceps and tibia over the two rows either side of it.
        if (knee && front>0 && t<.16) {
          const f=ease((.17-t)/.15);
          const carry=upper ? proximal+side : distal+side;
          const prior=blend[local]??blend[row.id]??{[bind.bone]:1};
          const w={[joint+'Fold'+side]:front*f,[carry]:front*(1-f)};
          for (const [bone,v] of Object.entries(prior)) w[bone]=(w[bone]??0)+(1-front)*v;
          blend[local]=w;
        }
        if (t<=0) continue;
        const weights=Object.entries(blend[local]??blend[row.id]??{[bind.bone]:1});
        const belly=Math.exp(-(((t-(upper ? .52 : .32))/(upper ? .21 : .23))**2))*ease((.8-t)/.2)*ease(t/.24);
        const shape=knee
          ? scl([rad[0]*.06,upper ? -.012*span*front : 0,0],belly)
          : scl([rad[0]*.06,span*(upper ? .044 : .016)*front,0],belly);
        // In each sampled bend, move the inner surfaces to their own
        // sides of the hinge bisector. Project through the actual skin
        // weights to express the correction in the bind frame.
        function contact({frames,axis,origin},offset) {
          const normal=scl(axis,upper?1:-1);
          let grad=[0,0,0], gap=0;
          for (const [key,w] of weights) {
            const f=frames[R.boneIndex[key]], q=sub(add(p,offset),f.restHead);
            const direction=[0,1,2].map(i=>normal.reduce((sum,n,j)=>sum+n*f.m[j][i],0));
            gap+=w*(dot(normal,sub(f.head,origin))+dot(direction,q));
            grad=add(grad,scl(direction,w));
          }
          const depth=Math.max(0,(knee ? .003 : .012)*span*ease(t/.15)-gap);
          return add(offset,scl(grad,depth*ease(t/.06)*ease((limit-t)/.16)/Math.max(.4,dot(grad,grad))));
        }
        const a=contact(poses[0],shape), b=sub(contact(poses[1],a),a);
        if (len(a)>.0001) first[id]=a.map(r6);
        if (len(b)>.0001) deep[id]=b.map(r6);
        if (knee) {
          const offset=add(a,b), endDelta=sub(contact(poses[2],offset),offset);
          if (len(endDelta)>.0001) folded[id]=endDelta.map(r6);
        }
      }
    }
    const driver={bend:root,joint:pivotId,to:tip};
    correctives.push({id:joint+'Flex'+side,driver:{...driver,from:knee ? 20 : 12,full:knee ? poses[0].angle : 105},d:first},
      {id:joint+'Contact'+side,driver:{...driver,from:knee ? 94 : 101,full:knee ? poses[1].angle : 145},d:deep});
    if (knee) correctives.push({id:'kneeFolded'+side,
      driver:{...driver,from:poses[1].angle-3,full:poses[2].angle},d:folded});
  }
  return {...recipe,rig,parts,correctives};
}
