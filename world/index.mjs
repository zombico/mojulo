import { constitute, primeWorld } from './constitution.mjs'
export { constitute, primeWorld }
import { resolve } from 'node:path'
import { dispatch } from './host.mjs'

function session(directory, op, definition) {
  const root = resolve(directory)
  let state = dispatch(root, {op}, definition)
  return {
    look() {
      state = dispatch(root, {op:'look'})
      return structuredClone(state)
    },
    act(action) {
      if (!['walk','review','step','pilot','river','learn'].includes(action?.op)) throw Error('Invalid action')
      state = dispatch(root, {tick:state.tick, ...action})
      return structuredClone(state)
    },
    get current() { return structuredClone(state) }
  }
}

export const createWorld = (directory, definition=primeWorld()) => session(directory, 'init', constitute(definition))
export const openWorld = directory => session(directory, 'look')
