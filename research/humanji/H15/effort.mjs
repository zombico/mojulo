import {all,cost,demand,route,perform} from './vajra.mjs'
export const rates=[.21,.28,.18],tau=[22,38,48]
export const fresh=()=>Array(6).fill(1)
export const rest=(v,sec)=>v.map((x,i)=>1-(1-x)*Math.exp(-sec/tau[i%3]))
export function bake(N=600){
 return all.map(p=>{
 const sum=[0,0,0]
 for(let i=0;i<=N;i++){
 const a=demand(p,i/N)
 for(let k=0;k<3;k++)sum[k]+=a[k]**2*(i===0||i===N?.5:1)
 }
 return sum.map((x,k)=>x*p.duration/N*rates[k])
 })
}
export function choose(work,v,{mass=3,travel=.18,room=2,hands="any",loss=1,upright=false}={}){
 let winner=null,nearest=null,count=0
 for(const p of all){
 if((upright&&p.lean!==0)||p.draw>travel||!route(p,room).reached||p.stat.max[4]||hands==='right'&&p.hands===2)continue
 for(const arm of p.hands===2?['B']:hands==='any'?['R','L']:['R']){
 const active=i=>arm==='B'||(i<3?arm==='R':arm==='L')
 const after=rest(v,p.duration)
 const ratios=[0,0,0,p.stat.max[3]*mass]
 let joint=6,peak=ratios[3]
 for(let i=0;i<6;i++)if(active(i)){
 const k=i%3
 after[i]=v[i]-loss*mass*mass*work[p.id][k]
 const ratio=after[i]<=0?Infinity:p.stat.max[k]*mass/after[i]
 ratios[k]=Math.max(ratios[k],ratio)
 if(ratio>peak){peak=ratio;joint=i}
 }
 const score=.45*peak**2+.33*ratios.reduce((n,x)=>n+x*x,0)+cost(p)+(arm==='L'?.038:0)
 const candidate={id:p.id,arm,peak,score,joint,after,duration:p.duration}
 if(!nearest||peak<nearest.peak)nearest=candidate
 if(peak<=1){count++;if(!winner||score<winner.score)winner=candidate}
 }
 }
 return {winner,nearest,count}
}
export function run(work,{n=14,pause=0,after=6,initial=fresh(),...opts}={}){
 let v=initial.slice(),rows=[]
 for(let i=0;i<n;i++){
 const delay=i===after?pause:0
 v=rest(v,delay)
 const choice=choose(work,v,opts),w=choice.winner
 rows.push({...choice,v,delay,index:i})
 v=w?rest(w.after,4-w.duration):rest(v,4)
 }
 return rows
}
export function motion(w,t){
 const p=all[w?.id??0],frame=perform(p,t,!!w)
 if(w?.arm==='L'){
 const j=frame.j
 for(let k of ['elbow','wrist']){
 const mirror=([x,y,z])=>[-x,y,z]
 const a=j[k+'L'];j[k+'L']=mirror(j[k+'R']);j[k+'R']=mirror(a)
 }
 }
 return frame
}
