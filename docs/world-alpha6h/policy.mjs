import {createWorld} from '../../control/lib/world/contracts.js'
import {createClocks} from '../../control/lib/world/clocks.js'
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
function change(a,b){
 return {metres:Math.hypot(...a.pos.map((v,i)=>v-b.pos[i])),angle:Math.hypot(wrap(a.heading-b.heading),a.pitch-b.pitch)}
}
// Only the current input is supplied. Forecasts hold the last measured speed.
export function scheduler(period=0,predict=true){
 const owner=createWorld({world:'cutting',epoch:'6h',resources:{motion:{rate:0}},validate:()=>({ok:true})})
 const clock=createClocks({owner,initial:{travel:0},spacing:1,
  step:(s,t,r)=>({travel:s.travel+r.motion.rate})})
 let last,prev,due=0,limit=1,mask,readings
 function tick(q,inspect){
  clock.advance(1)
  const now=clock.status().world
  const motion=prev?change(q,prev):{metres:0,angle:0}
  const shift=last?change(q,last):motion
  const rate=motion.metres/.25+motion.angle/.07
  const travel=shift.metres/.25+shift.angle/.07
  const reason=!prev?'start':JSON.stringify(q.contact)!==JSON.stringify(prev.contact)?q.contact?'contact':'release':
   motion.angle>.18||motion.metres>.6?'cut':q.revision!==prev.revision?'revision':
   period?now>=due?'period':null:travel>=limit?'movement':now>=due?'deadline':null
  if(reason){
   clock.open()
   readings=inspect(q)
   mask=readings.map(r=>r.reason==='hold'?'L':'H').join('')
   last=q
   if(period)due=now+period
   else{
    const margin=Math.min(...readings.map(r=>Math.abs(r.score-120)))
    limit=margin<45 ? .24 : margin<100 ? .55 : 1
    if(!predict)due=now+48
    else{
     const future=clock.branch(owner.fork([{resource:'motion',field:'rate',value:rate}]))
     const horizon=rate<1e-6?48:16
     let f
     do{f=clock.forecast(future,1)}while(f.state.travel<limit&&f.tick-now<horizon)
     due=f.tick
    }
   }
   clock.close()
  }
  prev=q
  const s=clock.status()
  return {mask,reason,due,world:now,cognitive:s.cognitive,branch:s.speculative}
 }
 return {tick,read:clock.read}
}
