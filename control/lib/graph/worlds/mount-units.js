/**
 * MOUNT UNITS — a world's horses (`mounts`: a controllable world's, or a gameworld level's lowered onto it) laid on the
 * world it is resolved into, and the hero who rides them taught to: each horse a body on the `ride` rule with its `mount`
 * (worlds/controllable/mount.js: where its rider stands to get on, its getting-on and -off clips), drawn by its coat's
 * figure (lib/graph/mount/game.js mountRide: one welded skin the page binds to its bones); the pilot's hero given its
 * riding clips, solved on its own rig to this horse's tack, and marked as one that `rides`. The solve is built here, not
 * stored, once per rider and coats, and kept.
 *
 *   readMounts(raw)                   → the key read: [{ at: [x, y, z?], heading?, breed?, coat?, name?, call?, ridden? }] (`ridden`: the
 *                                       hero starts in its saddle at the spawn, one horse at most; `call`: it comes
 *                                       when its rider whistles, `name` said in the prompt; a bare count lays that many
 *                                       bays beside the spawn), or a thrown error saying what is wrong; absent ⇒ null
 *   mountRider(mounts, { R, dz })     → the riding clips for a hero's rig (its layered pack's `ride` hook), the solve kept
 *   lowerMounts(payload, mounts, sol) → the horses laid after the world's own entities, their figures beside them, the
 *                                       rider marked; `sol` the solve the hero's hook made, or none (no hero rides: the
 *                                       horses stand loose, no one to get on)
 */
import { breedOf } from '../mount/breeds.js';
import { COATS } from '../mount/coats.js';

// Cache by build rather than race lineup. Changing lane order should not rebake the hair and rider.
const SOLVES = new Map();
const key = (mounts, R, dz) => JSON.stringify([mounts.map(figureKey), dz, R ? R.bones?.map((b) => b.id) : null, R ? Object.entries(R.joints || {}).map(([k, v]) => [k, v.map((x) => Math.round(x * 1e4))]) : null]);
const coatOf = (m) => m.coat ?? breedOf(m.breed)?.coat ?? 'bay';
const figureKey = (m) => m.breed ? m.breed + ':' + coatOf(m) : coatOf(m);

export function readMounts(raw) {
  if (raw == null) return null;
  const bad = (m) => new Error(`mounts: ${m}`);
  if (Number.isInteger(raw)) {
    if (raw < 1 || raw > 8) throw bad('a count is 1 to 8 horses');
    return Array.from({ length: raw }, (_, i) => ({ beside: i }));
  }
  if (!Array.isArray(raw) || !raw.length) throw bad('a list of horses ({ at: [x, y], heading?, coat? }) or a count');
  if (raw.length > 8) throw bad('at most 8 horses');
  const out = raw.map((m, i) => {
    if (!m || typeof m !== 'object') throw bad(`[${i}] is { at: [x, y], heading?, coat? }`);
    if (m.at !== undefined && !(Array.isArray(m.at) && (m.at.length === 2 || m.at.length === 3) && m.at.every(Number.isFinite))) throw bad(`[${i}].at is [x, y] or [x, y, z] in metres`);
    if (m.heading !== undefined && !Number.isFinite(m.heading)) throw bad(`[${i}].heading is radians (0 faces +x)`);
    if (m.breed !== undefined) breedOf(m.breed);
    if (m.coat !== undefined && !Object.hasOwn(COATS, m.coat)) throw bad(`[${i}].coat is one of ${Object.keys(COATS).join(', ')}`);
    if (m.name !== undefined && !(typeof m.name === 'string' && m.name.trim() && m.name.length <= 24)) throw bad(`[${i}].name is the horse's name, a word or two`);
    if (m.call !== undefined && m.call !== true) throw bad(`[${i}].call is true: the horse comes when its rider calls (a whistle)`);
    if (m.ridden !== undefined && m.ridden !== true) throw bad(`[${i}].ridden is true: the hero starts in the saddle`);
    return { ...(m.at ? { at: m.at.slice() } : { beside: i }), ...(m.heading !== undefined ? { heading: m.heading } : {}), ...(m.breed ? { breed: m.breed } : {}), ...(m.coat ? { coat: m.coat } : {}), ...(m.name ? { name: m.name.trim() } : {}), ...(m.call ? { call: true } : {}), ...(m.ridden ? { ridden: true } : {}) };
  });
  if (out.filter((m) => m.ridden).length > 1) throw bad('one horse at most is ridden from the start (the hero has one saddle)');
  return out;
}

