// Keep the game's motif, key and percussion. The opening ostinato identifies the
// opponent before the first call (brass role) and its answer (lead role).
const trio = (motion, brass, lead) => ({ motion, brass, lead });
const CASTS = {
  svothrir: trio('cello-3', 'french-horn-3', 'viola-3'),
  volgoth: trio('nylon-guitar', 'clarinet-3', 'violin-3'),
  caillus: trio('viola-3', 'trombone-3', 'bassoon-3'),
  horthval: trio('cello-3', 'trumpet-3', 'french-horn-3'),
  hokkori: trio('shamisen', 'flute-3', 'violin-3'),
  nekros: trio('viola-3', 'oboe-3', 'cello-3'),
  steelhead: trio('violin-3', 'trumpet-3', 'trombone-3'),
  morguis: trio('classical-guitar', 'bassoon-3', 'oboe-3'),
};

export function praetorScore(G, level) {
  if ((G.feel?.pole ?? G.feel) !== 'ebon-spirits') return null;
  const tasks = G.levels?.[level]?.goal?.tasks ?? [];
  const fight = tasks.map((t) => G.fights?.[t?.fight]).find((f) => f?.kind === 'boss');
  const ids = new Set((fight?.waves ?? []).flatMap((wave) => Object.keys(wave).filter((id) => Object.hasOwn(CASTS, id))));
  if (ids.size !== 1) return null;
  const [id] = ids;
  return { id, cast: { ...CASTS[id] } };
}
