import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createPerformance } from '../jigsaw-sand/performance.js';
import { shoulderRhythm } from '../polygonizer/shoulder-rhythm.js';
import { mul4, trsMatrix } from './scene-gltf-read.js';

// A level GLB has flat, wrapper-local joints. Keep animation keys, not a mesh
// per frame. Only the compact matrix palette crosses to the GPU each tick.
export function skinTrack(json, read, parent, wrapper, skin, animation, inverse) {
  if (!animation || skin.joints.some(j=>parent.get(j)!==wrapper)) return null;
  const joints=skin.joints.map((id,i)=>{
    const {translation,rotation,scale}=json.nodes[id];
    return {rest:{translation,rotation,scale},inverse:inverse && Array.from(inverse.subarray(i*16,i*16+16)),keys:[]};
  });
  let duration=0;
  for(const {sampler,target} of animation.channels){
    const index=skin.joints.indexOf(target.node);
    if(index<0 || !['translation','rotation','scale'].includes(target.path))continue;
    const {input,output,interpolation}=animation.samplers[sampler];
    if(interpolation && !['LINEAR','STEP'].includes(interpolation))throw Error('Unsupported joint interpolation');
    const times=Array.from(read(input));
    duration=Math.max(duration,times.at(-1));
    joints[index].keys.push({path:target.path,times,values:Array.from(read(output)),step:interpolation==='STEP'});
  }
  return duration>0 ? {duration,joints} : null;
}

// Standalone viewer embeds the same sampler. The quaternion sign selects
// the shortest arc. Normalization also handles nearly coincident keys.
export function sampleSkin(track,seconds,out,trs=trsMatrix,multiply=mul4){
  let t=((seconds%track.duration)+track.duration)%track.duration;
  if(track.cues){
    const keys=track.cues;
    let a=0;
    while(a+1<keys.length && keys[a+1][0]<=seconds)a++;
    const [ta,x]=keys[a],[tb,y]=keys[a+1]??keys[a];
    const f=ta===tb?0:Math.max(0,(seconds-ta)/(tb-ta));
    t=track.duration*(x+(y-x)*f*f*(3-2*f));
  }
  for(let i=0;i<track.joints.length;i++){
    const {rest,inverse,keys}=track.joints[i],pose={...rest};
    for(const {path,times,values,step} of keys){
      const rotation=path==='rotation',width=rotation?4:3;
      let a=0;
      while(a+1<times.length && times[a+1]<=t)a++;
      const b=Math.min(a+1,times.length-1);
      const f=step||a===b?0:Math.max(0,(t-times[a])/(times[b]-times[a]));
      const v=values.slice(a*width,(a+1)*width);
      let left=1-f,right=f;
      if(rotation){
        let dot=0;
        for(let k=0;k<4;k++)dot+=v[k]*values[b*4+k];
        if(Math.abs(dot)<.9995){
          const angle=Math.acos(Math.abs(dot)),den=Math.sin(angle);
          left=Math.sin((1-f)*angle)/den;right=Math.sin(f*angle)/den;
        }
        if(dot<0)right=-right;
      }
      for(let k=0;k<width;k++)v[k]=left*v[k]+right*values[b*width+k];
      if(rotation){
        const len=Math.hypot(...v);
        for(let k=0;k<4;k++)v[k]/=len;
      }
      pose[path]=v;
    }
    const m=trs(pose);
    out.set(inverse?multiply(m,inverse):m,16*i);
  }
}

// Pick the grain closest to each cell centre, retaining emissive details.
// Each distinct part is reduced once in bind space, never in a moving pose.
export function sampleGrains(bytes,cell){
  if(!cell)return bytes;
  if(!Number.isFinite(cell)||cell<2||cell>24)throw Error('Expected a grain cell from 2 to 24 mm');
  const cells=new Map(),step=cell*32;
  for(let i=0;i<bytes.length;i+=16){
    const x=bytes.readInt16LE(i)/step,y=bytes.readInt16LE(i+2)/step,z=bytes.readInt16LE(i+4)/step;
    const u=Math.round(x),v=Math.round(y),w=Math.round(z);
    const key=(u*2048+v)*2048+w;
    const score=(x-u)**2+(y-v)**2+(z-w)**2-(bytes[i+15]?2:0);
    const old=cells.get(key);
    if(!old||score<old.score)cells.set(key,{score,i});
  }
  const out=Buffer.alloc(cells.size*16);
  let k=0;
  for(const {i} of cells.values()){
    bytes.copy(out,k,i,i+16);
    out[k+9]=Math.max(bytes[i+9],Math.round(cell*9.6));
    k+=16;
  }
  return out;
}

