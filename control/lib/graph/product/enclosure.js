import {resolveFormBrush} from '../polygonizer/form-brush.js';

// Closed, station-driven loft along Y. Winding in the XZ plane faces -Y.
// Insets apply on the section axes. This is not a constant normal offset.
function loft(wasm,frame,height,inset,brush){
  const {stations,n,belly}=frame.build;
  const W=frame.dims.width*1000,L=frame.dims.length*1000;
  const vertices=[],faces=[],sides=64;
  const Y=[...new Set([inset,L-inset,...stations.slice(1,-1).map(s=>s[0]*L),
    ...Array.from({length:31},(_,i)=>L*(i+1)/32).filter(y=>y>inset&&y<L-inset)])].sort((a,b)=>b-a);
  for(const y of Y){
    const t=y/L,j=stations.findIndex((s,i)=>i&&s[0]>=t);
    const a=stations[j-1],b=stations[j],f=(t-a[0])/(b[0]-a[0]);
    const v=k=>a[k]+f*(b[k]-a[k]);
    // Keep the widest perimeter at the seam for a vertical tool pull.
    const power=x=>Math.sign(x)*Math.pow(Math.abs(x)<1e-10?0:Math.abs(x),2/n);
    for(let k=0;k<sides;k++){
      const angle=2*Math.PI*k/sides,u=power(Math.cos(angle)),w=power(Math.sin(angle));
      const x=u*(v(1)*W/2-inset);
      const crown=(w>0?1:belly)*height*v(2)/2;
      const spine=w>0?Math.exp(-((u/.37)**2))*(2.3+18*(brush?.sample(u,w,t)??0)):0;
      vertices.push(x,L/2-y,w*(crown-inset+spine));
    }
  }
  for(let i=0;i<Y.length-1;i++)for(let k=0;k<sides;k++){
    const a=i*sides+k,b=i*sides+(k+1)%sides;
    faces.push(a,a+sides,b,b,a+sides,b+sides);
  }
  const last=(Y.length-1)*sides;
  for(let k=1;k<sides-1;k++)faces.push(0,k,k+1,last,last+k+1,last+k);
  return new wasm.Manifold(new wasm.Mesh({numProp:3,vertProperties:Float32Array.from(vertices),triVerts:Uint32Array.from(faces)}));
}

const overlap=(a,b)=>{
  const cut=a.intersect(b);
  try {
    if(cut.status()!=='NoError')throw Error('Intersection failed');
    return Math.max(0,cut.volume());
  } finally {cut.delete();}
};
export function interference(probe,bodies){
  return Object.entries(bodies).filter(([,b])=>overlap(probe,b)>1e-5).map(([id])=>id);
}

