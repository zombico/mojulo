// Fit once per compiled hand, then reuse the frame as the lock for
// reachTarget. The plane is defined by the visible skin of the hand.
import { rigNodesAt, boneFrames, skinLayered } from './station-loft-rig.js';
import { handFeatures } from './hero-reach.js';
import { alignFrame } from './hero-grip.js';
import { add, sub, dot, unit, scl, len } from './body-relational-vec.js';

const fingers = ['index','middle','ring','little'];
const digits = ['thumb',...fingers];

export function palmBraceFrame(mesh,skin,R,side,{at,approach,face=[0,0,1]}) {
  const {wrist,axes:{along,across,palm}} = handFeatures(R,side);
  const parts = new Map(['hand',...digits].map(name=>[name+side,name]));
  const points = new Set();
  for (const tri of mesh.faces) for (const i of tri) {
    if (parts.has(mesh.provenance[i].part)) points.add(i);
  }
  const indices = [...points], names = indices.map(i=>parts.get(mesh.provenance[i].part));
  if (new Set(names).size!==parts.size) throw new Error('Palm brace needs a complete hand mesh');
  const handMesh = {vertices:indices.map(i=>mesh.vertices[i])};
  const bind = {joints:indices.map(i=>skin.joints[i]),weights:indices.map(i=>skin.weights[i])};
  function surface(hand) {
    const nodes = rigNodesAt(R,{support:'none',['fingers'+side]:hand}).nodes;
    const frames = boneFrames(R,R.joints,nodes);
    return skinLayered(handMesh,bind,frames).map(p=>sub(p,wrist));
  }
  const height = (p,n)=>dot(p,n);
  // The pad at the base of the thumb is thicker than the outside
  // heel. Find a small sideways roll that supports both.
  const hand = {thumb:{curl:-8,toPalm:16}};
  const pads = surface(hand).filter((_,i)=>names[i]==='hand'||names[i]==='thumb');
  let depth = Infinity, normal;
  for (let i=-16;i<=16;i++) {
    const n = unit(add(palm,scl(across,i/50)));
    const d = Math.max(...pads.map(p=>height(p,n)));
    if (d<depth) { depth=d; normal=n; }
  }
  // Extend each digit just enough to clear the plane. Independent
  // joints let us solve all four fingers in the same ten samples.
  const lo = fingers.map(()=>-40), hi = fingers.map(()=>12);
  for (let pass=0;pass<10;pass++) {
    fingers.forEach((name,j)=>{ hand[name]=(lo[j]+hi[j])/2; });
    const skinPoints = surface(hand);
    fingers.forEach((name,j)=>{
      const past = skinPoints.some((p,i)=>names[i]===name && height(p,normal)>depth);
      (past?hi:lo)[j]=hand[name];
    });
  }
  fingers.forEach((name,j)=>{ hand[name]=lo[j]; });
  // Place the heel at the support depth, independent of which fingertip is nearest.
  const heel = sub(handFeatures(R,side).surfaces.palmHeel.p,wrist);
  const p = add(wrist,add(heel,scl(normal,depth-dot(heel,normal))));
  const direction = unit(approach);
  if (!(len(approach)>1e-9) || !(len(face)>1e-9) || Math.abs(dot(direction,unit(face)))>.999) throw new Error('Palm brace needs distinct approach and finger directions');
  const m = alignFrame(normal,along,direction,face);
  const goal = sub(at,m.map(row=>dot(row,sub(p,wrist))));
  return {at,approach:direction,goal,p,wrist,m,surface:'palmHeel',hand,braceNormal:normal};
}
