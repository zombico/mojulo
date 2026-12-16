import { MORPH_DECODE, quantMorph, sparseMorph } from '../../figures/morph-sparse.js';

// Keep the raw float pack intact for GLB. Corner indices refer to the unwelded part.
export function pageCorrectivePart(p) {
  return p?.corrective?.d ? { ...p, corrective: sparseMorph(quantMorph(p.corrective)) } : p;
}

// Emitted into both renderers. Keep only nonzero triples and the affected neutral
// positions per instance. The preview writes into rpBlend's input, the game into
// the GPU skin's position attribute. Neither touches facial morph influences.
export function bindOffsets(m, pos, count, cache) {
  // Repeated actors share immutable delta tables. The neutral and last pose
  // belong to one mesh (a face can have its own neutral).
  function instance(table) {
    const base = new Float32Array(table.indices.length * 3);
    for (let i = 0; i < table.indices.length; i++) {
      const p = table.indices[i] * 3;
      base.set(pos.subarray(p, p + 3), i * 3);
    }
    return { ...table, base, last: new Float32Array(table.active.length) };
  }
  const cached = cache?.get(m);
  if (cached) return instance(cached);
  const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
  const indices = new Uint32Array(raw(m.i));
  const rows = m.z ? __mz(m) : Float32Array.from(new Int16Array(raw(m.q)), (x) => x * m.s);
  const ends = new Uint32Array(indices.length);
  const keys = [], values = [];
  for (let i = 0; i < indices.length; i++) {
    for (let t = 0; t < count; t++) {
      const j = (i * count + t) * 3;
      if (rows[j] || rows[j + 1] || rows[j + 2]) {
        keys.push(t);
        values.push(rows[j], rows[j + 1], rows[j + 2]);
      }
    }
    ends[i] = keys.length;
  }
  const table = { indices, ends, keys: Uint32Array.from(keys), values: Float32Array.from(values), active: Uint32Array.from(new Set(keys)) };
  cache?.set(m, table);
  return instance(table);
}

export function applyOffsets(data, weights, pos) {
  const { indices, base, ends, keys, values, active, last } = data;
  // A knee bend need not rewrite and upload a stationary shoulder.
  let changed = false;
  for (let i = 0; i < active.length; i++) {
    const w = weights[active[i]];
    if (last[i] !== w) { changed = true; last[i] = w; }
  }
  if (!changed) return false;
  for (let i = 0, j = 0; i < indices.length; i++) {
    let x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
    for (; j < ends[i]; j++) {
      const w = weights[keys[j]];
      x += w * values[j * 3];
      y += w * values[j * 3 + 1];
      z += w * values[j * 3 + 2];
    }
    const p = indices[i] * 3;
    pos[p] = x; pos[p + 1] = y; pos[p + 2] = z;
  }
  return true;
}

// Clip keys follow the same inclusive one-shot / cyclic convention as bones.
// A clip without a baked driver track falls back to the rig's rest weights.
export function sampleOffsets(out, targets, clip, phase, prev, prevPhase, mix = 1) {
  const n = targets.length;
  function sample(c, p, t) {
    if (!c?.cw || c.cw.length !== n * c.k || !c.k) return targets[t].w;
    const f = c.once ? Math.min(1, Math.max(0, p)) * (c.k - 1) : (((p % 1) + 1) % 1) * c.k;
    const a = Math.floor(f), b = c.once ? Math.min(a + 1, c.k - 1) : (a + 1) % c.k;
    const v = c.cw[a * n + t];
    return v + (c.cw[b * n + t] - v) * (f - a);
  }
  let changed = false;
  for (let t = 0; t < n; t++) {
    const v = sample(clip, phase, t);
    const w = Math.fround(mix === 1 ? v : v * mix + sample(prev, prevPhase, t) * (1 - mix));
    if (out[t] !== w) { out[t] = w; changed = true; }
  }
  return changed;
}

export function offsetScript(hasFace) {
  return [hasFace ? '' : MORPH_DECODE, bindOffsets, applyOffsets, sampleOffsets].join('\n') + '\n';
}
