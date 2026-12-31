// Post-visit inspection of the room plans. Never edits a creator's recipe.
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { PIECES, footprintOf } from '../../../control/lib/graph/era/compose-dress.js'

const root = process.argv[2]
const mm = n => Math.round(n * 1000)

function measure(room, press, bench) {
  const p = footprintOf(press)
  const b = footprintOf(bench)
  const outside = Math.max(0, room.x - p.min[0], room.y - p.min[1],
    p.max[0] - room.x - room.w, p.max[1] - room.y - room.d)
  const overlap = [0, 1].map(i => Math.max(0, Math.min(p.max[i], b.max[i]) - Math.max(p.min[i], b.min[i])))
  return {
    clear: outside <= 1e-9 && PIECES.press.h * (press.scale ?? 1) <= room.h + 1e-9 && Math.min(...overlap) <= 1e-9,
    wallOverrunMm: mm(outside),
    ceilingOverrunMm: mm(Math.max(0, PIECES.press.h * (press.scale ?? 1) - room.h)),
    sharedFloorCm2: Math.round(overlap[0] * overlap[1] * 10000)
  }
}

function inspect(recipe) {
  if (recipe.kind !== 'stage' || !Array.isArray(recipe.props)) return null
  const press = recipe.props.find(p => p.kind === 'press')
  const bench = recipe.props.find(p => p.kind === 'workbench' && p.room === press?.room)
  const room = recipe.rooms.find(r => r.id === press?.room)
  if (!press || !bench || !room || press.level || bench.level || press.wall || bench.wall) return null
  const actual = measure(room, press, bench)
  // Keep both positions fixed. Test only the displayed bounds at 0.01 intervals.
  let largestClearScale = null
  for (let i = Math.round((press.scale ?? 1) * 100); i >= 25; --i) {
    const candidate = measure(room, { ...press, scale: i / 100 }, bench)
    if (candidate.clear) {
      largestClearScale = i / 100
      break
    }
  }
  return { press: footprintOf(press), bench: footprintOf(bench), room, ...actual, largestClearScale }
}

const output = {}
for (const slot of [1, 4, 7, 10]) {
  const folder = join(root, 'logs', String(slot))
  for (const file of readdirSync(folder).filter(f => /^recipe-\d+\.json$/.test(f)).sort()) {
    const bytes = readFileSync(join(folder, file))
    const recipe = createHash('sha256').update(bytes).digest('hex')
    output[slot + '-' + file.match(/\d+/)[0]] = { recipe, fit: inspect(JSON.parse(bytes)) }
  }
}
console.log(JSON.stringify(output, null, 2))
