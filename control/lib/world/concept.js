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
function transitions(initial, next) {
  let remaining = 256;
  function compile(expr, type, depth = 0) {
    if (--remaining < 0 || depth > 16) throw Error('Model exceeds 256 expression nodes or depth 16.');
    if (typeof expr === 'string') {
      if (!Object.hasOwn(initial, expr)) throw Error('Unknown state variable: ' + expr);
      if (typeof initial[expr] !== type) throw Error('Expected ' + type + ' variable: ' + expr);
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
    return [name, compile(next[name], typeof initial[name])];
  });
}

export function simulateConcept(model) {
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

  const rules = transitions(initial, next);
  let state = { ...initial };
  const trace = [{ step: 0, state }];
  for (let step = 1; step <= steps; step++) {
    const updated = { ...state };
    for (const [name, read] of rules) {
      try { updated[name] = read(state); }
      catch (err) { throw Error('Step ' + step + ', ' + name + ': ' + err.message); }
    }
    state = updated;
    if (step % every === 0 || step === steps) trace.push({ step, state });
  }
  return { ok: true, steps, every, trace };
}
