import {buildBus} from '../graph/worlds/event-bus.js'
import {lowerShift} from '../graph/game/errand-mechanics.js'
import {serviceKey} from '../graph/game/city-services.js'

// Each client owns a fresh reducer, variables and timer queues.
// The inventory resolver belongs to the host. No world state is shared by default.
function createShiftBus(job,context,api={buildBus,lowerShift}){
  const rules=api.buildBus()
  const world=api.lowerShift(job,context).world
  world.vars['held:bag:coin']??=0
  const bus=rules.createBusState(world,[])
  const send=(type,fields={})=>rules.processEvents(bus,[{...fields,type}])
  return {rules,bus,v:bus.vars,send}
}
export {buildBus,lowerShift,createShiftBus,serviceKey}
