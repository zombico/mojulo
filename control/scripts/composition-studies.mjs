// Run from control with Node 22.15+ and installed dependencies.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
const load = (id) => import('../lib/graph/' + id + '.js');
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const { readGeocube, expandGeocube, geocubeDomains } = await load('era/geocube');
const cube = readGeocube('limestone-crags');
for (const { name } of geocubeDomains(cube)) {
  console.log('04', name, hash(expandGeocube(cube, name)));
}

if (process.argv.includes('--scenes')) {
  const { resolveWorldScene } = await load('worlds/world-scene');
  for (const domain of ['temple-hall', 'crag-path', 'cove-dusk', 'harbour-town']) {
    const manifest = { kind: 'geocube', cube: 'limestone-crags', domain };
    const { payload } = await resolveWorldScene({ title: 'study', manifest });
    console.log('04 payload', domain, hash(payload));
  }
}

const { composeGameworld } = await load('gameworld/compose');
for (const prompt of ['a meadow village with a castle', 'a coastal town with a harbour']) {
  const worlds = Array.from({ length: 12 }, (_, seed) => composeGameworld({ prompt, seed: seed + 1, levels: 3 }));
  const rows = worlds.flatMap(w => w.brief.levels);
  console.log('05', prompt, rows.length, rows.reduce((n, r) => n + r.tries, 0), hash(worlds));
}

const at = (hour) => expandGeocube(cube, { from: 'cove-dusk', hour }).manifest;
const dawn = at('dawn'), dusk = at('dusk');
const keys = [...new Set([...Object.keys(dawn), ...Object.keys(dusk)])];
console.log('06', keys.length, 'changed', keys.filter(k => JSON.stringify(dawn[k]) !== JSON.stringify(dusk[k])));
assert.deepEqual(at('dawn'), dawn);
assert.deepEqual(dawn.meru, dusk.meru);
assert.notEqual(dawn.kit, dusk.kit);

const { riseLinks } = await load('playscape/links');
const answers = new Set();
for (const height of [-2, 0.6, 2.4]) for (const jumpSpeed of [6, 8.5, 12]) {
  const query = (x) => riseLinks([x, 0, 0], [x + 1, 0, height], { rider: { jumpSpeed } });
  const first = query(0);
  answers.add(hash(first));
  for (let x = 1; x < 20; x++) assert.deepEqual(query(x), first);
}
console.log('07', 180, 'queries, distinct answers', answers.size);

const { sweep } = await load('cosmos/sweep');
for (const around of [null, 'probes']) {
  const result = sweep({ n: 500, seed: 17, around });
  const touched = result.unlock.facets.filter(f => f.touches);
  console.log('08', around, result.verdicts, touched.reduce((n, f) => n + f.touches, 0), touched.length, hash(result));
}

const { planTrack } = await load('roads/track');
const { driverEye, trackThings } = await load('roads/eye');
const course = 'kart-oval';
const plan = planTrack({ form: 'circuit', course, dress: true });
const things = trackThings(plan);
for (const cls of ['kart', 'sports']) {
  const eye = driverEye(plan, things, { cls });
  console.log('09', course, cls, things.length, eye.lap, eye.blank, eye.corners.filter(c => c.focused).length, eye.corners.length, hash(eye));
}
