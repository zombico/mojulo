// A concept world is a snapshot and simultaneous transition rules. The JSON
// is the replayable source. No clock, random input, storage or renderer.
const numeric = {
  '+': (a, b) => a + b, '-': (a, b) => a - b,
  '*': (a, b) => a * b, '/': (a, b) => a / b,
  min: Math.min, max: Math.max, pow: Math.pow,
};
const comparisons = {
  '<': (a, b) => a < b, '<=': (a, b) => a <= b,
  '>': (a, b) => a > b, '>=': (a, b) => a >= b,
};

function record(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error(label + ' must be an object.');
  return Object.keys(value);
}

// Compile only this small expression language. Type-check both arms even
// when the run never visits one of them. Evaluate only the selected arm.
function transitions(initial, next, dependencies) {
  let remaining = 256, reads;
  function compile(expr, type, depth = 0) {
    if (--remaining < 0 || depth > 16) throw Error('Model exceeds 256 expression nodes or depth 16.');
    if (typeof expr === 'string') {
      if (!Object.hasOwn(initial, expr)) throw Error('Unknown state variable: ' + expr);
      if (typeof initial[expr] !== type) throw Error('Expected ' + type + ' variable: ' + expr);
      reads?.add(expr);
      return state => state[expr];
    }
    if (!Array.isArray(expr)) {
      if (typeof expr !== type || (type === 'number' && !Number.isFinite(expr)))
        throw Error(type === 'number' ? 'Expected a finite number.' : 'Expected a boolean.');
      return () => expr;
    }
    const op = expr[0];
    if (typeof op !== 'string' || expr.length !== (op === 'if' ? 4 : op === 'not' ? 2 : 3))
      throw Error('Expected [operator, ...arguments] with the correct arity.');
    const arg = (index, expected) => compile(expr[index], expected, depth + 1);
    if (op === 'if') {
      const test = arg(1, 'boolean'), yes = arg(2, type), no = arg(3, type);
      return state => test(state) ? yes(state) : no(state);
    }
    if (type === 'boolean' && op === 'not') {
      const a = arg(1, 'boolean');
      return state => !a(state);
    }
    if (type === 'boolean' && (op === 'and' || op === 'or')) {
      const a = arg(1, 'boolean'), b = arg(2, 'boolean');
      return state => op === 'and' ? a(state) && b(state) : a(state) || b(state);
    }
    const ops = type === 'number' ? numeric : comparisons;
    if (!Object.hasOwn(ops, op)) throw Error('Unsupported ' + type + ' operator: ' + op);
    const a = arg(1, 'number'), b = arg(2, 'number');
    return state => {
      const value = ops[op](a(state), b(state));
      if (type === 'number' && !Number.isFinite(value)) throw Error('Non-finite result from ' + op);
      return value;
    };
  }

  const keys = record(next, 'next');
  if (!keys.length) throw Error('Supply at least one next rule.');
  return keys.map(name => {
    if (!Object.hasOwn(initial, name)) throw Error('Undeclared next variable: ' + name);
    if (dependencies) dependencies.set(name, reads = new Set());
    return [name, compile(next[name], typeof initial[name])];
  });
}

function prepare(model, dependencies) {
  for (const key of record(model, 'model')) {
    if (!['initial', 'next', 'steps', 'every'].includes(key)) throw Error('Unknown model field: ' + key);
  }
  const { initial, next, steps } = model;
  if (!Number.isInteger(steps) || steps < 0 || steps > 10000) throw Error('Use 0–10000 integer steps.');
  const { every = Math.max(1, Math.ceil(steps / 100)) } = model;
  if (!Number.isSafeInteger(every) || every < 1 || Math.ceil(steps / every) > 100)
    throw Error('Use a positive integer every yielding at most 100 intervals, or omit it.');
  const names = record(initial, 'initial');
  if (!names.length || names.length > 32) throw Error('Declare 1–32 initial variables.');
  for (const name of names) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(name) || Object.hasOwn(Object.prototype, name))
      throw Error('Invalid variable name: ' + name);
    if (!Number.isFinite(initial[name]) && typeof initial[name] !== 'boolean')
      throw Error('Expected a finite number or boolean for ' + name);
  }

  return { names, initial, steps, every, rules: transitions(initial, next, dependencies) };
}

