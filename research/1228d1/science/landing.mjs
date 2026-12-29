import {run,halfSpan} from '../aqueduct/section.mjs'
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

export const support = {
  revision:'aqueduct/1',source:'research/1228d1/aqueduct/section.mjs',
  frame:'At rest. Deck centre is zero, east positive.',
  units:{mass:'kg',x:'m',eastReserve:'N',cost:'work units',cart:'m'},
  assumptions:['Static game inspection after default travel of 2.4 m unless locked.',
    'Only Lock and Shore. Equal stiffness for three supports. No impact or safety allowance.'],
  observe(input) {
    const {plan,mass,x} = input
    if (Object.keys(input).length!==3 || !['lock','shore'].includes(plan) ||
        !Number.isFinite(mass) || mass<0 || mass>10000 ||
        !Number.isFinite(x) || Math.abs(x)>halfSpan) throw RangeError('Invalid bridge inspection')
    const world = run([plan])
    const state = world.reload(mass,x)
    const east = state.contacts.find(c=>c.id==='east')
    return {cost:world.cost,cart:world.cart,mode:state.mode,eastReserve:east ? east.limit-east.N : null}
  }
}
export function bridgePair(mass=200,x=0) {
  return investigate(support,{plan:'lock',mass,x},{plan:'shore'},
    'At the same inspection load, shoring will leave more reserve at the east pier.')
}
