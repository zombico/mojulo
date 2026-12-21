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
