import {all,demand,perform,ik,U,V,mix,sub,mul,add,cross,unit,dot} from './vajra.mjs'
import {fresh,rest,rates,choose} from './effort.mjs'
const gravity=9.81,Hz=240,pulse=24,releaseTicks=60
// Only the plant sees the hidden mass. All observations are distances in metres.
export function plant(kg){
 if(!Number.isFinite(kg)||kg<=0)throw RangeError('Invalid mass')
 let z=0,v=0
 return force=>{
 const a=force/kg-gravity
 z+=v/Hz+a/(2*Hz*Hz);v+=a/Hz
 if(z<=0){z=0;v=0}
 return z
 }
}
export function interpret(force,dz,ticks=pulse){
 const bound=force/gravity
 if(dz<=1e-10)return {bound,estimate:null}
 return {bound:null,estimate:force/(gravity+2*dz/(ticks/Hz)**2)}
}
export function rehearse(work,step,{prior=2,feedback=true,rightOnly=false,initial=fresh()}={}){
 const frames=[],events=[]
 let capacity=initial.slice(),guess=prior,bound=0,estimate=null,last=0,grip=0,height=0,load=0
 const plan=m=>choose(work,capacity,{mass:m,room:0,travel:0,hands:rightOnly?'right':'paired',upright:true}).winner
 const info=()=>({guess,bound,estimate})
 function record(state,F=0){
 frames.push({state,grip,height,load,F,...info()})
 height=step(F)
 load+=(F-load)*.14
 }
 function mark(state,more={}){
 events.push({time:frames.length/Hz,state,...info(),...more})
 }
 function change(to){
 const start=grip,n=start===0?156:120
 if(start===to)return
 mark(to===2?'Both hands':'Right hand')
 for(let i=0;i<n;i++){
 const u=i/n;grip=start+(to-start)*u*u*(3-2*u)
 record(start===0?'Reach':'Change grip')
 }
 grip=to
 }
 function finish(state){
 mark(state)
 for(let i=0;i<108;i++)record(state,state==='Hold'?guess*gravity:0)
 return {frames,events,seconds:(frames.length-1)/Hz,state,capacity,...info()}
 }
 if(!plan(prior))return finish('No plan')
 for(let test=0;test<12;test++){
 let w=plan(guess)
 if(!w){
 let lo=bound,hi=guess
 for(let i=0;i<24;i++){let m=(lo+hi)/2;if(plan(m))lo=m;else hi=m}
 if(lo<=bound+.001)return finish('Limit reached')
 guess=lo;w=plan(guess)
 }
 const p=all[w.id]
 change(p.hands)
 const F=guess*gravity*1.10
 const local=demand(p,0).slice(0,3).map(x=>x*F/gravity)
 const spent=rest(capacity,pulse/Hz)
 for(let i=0;i<6;i++)if(i<3||p.hands===2){
 spent[i]=capacity[i]-rates[i%3]*local[i%3]**2*pulse/Hz
 if(spent[i]<local[i%3])return finish('Limit reached')
 }
 mark('Pull',{force:F,hands:p.hands})
 const z0=height
 let ticks=0
 while(ticks<pulse&&height-z0<.002){
 record('Pull',F);ticks++
 }
 for(let i=0;i<6;i++)spent[i]=i<3||p.hands===2?capacity[i]-rates[i%3]*local[i%3]**2*ticks/Hz:rest(capacity,ticks/Hz)[i]
 capacity=spent
 const dz=height-z0
 if(feedback){
 const read=interpret(F,dz,ticks)
 if(read.estimate!==null){estimate=read.estimate;guess=estimate;mark('Movement',{dz,ticks})}
 else{bound=Math.max(read.bound,bound);mark('Stall',{dz,ticks})}
 }else mark('Ignored',{dz})
 for(let i=0;i<releaseTicks;i++)record('Unload')
 capacity=rest(capacity,releaseTicks/Hz)
 if(!feedback||estimate!==null)break
 for(let i=0;i<38;i++)record('Reconsider')
 guess=bound*1.16
 }
 if(feedback&&estimate===null)return finish('Limit reached')
 const w=plan(guess)
 if(!w)return finish('Limit reached')
 change(all[w.id].hands)
 const N=w.duration*Hz
 mark('Lift',{hands:grip,duration:w.duration})
 // Exact mean acceleration per interval from the quintic velocity.
 const vel=u=>.32*30*u*u*(1-u)**2/w.duration
 for(let i=0;i<N;i++)record('Lift',guess*(gravity+Hz*(vel((i+1)/N)-vel(i/N))))
 capacity=w.after
 // Both issue the same hold command. The outcome is read by the observer only.
 return finish('Hold')
}
export function observe(take,t){
 const f=take.frames[Math.max(0,Math.min(take.frames.length-1,Math.round(t*Hz)))]
 return f
}
export function articulateCase(f){
 const p=all[f.grip>1?108:0],{j,gf}=perform(p,0,false)
 const pos=[0,.42,1.04+f.height]
 const right=Math.min(1,f.grip),left=Math.max(0,f.grip-1)
 for(let side of ['R','L']){
 const sign=side==='R'?1:-1,g=sign===1?right:left
 const S=j['shoulder'+side],restE=j['elbow'+side]
 const W=j['wrist'+side]=mix(j['wrist'+side],[sign*.138*left,pos[1],pos[2]],g)
 const pole=mix(unit(sub(restE,S)),[.16*sign,-.38,-1],g)
 const elbow=ik(S,W,U,V,pole),n=unit(sub(W,S)),a=sub(elbow,S)
 // A small effort-dependent swivel about the reach axis keeps both link lengths.
 const theta=-sign*.28*f.load/(Math.max(1,f.grip)*40)
 j['elbow'+side]=add(S,add(add(mul(a,Math.cos(theta)),mul(cross(n,a),Math.sin(theta))),mul(n,dot(n,a)*(1-Math.cos(theta)))))
 }
 return {p,gf,j,f:{pos,wrist:j.wristR,elbow:j.elbowR,shoulder:j.shoulderR}}
}
