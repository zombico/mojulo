import {immutableData} from './contracts.js'

function check(ok, code) {
  if (!ok) throw Object.assign(new Error(code), {code})
}

const key = x => typeof x === 'string' && x.trim().length > 0
const scalar = x => x === null || typeof x === 'boolean' || typeof x === 'string' ||
  (Number.isFinite(x) && !Object.is(x,-0))

// One table per pure stage per dispatch. A stage receives only its declared
// scalar inputs. Any closed-over data must remain fixed for that dispatch.
export function partitions(stages, capacity) {
  check(Number.isSafeInteger(capacity) && capacity >= 0, 'CACHE_BUDGET')
  check(Array.isArray(stages) && stages.length, 'STAGES')
  const tables = new Map()
  for (const {name, fields, compute} of stages) {
    check(key(name) && !tables.has(name) && typeof compute === 'function', 'STAGE')
    check(Array.isArray(fields) && fields.length && fields.every(key) &&
      new Set(fields).size === fields.length, 'DEPENDENCIES')
    tables.set(name, {fields:[...fields], compute, cache:new Map(),
      counts:{computed:0, reused:0, evicted:0}})
  }

  function read(name, facts) {
    check(tables.has(name), 'UNKNOWN_STAGE')
    const {fields,compute,cache,counts} = tables.get(name)
    const values = fields.map(field => {
      check(Object.hasOwn(facts,field), 'MISSING_DEPENDENCY')
      const value = facts[field]
      check(scalar(value), 'INVALID_DEPENDENCY')
      return value
    })
    const id = JSON.stringify(values)
    if (cache.has(id)) {
      const result = cache.get(id)
      cache.delete(id)
      cache.set(id,result)
      counts.reused++
      return result
    }
    const input = Object.freeze(Object.fromEntries(fields.map((field,i) => [field,values[i]])))
    const result = immutableData(compute(input))
    counts.computed++
    if (capacity) {
      if (cache.size === capacity) {
        cache.delete(cache.keys().next().value)
        counts.evicted++
      }
      cache.set(id,result)
    }
    return result
  }

  const report = () => immutableData(Object.fromEntries(Array.from(tables,
    ([name,{fields,counts}]) => [name,{fields,...counts}])))
  return Object.freeze({read,report})
}
