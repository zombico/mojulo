// A part is a definition. A physical occurrence has a stable ID, independent
// of its coordinates in any one assembly, mould, or other layout.
export function partsIndex({ version, units, parts, instances, fabrication }) {
  if (version !== 1 || units !== 'mm') throw Error('Expected version 1 and explicit mm units');
  function index(rows, kind) {
    if (!Array.isArray(rows) || !rows.length) throw Error('Missing ' + kind);
    const map = new Map();
    for (const row of rows) {
      if (typeof row?.id !== 'string' || !row.id.trim() || map.has(row.id)) throw Error('Invalid or duplicate ' + kind + ' ID');
      map.set(row.id, row);
    }
    return map;
  }
  const definitions = index(parts, 'part');
  const occurrences = index(instances, 'instance');
  const counts = new Map();
  for (const { id, part } of instances) {
    if (!definitions.has(part)) throw Error(id + ' refers to unknown part ' + part);
    counts.set(part, (counts.get(part) || 0) + 1);
  }
  if (fabrication?.job) {
    const components=index(fabrication.job.components,'planned component');
    if (components.size!==definitions.size) throw Error('Part definitions differ from fabrication plan');
    for(const [id,component] of components) {
      if(definitions.get(id)?.inventory!==component.part || counts.get(id)!==component.quantity)
        throw Error('Part identity or count differs from fabrication plan for '+id);
    }
  }
  const bom = Array.from(counts, ([part, quantity]) => ({ part, quantity }));
  return { definitions, occurrences, bom };
}

// Coordinates are placements, never edits to the source definition.
export function placements(index, rows) {
  if (!Array.isArray(rows)) throw Error('Missing placements');
  const remaining = new Set(index.occurrences.keys());
  const placed = rows.map(({ id, at, yaw = 0 }) => {
    if (!remaining.delete(id)) throw Error('Unknown or duplicate placement ' + id);
    if (!Array.isArray(at) || at.length !== 3 || !at.every(Number.isFinite) || !Number.isFinite(yaw)) {
      throw Error('Expected [x,y,z] and finite yaw for ' + id);
    }
    return { id, part: index.occurrences.get(id).part, at, yaw };
  });
  if (remaining.size) throw Error('Missing placement for ' + [...remaining].join(', '));
  return placed;
}
