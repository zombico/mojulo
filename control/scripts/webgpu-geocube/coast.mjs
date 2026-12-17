import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {encodePng} from '../../lib/graph/landscape/surface-textures.js';

export function section(triangle,z){
  const hits=[];
  for(let i=0;i<3;i++){
    const a=triangle[i],b=triangle[(i+1)%3];
    if((a[2]>z)===(b[2]>z))continue;
    const t=(z-a[2])/(b[2]-a[2]);
    hits.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
  }
  return hits.length===2 && Math.hypot(hits[0][0]-hits[1][0],hits[0][1]-hits[1][1])>1e-5 ? hits : null;
}

// RGB channels store distance to land, bank material and shallow coverage.
export function shoreMap(lines){
  const reach=12,lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(const {ends} of lines)for(const p of ends)for(let i=0;i<2;i++){
    lo[i]=Math.min(lo[i],p[i]-reach-1);
    hi[i]=Math.max(hi[i],p[i]+reach+1);
  }
  const cell=Math.max(.2,...hi.map((v,i)=>(v-lo[i])/2048));
  const [w,h]=hi.map((v,i)=>Math.ceil((v-lo[i])/cell));
  const rgb=Buffer.alloc(w*h*3);
  for(let i=0;i<rgb.length;i+=3)rgb[i]=255;
  for(const {ends:[[x,y],[u,v]],kind} of lines){
    const dx=u-x,dy=v-y,len=dx*dx+dy*dy;
    const left=Math.max(0,Math.floor((Math.min(x,u)-reach-lo[0])/cell));
    const right=Math.min(w,Math.ceil((Math.max(x,u)+reach-lo[0])/cell));
    const top=Math.max(0,Math.floor((Math.min(y,v)-reach-lo[1])/cell));
    const bottom=Math.min(h,Math.ceil((Math.max(y,v)+reach-lo[1])/cell));
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const a=lo[0]+(i+.5)*cell-x,b=lo[1]+(j+.5)*cell-y;
      const t=Math.max(0,Math.min(1,(a*dx+b*dy)/len));
      const d=Math.hypot(a-t*dx,b-t*dy),k=(j*w+i)*3,q=Math.round(d/reach*255);
      if(q>=rgb[k])continue;
      rgb[k]=q;
      rgb[k+1]=kind;
      rgb[k+2]=Math.round(255*Math.max(0,1-d/(kind===255?12:kind===128?4:1.4)));
    }
  }
  return {rgb,w,h,origin:lo,span:[w*cell,h*cell],reach};
}
const finishes=[
  [/^(retain:|podium:roof|midrise:)/,6],[/^(door|bench)$/,7],[/^tower$/,9],
  [/^front-win-unit/,10],[/^front-(shop|lobby)-glass/,11],[/^(walk|paving):/,12],
  [/^road:/,13],[/^podium:detail/,14],[/^(line|dash|yellow)$/,15]
];
export function bakeCity(scene,vertices,indices,dir){
  const counts={};
  for(const m of scene.materials){
    if(!m.name?.startsWith('geocity:')||!m.surface)continue;
    const type=finishes.find(([pattern])=>pattern.test(m.name.slice(8)))?.[1];
    if(type){m.surface.district=type;counts[type]=(counts[type]||0)+1;}
  }
  if(Object.keys(counts).length)scene.cityFinishes=counts;
  const lake=scene.meshes.find(m=>m.name==='geocity:water');
  if(!lake?.vertices || scene.field)return;
  const point=(m,i)=>[0,4,8].map(o=>vertices.readFloatLE(28*(m.baseVertex+i)+o));
  const z=point(lake,0)[2],lines=[];
  for(const m of scene.meshes){
    const bank=/^geocity:(sand|riprap|quay-wall(?:-steel)?)(?:$|:)/.exec(m.name)?.[1];
    if(!bank)continue;
    const kind=bank==='sand'?255:bank==='riprap'?128:32;
    for(let i=m.firstIndex;i<m.firstIndex+m.indexCount;i+=3){
      const ends=section([0,1,2].map(j=>point(m,indices[i+j])),z);
      if(ends)lines.push({ends,kind});
    }
  }
  scene.coast={z,segments:lines.length};
  if(lines.length){
    const {rgb,w,h,...map}=shoreMap(lines);
    writeFileSync(join(dir,'shore.png'),encodePng(rgb,w,h));
    scene.coast.map={file:'shore.png',...map};
  }
  for(const m of scene.materials){
    if(m.name==='geocity:water')Object.assign(m,{water:true,blend:true,lake:true});
    if(/^geocity:(sand|riprap|quay-wall(?:-steel)?|waterfront-pile)(?:$|:)/.test(m.name))m.bank=true;
  }
}
