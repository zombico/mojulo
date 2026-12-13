// Shared inputs for the quick rail and the playable neighbourhood example.
export const mischiefTown = () => ({ pattern: 'bay-and-gable', streetscape: 'leafy', evoke: 'neighbourhood', neighbourhood: 'annex' });
export const mischiefHero = () => ({ facets: { style: 'feature', animal: 'raccoon' }, tune: { portrait: 'grande', backpack: true } });

export function mischiefGoal(quick, along, exit, posts) {
  const item = quick.pickup ?? 'pastry';
  // Keep the required loot off the watchers' own posts.
  const free = along.filter(b => posts.every(p => Math.hypot(b.at[0]-p.at[0], b.at[1]-p.at[1]) > 2));
  const sites = free.length ? free : along;
  const picks = Array.from({ length: Math.min(3, sites.length) }, (_, i) =>
    ({ item, at: sites[Math.floor(i * sites.length / Math.min(3, sites.length))].at, radius: 1.65 }));
  const watch = { kind: 'unseen', alarms: quick.alarms ?? 3 };
  if (!picks.length) return [watch, exit];
  return [watch, { kind: 'collect', into: 'bag', pickups: picks }, { kind: 'bag', slice: 'bag' },
    { ...exit, loot: { item, count: picks.length } }];
}
