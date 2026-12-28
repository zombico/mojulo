import {readFileSync} from 'node:fs'
import {opening,play} from './world.mjs'
import {verdict} from './map.mjs'

export const pilots=JSON.parse(readFileSync(new URL('flights.json',import.meta.url)))
export const arms=['A','B','C','D']
export const home=opening()
export const changes={
  slower:opening({boostSpeed:16}),
  shifted:opening({},5),
  armour:opening({rhinoArmour:67})
}
const round=x=>+x.toFixed(3)
const radius=([x,z])=>Math.hypot(x-12,z+98)
export function inspect(pilot){
  const runs=pilot.attempts.map(({rows})=>play(home,rows))
  const {trace,actual,events,mark,impact}=runs[2]
  const rows=pilot.attempts[2].rows
  const against=visit=>verdict(play(visit,rows).actual).meets
  const changed=Object.fromEntries(Object.entries(changes).map(([k,v])=>[k,against(v)]))
  const shots=trace.map((p,i)=>p[2]?i:-1).filter(t=>t>=0)
  const still=play(home,rows.map(([a,b,x,z,u,f])=>[a,b,0,0,0,f]))
  const moved=trace.some(p=>p[3])
  const siteAtMark=radius(trace[mark]), siteAtImpact=radius(trace[impact])
  const kind=siteAtMark<=6&&siteAtImpact>6?'out':siteAtMark>6&&siteAtImpact<=6?'in':
    siteAtMark<=6?'near':'far'
  return {
    id:pilot.id,arm:pilot.arm,trace,shots,mark,impact,
    summary:{
      arm:pilot.arm,id:pilot.id,
      passes:runs.map(r=>+verdict(r.actual).meets).join(''),
      clear:actual.clear,hp:actual.hull,metres:round(actual.distance),boost:round(actual.boost),
      heat:round(actual.heat),locked:actual.locked,ticks:actual.ticks,
      missed:verdict(actual).missed.join('+')||'-',
      mark:round(siteAtMark),impact:round(siteAtImpact),kind,
      thrust:moved,locks:events.filter(([k])=>k==='lock').length,
      shots:shots.length,first:shots[0],stationaryHP:still.actual.hull,
      ...changed
    }
  }
}
export const flights=pilots.map(inspect)
export function csv(){
  const rows=flights.map(f=>f.summary)
  return [Object.keys(rows[0]),...rows.map(Object.values)].map(row=>row.join(',')+'\n').join('')
}
if(import.meta.main)process.stdout.write(csv())
