// Keys identify generated attachment sites, never draw indices. Include the
// generator revision, seed and world object ID in tree. Slots are zero-based.
// Snapshots store only damage. A renderer may reorder or omit sites freely.
export function foliageState({tree, keys, width}, saved) {
  if (typeof tree !== 'string' || !tree || !Array.isArray(keys) ||
      !Number.isInteger(width) || width < 1 || width > 16) throw Error('Invalid foliage layout');
  const masks = new Map();
  for (const key of keys) {
    if (typeof key !== 'string' || !key || masks.has(key)) throw Error('Invalid attachment key');
    masks.set(key, 0);
  }
  const mask = key => {
    if (!masks.has(key)) throw Error('Unknown attachment');
    return masks.get(key);
  };
  if (saved !== undefined) {
    if (saved?.version !== 1 || saved.tree !== tree || saved.width !== width ||
        !Array.isArray(saved.damage)) throw Error('Incompatible foliage snapshot');
    for (const entry of saved.damage) {
      if (!Array.isArray(entry) || entry.length !== 2) throw Error('Invalid damage entry');
      const [key, bits] = entry;
      if (mask(key) || !Number.isInteger(bits) || bits <= 0 || bits >= 2 ** width)
        throw Error('Invalid damage mask');
      masks.set(key, bits);
    }
  }
  function detach(key, slot) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= width) throw Error('Invalid leaf slot');
    const before = mask(key), after = before | (1 << slot);
    masks.set(key, after);
    return before !== after;
  }
  function snapshot() {
    const damage = [...masks].filter(([, bits]) => bits);
    damage.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return { version: 1, tree, width, damage };
  }
  return { mask, detach, snapshot };
}
