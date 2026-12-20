// Logical time, driven explicitly by a single owner. No wall time or timers.
// step(state, tick, resources) returns a detached next simulation state.
function check(ok, code) {
  if (!ok) throw Object.assign(new Error(code), {code})
}

function count(n) {
  check(Number.isSafeInteger(n) && n >= 0, 'INVALID_COUNT')
  return n
}

function updated(n, delta) {
  return count(n + count(delta))
}

export function createClocks({owner, initial, step, spacing, maxPause = 0}) {
  count(spacing)
  count(maxPause)
  check(typeof step === 'function', 'INVALID_STEP')
  let state = structuredClone(initial)
  let world = 0, cognitive = 0, speculative = 0, paused = 0
  let moments = 0, lastClose = null, active = null, busy = false
  const revision = () => owner.snapshot().revision
  const ready = () => lastClose === null || world - lastClose >= spacing

  function status() {
    return {
      world, revision:revision(), cognitive, speculative, paused, moments, lastClose,
      eligible:!active && ready(),
      active:active && {id:moments, world:active.world, revision:active.revision,
        work:cognitive-active.start, pauseLeft:active.pauseLeft, branches:active.branches.size}
    }
  }

  function read() {
    return {...status(), state:structuredClone(state)}
  }

  function open({pause = 0} = {}) {
    check(!busy && !active, 'BUSY')
    check(ready(), 'SPACING')
    check(count(pause) <= maxPause, 'PAUSE_LIMIT')
    const start = cognitive
    cognitive = updated(cognitive, 1)
    moments++
    // One unit pays for opening a review. No automatic work between reviews.
    active = {start, world, revision:revision(), pauseLeft:pause, branches:new Map()}
    return Object.freeze({id:moments, world, revision:active.revision})
  }

  function requireOpen() {
    check(!busy, 'BUSY')
    check(active, 'NO_MOMENT')
  }

  function fresh() {
    requireOpen()
    check(world === active.world && revision() === active.revision, 'STALE_MOMENT')
  }

  function think(units) {
    requireOpen()
    cognitive = updated(cognitive, units)
  }

  // Stage a whole batch on a copy. A failed step leaves all clocks unchanged.
  function simulate(source, tick, ticks, resources) {
    const end = updated(tick, ticks)
    const base = revision()
    busy = true
    try {
      let draft = structuredClone(source)
      for (let i=tick; i<end; i++) {
        draft = step(draft, i, resources)
        check(draft !== undefined && typeof draft?.then !== 'function', 'INVALID_STATE')
      }
      check(revision() === base, 'OWNER_CHANGED')
      return structuredClone(draft)
    } finally {
      busy = false
    }
  }

  // Host pulses consumed by a hold are never replayed as catch-up ticks.
  function advance(pulses) {
    check(!busy, 'BUSY')
    const skip = Math.min(count(pulses), active?.pauseLeft ?? 0)
    const ticks = pulses - skip
    const total = updated(paused, skip)
    if (ticks) state = simulate(state, world, ticks, owner.snapshot().resources)
    world += ticks
    paused = total
    if (active) active.pauseLeft -= skip
    return ticks
  }

  function branch(view) {
    fresh()
    const resources = owner.preview(view)
    const handle = Object.freeze({moment:moments, id:active.branches.size+1, base:world})
    active.branches.set(handle, {view, resources, tick:world, state:structuredClone(state)})
    return handle
  }

  function lookup(handle) {
    requireOpen()
    check(active.branches.has(handle), 'FOREIGN_BRANCH')
    return active.branches.get(handle)
  }

  function forecast(handle, ticks) {
    const b = lookup(handle)
    const total = updated(speculative, ticks)
    if (ticks) b.state = simulate(b.state, b.tick, ticks, b.resources)
    b.tick += ticks
    speculative = total
    return {tick:b.tick, state:structuredClone(b.state)}
  }

  function close() {
    requireOpen()
    const receipt = Object.freeze({moment:moments, start:active.world, end:world,
      work:cognitive-active.start, branches:active.branches.size, revision:revision()})
    lastClose = world
    active = null
    return receipt
  }

  // Only proposed properties transfer. Forecast time and state never become Prime.
  function commit(handle) {
    fresh()
    const {view} = lookup(handle)
    let receipt
    busy = true
    try {
      receipt = owner.publish(view)
    } finally {
      busy = false
    }
    return {receipt, moment:receipt.ok ? close() : null}
  }

  return Object.freeze({status, read, advance, open, think, branch, forecast, close, commit})
}