// Caller owns the returned solids. One WASM session per export.
export function solveEnclosure(wasm,{frame,boxes,wall=2.2,clearance=.7,heights=[75,78,81,84,87,90],pressure=.035}){
  const M=wasm.Manifold;
  if(!Number.isFinite(wall)||wall<1||wall>5||!Number.isFinite(clearance)||clearance<0)throw Error('Invalid clearance or wall');
  const brush=resolveFormBrush({load:'flute',pressure,turns:0,variation:0});
  const box=(size,center)=>M.cube(size,true).translate(center);
  const pin=(x,y,z,end,r)=>M.cylinder(end-z,r,r,32).translate([x,y,z]);
  const byId=Object.fromEntries(boxes.map(b=>[b.id,b]));
  if(!byId.pack||!byId.controller||!byId.regulator)throw Error('Missing module');
  const trials=[];
  let lower,upper,voidBody;
  for(const height of heights){
    if(!(Number.isFinite(height)&&height>4*wall))throw Error('Invalid height');
    const inner=loft(wasm,frame,height,wall,brush);
    const outside=boxes.filter(b=>{
      const padded=box(b.size.map(v=>v+2*clearance),b.center);
      const escaped=padded.subtract(inner);
      const failed=escaped.status()!=='NoError'||escaped.volume()>1e-5;
      padded.delete();escaped.delete();
      return failed;
    }).map(b=>b.id);
    trials.push({height,outside});
    if(outside.length){inner.delete();continue;}
    voidBody=inner;
    const shell=loft(wasm,frame,height,0,brush).subtract(inner);
    [upper,lower]=shell.splitByPlane([0,0,1],0);
    break;
  }
  if(!lower)throw Error('No enclosure fits '+JSON.stringify(trials));
  const posts=[[-30,-28],[30,-28],[-30,28],[30,28]];
  const base=byId.pack.center[2]-byId.pack.size[2]/2;
  const top=base+byId.pack.size[2];
  const deck=top+.6;
  const outer=loft(wasm,frame,trials.at(-1).height,0,brush);
  const union=rows=>M.union(rows);
  const bosses=union(posts.map(([x,y])=>pin(x,y,-60,0,4.5)));
  const runners=union([-16,16].map(x=>box([5,96,60],[x,8,base-30])));
  lower=lower.add(outer.intersect(bosses.add(runners)));
  const drills=union(posts.map(([x,y])=>pin(x,y,-10,70,1.65)));
  lower=lower.subtract(drills);
  upper=upper.subtract(drills);
  // Removable carrier. Two broad saddle pads, four feet and a cable opening.
  const pads=['controller','regulator'].map(id=>{
    const {size,center}=byId[id],h=center[2]-size[2]/2-deck;
    if(h<=1)throw Error('No room for carrier');
    return box([size[0]-3,size[1]-3,h],[center[0],center[1],deck+h/2]);
  });
  const bridge=union([box([69,85,1.5],[0,0,deck+.75]),...pads,
    ...posts.map(([x,y])=>pin(x,y,0,deck+1.5,4.5))])
    .subtract(drills).subtract(box([9,25,12],[26,0,deck]));
  const solids={lower,bridge,upper};
  const modules=Object.fromEntries(boxes.map(b=>[b.id,box(b.size,b.center)]));
  const all={...solids,...modules};
  const collisions=[];
  for(const [id,body] of Object.entries(all)){
    if(body.status()!=='NoError'||body.isEmpty())throw Error('Invalid '+id);
    for(const [other,b] of Object.entries(all))if(id<other&&overlap(body,b)>1e-5)collisions.push([id,other]);
  }
  const {center,size}=byId.pack;
  const lift=box([size[0],size[1],size[2]+90],[center[0],center[1],center[2]+45]);
  const service={withLidOff:interference(lift,{lower,bridge,controller:modules.controller,regulator:modules.regulator}),
    afterCarrierRemoval:interference(lift,{lower})};
  const connectors=Object.fromEntries(['controller','regulator','pack'].map(id=>{
    const {center:[x,y,z],size:[,d]}=byId[id],sign=id==='regulator'?-1:1;
    const probe=box([12,12,7],[x,y+sign*(d/2+6),z]);
    return [id,interference(probe,all)];
  }));
  const toolVoid=voidBody.subtract(bosses).subtract(runners).add(drills.intersect(outer));
  return {solids,outer,toolVoid,report:{trials,wall,clearance,posts,collisions,service,connectors}};
}

// Place the seam on Z=0, convex face up. The uninterrupted exterior
// separates a backing-mounted core from the female cavity.
export function toolStudy(M,outer,toolVoid,master,flip=false) {
  const orient=b=>flip?b.rotate([180,0,0]):b;
  const part=orient(master), blank=orient(outer);
  const bounds=blank.boundingBox();
  const [x,y,h]=bounds.max.map((v,i)=>i===2?v+10:2*Math.max(v,-bounds.min[i])+20);
  const stock=M.cube([x,y,h],true).translate([0,0,h/2]);
  const backing=M.cube([x,y,8],true).translate([0,0,-4]);
  const cavity=stock.subtract(blank);
  const core=backing.add(stock.intersect(orient(toolVoid)));
  const lifts=[.25,1,5,15,30,45].map(mm=>({mm,
    coreMm3:overlap(core.translate([0,0,-mm]),part),
    cavityMm3:overlap(cavity.translate([0,0,mm]),part)}));
  const counts=[core,cavity].map(body=>{
    const rows=body.decompose();
    rows.forEach(r=>r.delete());
    return rows.length;
  });
  const sampledClear=counts.every(n=>n===1)&&lifts.every(l=>Math.max(l.coreMm3,l.cavityMm3)<1e-5);
  return {core,cavity,report:{counts,lifts,sampledClear}};
}
