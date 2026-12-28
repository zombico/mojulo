import {readFileSync} from 'node:fs'
import * as T from '../../../control/public/vendor/three/three.core.min.js'
import {machine} from '../../../docs/pcb-04/engine.mjs'
import {createMission} from '../../1228b/src/mission.mjs'
import rules from '../gem/rules.js'
import {sample} from '../camera/sample.mjs'

const read = path => readFileSync(new URL(path,import.meta.url))
const field = name => new Int16Array(Uint8Array.from(read('../../1228b/data/'+name+'.bin')).buffer)
const heights = field('height'), relief = field('relief')
const source = JSON.parse(read('../gem/source.json'))
const rows = [1,2,3,4].flatMap(i => JSON.parse(read('../gem/desk/relay'+i+'.json')))
const {install,playCold,applyClaims} = rules
export function resume(visit) {
  const m = createMission(T,heights,relief,visit.rules)
  m.restore(structuredClone(visit))
  return m
}

export function discharge(warned=true) {
  const m = resume(source.visit)
  if (!warned) m.run.warning = null
  m.update(source.dt,source.choice)
  const issued = m.run.shells.some(s => s.heavy && s.start === m.run.time)
  return {visit:m.capture(),commands:structuredClone(rows),pulse:issued}
}

// The new policy asks for the shortest sufficient sequence in the installed
// ledger, breaking ties in author order. A cooling wish must preserve the slide.
export const hydraRules = {
  available(read) {
    if (!read('pulse')) return '[]'
    const book = install(JSON.parse(read('commands')))
    if (book.reject.length) throw Error('Rejected author command')
    const paths = [[]], choices = []
    for (const path of paths) {
      const state = playCold(book,path)
      if (!state) continue
      choices.push({path,claims:state.claims})
      for (const a of book.acts) if (a.from === state.token) paths.push([...path,a.to])
    }
    return JSON.stringify(choices)
  },
  route(read) {
    const need = []
    if (read('hot')) need.push('cool')
    if (read('refill') && !read('full')) need.push('charge')
    if (!need.length) return '[]'
    const choices = JSON.parse(read('available'))
    const best = choices.find(({claims}) => !claims.includes('brake') && need.every(x => claims.includes(x)))
    return JSON.stringify(best?.path ?? null)
  },
  lens(read) {
    return JSON.stringify(sample(read('director'))[read('frame')])
  }
}

export function hydraFacts(state,{refill=false,director='D',frame=7}={}) {
  const r = state.visit.state.run
  return {pulse:state.pulse,commands:JSON.stringify(state.commands),
    hot:r.heat > 0 || r.over > 0,full:r.boost === 1,refill,director,frame}
}

export function hydra() {
  const assess = machine(hydraRules)
  return (state,wish) => {
    const {answers,trace} = assess(hydraFacts(state,wish))
    const path = JSON.parse(answers.route)
    const view = JSON.parse(answers.lens)
    // No permission or no need. Neither condition consumes the event.
    if (!path?.length) return {state,path,view,trace,parts:[]}
    const change = playCold(install(state.commands),path,state.pulse)
    if (!change) throw Error('Invalid path')
    const mission = resume(state.visit)
    applyClaims(mission.run,change.claims)
    return {state:{...state,visit:mission.capture(),pulse:false},path,view,trace,parts:change.solids}
  }
}
