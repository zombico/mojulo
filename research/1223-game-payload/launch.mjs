// Prepare an independent commission outside this checkout. Never run the designer or evaluator here.
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const here = dirname(fileURLToPath(import.meta.url))
const pins = JSON.parse(readFileSync(join(here, 'sources.json'), 'utf8'))
const id = process.argv[2]
const files = ['cards.js', 'kernel.js'].map(name => {
  const path = 'control/lib/graph/gameworld/feel/' + name
  const source = join(here, '../..', path)
  assert.equal(createHash('sha256').update(readFileSync(source)).digest('hex'), pins[path], path)
  return { source, name }
})
const dir = mkdtempSync(join(tmpdir(), 'payload-commission-'))
writeFileSync(join(dir, 'package.json'), '{"type":"module"}\n')
for (const { source, name } of files) copyFileSync(source, join(dir, name))
const { POLES } = await import(pathToFileURL(join(dir, 'cards.js')))
if (!Object.hasOwn(POLES, id)) {
  const { rmSync } = await import('node:fs')
  rmSync(dir, { recursive: true })
  console.error('Choose a card from', Object.keys(POLES).join(', '))
  process.exitCode = 1
} else {
  const brief = readFileSync(join(here, 'commission.md'), 'utf8')
  writeFileSync(join(dir, 'BRIEF.md'), brief + '\nAssigned body — ' + id + ' (' + POLES[id].name + ')\n')
  console.log(dir)
}
