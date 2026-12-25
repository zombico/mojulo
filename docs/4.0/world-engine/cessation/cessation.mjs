// Serial, immutable transitions for one trusted host. Inputs are canonical versioned keys.
export function empty() {
  return {events: [], receipts: []}
}

function key(value) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError('Expected a nonempty key')
  return value
}

// Only a host event can open a finite batch. Persist the resulting state before dispatch.
export function admit(state, {id, demand, budget}) {
  key(id)
  if (state.events.some(e => e.id === id)) return {state, work: []}
  if (!Number.isSafeInteger(budget) || budget < 0) throw new RangeError('Invalid budget')
  const needed = [...new Set(demand.map(key))]
  const known = new Set(state.receipts.map(r => r.key))
  const missing = needed.filter(k => !known.has(k))
  const pending = missing.slice(0, budget)
  const event = {id, pending, deferred: missing.slice(budget), failed: []}
  return {
    state: {...state, events: [...state.events, event]},
    work: pending.map(k => ({id, key: k}))
  }
}

// A result consumes its ticket. Failure is terminal for this event.
// The host validates evidence against the ticket before marking it successful.
export function settle(state, ticket, result) {
  const {id, key: k} = ticket
  const event = state.events.find(e => e.id === id)
  if (!event?.pending.includes(k)) return state
  const valid = result?.ok === true && result.value !== undefined
  const updated = {...event, pending: event.pending.filter(v => v !== k),
    failed: valid ? event.failed : [...event.failed, k]}
  const receipts = valid && !state.receipts.some(r => r.key === k)
    ? [...state.receipts, {key: k, value: structuredClone(result.value)}] : state.receipts
  return {events: state.events.map(e => e === event ? updated : e), receipts}
}

// Validate finite dependency graphs at admission, including dormant branches.
// Entries are [node, dependency[]]. Terminals have empty dependency lists.
export function checkGraph(entries) {
  const graph = new Map(entries)
  if (graph.size !== entries.length) throw new Error('Duplicate node')
  const count = new Map(), parents = new Map()
  for (const [name, deps] of graph) {
    key(name)
    count.set(name, deps.length)
    for (const dep of deps) {
      if (!graph.has(dep)) throw new Error('Unknown dependency')
      if (!parents.has(dep)) parents.set(dep, [])
      parents.get(dep).push(name)
    }
  }
  const ready = [...graph.keys()].filter(name => count.get(name) === 0)
  for (const done of ready) {
    for (const parent of parents.get(done) ?? []) {
      count.set(parent, count.get(parent) - 1)
      if (count.get(parent) === 0) ready.push(parent)
    }
  }
  if (ready.length !== graph.size) throw new Error('Cyclic dependency')
  return ready
}
