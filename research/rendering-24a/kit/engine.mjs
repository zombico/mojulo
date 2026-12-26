// Each evaluation sees only scalar facts and other decisions through read().
// A new instance is required for a new program or epoch.
export function machine(program, checkpoint = []) {
  const keys=Object.keys(program)
  // Caller pins the program and verifies the persisted trace before resuming.
  let last=new Map(checkpoint.map(({key,value,inputs}) =>
    [key,{value:scalar(value),inputs:new Map(Object.entries(inputs))}]))
  function assess(facts) {
    const next=new Map(),pending=new Set(),trace=[]
    function read(key) {
      if (!Object.hasOwn(program,key)) {
        if (!Object.hasOwn(facts,key)) throw Error('Undeclared input '+key)
        return scalar(facts[key])
      }
      if (pending.has(key)) throw Error('Cycle at '+key)
      if (next.has(key)) return next.get(key).value
      pending.add(key)
      const old=last.get(key)
      // Stop validating the old path at the first divergence. Re-execution
      // might take another branch and never request the remaining inputs.
      let trigger=null
      if (old) for (const [name,before] of old.inputs) {
        const after=read(name)
        if (!Object.is(before,after)) {trigger={name,before,after};break}
      }
      const ran=!old||!!trigger
      const inputs=new Map()
      const get=name=>{const v=read(name);inputs.set(name,v);return v}
      const entry=ran?{value:scalar(program[key](get)),inputs}:old
      pending.delete(key)
      next.set(key,entry)
      trace.push({key,ran,changed:!!old&&!Object.is(old.value,entry.value),trigger,
        value:entry.value,inputs:Object.fromEntries(entry.inputs)})
      return entry.value
    }
    const answers=Object.fromEntries(keys.map(key=>[key,read(key)]))
    last=next
    return {answers,trace}
  }
  return assess
}
function scalar(x) {
  if (x===null||typeof x==='boolean'||typeof x==='string'||Number.isFinite(x)) return x
  throw Error('Expected immutable primitive')
}

// No dependency tracking, no reuse, same authored rules.
export function full(program,facts) {
  const values=Object.create(null)
  function read(key) {
    if (Object.hasOwn(values,key)) return values[key]
    if (!Object.hasOwn(program,key)) {
      if (!Object.hasOwn(facts,key)) throw Error('Undeclared input '+key)
      return scalar(facts[key])
    }
    return values[key]=scalar(program[key](read))
  }
  for (const key of Object.keys(program)) read(key)
  return {...values}
}

// Only for a deterministic sandbox observation. A single-field reversion
// is a local counterfactual, never proof of all causes or permission to edit.
export function diagnose(before,after,observe) {
  const expected=observe(before),actual=observe(after)
  if (Object.is(expected,actual)) return []
  return Object.keys(after).filter(k=>!Object.is(before[k],after[k]) &&
    Object.is(expected,observe({...after,[k]:before[k]})))
}
