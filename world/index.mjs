import { resolve } from 'node:path'
import { dispatch } from './host.mjs'

function session(directory, op) {
  const root = resolve(directory)
  let state = dispatch(root, {op})
  return {
    look() {
      state = dispatch(root, {op:'look'})
      return structuredClone(state)
    },
    act(action) {
      if (!['walk','review','step','pilot','river'].includes(action?.op)) throw Error('Invalid action')
      state = dispatch(root, {tick:state.tick, ...action})
      return structuredClone(state)
    },
    get current() { return structuredClone(state) }
  }
}

export const createWorld = directory => session(directory, 'init')
export const openWorld = directory => session(directory, 'look')
