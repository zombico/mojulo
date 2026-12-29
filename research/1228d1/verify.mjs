import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { planHydroChain } from '../../control/lib/graph/physics/hydro.js'
import { HYDRO_SCENARIOS, planHydroScene } from '../../control/lib/graph/views/science/hydro-view.js'
import { circleSides } from './curvature.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const { cards, counts, routes } = JSON.parse(read('Mojulo-Science-Inventory.json'))
const distinct = values => new Set(values).size
assert.equal(cards.length, 64)
assert.equal(distinct(cards.map(c => c.id)), cards.length)
assert.equal(distinct(cards.map(c => c.kind)), counts.kinds)
assert.equal(distinct(cards.flatMap(c => c.declared.map(s => JSON.stringify([c.kind, s])))), counts.kindScenarios)
assert.equal(cards.filter(c => c.webgpu).length, 9)
const sources = new Set()
for (const c of cards) {
  assert.equal(c.create.id, c.id)
  assert.ok(c.standard.created && c.standard.manifestMatched, c.id)
  if (c.webgpu) assert.equal(c.webgpu.manifest.kind, c.manifest)
  for (const ref of c.capability?.sources ?? []) sources.add(ref.split('#')[0])
}
for (const path of sources) assert.ok(read('../../control/' + path).length, path)
const capability = id => cards.find(c => c.id === id).capability.id
assert.equal(capability('science/eht-shadow'), 'legacy-disk')
assert.equal(capability('science/relativistic'), 'null-rays')
assert.equal(routes.find(r => r.question.change === 'bolt-glow').resolution.outcome, 'unsupported')

// Exercise the actual planner. A display scale change must preserve measurements.
assert.deepEqual([...HYDRO_SCENARIOS].sort(), ['dam','generator','penstock','plant','spillway','turbine'])
function plant(head, flow, scale = 1) {
  const chain = planHydroChain({ head, flow })
  for (const scenario of HYDRO_SCENARIOS) {
    const { stats, faces } = planHydroScene({ scenario, head, flow, scale })
    assert.equal(stats.scenario, scenario)
    assert.ok(faces.length > 0)
    assert.equal(stats.jetV, chain.jet.v)
    assert.equal(stats.rpm, chain.runner.rpm)
    assert.equal(stats.f, chain.generator.f)
    for (const stage of ['hydraulic', 'mech', 'elec'])
      assert.equal(stats.powerMW[stage], chain.power[stage] / 1e6)
  }
  return chain
}
const base = plant(60, 20)
const moreFlow = plant(60, 40)
const moreHead = plant(120, 20)
assert.equal(moreFlow.power.elec, 2 * base.power.elec)
assert.equal(moreHead.power.elec, 2 * base.power.elec)
assert.equal(moreFlow.jet.v, base.jet.v)
assert.ok(moreHead.jet.v > base.jet.v)
assert.deepEqual(plant(60, 20, 2), base)

// Verify the smallest sufficient contour over near, distant and subpixel views.
assert.equal(circleSides(30), 18)
assert.throws(() => circleSides(-1), RangeError)
assert.throws(() => circleSides(1, 0), RangeError)
for (const radius of [0, 0.2, 1, 8, 30, 170, 1500]) {
  for (const tolerance of [0.25, 0.5, 1]) {
    const n = circleSides(radius, tolerance)
    const gap = k => radius * (1 - Math.cos(Math.PI / k))
    assert.ok(n >= 3 && gap(n) <= tolerance + 1e-10)
    if (n > 3) assert.ok(gap(n - 1) > tolerance - 1e-10)
  }
}

// Assemble the same source order as the two builders and check JavaScript syntax.
// This does not build a rig, compile shaders or simulate a browser.
const AsyncFunction = (async () => {}).constructor
for (const [dir, files] of [
  ['', ['runtime.js', 'portrait.js', 'terrace.js', 'stage.js']],
  ['02/', ['../runtime.js', '../portrait.js', '../terrace.js', 'acting.js', 'shape.js', 'tresses.js', 'stage.js']]
]) {
  const iris = name => read('../1228c/' + dir + name)
  const code = files.map(iris).join('\n')
  assert.ok(iris('index.tpl').includes('/*source*/') && code.includes('__RIG__'))
  const body = code.replace("import * as T from 'three'", '')
  new AsyncFunction('T', '"use strict";\n' + body)
}
for (const [dir,script] of [
  ['science/', 'landing-check.mjs'], ['landing/', 'crossing.mjs'], ['landing/', 'verify.mjs'],
  ['relay/', 'relay.mjs'], ['door/', 'replay.mjs'], ['glassworks/', 'check.mjs'],
  ['aqueduct/', 'check.mjs'], ['phenomena/', 'check.mjs'],
  ['science/', 'check.mjs'], ['science/water/', 'check.mjs'], ['science/rulers/', 'check.mjs'], ['science/precision/', 'check.mjs'], ['science/unasked/', 'check.mjs'], ['science/math/', 'check.mjs'], ['robotics/01/', 'check.mjs'], ['product/01/', 'check.mjs'], ['roundness/','test.mjs'],
  ['../town-harvest/','check.mjs'], ['../town-harvest/','example.mjs']
]) execFileSync(process.execPath,[script],{cwd:new URL(dir,import.meta.url),stdio:'inherit'})
for (const example of ['dam','light','step','carry','bridge','relay','door','vault']) {
  const run = (name,input) => execFileSync(process.execPath,['compare.mjs',name],{
    cwd:new URL('science/',import.meta.url),input,encoding:'utf8'
  })
  const saved = run(example)
  assert.deepEqual(JSON.parse(run('replay',saved)),JSON.parse(saved))
}
console.log('1228d1: six legacy views and eight independent comparison round trips passed.')
