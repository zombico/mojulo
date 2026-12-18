// A single round. Bind by glyph, never by the order of buildings or a model's guess at coordinates.
import { asksDelivery, deliveryLevel } from './core-loop.js';

const record = (v) => v && typeof v === 'object' && !Array.isArray(v);
const stopName = (id) => id.replace(/-/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
const receipt = 'held:bag:receipt';

export function readDelivery(goal, grid, at) {
  const d = goal.deliver;
  const fail = (why) => { throw new Error(`gameworld: ${at}.goal.deliver: ${why}`); };
  if (Object.keys(goal).length !== 1 || !record(d) || Object.keys(d).some((k) => !['stops', 'before', 'clock'].includes(k))
    || (d.clock !== undefined && d.clock !== true) || !record(d.stops) || !Object.keys(d.stops).length || (d.before !== undefined && d.before !== 'dusk')) {
    fail("use { stops: { cottage: 'H', shop: 'S' }, before?: 'dusk', clock?: true } as the only goal");
  }
  const seen = new Set();
  for (const [id, glyph] of Object.entries(d.stops)) {
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(id)) fail(`invalid stop id ${id}, use lower-case names`);
    const places = grid.cells.filter((c) => c.kind === 'place' && c.place?.use && c.glyph === glyph);
    if (places.length !== 1) fail(`${id} needs exactly one building marked ${glyph}`);
    if (!places[0].open.length) fail(`${id} (${glyph}) needs a path beside its door`);
    if (seen.has(glyph)) fail(`two stops share ${glyph}`);
    seen.add(glyph);
  }
}

export function deliveryRules(d, ends) {
  const doors = Object.entries(d.stops).map(([id, glyph]) => {
    const door = ends.places.find((p) => p.glyph === glyph);
    if (!door) throw new Error(`goal.deliver: no door for ${id} (${glyph})`);
    const { at: [x, y, z], N } = door;
    // The path ends five metres out. Let walkers hand over from the lane or at the door.
    return { kind: 'deliver', id, message: 'Delivered to ' + stopName(id), at: [x + 4 * N[0], y + 4 * N[1], z], radius: 4.5, planar: true, open: true,
      wants: [{ item: 'parcel' }], reward: [{ item: 'receipt', n: 1 }] };
  });
  return [{ kind: 'bag', slice: 'bag' }, ...(d.before || d.clock ? [{ kind: 'clock', start: 15, rate: 1.5, dial: true }] : []),
    ...doors, { kind: 'win-when', when: { var: receipt, gte: doors.length }, hud: 'Delivered', progress: true }];
}

// Only compare explicit decisions against planned orders. A power's name is never evidence of a handoff.
export function deliveryPlan(world, steps, { studio = false } = {}) {
  const L = deliveryLevel(world), d = L?.goal?.deliver;
  if (!L || (!d && !asksDelivery(world))) return {};
  const [level] = Object.keys(world.levels);
  const manifest = steps.find((s) => s.key === `level-${level}-0`)?.order?.manifest;
  const game = manifest?.game;
  const rules = game?.mechanics ?? [], stops = rules.filter((m) => m.kind === 'deliver');
  const parcels = steps.find((s) => s.key === 'game')?.order?.store?.slices?.find((s) => s.name === 'bag')?.init?.items?.parcel;
  const required = rules.find((m) => m.kind === 'win-when' && m.when?.var === receipt)?.when.gte;
  const clock = rules.some((m) => m.kind === 'clock');
  const dusk = clock && game.on?.dusk?.end === 'fail';
  const exit = rules.some((m) => m.kind === 'reach-exit');
  const ids = Object.keys(d?.stops ?? {});
  const bound = !!d && !exit && ids.length === required && parcels === required && stops.length === required
    && ids.every((id) => stops.some((s) => s.id === id && s.open && !s.repeat && s.wants?.[0]?.item === 'parcel' && s.reward?.[0]?.item === 'receipt'))
    && clock === !!(d.before || d.clock) && dusk === !!d.before;
  const step = manifest?.guide?.steps?.[0];
  const guided = manifest?.guide?.source === 'delivery' && step?.near?.length === stops.length && stops.length > 0
    && step.when?.var === receipt && step.when.gte === required
    && stops.every((s) => step.radius === s.radius && step.near.some((q) => q.v === 'delivered-' + s.id && q.say
      && s.at.every((v, i) => v === q.at[i])));
  // A planned second body establishes a question, never the creator's credit policy.
  const second = manifest?.seats?.bodies?.[0];
  const checkCredit = studio && bound && guided && world.intent?.cube?.soul?.contest === 'co-op'
    && manifest.seats?.bodies?.length === 1 && second && manifest.entities?.some(e => e.id === second && e.pilotable);
  return { delivery: { level, bound, guided, stops: stops.map((s) => s.id), parcels, required, dusk, exit,
    ...(checkCredit ? { checkCredit: true } : {}),
    ...(!bound ? { next: `Check levels.${level}.goal.deliver against the planned rules. For a standalone glyph map use { stops: { cottage: 'H', shop: 'S' }, before: 'dusk' } with your own unique building glyphs.` } : {}) } };
}

// The active zone is also the guide's target. Any door can pay, even while another is highlighted.
export function deliveryGuide(mechanics, timed) {
  const doors = mechanics.filter((m) => m.kind === 'deliver');
  const near = doors.map(({ id, at }) => ({
    at, v: 'delivered-' + id,
    say: 'Deliver to ' + stopName(id) + (timed ? ' by 18:00' : ''),
  }));
  return {
    source: 'delivery',
    intro: 'Walk into the light to deliver. Any order.' + (timed ? ' Finish before 18:00.' : ''),
    steps: [{ at: near[0].at, say: near[0].say, radius: doors[0].radius, ring: true, near,
      when: { var: receipt, gte: doors.length } }],
    done: 'All parcels delivered',
  };
}
