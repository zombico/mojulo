export {crossing,crossingGem,bakeLight} from './crossing.mjs'
export {compileLight,bindLight,clipCandidate,permitClip,qualifyLight,materialLight} from './light.mjs'
import {guideRoute,takeStep} from './guidance.mjs'
export {guideRoute}
import {objectDraft,measureObject} from './object.mjs'
import {findTake,performancePlayer,order2D} from './performance.mjs'
export {performancePlayer}
export {characterCheckpoint} from './character-project.mjs'
export {performerPin} from './motion/bake.mjs'
export {measureObject,tideBench} from './object.mjs'
export {objectPlate,printLayout,printObject} from './object-forms.mjs'
import {materialize,digest} from './recipe-node.mjs'
export {manifestHarbour,manifestShrine} from './shrine.mjs'
export {reciprocity} from './agency.mjs'
export {previewRecipe,bindRecipe} from './recipe-node.mjs'
import {actionNames} from '../control/lib/world/catalogue.mjs'
export * from './templates.mjs'
export {templateNames,actionNames} from '../control/lib/world/catalogue.mjs'
import {perspective} from './attention.mjs'
import {zawarudo} from './time.mjs'
import { manifest } from './manifest.mjs'
import { bifrost } from './bifrost.mjs'
import { constitute, primeWorld } from './constitution.mjs'
export { constitute, primeWorld }
import { resolve } from 'node:path'
import { checkpoint,dispatch } from './host.mjs'

function session(directory, op, definition) {
  const root = resolve(directory)
  const projection = bifrost(), display = {}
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
    guide(region,options){
      const data=checkpoint(root)
      if(data.tick!==result.state.tick||data.authorRevision!==result.revision)throw Error('Stale view. Reload before continuing.')
      return guideRoute(data,region,options)
    },
    step(region,note,reserve){return takeStep(this,region,note,reserve)},
    act(action) {
      if (!actionNames.includes(action?.op)) throw Error('Invalid action')
      result = execute({tick:result.state.tick, ...action, expectedRevision:result.revision})
      return structuredClone(result.state)
    },
    object(region){return measureObject(result.definition,region)},
    reviseObject(region,change){
      const d=objectDraft(result.definition,region,change)
      const pin=d.recipes[region]
      pin.digest=digest(pin.manifest)
      if(pin.object)pin.objectDigest=digest(pin.object)
      else delete pin.objectDigest
      return this.edit(d)
    },
    performance(id,frame){return performancePlayer(findTake(result.state.character,id))(frame)},
    order2D(id){return order2D(structuredClone(findTake(result.state.character,id)))},
    perspective(who){return perspective(result.state,who)},
    preview(actions){return zawarudo(result.definition,result.state,actions)},
    get constitution() { return structuredClone(result.definition) },
    get revision() { return result.revision },
    character(change) {
      result=execute({op:'character',change:structuredClone(change),tick:result.state.tick,expectedRevision:result.revision})
      return structuredClone(result.state)
    },
    edit(input) {
      result=execute({op:'edit',definition:materialize(constitute(input)),tick:result.state.tick,
        expectedRevision:result.revision})
      return structuredClone(result.state)
    },
    render(options) {
      const state=structuredClone(result.state)
      return manifest(state,options,result.revision,display,result.definition.recipes?.[state.at])
    },
    get propagation() { return structuredClone(result.trace) },
    get current() { return structuredClone(result.state) }
  }
}

export const createWorld = (directory, definition=primeWorld()) => session(directory, 'init', materialize(constitute(definition)))
export const openWorld = directory => session(directory, 'look')
