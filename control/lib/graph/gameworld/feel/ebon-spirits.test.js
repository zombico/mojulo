import { describe, it, expect } from 'vitest';
import { poleCard, blendPoles } from './cards.js';
import { feelCard, feelRule } from './lower.js';
import { TEMPLATE_ARSENALS, arsenalFor } from '../combos.js';

// EBON SPIRITS (the God of War and Dark Souls rail, 1130): slower and more deliberate than Fallen Angel on every dial
// that tells the two apart, Fable of Artesia's sword between them; in the card and in the kit the runtime plays.
const dials = (c) => ({ run: c.ground.run, accel: c.ground.accel, turn: c.ground.turn, startup: c.moves.string[0].startup, recovery: c.moves.string[0].recovery, roll: c.dodge.frames, heavy: c.charge.at[0].startup });
const first = (K) => { const W = K.weapons[0], c = W.combos.find((x) => !x.air && x.beats[0] === 'L'); return W.moves[c.moves[0]]; };

describe('the knight against the stylish game', () => {
  it('is slower on every dial: the run, its gather, the turn, the blow\'s startup and recovery, the roll, the heavy', () => {
    const [k, d] = ['ebon-spirits', 'fallen-angel'].map((id) => dials(poleCard(id)));
    for (const key of ['run', 'accel', 'turn']) expect([key, k[key] < d[key]]).toEqual([key, true]);
    for (const key of ['startup', 'recovery', 'roll', 'heavy']) expect([key, k[key] > d[key]]).toEqual([key, true]);
  });

  it('its kit swings later and longer than Fable of Artesia\'s, and Artesia\'s than Fallen Angel\'s', () => {
    const [k, z, d] = ['ebon-spirits', 'fable-of-artesia', 'fallen-angel'].map((id) => first(TEMPLATE_ARSENALS[id]));
    expect(k.frames).toBeGreaterThan(z.frames);
    expect(z.frames).toBeGreaterThan(d.frames);
    // (the blow lands late in the swing: the frame its contact opens)
    expect(k.contact[0] * k.frames).toBeGreaterThanOrEqual(18);
    expect(TEMPLATE_ARSENALS['ebon-spirits'].timing.rest).toBeGreaterThan(TEMPLATE_ARSENALS['fable-of-artesia'].timing.rest);
  });

  it('its swings cover ground: the wide art, the side cuts sweeping past the default cone, every blow stepping in', () => {
    const K = TEMPLATE_ARSENALS['ebon-spirits'], M = K.weapons[0].moves;
    expect(K.art).toBe('inspired');
    // (the side cuts wider than the default 140° cone, the thrust narrower than any cut: its reach its lunge's)
    expect(M['cut-2'].arc).toBeGreaterThan(140);
    expect(M['cut-3'].arc).toBeGreaterThan(140);
    for (const id of ['cut-1', 'cut-2', 'cut-3', 'overhead']) expect([id, M.thrust.arc < M[id].arc]).toEqual([id, true]);
    for (const [id, mv] of Object.entries(M)) expect([id, mv.travel.m >= 0.4]).toEqual([id, true]);
  });

  it('its roll is a Souls roll: 24 invincible frames, the tail open; its parry open longer than the stylish game\'s', () => {
    const K = poleCard('ebon-spirits');
    expect(K.dodge.iframes[1] - K.dodge.iframes[0]).toBe(24);
    expect(K.dodge.frames - K.dodge.iframes[1]).toBeGreaterThan(10);
    expect(K.guard.parry).toBeGreaterThan(poleCard('fallen-angel').guard.parry);
  });

  it('every blow is paid for: each move spends the one pool and chips poise, the foes numbered by rank', () => {
    const K = TEMPLATE_ARSENALS['ebon-spirits'];
    expect(K.stamina).toBe(true);
    for (const [id, m] of Object.entries(K.weapons[0].moves)) expect([id, m.stamina > 0, m.poise > 0]).toEqual([id, true, true]);
    expect(K.poise.boss).toBeGreaterThan(K.poise.elite);
    expect(K.poise.elite).toBeGreaterThan(K.poise.minion);
  });
});

describe('the knight\'s jump and kit as a template', () => {
  it('has no jump; a blend toward a template that jumps, jumps', () => {
    expect(poleCard('ebon-spirits').jump.none).toBe(true);
    expect(blendPoles('ebon-spirits', 'fallen-angel', 0.4).jump.none).toBeUndefined();
    expect(feelCard({ pole: 'ebon-spirits', toward: 'fallen-angel', t: 0.4 }).jump).not.toHaveProperty('none');
  });

  it('is its own kit\'s template, and the nearer one in a blend', () => {
    expect(arsenalFor('ebon-spirits').template).toBe('ebon-spirits');
    expect(arsenalFor({ pole: 'ebon-spirits', toward: 'fallen-angel', t: 0.4 }).template).toBe('ebon-spirits');
    expect(arsenalFor({ pole: 'ebon-spirits', toward: 'fallen-angel', t: 0.6 }).template).toBe('fallen-angel');
  });
});

describe('the knight\'s roll', () => {
  it('is on the jump\'s button: no jump, a roll, the dive on one press; a feel that jumps keeps its jump', () => {
    const R = feelRule('ebon-spirits');
    expect(R.noJump).toBe(true);
    expect(R.dive).toEqual({ jump: false, boost: true });
    expect(feelRule('fallen-angel').dive).toBeUndefined();
  });
});

// THE KNIGHT ON THE MOVE: W runs into the duel as out of it (combat.run), and the shield arm is carried, not pumped
// (its weapon's `offhand: 'still'`, lowered onto the moveset the hero's clips are baked from)
import { lowerArsenal, readArsenal, EBON_ARSENAL, FALLEN_ANGEL_ARSENAL } from '../combos.js';
describe('the knight on the move', () => {
  it('carries the shield still; a weapon that says nothing swings its off arm; a wrong word is refused', () => {
    expect(lowerArsenal(EBON_ARSENAL)[0].moveset.offhand).toBe('still');
    expect(lowerArsenal(FALLEN_ANGEL_ARSENAL).every((W) => W.moveset.offhand === undefined)).toBe(true);
    expect(() => readArsenal({ ...EBON_ARSENAL, weapons: [{ ...EBON_ARSENAL.weapons[0], offhand: 'swing' }] })).toThrow(/offhand is 'still'/);
  });
});

