import assert from 'node:assert/strict';
import {deserialize} from 'node:v8';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {lumbarPart} from '../../../control/lib/graph/polygonizer/body-lumbar.js';
const dressed=process.argv.includes('--clothes');

const encode=a=>gzipSync(Buffer.from(a.buffer),{level:3}).toString('base64');
const data=['Anime','Saikyo','Realistic'].map(name=>{
  const mesh=deserialize(readFileSync(process.argv[2]+'/'+name));
  if(mesh.dressed!==undefined)assert.equal(mesh.dressed,dressed);
  const keep=new Map(),trunk=[],other=[];
  const groups=new Map();
  for(const [fi,tri] of mesh.faces.entries()){
    const part=mesh.pointIds[tri[0]].split('/')[0];
    if(/^(hair|brow|lid|lash|catch|iris|pupil|beard|scalp)/i.test(part))continue;
    const target=lumbarPart(mesh.pointIds[tri[0]])?trunk:other;
    for(const id of tri){
      if(!keep.has(id))keep.set(id,keep.size);
      if(dressed)groups.set(id,mesh.groups[fi]);
      target.push(keep.get(id));
    }
  }
  const ids=[...keep.keys()];
  const colors=new Uint8Array(ids.length*3),diagnostic=colors.slice();
  ids.forEach((id,i)=>{
    const part=mesh.pointIds[id].split('/')[0];
    const rgb=/^beltBuckle/.test(part)?[255,201,121]:/^belt/.test(part)?[115,66,43]:
      /^(bottom|skirt)/.test(part)?[61,79,108]:/^(top|stud)/.test(part)?[86,152,171]:[235,178,142];
    const group=groups.get(id);
    const paint=group==='Top'?[86,152,171]:group==='Bottom'?[61,79,108]:rgb;
    colors.set(dressed?paint:[218,225,227],i*3);
    diagnostic.set(rgb,i*3);
  });
  const frames=mesh.frames.map(frame=>{
    const after=frame.after,v=new Int16Array(ids.length*6);
    const normals=frame.normals??new Map(),shading=new Int8Array(ids.length*4);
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
  return {colors:encode(colors),diagnostic:dressed?encode(diagnostic):null,frames,trunkCount:trunk.length,faces:encode(new Uint32Array(trunk.concat(other)))};
});
writeFileSync(dressed?'Lumbar-Fit.html':'Lumbar.html',readFileSync(new URL('./viewer.html',import.meta.url),'utf8').replace('__DATA__',JSON.stringify(data)));
