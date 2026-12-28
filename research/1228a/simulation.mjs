// The display never owns a clock. The same controller runs under Node and in the page.
export function simulation(village,actor,street,patrol){
 let tick=0,incident=true,verification=.6
 const watch=patrol(actor,street,()=>verification)
 const lamps=street.lamps
 function start(withIncident=true){
  tick=0;incident=withIncident;verification=.6
  for(const l of lamps)l.lit=true
  actor.state.lit=true;watch.reset()
 }
 function advance(n){
  if(!Number.isSafeInteger(n)||n<0||n>36000)throw Error('Expected 0 to 36000 ticks')
  for(let i=0;i<n;i++){
   tick++
   if(tick===51&&incident){lamps[0].lit=false;incident=false}
   watch.step(1/60)
  }
 }
 function act(key,value){
  if(key==='delay'&&[.6,1.2].includes(value))verification=value
  else if(key==='fuel'&&typeof value==='boolean')actor.state.lit=value
  else if(Number.isInteger(key)&&lamps[key]&&typeof value==='boolean'){
   lamps[key].lit=value
   if(key===0)incident=false
  }else throw Error('Unknown action')
  watch.step(0)
 }
 function capture(){
  return {clock:tick,rules:{verification},state:{village,incident,fuel:actor.state.lit,
   lights:lamps.map(l=>l.lit),patrol:watch.snapshot()}}
 }
 function restore(v){
  const {clock,rules,state:s}=v
  if(s.village!==village||!Number.isSafeInteger(clock)||clock<0||
   ![.6,1.2].includes(rules.verification)||s.lights.length!==lamps.length||
   ![s.fuel,s.incident,...s.lights].every(b=>typeof b==='boolean')||
   Math.round(s.patrol.time*60)!==clock)throw Error('Incompatible keeper visit')
  verification=rules.verification;tick=clock;incident=s.incident;actor.state.lit=s.fuel
  lamps.forEach((lamp,i)=>lamp.lit=s.lights[i])
  watch.restore(s.patrol)
 }
 function read(){
  return {tick,mode:watch.mode,target:watch.target??null,position:watch.position,
   lamps:lamps.map(l=>l.lit),fuel:actor.state.lit,delay:verification,
   sees:street.observe(watch.position).map(l=>l.name),
   events:watch.events.map(e=>[Math.round(60*e.t),e.type])}
 }
 start()
 return {read,start,act,advance,capture,restore}
}
