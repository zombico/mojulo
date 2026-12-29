import { planHydroChain } from '../../../control/lib/graph/physics/hydro.js'
import { investigate } from './investigate.mjs'

function observe({head, inflow, turbine, spill}) {
  if (![head,inflow,turbine,spill].every(Number.isFinite) || head < 5 || head > 300 ||
      inflow < 0 || spill < 0 || turbine < 0 || turbine > 600 || (turbine > 0 && turbine < 1))
    throw RangeError('Outside the hydro-split/1 range')
  const end = 6000 + 60 * (inflow - turbine - spill)
  const balance = 6000 + 60 * inflow - 60 * (turbine + spill) - end
  if (end < 0 || !Number.isFinite(end) || !Number.isFinite(balance) || Math.abs(balance) > 1e-8)
    throw RangeError('Check storage and water balance')
  // The legacy solver assumes an operating turbine and clamps flow to at least 1.
  const watts = turbine === 0 ? 0 : planHydroChain({head,flow:turbine}).power.elec
  return {MW: watts/1e6, end_m3:end, delta_m3:end-6000, residual_m3:balance}
}

export const hydro = {
  revision:'hydro-split/1', source:'control/lib/graph/physics/hydro.js',
  frame:'Reservoir control volume, 60 s from 6000 m³',
  units:{head:'m',inflow:'m³/s',turbine:'m³/s',spill:'m³/s',MW:'MW',end_m3:'m³',delta_m3:'m³',residual_m3:'m³'},
  assumptions:['Prescribed head and routing','Fixed efficiencies 0.95, 0.90, 0.95','No gate or storage capacity model'],
  observe
}

export function fromWidget({version,base,trial}, prediction) {
  if (version !== hydro.revision) throw Error('Unknown hydro comparison')
  function decode(row) {
    if (!Array.isArray(row) || row.length !== 4) throw Error('Expected four inputs')
    const [head,inflow,turbine,spill] = row
    return {head,inflow,turbine,spill}
  }
  return investigate(hydro, decode(base), decode(trial), prediction)
}
