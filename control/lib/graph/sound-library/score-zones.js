// Offline only. A live transport may be transposed after export. Keep all
// candidates the kernel can choose, in library order, including tied takes.
export function scoreZones(variants, notes, release) {
  if (!notes?.length) return variants;
  const keep = new Set();
  for (const { midi, velocity } of notes) {
    const cost = release ? (v) => Math.abs(v.keyAt - midi)
      : (v) => Math.abs(v.root - midi) + (Number.isFinite(v.vel) ? 3 * Math.abs(v.vel - velocity) : 0);
    let best = Infinity;
    for (const v of variants) best = Math.min(best, cost(v));
    // Match sampleZone and sampleKeyOff in beats-kernel.js.
    for (const v of variants) if (cost(v) <= best + (release ? 0.5 : 0.25)) keep.add(v);
  }
  return variants.filter((v) => keep.has(v));
}
