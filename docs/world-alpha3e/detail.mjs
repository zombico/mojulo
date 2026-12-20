import assert from 'node:assert/strict'
import {bays} from '../world-alpha1/design.mjs'
import {partitions} from '../../control/lib/world/partitions.js'

// A planning exercise on one published market. Counts are proposed accents.
// The authored targets are fixtures, not measurements of gaze or beauty.
export function study({resources}) {
  const {read,report} = partitions([{
    name:'marks', fields:['width','count'], compute:({width,count}) =>
      Array.from({length:count},(_,i) => width*(i+1)/(count+1))
  }],32)
  const options = [[0,0],[1,1],[2,2],[3,1],[1,3],[0,2],[2,0],[4,2],[2,4]]
  const sum = xs => xs.reduce((a,b) => a+b,0)
  function plan(probes,targets) {
    assert.equal(sum(probes),18)
    const pools = probes.map((n,i) => {
      assert(Number.isInteger(n) && n > 0 && n <= options.length)
      const width = resources[bays[i]].placement.width
      return options.slice(0,n).map(([edge,texture]) => ({
        edge:read('marks',{width,count:edge}),texture:read('marks',{width,count:texture}),
        error:(edge-targets[i][0])**2+(texture-targets[i][1])**2
      }))
    })
    let winner
    for (const a of pools[0]) for (const b of pools[1]) for (const c of pools[2]) {
      const row = [a,b,c]
      const expression = row.map(x => [x.edge.length,x.texture.length])
      if ([0,1].some(j => sum(expression.map(pair => pair[j])) > 6)) continue
      const error = sum(row.map(x => x.error))
      if (!winner || error < winner.error) winner = {probes,expression,error}
    }
    return winner
  }
  const equal = [[2,2],[2,2],[2,2]]
  const quiet = [[0,0],[4,2],[2,4]]
  const uniform = plan([6,6,6],equal)
  const limited = plan([6,6,6],quiet)
  const directed = plan([1,8,9],quiet)
  const reversed = plan([9,8,1],quiet)
  const revisited = plan([9,4,5],equal)
  assert.deepEqual(uniform.expression,equal)
  assert.deepEqual(revisited.expression,equal)
  assert(limited.error > directed.error)
  assert(reversed.error > directed.error)
  assert.deepEqual(directed.expression,quiet)
  const restraint = plan([9,4,5],[[0,0],[3,1],[1,3]])
  assert.deepEqual(restraint.expression,[[0,0],[3,1],[1,3]])
  return {uniform,limited,directed,reversed,revisited,restraint,marks:report().marks}
}
