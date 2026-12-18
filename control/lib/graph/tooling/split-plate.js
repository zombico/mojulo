import {mechanicalFit} from '../fabricator/mech-tables.js';
import {bedLimits,packBed,composeParts} from './print-bed.js';

// For flat stock, protect the X projections of feature walls (including holes).
// The outer straight side walls and horizontal top/bottom do not constrain cuts.
function protectedSpans(body,L,W) {
  const {vertProperties:v,triVerts:t,numProp:n}=body.getMesh(), spans=[];
  for(let i=0;i<t.length;i+=3){
    const ids=[t[i]*n,t[i+1]*n,t[i+2]*n];
    const xs=ids.map(k=>v[k]),ys=ids.map(k=>v[k+1]),zs=ids.map(k=>v[k+2]);
    if(Math.max(...zs)-Math.min(...zs)<1e-5||Math.min(...ys)>W-1e-4||Math.max(...ys)<1e-4)continue;
    spans.push([Math.max(0,Math.min(...xs)),Math.min(L,Math.max(...xs))]);
  }
  const merged=[];
  for(const [a,b] of spans.sort((x,y)=>x[0]-y[0])){
    const last=merged.at(-1);
    if(last && a<=last[1]+1e-4)last[1]=Math.max(b,last[1]);else merged.push([a,b]);
  }
  return merged;
}

// Shortest path over legal cut stations. Prefer fewer pieces, then similar
// lengths (sum of squares at fixed total length and piece count).
export function chooseCuts(length,limit,blocked,{step,reach,land}) {
  if(![length,limit,step,reach,land].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid cut constraints');
  if(length<=limit)return [];
  if(length/step>10000)throw Error('Increase station step for this length');
  const xs=[0];
  for(let k=1;k*step<length;k++){
    const x=k*step;
    if(blocked.every(([a,b])=>x+reach+land<a || x-land>b))xs.push(x);
  }
  xs.push(length);
  const best=[{count:0,cost:0}];
  for(let i=1;i<xs.length;i++){
    const tip=i===xs.length-1?0:reach;
    for(let j=i-1;j>=0;j--){
      const span=xs[i]-xs[j];
      if(span+tip>limit)break;
      if(!best[j]||span<reach+2*land)continue;
      const count=best[j].count+1,cost=best[j].cost+span*span;
      if(!best[i]||count<best[i].count||(count===best[i].count&&cost<best[i].cost))
        best[i]={count,cost,prev:j};
    }
  }
  if(!best[xs.length-1])throw Error('No safe seam path. Change the orientation, protected features or joint size.');
  const cuts=[];
  for(let i=best[xs.length-1].prev;i>0;i=best[i].prev)cuts.unshift(xs[i]);
  return cuts;
}

export function splitPlate(M,source,options) {
  const {clearance}=mechanicalFit(options,.22);
  const {width,depth,bed}=bedLimits(options);
  const {step=1,reach=7,land=2,neck=7,head=12}=options;
  if(![step,reach,land,clearance,neck,head].every(x=>Number.isFinite(x)&&x>0)||
      head<=neck+2*clearance||clearance>=reach/2)throw Error('Invalid dovetail dimensions');
  const {min,max}=source.boundingBox();
  const turn=max[1]-min[1]>max[0]-min[0];
  const raw=turn?source.rotate([0,0,-90]):source;
  const bounds=raw.boundingBox(), origin=bounds.min;
  const norm=raw.translate(origin.map(v=>-v));
  const [L,W,H]=bounds.max.map((v,i)=>v-origin[i]);
  if(H>bed[2]||W>Math.min(width,depth))throw Error('Part exceeds height or needs a two-axis split');
  const keepOut=options.keepOut??[];
  if(!Array.isArray(keepOut)||!keepOut.every(pair=>Array.isArray(pair)&&pair.length===2&&
      pair.every(Number.isFinite)&&pair[0]>=0&&pair[0]<=pair[1]&&pair[1]<=L))throw Error('Invalid keepOut intervals');
  const blocked=[...protectedSpans(norm,L,W),...keepOut];
  const cuts=chooseCuts(L,Math.max(width,depth),blocked,{step,reach:reach+clearance,land});
  const slope=(head-neck)/(2*reach);
  const radius=(u,g)=>neck/2+u*slope+g*Math.hypot(1,slope);
  if(cuts.length&&W/4<radius(reach+clearance,clearance)+land)throw Error('Too narrow for two dovetails');
  const design={version:1,units:'mm',parts:[],instances:[],layouts:{assembly:{placements:[]}}};
  const bodies=new Map(),joints=[];
  const centres=[W*.25,W*.75];
  function tab(x,y,g){
    const a=-Math.min(.5,neck/(4*slope)), b=reach+g;
    return M.extrude([[[x+a,y-radius(a,g)],[x+b,y-radius(b,g)],[x+b,y+radius(b,g)],[x+a,y+radius(a,g)]]],H+2).translate([0,0,-1]);
  }
  let rest=norm, start=0, loss=0;
  const partId=i=>'part-'+String(i).padStart(2,'0');
  const add=piece=>{
    const id=partId(bodies.size+1);
    const comps=piece.decompose();
    comps.forEach(c=>c.delete());
    if(piece.status()!=='NoError'||comps.length!==1||piece.volume()<=0)throw Error('Split would detach geometry at '+id);
    bodies.set(id,piece.translate([-start,0,0]));
    design.parts.push({id,source:id+'.stl'});
    design.instances.push({id,part:id});
    const [x,y,z]=origin;
    design.layouts.assembly.placements.push({id,at:turn?[-y,x+start,z]:[x+start,y,z],yaw:turn?90:0});
  };
  for(const x of cuts){
    const band=M.cube([reach+clearance+2*land,W,H]).translate([x-land,0,0]);
    if(band.subtract(norm).volume()>1e-5)throw Error('Seam lacks continuous material');
    const [right,left]=rest.splitByPlane([1,0,0],x);
    const tabs=M.union(centres.map(y=>tab(x,y,0)));
    const slots=M.union(centres.map(y=>tab(x,y,clearance)));
    const male=right.intersect(tabs),socket=right.intersect(slots);
    loss+=socket.volume()-male.volume();
    add(left.add(male));
    rest=right.subtract(slots);
    joints.push({between:[partId(bodies.size),partId(bodies.size+1)],station:x,axis:turn?'Y':'X',centres,reach,neck,head,clearance,insert:'-Z'});
    start=x;
  }
  add(rest);
  design.joints=joints;
  const assembled=composeParts(design,bodies,design.layouts.assembly).map(p=>p.body);
  const whole=M.union(assembled);
  const overlap=assembled.reduce((v,b)=>v+b.volume(),0)-whole.volume();
  const outside=whole.subtract(source).volume(),removed=source.subtract(whole).volume();
  const tol=Math.max(1e-5,source.volume()*1e-7);
  if([overlap,outside,removed-loss].some(n=>!Number.isFinite(n)||Math.abs(n)>tol))throw Error('Reassembly check failed');
  design.layouts.print=packBed(design,bodies,options);
  return {design,bodies,joints,blocked,axis:turn?'Y':'X',check:{source_mm3:source.volume(),overlap_mm3:overlap,outside_mm3:outside,removed_mm3:removed,intended_clearance_mm3:loss}};
}
