import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { build, sources } from './build.mjs'
import { replay } from './replay.mjs'
import measurements from './measurements.json' with { type: 'json' }

const pins = {
  bell: '686c07c4bf2ec0bfff865dc997e65c9195016b3bef10334100abf33ba79027f8',
  ward: '890a5b666ebcb426fd11806558ba36b55ef2600f8b798b425bc365b86666ba16'
}

// Run each release in its own module graph. Substitute only the glow texture's
// canvas in Node. The actual level construction supplies floor and collisions.
async function load(version, dir) {
  const url = id => pathToFileURL(join(dir,version + '-' + id + '.mjs'))
  for (const [name, js] of Object.entries(sources(version))) {
    if (name === 'three') continue
    const adapted = js.replace(/^import .*? from '([^']+)'/gm, (line,id) =>
      line.replace("'" + id + "'", JSON.stringify(url(id === 'three' ? 'three-core' : id).href)))
    const canvas = 'const document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}\n'
    writeFileSync(url(name),(name === 'slate' ? canvas : '') + adapted)
  }
  const [T, {machine}, {build}, {chapter}] = await Promise.all(
    ['three-core','machine','slate','chapter'].map(id => import(url(id))))
  const world = build(T,new T.Scene(),machine)
  if (world.field) {
    await world.field.ready
    assert.equal(world.field.lights,70)
    assert(world.field.texture.image.data.some(Boolean))
  }
  return { game: chapter(world,()=>{}), crowd: version === 'ward' && await import(url('ward')) }
}

// Count reachable ground samples at 10 cm spacing. No extrapolation to
// surface area, travel time, or the number of decisions a player notices.
function footprint(game, state) {
  game.restore(structuredClone(state))
  const queue = [[0,0]], visited = new Set(['0,0'])
  assert(!game.wall(0,0))
  for (const [x,z] of queue) {
    for (const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]) {
      const key = u + ',' + v
      if (visited.has(key)) continue
      visited.add(key)
      if (!game.wall(u/10,v/10)) queue.push([u,v])
    }
    assert(visited.size < 250000, 'Unbounded level')
  }
  return queue.length
}

const dir = mkdtempSync(join(tmpdir(),'kurotani-'))
try {
  const baseline = {}
  for (const [version,pin] of Object.entries(pins)) {
    assert.equal(createHash('sha256').update(build(version)).digest('hex'),pin,version)
    const {game,crowd} = await load(version,dir)
    const frames = replay(game)
    for (const key of ['quiet','duels',...measurements.map(m=>m.snapshot)]) {
      const {clock,parries,s:{p,e},flags,yaw} = frames[key]
      const pose = [clock,parries,p.x,p.z,p.hp,p.yaw,e.x,e.z,e.hp,yaw,flags]
      if (!crowd) baseline[key] = pose
      else assert.deepEqual(pose,baseline[key],key)
    }
    assert.equal(footprint(game, frames.quiet),crowd ? 79106 : 59591)
    console.log('PASS Kurotani',version,'offline build, toll return, both chime orders and original decisions')
    if (!crowd) continue
    const routes = replay(game,true)
    assert.equal(footprint(game,routes.quiet),79106)
    assert.equal(footprint(game,routes.duels),79648)
    assert.equal(crowd.residents.length,27)
    const cold = JSON.parse(JSON.stringify(routes.crossing))
    game.restore(cold)
    for (const i of [19,20,21]) {
      const at = tick => crowd.where(i,{...cold,clock:cold.sent+tick})
      assert(at(0)[0]>8)
      for (let tick=0;tick<=1600;tick++) {
        const [x,z] = at(tick)
        assert(!game.wall(x,z), 'Blocked porter ' + [i,tick,x,z])
      }
      assert(at(1600)[0]<4)
    }
    console.log('PASS Lantern Ward, two uses of one coil, ward counter and three porters after a cold return')
  }
  const total = key => measurements.reduce(([a,b],r)=>[a+r[key][0],b+r[key][1]],[0,0])
  assert.deepEqual(total('original'),[1462,1719830])
  assert.deepEqual(total('expanded'),[861,1556200])
  console.log('Checked five archived scene counts. No new GPU timings.')
} finally {
  rmSync(dir,{recursive:true,force:true})
}
