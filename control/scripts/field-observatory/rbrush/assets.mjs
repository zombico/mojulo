// Existing generators exercised in isolation. Only sweep and lathe are public brush hosts.
import { writeFileSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolveFormBrush } from '../../../lib/graph/polygonizer/form-brush.js';
import { sweepToFaces } from '../../../lib/graph/polygonizer/sweep-faces.js';
import { latheToFaces } from '../../../lib/graph/polygonizer/lathe-faces.js';
import { buildFloorLampWorkbenchManifest } from '../../../lib/graph/architecture/room-assets-makers.js';
import { buildProtoform } from '../../../lib/graph/polygonizer/figure-proto.js';
import { articulate } from '../../../lib/graph/polygonizer/figure-vajra.js';
import { GARMENTS, buildGarment } from '../../../lib/graph/polygonizer/figure-garments.js';
import { column } from '../../../lib/graph/historic/assets/orders.js';
import { expandPlant } from '../../../lib/graph/polygonizer/plant.js';
import { taijiToFaces, pickTint } from '../../../lib/graph/polygonizer/taiji-faces.js';
import { sampleTaiji } from '../../../lib/graph/polygonizer/taiji.js';
import { lockSpine } from '../../../lib/graph/polygonizer/hair-spine.js';

const move=(faces,x,y,z)=>faces.map(f=>({...f,corners:f.corners.map(([a,b,c])=>[a+x,b+y,c+z])}));
const load=(on,preset,seed,pressure,turns)=>on?{preset,seed,pressure,turns}:undefined;
function lamp(on,seed){
  return buildFloorLampWorkbenchManifest().lathes.flatMap((part,i)=>latheToFaces(i===2?
    {...part,brush:load(on,'fluted-glass',seed,.115,.24)}:part,{tint:part.tint}));
}
function hair(on,seed){
  return Array.from({length:5},(_,i)=>{
    const path=lockSpine({root:[(i-2)*.27,.05*Math.abs(i-2),0],aim:[(i-2)*.15,.8,-.45],L:2.7-.12*Math.abs(i-2),B:16,n:20});
    return sweepToFaces({path,radius:.129,tint:['#5e3725','#9b5731','#b56a42'][i%3],brush:load(on,'silk-lock',seed+i,.044,.16)});
  }).flat();
}
function dress(on,seed){
  const skirt=buildGarment(buildProtoform(articulate({}),{}),GARMENTS.skirt).find(s=>s.id==='skirt:drape');
  return rings(skirt.rings,'#b15256',load(on,'fluted-glass',seed,.077,.045));
}
function rings(rows,tint,input){
  const sample=resolveFormBrush(input)?.sample;
  const points=rows.map(({center:c,polyline},i)=>polyline.map(({x,y,z})=>{
    const d=sample?.(x-c.x,y-c.y,i/(rows.length-1))??0;
    return [x+d*(x-c.x),y+d*(y-c.y),z];
  }));
  return points.slice(1).flatMap((b,i)=>b.slice(1).map((_,j)=>({
    corners:[points[i][j],points[i][j+1],b[j+1],b[j]],fill:tint
  })));
}
function tree(on,seed){
  const [stem,...rest]=expandPlant({form:'tree',base:{x:0,y:0,z:0},tip:{x:0,y:0,z:6}});
  const rows=sampleTaiji({...stem,showEnvelope:true,crossSections:32,samples:68}).envelope;
  return [...rings(rows,pickTint(stem),load(on,'wood-grain',seed,.089,.08)),...rest.flatMap(t=>taijiToFaces(t))];
}
function post(on,seed){
  const tint='#dcb783', c=column('tuscan',{D:1,fluted:false,tint});
  const shaft=latheToFaces({axisFrom:{x:0,y:0,z:c.base},axisTo:{x:0,y:0,z:c.shaftTop},
    profile:[{t:0,radius:.5},{t:1/3,radius:.5},{t:1,radius:c.rTop}],tint,brush:load(on,'fluted-glass',seed,.092,.33)}, {tint});
  for(const m of c.masses){
    if(m.pts){
      if(Math.max(...m.pts.map(p=>p[2]))-Math.min(...m.pts.map(p=>p[2]))<1)
        shaft.push({corners:m.pts,fill:tint});
    }else{
      const ring=z=>[[m.x,m.y,z],[m.x+m.w,m.y,z],[m.x+m.w,m.y+m.d,z],[m.x,m.y+m.d,z]];
      const a=ring(m.z0),b=ring(m.z1);
      shaft.push({corners:a,fill:tint},{corners:b,fill:tint});
      a.forEach((p,i)=>shaft.push({corners:[p,a[(i+1)%4],b[(i+1)%4],b[i]],fill:tint}));
    }
  }
  return shaft;
}
function arcade(on,seed,all=false){
  const out=[];
  for(let i=0;i<6;i++){
    const x=(i-2.5)*3;
    out.push(...move(post(on&&(all||i===2||i===3),seed+i),x,0,0),
      ...move(lamp(on&&(all||i===2),seed+i),x+1.4,.8,0));
  }
  return out;
}
const models=[];
for (const fn of [lamp,post,dress,hair,tree,arcade]){
  const variants=[];
  for(const level of fn===arcade?[0,1,2]:[0,1]){
    const t=performance.now(), faces=fn(level,27,level===2),ms=performance.now()-t;
    const records=faces.map(({corners,fill})=>{
      const c=corners.slice(0,4);while(c.length<4)c.push(c.at(-1));
      return [...c.flat(),parseInt(fill.slice(1),16)];
    });
    const a=new Float32Array(records.flat());
    if(!a.every(Number.isFinite)||a.length!==faces.length*13)throw Error(fn.name);
    variants.push({faces:faces.length,data:gzipSync(Buffer.from(a.buffer),{level:6}).toString('base64')});
    console.log(fn.name,level,faces.length,ms.toFixed(0));
  }
  models.push(variants);
}
const html=readFileSync(new URL('./assets.html',import.meta.url),'utf8');
writeFileSync(process.argv[2],html.replace('/*ASSETS*/',JSON.stringify(models)));
