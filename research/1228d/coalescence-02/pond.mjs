// A relay time belongs to the geometry and propagation law. The deadline only
// changes what qualifies, and the viewing clock only changes the exposure.
import {machine} from '../../../docs/pcb-04/engine.mjs'
import {pond as relay} from '../moonseed/inherited/after/answer.mjs'
import {pond as wave} from '../moonseed/inherited/after/world.mjs'

export function pondRules(n) {
  const rules = {}
  for (let i = -1; i < n; i++) {
    rules['arrival:'+i] = read => {
      const pads = JSON.parse(read('pads'))
      if (i >= 0) pads.push(JSON.parse(read('site:'+i)))
      const state = relay({
        pads, stones: JSON.parse(read('stones')), speed: read('speed'),
        reach: read('reach'), t: Number.MAX_VALUE
      })
      return JSON.stringify(state.lit)
    }
    rules['score:'+i] = read => {
      const arrival = JSON.parse(read('arrival:'+i))
      if (i >= 0) arrival.pop() // The extra relay never scores.
      const limit = read('deadline')
      return arrival.filter(at => at !== null && at <= limit).length
    }
  }
  rules.choice = read => {
    let best = -1
    for (let i = 0; i < n; i++) if (read('score:'+i) > read('score:'+best)) best = i
    return best
  }
  return rules
}

export function pondFacts({pads, stones, speed, reach, sites, deadline}) {
  return {
    pads: JSON.stringify(pads), stones: JSON.stringify(stones), speed, reach, deadline,
    ...Object.fromEntries(sites.map((site,i) => ['site:'+i, JSON.stringify(site)]))
  }
}

// Keep a single program per installed set of options. A cold session always
// derives its timing from the pond. The handoff need never carry a trace.
export function garden(n) {
  const assess = machine(pondRules(n))
  return (world, mode='find') => {
    const o = structuredClone(world)
    if (o.sites.length !== n) throw Error('Reopen the garden after changing the number of sites')
    if (mode !== 'find' && !(Number.isInteger(mode) && mode >= -1 && mode < n)) throw Error('Unknown planting')
    const {answers,trace} = assess(pondFacts(o))
    const which = mode === 'find' ? answers.choice : mode
    const list = which < 0 ? o.pads : [...o.pads, o.sites[which]]
    const times = JSON.parse(answers['arrival:'+which])
    const ranking = [answers.choice,-1,...o.sites.keys()].map(site => ({site,count:answers['score:'+site]}))
    function expose(t) {
      const lit = times.map(at => at !== null && at <= t ? at : null)
      const pulses = list.map((p,i) => ({...p,at:lit[i]}))
        .filter(p => p.at !== null).sort((a,b) => a.at-b.at)
      const sources = [...o.stones.filter(p => p.at <= t),...pulses]
      const water = wave({...o,pads:list,stones:sources,t})
      const count = lit.slice(0,o.pads.length).filter(at => at !== null).length
      return {...water,lit,count,list,which,o:{...o,t},choice:which}
    }
    return {ranking,trace,expose}
  }
}
