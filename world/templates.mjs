import inheritance from './inheritance.json' with {type:'json'}
import workshop from './workshop.json' with {type:'json'}
import market from './market.json' with {type:'json'}
import commons from './commons.json' with {type:'json'}
import ferry from './ferry.json' with {type:'json'}
import wharf from './wharf.json' with {type:'json'}
import school from './school.json' with {type:'json'}
import settlement from './settlement.json' with {type:'json'}
import harbour from './harbour.json' with {type:'json'}
import {primeWorld} from './constitution.mjs'
import {templateNames} from '../control/lib/world/catalogue.mjs'

const definitions={harbour,prime:primeWorld(),living:settlement,school,wharf,ferry,commons,market,workshop,inheritance}
export function templateWorld(name){
  if(!templateNames.includes(name)||!Object.hasOwn(definitions,name))throw Error('Unknown world template')
  return structuredClone(definitions[name])
}
export const harbourWorld=()=>templateWorld('harbour')
export const livingWorld=()=>templateWorld('living')
export const schoolWorld=()=>templateWorld('school')
export const wharfWorld=()=>templateWorld('wharf')
export const ferryWorld=()=>templateWorld('ferry')
export const commonsWorld=()=>templateWorld('commons')
export const marketWorld=()=>templateWorld('market')
export const workshopWorld=()=>templateWorld('workshop')
export const inheritanceWorld=()=>templateWorld('inheritance')