export async function mountRider(mounts, rider = null) {
  const { mountRide } = await import('../mount/game.js');
  return mountRiderSync(mounts, rider, mountRide);
}

/** One solve per build, shared by its coats. Only the rider needs distinct clip names
 * across builds since all the riding clips go into the same hero figure. */
export function mountRiderSync(mounts, rider, mountRide) {
  const groups = new Map(), figures = {}, clips = {}, builds = new Map();
  for (const m of mounts) {
    if (!groups.has(m.breed)) groups.set(m.breed, new Set());
    groups.get(m.breed).add(coatOf(m));
  }
  for (const [breed, coats] of groups) {
    const colours = [...coats];
    const k = key(colours.map((coat) => ({ breed, coat })), rider?.R ?? null, rider?.dz ?? 0);
    if (!SOLVES.has(k)) {
      const result = mountRide(rider, { breed, coats: colours });
      if (SOLVES.size >= 16) SOLVES.delete(SOLVES.keys().next().value);
      SOLVES.set(k, result);
    }
    const solve = SOLVES.get(k);
    if (!breed && groups.size === 1) return solve;
    const prefix = groups.size > 1 && breed ? breed + '_' : '';
    for (const [name, clip] of Object.entries(solve.clips)) clips[prefix + name] = clip;
    for (const [coat, figure] of Object.entries(solve.figures)) figures[figureKey({ breed, coat })] = figure;
    builds.set(breed, { rule: solve.rule, mount: prefix && solve.mount ? { ...solve.mount, riderPrefix: prefix } : solve.mount });
  }
  return { figures, clips, builds };
}

export async function lowerMounts(payload, mounts, sol = null, { riderId = null } = {}) {
  if (!payload || !mounts?.length) return payload;
  const S = sol ?? await mountRider(mounts, null);
  const ents = payload.entities || [];
  const spawn = (riderId && ents.find((e) => e && e.id === riderId)) || ents.find((e) => e && e.pilotable) || null;
  const s0 = spawn?.transform?.pos ?? [0, 0, 0], h0 = spawn?.transform?.heading ?? 0;
  const horses = mounts.map((m, i) => {
    // (a horse laid beside the spawn: three metres to its right and a little ahead, each further one two metres on)
    // (one RIDDEN from the start, `ridden`: under the hero at the spawn, its rider seated there, mount.js `up`)
    const build = S.builds?.get(m.breed) ?? S;
    const up = m.ridden && sol && riderId && spawn?.id === riderId;
    const at = up ? s0 : m.at ?? (() => { const r = [Math.cos(h0 - Math.PI / 2), Math.sin(h0 - Math.PI / 2)], f = [Math.cos(h0), Math.sin(h0)], d = 3 + 2 * (m.beside ?? i); return [s0[0] + r[0] * d + f[0] * 1.5, s0[1] + r[1] * d + f[1] * 1.5, s0[2] ?? 0]; })();
    return {
      // (no one to ride them: they stand loose, never offered, reach 0)
      // (a horse that comes when called, `call`, and its `name`: the page's whistle, channels/mount-ride.js)
      id: `mount-${i + 1}`, mount: { ...(build.mount ?? { reach: 0 }), ...(m.call ? { call: true } : {}), ...(m.name ? { name: m.name } : {}), ...(up ? { up: riderId } : {}) }, rule: build.rule,
      body: { type: 'figure-rig', figure: `mount:${figureKey(m)}` },
      transform: { pos: [at[0], at[1], at[2] ?? 0], heading: up ? h0 : m.heading ?? h0 },
    };
  });
  payload.entities = [...ents, ...horses];
  payload.figures = { ...(payload.figures || {}), ...Object.fromEntries(Object.entries(S.figures).map(([c, f]) => [`mount:${c}`, f])) };
  if (sol && riderId) { const r = payload.entities.find((e) => e && e.id === riderId); if (r) r.rides = true; }
  payload.nonBakeable = true;
  return payload;
}
