// Layered garment fringe, in Sand millimetres. Bake before playback so
// arbitrary scrubbing and offline rendering use identical contact results.
import {createPerformance} from './performance.js';
import {garmentLaw} from './garment.js';
const rad=Math.PI/180;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
const up=[0,1,0];
export function bakeFringe(actor,{gap=3,thickness=15,stagger=32,rise=55,seat=6,material,rigidity,wind=[0,0,0]}={}){
 const {rig,performanceRig}=actor;
 const law=garmentLaw(material??'leather',rigidity);
 const links=material&&law.rigidity<1?3:1;
 if(!Array.isArray(wind)||wind.length!==3||!wind.every(Number.isFinite))throw Error('Expected air velocity in m/s');
 const tabs=rig.filter(n=>n.hem).sort((a,b)=>a.rotate[1]-b.rotate[1]);
 const N=tabs.length,hz=60;
 if(N<4||N%2||new Set(tabs.map(n=>n.parentId)).size!==1||
    ![gap,thickness,stagger,rise,seat].every(Number.isFinite)||gap<0||thickness<=0||stagger<0)
  throw Error('Expected one even ring of leather tabs and valid Mugen dimensions');
 const player=createPerformance(actor);
 const legs=rig.filter(n=>n.role==='shin');
 const ring=tabs.map((n,i)=>{
  const yaw=n.rotate[1]*rad,out=[Math.sin(yaw),0,Math.cos(yaw)],side=[out[2],0,-out[0]];
  const tier=i%2?1:-1;
  const delta=add(out.map(x=>x*(seat+tier*(thickness+gap+10)/2)),up,rise+tier*stagger/2);
  return {id:n.id,delta,p:add(n.at,delta),out,side,w:n.hem.width/2,len:-2*n.offset[1],
   rest:-n.rotate[0]*rad,clearance:n.hem.clearance};
 });
 const clips={};
 for(const name of [...Object.keys(performanceRig.stances),...Object.keys(performanceRig.attacks)]){
  const count=Math.round((performanceRig.attacks[name]?.keys.at(-1)[0]??5)*hz);
  if(!Number.isInteger(count)||count<1||count>3600)throw Error('Invalid fringe clip duration');
  const poses=Array.from({length:count+1},(_,i)=>{
   const m=player.sample(name,i/hz),base=m[tabs[0].parentId];
   const local=v=>[0,1,2].map(j=>dot(sub(v,base.pivot),[0,3,6].map(k=>base.rotation[k+j])));
   return {base,legs:legs.map(n=>[local(m[n.parentId].pivot),local(m[n.id].pivot)])};
  });
  const rows=poses.map(()=>[]);
  // Wind is a world-space velocity, ramped smoothly within the drill.
  const air=j=>performanceRig.attacks[name]?Math.sin(Math.PI*Math.max(0,Math.min(1,(j/hz-1)/2.5)))**2:0;
  const loop=poses[0].legs.flat(2).every((v,i)=>Math.abs(v-poses[count].legs.flat(2)[i])<.001);
  // The inner tier resolves against both thighs. The outer tier then
  // clears the actual moving edges of its two neighbours.
  for(const start of [0,1])for(let i=start;i<N;i+=2){
   const t=ring[i];
   const limits=poses.map(({legs},j)=>{
    let angle=t.rest*.62;
    for(const [hip,knee] of legs)for(const [u,r] of t.clearance){
     const v=sub(add(hip,sub(knee,hip),u),t.p);
     const side=Math.max(0,Math.abs(dot(v,t.side))-t.w);
     if(side>=r+gap)continue;
     const down=-v[1],out=dot(v,t.out),d=Math.hypot(down,out);
     const radius=Math.sqrt((r+gap)**2-side**2)+thickness/2;
     if(down<=0||d>t.len+radius)continue;
     angle=Math.max(angle,Math.atan2(out,down)+Math.asin(Math.min(1,radius/d)));
    }
    if(start)for(const k of [(i+N-1)%N,(i+1)%N]){
     const q=ring[k],b=rows[j][k]*rad;
     const edge=add(q.out.map(x=>x*Math.sin(b)),up,-Math.cos(b));
     const normal=add(q.out.map(x=>x*Math.cos(b)),up,Math.sin(b));
     // Once the inner tab leaves the width of the outer tab, its
     // free tail can hang independently. Bound the shared interval.
     const lateral=dot(sub(q.p,t.p),t.side),drift=dot(edge,t.side)*Math.sign(lateral);
     const overlap=t.w+q.w*Math.abs(dot(q.side,t.side))+thickness/2*Math.abs(dot(normal,t.side))+gap-Math.abs(lateral);
     if(drift>=0&&overlap<0)continue;
     const length=drift>0?Math.min(q.len,overlap/drift):q.len;
     const clears=a=>{
      const z=add(t.out.map(x=>x*Math.cos(a)),up,Math.sin(a));
      return dot(sub(t.p,q.p),z)>=thickness/2+gap+q.w*Math.abs(dot(q.side,z))+
       length*Math.max(0,dot(edge,z))+thickness/2*Math.abs(dot(normal,z));
     };
     if(!clears(angle)){
      let lo=angle,hi=Math.max(lo,b)+.04;
      if(!clears(hi))throw Error('Insufficient Mugen tier spacing at '+t.id);
      for(let h=0;h<12;h++){const mid=(lo+hi)/2;if(clears(mid))hi=mid;else lo=mid}
      angle=hi;
     }
    }
    return angle;
   });
   // Damped pendulum with a leather return spring and a unilateral stop.
   // Ease into approaching contacts to avoid a single-frame kick.
   let a=Math.max(limits[0],t.rest*.78),speed=0;
   // Warm up looping clips and anticipate the first contact across the seam.
   for(let tick=loop?-count:0;tick<=count;tick++){
    const j=tick<0?tick+count:tick;
    const base=poses[j].base,world=player.vec(base.rotation,t.out);
    const acc=j&&j<count?dot(add(sub(poses[j+1].base.pivot,base.pivot),sub(poses[j-1].base.pivot,base.pivot)),world)*hz*hz:0;
    const gravity=-(law.gravity*9810*Math.sin(a+Math.asin(world[1]))+acc*Math.cos(a))*1.5/t.len;
    const drag=law.sail*(air(j)*dot(wind,world)*1500/t.len-speed);
    speed+=(gravity+law.stiffness*(t.rest-a)-law.damping*speed+drag)/hz;
    let stop=limits[j];
    for(let k=1;k<8&&(loop||j+k<=count);k++)
     stop=Math.max(stop,limits[loop?(j+k)%count:j+k]-.003*k*k);
    a+=speed/hz;
    if(a<stop){a=stop;speed=Math.max(0,speed)}
    if(!Number.isFinite(a)||a>Math.PI/2)throw Error('Invalid leather angle at '+[t.id,a,name,j,limits[j],stop]);
    if(tick>=0)rows[j][i]=loop&&j===count?rows[0][i]:Math.round(a/rad*1e4)/1e4;
   }
  }
  if(links>1)bendTails({rows,poses,ring,law,air,wind,hz,count,player,loop,thickness});
  clips[name]=rows;
 }
 return {hz,clips,law,links,count:N,mounts:Object.fromEntries(ring.map(({id,delta},index)=>[id,{index,delta}]))};
}

