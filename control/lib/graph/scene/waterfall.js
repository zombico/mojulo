import {sheetProfile,jetHitTime,jetAt} from '../materials/jet.js';
import {LIVE} from '../era/water-live.js';

export function waterfallProfile(plan){
  const [x,y,top]=plan.lip,z=top+LIVE.lead;
  const level=plan.pool.at[2];
  if(!(z>level&&plan.width>0))return;
  const jet=sheetProfile({W:plan.width,Q:LIVE.discharge*plan.width,dir:plan.dir});
  const flight=jetHitTime(jet,level-z);
  const impact=x+jetAt(jet,flight).p[0];
  return {lip:[x,y,z],landing:[impact,y,level],flight,half:plan.width/2,breakup:jet.Lb};
}

// The original plan stores a still basin. A fed pool with an outlet must
// reach its spill height before water can run over the crossing.
export function connectFalls(payload,field,waters,fords){
  const plan=waters.find(w=>w.form==='falls');
  if(!plan)return;
  const [px,y,base]=plan.pool.at,r=plan.pool.r;
  const ford=fords.find(f=>Math.abs(f.line[0][1]-y)<.001&&f.line[0][0]<px+r&&f.line.at(-1)[0]>px+r);
  if(!ford)return;
  const index=ford.line.findIndex(([x])=>x>=px+1.5*r);
  if(index<1)return;
  const outlet=ford.line.slice(index);
  const stage=Math.max(base,...outlet.map(p=>p[2]));
  const fall=waterfallProfile({...plan,pool:{...plan.pool,at:[px,y,stage]}});
  if(!fall)return;
  const [lip,,top]=fall.lip,[hit]=fall.landing;
  const [end]=outlet[0];
  if(hit>=px||end<=px)return;
  const upstream=payload.faces.filter(f=>f.fallSource===plan.id);
  if(!upstream.length)return;
  const remove=new Set(upstream),axis=ford.line[0][0];
  // Find the actual row splits from the tessellated mouth.
  const edges=new Set();
  for(const f of payload.faces){
    if(!f.water||remove.has(f)||!f.corners)continue;
    const [a,b,,d]=f.corners;
    if(a[0]<axis-.0001||b[0]>end+.0001||a[1]<y-ford.half-.0001||d[1]>y+ford.half+.0001)continue;
    if(f.group!=='water'&&f.group!=='water:ford')continue;
    remove.add(f);
    if(Math.abs(b[0]-end)<.0001){edges.add(a[1]);edges.add(d[1]);}
  }
  if(edges.size<2)return;
  const cuts=[...edges].sort((a,b)=>a-b);
  // Let the pool drain downhill up to the crest, then keep the original
  // receiving channel and the welded river edge exactly where they were.
  const heights=new Map();
  let level=-Infinity;
  for(let i=outlet.length-1;i>=0;i--){
    const p=outlet[i];level=Math.max(level,p[2]);
    heights.set(p[0],level);p[2]=level;
  }
  const source=upstream[0],surface=[];
  let prev;
  function strip(x,z,half,bend=0){
    const next=cuts.map(v=>{
      const k=(v-y)/ford.half;
      return [x+bend*Math.sin(k*5),half===ford.half?v:y+half*k,z];
    });
    if(prev)for(let i=1;i<next.length;i++)surface.push({water:true,group:'water',fill:source.fill,normal:[0,0,1],cornerAlpha:[.5,.5,.5,.5],corners:[prev[i-1],next[i-1],next[i],prev[i]]});
    prev=next;
  }
  const brook=plan.brook.line.map(([x,v,z])=>[x,v,Math.max(z,top)]);
  for(const [x,,z] of brook)strip(x,z,plan.brook.half);
  const jet=sheetProfile({W:plan.width,Q:plan.width*LIVE.discharge,dir:plan.dir});
  for(let i=0;i<=40;i++){
    const t=i/40,{p}=jetAt(jet,t*fall.flight);
    strip(i===40?hit:lip+p[0],i===40?stage:top+p[2],fall.half*(1-.12*Math.sin(Math.PI*t)),.09*Math.sin(Math.PI*t));
  }
  const lower=[];
  for(let i=0;i<=32;i++){
    const x=i===32?end:hit+(end-hit)*i/32;
    const h=x<px?fall.half:ford.half;
    const half=h+(r-h)*Math.sin(Math.PI*.5*(x<px?(x-hit)/(px-hit):(end-x)/(end-px)))**2;
    const z=i===32?outlet[0][2]:stage;
    lower.push([x,y,z,half]);
    if(i)strip(x,z,half);
  }
  for(const f of payload.faces){
    if(remove.has(f)||!f.water||!['water','water:ford'].includes(f.group))continue;
    if(f.ford&&Math.abs((f.corners[0][1]+f.corners[3][1])/2-y)<.001)f.group='water';
    for(const p of f.corners)if(heights.has(p[0])&&Math.abs(p[1]-y)<=ford.half+.0001)p[2]=heights.get(p[0]);
  }
  payload.faces=payload.faces.filter(f=>!remove.has(f)).concat(surface);
  ford.line=lower.concat(outlet.slice(1));
  // Cut a shallow landing pocket through the talus at the jet's foot.
  const {nx,ny,dx,x0,y0,z0,z1}=field;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=x0+i*dx,v=Math.abs(y0+j*dx-y);
    if(x<hit-.75||x>end||v>r)continue;
    const half=lower[Math.max(0,Math.round((x-hit)/(end-hit)*32))][3];
    const share=Math.min(1,(x-hit+.75)*2,Math.max(0,1-v*v/(half*half)));
    if(share<=0)continue;
    const k=i+j*nx;
    field.heights[k]=Math.min(field.heights[k],Math.max(0,Math.round((stage-.44*share-z0)*65535/(z1-z0))));
  }
  return {...fall,pool:plan.pool.at.slice(0,2),r,end,approach:brook,brookHalf:plan.brook.half};
}
