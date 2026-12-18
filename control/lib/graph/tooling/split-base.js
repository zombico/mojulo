import {mechanicalFit} from '../fabricator/mech-tables.js';
import {chooseCuts} from './split-plate.js';
import {bedLimits,composeParts,packBed} from './print-bed.js';

// Assembly convention: place the receiving pocket before lowering the tab.
// Disjoint XY projections certify the entire vertical stroke, including the
// interval between first contact and seating. Reject ambiguous overhangs.
export function dropOrder(rows,joints) {
  const remaining=new Map(rows.map(({id,body})=>[id,body.project()]));
  const placed=[],order=[];
  let maxArea=0;
  while(remaining.size){
    const next=[...remaining.keys()].find(id=>!joints.some(({between:[a,b]})=>a===id&&remaining.has(b)));
    if(next===undefined)throw Error('Cyclic joint order');
    const footprint=remaining.get(next);
    for(const other of placed){
      const overlap=footprint.intersect(other);
      const area=overlap.area();
      overlap.delete();
      if(!Number.isFinite(area)||area>1e-5)throw Error('Blocked vertical insertion for '+next);
      maxArea=Math.max(maxArea,area);
    }
    order.push(next);
    placed.push(footprint);
    remaining.delete(next);
  }
  placed.forEach(p=>p.delete());
  return {order,maxProjectedOverlap_mm2:maxArea};
}

const profiles={
  dovetail:{depth:8, make(M,g,h){
    const r=u=>3.5+u*0.375+g*Math.hypot(1,.375),tip=8+g;
    return M.extrude([[[-1,-r(-1)],[tip,-r(tip)],[tip,r(tip)],[-1,r(-1)]]],h);
  }},
  puzzle:{depth:13,make(M,g,h){
    const r=5.5+g;
    return M.cylinder(h,r,r,64).translate([7.5,0,0])
      .add(M.cube([8.5,6+2*g,h]).translate([-1,-3-g,0]));
  }}
};

