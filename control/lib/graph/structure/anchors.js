/**
 * structure/anchors — a building, addressable by a play block's cues, as a stage is (era/anchors.js). The structure read
 * already knows the rooms, the doors between them and where every piece stands; this names them, in the building's
 * World frame (feet, as its walker and its level stand), so a cue can say `when: { use: { anchor: '101/dresser@1' } }`
 * and be placed beside the dresser:
 *
 *   buildingAnchors(read, { names? })   → [{ id, kind, room?, at, reach, … }]
 *   itemNames(manifest)                 → the names the person gave their own items (rooms[].items[].name)
 *   playAnchorsOf(manifest)             → a building's anchors when it carries a play block, else undefined (and for
 *                                         anything the structure reader does not read)
 *   anchorsSaid(manifest, read)         → the anchors in a tool's answer, for a building that is a level or carries a
 *                                         play block: { rooms, doorways, pieces } (ids), else null
 *   anchorErrors(manifest, read)        → the write's check: a cue naming an anchor the building has not, refused with
 *                                         the ones it has (a cue that could never fire)
 *
 * Ids, short and stable for a recipe, and scoped to their room so a room furnished again renumbers only its own:
 *   - a room: its tag ('101'), kind `room` (its name, role and glyph beside it);
 *   - a doorway: its door's tag ('101A'), kind `doorway`, `between` the rooms it joins;
 *   - a piece: `<room>/<type>@<n>`, the nth of that type in the room in placement order ('101/armchair@2'), kind `prop`;
 *     a piece the person placed and named (an item's `name`) is that name.
 * `reach` is the distance round the anchor a cue that gives no `r` of its own watches, in feet: a stage's arm's length
 * and a step (cues.js ANCHOR_REACH, metres) in feet, and for a piece wider than that, half its longer side and two feet
 * more, so it is reached from its side. A room's reach is half its shorter side; with no `r`, a cue on a room watches the
 * room itself (`half`). `span` is the heights a walker on that floor stands between: the floors stack, so a cue's zone on
 * a building anchor is a box over its own floor (cues.js), and the room below an upstairs dresser never reaches it.
 *
 * Never put on the payload: the World lowers a play block's cues on them (worlds/world-scene.js), so a building with
 * no play block is built byte for byte as before. Pure.
 */
import { planToWorld } from './level.js';
import { readStructure } from './read.js';
import { ANCHOR_REACH, unplacedAnchors } from '../playscape/ui/cues.js';
import { spotAnchors, withStands } from '../playscape/ui/cast.js';

export const FT_PER_M = 3.28084;
const r2 = (n) => Math.round(n * 100) / 100;
/** A stage's arm's length and a step, in a building's feet. */
export const REACH_FT = r2(ANCHOR_REACH * FT_PER_M);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'thing';

/** The names the person gave their own items, on the house's rooms or on each level's. */
export function itemNames(m) {
  const rooms = [...(Array.isArray(m?.rooms) ? m.rooms : []), ...(Array.isArray(m?.levels) ? m.levels.flatMap((l) => (l && Array.isArray(l.rooms) ? l.rooms : [])) : [])];
  return new Set(rooms.flatMap((r) => (r && Array.isArray(r.items) ? r.items : [])).filter((it) => it && typeof it.name === 'string' && it.name).map((it) => it.name));
}

