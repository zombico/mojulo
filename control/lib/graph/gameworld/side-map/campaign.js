// Shared progress is keyed by stable world id, never by menu order or pilot.
// A planned world only appears when its playable level is supplied.
export function sideCampaign({opening, worlds}, built, cleared = []) {
  const all = [opening, ...worlds];
  for (const key of ['id', 'boss', 'reward']) {
    const values = (key === 'reward' ? worlds : all).map(w => w[key]);
    if (values.some(v => typeof v !== 'string' || !v.trim()) || new Set(values).size !== values.length)
      throw new Error('Missing or duplicate campaign ' + key);
  }
  const ready = new Set(built), done = new Set(cleared);
  if (!worlds.length || !ready.has(opening.id)) throw new Error('Campaign needs opening and roster');
  const open = done.has(opening.id);
  return {
    select: open ? worlds.filter(w => ready.has(w.id)).map(w => w.id) : [opening.id],
    rewards: open ? worlds.filter(w => done.has(w.id)).map(w => w.reward) : [],
    fortress: open && worlds.every(w => done.has(w.id)),
  };
}
