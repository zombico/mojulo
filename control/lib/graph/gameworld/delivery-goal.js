// A single round. Bind by glyph, never by the order of buildings or a model's guess at coordinates.
import { asksDelivery, deliveryLevel } from './core-loop.js';

const record = (v) => v && typeof v === 'object' && !Array.isArray(v);
const receipt = 'held:bag:receipt';

export function readDelivery(goal, grid, at) {
  const d = goal.deliver;
  const fail = (why) => { throw new Error(`gameworld: ${at}.goal.deliver: ${why}`); };
  if (Object.keys(goal).length !== 1 || !record(d) || Object.keys(d).some((k) => !['stops', 'before'].includes(k))
    || !record(d.stops) || !Object.keys(d.stops).length || (d.before !== undefined && d.before !== 'dusk')) {
    fail("use { stops: { cottage: 'H', shop: 'S' }, before?: 'dusk' } as the only goal");
  }
  const seen = new Set();
  for (const [id, glyph] of Object.entries(d.stops)) {
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(id)) fail(`invalid stop id ${id}, use lower-case names`);
    if (typeof glyph !== 'string' || grid.cells.filter((c) => c.kind === 'place' && c.place?.use && c.glyph === glyph).length !== 1) fail(`${id} needs exactly one building marked ${glyph}`);
    if (seen.has(glyph)) fail(`two stops share ${glyph}`);
    seen.add(glyph);
  }
}

export function deliveryRules(d, ends) {
  const doors = Object.entries(d.stops).map(([id, glyph]) => {
    const door = ends.places.find((p) => p.glyph === glyph);
    if (!door) throw new Error(`goal.deliver: no door for ${id} (${glyph})`);
    const { at: [x, y, z], N } = door;
    return { kind: 'deliver', id, at: [x + 2 * N[0], y + 2 * N[1], z], radius: 4, planar: true, open: true,
      wants: [{ item: 'parcel' }], reward: [{ item: 'receipt', n: 1 }] };
  });
  return [{ kind: 'bag', slice: 'bag' }, ...(d.before ? [{ kind: 'clock', start: 15, rate: 1.5 }] : []),
    ...doors, { kind: 'win-when', when: { var: receipt, gte: doors.length }, hud: 'Deliveries' }];
}

// Only compare explicit decisions against planned orders. A power's name is never evidence of a handoff.
export function deliveryPlan(world, steps) {
  const L = deliveryLevel(world), d = L?.goal?.deliver;
  if (!L || (!d && !asksDelivery(world))) return {};
  const [level] = Object.keys(world.levels);
  const game = steps.find((s) => s.key === `level-${level}-0`)?.order?.manifest?.game;
  const rules = game?.mechanics ?? [], stops = rules.filter((m) => m.kind === 'deliver');
  const parcels = steps.find((s) => s.key === 'game')?.order?.store?.slices?.find((s) => s.name === 'bag')?.init?.items?.parcel;
  const required = rules.find((m) => m.kind === 'win-when' && m.when?.var === receipt)?.when.gte;
  const dusk = rules.some((m) => m.kind === 'clock') && game.on?.dusk?.end === 'fail';
  const exit = rules.some((m) => m.kind === 'reach-exit');
  const ids = Object.keys(d?.stops ?? {});
  const bound = !!d && !exit && ids.length === required && parcels === required && stops.length === required
    && ids.every((id) => stops.some((s) => s.id === id && s.open && !s.repeat && s.wants?.[0]?.item === 'parcel' && s.reward?.[0]?.item === 'receipt'))
    && dusk === !!d.before;
  return { delivery: { level, bound, stops: stops.map((s) => s.id), parcels, required, dusk, exit,
    ...(!bound ? { next: `Check levels.${level}.goal.deliver against the planned rules. For a standalone glyph map use { stops: { cottage: 'H', shop: 'S' }, before: 'dusk' } with your own unique building glyphs.` } : {}) } };
}