export function buildingAnchors(read, { names = new Set() } = {}) {
  const { toWorld } = planToWorld(read);
  const zOf = new Map(read.storeys.map((s) => [s.index, r2(s.baseZ)]));
  // the heights a walker on each floor stands between (its feet to its eye and over), clear of the floor above
  const spanOf = new Map(read.storeys.map((s) => [s.index, [r2(s.baseZ - 0.5), r2(s.baseZ + s.height - 0.5)]]));
  const span = (i) => ({ span: spanOf.get(i) ?? [-0.5, 8] });
  const roomOf = new Map(read.rooms.map((r) => [r.tag, r]));
  const out = [];
  for (const r of read.rooms) {
    out.push({ id: r.tag, kind: 'room', name: r.name, role: r.role, ...(r.glyph ? { glyph: r.glyph } : {}), storey: r.storey,
      at: [...toWorld([r.rect.x + r.rect.w / 2, r.rect.y + r.rect.h / 2]), zOf.get(r.storey) ?? 0], reach: r2(Math.min(r.rect.w, r.rect.h) / 2),
      half: [r2(r.rect.w / 2), r2(r.rect.h / 2)], ...span(r.storey) });
  }
  for (const d of read.elements.doors) {
    out.push({ id: d.tag, kind: 'doorway', between: [...(d.connects || [])], ...(d.exterior ? { exterior: true } : {}), storey: d.storey,
      at: [...toWorld([d.at.x, d.at.y]), zOf.get(d.storey) ?? 0], width: d.width, reach: REACH_FT, ...span(d.storey) });
  }
  const taken = new Set(out.map((a) => a.id)), counts = new Map();
  for (const p of read.objects.pieces) {
    const scope = p.room && roomOf.has(p.room) ? p.room : `L${(p.storey ?? 0) + 1}`;
    const word = slug(p.type), k = `${scope}/${word}`, n = (counts.get(k) || 0) + 1;
    counts.set(k, n);
    // a piece the person named is called by that name (once, and never over a room's or a door's)
    const own = (p.source === 'item' || p.source === 'ref') && p.name && names.has(p.name) && !taken.has(p.name) ? p.name : null;
    const id = own ?? `${k}@${n}`;
    taken.add(id);
    const { x, y, w, h } = p.rect;
    out.push({ id, kind: 'prop', type: p.type, ...(p.room ? { room: p.room } : {}), storey: p.storey ?? 0,
      at: [...toWorld([x + w / 2, y + h / 2]), zOf.get(p.storey ?? 0) ?? 0], reach: r2(Math.max(REACH_FT, Math.max(w, h) / 2 + 2)), ...span(p.storey ?? 0) });
  }
  return out;
}

/** The anchors a building's play block is lowered on: only for a building that carries one (a play block is an object). */
export function playAnchorsOf(m) {
  if (!m || !m.play || typeof m.play !== 'object' || Array.isArray(m.play)) return undefined;
  let read = null;
  try { read = readStructure(m); } catch { return undefined; }
  return read ? buildingAnchors(read, { names: itemNames(m) }) : undefined;
}

const LISTED = 16;
/**
 * THE WRITE'S CHECK: a building's cues that name an anchor it does not carry (nor a spot of the play's own), each with
 * the anchors it might have meant: a room-scoped id's room's, else the rooms and doorways. [] when every anchor named is
 * there, when it carries no play block, or when its play block does not read (playErrors says why).
 */
export function anchorErrors(m, read) {
  if (!read || !m || !m.play || typeof m.play !== 'object' || Array.isArray(m.play)) return [];
  const have = [...spotAnchors(m.play), ...withStands(buildingAnchors(read, { names: itemNames(m) }))];
  let lost;
  try { lost = unplacedAnchors(m.play, have); } catch { return []; }
  return lost.map((id) => {
    const scope = id.includes('/') ? id.split('/')[0] : null;
    const pool = (scope && have.some((a) => a.id.startsWith(`${scope}/`)) ? have.filter((a) => a.id.startsWith(`${scope}/`)) : have.filter((a) => a.kind === 'room' || a.kind === 'doorway' || a.kind === 'spot')).map((a) => a.id);
    const listed = pool.slice(0, LISTED).join(', ') + (pool.length > LISTED ? `, and ${pool.length - LISTED} more` : '');
    return `play.cues name the anchor '${id}', which this building has not: ${scope && pool.length && pool[0].includes('/') ? `room ${scope} has ${listed}` : `its rooms and doorways are ${listed}; a piece is <room>/<type>@<n>`} (card building-level)`;
  });
}

/** The anchors a tool's answer names, so a cue can be written on them: only for a building that is a level or plays. */
export function anchorsSaid(m, read) {
  const plays = m && ((m.level && typeof m.level === 'object') || (m.play && typeof m.play === 'object' && !Array.isArray(m.play)));
  if (!plays || !read) return null;
  const A = buildingAnchors(read, { names: itemNames(m) }), of = (k) => A.filter((a) => a.kind === k);
  return { rooms: of('room').map((a) => `${a.id} ${a.name}`), doorways: of('doorway').map((a) => a.id), pieces: of('prop').map((a) => a.id) };
}
