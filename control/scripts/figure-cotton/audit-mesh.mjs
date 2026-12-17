import sharp from 'sharp';
import {validateRig,bindLayered,rigNodesAt,boneFrames,skinLayered} from '../../lib/graph/polygonizer/station-loft-rig.js';
import {correctiveRest} from '../../lib/graph/polygonizer/body-relational-correctives.js';

const views=[
  ['Rest',0,{}],['Back',Math.PI,{}],
  ['Reach',.42,{shR:{yaw:-135},shL:{yaw:135}}],
  ['Stride',1.18,{support:'L',hipR:{pitch:80},kneeR:90}],
  ['Twist',2.75,{hinge:20,twist:12}],
  ['Squat',1.83,{support:'both',crouch:1,hinge:45,head:{pitch:-24.75},
    shR:{yaw:-13,pitch:54},shL:{yaw:13,pitch:54},elbowR:18,elbowL:18}],
];
const width=288,height=384;
const cloth=new Set(['Top','Bottom','Outer','Waistcoat','Lapel']);

// Orthographic depth samples in metres. A small positive difference is
// worth inspection but can also be a hand crossing in front of a shirt.
export async function inspectView(mesh,recipe,points,angle) {
  const size=width*height, pixels=Buffer.alloc(size*3);
  const depth=()=>new Float32Array(size).fill(-Infinity);
  const under=new Uint8Array(size);
  const skin=depth(),fabric=depth(),outer=depth(),topLayer=depth(),visible=depth();
  for(let i=0;i<size;i++) pixels.writeUIntBE(0x263745,3*i,3);
  const c=Math.cos(angle),s=Math.sin(angle);
  const scale=(height-18)/Math.max(recipe.rig.joints.shoulderR.at[2]*1.34,points.reduce((z,p)=>Math.max(z,p[2]),0));
  const xyz=points.map(([x,y,z])=>[width/2-scale*(c*x-s*y),height-13-scale*z,s*x+c*y]);
  const colors={};
  for(const [key,hex] of Object.entries(recipe.palette)) colors[key]=parseInt(hex.slice(1),16);
  mesh.faces.forEach(([a,b,d],index)=>{
    const [x,y,z]=xyz[a],[u,v,w]=xyz[b],[p,q,r]=xyz[d];
    const det=(u-x)*(q-y)-(p-x)*(v-y);
    if(Math.abs(det)<1e-7) return;
    const lo=Math.max(0,Math.ceil(Math.min(x,u,p))),hi=Math.min(width-1,Math.floor(Math.max(x,u,p)));
    const top=Math.max(0,Math.ceil(Math.min(y,v,q))),bottom=Math.min(height-1,Math.floor(Math.max(y,v,q)));
    if(hi<lo || top>bottom) return;
    const group=mesh.groups[index],col=colors[group]??0x9aa6af;
    const inner=group==='Top' && [a,b,d].every(i=>/^(?:top|skinTop)_/.test(mesh.provenance[i].part));
    const buf=group==='Skin'?skin:cloth.has(group)?fabric:null;
    const dx=scale*((w-z)*(q-y)-(r-z)*(v-y))/det,dy=scale*((r-z)*(u-x)-(w-z)*(p-x))/det;
    const light=.53+.63*Math.max(0,(.76+.38*dx+.52*dy)/Math.hypot(1,dx,dy));
    for(let j=top;j<=bottom;j++) for(let i=lo;i<=hi;i++) {
      const m=((i-x)*(q-y)-(j-y)*(p-x))/det,n=((j-y)*(u-x)-(i-x)*(v-y))/det;
      if(m<0||n<0||m+n>1) continue;
      const dist=z+m*(w-z)+n*(r-z),k=j*width+i;
      if(buf && dist>buf[k]) buf[k]=dist;
      if(group==='Outer' && dist>outer[k]) outer[k]=dist;
      if(group==='Top' && dist>topLayer[k]) {topLayer[k]=dist;under[k]=Number(inner)}
      if(dist<=visible[k]) continue;
      visible[k]=dist;
      for(let t=0;t<3;t++) pixels[3*k+t]=Math.min(255,light*((col>>(16-8*t))&255));
    }
  });
  let underlayerPixels=0,nearOuterPixels=0,nearSkinPixels=0,nearClothPixels=0;
  for(let i=0;i<size;i++) {
    if(topLayer[i]>outer[i] && topLayer[i]-outer[i]<.005 && visible[i]===topLayer[i]) {nearOuterPixels++;underlayerPixels+=under[i]}
    const gap=fabric[i]-skin[i];
    if(gap<0 && gap>=-.005 && visible[i]===skin[i]) nearSkinPixels++;
    if(gap>=0 && gap<=.002 && visible[i]===fabric[i]) nearClothPixels++;
  }
  return {underlayerPixels,nearOuterPixels,nearSkinPixels,nearClothPixels,image:await sharp(pixels,{raw:{width,height,channels:3}}).png().toBuffer()};
}

