// Optional finite test tray. Geometry in metres, head above the slab.
// Rupa indexes rows southward here, so its second coordinate is minus world Y.
import {withdrawLiquid,barrier,advanceLiquid,barrierPass,liquidStepperSource} from './fluid.js';
import {prepareRetention,mountRetention} from './retention.js';
import {resolveMatter} from './matter.js';
import {liquidLook} from './liquid-look.js';
import {surface,displace} from './water-impact.js';

export function prepareApron(spec){
  const {nx,ny,cell,west,north,column,height,thickness,head,opening=0}=spec;
  if(![nx,ny,column].every(Number.isInteger)||nx<5||ny<3||nx*ny>4096||
     column<2||column>nx-3||![cell,west,north,height,thickness,head,opening].every(Number.isFinite)||
     cell<.04||cell>1||Math.abs(west)+Math.abs(north)>1000||height<=0||height>.4||
     thickness<=0||thickness>cell||head<0||head>height||opening<0||opening>=1)
    throw Error('Invalid apron tray');
  const N=nx*ny;
  const empty={nx,ny,cell,origin:[west-cell/2,-north-cell/2],h:Array(N).fill(0),rock:Array(N).fill(0)};
  const x=west+column*cell;
  const box={min:[x-thickness/2,-north-cell/2,0],max:[x+thickness/2,-north+(ny-.5)*cell,height]};
  const materials=['concrete','reinforced-concrete'].map(id=>{
    const m=resolveMatter(id);
    const {bars}=barrier(empty,{box,matter:id,thick:thickness,porosity:opening});
    if(bars.length!==ny)throw Error('Expected one divider cell per row');
    return {id,density:m.density,bond:m.bond,bars};
  });
  const liquids=['water','seawater'].map(id=>{
    const {density,viscosity,yield:limit}=resolveMatter(id);
    return {id,density,viscosity,yield:limit,look:liquidLook(id)};
  });
  return {nx,ny,cell,west,north,column,height,thickness,head,opening,materials,liquids,
    ...(spec.retention?{retention:prepareRetention(spec.retention,ny)}:{})};
}

export function mountApron(plan,engine,sample,push){
  const {nx,ny,cell,west,north,column,head,materials,liquids}=plan;
  const n=nx*ny,area=cell*cell,h=new Float64Array(n),d=new Float64Array(n),q=new Float64Array(4*n);
  const field={nx,ny,cell,h,fluid:{d,q}};
  const state={field,west,north};
  const bed=plan.retention?engine.retain(plan,d):null;
  if(bed)state.held=bed.held;
  function damp(x,y){
    if(!bed)return false;
    const i=Math.round((x-west)/cell),j=Math.round((north-y)/cell);
    const value=i>=0&&i<nx&&j>=0&&j<ny?bed.held[j*nx+i]:0;
    return value>=.00005;
  }
  let concrete,liquid,joined,time,breach,displaced,added,plants,drained;
  const limit=.001;
  function reset({sea=false,bonded=false,reinforced=false,depth=head,viscosity,retain=true}={}){
    if(!Number.isFinite(depth)||depth<0||depth>.5)throw Error('Bad head');
    time=0;drained=0;breach=null;displaced=0;plants=0;added=0;
    liquid={...liquids[+sea]};
    if(viscosity!==undefined){
      if(!Number.isFinite(viscosity)||viscosity<=0)throw Error('Bad viscosity');
      liquid.viscosity=viscosity;
    }
    concrete=materials[+reinforced];joined=bonded;
    bed?.reset(retain);
    h.fill(0);d.fill(0);q.fill(0);
    field.bars=concrete.bars.map(b=>({...b,cohesion:joined?b.cohesion:0}));
    for(const b of field.bars)h[b.k]=b.top;
    fill(depth);
  }
  function fill(depth){
    if(!Number.isFinite(depth)||depth<0||depth>.5||added+depth>.5)return false;
    for(let j=0;j<ny;j++)for(let i=0;i<column;i++)d[j*nx+i]+=depth;
    added+=depth;
    return true;
  }
  function drainAll(){
    const taken=engine.withdraw(d,area,Array.from(d.keys()),Infinity);
    q.fill(0);
    drained+=taken;
    return taken;
  }
  function step(dt){
    const {events}=engine.advance(field,liquid,dt,1/60,engine.pass);
    if(!breach&&events.length)breach={...events[0],t:time+events[0].t};
    bed?.step(dt);
    time+=dt;
    return events.length>0;
  }
  const at=(x,y)=>sample(state,x,y);
  function poolAt(x,y,z){
    const p=at(x,y);
    return p&&p.depth>=limit&&z>=-.001&&z<=p.z?{min:[west,north-(ny-1)*cell,0],max:[west+(nx-1)*cell,north,p.z]}:null;
  }
  function onPlant(f){
    plants++;
    displaced+=push(state,f.x,f.y,'step');
  }
  function report(){
    let downstream=0,total=0,wet=0,peak=0;
    for(let k=0;k<n;k++){
      total+=d[k];peak=Math.max(peak,d[k]);
      if(k%nx>column){downstream+=d[k];if(d[k]>=limit)wet++;}
    }
    return {...bed?.report(),time,liquid:liquid.id,density:liquid.density,viscosity:liquid.viscosity,
      concrete:concrete.id,bond:joined?concrete.bond:0,head:added,breach,
      failed:field.bars.filter(b=>b.broken).length,
      input:added*column*ny*area,...(drained?{drained}:{}),volume:total*area,downstream:downstream*area,
      wetArea:wet*area,peak,displaced,plants};
  }
  reset();
  return {state,damp,bed,step,report,reset,fill,drainAll,at,poolAt,onPlant,limit,get look(){return liquid.look;}};
}

export const apronRuntime=plan=>mountApron(plan,{advance:advanceLiquid,pass:barrierPass,withdraw:withdrawLiquid,retain:mountRetention},surface,displace);
export const apronSource=()=>`plan=>{const surface=${surface};return (${mountApron})(plan,{...${liquidStepperSource()},retain:${mountRetention}},surface,${displace});}`;