// Split a Z-up base with raised features. Every raised component reserves
// both of its projected spans. Only connectors inside full floor stock pass.
export function splitBase(M,source,opts){
  const {clearance}=mechanicalFit(opts,.22);
  const {width,depth,bed}=bedLimits(opts);
  const {floor,step=1,land=2,connectors=['dovetail','puzzle']}=opts;
  const {min,max}=source.boundingBox();
  const [X,Y,H]=max.map((v,i)=>v-min[i]);
  if(![floor,clearance,step,land].every(v=>Number.isFinite(v)&&v>0)||floor>=H||clearance>=1||
      !Array.isArray(connectors)||connectors.length!==2||!connectors.every(k=>Object.hasOwn(profiles,k)))
    throw Error('Invalid raised base or connector settings');
  if(H>bed[2])throw Error('Height exceeds bed');
  if(opts.keepOut)throw Error('Use keepOutXY for raised parts');
  const norm=source.translate(min.map(x=>-x));
  const [raised,base]=norm.splitByPlane([0,0,1],floor+1e-5);
  base.delete();
  const features=raised.decompose().map(body=>{
    const box=body.boundingBox();
    body.delete();
    return box;
  });
  if(!features.length)throw Error('No features above floor');
  const reserved=opts.keepOutXY??[[],[]];
  if(!Array.isArray(reserved)||reserved.length!==2)throw Error('Expected X and Y lists');
  const blocked=[X,Y].map((size,a)=>{
    if(!Array.isArray(reserved[a])||!reserved[a].every(p=>Array.isArray(p)&&p.length===2&&
      p.every(Number.isFinite)&&p[0]>=0&&p[0]<=p[1]&&p[1]<=size))throw Error('Invalid protected interval');
    return [...features.map(f=>[f.min[a],f.max[a]]),...reserved[a]];
  });
  const reach=connectors.map(k=>profiles[k].depth+clearance);
  const choices=[];
  for(const limits of width===depth?[[width,depth]]:[[width,depth],[depth,width]]){
    try{
      const cuts=[X,Y].map((size,a)=>[0,...chooseCuts(size,limits[a],blocked[a],{step,land,reach:reach[a]}),size]);
      choices.push(cuts);
    }catch(e){if(!e.message.startsWith('No safe seam'))throw e;}
  }
  const count=([x,y])=>(x.length-1)*(y.length-1);
  if(!choices.length)throw Error('No clear grid through raised features');
  const [xs,ys]=choices.sort((a,b)=>count(a)-count(b))[0];
  const cells=[],joints=[];
  let loss=0;
  const nx=xs.length-1,ny=ys.length-1;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=xs[i],y=ys[j],w=xs[i+1]-x,d=ys[j+1]-y;
    const clip=M.cube([w,d,H+2]).translate([x,y,-1]);
    cells.push({id:'part-'+String(cells.length+1).padStart(2,'0'),x,y,w,d,body:norm.intersect(clip)});
  }
  function join(a,b,axis){
    const station=axis?b.y:b.x, length=axis?a.w:a.d, offset=axis?a.x:a.y;
    const kind=connectors[axis],profile=profiles[kind];
    // Keep both keys away from adjoining seams, including the longest key.
    const inset=Math.max(...reach)+land+8;
    if(length<2*inset+16+land)throw Error('Seam too short for two independent connectors');
    const centres=[Math.max(inset,length*.27),Math.min(length-inset,length*.73)].map(v=>v+offset);
    for(const centre of centres){
      const pose=body=>axis?body.rotate([0,0,90]).translate([centre,station,0]):body.translate([station,centre,0]);
      const stock=pose(M.cube([reach[axis]+2*land,16+2*land,floor]).translate([-land,-8-land,0]));
      if(stock.subtract(norm).volume()>1e-5)throw Error('Insufficient floor at connector');
      const shape=g=>pose(profile.make(M,g,floor+2).translate([0,0,-1]));
      const tab=b.body.intersect(shape(0)),socket=b.body.intersect(shape(clearance));
      if(tab.volume()<=0||socket.volume()<=tab.volume())throw Error('Missing tab or clearance');
      loss+=socket.volume()-tab.volume();
      a.body=a.body.add(tab);
      b.body=b.body.subtract(socket);
    }
    joints.push({between:[a.id,b.id],axis:axis?'Y':'X',station,centres,kind,clearance,insert:'-Z'});
  }
  cells.forEach((p,k)=>{
    if(k%nx<nx-1)join(p,cells[k+1],0);
    if(k+nx<cells.length)join(p,cells[k+nx],1);
  });
  const bodies=new Map(),design={version:1,units:'mm',parts:[],instances:[],joints,layouts:{assembly:{placements:[]}}};
  for(const {id,x,y,body} of cells){
    const components=body.decompose();
    components.forEach(b=>b.delete());
    if(components.length!==1||body.status()!=='NoError'||body.volume()<=0)throw Error('Detached part '+id);
    bodies.set(id,body.translate([-x,-y,0]));
    design.parts.push({id,source:id+'.stl'});
    design.instances.push({id,part:id});
    design.layouts.assembly.placements.push({id,at:[min[0]+x,min[1]+y,min[2]],yaw:0});
  }
  const assembled=composeParts(design,bodies,design.layouts.assembly);
  const {order,maxProjectedOverlap_mm2}=dropOrder(assembled,joints);
  design.layouts.assembly.order=order;
  const solids=assembled.map(p=>p.body),whole=M.union(solids);
  const overlap=solids.reduce((v,b)=>v+b.volume(),0)-whole.volume();
  const outside=whole.subtract(source).volume(),removed=source.subtract(whole).volume();
  if([overlap,outside,removed-loss].some(n=>!Number.isFinite(n)||Math.abs(n)>Math.max(1e-5,source.volume()*1e-7)))
    throw Error('Base reassembly check failed');
  design.layouts.print=packBed(design,bodies,opts);
  return {design,bodies,joints,features,order,cuts:[xs.slice(1,-1),ys.slice(1,-1)],
    check:{overlap_mm3:overlap,outside_mm3:outside,removed_mm3:removed,intended_clearance_mm3:loss,maxProjectedOverlap_mm2}};
}
