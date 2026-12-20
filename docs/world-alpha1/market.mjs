// Frozen Study 46 observations. No geometry queries or renderer required.
import {readFileSync} from 'node:fs'
import {createWorld} from '../../control/lib/world/contracts.js'

const {cap, measurements, cases} = JSON.parse(readFileSync(new URL('market.json', import.meta.url)))
export const briefs = cases
export const bays = ['south', 'middle', 'north']
const reaches = [1.45, 1.75, 2.05, 2.35, 2.65, 2.95]
const widths = [1.9, 2.3, 2.7]
const slopes = [.21, .31, .41]
const trims = [.13, .32, .51]
const catalogue = measurements.map(rows => rows.map(([area, clearance, ...masks], id) => {
  const footprint = Math.floor(id / 9)
  const reach = reaches[Math.floor(footprint / 3)]
  const width = widths[footprint % 3]
  const slope = slopes[Math.floor(id / 3) % 3]
  const trim = trims[id % 3]
  return {footprint, reach, width, slope, trim, area, clearance, masks, hem: 2.94 - reach * slope - trim}
}))

function blocked(mask) {
  let count = 0
  for (; mask; mask &= mask - 1) count++
  return count
}

function local(shape, target) {
  return shape && shape.clearance >= 1.78 && shape.reach - 9.28 <= -6.49 &&
    Math.abs(shape.area - target) <= .600001 && shape.masks.every(m => blocked(m) <= 2)
}

function joint(row) {
  const hems = row.map(x => x.hem)
  return row.reduce((n, x) => n + x.area, 0) <= cap &&
    Math.max(...hems) - Math.min(...hems) <= .55 &&
    bays.every((_, i) => blocked(row.reduce((m, x) => m | x.masks[i], 0)) <= 2)
}

// Count full shapes independently of the recorded reference counts.
export function solve(goals) {
  const pools = catalogue.map((rows, i) => rows.filter(x => local(x, goals[i])))
  const footprints = new Set()
  let shapes = 0, first
  for (const a of pools[0]) for (const b of pools[1]) for (const c of pools[2]) {
    const row = [a,b,c]
    if (!joint(row)) continue
    footprints.add(row.map(x => x.footprint).join('/'))
    first ??= row
    shapes++
  }
  return {first, shapes, footprints: footprints.size}
}

export function market(targets, epoch) {
  const goals = [...targets]
  const resources = Object.fromEntries(bays.map(id => [id, {placement:null, shape:null, finish:null}]))
  return createWorld({world:'bellwater/s19/market', epoch, resources, validate(next) {
    const row = bays.map((id, i) => {
      const {placement, shape} = next[id]
      return catalogue[i].find(x => x.reach === placement?.reach && x.width === placement?.width &&
        x.slope === shape?.slope && x.trim === shape?.trim)
    })
    if (!row.every((x,i) => local(x, goals[i]))) return {ok:false, reason:'LOCAL'}
    if (!joint(row)) return {ok:false, reason:'ROW'}
    const hue = next.south.finish
    if (!['rust','ochre'].includes(hue) || !bays.every(id => next[id].finish === hue))
      return {ok:false, reason:'PALETTE'}
    return {ok:true, areas:row.map(x => x.area), exposedAllowance:cap - row.reduce((n,x) => n+x.area,0)}
  }})
}

export function alternatives(owner, row) {
  const layer = (field, select) => owner.fork(bays.map((resource,i) =>
    ({resource, field, value:select(row[i])})))
  const placement = layer('placement', ({reach,width}) => ({reach,width}))
  const shape = layer('shape', ({slope,trim}) => ({slope,trim}))
  const rust = layer('finish', () => 'rust')
  const ochre = layer('finish', () => 'ochre')
  return {placement, shape, rust, ochre}
}
