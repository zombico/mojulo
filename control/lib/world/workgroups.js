import {partitions} from './partitions.js'
import {immutableData} from './contracts.js'

function check(ok, code) {
  if (!ok) throw Object.assign(new Error(code), {code})
}

const positive = n => Number.isSafeInteger(n) && n > 0
const key = s => typeof s === 'string' && s.trim().length > 0
const address = (resource, field) => JSON.stringify([resource, field])

// Keep at most K views per group and K globally. The order is total even on ties.
function retain(list, item, limit) {
  let i = list.length
  while (i && (list[i-1].score > item.score ||
    (list[i-1].score === item.score && list[i-1].lane > item.lane))) i--
  if (i >= limit) return
  list.splice(i, 0, item)
  if (list.length > limit) list.pop()
}

// Trusted synchronous kernels only. Returning null rejects a lane. A failed
// verification consumes one slot. The caller alone can publish a winning view.
export function dispatch(owner, instruction, kernel) {
  const command = immutableData(instruction)
  check(command?.version === 1 && command.reduce === 'min' &&
    key(command.op) && command.op === kernel.op, 'INSTRUCTION')
  const {base, binding, writes, budget, params} = command
  const {world, epoch, revision, resources} = owner.snapshot()
  check(base?.world === world && base.epoch === epoch && base.revision === revision, 'STALE')
  check(binding && key(binding.revision) && key(binding.units) &&
    JSON.stringify(binding) === JSON.stringify(immutableData(kernel.binding)), 'BINDING')
  check(positive(budget?.lanes) && positive(budget.width) &&
    positive(budget.finalists) && budget.finalists <= budget.lanes, 'BUDGET')
  check(Array.isArray(writes) && writes.length, 'SCOPE')
  const allowed = new Set()
  for (const pair of writes) {
    check(Array.isArray(pair) && pair.length === 2, 'SCOPE')
    const [r,f] = pair
    check(key(r) && key(f) && Object.hasOwn(resources,r) && Object.hasOwn(resources[r],f), 'SCOPE')
    allowed.add(address(r,f))
  }
  check(allowed.size === writes.length, 'SCOPE')

  const shared = kernel.stages === undefined ? null : partitions(kernel.stages, budget.entriesPerStage)
  const {count, expand, evaluate, verify} = shared
    ? kernel.prepare(params, resources, shared.read)
    : kernel.prepare(params, resources)
  check(Number.isSafeInteger(count) && count >= 0 && count <= budget.lanes, 'CAPACITY')
  check([expand,evaluate,verify].every(fn => typeof fn === 'function'), 'KERNEL')
  const {width, finalists} = budget
  const best = []
  let eligible = 0, groups = 0
  for (let start = 0; start < count; start += width) {
    const local = []
    groups++
    for (let lane = start; lane < Math.min(start + width, count); lane++) {
      const edits = expand(lane)
      check(Array.isArray(edits) && edits.length && edits.every(e =>
        allowed.has(address(e.resource,e.field))), 'WRITE')
      const view = owner.fork(edits, base)
      const score = evaluate(owner.preview(view), lane)
      if (score === null) continue
      check(Number.isFinite(score), 'SCORE')
      eligible++
      retain(local, {lane, score, view}, finalists)
    }
    for (const item of local) retain(best, item, finalists)
  }

  const attempts = []
  let winner
  for (const item of best) {
    const {view, lane, score} = item
    const ok = verify(owner.preview(view), lane)
    check(typeof ok === 'boolean', 'VERDICT')
    attempts.push({lane, score, ok})
    if (ok) {
      winner = item
      break
    }
  }
  check(owner.snapshot().revision === revision, 'STALE')
  const receipt = immutableData({command, groups, evaluated:count, eligible,
    rejected:count-eligible, attempts, winner:winner?.lane ?? null,
    ...(shared ? {stages:shared.report()} : {})})
  return Object.freeze({view:winner?.view, receipt})
}
