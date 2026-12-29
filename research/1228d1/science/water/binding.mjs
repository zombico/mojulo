import { planHydroChain, G, RHO_WATER } from '../../../../control/lib/graph/physics/hydro.js'
import { HYDRO_SCENARIOS, planHydroScene } from '../../../../control/lib/graph/views/science/hydro-view.js'
import { hydro } from '../hydro.mjs'
import { constructionBudget } from '../../../../world/render/construction-budget.mjs'

export const trials = {
  'Ordinary river':[60,40,40,0], Flood:[60,100,40,60], 'Divert 20':[60,100,20,80],
  'Lower head':[45,100,40,60], Shutdown:[60,100,0,100], 'Draw down':[60,100,40,80]
}

// Sample the design once. No legacy captions, fields, water, clocks or readings cross this boundary.
const designs = Object.fromEntries(HYDRO_SCENARIOS.map(scenario => {
  const {faces,movers,surfaces} = planHydroScene({scenario,head:60,flow:40})
  const extents = {}
  for(const {group,corners} of faces) {
    const box = extents[group] ??= [[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]
    for(const p of corners) p.forEach((v,i)=>{
      box[0][i] = Math.min(box[0][i],v)
      box[1][i] = Math.max(box[1][i],v)
    })
  }
  return [scenario,{extents,pivots:movers.map(m=>m.pivot),bays:surfaces.filter(s=>s.spout).map(s=>s.spout)}]
}))

export function experiment(row) {
  if(!Array.isArray(row)||row.length!==4) throw RangeError('Expected four inputs')
  const [head,inflow,turbine,spill] = row
  const input = Object.freeze({head,inflow,turbine,spill})
  const result = Object.freeze(hydro.observe(input))
  const chain = turbine ? planHydroChain({head,flow:turbine}) : null
  const runner = Object.freeze({
    rpm:chain?.runner.rpm ?? 0, torque:chain?.runner.torque ?? 0, jet:chain?.jet.v ?? 0,
    mechanical:(chain?.power.mech ?? 0)/1e6, hydraulic:(chain?.power.hydraulic ?? 0)/1e6,
    omega:(chain?.runner.omega ?? 0)/8, MW:result.MW, flow:turbine
  })
  const bays = designs.spillway.bays
  const gates = bays.map(({x0,x1,path})=>Object.freeze({x:(x0+x1)/2,w:x1-x0,path,q:spill/bays.length}))
  const outlets = Object.freeze(spill ? gates : [])
  const pressure = RHO_WATER*G*head/1000
  const records = {
    dam:['Base pressure',pressure,'kPa'], penstock:['Nozzle speed',runner.jet,'m/s'],
    turbine:['Shaft torque',runner.torque/1000,'kN·m'], generator:['Electrical output',result.MW,'MW'],
    plant:['Total discharge',turbine+spill,'m³/s'], spillway:['Per gate',spill/bays.length,'m³/s']
  }
  return Object.freeze(Object.fromEntries(HYDRO_SCENARIOS.map(id=>[id,Object.freeze({
    id,design:designs[id],input,result,runner,gates,outlets,reading:records[id]
  })])))
}

// Allocate actual subdivisions of rectangular grids. The budget covers only those grids.
export function allocate(offers,pages,triangles) {
  const parts=offers.map(({id,levels,area})=>({
    id,loss:[area,area/5,0],cost:levels.map(([u,v])=>2*u*v)
  }))
  const plan=constructionBudget(parts,{pages,triangles})
  return {...plan,dims:Object.fromEntries(offers.map(({id,levels},i)=>[id,levels[plan.modes[i]]]))}
}

export function detail(id,high,zoom) {
  const outside=['dam','plant','spillway'].includes(id)
  const items=outside?[
    ['pool',id==='dam'?10:3,[[24,16],[64,40],[112,72]]],
    ['river',id==='dam'?2:8,[[32,24],[80,48],[128,88]]],
    ...Array.from({length:7},(_,i)=>['sheet'+i,(id==='spillway'?6:3)*zoom/(1+Math.abs(3-i)*.11),[[6,10],[18,28],[40,52]]])
  ]:[
    ['shell',id==='penstock'?10:4,[[16,4],[32,10],[96,16]]],
    ['rim',id==='turbine'?12:5,[[24,6],[60,12],[144,24]]],
    ['spindle',id==='generator'?12*zoom:3,[[16,6],[40,12],[120,24]]]
  ]
  return allocate(items.map(([id,area,levels])=>({id,area,levels})),
    outside?(high?16:6):(high?5:2),outside?(high?53000:12000):(high?14500:2350))
}
