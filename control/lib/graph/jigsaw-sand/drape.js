// Convert a broad Y-down packed garment into three shared-axis panels.
// Top panel stays pinned. Rest-space translations preserve all original folds.
import {materialParams,MATERIALS} from '../polygonizer/cloth-law.js';
import {createPerformance} from './performance.js';
export function drapeSheets(payload,sheets){
 const {performanceRig}=payload,hz=60;
 if(payload.fringe||!Array.isArray(sheets)||!sheets.length)throw Error('Expected standalone drape sheets');
 const player=createPerformance(payload),mounts={},clips={},lateral={},count=sheets.length;
 const laws=sheets.map(({id,material,length,center,side,air,crosswind},indexOfSheet)=>{
  const index=payload.rig.findIndex(n=>n.id===id);
  const n=payload.rig[index];
  if(!n||n.role||n.s||n.rotate?.some(Boolean)||!Object.hasOwn(MATERIALS,material)||![-1,1].includes(side)||
   !Array.isArray(center)||![length,air,...center].every(Number.isFinite)||length<=0||center.length!==3||center[0]!==0||
   payload.rig.some(x=>x.parentId===id)||Object.hasOwn(mounts,id))throw Error('Invalid sheet '+id);
  if(crosswind!==undefined){
   if(!Number.isFinite(crosswind)||side!==-1)throw Error('Crosswind requires a rear drape and a finite air cue');
   lateral[id]={};
  }
  const bytes=Buffer.from(payload.assets[n.part],'base64'),bins=[[],[],[]];
  for(let k=0;k<bytes.length;k+=16){
   const g=bytes.subarray(k,k+16);
   for(const j of [1,2])g.writeInt16LE(g.readInt16LE(2*j)-Math.round(32*center[j]),2*j);
   const u=.5-g.readInt16LE(2)/(32*length);
   bins[Math.max(0,Math.min(2,Math.floor(3*u)))].push(g);
  }
  const step=length/3;
  const pieces=bins.map((list,j)=>{
   const part=id+'_drape'+j;
   if(!list.length||Object.hasOwn(payload.assets,part)||payload.rig.some(n=>n.id===part))throw Error('Invalid sheet division '+part);
   payload.assets[part]=Buffer.concat(list).toString('base64');
   return {...n,part,id:j?part:id,parentId:j?(j===1?id:id+'_drape1'):n.parentId,
    at:j?[0,-step,0]:n.at.map((x,k)=>x+n.offset[k]+center[k]+(k===1?length/2:0)),
    offset:[0,-length/2+j*step,0],apart:j?[0,0,0]:n.apart,
    windRoot:lateral[id]?id:undefined,curve:[j,length,1/6],bend:j?{root:id,j}:undefined};
  });
  payload.rig.splice(index,1,...pieces);
  if(!payload.rig.some(x=>x.part===n.part))delete payload.assets[n.part];
  mounts[id]={index:indexOfSheet,delta:[0,0,0]};
  return {...materialParams(material),length,side,air,id,crosswind};
 });
 for(const name of [...Object.keys(performanceRig.stances),...Object.keys(performanceRig.attacks)]){
  const dur=performanceRig.attacks[name]?.keys.at(-1)[0]??5,N=Math.round(dur*hz);
  if(!(N>0&&N<=3600))throw Error('Invalid sheet duration');
  const rows=Array.from({length:N+1},()=>new Array(3*count).fill(0));
  laws.forEach(({length,side,air,gravity,stiffness,damping,sail,id,crosswind},i)=>{
   if(lateral[id]){
    // A damped hem follows crosswind and lags the shoulder turn.
    // Bake the periodic response to keep jumps and seeks deterministic.
    const track=lateral[id][name]=[];
    let x=0,v=0,twist=0,spin=0;
    for(let tick=-2*N;tick<N;tick++){
     const j=(tick+2*N)%N,t=j/hz,phase=2*Math.PI*j/N;
     const now=player.performancePose(name,t),last=player.performancePose(name,(j+N-1)%N/hz);
     const yaw=(now.turn+now.torso[1]-last.turn-last.torso[1])*hz*Math.PI/180;
     const lateralSpeed=(now.shift-last.shift)*hz/1000;
     const breeze=crosswind*(.63*Math.sin(phase-.55)+.37*Math.sin(2*phase+.65));
     const speed=breeze-lateralSpeed+.58*yaw;
     const pull=stiffness*.44+9.81*gravity*1000/length;
     v+=(sail*(speed-v)-pull*x-damping*.66*v)/hz;
     x+=v/hz;
     spin+=(-yaw*damping*.94-sail*breeze*.92-stiffness*.67*twist-damping*.76*spin)/hz;
     twist+=spin/hz;
     if(tick>=0)track.push([length*.21*Math.tanh(x*1000/(length*.21)),.58*Math.tanh(twist/.58),
       length*(.012+.05*Math.tanh(Math.abs(speed)*.27)),phase]);
    }
    track.push([...track[0].slice(0,3),2*Math.PI]);
   }
   const angles=[0,0],velocity=[0,0];
   for(let tick=-N;tick<N;tick++){
    const j=(tick+N)%N,t=j/hz;
    const pose=player.performancePose(name,t);
    const prev=player.performancePose(name,(j+N-1)%N/hz);
    const turn=(pose.turn-prev.turn+(side<0?pose.torso[1]-prev.torso[1]:0))*hz*Math.PI/180;
    const pitch=side<0?pose.torso[0]*Math.PI/180:0;
    const gust=air*(.26+.74*Math.sin(t*Math.PI/dur)**4+.16*Math.sin(t*4*Math.PI/dur));
    let carried=0;
    for(let k=0;k<2;k++){
     const rest=side*(k===0 ? .09 : .015);
     const flow=(side*gust+.48*turn)*sail;
     const g=9.81*gravity*Math.sin(pitch-carried-angles[k]);
     const force=(flow+g)*1500/length+stiffness*(rest-angles[k])-damping*velocity[k];
     velocity[k]+=force/hz;
     angles[k]+=velocity[k]/hz;
     const stop=side<0?Math.min(.08,pitch+.02):-.04;
     const limited=side*Math.max(-.09,Math.min(.48,side*angles[k]));
     angles[k]=k?limited:side<0?Math.min(limited,stop):Math.max(limited,stop);
     carried+=angles[k];
     if(tick>=0)rows[j][i+(k+1)*count]=Math.round(angles[k]*180/Math.PI*1e4)/1e4;
    }
   }
  });
  rows[N]=rows[0].slice();
  clips[name]=rows;
 }
 payload.originalRig=payload.rig;
 payload.fringe={continuous:true,draped:true,lateral:Object.keys(lateral).length?lateral:undefined,hz,clips,mounts,count,links:3};
}
