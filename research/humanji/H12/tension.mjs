import {decide} from './vajra.mjs'
import {actClip,trackAt} from './legacy.mjs'
export const states={
 Relaxed:[.24,.21],Braced:[1,1],Apprehensive:[.94,.035],Exhausted:[.015,.02]
}
const base=decide(6,{room:0,travel:0}).frames.at(-1)
const J=base.target,S=J.shoulderR,E=J.elbowR,W=J.wristR
const angle=(p,q)=>Math.atan2(q[2]-p[2],q[1]-p[1])
const span=(p,q)=>Math.hypot(q[1]-p[1],q[2]-p[2])/1000
const l=span(S,E),r=span(E,W),a=angle(S,E),b=angle(E,W)-a
const m1=1.68,m2=.96,h=.36
const I=(m1/3+m2+h)*l*l,D=(m2/3+h)*r*r,H=(m2/2+h)*l*r
// Two coupled rotary joints per arm. Ideal static gravity compensation for the arm.
// Opposing activation adds stiffness and damping without changing net static torque.
export function take([s,e],{mass=6,release=true,at=.6,seconds=3.2,hz=960}={}){
 if(![s,e].every(x=>x>=0&&x<=1)||!(mass>=0&&mass<=10&&at>=0&&at<seconds&&Number.isInteger(hz)&&hz>=240))throw RangeError('Outside rehearsal limits')
 const k=[12+106*s,4+58*e],d=[1.22+9*s,.23+2.6*e]
 const samples=[],dt=1/hz,n=Math.ceil(seconds*hz)
 let x=0,y=0,u=0,v=0
 for(let i=0;i<=n;i++){
 const t=i/hz,age=t-at,free=release&&age>=0
 const drive=free?mass*4.905*Math.exp(-Math.max(0,age-.085)/.055):0
 const p=a+x,q=b+y,z=p+q,fore=r*Math.cos(z),arm=l*Math.cos(p)+fore
 samples.push({t,x,y,u,v,rise:1000*(S[2]/1000+l*Math.sin(p)+r*Math.sin(z))-W[2],drive})
 const A=I+D+2*H*Math.cos(q),B=D+H*Math.cos(q),C=H*Math.sin(q),det=A*D-B*B
 const X=drive*arm-k[0]*x-d[0]*u+C*(2*u*v+v*v)
 const Y=drive*fore-k[1]*y-d[1]*v-C*u*u
 u+=dt*(D*X-B*Y)/det;v+=dt*(A*Y-B*X)/det
 x+=dt*u;y+=dt*v
 }
 function sample(t){
 const idx=Math.max(0,Math.min(n,t*hz)),i=Math.floor(idx),f=idx-i
 const lerp=k=>samples[i][k]*(1-f)+samples[Math.min(n,i+1)][k]*f
 const p=a+lerp('x'),q=p+b+lerp('y')
 const elbowR=[E[0],S[1]+1000*l*Math.cos(p),S[2]+1000*l*Math.sin(p)]
 const wristR=[W[0],elbowR[1]+1000*r*Math.cos(q),elbowR[2]+1000*r*Math.sin(q)]
 const mirror=([x,y,z])=>[-x,y,z]
 return {target:{...J,elbowR,wristR,elbowL:mirror(elbowR),wristL:mirror(wristR)},contacts:base.contacts,gameplay:{forward:0,delta:0,landed:[]},released:release&&t>=at}
 }
 const peak=samples.reduce((p,q)=>q.rise>p.rise?q:p)
 const last=samples.findLast(q=>Math.abs(q.rise)>5)
 return {sample,seconds,samples,at,k,d,peak,settle:last?(last.t>=seconds?null:last.t+dt-at):0}
}
// Scene bridge. Legacy channels still run on the scene clock, with the held arms reserved.
export function actHold({tracks={},idle={},base={num:{}},seconds=3.2},state,options={}){
 const motion=take(state,{...options,seconds})
 const reserved=p=>/^(sh|elbow|wrist|fingers)[RL](\.|$)/.test(p)
 const paths=[...new Set([...Object.keys(base.num),...Object.keys(tracks),...Object.keys(idle)])]
 const sample=t=>({...motion.sample(t),channels:Object.fromEntries(paths.filter(p=>!reserved(p)).map(p=>[p,trackAt(tracks[p],t,base.num[p]??0)+trackAt(idle[p],t)]))})
 return {...motion,sample,clip:actClip({seconds,sample}),suppressed:paths.filter(reserved)}
}
