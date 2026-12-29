import {compileMotion} from '../phenomena/motion.mjs'
import {compose,presets} from '../phenomena/library.mjs'
import {investigate} from './investigate.mjs'

// Keep the original Sundial metadata so an earlier saved comparison can travel.
export const fragments = {
  revision:'phenomena/1',source:'motion.mjs · Sundial',frame:'metres, Z up',
  units:{water:'fragments',stone:'fragments',metal:'fragments'},
  assumptions:['Stepped horizontal basin','No drag or vertical blockers','Same paths, clock, impulse and seed'],
  observe({recipe,carry}) {
    const counts = {water:0,stone:0,metal:0}
    const plan = compileMotion({...recipe,release:{...recipe.release,carry}})
    for (const node of plan.nodes) counts[node.landing.material]++
    return counts
  }
}
export function carryPair() {
  return investigate(fragments,{recipe:compose(presets[2]),carry:0},{carry:1},
    'Transferring angular motion sends more fragments out over the water.')
}

export {support,bridgePair} from './bridge.mjs'
