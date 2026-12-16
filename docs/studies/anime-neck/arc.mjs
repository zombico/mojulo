import assert from 'node:assert/strict';
import {deserialize} from 'node:v8';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {shapeNape} from './nape.mjs';

const diff = (a,b)=>a.map((x,k)=>x-b[k]);
const unit = a=>a.map(x=>x/Math.hypot(...a));
const bell = x=>Math.exp(-x*x);
const headPart = /^(face|cranium|ear[LR]|iris[LR]|pupil[LR]|catch[LR]|lashLow[LR]|lid[LR]|brow[LR]|hair\w+)\//;
const garment = /^top/;

// Keep the tip of the chin and the visible jaw contour rigid. Roll the
// underside of the skull up into the hairline in the skull's own frame.
function contour({pointIds:ids,headBase,neckHub},rest,vertices) {
  const span = headBase[2]-neckHub[2];
  const at = key=>vertices[ids.indexOf('cranium/'+key)];
  const f = unit(diff(at('st1.front'),at('st1.back')));
  const up = unit(diff(at('st4.front'),at('st0.front')).map((x,k)=>
    x+at('st4.back')[k]-at('st0.back')[k]));
  // Leave room for the back of the head as the chin lifts.
  const extension = Math.max(0, f[2]);
  const width = rest[ids.indexOf('neck/st2.sideR')][0]/span;
  const tight = Math.min(1,Math.max(0,(width-.235)/.145));
  return vertices.map((v,i)=>{
    const [x,y,z] = diff(rest[i],headBase).map(d=>d/span);
    if(ids[i].startsWith('face/') && y<0) {
      const w = span*bell(x/.31)*bell((y+.32)/.155)*bell((z-.07)/.14);
      return v.map((a,k)=>a+w*(.055*f[k]+.044*up[k]));
    }
    if(ids[i].startsWith('face/') && y>0 && y<.58 && z<0) {
      const under = bell(x/.19)*bell((z+.235)/.07)*bell((y-.29-.07*tight)/.13);
      return v.map((a,k)=>a-span*.023*under*up[k]);
    }
    if(!ids[i].startsWith('neck/') || ids[i].split('~').every(q=>q.startsWith('neck/st1.')) || z<-.44) return v;
    const back = bell((y+.27)/.15)*bell(x/.34);
    const throat = bell((y-.20)/.12)*bell(x/.24);
    const d = back*(1-.76*tight)*(1-extension)*(.006*bell((z+.20)/.10)-.047*bell((z-.086)/.205))
      + throat*.055*bell((z+.225)/.13);
    return v.map((a,k)=>a+span*d*f[k]);
  });
}

function pack(cast) {
  const model = deserialize(readFileSync(process.argv[2]+'/'+cast));
  const {pointIds:ids,faces,frames,roots,z,groups,palette} = model;
  const rest = roots.get(0), shading = faces.map(()=>[]);
  const parts = ids.map(id=>headPart.test(id)?(id.startsWith('hair')?2:1):
    garment.test(id)?3:/^(neck|torso|upperArm[LR])\//.test(id)?4:0);
  const used = new Map(), triangles = [];
  for (const [i,tri] of faces.entries()) {
    const kind = parts[tri[0]];
    if(!kind || !tri.some(j=>rest[j][2]>z-.27)) continue;
    const rgb = parseInt((palette[groups[i]]||'#a96e56').slice(1),16);
    triangles.push([kind,rgb,...tri.map(j=>{
      if(!used.has(j)) used.set(j,used.size);
      return used.get(j);
    })]);
  }
  const indices = [...used.keys()];
  const anchor = ids.indexOf('cranium/st1.front');
  const keys = frames.map(({s,vertices})=>{
    const ref = roots.get(s);
    const before = shapeNape(ids,{vertices:ref},{vertices,faces,shading}).vertices;
    const shift = diff(before[anchor],vertices[anchor]);
    for (const i of indices) {
      if(parts[i]===1 || parts[i]===2) before[i]=vertices[i].map((x,k)=>x+shift[k]);
      if(parts[i]===3) before[i]=ref[i];
    }
    const after = contour(model,rest,before);
    const data = new Int16Array(indices.length*6);
    indices.forEach((j,i)=>{
      if(parts[j]===2 || parts[j]===3 || ids[j].split('~').every(q=>q.startsWith('neck/st1.'))) assert.deepEqual(after[j],before[j]);
      for(let k=0;k<3;k++){
        const x = Math.round((before[j][k]-(k===2?z:0))*20000);
        const d = Math.round((after[j][k]-before[j][k])*20000);
        assert(Math.abs(x)<32767 && Math.abs(d)<32767);
        data[i*3+k]=x;
        data[(indices.length+i)*3+k]=d;
      }
    });
    return data;
  });
  console.log(cast,keys.length,'samples',indices.length,'vertices');
  const encode = a=>gzipSync(Buffer.from(a.buffer)).toString('base64');
  return {keys:keys.map(encode),faces:encode(new Uint32Array(triangles.flat()))};
}
const data = ['female','male'].map(pack);
writeFileSync('Cervical-Arc.html',readFileSync(new URL('./arc.html',import.meta.url),'utf8')
  .replace('__DATA__',JSON.stringify(data)));