function run({ initial, steps, every, rules }, offset = 0, capture) {
  let state = { ...initial };
  const trace = [{ step: offset, state }];
  capture?.(offset, state);
  for (let step = 1; step <= steps; step++) {
    const updated = { ...state };
    for (const [name, read] of rules) {
      try { updated[name] = read(state); }
      catch (err) { throw Error('Step ' + (offset + step) + ', ' + name + ': ' + err.message); }
    }
    state = updated;
    const absolute = offset + step;
    capture?.(absolute, state);
    if (absolute % every === 0 || step === steps) trace.push({ step: absolute, state });
  }
  return { ok: true, steps, every, trace };
}

export function simulateConcept(model) {
  return run(prepare(model));
}

const format = 'mojulo-concept-1';
const pick = (data, names) => Object.fromEntries(names.map(name => [name, data[name]]));
const label = value => typeof value === 'string' && value.trim() && value.length <= 160;

function contract(input, resume) {
  const keys = ['model', 'at', 'observe', 'stepUnit', 'units', 'assumptions'];
  if (resume) keys.push('format');
  if (record(input, 'handoff').some(key => !keys.includes(key)) ||
      keys.some(key => !Object.hasOwn(input, key))) throw Error('Expected handoff fields ' + keys.join(', '));
  const { at, observe, stepUnit, units, assumptions, model } = input;
  if (resume && (input.format !== format || !Number.isSafeInteger(model?.every)))
    throw Error('Expected a versioned continuation with its sampling interval.');
  const dependencies = new Map();
  const program = prepare(model, dependencies);
  if (!Number.isInteger(at) || at < 0 || (resume ? at + program.steps > 10000 : at > program.steps))
    throw Error('Invalid handoff step.');
  if (!Array.isArray(observe) || !observe.length || observe.length > program.names.length ||
      new Set(observe).size !== observe.length || observe.some(name => !program.names.includes(name)))
    throw Error('Observe distinct declared variables.');
  if (!label(stepUnit) || !Array.isArray(assumptions) || assumptions.length > 16 || !assumptions.every(label))
    throw Error('Name one step and supply up to 16 short assumptions.');
  const unitKeys = record(units, 'units');
  if (unitKeys.some(key => !program.names.includes(key) || !label(units[key])))
    throw Error('Use short units for declared variables.');

  // A Set iterator visits new entries too. Include both arms of a conditional
  // and terminate on cycles. This is structural sufficiency, not minimality.
  const needed = new Set(observe);
  for (const name of needed) for (const dep of dependencies.get(name) ?? []) needed.add(dep);
  const keep = program.names.filter(name => needed.has(name));
  for (const name of keep) {
    if (typeof model.initial[name] === 'number' && !Object.hasOwn(units, name))
      throw Error('Missing unit for ' + name);
  }
  return { program, keep, dependencies };
}

export function inheritConcept(input) {
  const { program, keep, dependencies } = contract(input, false);
  const { model, at, observe, units, stepUnit, assumptions } = input;
  let initial;
  // Validate the complete original horizon, including errors in rules that
  // the projected continuation will no longer execute.
  run(program, 0, (step, state) => {
    if (step === at) initial = pick(state, keep);
  });
  const next = pick(model.next, keep.filter(name => dependencies.has(name)));
  // The ordinary model language requires a nonempty update, even for constants.
  if (!Object.keys(next).length) next[keep[0]] = keep[0];
  const resume = {
    format, at, observe, stepUnit, assumptions,
    units: pick(units, keep.filter(name => Object.hasOwn(units, name))),
    model: { initial, next, steps: program.steps - at, every: program.every },
  };
  return {
    ok: true, resume: structuredClone(resume),
    reads: Object.fromEntries(keep.map(name => [name, [...(dependencies.get(name) ?? [])]])),
    omitted: program.names.filter(name => !keep.includes(name)),
  };
}

