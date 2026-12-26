// One synchronous owner per world. Only publication advances the Prime revision.
// Resources and fields are opaque keys, never paths into a JavaScript object.
function requireThat(ok, code) {
  if (!ok) throw Object.assign(new Error(code), {code})
}

function key(value) {
  requireThat(typeof value === 'string' && value.trim().length > 0, 'INVALID_KEY')
  return value
}

function record(value) {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
}

// Immutable, canonical JSON makes property equality independent of insertion order.
function data(value, stack = new Set()) {
  if (value === null || ['string', 'boolean'].includes(typeof value) || Number.isFinite(value)) return value
  requireThat(!stack.has(value) && (Array.isArray(value) || record(value)), 'INVALID_DATA')
  stack.add(value)
  let result
  if (Array.isArray(value)) {
    requireThat(Object.keys(value).length === value.length, 'INVALID_DATA')
    result = Array.from(value, item => data(item, stack))
  } else {
    result = Object.fromEntries(Object.keys(value).sort().map(k => [k, data(value[k], stack)]))
  }
  stack.delete(value)
  return Object.freeze(result)
}

function fieldOf(resources, resource, field) {
  requireThat(Object.hasOwn(resources, key(resource)) &&
    Object.hasOwn(resources[resource], key(field)), 'UNKNOWN_FIELD')
  return resources[resource][field]
}

const address = (resource, field) => JSON.stringify([resource, field])
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export function createWorld({world, epoch, resources, validate}) {
  key(world)
  key(epoch)
  requireThat(typeof validate === 'function' && record(resources), 'INVALID_WORLD')
  let prime = data(resources)
  for (const [id, fields] of Object.entries(prime)) {
    key(id)
    requireThat(record(fields), 'INVALID_RESOURCE')
    Object.keys(fields).forEach(key)
  }

  let revision = 0
  let serial = 0
  let busy = false
  const views = new WeakMap()
  const observations = new WeakSet()
  const stamp = () => ({world, epoch, revision})
  const snapshot = () => Object.freeze({...stamp(), resources: prime})

  function current(view) {
    requireThat(views.has(view), 'FOREIGN_VIEW')
    requireThat(view.revision === revision, 'STALE')
    return views.get(view)
  }

  function viewOf(changes) {
    const view = Object.freeze({...stamp(), id: ++serial, changes: Object.freeze([...changes.values()])})
    views.set(view, changes)
    return view
  }

  function fork(edits = [], base = stamp()) {
    requireThat(base.world === world && base.epoch === epoch && base.revision === revision, 'STALE')
    requireThat(Array.isArray(edits), 'INVALID_EDIT')
    const changes = new Map()
    const source = serial + 1
    for (const {resource, field, value} of edits) {
      const before = fieldOf(prime, resource, field)
      const id = address(resource, field)
      requireThat(!changes.has(id), 'DUPLICATE')
      changes.set(id, Object.freeze({resource, field, before, value: data(value), source}))
    }
    return viewOf(changes)
  }

  // A selection is all writes from one view, or explicit [resource, field] pairs.
  function compose(selections) {
    requireThat(Array.isArray(selections), 'INVALID_SELECTION')
    const merged = new Map()
    for (const {view, pick} of selections) {
      const source = current(view)
      requireThat(pick === undefined || Array.isArray(pick), 'INVALID_SELECTION')
      const ids = pick === undefined ? source.keys() : pick.map(pair => {
        requireThat(Array.isArray(pair) && pair.length === 2, 'INVALID_SELECTION')
        return address(key(pair[0]), key(pair[1]))
      })
      for (const id of ids) {
        requireThat(source.has(id), 'MISSING_EDIT')
        const change = source.get(id)
        if (merged.has(id)) {
          requireThat(equal(merged.get(id).value, change.value), 'CONFLICT')
        } else merged.set(id, change)
      }
    }
    return viewOf(merged)
  }

  function read(view, resource, fields) {
    const changes = current(view)
    requireThat(Array.isArray(fields) && fields.length && new Set(fields).size === fields.length, 'INVALID_FIELDS')
    const value = Object.fromEntries(fields.map(field => {
      const initial = fieldOf(prime, resource, field)
      const edit = changes.get(address(resource, field))
      return [field, edit ? edit.value : initial]
    }))
    const observation = Object.freeze({...stamp(), view: view.id, resource, value: Object.freeze(value)})
    observations.add(observation)
    return observation
  }

  // Reuse raw observations only. A derived result needs every input checked.
  function matches(view, observation) {
    current(view)
    if (!observations.has(observation) || observation.revision !== revision) return false
    const {resource, value} = observation
    return equal(value, read(view, resource, Object.keys(value)).value)
  }

  // Speculative resources only. Publication still requires the validator.
  function preview(view) {
    current(view)
    const next = {...prime}
    const touched = new Set()
    for (const {resource, field, value} of view.changes) {
      if (!touched.has(resource)) next[resource] = {...prime[resource]}
      next[resource][field] = value
      touched.add(resource)
    }
    for (const id of touched) Object.freeze(next[id])
    return Object.freeze(next)
  }

  function publish(view) {
    requireThat(!busy, 'REENTRANT')
    const next = preview(view)
    requireThat(view.changes.length > 0, 'EMPTY')
    busy = true
    try {
      const verdict = validate(next)
      requireThat(record(verdict) && typeof verdict.ok === 'boolean', 'INVALID_VERDICT')
      const evidence = data(verdict)
      const result = Object.freeze({...stamp(), ok: evidence.ok, evidence,
        changes: view.changes, nextRevision: revision + Number(evidence.ok)})
      if (evidence.ok) {
        prime = next
        revision++
      }
      return result
    } finally {
      busy = false
    }
  }

  return Object.freeze({snapshot, fork, compose, read, matches, preview, publish})
}

// S19 state keys identify surfaces only inside their physical export.
// The enclosing world and epoch are supplied by the owner, never inferred here.
export function surfaceAddress({physicalRevision, stateKey}) {
  return JSON.stringify(['surface', key(physicalRevision), key(stateKey)])
}

// Share the same canonical, immutable JSON boundary with instruction dispatch.
export {data as immutableData}
