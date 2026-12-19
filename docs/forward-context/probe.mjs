import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import { forwardContext, compare } from './forward.mjs';

// Only the archived study, through its public API declaration. No renderer.
const html = readFileSync(process.argv[2], 'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'),
  'abbecafba3573ebc0d82a3663cc3066735aa15ad30e147f2125538a619caa085');
const core = html.split('<script>')[1].split('\nconst add=')[0];
const world = runInNewContext(core + '\nwindow.world', {
  document: { documentElement: {}, querySelector: () => ({ textContent: 'null' }) },
  window: {}, location: { search: '?paused' }, sync() {}, onerror: null,
  onunhandledrejection: null, URLSearchParams, structuredClone
});
const sample = () => forwardContext({ op:'observe', x:5, z:3 }, world);
const save = () => JSON.stringify(world.state());
const initial = save(), before = sample();
assert.equal(save(), initial);
assert.ok(world.apply([{op:'move',id:'pavilion',x:6,z:-12}]).ok);
const moved = save(), delta = compare(before, sample());
assert.deepEqual(delta.changed.covered, [true, false]);
assert.equal(save(), moved);
const blocked = world.apply([{op:'move',id:'pavilion',x:0,z:0}]);
assert.equal(blocked.ok, false);
assert.equal(save() === moved, true);
assert.ok(world.undo());
assert.equal(save() === initial, true);
console.log(JSON.stringify({delta, blocked, restored:true}));
assert.ok(world.apply([{op:'rain',region:'coast',on:true}]).ok);
const sheltered = sample();
assert.ok(world.apply([{op:'move',id:'pavilion',x:6,z:-12}]).ok);
const exposed = sample();
assert.ok(!sheltered.directRain && exposed.directRain);
assert.equal(exposed.wetness, sheltered.wetness);
assert.ok(world.apply([{op:'wait',ticks:40}]).ok);
const later = sample();
assert.ok(later.wetness > exposed.wetness);
console.log(JSON.stringify({duringRain:compare(sheltered,exposed),afterTwoSeconds:compare(exposed,later)}));
