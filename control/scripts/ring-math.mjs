// From the repository root: node control/scripts/ring-math.mjs ../baseline
// Pass a clean worktree at the comparison revision. Compare in one Node process.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as dmath from '../lib/util/dmath.js';
import { withMath } from '../lib/util/math-scope.js';
import { sweepToFaces } from '../lib/graph/polygonizer/sweep-faces.js';
import { loftToFaces } from '../lib/graph/polygonizer/loft-faces.js';

assert(process.argv[2], 'Pass the baseline repository directory');
const base = pathToFileURL(resolve(process.argv[2], 'control/lib') + '/');
const beforeSweep = await import(new URL('graph/polygonizer/sweep-faces.js', base));
const beforeLoft = await import(new URL('graph/polygonizer/loft-faces.js', base));
const beforeScope = await import(new URL('util/math-scope.js', base));
assert.notEqual(beforeScope.withMath, withMath, 'Baseline must be a separate checkout');
let comparisons = 0;
const cases = [];
for (const n of [2, 16, 64, 128]) {
  const path = Array.from({length:n}, (_, i) => [Math.sin(i/8), Math.cos(i/8), i/10]);
  for (const sides of [3, 16, 32]) {
    for (const caps of [true, false]) {
      const stations = [0, .35, 1].map((t) => ({t, roll:t*25, profile:{radius:.06+t*.04, sides}}));
      for (const [old, current, spec] of [
        [beforeSweep.sweepToFaces, sweepToFaces, {path, sides, radius:.1, caps}],
        [beforeLoft.loftToFaces, loftToFaces, {path, stations, caps, interp:caps?'smooth':'linear'}],
      ]) {
        for (const math of [Math, dmath]) {
          const oldBytes = beforeScope.withMath(math, () => JSON.stringify(old(spec)));
          const newBytes = withMath(math, () => JSON.stringify(current(spec)));
          assert.ok(oldBytes === newBytes, JSON.stringify({kernel: old.name, n, sides, caps, deterministic: math === dmath}));
          comparisons++;
        }
        if (caps && sides === 16) cases.push([old, current, spec]);
      }
    }
  }
}
console.log(comparisons, 'matching outputs. Native math median ms: kernel, path points, before, after, reduction');
function measure(fn, spec, count) {
  const start = performance.now();
  for (let i=0; i<count; i++) fn(spec);
  return (performance.now()-start)/count;
}
for (const [old, current, spec] of cases) {
  const times = [[], []], count = Math.ceil(360/spec.path.length);
  for (let i=0; i<20; i++) {
    for (const j of [i%2, 1-i%2]) {
      const ms = measure(j ? current : old, spec, count);
      if (i>=5) times[j].push(ms);
    }
  }
  const [x,y] = times.map(arr => arr.sort((a,b)=>a-b)[7]);
  console.log(old.name, spec.path.length, x.toFixed(4), y.toFixed(4), (100*(1-y/x)).toFixed(1)+'%');
}
