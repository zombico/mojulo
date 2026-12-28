// The crossing cares about movement and light. It never reads the patrol's
// internal mode, callback, future schedule or history to decide the outcome.
export const bodies=Object.freeze({Runner:4.5,Walker:1,Laden:.5})
export const lane=Object.freeze({from:1.38,to:-1.62,z:-2.60})
export const controls=Object.freeze({inspection:.6,cord:true})
const valid=(ok,msg)=>{if(!ok)throw Error(msg)}
export function route(seed){
 const {from,to,z}=seed.lane, speed=bodies[seed.body]
 valid(Object.hasOwn(bodies,seed.body)&&[from,to,z].every(Number.isFinite)&&to<from,'Invalid route')
 const ticks=Math.ceil((from-to)*60/speed)
 valid(ticks>0&&ticks<=3600&&[.6,1.2].includes(seed.inspection)&&typeof seed.cord==='boolean','Invalid run')
 return {from,to,z,ticks,speed}
}
export function crossing(game,street,village){
 let seed,path,run
 const at=steps=>({x:path.from+(path.to-path.from)*(steps/path.ticks),z:path.z})
 function start(options){
  seed=structuredClone(options);path=route(seed)
  game.start();game.act('delay',seed.inspection)
  run={phase:'ready',depart:null,steps:0,stop:null}
 }
 function finish(phase,tick){run.phase=phase;run.stop=tick}
 function cross(){
  if(run.phase!=='ready')return false
  const {tick}=game.read()
  run.depart=tick;run.phase='crossing'
  if(seed.cord)game.act(0,false)
  if(street.lamps[0].lit)finish('exposed',tick)
  return true
 }
 function advance(count){
  valid(Number.isSafeInteger(count)&&count>=0&&count<=36000,'Invalid tick count')
  if(run.phase==='ready')return game.advance(count)
  for(let n=0;n<count&&run.phase==='crossing';n++){
   const before=at(run.steps)
   game.advance(1)
   const {tick,position}=game.read(),next=at(run.steps+1)
   // Resolve the keeper and wick first. A tie at the boundary is exposure.
   if(street.lamps[0].lit){finish('exposed',tick);break}
   if(!street.walk(before,next)||Math.hypot(position.x-next.x,position.z-next.z)<.36){
    finish('blocked',tick);break
   }
   run.steps++
   if(run.steps===path.ticks)finish('safe',tick)
  }
 }
 function inspect(){
  return {...game.read(),...run,runner:at(run.steps),duration:path.ticks,body:seed.body,cord:seed.cord}
 }
 function save(){
  const visit=game.capture()
  // Extend this example's state only. The original Visit module is unmodified.
  visit.state.crossing={body:seed.body,lane:{...seed.lane},cord:seed.cord,run:{...run}}
  return visit
 }
 function load(data){
  const {body,lane,cord,run:s}=structuredClone(data.state.crossing)
  const config={body,lane,cord,inspection:data.rules.verification}
  const r=route(config)
  valid(data.state.village===village&&['ready','crossing','safe','blocked','exposed'].includes(s.phase),'Wrong scene')
  valid(Number.isInteger(s.steps)&&s.steps>=0&&s.steps<=r.ticks,'Broken progress')
  const active=s.phase==='crossing',ready=s.phase==='ready'
  valid(ready?s.depart===null&&s.steps===0:Number.isInteger(s.depart)&&s.depart>=0&&s.depart<=data.clock,'Broken departure')
  valid(active||ready?s.stop===null:s.stop===data.clock,'Broken stop')
  valid(active?s.steps===data.clock-s.depart&&s.steps<r.ticks&&data.state.lights[0]===false:true,'Broken crossing')
  valid((s.phase==='safe')===(s.steps===r.ticks),'Broken arrival')
  game.restore(data);seed=config;path=r;run=s
 }
 start({...controls,body:'Walker',lane})
 return {start,cross,advance,inspect,save,load,revise:seconds=>game.act('delay',seconds)}
}