export function inspectEdges(mesh) {
  const edges=new Map();
  mesh.faces.forEach((tri,k)=>{
    if(!cloth.has(mesh.groups[k])) return;
    for(let i=0;i<3;i++){
      const a=tri[i],b=tri[(i+1)%3],key=Math.min(a,b)*mesh.vertices.length+Math.max(a,b);
      const e=edges.get(key)??{a,b,count:0,sum:0};
      e.count++;e.sum+=a<b?1:-1;
      edges.set(key,e);
    }
  });
  const all=[...edges.values()];
  return {boundary:all.filter(e=>e.count===1).length,nonManifold:all.filter(e=>e.count>2).length,
    reversed:all.filter(e=>e.count===2&&e.sum!==0).length,all};
}

// Compare like-for-like rest silhouettes at a fixed anatomical landmark.
export function waistWidth(mesh,recipe) {
  const z=recipe.rig.joints.navel?.at[2];
  const used=new Set();
  mesh.faces.forEach((tri,k)=>{
    if(mesh.groups[k]==='Top') for(const i of tri) used.add(i);
  });
  let low=Infinity,high=-Infinity;
  for(const i of used) {
    const [x,,h]=mesh.vertices[i];
    if(!/^(top_body|top_torso|skinTop_torso)$/.test(mesh.provenance[i].part) || !(Math.abs(h-z)<.012)) continue;
    low=Math.min(low,x); high=Math.max(high,x);
  }
  return high>low ? Math.round((high-low)*1e6)/1000 : null;
}

export async function auditMesh(mesh,recipe) {
  const rig=validateRig(recipe.rig),skin=bindLayered(mesh,recipe,rig);
  const {all,...edges}=inspectEdges(mesh);
  const distance=([x,y,z],[a,b,c])=>Math.hypot(x-a,y-b,z-c);
  const lengths=all.map(({a,b})=>distance(mesh.vertices[a],mesh.vertices[b]));
  const kneeZ=rig.joints.kneeR[2];
  const knee=all.map(({a,b})=>[a,b].every(i=>/^(?:bottom|skinBottom)_leg[LR]$/.test(mesh.provenance[i].part))
    && Math.abs((mesh.vertices[a][2]+mesh.vertices[b][2])*.5-kneeZ)<=.14);
  const upper=all.map(({a,b})=>[a,b].some(i=>
    /^(?:top|skinTop|vest|outer)_(?:body|torso|(?:upperArm|arm)[LR])$/.test(mesh.provenance[i].part)));
  const seat=all.map(({a,b})=>[a,b].some(i=>mesh.pointIds[i].includes('/seat.')));
  const poses=[],images=[];
  for(const [name,angle,opts] of views) {
    const {nodes}=rigNodesAt(rig,opts);
    const points=skinLayered({...mesh,vertices:correctiveRest(mesh,recipe,nodes)},skin,boneFrames(rig,rig.joints,nodes));
    if(points.some(p=>!p.every(Number.isFinite))) throw Error('Nonfinite geometry in '+name);
    let stretched=0,seatStretch=0,upperStretch=0,kneeStretch=0;
    all.forEach(({a,b},i)=>{if(lengths[i]>.005 && distance(points[a],points[b])>1.5*lengths[i]) {stretched++;if(seat[i]) seatStretch++;if(upper[i]) upperStretch++;if(knee[i]) kneeStretch++}});
    const {image,...samples}=await inspectView(mesh,recipe,points,angle);
    images.push(image);
    poses.push({name,stretched,seatStretch,upperStretch,kneeStretch,...samples});
  }
  const strip=await sharp({create:{width:width*images.length,height,channels:3,background:'#263745'}})
    .composite(images.map((input,i)=>({input,left:i*width,top:0}))).png().toBuffer();
  return {edges,poses,strip,waistWidthMm:waistWidth(mesh,recipe),triangles:mesh.faces.length};
}
