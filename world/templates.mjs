import inheritance from './inheritance.json' with {type:'json'}
import workshop from './workshop.json' with {type:'json'}
import market from './market.json' with {type:'json'}
import commons from './commons.json' with {type:'json'}
import ferry from './ferry.json' with {type:'json'}
import wharf from './wharf.json' with {type:'json'}
import school from './school.json' with {type:'json'}
import settlement from './settlement.json' with {type:'json'}
import detailed from './detailed-harbour.json' with {type:'json'}
import harbour from './harbour.json' with {type:'json'}
import {primeWorld} from './constitution.mjs'
import {templateNames} from '../control/lib/world/catalogue.mjs'

// The same harbour with a heavy load and a watch that changes hands.
// The package audit checks this pinned digest against the actual blocks.
const cargo=structuredClone(detailed)
Object.assign(cargo.blocks[7],{massKg:80,at:[0,0,0]})
const reciprocal={
  ...harbour,
  inhabitants:{...harbour.inhabitants,Iva:{at:'Quay',has:['draw']}},
  capabilities:[...harbour.capabilities,'draw'],
  recipes:{Quay:{ref:'shared-quay',kind:'greybox',manifest:cargo,
    digest:'sha256:dab1412958510bf97e2d27ea0e09d68730eef4a2e0cf8dbd9b4ec0b66b1e09d1'}},
  agency:{Ren:{gas:4,reserve:1,trust:{Iva:0}}},
  time:{sun:{phases:['Dawn','Day','Dusk'],every:5},moons:{},
    wake:{Bea:{clock:'Sun',during:['Day','Dusk']}},duties:{Watch:['Bea','Ren']}},
  cosmos:{at:'Quay',
    households:{Iva:{need:'Bread',capacity:3,start:3},Ren:{need:'Water',capacity:3,start:0}},
    trades:{DrawWater:{skill:'draw',makes:'Water',when:null}}}
}
// Only intent and relationships. No recipe, coordinates or block dimensions.
const shrine={...harbour,shrine:{kind:'harbour-v1',at:'Quay',to:'Tower',
  water:'inlet',material:'cedar',cargo:'moored'}}
export const shrineWorld=()=>templateWorld('shrine')
const pass={
  regions:{Pass:'place',Sanctuary:'place'},links:[['Pass','Sanctuary']],resident:'Iva',
  inhabitants:{Iva:{at:'Pass',has:[]},Ren:{at:'Pass',has:['signal']},Mei:{at:'Sanctuary',has:[]}},
  capabilities:['signal'],teachers:[{from:'Ren',to:'Iva',skill:'signal'}],
  laws:[{at:'Sanctuary',on:'enter',requires:'signal'}],edition:'long',
  shrine:{kind:'pass-v1',at:'Pass',to:'Sanctuary',span:'high',season:'snow',offering:'crossing'}
}
const definitions={pass,harbour,shrine,reciprocal,prime:primeWorld(),living:settlement,school,wharf,ferry,commons,market,workshop,inheritance}
export function templateWorld(name){
  if(!templateNames.includes(name)||!Object.hasOwn(definitions,name))throw Error('Unknown world template')
  return structuredClone(definitions[name])
}
export const reciprocalWorld=()=>templateWorld('reciprocal')
export const harbourWorld=()=>templateWorld('harbour')
export const livingWorld=()=>templateWorld('living')
export const schoolWorld=()=>templateWorld('school')
export const wharfWorld=()=>templateWorld('wharf')
export const ferryWorld=()=>templateWorld('ferry')
export const commonsWorld=()=>templateWorld('commons')
export const marketWorld=()=>templateWorld('market')
export const workshopWorld=()=>templateWorld('workshop')
export const inheritanceWorld=()=>templateWorld('inheritance')
