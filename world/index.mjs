import inheritance from './inheritance.json' with {type:'json'}
export const inheritanceWorld=()=>structuredClone(inheritance)
import workshop from './workshop.json' with {type:'json'}
export const workshopWorld=()=>structuredClone(workshop)
import market from './market.json' with {type:'json'}
export const marketWorld=()=>structuredClone(market)
import commons from './commons.json' with {type:'json'}
export const commonsWorld=()=>structuredClone(commons)
import ferry from './ferry.json' with {type:'json'}
export const ferryWorld=()=>structuredClone(ferry)
import {perspective} from './attention.mjs'
import wharf from './wharf.json' with {type:'json'}
export const wharfWorld=()=>structuredClone(wharf)
import school from './school.json' with {type:'json'}
export const schoolWorld=()=>structuredClone(school)
import settlement from './settlement.json' with {type:'json'}
export const livingWorld=()=>structuredClone(settlement)
import {zawarudo} from './time.mjs'
import { manifest } from './manifest.mjs'
import { bifrost } from './bifrost.mjs'
import { constitute, primeWorld } from './constitution.mjs'
export { constitute, primeWorld }
import { resolve } from 'node:path'
import { dispatch } from './host.mjs'

function session(directory, op, definition) {
  const root = resolve(directory)
  const projection = bifrost()
  // Compare exact saved bytes before reusing a validated definition.
  let previous, validated
  function decode(raw) {
    if (raw !== previous) {
      validated = constitute(JSON.parse(raw))
      previous = raw
    }
    return validated
  }
  const execute = command => projection.run(project => dispatch(root, command, definition, project, decode))
  let result = execute({op})
  return {
    look() {
      result = execute({op:'look'})
      return structuredClone(result.state)
    },
    act(action) {
      if (!['walk','review','step','pilot','river','learn','wait','start','spin','split','attend','observe','teach','fit','ring','train'].includes(action?.op)) throw Error('Invalid action')
      result = execute({tick:result.state.tick, ...action, expectedRevision:result.revision})
      return structuredClone(result.state)
    },
    perspective(who){return perspective(result.state,who)},
    preview(actions){return zawarudo(result.definition,result.state,actions)},
    get constitution() { return structuredClone(result.definition) },
    get revision() { return result.revision },
    edit(input) {
      result=execute({op:'edit',definition:constitute(input),tick:result.state.tick,
        expectedRevision:result.revision})
      return structuredClone(result.state)
    },
    render(options) { return manifest(structuredClone(result.state),options) },
    get propagation() { return structuredClone(result.trace) },
    get current() { return structuredClone(result.state) }
  }
}

export const createWorld = (directory, definition=primeWorld()) => session(directory, 'init', constitute(definition))
export const openWorld = directory => session(directory, 'look')
