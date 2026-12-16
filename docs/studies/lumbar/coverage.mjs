// Orthographic depth probe for the isolated waist. Painted body faces count
// as exposed even when their palette matches the overlying fabric.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const w=432,h=356,scale=h/.435;
const depth=new Float32Array(w*h),tags=new Uint8Array(w*h);
for(const name of process.argv[3]?[process.argv[3]]:['Anime','Saikyo','Realistic']){
  const path=process.argv[2]+'/'+name;
  const raw=readFileSync(path+'.bin');
  let offset=raw.byteOffset;
  function take(Type,count){
    const values=new Type(raw.buffer,offset,count);
    offset+=values.byteLength;
    return values;
  }
  const [n,m,count]=take(Uint32Array,3);
  const triangles=take(Uint32Array,3*m),groups=take(Uint8Array,4*m);
  const p=new Float32Array(3*n);
  function measure(vertices,center,sign){
    depth.fill(-Infinity);
    tags.fill(0);
    for(let j=0;j<p.length;j+=3){
      p[j]=w/2+scale*sign*(vertices[j]-center[0]);
      p[j+1]=h/2-scale*(vertices[j+2]-center[2]);
      p[j+2]=sign*vertices[j+1];
    }
    for(let i=0;i<m;i++){
      if(!groups[4*i+2])continue;
      const a=3*triangles[3*i],b=3*triangles[3*i+1],c=3*triangles[3*i+2];
      const x=p[a],y=p[a+1],u=p[b]-x,v=p[c]-x,r=p[b+1]-y,s=p[c+1]-y;
      const det=u*s-v*r;
      if(Math.abs(det)<1e-7)continue;
      const left=Math.max(0,Math.ceil(Math.min(x,p[b],p[c])));
      const right=Math.min(w-1,Math.max(x,p[b],p[c]));
      const top=Math.max(65,Math.ceil(Math.min(y,p[b+1],p[c+1])));
      const bottom=Math.min(h-63,Math.max(y,p[b+1],p[c+1]));
      const tag=groups[4*i+1]?2:groups[4*i+3]?3:1;
      for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
        const f=((col-x)*s-(row-y)*v)/det,g=((row-y)*u-(col-x)*r)/det;
        if(f<0||g<0||f+g>1)continue;
        const z=(1-f-g)*p[a+2]+f*p[b+2]+g*p[c+2],j=row*w+col;
        if(z>depth[j]){depth[j]=z;tags[j]=tag}
      }
    }
    let total=0,body=0,belt=0;
    for(let i=65*w;i<(h-62)*w;i++){
      if(tags[i])total++;
      if(tags[i]===2)body++;
      if(tags[i]===3)belt++;
    }
    assert(total>0);
    return {total,body,belt};
  }
  const rows=[];
  for(let k=0;k<count;k++){
    const nodes=take(Float32Array,6);
    const center=nodes.slice(0,3).map((x,i)=>.35*x+.65*nodes[i+3]);
    for(const mode of ['base','shared']){
      const v=take(Float32Array,3*n);
      rows.push({k,mode,front:measure(v,center,1),back:measure(v,center,-1)});
    }
  }
  assert.equal(offset,raw.byteOffset+raw.byteLength);
  writeFileSync(path+'.coverage.json',JSON.stringify(rows));
  for(const mode of ['base','shared']){
    const samples=rows.filter(r=>r.mode===mode);
    console.log(name,mode,'peak front/back exposure (%)',
      ...['front','back'].map(view=>Math.max(...samples.map(r=>100*r[view].body/r[view].total)).toFixed(2)),
      'minimum front belt pixels during crouch and recovery',Math.min(...samples.slice(135,207).map(r=>r.front.belt)));
  }
}
