// Study 06b. A bounded session with immutable preset definitions and fixed render context.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import { registerMojuloLoader } from './register-loader.mjs';
import { base, edits } from './cove-fixture.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const only = (obj, keys) => Object.keys(obj).every(k => keys.includes(k));
// Limit this projection to the tested JSON recipes. Unknown features bypass it.
function identity(m) {
  if (!only(m, ['kind', 'cube', 'domain', 'hour', 'weather', 'clouds', 'show', 'seed']) ||
      m.kind !== base.kind || ![base.domain, 'crag-path'].includes(m.domain) ||
      ![undefined, 'trail'].includes(m.show) || (m.show === 'trail' && m.domain !== base.domain) ||
      (m.seed !== undefined && (m.show !== 'trail' || !Number.isSafeInteger(m.seed))) ||
      ![undefined, 'dawn', 'noon'].includes(m.hour) ||
      ![undefined, 'rain', 'snow', 'thunderstorm'].includes(m.weather) ||
      ![undefined, 'weather'].includes(m.clouds)) return null;
  const cube = m.cube === base.cube ? { from: base.cube } : m.cube;
  if (!cube || cube.from !== base.cube || !only(cube, ['from', 'colour', 'grit']) ||
      (cube.grit !== undefined && cube.grit !== 0) ||
      (cube.colour !== undefined && hash(cube.colour) !== hash(edits.palette.cube.colour))) return null;
  return JSON.stringify([cube.from, m.domain, m.show ?? 'land', m.seed ?? 1, cube.grit ?? 'preset']);
}
for (const patch of [{ buildings: [] }, { seed: 1 }, { show: 'town' }, { cube: 'other' },
  { cube: { from: base.cube, wind: true } }, { weather: { climate: 'rain' } }]) {
  assert.equal(identity({ ...base, ...patch }), null);
}

const trail = { show: 'trail', seed: 3 };
const session = {
  original: edits.original, dawn: edits.dawn, rain: edits.rain, snow: edits.snow,
  storm: edits.storm, palette: edits.palette, smooth: edits.smooth, combined: edits.combined,
  crags: edits.crags, restored: {}, trail, reseed: { ...trail, seed: 5 },
  returnTrail: { ...trail, hour: 'noon' }, evicted: {},
};
const cache = new Map(), checks = new Map();
let recipe, trial, expected;
globalThis.terrainStudy = (build, faces, mix) => {
  assert(!trial, 'expected one terrain per fixture');
  if (!expected) {
    const start = performance.now();
    const fingerprint = hash([mix, faces.map(f => [f.group, f.normal, f.corners])]);
    const ready = performance.now();
    const result = build(faces, mix);
    trial = { fingerprint, hashMs: ready - start, buildMs: performance.now() - ready };
    return result;
  }
  const start = performance.now();
  const entry = cache.get(recipe);
  if (entry) cache.delete(recipe);
  const ready = performance.now();
  // Check against the independent build. The fingerprint never selects the entry.
  if (entry) assert.equal(entry.fingerprint, expected.fingerprint, 'false terrain match');
  const next = entry ?? { value: build(faces, mix), fingerprint: expected.fingerprint };
  cache.set(recipe, next);
  if (cache.size > 2) cache.delete(cache.keys().next().value);
  trial = { hit: !!entry, lookupMs: ready - start };
  return next.value;
};

await registerMojuloLoader();
registerHooks({
  load(url, ctx, next) {
    const result = next(url, ctx);
    if (!url.endsWith('/graph/local-meru/shading.js')) return result;
    const source = String(result.source), call = 'shape = shapeOf(faces,';
    assert(source.includes(call));
    return { ...result, source: source.replace(call, 'shape = globalThis.terrainStudy(shapeOf, faces,') };
  },
});
const { resolveWorldScene } = await import('../lib/graph/worlds/world-scene.js');
// Isolate retained heap from replay timings. Release each entry after all
// unrelated payload references have left scope and the event loop has turned.
async function measureHeap() {
  assert(globalThis.gc, 'run with node --expose-gc');
  async function retain(patch) {
    const manifest = { ...base, ...patch };
    trial = null;
    expected = {}; // cold insert only, no reference fingerprint needed
    recipe = identity(manifest);
    await resolveWorldScene({ manifest, ref: 'study-06', title: 'Cove' });
    assert.equal(trial.hit, false);
  }
  await retain(edits.original);
  await retain(trail);
  const heap = async () => {
    await new Promise(resolve => setImmediate(resolve));
    globalThis.gc();
    globalThis.gc();
    return process.memoryUsage().heapUsed;
  };
  let prior = await heap();
  for (const key of [...cache.keys()]) {
    cache.delete(key);
    const remaining = await heap();
    console.log(JSON.stringify({ key, releasedBytes: prior - remaining }));
    prior = remaining;
  }
}

async function compare() {
  for (const replay of [false, true]) {
    for (const [edit, patch] of Object.entries(session)) {
      const manifest = { ...base, ...patch };
      trial = null;
      expected = replay ? checks.get(edit) : null;
      const start = performance.now();
      recipe = identity(manifest);
      const keyMs = performance.now() - start;
      assert(recipe);
      const { payload } = await resolveWorldScene({ manifest, ref: 'study-06', title: 'Cove' });
      const resolveMs = performance.now() - start;
      assert(trial, edit);
      const digest = hash(payload);
      if (replay) {
        assert.equal(digest, expected.digest, edit);
        assert.equal(trial.hit, !['original', 'smooth', 'crags', 'trail', 'reseed', 'evicted'].includes(edit), edit);
      } else checks.set(edit, { ...trial, digest });
      console.log(JSON.stringify({ edit, replay, keyMs, resolveMs, ...trial, digest }));
    }
  }
  for (const edit of ['smooth', 'crags', 'trail']) assert.notEqual(checks.get(edit).fingerprint, checks.get('original').fingerprint);
  assert.notEqual(checks.get('trail').fingerprint, checks.get('reseed').fingerprint);
  assert.equal(checks.get('original').digest, checks.get('evicted').digest);
}

if (process.argv.includes('--heap')) await measureHeap();
else await compare();
