import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {page,route,read} from './page.mjs'
import {scheduler} from './policy.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
// Bundle the exact host coordinator into a browser-local scope for an independent run.
const bundle=['../../control/lib/world/contracts.js','../../control/lib/world/clocks.js','policy.mjs']
 .map(f=>read(f).replace(/^import .*|^export \{.*$/gm,'').replaceAll('export function','function')).join('\n')
const bot=await openHoverBot(page()+'<script type=module>'+bundle+'\nwindow.makeScheduler=scheduler</script>',{width:768,height:512,settleMs:10,timeoutMs:120000})
try{
 const runs=[]
 for(const reverse of [false,true]){
  const frames=route(reverse)
  const truth=await bot.page.evaluate(frames=>{
   cut.set('G')
   return frames.map(q=>{
    __mojCapture.hover({...q,render:false})
    cut.observer.contact=q.contact
    cut.select(q.pos)
    return {rows:cut.observer.signals.map(({score,reason})=>({score,reason})),mask:cut.report().levels}
   })
  },frames)
  function trial(period,predict=true){
   const s=scheduler(period,predict)
   let calls=0,under=0,over=0,wrong=0,streak=0,longest=0,worst=0,peak=0
   const log=frames.map((q,i)=>{
    const r=s.tick(q,()=>{calls++;return truth[i].rows})
    const missed=[...r.mask].filter((x,k)=>x!==truth[i].mask[k])
    const loss=truth[i].rows.reduce((n,v,k)=>n+(r.mask[k]==='L'&&truth[i].mask[k]==='H'?v.score:0),0)
    if(loss>peak){peak=loss;worst=i}
    if(missed.length){wrong++;longest=Math.max(longest,++streak)}else streak=0
    under+=missed.filter(x=>x==='L').length
    over+=missed.filter(x=>x==='H').length
    if((q.contact||r.reason==='release'||r.reason==='cut')&&missed.length)throw Error('Interrupt missed')
    return r
   })
   const state=s.read()
   if(state.world!==frames.length||state.state.travel!==0||state.cognitive!==calls||state.paused)throw Error('Clock leak')
   return {period,calls,wrong,under,over,longest,worst,peak,branch:state.speculative,log}
  }
  const adaptive=trial(0),fixed=Array.from({length:48},(_,i)=>trial(i+1)).sort((a,b)=>Math.abs(a.calls-adaptive.calls)-Math.abs(b.calls-adaptive.calls))[0]
  const {log:without,...movement}=trial(0,false)
  movement.different=without.filter((a,i)=>a.mask!==adaptive.log[i].mask).length
  // No baseline, future pose or review plan is passed to the sparse policy.
  for(const predict of [true,false]){
  const actual=await bot.page.evaluate(({frames,predict})=>{
   const policy=window.makeScheduler(0,predict)
   return frames.map(q=>policy.tick(q,()=>{
    __mojCapture.hover({...q,render:false})
    cut.observer.contact=q.contact
    cut.select(q.pos)
    return cut.observer.signals
   }))
  },{frames,predict})
  if(JSON.stringify(actual)!==JSON.stringify(predict?adaptive.log:without))throw Error('Sparse execution differs')
  }
  console.log('Without forecast',movement)
  for(const {log,...r} of [adaptive,fixed])console.log(r)
  runs.push({frames,truth:truth.map(r=>r.mask),adaptive,fixed,movement})
  writeFileSync('trace.json',JSON.stringify(runs))
 }
}finally{await bot.close()}
