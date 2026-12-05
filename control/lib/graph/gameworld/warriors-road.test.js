import { describe, it, expect } from 'vitest';
import { WARRIORS_ROAD_ID, WARRIORS_ROAD, FIGHT_HOUSE_IDS, houseOf, houseQuick, houseBody, houseLook } from './warriors-road.js';
import { readFightLevel } from '../versus/versus-levels.js';
import { readVersusManifest, versusGameData } from '../versus/versus-page.js';
import { quickVersus, fightArenas, quickWorld } from './quick.js';
import { variantOf, railSheet } from './rails.js';

const asHero = (cast) => ({ create: { as: 'hero', spec: { cast } } });

describe('a fight\'s house game: Warrior\'s Road II', () => {
  it('lays its register and its arenas under the person\'s words, theirs winning; refuses another register', () => {
    const Q = houseQuick({ goal: 'fight', house: WARRIORS_ROAD_ID });
    expect(Q.register).toBe(WARRIORS_ROAD.register);
    expect(Q.arenas.map((a) => a.id)).toEqual(WARRIORS_ROAD.arenas.map((a) => a.id));
    const own = [{ id: 'mine', kit: 'gothic-nave' }];
    expect(houseQuick({ goal: 'fight', house: WARRIORS_ROAD_ID, arenas: own }).arenas).toBe(own);
    expect(() => houseQuick({ goal: 'fight', house: WARRIORS_ROAD_ID, register: 'anime' })).toThrow(/leave register out/);
    expect(() => houseOf('nope')).toThrow(new RegExp(FIGHT_HOUSE_IDS[0]));
  });

  it('the quick door lays it: the house\'s name unless the world names its own, its arenas and the training ground', () => {
    const W = quickWorld({ id: 'w', quick: { goal: 'fight', house: WARRIORS_ROAD_ID } });
    expect(W.name).toBe(WARRIORS_ROAD.name);
    expect(W.quick).toMatchObject({ house: WARRIORS_ROAD_ID, register: WARRIORS_ROAD.register });
    expect(W.quick.arenas.map((a) => a.id)).toEqual([...WARRIORS_ROAD.arenas.map((a) => a.id), 'training']);
    expect(quickWorld({ id: 'w', name: 'Mine', quick: { goal: 'fight', house: WARRIORS_ROAD_ID } }).name).toBe('Mine');
    expect(() => quickWorld({ id: 'w', quick: { goal: 'fight', house: 'nope' } })).toThrow(/house/);
  });

  it('its arenas are fight levels the loader reads', () => {
    for (const a of WARRIORS_ROAD.arenas) expect(readFightLevel(a.level).kind).toBe(a.level.kind);
  });

  it('every arena of a house game lights its bodies by the one key: none carries a sun of its own', () => {
    const Q = houseQuick({ goal: 'fight', house: WARRIORS_ROAD_ID });
    const arenas = fightArenas({ ...Q, arenas: [...Q.arenas, { id: 'training', level: { kind: 'greybox', preset: 'training' } }] }, { title: 'T' });
    expect(arenas.length).toBeGreaterThan(1);
    for (const a of arenas) {
      expect(a.manifest.versus.register).toBe(WARRIORS_ROAD.register);
      expect(a.manifest.versus.sun).toBeUndefined();
    }
  });

  it('rolls a man the realistic body jacked, a woman the Saikyo female under the realistic head; nothing for a non-person', () => {
    expect(houseBody(WARRIORS_ROAD_ID, asHero('male'))).toMatchObject({ form: 'realistic', physique: 'jacked' });
    expect(houseBody(WARRIORS_ROAD_ID, asHero({ pole: 'female' }))).toMatchObject({ head: 'relational', animeBody: 'mizuki', tune: { head: 0.91, neckGirth: 1.3 } });
    expect(houseBody(WARRIORS_ROAD_ID, { create: { as: 'beast' } })).toBeNull();
    // (a copy: the row is never handed out to be changed)
    const b = houseBody(WARRIORS_ROAD_ID, asHero('male'));
    b.physique = 'lean';
    expect(WARRIORS_ROAD.bodies.male.physique).toBe('jacked');
  });

  it('the game row carries its house and its roll; the page draws in its skin and says its words', () => {
    const roll = [{ role: 'Starring', names: ['Kata', 'Rin'] }];
    const game = quickVersus({ goal: 'fight', house: WARRIORS_ROAD_ID }, { title: WARRIORS_ROAD.name, front: { credits: { roll } } });
    expect(game).toMatchObject({ house: WARRIORS_ROAD_ID, front: { credits: { roll } } });
    expect(readVersusManifest(game).ok).toBe(true);
    expect(readVersusManifest({ ...game, house: 'nope' }).ok).toBe(false);
    const data = versusGameData(game);
    expect(data).toMatchObject({ ...houseLook(WARRIORS_ROAD_ID), credits: roll });
    // (a game with no house is drawn as it always was)
    const plain = versusGameData({ title: 'P' });
    expect(plain.skin).toBeUndefined();
    expect(plain.credits).toBeUndefined();
  });

  it('is the fighting rail\'s variant: its sheet names its quick door\'s house', () => {
    const V = variantOf('mojulo-fighter', WARRIORS_ROAD_ID);
    expect(V.name).toBe(WARRIORS_ROAD.name);
    expect(JSON.stringify(railSheet('mojulo-fighter', WARRIORS_ROAD_ID))).toContain(`house: '${WARRIORS_ROAD_ID}'`);
  });
});
