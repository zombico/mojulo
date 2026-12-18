import {createPerformance} from "./performance.js";
// Fit rigid tools after the final Sand blocks exist. Units are joint-local mm.
// Current socket convention: hand +Z runs through the fingers, -Y faces out.
// Section areas avoid treating dense samples as extra mass.
function sections(bytes,axis){
 const slices=new Map(),a=(axis+1)%3,b=(axis+2)%3;
 const low=[Infinity,Infinity,Infinity],high=low.map(x=>-x);
 for(let i=0;i<bytes.length;i+=16){
  const p=low.map((_,j)=>bytes.readInt16LE(i+2*j)/32);
  for(let j=0;j<3;j++){low[j]=Math.min(low[j],p[j]);high[j]=Math.max(high[j],p[j])}
  const k=Math.floor(p[axis]/12);
  const r=slices.get(k)??[Infinity,Infinity,-Infinity,-Infinity];
  slices.set(k,[Math.min(r[0],p[a]),Math.min(r[1],p[b]),Math.max(r[2],p[a]),Math.max(r[3],p[b])]);
 }
 let volume=0,moment=0;
 for(const [k,[x,y,X,Y]] of slices){
  const v=(X-x)*(Y-y)*Math.PI*3;
  volume+=v;moment+=v*12*(k+.5);
 }
 if(!volume)throw Error('Equipment needs a nonempty section');
 return {low,high,volume,station:moment/volume};
}
export function fitEquipment(rig,assets,manifest,actor){
 const out=structuredClone(rig),get=id=>out.find(n=>n.id===id);
 const measure=(n,axis)=>sections(Buffer.from(assets[n.part],'base64'),axis);
 const bindings=[];
 for(const item of manifest){
  const n=get(item.mount),hand=get(n?.parentId),arm=get(hand?.parentId);
  if(!n||hand?.role!=='hand'||arm?.role!=='forearm'||hand.binding)throw Error('Expected one tool on a free hand socket');
  const aligned=(node,x)=>[0,1,2].every(i=>(node.rotate?.[i]??0)===(i?0:x));
  if(item.kind==='polearm'){
   const head=get(item.head);
   if(head?.parentId!==n.id||!aligned(n,0)||!aligned(head,90))throw Error('Expected axial pole with +Y head');
   const shaft=measure(n,2),blade=measure(head,1);
   // A tapered blade occupies a fraction of its enclosing elliptical sections.
   const ratio=item.headDensityRatio,fill=item.headFill;
   if(!Number.isFinite(item.clearance)||item.clearance<0||!Number.isFinite(ratio)||ratio<=0||!(fill>0&&fill<=1)||!Number.isFinite(item.maxShift)||item.maxShift<0)throw Error('Invalid polearm material assumptions');
   const mass=blade.volume*ratio*fill;
   const balance=(shaft.station*shaft.volume+(head.at[2]+blade.station)*mass)/(shaft.volume+mass);
   const before=-n.at[2],limit=item.maxShift;
   const grip=Math.max(shaft.low[2]+100,Math.min(shaft.high[2]-100,before+Math.max(-limit,Math.min(limit,balance-before))));
   n.at[2]=-grip;
   hand.binding={kind:item.kind,lag:Math.min(.09,.025+.00004*Math.abs(head.at[2]+blade.high[1]-balance))};
   bindings.push({...item,before,grip,balance,butt:shaft.low[2],point:head.at[2]+blade.high[1],lag:hand.binding.lag});
  }else if(item.kind==='shield'){
   if(!aligned(n,90)||!(item.handleV>0&&item.handleV<1))throw Error('Expected shield rear handle landmark');
   const body=measure(n,1),glove=measure(hand,1);
   const handle=body.high[1]-item.handleV*(body.high[1]-body.low[1]);
   const gap=Math.max(0,n.at[1]-glove.low[1])+8;
   const before=n.offset.slice();
   n.offset=[0,-handle,gap-body.low[2]];
   hand.binding={kind:item.kind};
   bindings.push({...item,before,offset:n.offset,gap,forearm:arm.id,span:body.high.map((v,i)=>v-body.low[i])});
  }else throw Error('Unknown equipment kind');
 }
 // Pick one grip for the entire take, including transitions and idle sway.
 // Increasing the station by d moves every point by -d along the pole.
 for(const fit of bindings.filter(b=>b.kind==='polearm')){
  const tool=get(fit.mount);
  const {stances,attacks}=actor.performanceRig;
  const perf=createPerformance({...actor,rig:out});
  const shaft=measure(tool,2);
  let lo=Math.max(fit.before-fit.maxShift,shaft.low[2]+100);
  let hi=Math.min(fit.before+fit.maxShift,shaft.high[2]-100);
  for(const action of [...Object.keys(stances),...Object.keys(attacks)]){
   const duration=attacks[action]?.keys.at(-1)[0]??5;
   if(!Number.isFinite(duration)||duration<=0||duration>60)throw Error('Invalid motion duration');
   for(let i=0;i<=Math.ceil(60*duration);i++){
    const pose=perf.sample(action,Math.min(duration,i/60))[tool.id];
    const slope=pose.rotation[5];
    const lowest=pose.pivot[1]+Math.min(slope*fit.butt,slope*fit.point);
    if(Math.abs(slope)<1e-6){
     if(lowest<fit.clearance)throw Error('Raise the polearm hand');
    }else{
     const bound=fit.grip+(lowest-fit.clearance)/slope;
     if(slope>0)hi=Math.min(hi,bound);
     else lo=Math.max(lo,bound);
    }
   }
  }
  if(lo>hi)throw Error('No common grip clears the floor');
  fit.grip=Math.max(lo,Math.min(hi,fit.grip));
  tool.at[2]=-fit.grip;
  fit.floorLimit=hi;
 }
 return {rig:out,bindings};
}
