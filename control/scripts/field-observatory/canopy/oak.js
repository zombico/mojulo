import {fan} from './scale.js';
import {grow,ARCHITECTURES,mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {plantTris} from '../../../lib/graph/vegetation/tree-mesh.js';
import {taijiOrbit,taijiRate} from '../../../lib/graph/effects/taiji-field.js';

const seed=41,random=mulberry32(seed);
const arch={...ARCHITECTURES.rauh,apical:[.58,.42],matureAt:8,insertion:[60,53,49],setPoint:[0,68,64,56]};
const oak=grow(arch,{years:18,seed,pipe:.000032,wander:.12});
function twist([x,y,z]){
  const r=Math.hypot(x,y),bend=Math.min(1,z/2);
  const [a,b]=taijiOrbit(x,y,taijiRate(.82,r/5,.48,.53,.36)*z/6);
  return [a*1.13+bend*.4*Math.sin(z*1.33),b*1.13+bend*.28*Math.cos(z*1.6),
    z*.86+.2*Math.sin(1.8*a+.8*z)*Math.min(1,r)];
}
const tris=plantTris(oak,{leaves:false,minDiameter:.012,sidesFor:()=>5}).tris;
const wood=new Float32Array(tris.flatMap(({p,c})=>p.flatMap(v=>[...twist(v),0,c[0]/280,c[1]/342,c[2]/402,0])));
const sites=[],keys=[];
for(const n of oak.nodes)if(!n.died&&n.leaves){
  const pos=twist(n.pos),a=random()*6.283;
  for(let i=0;i<3;i++){keys.push(n.id+"."+i);sites.push([...pos,a+i*2.094,.19+random()*1.26,.84+random()*.5,random()*.27-.12,random()*6.283]);}
}
const fine=sites.flatMap(fan),slots=sites.flatMap((p,i)=>fan(p).map((_,j)=>keys[i]+"."+j));
export {fine as sites,slots as keys,sites as branches,keys as anchors,wood,tris,oak,twist};
