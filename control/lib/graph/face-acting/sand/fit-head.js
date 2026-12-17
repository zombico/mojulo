import { fitOrbitalSurface } from '../../polygonizer/orbital-support.js';
// Sample a composed Mojulo head in the portrait renderer's millimetre frame.
// Stable angular indexing lets the same rest samples drive geometry and hair roots.
import { composeFace } from '../../polygonizer/face-compose.js';
import { relationalHead } from '../../polygonizer/head-relational.js';
export function fitHead(spec,{columns=160,rows=112,orbitalSupport=false}={}) {
  const {sex}=spec;
  const c=composeFace({laws:90,...spec});
  const options={sex,relations:c.relations,eyes:c.eyes};
  const h=relationalHead({...options,ears:false});
  const L=relationalHead(options).landmarks, scale=218/L.H;
  const z0=10-L.eyeR.z*scale;
  const point=p=>[p.x*scale,p.y*scale,p.z*scale+z0];
  const marks=Object.fromEntries(['eyeR','sto','chR','prn','sn','me','zyR','alR','tragionR'].map(k=>[k,point(L[k])]));
  const verts=[],faces=[],radii=[];
  const idx=(i,j)=>j*columns+(i+columns)%columns;
  for(let j=0;j<=rows;j++){
    let el=Math.PI*((j+.01)/(rows+.02)-.5);
    for(let i=0;i<columns;i++){
      let a=i*2*Math.PI/columns,x=Math.sin(a)*Math.cos(el),y=Math.cos(a)*Math.cos(el),z=Math.sin(el);
      let r=135;
      for(let k=0;k<13;k++){
        const d=scale*h.field({x:x*r/scale,y:y*r/scale,z:(z*r+10-z0)/scale});
        if(!Number.isFinite(d))throw Error('Invalid face field');
        if(Math.abs(d)<.035)break;
        r-=Math.min(30,d);
      }
      radii.push(r);
      verts.push([x*r,y*r,z*r+10].map(u=>Math.round(u*64)/64));
      if(j){
        const p=idx(i,j),q=idx(i+1,j),b=idx(i,j-1),d=idx(i+1,j-1);
        faces.push([b,p,d],[d,p,q]);
      }
    }
  }
  const mesh={spec,marks,eyes:c.eyes,columns,rows,verts,faces};
  return orbitalSupport ? fitOrbitalSurface(mesh) : mesh;
}
