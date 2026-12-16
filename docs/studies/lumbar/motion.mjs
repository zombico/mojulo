// Offline regression. Stream poses to disk so the high density figures can run separately.
import {deserialize} from 'node:v8';
import {readFileSync,writeFileSync,openSync,writeSync,closeSync} from 'node:fs';
import assert from 'node:assert/strict';
import {validateRig,layeredClip} from '@/lib/graph/polygonizer/station-loft-rig.js';
import {poseLayered} from '@/lib/graph/polygonizer/hero-gesture.js';
import {locomotionClips,motionPlan} from '@/lib/graph/polygonizer/hero-motion.js';
import {lumbarPart} from '@/lib/graph/polygonizer/body-lumbar.js';

const path=process.argv[2]+'/'+process.argv[3];
const {mesh,recipe,skin}=deserialize(readFileSync(path));
const R=validateRig(recipe.rig);
const {clips,seconds}=locomotionClips(motionPlan({walk:true,sprint:true}),R);
const stand={feet:Object.fromEntries(['L','R'].map(s=>[s,R.joints[R.legs[s].toeBase]]))};
const mix=(a,b,t)=>layeredClip([a,b],R,{loop:false})(t);
const ease=t=>t*t*(3-2*t);
function sample(t){
  // Match the step phase while ramping cadence, then settle on both feet.
  if(t<4.5){
    const u=Math.max(0,Math.min(1,(t-1.5)/.6));
    const phase=((t-.3*u*u-Math.max(0,t-2.1))/seconds.walk+
      (.3*u*u+Math.max(0,t-2.1))/seconds.sprint)%1;
    const walk=clips.walk(phase),run=clips.sprint(phase);
    if(t<1.5)return walk;
    if(t<2.1)return mix(walk,run,u);
    if(t<3.7)return run;
    return mix(run,stand,(t-3.7)/.8);
  }
  const depth=t<5.7?ease((t-4.5)/1.2):t<6.9?1-ease((t-5.7)/1.2):0;
  const twist=t<6.9?0:Math.sin(2*Math.PI*ease((t-6.9)/3.1));
  return {...stand,crouch:.38*depth,hinge:14*depth,spine:{sagittal:.83*depth+.32*twist**2,
    axial:.93*twist,lateral:.4*twist},elbowL:50*depth,elbowR:50*depth,
    shL:{pitch:42*depth,roll:15*twist**2},shR:{pitch:42*depth,roll:15*twist**2}};
}
const ids=[],index=new Map(),triangles=[],groups=[];
for(const [fi,tri] of mesh.faces.entries()){
  const id=mesh.pointIds[tri[0]],part=id.split('/')[0];
  const body=/^(torso|pelvis|bust[LR]|pectoral[LR])$/.test(part);
  const cloth=/^(top|stud|bottom|skirt|belt)/.test(part);
  if(!body&&!cloth&&!/^(thigh|shank|upperArm|foreArm|hand|neck|foot|boot|shoe)/.test(part))continue;
  const g=mesh.groups[fi];
  const color=g==='Top'||g==='Trim'||g==='Placket'?1:g==='Bottom'||g==='Waistband'?2:
    g==='Leather'?3:/^beltBuckle/.test(part)?4:cloth?1:0;
  groups.push([color,body?1:0,lumbarPart(id)?1:0,part.startsWith('belt')?1:0]);
  for(const i of tri){
    if(!index.has(i)){index.set(i,ids.length);ids.push(i)}
    triangles.push(index.get(i));
  }
}
const fd=openSync(path+'.bin','w');
const send=a=>writeSync(fd,Buffer.from(a.buffer));
send(new Uint32Array([ids.length,groups.length,301]));
send(new Uint32Array(triangles));send(new Uint8Array(groups.flat()));
const stats=[];
let prev=null,older=null;
for(let k=0;k<=300;k++){
  const pose=sample(k/30);
  const {mesh:a,nodes}=poseLayered(mesh,recipe,pose,{skin,R});
  const {mesh:b,nodes:other}=poseLayered(mesh,recipe,pose,{skin,R,lumbar:true});
  assert.deepEqual(nodes,other);
  send(new Float32Array([...nodes.pelvisHub,...nodes.navel]));
  const v=new Float32Array(ids.length*6),delta=new Float32Array(ids.length*3);
  let change=0,step=0,second=0,worst='';
  for(const [i,id] of ids.entries()){
    let d=0,s=0,j=0;
    for(let axis=0;axis<3;axis++){
      const q=i*3+axis,p=a.vertices[id][axis],r=b.vertices[id][axis];
      assert(Number.isFinite(r+p));
      v[q]=p;v[q+delta.length]=r;
      const x=delta[q]=1000*(r-p);
      d+=x*x;
      if(prev)s+=(x-prev[q])**2;
      if(older)j+=(x-2*prev[q]+older[q])**2;
    }
    if(j>second){second=j;worst=mesh.pointIds[id]}
    step=Math.max(step,s);change=Math.max(change,d);
  }
  send(v);
  stats.push({k,change:Math.sqrt(change),step:Math.sqrt(step),secondDifference:Math.sqrt(second),worst});
  older=prev;prev=delta;
}
closeSync(fd);
assert.equal(stats.at(-1).change,0);
writeFileSync(path+'.json',JSON.stringify(stats));
console.log(path,stats.reduce((a,b)=>a.secondDifference>b.secondDifference?a:b));
