// One geometry decision before scale, closure, strength, wall sampling and writing.
// A diagnostic partial boolean must never replace the complete printable set.
import { printableShells, applyTransform } from './scene-stl.js';
import { unionShells, shellsToInstances } from './manifold-union.js';

export async function preparePrint(payload, { union = false, volume = false } = {}) {
  if (!payload || (!union && !volume)) return { payload, result: null };
  const shells = printableShells(payload);
  const { faces, stats, reason } = shells
    ? await unionShells(shellsToInstances(shells, applyTransform))
    : { reason: 'no printable shells' };
  const rejected = stats?.non_manifold || [];
  if (!faces?.length || rejected.length || !Number.isFinite(stats.volume) || stats.volume <= 0) {
    const why = reason || (rejected.length
      ? 'incomplete union, keeping all source geometry: ' + rejected.map(n => n.name).join(', ')
      : 'union has no positive finite volume');
    return { payload, result: { applied: false, reason: why,
      ...(stats ? { shells: stats.shells, unioned: stats.unioned, non_manifold: rejected } : {}) } };
  }
  return { payload: union ? { faces } : payload, result: { applied: true, ...stats } };
}
