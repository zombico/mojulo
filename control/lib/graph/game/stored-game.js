// Server side, before adding served URLs, video, plates or offline paths.
import { createHash } from 'node:crypto';
import { resolveGame } from './game-resolve.js';

function canonical(_, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
}

export function resolveStoredGame(ref, manifest, read, ...sources) {
  const rows = new Map();
  function getSketch(key) {
    if (!rows.has(key)) rows.set(key, read(key));
    return rows.get(key);
  }
  const resolved = resolveGame(manifest, getSketch, ...sources);
  // Use the same map and landmark closure for the revision and the recipe folder.
  const maps = new Map();
  function collect(m) {
    if (!m) return;
    const queue = [m.mapRef];
    if (m.kind === 'city') queue.push(m.city, ...(m.sites || []).map(site => site?.from));
    for (const key of queue) {
      if (typeof key !== 'string' || maps.has(key)) continue;
      const recipe = getSketch(key)?.manifest;
      maps.set(key, recipe);
      collect(recipe);
    }
  }
  for (const level of resolved.levels) collect(getSketch(level.ref).manifest);
  // Keep level content even when edits leave its outcome vocabulary unchanged.
  // Pin dependencies read during resolution (including inherited city plans).
  const dependencies = Object.fromEntries([...rows].map(([k, row]) => [k, row?.manifest]));
  const source = { game: ref, manifest: resolved.manifest, dependencies,
    contracts: resolved.levels.map(level => level.contract) };
  const revision = createHash('sha256').update(JSON.stringify(source, canonical)).digest('hex');
  const receipt = { kind: 'mojulo.game/1', game: ref, revision,
    entrance: resolved.manifest.shell === 'play' ? 'play' : 'arena' };
  return { ...resolved, receipt, getSketch, maps };
}