export function resumeConcept(input) {
  const { program, keep } = contract(input, true);
  if (keep.length !== program.names.length) throw Error('Unexpected state outside the requested observations.');
  const { at, observe, stepUnit, units, assumptions } = input;
  const result = run(program, at);
  // Keep the original observation grid, including an off-grid handoff row.
  const trace = result.trace.map(({ step, state }) => ({ step, state: pick(state, observe) }));
  return { ...result, at, stepUnit, units: pick(units, observe.filter(name => Object.hasOwn(units, name))),
    assumptions: [...assumptions], trace };
}

// Derive the shortest possible delay from the same reads used to compile
// simultaneous updates. Both arms of a conditional contribute possible reads.
export function conceptInfluence(model,observe){
  const reads=new Map();
  const {names,steps}=prepare(model,reads);
  if(!Array.isArray(observe)||!observe.length||observe.length>names.length||
      new Set(observe).size!==observe.length||observe.some(k=>!names.includes(k)))
    throw Error('Observe distinct declared variables.');
  const inputs={};
  for(const name of names){
    if(reads.has(name))continue;
    const delay=new Map([[name,0]]),via={};
    for(const [source,time] of delay){
      if(time>=steps)continue;
      for(const [out,deps] of reads)if(deps.has(source)&&!delay.has(out)){
        delay.set(out,time+1);
        via[out]=source;
      }
    }
    if(observe.some(k=>delay.has(k))){
      // One shortest structural witness per observation, sharing prefixes.
      const edges={};
      for(let out of observe)while(Object.hasOwn(via,out)){
        edges[out]=via[out];
        out=via[out];
      }
      inputs[name]={delay:Object.fromEntries(delay),via:edges};
    }
  }
  return inputs;
}

// Sampling controls the returned trace, never the verification interval.
export function compareConcepts(before,after,observe,delay,archived){
  const baseline=[];
  const original=run(prepare(before),0,(_,state)=>baseline.push(state));
  if(JSON.stringify(original)!==JSON.stringify(archived))
    throw Error('The source trace changed. Start a new comparison from its recipe.');
  const first=new Map(),names=Object.keys(before.initial);
  const result=run(prepare(after),0,(step,state)=>{
    for(const name of names){
      const a=baseline[step][name],b=state[name];
      if(a===b)continue;
      if(!Object.hasOwn(delay,name)||step<delay[name])throw Error('Unexpected difference in '+name+' at step '+step);
      if(!first.has(name))first.set(name,{step,before:a,after:b});
    }
  });
  const final=result.trace.at(-1).state;
  const effects=Object.fromEntries(observe.map(name=>[name,{
    earliest:delay[name]??null,first:first.get(name)??null,
    before:baseline.at(-1)[name],after:final[name]
  }]));
  return {result,effects,checkedSteps:baseline.length};
}

// Walk backwards from the chosen outputs using the compiler's read sets.
// A rule may read itself, or either arm of a conditional. Include each rule
// once and label the slice as structural, even if a branch stayed dormant.
export function conceptRules(model,outputs){
  const reads=new Map();
  const {names}=prepare(model,reads);
  const include=new Set(outputs);
  for(const name of include){
    if(!names.includes(name))throw Error('Unknown observation.');
    for(const input of reads.get(name)??[])include.add(input);
  }
  const fields=data=>Object.fromEntries([...include].filter(k=>Object.hasOwn(data,k)).map(k=>[k,data[k]]));
  return {initial:fields(model.initial),next:fields(model.next),
    meaning:'Each rule reads the previous step. Both conditional arms are possible dependencies. First differences are measured.'};
}
