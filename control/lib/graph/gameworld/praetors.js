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
 *   praetorFigure(id) → its figure's words for the hero door (the runner's `foes-<id>` step mints it)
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
    // (the character door's words, read off the drawing: a brute's frame tuned broad and stooped, pale grey-green plate
    // banded across the breast (the theme's ribs) under bell pauldrons crested with upright spikes; the cloak's violet hood worn up
    // over a black helm whose two lenses glow amber, so the face is shadow and eyes (the hood the cloak's own violet, the
    // operator's: the hood and the face inside it two colours); a gold crescent and its dot laid on
    // the breast and a gold belt set with square teeth (kit worn over the suit, `with`); a black tabard and torn strips
    // below it; a dark violet cloak torn to the floor, the tabard a violet-black to match it, the plate drawn close (a lower stylize and
    // mass, no tassets) so nothing hovers off him; the flail in his left hand)
    figure: f({ name: 'Svothrir', cast: f({ pole: 'male', build: 'brute' }), head: 'landmark',
      tune: f({ shoulders: 1.22, depth: 1.15, waist: 1.15, upperArm: 1.35, forearm: 1.3, thigh: 1.25, calf: 1.2, neck: 0.85 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0.22 }), hinge: 6, crouch: 0.08 })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'L' }), without: f(['tasset']), dials: f({ stylize: 0.45, mass: 1.05, ornament: 1 }),
        theme: f({ dials: f({ stylize: 0.4, mass: 1.05, ornament: 1 }),
          secondary: f({ motif: 'ribs', group: 'Iron', count: 5 }),
          edge: f([f({ motif: 'rim', group: 'Iron', on: f(['plates']) })]),
          crest: f({ motif: 'spikes', group: 'Plate', profile: 'even', count: 2 }),
          cloth: f({ tabard: f({ group: 'Cloth', len: 0.55, w: 0.3 }) }),
          helm: f({ n: 2.8, pad: 0.016, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', group: 'Socket' }),
          tones: f({ Plate: '#a9b5a4', Iron: '#4a5248', Trim: '#c9a64a', Rivet: '#e6c25a', Leather: '#1a1414', Socket: '#050404', Glow: '#f0b030', Cloth: '#1c1226' }),
          emissive: f(['Glow']) }),
        with: f([
          f({ id: 'torso-crescent', mode: 'shell', part: 'torso', share: true, s: f([0.4, 0.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Trim', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.155, 0.285, 1.261], [-0.132, 0.285, 1.239], [-0.102, 0.285, 1.227], [-0.07, 0.285, 1.226], [-0.04, 0.285, 1.238], [-0.017, 0.285, 1.259], [-0.003, 0.285, 1.288], [-0.001, 0.285, 1.32], [-0.01, 0.285, 1.35], [-0.03, 0.285, 1.375], [-0.058, 0.285, 1.391], [-0.09, 0.285, 1.395], [-0.121, 0.285, 1.387]]), r: f([0.008, 0.012, 0.016, 0.019, 0.021, 0.022, 0.022, 0.021, 0.019, 0.016, 0.012, 0.008]), sides: 6, group: 'Trim' }) }),
          f({ id: 'torso-crescentDot', mode: 'shell', part: 'torso', share: true, s: f([0.4, 0.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Trim', ghost: true, stack: false,
            signature: f({ kind: 'disc', c: f([-0.1, 0.285, 1.315]), n: f([0, 1, 0.1]), r: 0.03, h: 0.014, m: 12, rim: 0.6, group: 'Trim' }) }),
          f({ id: 'torso-goldbelt', mode: 'strap', part: 'torso', path: f([f([0.88, 1.4, 'L']), f([0.88, 0.7, 'L']), f([0.88, 0, 'R']), f([0.88, 0.7, 'R']), f([0.88, 1.4, 'R'])]), width: 0.08, thick: 0.012, mugen: 0.001, rad: 0.05, group: 'Trim',
            signature: f({ kind: 'studs', count: 9, r: 0.03, h: 0.026, m: 4, rim: 0.9, group: 'Rivet' }) }),
        ]),
      }),
      outfit: f({ type: 'outfit', style: f({ id: 'praetor-shroud', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 1 }), language: f({ top: false, bottom: false, focal: 'collar' }),
        pieces: f([
          f({ kind: 'cloak', hem: 'ankle', wrap: 0.4, material: 'wool', colour: '#2e1a40', torn: 0.45, tongues: 9, hood: f({ worn: 'up', point: 'short', depth: 'deep' }) }),
          f({ kind: 'rags', count: 7, len: 0.5, colour: '#1c1226' }),
        ]),
        tones: f({ OutfitSecond: '#1c1226', OutfitAccent: '#2e1a40', OutfitTrim: '#c9a64a' }) }) }),
      palette: f({ Skin: '#0a0808', Plate: '#a9b5a4', Iron: '#4a5248', Trim: '#c9a64a', Rivet: '#e6c25a', Accent: '#4a5248', Leather: '#1a1414', Glow: '#f0b030' }),
      gear: f({ left: f({ item: 'staff', style: 'grave', parts: f({ hilt: 'arm', end: 'flail' }) }) }) }) }),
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
/** its figure's words for the hero door (the runner mints it as the Praetor's foe figure, gameworld/runner.js) */
export const praetorFigure = (id) => copy(rowOf(id).figure);
/** its fight held to the boss laws on the knight's body */
export const praetorLaws = (id) => bossLaws(praetorBoss(id), KNIGHT_BODY);
