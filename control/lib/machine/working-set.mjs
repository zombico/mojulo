// A view over a versioned rehearsal archive. No store, tool registry or AI.
// Callers supply resolved scalar settings and observations in chronological order.
// Unknown dependencies must be included in the settings or pinned separately.
import { createHash } from 'node:crypto';

export const revisionOf = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function check(ok, message) {
  if (!ok) throw Error(message);
}

function fields(spec) {
  check(spec && typeof spec === 'object' && !Array.isArray(spec), 'Expected settings');
  const keys = Object.keys(spec).sort();
  check(keys.length > 0 && keys.every(k => typeof spec[k] === 'boolean' ||
    typeof spec[k] === 'string' || Number.isFinite(spec[k])), 'Expected scalar settings');
  return keys;
}

// A revision covers the original intent and all evidence, including cold rows.
// One indispensable small brief, a bounded set of matching observations and
// references back to the rest. Equality is deliberately conservative.
export function workingSet({ anchor, mutable, intent, source, history, attempts = [] },
  { limit = 2, expected } = {}) {
  const keys = fields(anchor);
  check(Array.isArray(mutable) && mutable.every(k => keys.includes(k)), 'Unknown editable field');
  check(typeof intent === 'string' && intent.trim() && typeof source === 'string' && source, 'Missing brief or source');
  check(Number.isSafeInteger(limit) && limit >= 0, 'Invalid limit');
  const revision = revisionOf({ anchor, mutable, intent, source, history });
  check(expected === undefined || expected === revision, 'Source changed. Reopen the brief.');
  const index = new Map();
  const pins = [], recent = [], catalog = [];
  for (const [rows, active] of [[history, false], [attempts, true]]) {
    for (const row of rows) {
      const { id, recipe, summary } = row;
      check(typeof id === 'string' && id && !index.has(id), 'Missing or duplicate address');
      const names = fields(recipe);
      const sameShape = names.length === keys.length && names.every((k,i) => k === keys[i]);
      const changes = sameShape ? keys.filter(k => recipe[k] !== anchor[k]) : null;
      const related = changes !== null && changes.every(k => mutable.includes(k));
      const label = !related ? 'other' : changes.length ? 'variant' : 'original';
      catalog.push({ id, recipe, label });
      index.set(id, row);
      if (related && summary !== undefined) {
        const list = active ? recent : pins;
        list.push({ id, summary });
        if (list.length > limit) list.shift();
      }
    }
  }
  // No inferred file access. Only a known ID in this particular snapshot.
  function read(id, at) {
    check(at === revision && index.has(id), 'Unknown or stale reference');
    return index.get(id);
  }
  return { view: { intent, anchor, mutable, revision, catalog, pins, recent }, read };
}
