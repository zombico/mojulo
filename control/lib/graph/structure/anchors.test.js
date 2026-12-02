// structure/anchors — a building, addressable by its play block's cues. The laws: every id is unique and stable for the
// recipe; ids are scoped to their room, so furnishing one room again renumbers only its own; a piece the person named
// is called by its name; the anchors stand in the frame the level's walker stands in; a cue on one is watched over its
// own floor only; a cue naming an anchor the building has not is refused at the write with the ones it has; and a
// stage's anchors lower exactly as before.

import { describe, it, expect } from 'vitest';
import { readStructure } from './read.js';
import { buildingLevel } from './level.js';
import { buildingAnchors, itemNames, playAnchorsOf, anchorErrors, anchorsSaid, REACH_FT } from './anchors.js';
import { lowerCues, ANCHOR_REACH } from '../playscape/ui/cues.js';

const HOUSE = { kind: 'floorplan', title: 'Home', seed: 21, storeys: 2, furnish: true, windows: true };
const read = readStructure(HOUSE);
const A = buildingAnchors(read);
const inBox = (p, a) => Math.abs(p[0] - a.at[0]) <= a.half[0] + 0.01 && Math.abs(p[1] - a.at[1]) <= a.half[1] + 0.01;
// two rooms the person laid, the first holding a radio they named
const ROOMS = (extra = []) => ({ kind: 'floorplan', title: 'h', width: 40, height: 28, furnish: true, seed: 7,
  rooms: [{ x: 2, y: 2, w: 18, h: 24, glyph: 'L', items: [{ type: 'radio', name: 'grans-radio', wall: 'N' }, ...extra] }, { x: 20, y: 2, w: 18, h: 24, glyph: 'B' }] });
const anchorsOf = (m) => buildingAnchors(readStructure(m), { names: itemNames(m) });

describe('a building\'s anchors', () => {
  it('rooms by tag, doorways by their door\'s tag, pieces as <room>/<type>@<n>: every id once', () => {
    expect(A.filter((a) => a.kind === 'room').map((a) => a.id)).toEqual(read.rooms.map((r) => r.tag));
    expect(A.filter((a) => a.kind === 'doorway').map((a) => a.id)).toEqual(read.elements.doors.map((d) => d.tag));
    const props = A.filter((a) => a.kind === 'prop');
    expect(props).toHaveLength(read.objects.pieces.length);
    for (const a of props) expect(a.id).toMatch(new RegExp(`^${a.room}/[a-z0-9-]+@\\d+$`));
    expect(new Set(A.map((a) => a.id)).size).toBe(A.length);
    expect(buildingAnchors(readStructure(HOUSE))).toEqual(A);   // the same recipe, the same anchors
  });

  it('the nth of a type in its room, in placement order', () => {
    // (a type the house has more than one of in a room: chosen in code)
    const props = A.filter((a) => a.kind === 'prop');
    const twice = props.find((a) => a.id.endsWith('@2'));
    const [scope] = twice.id.split('@');
    expect(props.filter((a) => a.id.startsWith(`${scope}@`)).map((a) => a.id)).toEqual([`${scope}@1`, `${scope}@2`, ...props.filter((a) => a.id.startsWith(`${scope}@`)).slice(2).map((_, i) => `${scope}@${i + 3}`)]);
  });

  it('furnishing one room again renumbers only its own; a piece the person named keeps its name', () => {
    const before = anchorsOf(ROOMS()), after = anchorsOf(ROOMS([{ type: 'armchair', at: [0.5, 0.6] }]));
    const other = (L) => L.filter((a) => a.room === '102').map((a) => a.id);
    expect(other(after)).toEqual(other(before));
    expect(other(before).length).toBeGreaterThan(0);
    for (const L of [before, after]) expect(L.find((a) => a.id === 'grans-radio')).toMatchObject({ kind: 'prop', type: 'radio', room: '101' });
    // unnamed, the radio is a piece like the others
    expect(buildingAnchors(readStructure(ROOMS())).some((a) => a.id === 'grans-radio')).toBe(false);
  });

  it('they stand in the frame the level\'s walker stands in: the spawn in its entry room, the goal at its room', () => {
    const L = buildingLevel(read), door = read.elements.doors.find((d) => d.tag === L.door);
    expect(inBox(L.spawn, A.find((a) => a.id === door.serves))).toBe(true);
    const goal = A.find((a) => a.id === L.goal.room);
    expect([goal.at[0], goal.at[1]]).toEqual([L.goal.at[0], L.goal.at[1]]);
    expect(A.find((a) => a.id === L.door)).toMatchObject({ kind: 'doorway', exterior: true });
  });

  it('a piece is reached from its side: an arm\'s length and a step in feet, more for a long one', () => {
    expect(REACH_FT).toBeCloseTo(ANCHOR_REACH * 3.28084, 1);
    for (const a of A.filter((x) => x.kind === 'prop')) expect(a.reach).toBeGreaterThanOrEqual(REACH_FT);
  });

  it('a tool\'s answer names them for a building that is a level or plays, and for no other', () => {
    const said = anchorsSaid({ ...HOUSE, level: {} }, read);
    expect(said.rooms[0]).toBe(`${read.rooms[0].tag} ${read.rooms[0].name}`);
    expect(said.doorways).toEqual(A.filter((a) => a.kind === 'doorway').map((a) => a.id));
    expect(said.pieces).toEqual(A.filter((a) => a.kind === 'prop').map((a) => a.id));
    expect(anchorsSaid({ ...HOUSE, play: {} }, read)).toEqual(said);
    expect(anchorsSaid(HOUSE, read)).toBeNull();
  });

  it('only a building with a play block has them for its cues', () => {
    expect(playAnchorsOf(HOUSE)).toBeUndefined();
    expect(playAnchorsOf({ ...HOUSE, play: {} })).toEqual(A);
    expect(playAnchorsOf({ kind: 'stage', play: {} })).toBeUndefined();
  });
});

