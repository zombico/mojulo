import {shoulderRhythm} from '../polygonizer/shoulder-rhythm.js';
// Self-contained so the standalone viewer can embed this same sampler.
// Each actor owns its own fixed-step weapon history.
export function createPerformance({rig,upperBinding,lowerBinding,fringe,origin=[0,0,0],center=[0,0,0],motion,performanceRig={stances:{},attacks:{}}},rhythm=shoulderRhythm){
const dragIndex=rig.findIndex(n=>n.drag);
// Approximate collision spheres on semantic carriers, in local millimetres.
// Override by setting contactSpheres to [height,radius] pairs on a mount.
const proxies=dragIndex<0?[]:rig.flatMap(n=>{
 const defaults={pelvis:[[0,267]],torso:[[230,300],[439,327]],head:[[167,187]],
  thigh:[[-300,125]],shin:[[-120,108]]};
 return (n.contactSpheres??defaults[n.role]??[]).map(([h,r])=>[n.id,h,r]);
});
const rad=Math.PI/180;
const mul=(a,b)=>a.map((_,i)=>[0,1,2].reduce((v,k)=>v+a[i-i%3+k]*b[k*3+i%3],0));
const vec=(a,v)=>[0,3,6].map(i=>a[i]*v[0]+a[i+1]*v[1]+a[i+2]*v[2]);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
function rot(x=0,y=0,z=0){
 const [a,b,c]=[x,y,z].map(v=>Math.cos(v*rad)),[d,e,f]=[x,y,z].map(v=>Math.sin(v*rad));
 return mul(mul([c,-f,0,f,c,0,0,0,1],[b,0,e,0,1,0,-e,0,b]),[1,0,0,0,a,-d,0,d,a]);
}
// Same Verlet gravity, ground damping and distance constraints as flail-drag.js.
// Fixed ticks make a scrubbed inspection repeatable, even after a camera change.
let track;
function chainAt(time,action,spread){
 const {links:n,slack,radius}=rig[dragIndex].drag;
 const tick=60,settle=36,frame=settle+Math.round(time*tick),key=action+'/'+spread;
 const tip=t=>pose(t,action,spread,0,0,true);
 if(track?.key!==key){
  const p=tip(0),len=Math.max(300,p[1]-radius)*slack/n;
  const pts=[p];
  for(let i=1;i<=n;i++){
   const a=pts[i-1],dy=Math.min(len,Math.max(0,a[1]-radius)),run=Math.sqrt(len*len-dy*dy);
   pts.push(add(a,[run*.42,-dy,-run*.9075]));
  }
  track={key,len,frames:[pts],prev:pts.map(p=>p.slice())};
 }
 const {frames,len,prev}=track;
 while(frames.length<=frame){
  const pts=frames.at(-1).map(p=>p.slice());
  const now=Math.max(0,frames.length-settle)/tick;
  const strike=Object.hasOwn(performanceRig.attacks,action);
  const guards=[];
  pts[0]=pose(now,action,spread,0,0,true,null,strike?guards:null);
  const braking=strike&&now>2.48?Math.max(.905,1-(now-2.48)*.48):1;
  for(let i=1;i<=n;i++){
   const p=pts[i],q=prev[i],k=p[1]<=(i===n?radius:22)+2?.82:.995;
   for(let j=0;j<3;j++){
    const v=(p[j]-q[j])*(j===1?.995:k)*braking;
    q[j]=p[j];p[j]+=v-(j===1?9800/tick**2:0);
   }
   if(frames.length>settle&&action==="March"&&p[1]<=radius+2)p[2]-=1.8;
  }
  for(let it=0;it<(strike?48:24);it++){
   for(let i=0;i<n;i++){
    const a=pts[i],b=pts[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;
    const w=i===0?0:i===n-1?.84:.5;
    for(let j=0;j<3;j++){
     const delta=(b[j]-a[j])*(1-len/d);
     a[j]+=w*delta;b[j]-=(1-w)*delta;
    }
   }
   if(strike&&it%3===2)for(let i=1;i<=n;i++){
    const p=pts[i];
    for(const [c,r] of guards){
     const dx=p[0]-c[0],dy=p[1]-c[1],dz=p[2]-c[2],limit=r+(i===n?radius:18);
     const d2=dx*dx+dy*dy+dz*dz;
     if(d2>=limit*limit)continue;
     const push=limit/Math.sqrt(d2||1)-1;
     p[0]+=dx*push;p[1]+=dy*push;p[2]+=dz*push;
    }
   }
   for(let i=1;i<=n;i++)pts[i][1]=Math.max(pts[i][1],i===n?radius:22);
  }
  frames.push(pts);
 }
 // A deterministic sample of the last third of a second of scraping.
 const sparks=[];
 for(let h=0;h<rig[dragIndex].drag.sparks;h++){
  const age=(h*7+frame)%20,j=frame-age;
  if(j<=settle)continue;
  const a=frames[j-1][n],b=frames[j][n],dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);
  if(b[1]>radius+3 || (d*tick<300 && (a[1]-b[1])*tick<2500))continue;
  const t=age/tick,angle=j*2.39996,up=1400+1100*(1+Math.sin(j*3.17));
  const x=1100*Math.cos(angle)-900*dx/(d||1),z=1100*Math.sin(angle)-900*dz/(d||1);
  const y=14+up*t-4900*t*t;
  if(y>0)sparks.push({p:[b[0]+x*t,y,b[2]+z*t],r:rot(0,-Math.atan2(z,x)/rad,Math.atan2(up-9800*t,Math.hypot(x,z))/rad)});
 }
 return {pts:frames[frame],sparks};
}
function hang(rows,{pts,sparks},view){
 const n=pts.length-1;
 for(let j=0;j<rig[dragIndex].drag.sparks;j++){
  const dot=sparks[j],t=dot?vec(view,dot.p.map((v,k)=>v-center[k])):[50000,50000,0];
  rows[dragIndex+n+2+j]={t,anchor:t,m:dot?mul(view,dot.r):view};
 }
 for(let i=0;i<=n;i++){
  const a=pts[i],b=pts[i+1]||a;
  const t=vec(view,a.map((v,j)=>(v+b[j])/2-center[j]));
  const d=b.map((v,j)=>v-a[j]),l=Math.hypot(...d)||1;
  const [x,y,z]=d;
  const m=i===n?rot(0,a[2]*.12,a[0]*.12):mul(rot(0,-Math.atan2(z,x)/rad),rot(i%2*90,0,Math.asin(Math.min(1,Math.max(-1,y/l)))/rad));
  if(i<n)for(const j of [0,3,6])m[j]*=(l+14)/68;
  rows[dragIndex+1+i]={m:mul(view,m),t,anchor:t};
 }
}
// Action keys sit in the source recipe. All poses use the same grounded leg solver.
function performancePose(action,time){
 const {stances,attacks}=performanceRig;
 if(Object.hasOwn(stances,action))return stances[action];
 if(!Object.hasOwn(attacks,action))return null;
 const keys=attacks[action].keys;
 const index=keys.findIndex(([at])=>at>=time);
 if(index<=0)return keys[index===0?0:keys.length-1][1];
 const [t0,a]=keys[index-1],[t1,b]=keys[index];
 const x=(time-t0)/(t1-t0),f=x*x*(3-2*x);
 const lerp=(a,b)=>a+(b-a)*f;
 return Object.fromEntries(Object.entries(a).map(([k,v])=>[k,Array.isArray(v)?v.map((n,j)=>lerp(n,b[k][j])):lerp(v,b[k])]));
}
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const times=(a,k)=>a.map(x=>x*k);
const normalize=a=>times(a,1/(Math.hypot(...a)||1));
const perpendicular=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
// Two-link IK. Each leg bends towards its toe, independently of pelvis yaw.
function plantLeg(hip,ankle,u,l,turn){
 const delta=minus(ankle,hip),d=Math.hypot(...delta),axis=normalize(delta);
 const side=normalize(perpendicular(vec(rot(0,turn),[0,0,1]),axis));
 const along=(u*u-l*l+d*d)/(2*d),forward=perpendicular(axis,side);
 const knee=add(add(hip,times(axis,along)),times(forward,Math.sqrt(Math.max(0,u*u-along*along))));
 function frame(a,b){
  const y=normalize(minus(a,b)),z=perpendicular(side,y);
  return [0,1,2].flatMap(i=>[side[i],y[i],z[i]]);
 }
 return [frame(hip,knee),frame(knee,ankle)];
}
function gesture(d,s,stance,wave,phase,manual){
 const {index:i,link:j,weight:w}=d;
 const pulse=.5-.5*Math.cos(phase+(i-2)*.34);
 const open=[-10,-16,-22,-30,-39],closed=[21,58,49,41,32];
 const pressure=(d.held??(s>0))?(i===0?1.5:1)*wave:manual!==null?open[i]+manual*(closed[i]-open[i]):stance?stance.curl[i]+stance.pulse[i]*pulse:(2+i)*wave;
 const curl=pressure*w;
 if(!i)return rot(j?curl:-curl,0,0);
 return rot(0,j?0:s*(2.5-i)*Math.max(0,-pressure)*.26,-s*curl);
}
// Swing a rigid leather tab about its top seam. Project thigh cross sections
// into its hinge plane and take the outermost tangent, keeping the waist fixed.
function liftHem(parent,p,rotate,offset,hem,frames,spread){
 const hinge=mul(parent.r,rot(0,rotate[1],0));
 const project=(v,j)=>v[0]*hinge[j]+v[1]*hinge[3+j]+v[2]*hinge[6+j];
 const rest=-rotate[0]*rad;
 let angle=rest;
 for(const {id,parentId,role} of rig){
  if(role!=='shin'||!frames[id]||!frames[parentId])continue;
  const hip=frames[parentId].p,leg=minus(frames[id].p,hip);
  for(const [fraction,radius] of hem.clearance){
   const v=minus(add(hip,times(leg,fraction)),p);
   const side=Math.max(0,Math.abs(project(v,0))-hem.width*.35);
   if(side>=radius)continue;
   const down=-project(v,1),out=project(v,2),d=Math.hypot(down,out);
   const r=Math.sqrt(radius*radius-side*side);
   if(down<=0||d>r-2*offset[1])continue;
   angle=Math.max(angle,Math.atan2(out,down)+Math.asin(Math.min(1,r/d)));
  }
 }
 return mul(hinge,rot(-(rest+(Math.min(angle,40*rad)-rest)*(1-spread))/rad));
}
// The paired arm sockets define the clavicle line. Sand has no scapular
// triangle, so use Vajra's collarbone branch. Keep the arm's own direction.
const arms=rig.filter(n=>n.role==='upperArm'&&n.s);
function sockets(st,wave,walk,salute,lift){
 const sockets=new Map();
 if(motion!=='biped')return sockets;
 for(const arm of arms){
  const {s,at,parentId}=arm,other=arms.find(n=>n.s===-s&&n.parentId===parentId);
  if(!other)continue;
  const saluteLift=salute&&s===-1?lift:0;
  const a=st?add(st[s>0?'armL':'armR'],[2*wave,0,0]):
   add(arm.rotate??[0,0,0],[(walk?24*s*wave:3*wave)-36*saluteLift,0,s*(11+saluteLift*24)]);
  const armR=rot(...a),down=vec(armR,[0,-1,0]);
  const raise=Math.acos(Math.max(-1,Math.min(1,-down[1])))/rad;
  const {clavicle,inner}=rhythm(raise);
  const c=times(minus(at,other.at),inner),axis=normalize(perpendicular(c,[0,1,0]));
  if(!Math.hypot(...axis))continue;
  const delta=add(times(c,Math.cos(clavicle*rad)-1),times(perpendicular(axis,c),Math.sin(clavicle*rad)));
  // Float the rigid bell in the arm's swing plane. Exclude axial twist.
  const swing=perpendicular([0,-1,0],down);
  // Use one axis-angle rotation, avoiding a pitch/roll flip at shoulder height.
  const [x,y,z]=Math.hypot(...swing)<1e-7?[0,0,s]:normalize(swing);
  const angle=.42*raise*rad,co=Math.cos(angle),si=Math.sin(angle),u=1-co;
  const cap=[co+x*x*u,x*y*u-z*si,x*z*u+y*si,
             y*x*u+z*si,co+y*y*u,y*z*u-x*si,
             z*x*u-y*si,z*y*u+x*si,co+z*z*u];
  sockets.set(arm,{armR,delta,cap});
 }
 return sockets;
}
function pose(time,action,spread,yaw,tilt=0,tipOnly=false,manual=null,guards=null){
 const frames=Object.create(null),view=rot(tilt,yaw);
 const walk=action==='March', salute=action==='Salute';
 const phase=time*Math.PI*2/(walk?1.65:5);
 const wave=Math.sin(phase),lift=(.5-.5*Math.cos(phase))**1.65;
 const st=performancePose(action,time);
 const steps=lowerBinding?.clips[action];
 const t=steps?Math.max(0,Math.min(time*lowerBinding.hz,steps.length-1)):0,j=Math.floor(t);
 const lower=steps&&steps[j].map((v,n)=>v+((steps[j+1]?.[n]??v)-v)*(t-j));
 const root=lower?lower.slice(0,3):st?[st.shift+6*wave,st.height+5*wave,-st.shift*.45]:origin;
 const track=upperBinding?.clips[action];
 const tick=track?Math.max(0,Math.min(time*upperBinding.hz,track.length-1)):0;
 const i=Math.floor(tick);
 // Upper clips use the authored heading, independent of pelvic counterrotation.
 const chestBase=lower?{p:root,r:rot(0,st.turn,0)}:null;
 const legs={},shoulders=track?null:sockets(st,wave,walk,salute,lift);
 const result=rig.map(({role,id,parentId,s,at,offset,apart,rotate=[0,0,0]},resultIndex)=>{
  const parent=frames[parentId]||{r:rot(),p:root};
  const stride=s*wave,raise=salute&&s===-1?lift:0;
  const bend=walk?5+31*Math.max(0,s*Math.cos(phase)):0;
  const angles={
   pelvis:[0,walk?4*wave:0,0],
   drape:[-6-(walk?9+5*Math.cos(2*phase):2*wave),0,0],
   torso:[walk?4:wave,walk?-10*wave:5*wave,0],
   head:[salute?14*lift:3*wave,walk?6*wave:25*wave,2*wave],
   jaw:[(walk?2:13)*lift,0,0],
   shoulder:[0,0,s*(7+raise*16)],
   upperArm:[(walk?24*stride:3*wave)-36*raise,0,s*(11+raise*24)],
   forearm:[-10-68*raise-(walk?9:0),0,-s*(6+raise*49)],
   hand:[0,0,-s*raise*18],
   thigh:[walk?-23*stride-6:-2,0,s*(walk?3:6)],
   knee:[bend*.5,0,0],shin:[bend,0,0],foot:[walk?23*stride+6-bend:2,s*10,-s*(walk?3:6)]
  };
  let r=mul(parent.r,rot(...add(rotate,motion==="biped"&&Object.hasOwn(angles,role)?angles[role]:[0,0,0])));
  const node=rig[resultIndex];
  let p=add(parent.p,vec(parent.r,add(at,apart.map(v=>v*spread))));
  if(node.digit)r=mul(parent.r,gesture(node.digit,s,st,wave,phase,manual));
  if(st){
   const k=s===1?'L':'R',turn=s>0?23:-9;
   const anglesByRole={pelvis:[0,st.turn,0],torso:add(st.torso,[wave,0,0]),head:add(st.head,[0,3*wave,0]),
    upperArm:add(st['arm'+k]??rotate,[2*wave,0,0]),forearm:st['elbow'+k],hand:s<0?st.palm:(st.grip??rotate),
    shoulder:[0,0,(st['arm'+k]?.[2]??0)*.42]};
   if(Object.hasOwn(anglesByRole,role))r=mul(parent.r,rot(...anglesByRole[role]));
   if(lower&&role==='pelvis')r=rot(lower[4],lower[3],0);
   else if(lower&&['thigh','shin','foot'].includes(role)){
    const start=s===1?5:14;
    const hip=lower.slice(start,start+3),knee=lower.slice(start+3,start+6),ankle=lower.slice(start+6,start+9);
    const boot=rot(0,lowerBinding.turn[k],0);
    p=role==='thigh'?hip:role==='shin'?knee:ankle;
    if(role==='foot')r=boot;
    else{
     const side=normalize(perpendicular(vec(boot,[0,0,1]),minus(ankle,hip)));
     const y=normalize(minus(p,role==='thigh'?knee:ankle)),z=normalize(perpendicular(side,y));
     const x=perpendicular(y,z);
     r=[0,1,2].flatMap(n=>[x[n],y[n],z[n]]);
    }
   }else if(role==='thigh'){
    const calf=rig.find(n=>n.parentId===id&&n.role==='shin'),foot=rig.find(n=>n.parentId===calf.id&&n.role==='foot');
    legs[k]=plantLeg(p,[s*st.width,foot.sole,-s*st.lead],-calf.at[1],-foot.at[1],turn);
    r=legs[k][0];
   }
   else if(role==='shin')r=legs[k][1];
   else if(role==='foot')r=rot(0,turn,0);
  }else if(node.plant)r=rot(walk?Math.max(0,bend-15)*.65:0,s*11,0);
  if(track?.[i][id]){
   const row=track[i][id],next=track[i+1]?.[id]??row,base=chestBase??frames[upperBinding.root];
   const m=row.map((x,j)=>x+(next[j]-x)*(tick-i));
   // Restore an orthonormal frame between samples. Preserve the long axis.
   const y=normalize([m[4],m[7],m[10]]),z=normalize(perpendicular([m[3],m[6],m[9]],y));
   const x=perpendicular(y,z);
   r=mul(base.r,[0,1,2].flatMap(j=>[x[j],y[j],z[j]]));
   p=add(base.p,vec(base.r,add(m.slice(0,3),times(apart,spread))));
   if(role==='forearm')p=add(parent.p,vec(parent.r,at));
  }else if(!track&&(role==='upperArm'||role==='shoulder')){
   const socket=shoulders.get(role==='upperArm'?node:arms.find(n=>n.s===s&&n.parentId===parentId));
   if(socket){
    p=add(p,vec(parent.r,socket.delta));
    r=mul(parent.r,role==='upperArm'?socket.armR:socket.cap);
   }
  }
  // Solve the wrist before its children so glove, fingers and equipment agree.
  if(node.binding?.kind==='shield'){
   // The forearm supports the shield normal. Project gravity onto its plane.
   const forward=vec(parent.r,[0,-1,0]);
   const across=perpendicular([0,1,0],forward);
   if(Math.hypot(...across)>.05){
    const x=normalize(across),up=perpendicular(forward,x);
    r=[0,1,2].flatMap(i=>[x[i],-forward[i],up[i]]);
   }
  }
  if(node.binding?.kind==='polearm'&&st&&Object.hasOwn(performanceRig.attacks,action)){
   // Two time samples approximate wrist follow-through without playback state.
   const lag=node.binding.lag,key=s<0?'palm':'grip';
   const a=performancePose(action,Math.max(0,time-lag))[key];
   const b=performancePose(action,Math.max(0,time-2*lag))[key];
   if(a&&b)r=mul(parent.r,rot(...a.map((v,i)=>.65*v+.35*b[i])));
  }
  const band=fringe?.mounts[id],clip=fringe?.clips[action];
  if(node.bend&&clip){
   const {root,j:link}=node.bend;
   const u=Math.min(clip.length-1,Math.max(0,time*fringe.hz)),f=Math.floor(u);
   const index=fringe.mounts[root].index+link*fringe.count;
   const a=clip[f][index],b=clip[f+1]?.[index]??a;
   r=mul(parent.r,rot(-(a+(b-a)*(u-f))*(1-spread),0,0));
  }else if(band&&clip){
   const u=Math.min(clip.length-1,Math.max(0,time*fringe.hz)),f=Math.floor(u);
   const a=clip[f][band.index],b=clip[f+1]?.[band.index]??a;
   p=add(p,vec(parent.r,times(band.delta,1-spread)));
   r=mul(parent.r,rot(rotate[0]*spread-(a+(b-a)*(u-f))*(1-spread),rotate[1],0));
  }else if(node.hem?.clearance)r=liftHem(parent,p,rotate,offset,node.hem,frames,spread);
  frames[id]={p,r};
  const centre=add(p,vec(r,offset)),anchor=vec(view,add(p,center.map(x=>-x)));
  const m=mul(view,r);
  if(s===-1)for(const k of [0,3,6])m[k]*=-1;
  return {centre,m,t:vec(view,add(centre,center.map(x=>-x))),anchor};
 });
 // Raise or lower the entire chain until the lowest marked sole touches the floor.
 const floors=result.flatMap((v,i)=>rig[i].sole==null?[]:[v.centre[1]-rig[i].sole-(rig[i].plant?Math.max(0,-frames[rig[i].id].r[5]*184):0)]);
 const base=motion==='biped'&&floors.length?Math.min(...floors):0;
 const correction=vec(view,[0,-base*(1-spread),0]);
 if(tipOnly){
  // Coarse body clearances for the preview chain only. They never deal damage.
  if(guards){
   for(const [id,h,r] of proxies){
    const joint=frames[id];
    guards.push([add(add(joint.p,vec(joint.r,[0,h,0])),[0,-base*(1-spread),0]),r]);
   }
  }
  const node=rig[dragIndex],f=frames[node.id];
  return add(add(f.p,vec(f.r,node.drag.eye)),[0,-base*(1-spread),0]);
 }
 const rows=result.map(({m,t,anchor})=>({m,t:add(t,correction),anchor:add(anchor,correction)}));
 if(track){
  const a=track[i].$landmarks,b=track[i+1]?.$landmarks??a;
  const pelvis=chestBase??frames[upperBinding.root];
  rows.landmarks=Object.fromEntries(Object.entries(a).map(([key,v])=>{
   const q=v.map((x,j)=>x+(b[key][j]-x)*(tick-i));
   return [key,add(correction,vec(view,minus(add(pelvis.p,vec(pelvis.r,q)),center)))];
  }));
 }
 if(fringe?.lateral){
  for(let j=0;j<rig.length;j++){
   const id=rig[j].windRoot,track=id&&fringe.lateral[id]?.[action];
   if(!track)continue;
   const tick=Math.max(0,Math.min(track.length-1,time*fringe.hz)),f=Math.floor(tick);
   rows[j].wind=track[f].map((a,k)=>a+((track[f+1]?.[k]??a)-a)*(tick-f));
  }
 }
 if(dragIndex>=0)hang(rows,chainAt(time,action,spread),view);
 return rows;
}


// Unprojected transforms in millimetres, including ground correction.
function sample(action,time){
 const rows=pose(time,action,0,0);
 return Object.fromEntries(rows.map(({anchor,t,m},i)=>[rig[i].id,{
  pivot:add(anchor,center),position:add(t,center),rotation:m
 }]));
}
return {sample,pose,performancePose,chainAt:dragIndex<0?null:chainAt,rad,mul,vec,add,minus,rot};
}