export function packCast(dir,cast,skins){
  const tracks=[],bindings=[],sand=[],blocks=[];
  let count=0,bytes=0;
  for(const skin of skins.values()){
    if(!skin.track||!skin.blocks.length)continue;
    tracks.push({figure:skin.figure,...skin.track,cues:cast?.mesh?.[skin.figure]?.cues});
    for(const block of skin.blocks){
      const data=block.slice();
      for(let k=0;k<data.length;k+=16)for(let c=8;c<12;c++)data[k+c]+=count;
      bindings.push(Buffer.from(data.buffer));
    }
    count+=skin.track.joints.length;
  }
  for(const {actor,action,at,yaw=0,layer=2,cell} of cast?.sand??[]){
    const {assets,...plan}=actor;
    if(plan.fringe)throw Error('Continuous cloth needs the Jigsaw fabric pass');
    if(!Array.isArray(at)||at.length!==3||!at.every(Number.isFinite)||!Number.isFinite(yaw))throw Error('Expected a Sand placement');
    if(!Object.hasOwn(plan.performanceRig?.attacks??{},action)&&!Object.hasOwn(plan.performanceRig?.stances??{},action)&&!['Watch','March','Salute'].includes(action))throw Error('Unknown Sand action '+action);
    const spans=new Map(),draws=[];
    for(const node of plan.rig){
      if((node.layer??0)>layer||layer>=(node.coveredAt??3))continue;
      if(!spans.has(node.part)){
        const raw=Buffer.from(assets[node.part],'base64');
        if(!raw.length||raw.length%16)throw Error('Invalid Sand block '+node.part);
        const data=sampleGrains(raw,cell);
        spans.set(node.part,{offset:bytes,count:data.length/16});
        blocks.push(data);bytes+=data.length;
      }
      draws.push({id:node.id,...spans.get(node.part)});
    }
    sand.push({plan,action,at,yaw,draws});
  }
  if(!tracks.length&&!sand.length)return;
  if(bindings.length)writeFileSync(join(dir,'skin.bin'),Buffer.concat(bindings));
  if(bytes)writeFileSync(join(dir,'grains.bin'),Buffer.concat(blocks));
  const duration=cast?.duration??Math.max(sand.length?5:0,...tracks.map(t=>t.duration));
  if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid performance duration');
  return {tracks,count,sand,duration,title:cast?.title,marks:cast?.marks,views:cast?.views,shadowBounds:cast?.shadowBounds};
}

export function actorViewer(source){
  return source.replace('// @actor-samplers',()=>[
    mul4,trsMatrix,sampleSkin,shoulderRhythm,createPerformance
  ].map(fn=>fn.toString()).join('\n'));
}

// Painted meshes can split a smooth surface at every UV seam. Share only
// directions within a 55 degree crease, keeping positions and skin weights intact.
export function smoothCorners(positions,normals){
  const groups=new Map(),src=normals.slice();
  for(let i=0;i<positions.length;i+=3){
    const key=positions[i]+','+positions[i+1]+','+positions[i+2];
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(i);
  }
  const crease=Math.cos(55*Math.PI/180);
  for(const ids of groups.values())for(const i of ids){
    let x=0,y=0,z=0;
    for(const j of ids){
      if(src[i]*src[j]+src[i+1]*src[j+1]+src[i+2]*src[j+2]<crease)continue;
      x+=src[j];y+=src[j+1];z+=src[j+2];
    }
    const length=Math.hypot(x,y,z);
    if(length)normals.set([x/length,y/length,z/length],i);
  }
}
