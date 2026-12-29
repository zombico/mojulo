import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const root = new URL('../../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
function run(dir, command, ...args) {
  console.log('\n' + dir, ...args)
  const result = spawnSync(command, args, {
    cwd: fileURLToPath(new URL(dir, root)), stdio: 'inherit',
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const node = process.execPath
// These focused checks run directly from an uninstalled Node 24 checkout.
const consolidated = process.argv.includes('--consolidated')
const b = process.argv.includes('--1228b')
const authoring = process.argv.includes('--gauntlet')
if (authoring || b || consolidated) {
  run('research/1228a/', node, 'verify.mjs')
  run('research/1228a/gauntlet/', node, 'verify.mjs')
  console.log('Keeper continuity and playable choices verified.')
}
if (b || consolidated) {
  run('world/render/', node, 'surface-budget.test.mjs')
  run('research/virtual-gpu-1228/', node, 'check.mjs')
  run('research/virtual-gpu-1228/', node, 'merit-check.mjs')
  run('world/level/', node, 'motion.test.mjs')
  run('research/harvest-01/', node, 'verify.mjs')
  run('research/virtual-gpu-1228/', node, 'verify-1228b.mjs')
  run('research/1228b/', node, 'verify.mjs')
  run('research/1228b/', node, 'footing-check.mjs')
  run('research/1228b/star-platinum-01/', node, 'verify.mjs')
  run('research/1228b/star-platinum-02/', node, 'verify.mjs')
  run('research/1228b/star-platinum-03/', node, 'verify.mjs')
  run('research/1228b/star-platinum-04/', node, 'verify.mjs')
  run('research/1228b/star-platinum-05/', node, 'verify.mjs')
  run('research/1228b/star-platinum-06/', node, 'verify.mjs')
  run('research/1228b/star-platinum-07/', node, 'verify.mjs')
  run('research/1228b/', node, 'check-handoff.mjs')
  console.log('1228b authoring, view budget, mission and revision checks passed.')
}
const e = process.argv.includes('--1228e')
if (e) run('research/1228e/', node, 'verify.mjs')
const d1 = process.argv.includes('--1228d1')
if (d1) run('research/1228d1/', node, 'verify.mjs')
const d = process.argv.includes('--1228d')
if (d) run('research/1228d/', node, 'verify.mjs')
if ((authoring || b || d || d1 || e) && !consolidated) process.exit(0)

run('docs/forward-context/isa/', node, '--test', 'conformance.test.mjs')
run('docs/world-alpha1/', node, 'replay.mjs')
run('docs/world-masonry/', node, 'layout.test.mjs')
run('docs/world-alpha4m/', process.env.PYTHON || 'python3', '-m', 'unittest', 'test_store')

// Check archived measurements separately from live tests. No renderer or patron generation here.
const { frames, audit } = JSON.parse(read('docs/world-alpha6f/results.json'))
assert.equal(frames.length, 5)
assert.ok(frames.every(f => f.E.extra > 0 && f.E.extra <= f.D.extra))
assert.ok(frames[0].E.extra < frames[0].D.extra)
assert.equal(frames.at(-1).E.error, 0)
assert.equal(audit.hits, 120)
assert.ok(audit.maxError >= 0 && audit.maxError < 1e-6 && audit.seamError >= 0 && audit.seamError < 1e-6)

const dir = 'docs/authority-09/'
for (const line of read(dir+'frozen.sha256').trim().split('\n')) {
  const [digest, path] = line.split(/\s+/)
  assert.equal(createHash('sha256').update(read(dir+path)).digest('hex'), digest, path)
}
const curves = read(dir+'curves.csv').trim().split('\n').slice(1).map(line => line.split(','))
for (const [method, expected] of [['active', [7,15]], ['random', [10,29]]]) {
  const rows = curves.filter(([m,f]) => m === method && f === 'stable')
  assert.equal(rows.length, 41)
  rows.forEach((r,i) => assert.equal(Number(r[2]), i))
  const crossings = [0.8,0.9].map(t => rows.findIndex((_,i) => rows.slice(i).every(r => Number(r[3]) >= t)))
  assert.deepEqual(crossings, expected, method)
}
console.log('Archived cliff and synthetic preference evidence checked.')
run('control/', node, 'node_modules/vitest/vitest.mjs', 'run', 'lib/world/', 'lib/graph/paint-2d/', 'lib/graph/publication/', 'lib/graph/neo-rembrandt/')

// Verify the actual handoff bytes, independently of browser rendering.
assert.equal(read('docs/cosmos-composition/mandala/Mandala.html'), read('docs/forward-context/Mandala.html'))
for (const [source, destination] of [['branch2/last-orange.html','Mojulo'], ['control2/index.html','Control']]) {
  assert.equal(read('docs/transfer-01/commission/'+source), read('docs/transfer-01/succession/'+destination+'/before/index.html'))
}
const {scheduler} = await import('../world-alpha6h/policy.mjs')
for (const forecast of [true,false]) {
  const policy = scheduler(0, forecast)
  const input = {pos:[0,0,0], heading:0, pitch:0, revision:1, contact:null}
  let reviews = 0
  function step(change, reason) {
    Object.assign(input, change)
    const result = policy.tick({...input}, q => {
      reviews++
      return [{score:0,reason:q.contact ? 'contact' : 'hold'}]
    })
    assert.equal(result.reason, reason)
    assert.equal(result.cognitive, reviews)
    assert.equal(result.mask, input.contact ? 'H' : 'L')
    return result
  }
  step({}, 'start')
  for (let i=2;i<=48;i++) assert.equal(step({}, null).world, i)
  step({}, 'deadline')
  step({contact:[1,2]}, 'contact')
  step({contact:null}, 'release')
  step({revision:2}, 'revision')
  const last = step({heading:1}, 'cut')
  assert.equal(last.world,53)
  assert.equal(last.branch > 0, forecast)
}
console.log('Mandala, successor inputs and observation clock interrupts verified.')

// Keep the original baseline usable independently of the Node 24 research suite.
if (process.argv.includes('--consolidated')) {
  const python = process.env.PYTHON || 'python3'
  run('docs/4.0/world-engine/', node, '--test', 'cessation/cessation.test.mjs')
  run('docs/4.0/world-engine/', python, '-B', 'verify.py')
  run('docs/4.0/world-engine/', python, '-B', 'regression.py')
  run('research/1223-bellwater/', python, '-B', 'test.py')
  run('research/1224-consolidated/', python, '-B', 'check-gravity.py')
  run('research/cascade/', 'bash', 'check.sh')
  run('world/', node, 'verify.mjs', '--control', '--pcb')
  run('research/1223-game-payload/', node, 'replay.mjs')
  console.log('Consolidated 4.0 research checks passed.')
}