// Solve relative bends under a moving belt. The original root fit is a
// feasible straight chain. Back off bends that enter another tab or thigh.
function bendTails({rows,poses,ring,law,air,wind,hz,count,player,loop,thickness}){
 const N=ring.length,half=thickness/2;
 function panel(t,p,a){
  const along=add(t.out.map(x=>x*Math.sin(a)),up,-Math.cos(a));
  const z=add(t.out.map(x=>x*Math.cos(a)),up,Math.sin(a));
  return {radius:Math.hypot(t.w,t.len/6,half),p:add(p,along,t.len/6),end:add(p,along,t.len/3),axis:[t.side,along,z],extent:[t.w,t.len/6,half]};
 }
 const radius=(b,v)=>b.extent.reduce((s,x,j)=>s+x*Math.abs(dot(b.axis[j],v)),0);
 function clash(a,b){
  const d=sub(a.p,b.p);
  if(dot(d,d)>(a.radius+b.radius+.25)**2)return false;
  for(const box of [a,b])for(const v of box.axis)
   if(Math.abs(dot(d,v))>radius(a,v)+radius(b,v)+.25)return false;
  return true;
 }
 const state=ring.map(()=>[{a:0,v:0},{a:0,v:0}]);
 for(let tick=loop?-count:0;tick<=count;tick++){
  const j=tick<0?tick+count:tick,pose=poses[j];
  if(loop&&j===count){rows[j]=rows[0].slice();continue}
  const chain=ring.map((t,i)=>{
   const a=rows[j][i]*rad,root=panel(t,t.p,a),mid=panel(t,root.end,a);
   return [root,mid,panel(t,mid.end,a)];
  });
  for(let i=0;i<N;i++){
   const t=ring[i],a=rows[j][i]*rad,world=player.vec(pose.base.rotation,t.out);
   const spheres=pose.legs.flatMap(([hip,knee])=>t.clearance.map(([u,r])=>[add(hip,sub(knee,hip),u),r]));
   const touches=b=>spheres.some(([c,r])=>{
    const v=sub(c,b.p);
    return b.axis.reduce((s,x,k)=>s+Math.max(0,Math.abs(dot(x,v))-b.extent[k])**2,0)<(r+.25)**2;
   });
   const neighbours=chain.filter((_,k)=>i!==k).flat();
   const speed=j?dot(sub(pose.base.pivot,poses[j-1].base.pivot),world)*hz/1000:0;
   const draft=air(j)*dot(wind,world)-speed;
   let angle=a;
   const bends=state[i].map(x=>{
    const g=-9.81*law.gravity*Math.sin(angle+x.a+Math.asin(world[1]));
    x.v+=((g+law.sail*draft*Math.cos(angle+x.a))*3000/t.len-law.stiffness*x.a-(law.damping+law.sail)*x.v)/hz;
    const b=Math.max(-.57,-.22-angle,Math.min(.57,x.a+x.v/hz));
    angle+=b;return b;
   });
   const tryBend=f=>{
    const b=panel(t,chain[i][0].end,a+bends[0]*f);
    const c=panel(t,b.end,a+(bends[0]+bends[1])*f);
    if([b,c].some(q=>touches(q)||neighbours.some(n=>clash(q,n))))return false;
    chain[i][1]=b;chain[i][2]=c;return true;
   };
   let f=1;
   if(!tryBend(1)){
    f=0;let hi=1;
    for(let h=0;h<7;h++){const m=(f+hi)/2;if(tryBend(m))f=m;else hi=m}
   }
   state[i].forEach((x,k)=>{
    x.a=bends[k]*f;
    if(f<1||Math.abs(x.a)>=.57)x.v=0;
    if(tick>=0)rows[j][i+(k+1)*N]=Math.round(x.a/rad*1e4)/1e4;
   });
  }
 }

 // Ease into tight clearances by anticipating the allowed bend magnitude.
 for(let i=0;i<N;i++){
  const size=rows.map(row=>Math.max(Math.abs(row[N+i]),Math.abs(row[2*N+i])));
  for(let j=0;j<=count;j++){
   let cap=size[j];
   for(let k=-10;k<=10;k++){
    const f=loop?(j+k+count)%count:j+k;
    if(f>=0&&f<=count)cap=Math.min(cap,size[f]+Math.abs(k)*2.5);
   }
   if(cap<size[j])for(const col of [N+i,2*N+i])rows[j][col]=Math.round(rows[j][col]*cap/size[j]*1e4)/1e4;
  }
 }
}
