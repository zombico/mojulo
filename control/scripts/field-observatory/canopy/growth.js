import {grow,ARCHITECTURES,mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {axisChains,tubeTris,woodTone} from '../../../lib/graph/vegetation/tree-mesh.js';
import {taijiRate,taijiOrbit} from '../../../lib/graph/effects/taiji-field.js';
import {fan} from './scale.js';
import {leaves} from './spray.js';

// Art-directed heights in metres. Iterations are solver steps, not calendar ages.
export const stages=[
  {name:'Sapling',height:2,fork:.45,diameter:.045,radius:.47,steps:4,fans:1},
  {name:'Young',height:7,fork:2.5,diameter:.25,radius:2.6,steps:10,fans:1},
  {name:'Mature',height:20,fork:4.5,diameter:.87,radius:8.1,steps:15,fans:2},
  {name:'Ancient',height:28,fork:6,diameter:1.94,radius:15,steps:20,fans:4}
];
const cache=[];
export function profile(index){
  if(cache[index])return cache[index];
  const spec=stages[index],{height,diameter,radius,steps,fans}=spec;
  const arch={...ARCHITECTURES.rauh,apical:[.58,.42],matureAt:8,insertion:[60,53,49],setPoint:[0,68,64,56]};
  const plant=grow(arch,{years:steps,seed:41,pipe:.000032,wander:.12});
  const nodes=plant.nodes.filter(n=>!n.died&&n.leaves);
  const reach=Math.max(...nodes.map(n=>Math.hypot(n.pos[0],n.pos[1])));
  const high=Math.max(...nodes.map(n=>n.pos[2]));
  const thickness=diameter/(2*plant.nodes[1].r);
  // Warp the centreline before rebuilding the tubes. Trunk girth is independent
  // of both lateral branch spread and vertical extension.
  for(const n of plant.nodes){
    const [x,y,z]=n.pos,u=z/high,r=Math.hypot(x,y)/reach;
    const [a,b]=taijiOrbit(x,y,taijiRate(.39+.25*index,r,.48,.53,.36)*u,radius/reach);
    const bend=diameter*Math.min(1,u*3);
    n.pos=[a+bend*.44*Math.sin(7*u),b+bend*.31*Math.cos(9*u),
      (u+(index===3?.62:index===2?.27:0)*u*u*(1-u)+.026*Math.sin(a*1.2+u*4)*r-(index===3?.115:.025)*r*r)*height];
    n.r*=thickness;
  }
  const rand=mulberry32(541),anchors=[],keys=[];
  for(const n of nodes){
    const start=rand()*6.283;
    for(let j=0;j<fans;j++){
      const az=start+j*2.4,inc=.23+.94*rand();
      const spread=j===0?0:.23+.62*rand();
      const anchor=[n.pos[0]+Math.cos(az)*spread,n.pos[1]+Math.sin(az)*spread,
        spread*(rand()-.5),az,inc,.84+.5*rand(),rand()*.24-.11,rand()*6.283];
      fan(anchor).forEach((p,k)=>{
        // Compact the spacing of the sapling's shoots, keeping blade size fixed.
        if(index===0&&k>1)return;
        const q=index===0?.48:1;
        p[0]=n.pos[0]+(p[0]-n.pos[0])*q;p[1]=n.pos[1]+(p[1]-n.pos[1])*q;
        p[2]*=q;
        let top=0;
        for(const l of leaves){
          const [,y]=l.point(0,1);
          top=Math.max(top,y*p[5]*Math.sin(p[4]));
        }
        anchors.push({p,n,top});keys.push(n.id+'.'+j+'.'+k);
      });
    }
  }
  // Pin the first visible fork and fit the top blade independently.
  // Move each shared node once so tubes, twigs and leaf origins stay joined.
  const minDiameter=[.001,.009,.043,.067][index];
  const visibleAxes=()=>axisChains(plant).filter(c=>c.dMax>=minDiameter);
  const firstFork=()=>Math.min(...visibleAxes().filter(c=>c.order===1).map(c=>c.pts[0][2]));
  const pivot=firstFork();
  let ratio=Infinity;
  for(const {n,top,p} of anchors)if(n.pos[2]>pivot)
    ratio=Math.min(ratio,(height-spec.fork-p[2]-top)/(n.pos[2]-pivot));
  for(const n of plant.nodes){
    const z=n.pos[2];
    n.pos[2]=z<=pivot?z*spec.fork/pivot:spec.fork+(z-pivot)*ratio;
  }
  const sprays=anchors.map(({p,n})=>{p[2]+=n.pos[2];return p;});
  const opts={colorFor:woodTone(plant),sidesFor:r=>r>.22?9:r>.065?6:3};
  const buffer=[];
  let underside=Infinity;
  for(const axis of visibleAxes())for(const {p,c} of tubeTris(axis,opts)){
    const age=index===3?.85:1;
    for(const [x,y,z] of p){
      if(axis.order>0)underside=Math.min(underside,z);
      buffer.push(x,y,Math.max(0,z),0,c[0]*age/283,c[1]*age/347,c[2]*age/425,0);
    }
  }
  return cache[index]={...spec,fork:firstFork(),underside,keys,sprays,wood:new Float32Array(buffer)};
}
