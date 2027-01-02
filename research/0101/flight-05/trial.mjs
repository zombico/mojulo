import {lib} from '../fighter-02/setup.mjs'
import lark from './lark-first.mjs'
import flint from './flint-first.mjs'
import vale from './vale-first.mjs'
export const {pursuit,pursuitSource,pursuitCraft}=await lib('skyscape/pursuit-study')
export const {worlds,flightCard,rehearseFlight}=await lib('skyscape/flight-study')
export const craft=pursuitCraft(worlds.space.craft),first={lark,flint,vale}
export const spec=(blue,red='split',spacing=86,offset=65,shape='wedge',wings='team')=>({craft,blue,red,spacing,offset,shape,wings})
export const {pilots}=await lib('skyscape/pursuit-pilots')
export const setups=[{shape:'wedge',offset:65},{shape:'wedge',offset:-197},{shape:'line',offset:120},{shape:'wedge',offset:65,reach:1800,floor:0},{shape:"wedge",offset:65,reach:1800},{shape:"wedge",offset:65,floor:0}]
