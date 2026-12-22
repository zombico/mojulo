import {plant,rehearse} from './sense.mjs'
// The learner sees only the two visible attributes and its own previous measurements.
export const empty=()=>({shell:{},colour:{},all:{},errors:{shell:[],colour:[],all:[]}})
const bucket=(mem,cue,k)=>mem[k][k==='all'?'*':cue[k]]||[]
const mean=a=>a.reduce((s,v)=>s+v,0)/Math.max(1,a.length)
function readGroup(a){
 const n=a.length,m=n?mean(a):2
 const spread=Math.sqrt(mean(a.map(v=>(v-m)**2)))
 return {n,m,spread,prior:Math.max(2,Math.min(7,m-spread*.95-(n===1?.8:0)))}
}
export function predict(mem,cue){
 const groups=['all','shell','colour'].map(k=>{
 const history=bucket(mem,cue,k)
 return {key:k,...readGroup(history),error:mean(mem.errors[k]),history:[...history]}
 })
 const best=groups.filter(g=>g.n>=2).sort((a,b)=>a.error-b.error)[0]||groups[0]
 return {...best,groups}
}
export function learn(mem,cue,estimate){
 if(!Number.isFinite(estimate))return
 const m=Math.round(estimate*1e8)/1e8
 for(const g of predict(mem,cue).groups){
 const k=g.key,key=k==='all'?'*':cue[k]
 mem.errors[k]=[...mem.errors[k],Math.abs(g.m-m)].slice(-12)
 mem[k][key]=[...g.history,m].slice(-4)
 }
}
export function sequence(mode='shell',exception=true){
 // Balanced early encounters. The first warm ribbed case is withheld until #9.
 const pairs=['00','10','01','10','00','01','10','00','11','01','10','11','10','11','00','10','11','10']
 return pairs.map(([a,b],i)=>{
 const cue={shell:+a?'Ribbed':'Smooth',colour:+b?'Amber':'Blue'}
 const heavy=mode==='colour'?+b:mode==='mixed'?[0,1,0,0,1,1,0,1,0,1,0,0,1,1,0,1,1,0][i]:+a
 const kg=exception&&i===11&&mode!=='mixed'?2:heavy?6:2
 return {cue,kg}
 })
}
export function trial(work,kg,prior){
 const take=rehearse(work,plant(kg),{prior})
 const pulls=take.events.filter(e=>e.state==='Pull')
 const lift=take.events.find(e=>e.state==='Lift')
 const peak=Math.max(...take.frames.filter(f=>f.state==='Pull'||f.state==='Unload').map(f=>1000*f.height))
 return {pulls:pulls.length,first:pulls[0].hands,estimate:take.estimate,peak,ready:lift?.time??null,ok:take.frames.at(-1).height>.31999,take}
}
export function series(work,items,policy='practice'){
 const mem=empty()
 return items.map(({cue,kg},i)=>{
 const prediction=predict(mem,cue)
 const prior=policy==='fresh'?2:policy==='strong'?6:policy==='global'?prediction.groups[0].prior:prediction.prior
 const result=trial(work,kg,prior)
 learn(mem,cue,result.estimate)
 return {...result,prior,prediction,cue,kg,id:i+1,next:predict(mem,cue)}
 })
}
