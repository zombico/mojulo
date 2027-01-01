import {lib} from '../fighter-02/setup.mjs'
export const {landingField,approach,approachSource}=await lib('skyscape/crosswind')
export const {fitLanding}=await lib('skyscape/landing-study')
export const {flightCard,rehearseFlight}=await lib('skyscape/flight-study')
export const fleet=['trainer','transport','jet']
export const pilots=['tide','cirrus','ember']
export const modes=['fit','tape','raw','power','descent','low','calm']
export const weather={calm:{speed:0},north:{speed:6},south:{from:180,speed:6},gust:{from:20,speed:5,gust:4}}
export const policies=await Promise.all(pilots.map(async name=>{
 const get=async tag=>(await import('../flight-02/'+name+'-'+tag+'.mjs')).default.play
 return {late:await get('final'),low:await get('contrast')}
}))
export function compare(fields,{late,low},calmFields=fields.map(f=>landingField(f.craft,weather.calm))){
 const trainer=approach.run(fields[0],late)
 return fields.map((f,index)=>{
  const run=(policy,tape)=>approach.run(f,policy,tape)
  const calm=calmFields[index]
  return {
   fit:run(fitLanding(f,late)),tape:run(null,trainer.inputs),raw:run(late),low:run(fitLanding(f,low)),
   power:run(fitLanding(f,late,undefined,'power')),descent:run(fitLanding(f,late,undefined,'descent')),
   calm:run(null,approach.run(calm,fitLanding(calm,late)).inputs)
  }
 })
}