describe('a cue on a building anchor', () => {
  const upstairs = A.find((a) => a.kind === 'prop' && a.storey === 1), downstairs = A.find((a) => a.kind === 'room' && a.storey === 0);
  const zone = (when, anchors = A) => lowerCues({ cues: [{ id: 'c', when, then: { say: 'hm' }, until: { ttl: 2 } }] }, { anchors }).sources[0];

  it('is watched over its own floor: a box from that floor up to the next, never from the floor below', () => {
    const z = zone({ near: { anchor: upstairs.id } });
    expect(z.planar).toBe(false);
    expect(z.at.slice(0, 2)).toEqual(upstairs.at.slice(0, 2));
    expect(z.half.slice(0, 2)).toEqual([upstairs.reach, upstairs.reach]);
    const floor0 = read.storeys.find((s) => s.index === 0), floor1 = read.storeys.find((s) => s.index === 1);
    expect(z.at[2] - z.half[2]).toBeGreaterThan(floor0.baseZ + 5.3 + 1);   // a walker's eye downstairs is below it
    expect(z.at[2] - z.half[2]).toBeLessThanOrEqual(floor1.baseZ);
    expect(z.at[2] + z.half[2]).toBeGreaterThan(floor1.baseZ + 5.3);
  });

  it('a room is the room itself when the cue gives no r; an r of its own is a square of it', () => {
    expect(zone({ enter: { anchor: downstairs.id } }).half.slice(0, 2)).toEqual(downstairs.half);
    expect(zone({ enter: { anchor: downstairs.id, r: 2 } }).half.slice(0, 2)).toEqual([2, 2]);
  });

  it('a use cue stands where the piece does, the place one press answers', () => {
    const z = lowerCues({ cues: [{ id: 'c', when: { use: { anchor: upstairs.id } }, then: { say: 'hm' } }] }, { anchors: A }).sources[0];
    expect(z).toMatchObject({ zone: `use-${upstairs.id}`, use: upstairs.id, planar: false });
  });

  it('a stage\'s anchors (no span, no reach) lower exactly as before: a flat disc of the arm\'s length', () => {
    const stage = [{ id: 'coffin-2', kind: 'set-piece', at: [3, 4, 0] }];
    expect(zone({ near: { anchor: 'coffin-2' } }, stage)).toEqual({ type: 'zone', zone: 'cue-c', at: [3, 4, 0], radius: ANCHOR_REACH, planar: true });
    expect(lowerCues({ cues: [{ id: 'c', when: { use: { anchor: 'coffin-2' } }, then: { say: 'hm' } }] }, { anchors: stage }).sources[0])
      .toEqual({ type: 'zone', zone: 'use-coffin-2', at: [3, 4, 0], radius: ANCHOR_REACH, planar: true, use: 'coffin-2' });
  });
});

describe('the write refuses a cue naming an anchor the building has not', () => {
  const piece = A.find((a) => a.kind === 'prop'), [room] = piece.id.split('/');
  const play = (id) => ({ cues: [{ id: 'c', when: { use: { anchor: id } }, then: { say: 'hm' } }] });

  it('a room-scoped id that is not there lists its room\'s; a bare word lists the rooms and doorways', () => {
    expect(anchorErrors({ ...HOUSE, play: play(piece.id) }, read)).toEqual([]);
    const [e] = anchorErrors({ ...HOUSE, play: play(`${room}/nothing@1`) }, read);
    expect(e).toMatch(new RegExp(`'${room}/nothing@1', which this building has not: room ${room} has ${piece.id}`));
    const [f] = anchorErrors({ ...HOUSE, play: play('dresser-1') }, read);
    expect(f).toMatch(/its rooms and doorways are 101, /);
    expect(f).toMatch(/a piece is <room>\/<type>@<n> \(card building-level\)$/);
  });

  it('a spot of the play\'s own is a place too; no play block, or one that does not read, is not its to judge', () => {
    expect(anchorErrors({ ...HOUSE, play: { spots: [{ id: 'chair', at: [1, 1] }], ...play('chair') } }, read)).toEqual([]);
    expect(anchorErrors(HOUSE, read)).toEqual([]);
    expect(anchorErrors({ ...HOUSE, play: { cues: 'no' } }, read)).toEqual([]);
  });
});
