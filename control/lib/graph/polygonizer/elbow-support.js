// Law 90. The arm lofts already meet at the same ring. Use the same
// indices at the joint so its normal follows both sides of the bend.
import { validateRig, rigNodesAt, boneFrames } from './station-loft-rig.js';
import { add, sub, scl, dot, len, unit, r6 } from './body-relational-vec.js';

const ease = x => { const t = Math.min(1,Math.max(0,x)); return t*t*(3-2*t); };
export function stitchElbows(mesh,parts) {
  const ids = new Map(mesh.pointIds.map((id,i)=>[id,i])), shared = new Map(), caps = new Set();
  for (const side of ['R','L']) {
    const upper = 'upperArm'+side, lower = 'foreArm'+side;
    const a = parts[upper], b = parts[lower];
    if (!a?.sharedElbow || !b?.slots) continue;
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

export function fitElbows(recipe) {
  const parts = {...recipe.parts}, folds = {...recipe.rig.folds};
  const sides = ['R','L'].filter(side=>{
    const a = parts['upperArm'+side], b = parts['foreArm'+side];
    return folds['elbowFold'+side] && a?.slots && b?.slots && a.slots.length===b.slots.length &&
      a.slots.every(k=>b.slots.includes(k) && len(sub(a.stations.at(-1).points[k],b.stations[0].points[k]))<1e-6);
  });
  if (!sides.length) return recipe;
  for (const side of sides) {
    const name='upperArm'+side, fold='elbowFold'+side;
    parts[name]={...parts[name],sharedElbow:true};
    folds[fold]={...folds[fold],push:r6(folds[fold].push*.24)};
  }
  const rig={...recipe.rig,folds}, R=validateRig(rig), correctives=[...(recipe.correctives??[])];
  for (const side of sides) {
    const shoulder='shoulder'+side, elbow='elbow'+side, wrist='wrist'+side;
    const pivot=R.joints[elbow], span=len(sub(R.joints[shoulder],pivot));
    const first={}, deep={};
    const poses=[105,145].map(angle=>{
      const nodes=rigNodesAt(R,{[elbow]:angle}).nodes;
      const up=unit(sub(nodes[shoulder],nodes[elbow])), down=unit(sub(nodes[wrist],nodes[elbow]));
      return {frames:boneFrames(R,R.joints,nodes),axis:unit(sub(up,down)),origin:nodes[elbow]};
    });
    for (const upper of [true,false]) {
      const part=(upper?'upperArm':'foreArm')+side, limb=parts[part], bind=limb.bind;
      const dir=unit(sub(R.joints[upper?shoulder:wrist],pivot));
      for (const row of limb.stations) for (const slot of limb.slots) {
        const p=row.points[slot], t=dot(sub(p,pivot),dir)/span;
        if (t<=0 || t>=.8) continue;
        const local=row.id+'.'+slot, id=part+'/'+local;
        const weights=Object.entries(bind.blend?.[local]??bind.blend?.[row.id]??{[bind.bone]:1});
        const rad=sub(sub(p,pivot),scl(dir,t*span));
        const front=ease(rad[1]/(.14*span));
        const belly=Math.exp(-(((t-(upper?.52:.32))/(upper?.21:.23))**2))*ease((.8-t)/.2)*ease(t/.24);
        const shape=[rad[0]*.06,span*(upper?.044:.016)*front,0].map(v=>v*belly);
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
          const depth=Math.max(0,.012*span*ease(t/.15)-gap);
          return add(offset,scl(grad,depth*ease(t/.06)*ease((.8-t)/.16)/Math.max(.4,dot(grad,grad))));
        }
        const a=contact(poses[0],shape), b=sub(contact(poses[1],a),a);
        if (len(a)>.0001) first[id]=a.map(r6);
        if (len(b)>.0001) deep[id]=b.map(r6);
      }
    }
    const driver={bend:shoulder,joint:elbow,to:wrist};
    correctives.push({id:'elbowFlex'+side,driver:{...driver,from:12,full:105},d:first},
      {id:'elbowContact'+side,driver:{...driver,from:101,full:145},d:deep});
  }
  return {...recipe,rig,parts,correctives};
}
