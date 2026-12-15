import assert from 'node:assert/strict';
import {deserialize} from 'node:v8';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {transition,waistNormals} from './fit.mjs';

const encode=a=>gzipSync(Buffer.from(a.buffer),{level:3}).toString('base64');
const data=['Anime','Saikyo','Realistic'].map(name=>{
  const mesh=deserialize(readFileSync(process.argv[2]+'/'+name));
  const keep=new Map(),trunk=[],other=[];
  for(const tri of mesh.faces){
    const part=mesh.pointIds[tri[0]].split('/')[0];
    if(/^(hair|brow|lid|lash|catch|iris|pupil|beard|scalp)/i.test(part))continue;
    const target=/^(torso|pelvis|navel)$/.test(part)?trunk:other;
    for(const id of tri){
      if(!keep.has(id))keep.set(id,keep.size);
      target.push(keep.get(id));
    }
  }
  const ids=[...keep.keys()];
  const frames=mesh.frames.map(frame=>{
    const after=transition(mesh,frame),v=new Int16Array(ids.length*6);
    const normals=waistNormals(mesh,frame,after),shading=new Int8Array(ids.length*4);
    let max=0;
    ids.forEach((id,i)=>{
      if(normals.has(id))shading.set(normals.get(id).map(x=>Math.round(x*127)),i*4);
      const p=frame.vertices[id],q=after[id];
      max=Math.max(max,Math.hypot(...p.map((x,j)=>q[j]-x)));
      for(let j=0;j<3;j++){
        assert(Number.isFinite(p[j]+q[j])&&Math.max(Math.abs(p[j]),Math.abs(q[j]))<3.27);
        v[i*3+j]=Math.round(p[j]*10000);
        v[(ids.length+i)*3+j]=Math.round(q[j]*10000)-v[i*3+j];
      }
    });
    console.log(name,frame.label,'max change mm',(max*1000).toFixed(2));
    if(['Rest','Hip hinge'].includes(frame.label))assert.equal(max,0);
    else assert(max>0&&max<.08);
    const {neckHub:neck,pelvisHub:hip,navel}=frame.nodes;
    return {shading:encode(shading),points:encode(v),neck,hip,waist:hip.map((x,i)=>.22*x+.78*navel[i])};
  });
  return {frames,trunkCount:trunk.length,faces:encode(new Uint32Array(trunk.concat(other)))};
});
writeFileSync('Lumbar.html',readFileSync(new URL('./viewer.html',import.meta.url),'utf8').replace('__DATA__',JSON.stringify(data)));
