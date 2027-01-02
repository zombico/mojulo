import {lib} from '../fighter-02/setup.mjs'
export const {formation,formationSpec,formationSource}=await lib('skyscape/formation-study')
export const {worlds,rehearseFlight,flightCard}=await lib('skyscape/flight-study')
export const spec=(realm,options)=>formationSpec(realm,worlds[realm].craft,options)
export const modes=['echo','point','follow','pace','yield'],shapes=['wedge','line','column']
