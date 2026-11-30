// THE EBON PRAETORS (praetors.js): each a duel the boss director plays (its named moves told and opened after, its
// phases quickening), held to the boss laws on the knight's own body (its run and its roll, no jump), stood in its
// arena's boss room by the level's tasks. One Praetor picked in code: the first in the order (the concept).
import { describe, it, expect } from 'vitest';
import { PRAETORS, PRAETOR_IDS, praetorBoss, praetorLaws, praetorEntry, KNIGHT_BODY } from './praetors.js';
import { EBON_CAST, EBON_LEVELS, ebonLevelPlan, praetorOfLevel } from './ebon-levels.js';
import { readBoss } from '../boss/bosses.js';
import { bossRule } from '../boss/stand.js';
import { composeLive } from '../worlds/controllable/compose.js';
import { poleCard } from './feel/cards.js';

const id = PRAETOR_IDS.slice().sort((a, b) => PRAETORS[a].order - PRAETORS[b].order)[0];
const P = PRAETORS[id];

describe('a Praetor\'s duel', () => {
  it('is a boss the director reads: its moves the shelf\'s patterns in its own words, its phases falling and quickening', () => {
    const B = readBoss(praetorBoss(id));
    expect(Object.keys(B.moves).length).toBeGreaterThanOrEqual(3);
    for (const [m, x] of Object.entries(P.moves)) expect([m, B.moves[m].says]).toEqual([m, x.says]);
    expect(praetorLaws(id).filter((l) => !l.holds)).toEqual([]);
  });
  it('is measured on the knight\'s body: its run, its roll, no jump', () => {
    const K = poleCard('ebon-spirits');
    expect(KNIGHT_BODY.speed).toBe(K.ground.run);
    expect(KNIGHT_BODY.dive.dur).toBeCloseTo(K.dodge.frames / 60, 2);
    expect(KNIGHT_BODY.dive.iframes).toBeCloseTo((K.dodge.iframes[1] - K.dodge.iframes[0]) / 60, 2);
    expect(K.jump.none).toBe(true);
    expect(KNIGHT_BODY).not.toHaveProperty('jump');
  });
  it('stands in the level its row names, its boss room\'s fight; a plan with no Praetor yet keeps the dark knight', () => {
    expect(EBON_CAST[id]).toEqual(praetorEntry(id));
    const plan = ebonLevelPlan(P.arena), boss = Object.values(plan.fights).find((F) => F.kind === 'boss');
    expect(boss.waves).toEqual([{ [id]: 1 }]);
    expect(praetorOfLevel(P.arena)).toBe(id);
    const other = Object.keys(EBON_LEVELS).find((k) => !praetorOfLevel(k));
    if (other) expect(Object.values(ebonLevelPlan(other).fights).find((F) => F.kind === 'boss').waves).toEqual([{ boss: 1 }]);
  });
  it('on the runtime: it takes its named moves at its tempo, each laid with its tell, against the knight', () => {
    const CW = composeLive(), rule = bossRule(praetorBoss(id), { seed: 1, first: 1 });
    const w = CW.createWorld({ entities: [
      { id: 'p', pilotable: true, rule: { type: 'platform', speed: 4.2, collideRadius: 0.3, collideHeight: 1.7 }, body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 100, radius: 0.35 }, transform: { pos: [0, 0, 0], heading: 0 } },
      { id: 'b', team: 'foes', rule: { type: 'platform', speed: 3, collideRadius: 0.4, collideHeight: 2.4, boss: rule, mind: { rank: 'boss', phases: [] } }, body: { type: 'box', size: [0.8, 0.8, 2.4], hittable: true, hp: 500, radius: 0.4 }, transform: { pos: [4, 0, 0], heading: Math.PI } },
    ] });
    const seen = new Set();
    for (let f = 0; f < 60 * 12; f++) { CW.stepWorld(w, {}, 1 / 60, { ground: () => 0 }); for (const h of w.bossHazards ?? []) if (h.move) seen.add(h.move); }
    expect(w.bosses?.b).toMatchObject({ name: P.name });
    expect(seen.size).toBeGreaterThan(0);
    for (const m of seen) expect(Object.keys(P.moves)).toContain(m);
  });
});
