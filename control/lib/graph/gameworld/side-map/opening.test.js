// The run and gun's opening stage (side-map/opening.js). The concepts: it is the first level's teaching order with the
// beats between, its climbs narrow (a chimney) or wide (a tower crossed and back) and its chute tight; it holds every
// law laid for Galaxy Boy; nothing in it asks the air dash, and the bot plays it to its end on a reach without one (the
// Regular hero's); its foes are named for each spawner; its tops are layered and its open zones hung on the skyline,
// which stands apart from the play.
import { describe, it, expect } from 'vitest';
import { openingSideMap, OPENING_FOES } from './opening.js';
import { readSideMap } from './zones.js';
import { layoutSideMap } from './layout.js';
import { dressSideMap } from './dress.js';
import { paintSideMap } from './paint.js';
import { sideMapLaws } from './laws.js';
import { playSideMap } from './bot.js';
import { SIDE_MAP_FOES } from '../platformer-game.js';
import { sideMapOf } from './scene.js';
import { TEACH } from '../course.js';
import { reachOf } from '../feel/reach.js';
import { readFeel } from '../feel/lower.js';

const full = reachOf(readFeel({ pole: 'galaxy-boy', takes: true }));
// (the Regular hero's reach: no air dash, galaxy-gear.js)
const regular = { ...full, moves: Object.fromEntries(Object.entries(full.moves).filter(([m]) => m !== 'airDash')) };

describe('the run and gun\'s opening stage', () => {
  it('teaches in the first level\'s order, its climbs narrow or wide and its chute tight', () => {
    const M = readSideMap(openingSideMap({ boss: 'drake' }));
    expect(M.zones.filter((z) => z.teach).map((z) => z.teach)).toEqual(TEACH.filter((t) => ['basic', 'meet', 'advanced', 'gauntlet', 'boss'].includes(t)));
    expect(M.zones[0]).toMatchObject({ beat: 'rest', open: true });
    expect(M.zones.filter((z) => z.climb).map((z) => z.climb).every((c) => ['chimney', 'tower', 'atrium'].includes(c))).toBe(true);
    expect(M.zones.find((z) => z.drop === 'chute')).toMatchObject({ beat: 'commit' });
    expect(M).toMatchObject({ ground: 'layered', backdrop: 'skyline', boss: 'drake', start: 'Mission Start' });
    expect(M.zones.find((z) => z.mini)).toMatchObject({ kind: 'room', mini: 'bulwark' });
  });
  it('laid for Galaxy Boy, it holds every law and asks no air dash; the bot plays it to its end without one', () => {
    const map = openingSideMap({ boss: 'drake' }), L = layoutSideMap(map, { reach: regular, stature: 1.67 }), D = dressSideMap(L, map, { seed: 1 }), P = paintSideMap(L, D, { seed: 1 });
    expect(sideMapLaws(L, regular, { dress: D, paint: P }).filter((l) => !l.holds).map((l) => `${l.id}: ${l.says}`)).toEqual([]);
    expect(L.gaps.filter((g) => g.teaches === 'airDash')).toEqual([]);
    const R = playSideMap(L, regular, { stature: 1.67 });
    expect({ done: R.done, falls: R.falls }).toEqual({ done: true, falls: 0 });
    expect(D.zones.filter((z) => !z.indoor).length).toBeGreaterThan(0);
  });
  it('names a foe of the bestiary for every spawner', () => {
    const L = layoutSideMap(openingSideMap(), { reach: regular, stature: 1.67 });
    expect(OPENING_FOES.length).toBe(L.spawners.length);
    for (const id of OPENING_FOES) expect(SIDE_MAP_FOES[id]).toBeDefined();
  });
  it('its painted skyline stands apart from the play, its light its distance\'s (the backdrop-apart law)', () => {
    const S = sideMapOf({ kind: 'geocube', show: 'sidemap', cube: 'city-night', seed: 1, sidemap: openingSideMap() });
    expect(S.laws.find((l) => l.id === 'backdrop-apart')).toMatchObject({ holds: true });
    expect(S.skyline.lanes.length).toBeGreaterThan(0);
  });
});
