import {sites,names,options} from '../moonseed/garden.mjs'
import {garden} from './pond.mjs'
export {sites,names}

const id = key => document.getElementById(key)
const visit = garden(sites.length)
let prepared, total=0

// Both controller and painter import the same instance. Seeking through time
// samples one prepared choice without invoking the planning rules again.
export function solve({deadline}) {
  const reach = Number(id('reach').value)
  const world = {...options,reach,deadline}
  const {ranking,trace} = visit(world)
  const ran = trace.filter(row=>row.ran).map(row=>row.key)
  const waves = ran.filter(key=>key.startsWith('arrival:')).length
  const counts = ran.filter(key=>key.startsWith('score:')).length
  total += waves
  id('metres').textContent = reach.toFixed(2)+' m'
  id('flows').textContent = waves+' / 4'
  id('counts').textContent = counts+' / 4'
  id('total').textContent = String(total)
  id('reason').textContent = waves
    ? 'Wave reach determines which neighbours can pass on the light.'
    : counts ? 'Same arrivals. The new moonset changes which flowers count.'
    : 'The pond and moonset are unchanged. Only the view needs to move.'
  prepared = {world}
  return ranking
}
export function outcome(t,mode,{deadline}) {
  if (prepared?.world.deadline !== deadline) solve({deadline})
  if (prepared.mode !== mode) {
    prepared.expose = visit(prepared.world,mode).expose
    prepared.mode = mode
  }
  return prepared.expose(t)
}

id('reach').oninput = () => id('deadline').dispatchEvent(new Event('input'))
id('follow').onclick = () => {
  id('find').click()
  id('deadline').dispatchEvent(new Event('input'))
}
