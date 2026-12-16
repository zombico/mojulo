/** Apply a visual cast to a level without replacing any build, pilot, task or team.
 * Keys are operation IDs. Each named entry is explicit, so the same chassis can
 * pass to another pilot. Nothing here decides who is hostile from a colour. */
import { readFrameLook } from './body.js';
import { unitLivery } from './identity.js';

function dress(row, look, at, unit = false) {
  const keys = unit ? ['livery'] : ['profile', 'palette'];
  if (at.startsWith('allies.')) keys.push('wear');
  if (at === 'player') {
    keys.push('direction');
    if (look?.direction !== undefined && !['cinematic', 'another-rock'].includes(look.direction)) throw new Error('Unknown frame direction');
  }
  if (!look || typeof look !== 'object' || Array.isArray(look) || !Object.keys(look).length ||
      Object.keys(look).some(k => !keys.includes(k) || typeof look[k] !== 'string')) {
    throw new Error(`${at} takes ${keys.join(' or ')}`);
  }
  if (unit) unitLivery(look.livery, at);
  else readFrameLook(look, at);
  return { ...row, ...look };
}

export function styleMechLevel(level, cast) {
  if (!level?.airspace?.frame || !level.goal?.operation) throw new Error('Expected airspace.frame and goal.operation');
  if (!cast || typeof cast !== 'object' || Array.isArray(cast) ||
      Object.keys(cast).some(k => !['player', 'allies', 'groups'].includes(k))) throw new Error('Expected player, allies or groups');
  const out = structuredClone(level);
  if (cast.player !== undefined) out.airspace.frame = dress(out.airspace.frame, cast.player, 'player');
  const op = out.goal.operation;
  for (const key of ['allies', 'groups']) {
    if (cast[key] === undefined) continue;
    if (!cast[key] || typeof cast[key] !== 'object' || Array.isArray(cast[key])) throw new Error(`${key} is keyed by ID`);
    const rows = op[key] ?? [];
    for (const [id, look] of Object.entries(cast[key])) {
      const i = rows.findIndex(row => row.id === id);
      if (i < 0) throw new Error(`Unknown ${key} ID ${id}`);
      rows[i] = dress(rows[i], look, `${key}.${id}`, key === 'groups' && rows[i].kind !== 'frame');
    }
  }
  return out;
}

// An advisory first pass. Shared chassis and paint are fine within a squad.
// The remaining check belongs to a person looking at the gameplay camera.
export function reviewMechLevel(level) {
  const op = level.goal.operation;
  const warnings = [];
  const crew = [{ ...level.airspace.frame, id: 'player' }, ...(op.allies ?? [])];
  const seen = new Map();
  for (const row of crew) {
    const id = row.id, key = [row.palette ?? 'federation', row.profile ?? 'stock'].join('/');
    if (seen.has(key)) warnings.push(`${seen.get(key)} and ${id} share ${key}. Check them at a distance.`);
    else seen.set(key, id);
  }
  for (const row of op.groups) {
    const colour = row.livery ?? row.palette;
    if (colour && crew.some(c => (c.palette ?? 'federation') === colour)) warnings.push(`${row.id} shares ${colour} with the crew. Check contact shapes in grayscale.`);
  }
  return warnings;
}
