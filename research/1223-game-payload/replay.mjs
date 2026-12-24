import { createHash } from 'node:crypto'
import { cpSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const here = dirname(fileURLToPath(import.meta.url))
const json = path => JSON.parse(readFileSync(path, 'utf8'))
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const suite = json(join(here, 'suite.json'))
const sources = json(join(here, 'sources.json'))
const args = process.argv.slice(2)
const ids = args.length ? args : Object.keys(suite).sort()
for (const id of ids) assert(Object.hasOwn(suite, id), 'Unknown study ' + id + ' (use 17 for 17–20)')
const files = {}
for (const [path, hash] of Object.entries(sources)) {
  const src = join(here, '../..', path)
  assert.equal(digest(src), hash, 'Changed input ' + path)
  files[basename(src)] = src
}
const temp = mkdtempSync(join(tmpdir(), 'game-payload-'))
function run(id) {
  const dir = join(temp, 'study' + id)
  cpSync(join(here, 'study' + id), dir, { recursive: true })
  if (['01','06','11'].includes(id)) {
    for (const name of ['kernel.js', 'cards.js']) cpSync(files[name], join(dir, name))
  }
  const support = {'11':'.','12':'.','13':'shop','14':'a','15':'a','16':'a'}[id]
  if (support) cpSync(files['groundfall.js'], join(dir, support, 'groundfall.js'))
  if (id === '15') {
    // Preserve the three nominal current crossings as controls for collapsing surfaces.
    const rows = json(join(temp, 'study14/results.json'))
    const traces = rows.filter(r => r.i === r.j && r.mode === 'auto' && r.sign === 1 && r.power === 1)
    assert.equal(traces.length, 3)
    writeFileSync(join(dir, 'prior/traces.json'), JSON.stringify(traces.map(({i, inputs, path}) => ({i, inputs, path}))))
  }
  const { commands, expected } = suite[id]
  for (const command of commands) {
    execFileSync(process.execPath, command.split(' '), { cwd: dir, stdio: ['ignore','ignore','inherit'] })
  }
  for (const [file, hash] of Object.entries(expected)) {
    assert.equal(digest(join(dir, file)), hash, id + '/' + file)
  }
  console.log(id, Object.keys(expected).length, 'outputs verified')
}
try {
  writeFileSync(join(temp, 'package.json'), '{"type":"module"}')
  const queue = new Set(ids.flatMap(id => id === '15' ? ['14','15'] : [id]))
  for (const id of queue) {
    try { run(id) }
    catch (err) { console.error(id, err.message, err.actual || ''); process.exitCode = 1 }
  }
} finally {
  if (process.env.KEEP_REPLAYS === '1') console.log('Replays saved in', temp)
  else rmSync(temp, { recursive: true, force: true })
}
