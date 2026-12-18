// Fit once in actor space. Sand is mm, +Y up, +Z forward, left on +X.
// Vajra is metres, +Z up, +Y forward, left on -X. Both are right handed.
import {articulate,basePositions,CLAVICLE_IN,TWIST_REFS} from '../polygonizer/figure-vajra.js';
import {createPerformance} from './performance.js';

const point=([x,y,z])=>({x:-x/1000,y:z/1000,z:y/1000});
const sand=({x,y,z})=>[-1000*x,1000*z,1000*y];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,f)=>a.map(x=>x*f);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const norm=a=>scale(a,1/(Math.hypot(...a)||1));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const transpose=m=>[0,3,6,1,4,7,2,5,8].map(i=>m[i]);
const col=(m,i)=>[m[i],m[i+3],m[i+6]];
const degrees=180/Math.PI;
const acos=v=>Math.acos(Math.max(-1,Math.min(1,v)))*degrees;
function frame(x,y){
 y=norm(y);
 const z=norm(cross(x,y));
 return transpose([...cross(y,z),...y,...z]);
}
function blade(m,k){
 const a=sand(m['scapulaAcr'+k]),b=sand(m['scapulaSup'+k]),c=sand(m['scapulaInf'+k]);
 return frame(sub(a,b),sub(b,c));
}
export function bakeUpper(actor,assets){
 const {rig,performanceRig}=actor;
 const {add,mul,rot,vec,performancePose}=createPerformance(actor);
 function joint(role,s=0){
  const n=rig.find(n=>n.role===role&&n.s===s);
  if(!n)throw Error('Vajra upper binding requires '+role+' '+s);
  return n;
 }
 const body=joint('torso'),head=joint('head'),root=joint('pelvis');
 const ribs=Buffer.from(assets[body.part],'base64');
 const rest=basePositions(),sides=['L','R'],names={};
 const socket=k=>add(body.at,joint('upperArm',k==='L'?1:-1).at);
 const hub=scale(add(socket('L'),socket('R')),.5);
 const nav=scale(hub,.45);
 rest.pelvisHub=point([0,0,0]);rest.navel=point(nav);rest.neckHub=point(hub);
 rest.headBase=point(add(body.at,head.at));
 rest.headTop=point(add(sand(rest.headBase),[0,290,0]));
 // Follow the relational body's scapular proportions. Sample the actual
 // posterior mail surface at the superior and inferior blade landmarks.
 function back(x,y){
  const zs=[];
  for(let i=0;i<ribs.length;i+=16){
   if(Math.abs(ribs.readInt16LE(i)/32+body.at[0]-x)<24&&Math.abs(ribs.readInt16LE(i+2)/32+body.at[1]-y)<24)
    zs.push(ribs.readInt16LE(i+4)/32+body.at[2]);
  }
  if(!zs.length)throw Error('No back surface for scapula');
  zs.sort((a,b)=>a-b);
  return zs[Math.floor(.1*zs.length)]+15;
 }
 for(const k of sides){
  const sign=k==='L'?1:-1,arm=joint('upperArm',sign),fore=joint('forearm',sign),hand=joint('hand',sign);
  if(arm.parentId!==body.id||fore.parentId!==arm.id||hand.parentId!==fore.id)throw Error('Expected torso → arm → forearm → hand');
  const p=socket(k),[x,y,z]=p;
  rest['girdle'+k]=rest['shoulder'+k]=point(p);
  rest['clavicle'+k]=point(add(p,scale(sub(socket(k==='L'?'R':'L'),p),CLAVICLE_IN)));
  rest['elbow'+k]=point(add(p,fore.at));rest['wrist'+k]=point(add(add(p,fore.at),hand.at));
  rest['scapulaAcr'+k]=point([x-sign*10,y+35,z-15]);
  rest['scapulaSup'+k]=point([.45*x,y,back(.45*x,y)]);
  rest['scapulaInf'+k]=point([.5*x,y-150,back(.5*x,y-150)]);
  names[k]={arm:arm.id,fore:fore.id,cap:joint('shoulder',sign).id};
 }
 function solve(action,time){
  const st=performancePose(action,time),wave=Math.sin(time*Math.PI*2/5);
  const [pitch,yaw,roll]=add(st.torso,[wave,0,0]);
  const dof={girdle:true,spine:{sagittal:pitch/(pitch<0?26:50),lateral:roll/30,axial:yaw/35},
   neck:{pitch:-st.head[0],yaw:st.head[2],turn:st.head[1]+3*wave+yaw}};
  const neutral=articulate(dof,rest),target={},tr=rot(pitch,yaw,roll);
  // Re-express authored local swings as Vajra's two-axis swivel, then
  // solve axial roll around the humerus for the elbow's intended plane.
  for(const k of sides){
   const arm=mul(tr,rot(...add(st['arm'+k],[2*wave,0,0]))),fore=mul(arm,rot(...st['elbow'+k]));
   const start=norm(sub(sand(neutral['elbow'+k]),sand(neutral['shoulder'+k])));
   const a=scale(col(arm,1),-1),b=scale(col(fore,1),-1);
   const lateral=(Math.asin(Math.max(-1,Math.min(1,a[0]/Math.hypot(start[0],start[1]))))-Math.atan2(start[0],-start[1]))*degrees;
   const turned=vec(rot(0,0,lateral),start);
   const flex=(Math.atan2(a[2],-a[1])-Math.atan2(turned[2],-turned[1]))*degrees;
   dof['sh'+k]={yaw:lateral,pitch:flex};
   dof['elbow'+k]=acos(dot(a,b));
   target[k]={arm,fore,a,b};
  }
  const bent=articulate(dof,rest);
  for(const k of sides){
   const {a,b}=target[k],d=norm(sub(sand(bent['wrist'+k]),sand(bent['elbow'+k])));
   const u=cross(a,d),v=cross(a,b);
   dof['sh'+k].roll=Math.atan2(dot(a,cross(u,v)),dot(u,v))*degrees;
  }
  const m=articulate(dof,rest),at=id=>sand(m[id]),rows={};
  const chest=frame(sub(at('girdleL'),at('girdleR')),sub(at('neckHub'),at('navel')));
  const put=(id,p,r)=>{rows[id]=[...p,...r].map(x=>Math.round(x*1e6)/1e6)};
  put(body.id,sub(at('neckHub'),vec(chest,sub(hub,body.at))),chest);
  const up=sub(at('headTop'),at('headBase')),face=TWIST_REFS.head[1];
  const front=m[face]?sub(at(face),at('headBase')):col(chest,2);
  put(head.id,at('headBase'),frame(cross(up,front),up));
  for(const k of sides){
   const {arm,cap,fore}=names[k],sh=at('shoulder'+k),el=at('elbow'+k);
   put(arm,sh,frame(col(target[k].arm,0),sub(sh,el)));
   put(fore,el,frame(col(target[k].fore,0),sub(el,at('wrist'+k))));
   put(cap,sh,mul(blade(m,k),transpose(blade(rest,k))));
  }
  rows.$landmarks=Object.fromEntries(['navel','neckHub',...sides.flatMap(k=>['scapulaAcr','scapulaSup','scapulaInf','clavicle','girdle'].map(n=>n+k))].map(key=>[key,at(key).map(v=>Math.round(v*1000)/1000)]));
  return rows;
 }
 const hz=30,clips={};
 for(const action of [...Object.keys(performanceRig.stances),...Object.keys(performanceRig.attacks)]){
  const seconds=performanceRig.attacks[action]?.keys.at(-1)[0]??5;
  if(!Number.isFinite(seconds)||seconds<=0||seconds>60)throw Error('Invalid binding duration');
  clips[action]=Array.from({length:Math.ceil(seconds*hz)+1},(_,i)=>solve(action,i/hz));
 }
 return {root:root.id,hz,clips,rest};
}
