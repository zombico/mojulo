/**
 * THE EBON PRAETORS — the knights who rose to corrupt the world, the Ebon Spirits rail's duels (the God of War Valkyries'
 * law: each one breaks a habit, every attack has an answer). Nine, then the tenth the final boss. 1 to 3 a progression
 * (each teaching what the next leans on), 4 to 8 fought in any order and each its own, 9 the hardest of them. Each
 * designed one at a time from the person's drawing: a new Praetor is a row.
 *
 * A Praetor fights as the boss director's human boss does (worlds/controllable/boss.js, boss/bosses.js): its NAMED MOVES
 * the shelf's patterns (boss/patterns.js) told in its own words, each with its tell and its opening, taken by weight at
 * its phase's tempo; and between them its class's own blows (mind.js), the swings the knight's guard blocks and its parry
 * meets. Its moves are held to the knight's body (KNIGHT_BODY: the knight's run and its roll, no jump) by the boss laws.
 *
 *   PRAETORS          { <id>: { order, name, title, reads, habit, arena, class, tier, moves, phases, lines, look, figure } }
 *                       habit   what its duel teaches the player out of (Gunnr's timing, Eir's waiting…)
 *                       arena   the Ebon level its duel is fought in (ebon-levels.js), its boss's room
 *                       tier    how much taller than the hero it stands
 *                       lines   { enter, phases: [<a line a phase crossed into>] }: its words (the HUD's boss bar says
 *                               its name and title; the phase lines are its script's, not said by the page yet)
 *                       look    its tells' and hazards' colours
 *                       figure  the character door's words its figure is minted from (the person's drawing, read)
 *   PRAETOR_IDS
 *   KNIGHT_BODY       the body a Praetor's moves are measured for: the knight's run and its roll (feel/cards.js)
 *   praetorBoss(id)   → the director's boss words (boss/bosses.js readBoss reads it): name, title, reads, look, moves,
 *                       phases
 *   praetorEntry(id)  → its bestiary entry: its class at the boss's rank, its skin (a stand-in until its figure is minted)
 *   praetorLaws(id)   → boss/bosses.js bossLaws on the knight's body
 *
 * Pure: words in, a fight out.
 */
import { bossLaws } from '../boss/bosses.js';

const f = Object.freeze;
/** the knight's body as the boss laws measure it: its run, and its roll (40 frames, about 3.2 m, invincible 24 frames)
 *  as the dive a hazard is escaped through; no jump */
export const KNIGHT_BODY = f({ speed: 4.2, reaction: 0.6, dive: f({ dist: 3.2, dur: 0.667, iframes: 0.4 }) });

export const PRAETORS = f({
  // THE FIRST: a hulking brute in banded plate under a black hood, two amber eyes and no face; spiked pauldrons, the gold
  // crescent on his breast, a gold-fanged belt, a violet cloak torn to the floor; a flail on a chain in his left hand.
  // Slow and readable, every swing a long wind-up and a long recovery: he teaches the roll's timing (Gunnr's): wait for
  // the blow, roll through it, punish him while he hauls the chain back
  svothrir: f({ order: 1, name: 'Svothrir', title: 'the First Praetor', arena: 'fallen-keep', class: 'pursuer', tier: 1.35,
    reads: 'a hulking hooded knight in banded plate, amber eyes in the hood\'s dark, spiked pauldrons, a gold crescent on his breast, a violet cloak torn to the floor, a flail on a chain',
    habit: 'timing: wait for the blow, roll through it, punish the recovery',
    look: f({ tell: '#d9b44a', hazard: '#8a6ad0' }),
    moves: f({
      gravefall: f({ pattern: 'cleave', says: 'hauls the chain up over his hood; the ball hangs a breath, then falls', tune: f({ reach: 3 }) }),
      'iron-crescent': f({ pattern: 'scythe', says: 'draws the flail back low across his hip; the crescent on his breast catches the light' }),
      'chain-wheel': f({ pattern: 'ring', says: 'lets the chain run out and wheels it round his head' }),
      rampage: f({ pattern: 'charge', says: 'lowers his spiked shoulder; the cloak drags behind him as he comes' }),
    }),
    phases: f([
      f({ moves: f({ gravefall: 3, 'iron-crescent': 2 }), tempo: 3.2 }),
      f({ below: 0.5, moves: f({ gravefall: 2, 'iron-crescent': 2, 'chain-wheel': 2, rampage: 1 }), tempo: 2.5 }),
    ]),
    lines: f({ enter: 'Svothrir, the First Praetor', phases: f(['The chain runs out']) }),
    // (the character door's words, read off the drawing: a brute's frame, banded plate in a pale grey-green with spiked
    // pauldrons, a hood worn up over a face of shadow, the crescent's gold and the cloak's violet; the flail a mace on a
    // staff until the equipment shelf has one)
    figure: f({ name: 'Svothrir', cast: f({ pole: 'male', build: 'brute' }), head: 'landmark',
      adorn: f({ type: 'armor', style: 'knight', theme: 'death-knight', dials: f({ mass: 0.9, ornament: 1 }) }),
      palette: f({ Skin: '#1a1614', Plate: '#9aa89a', Iron: '#5a625a', Trim: '#c9a64a', Rivet: '#c9a64a', Accent: '#4a2a5a', Helm: '#121010', Leather: '#1a1414' }),
      gear: f({ left: f({ item: 'staff', style: 'grave', parts: f({ head: 'mace' }), dials: f({ mass: 1.4 }) }) }) }) }),
});
export const PRAETOR_IDS = f(Object.keys(PRAETORS));

const copy = (v) => JSON.parse(JSON.stringify(v));
const rowOf = (id) => { const P = PRAETORS[id]; if (!P) throw new Error(`gameworld: no Ebon Praetor '${id}' (${PRAETOR_IDS.join(', ')})`); return P; };

/** the director's boss words (boss/bosses.js): its moves and its phases, its name and its title */
export function praetorBoss(id) {
  const P = rowOf(id);
  return { name: P.name, title: P.title, reads: P.reads, look: { ...P.look }, moves: copy(P.moves), phases: copy(P.phases) };
}
/** its bestiary entry (gameworld/foes.js): its class at the boss's rank; a stand-in's skin (a knight of the dead) until
 *  its figure is minted from its words */
export const praetorEntry = (id) => ({ class: rowOf(id).class, rank: 'boss', skin: { people: 'revenant' } });
/** its fight held to the boss laws on the knight's body */
export const praetorLaws = (id) => bossLaws(praetorBoss(id), KNIGHT_BODY);
