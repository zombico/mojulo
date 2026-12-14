// Run from control with Node 24. See docs/world-revisions.md for the two passes.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
// Optional second run. Compare every result against independent full builds.
const reference = process.argv[2] && new Map(readFileSync(process.argv[2], 'utf8').trim().split('\n')
  .map(line => { const row = JSON.parse(line); return [row.edit, row]; }));
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
let cached, shape;
globalThis.studyShape = (build, faces, mix) => {
  const start = performance.now();
  // shapeOf and mixWeights read only these inputs. Preserve face and corner order.
  const key = hash([mix, faces.map(f => [f.group, f.normal, f.corners])]);
  const ready = performance.now();
  const hit = cached?.key === key;
  if (!hit) cached = { key, value: build(faces, mix) };
  shape = { hit, keyMs: Math.round(ready - start), buildMs: Math.round(performance.now() - ready) };
  return cached.value;
};
const trace = {
  'era/geocube': ['assembleGeocubeScene'],
  'local-meru/plan': ['planLocalMeru'],
  'local-meru/scene': ['groundFaces', 'walkFaces'],
  'local-meru/shading': ['bakeLand', 'ruleLand'],
};
let calls = {};
globalThis.revisionVisit = name => { calls[name] = (calls[name] ?? 0) + 1; };
registerHooks({
  load(url, ctx, next) {
    const result = next(url, ctx);
    const key = Object.keys(trace).find(k => url.endsWith('/graph/' + k + '.js'));
    if (!key) return result;
    let source = String(result.source);
    for (const name of trace[key]) {
      const header = new RegExp('function ' + name + '\\([^)]*\\)\\s*\\{');
      assert(header.test(source), 'Check trace for ' + name);
      source = source.replace(header, '$& globalThis.revisionVisit("' + name + '");');
    }
    if (reference && key === 'local-meru/shading') {
      const call = 'shape = shapeOf(faces,';
      assert(source.includes(call));
      source = source.replace(call, 'shape = globalThis.studyShape(shapeOf, faces,');
    }
    return { ...result, source };
  },
});
const { resolveWorldScene } = await import('../lib/graph/worlds/world-scene.js');
const base = { kind: 'geocube', cube: 'limestone-crags', domain: 'cove-dusk' };
const edits = {
  original: {}, dawn: { hour: 'dawn' }, noon: { hour: 'noon' },
  rain: { weather: 'rain' }, snow: { weather: 'snow' },
  wetSky: { weather: 'rain', clouds: 'weather' },
  storm: { weather: 'thunderstorm', clouds: 'weather' },
  palette: { cube: { from: base.cube, colour: { stone: '#816599', grass: '#459585', sand: '#d69a77' } } },
  smooth: { cube: { from: base.cube, grit: 0 } },
  crags: { domain: 'crag-path' }, restored: {},
};
function summarize(payload) {
  const { faces, ...rest } = payload;
  return {
    channels: Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined).map(([k, v]) => [k, hash(v)])),
    geometry: faces.map(f => hash([f.group, f.corners])),
    complete: faces.map(hash),
    digest: hash(payload),
  };
}
function overlap(a, b) {
  const counts = new Map();
  for (const h of a) counts.set(h, (counts.get(h) ?? 0) + 1);
  let matches = 0;
  for (const h of b) if (counts.get(h)) { matches++; counts.set(h, counts.get(h) - 1); }
  return matches;
}
const { readWeather } = await import('../lib/graph/weather/weather.js');
const { seedOfRef } = await import('../lib/graph/beats/field-cue.js');
const ref = 'study-06';
const bytes = value => Buffer.byteLength(JSON.stringify(value));

// A wire experiment against one known base. A changed column carries all its
// values, including unchanged ones. Refuse reordered geometry or schema edits.
function delta(before, after, changed, digest) {
  const fields = new Set();
  for (const [i, face] of after.faces.entries()) {
    const old = before.faces[i];
    if (JSON.stringify(Object.keys(face)) !== JSON.stringify(Object.keys(old))) return null;
    for (const k of Object.keys(face)) {
      if (!fields.has(k) && JSON.stringify(face[k]) !== JSON.stringify(old[k])) fields.add(k);
    }
  }
  const columns = Object.fromEntries([...fields].map(k => [k, after.faces.map(f => f[k])]));
  const channels = Object.fromEntries(changed.map(k => [k, after[k]]));
  return { base: digest, keys: Object.keys(after), channels, columns };
}
function apply(before, patch) {
  assert.equal(hash(before), patch.base);
  const { keys, channels, columns } = patch;
  const faces = Object.keys(columns).length ? before.faces.map((f, i) => {
    const copy = { ...f };
    for (const k of Object.keys(columns)) if (Object.hasOwn(copy, k)) copy[k] = columns[k][i];
    return copy;
  }) : before.faces;
  const result = { ...before, ...channels, faces };
  return Object.fromEntries(keys.map(k => [k, result[k]]));
}

edits.combined = { ...edits.palette, ...edits.dawn, ...edits.wetSky };
let original, before;
for (const [edit, patch] of Object.entries(edits)) {
  calls = {};
  shape = null;
  const { payload } = await resolveWorldScene({ ref, title: 'Cove', manifest: { ...base, ...patch } });
  if (reference) {
    const row = reference.get(edit);
    assert.equal(hash(payload), row.digest, edit);
    const sameMesh = edit !== 'smooth' && edit !== 'crags';
    assert.equal(Boolean(row.delta), sameMesh, edit);
    if (sameMesh) assert(row.columns.every(k => ['fill', 'cornerFills'].includes(k)), edit);
    for (const k of ['walk', 'anchors', 'cameras']) {
      assert(Object.hasOwn(payload, k));
      assert.equal(row.changed.includes(k), edit === 'crags', edit + ' ' + k);
    }
    assert(shape);
    console.log(JSON.stringify({ edit, ...shape }));
    continue;
  }
  const data = summarize(payload);
  original ??= data;
  before ??= payload;
  const channels = new Set([...Object.keys(original.channels), ...Object.keys(data.channels)]);
  const changed = [...channels].filter(k => data.channels[k] !== original.channels[k]);
  const geometry = overlap(original.geometry, data.geometry);
  const identical = overlap(original.complete, data.complete);
  const ordered = data.geometry.length === original.geometry.length && data.geometry.every((v, i) => v === original.geometry[i]);
  const diff = ordered && delta(before, payload, changed, original.digest);
  if (diff) {
    assert.equal(hash(apply(before, JSON.parse(JSON.stringify(diff)))), data.digest);
  }
  if (edit === 'rain' || edit === 'snow') {
    const weather = { weather: readWeather(patch.weather, 'weather'), seed: seedOfRef(ref) };
    assert.deepEqual(changed, ['weather']);
    assert.equal(hash({ ...before, weather }), data.digest);
  }
  console.log(JSON.stringify({ edit, faces: data.geometry.length, geometry, identical, ordered, changed,
    columns: diff && Object.keys(diff.columns), full: bytes(payload), delta: diff && bytes(diff), calls, digest: data.digest }));
  if (edit === 'restored') assert.equal(data.digest, original.digest);
}
