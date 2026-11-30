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

/** a Praetor's SHIELD, the guard rule (worlds/controllable/combat-melee.js guardMeets) its row's `shield` gives it: a blow
 *  at its front blocked while it stands between its moves (worlds/controllable/boss.js raises it), never a parry (`parry`
 *  below none), a third of its pool a blow and back a fifth of it a second once a second has passed since the last, run dry a
 *  stagger two and a half seconds long (the knight's string and its rest after the finisher take a second and a half:
 *  the break leaves it a blow to land): the knight's three cuts in a row break it, a pause lets it mend */
export const PRAETOR_SHIELD = f({ move: 0, push: 0.6, stun: 0.25, parry: -1, riposte: 0, stamina: f({ max: 100, cost: 34, regen: 20, break: 2.5 }) });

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
  // THE SECOND: Volgoth, lither than the First, a serpent cult's knight (Thulsa Doom's, Serpentor's): a hood of a beast's
  // hide over a face of shadow and amber eyes, bare arms, a cuirass banded in bronze like a snake's belly, a black kilt
  // of strips; a long spear in his right hand and a shield on his left arm. His spear outreaches the knight's sword and
  // his shield takes the blows at his front: he teaches the approach (Geirdriful's): never stand at the spear's length,
  // roll IN through the thrust and strike while it is drawn back, or come round the shield
  volgoth: f({ order: 2, name: 'Volgoth', title: 'the Second Praetor', arena: 'barrow', class: 'stalker', tier: 1.2,
    reads: 'a lithe hooded knight of a serpent cult: a beast\'s hide for a hood, amber eyes, bare arms, a cuirass banded in bronze, a black kilt of strips, a long spear and a shield',
    habit: 'the approach: close inside the spear after its thrust, or come round the shield',
    look: f({ tell: '#c9a64a', hazard: '#5aa05a' }),
    moves: f({
      'adder-thrust': f({ pattern: 'lunge', says: 'draws the spear back along his forearm, coiled low behind the shield' }),
      'hide-sweep': f({ pattern: 'scythe', says: 'swings the spear wide at chest height, the hide hood thrown back' }),
      'shield-drive': f({ pattern: 'charge', says: 'sets the shield and drives in behind it' }),
      'serpent-spit': f({ pattern: 'venom', says: 'the hide hood spreads like a cobra\'s; he spits, and where it lands is marked' }),
    }),
    phases: f([
      f({ moves: f({ 'adder-thrust': 3, 'hide-sweep': 2, 'shield-drive': 1 }), tempo: 2.6 }),
      f({ below: 0.5, moves: f({ 'adder-thrust': 3, 'hide-sweep': 2, 'shield-drive': 1, 'serpent-spit': 2 }), tempo: 2 }),
    ]),
    lines: f({ enter: 'Volgoth, the Second Praetor', phases: f(['The serpent rears']) }),
    // (his SHIELD: a blow at his front is blocked while he stands between his moves, three blocked break it open; struck
    // in a move's opening, from his side or from behind, it lands. tasks.js praetorFoe lays it as the guard rule)
    shield: true,
    // (the character door's words, read off the drawing: a lithe frame, a hide hood over a black face with amber eyes,
    // bare grey-green arms, a cuirass banded in bronze, a black kilt of strips; the spear in his right hand, the shield on
    // his left arm)
    figure: f({ name: 'Volgoth', cast: f({ pole: 'male', build: 'lithe' }), head: 'landmark',
      tune: f({ stature: 1.06, legs: 1.08, armLength: 1.08, shoulders: 1.08, waist: 0.9, depth: 0.95, upperArm: 1.05, forearm: 1.05, neck: 1.05 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0.12 }), hinge: 4 })]),
      adorn: f({ type: 'armor', style: 'knight', without: f(['cuirass', 'pauldron', 'rerebrace', 'vambrace', 'couter', 'gauntlet', 'gorget', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.35, mass: 0.85, ornament: 1 }),
        theme: f({ dials: f({ stylize: 0.35, mass: 0.85, ornament: 1 }),
          secondary: f({ motif: 'ribs', group: 'Trim', count: 6 }),
          tones: f({ Plate: '#a3b09c', Iron: '#3e463c', Trim: '#9c6f35', Rivet: '#c9a64a', Leather: '#141012', Socket: '#050404', Glow: '#f0b030', Kilt: '#0c0a0a', Hide: '#3e3a2a' }),
          emissive: f(['Glow']) }),
        with: f([
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Socket', rigid: true, stack: false,
            signature: f({ kind: 'helm', n: 2.8, pad: 0.011, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', group: 'Socket' }) }),
          f({ id: 'cranium-ridge', mode: 'strap', part: 'cranium', path: f([f([5.6, 0, 'R']), f([6.0, 0, 'R']), f([6.4, 0, 'R']), f([6.8, 0, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.03, rad: 0.02, group: 'Hide',
            signature: f({ kind: 'spikes', count: 7, len: 0.085, r: 0.018, rise: 0.2, profile: 'fan', group: 'Hide' }) }),
          f({ id: 'cranium-tuftR', mode: 'strap', part: 'cranium', path: f([f([5.4, 1.6, 'R']), f([6.0, 1.6, 'R']), f([6.6, 1.6, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.03, rad: 0.02, group: 'Hide',
            signature: f({ kind: 'spikes', count: 4, len: 0.075, r: 0.016, rise: 0.15, profile: 'crown', group: 'Hide' }) }),
          f({ id: 'cranium-tuftL', mode: 'strap', part: 'cranium', path: f([f([5.4, 1.6, 'L']), f([6.0, 1.6, 'L']), f([6.6, 1.6, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.03, rad: 0.02, group: 'Hide',
            signature: f({ kind: 'spikes', count: 4, len: 0.075, r: 0.016, rise: 0.15, profile: 'crown', group: 'Hide' }) }),
          f({ id: 'torso-band0R', mode: 'strap', part: 'torso', path: f([f([0.45, 0.07, 'R']), f([0.45, 0.6, 'R']), f([0.45, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band0L', mode: 'strap', part: 'torso', path: f([f([0.45, 0.07, 'L']), f([0.45, 0.6, 'L']), f([0.45, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band1R', mode: 'strap', part: 'torso', path: f([f([0.9, 0.07, 'R']), f([0.9, 0.6, 'R']), f([0.9, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band1L', mode: 'strap', part: 'torso', path: f([f([0.9, 0.07, 'L']), f([0.9, 0.6, 'L']), f([0.9, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band2R', mode: 'strap', part: 'torso', path: f([f([1.35, 0.07, 'R']), f([1.35, 0.6, 'R']), f([1.35, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band2L', mode: 'strap', part: 'torso', path: f([f([1.35, 0.07, 'L']), f([1.35, 0.6, 'L']), f([1.35, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band3R', mode: 'strap', part: 'torso', path: f([f([1.8, 0.07, 'R']), f([1.8, 0.6, 'R']), f([1.8, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band3L', mode: 'strap', part: 'torso', path: f([f([1.8, 0.07, 'L']), f([1.8, 0.6, 'L']), f([1.8, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band4R', mode: 'strap', part: 'torso', path: f([f([2.25, 0.07, 'R']), f([2.25, 0.6, 'R']), f([2.25, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band4L', mode: 'strap', part: 'torso', path: f([f([2.25, 0.07, 'L']), f([2.25, 0.6, 'L']), f([2.25, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band5R', mode: 'strap', part: 'torso', path: f([f([2.7, 0.07, 'R']), f([2.7, 0.6, 'R']), f([2.7, 1.15, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band5L', mode: 'strap', part: 'torso', path: f([f([2.7, 0.07, 'L']), f([2.7, 0.6, 'L']), f([2.7, 1.15, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'kiltR0', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0, 'R']), f([0.3, 0.51, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.77, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR1', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.39, 'R']), f([0.3, 0.97, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.68, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR2', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.85, 'R']), f([0.3, 1.43, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.81, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR3', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.31, 'R']), f([0.3, 1.89, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.61, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR4', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.77, 'R']), f([0.3, 2.35, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.74, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR5', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.23, 'R']), f([0.3, 2.81, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.84, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR6', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.69, 'R']), f([0.3, 3.27, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.67, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltR7', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 3.15, 'R']), f([0.3, 3.73, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.78, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL0', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0, 'L']), f([0.3, 0.51, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.61, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL1', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.39, 'L']), f([0.3, 0.97, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.74, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL2', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 0.85, 'L']), f([0.3, 1.43, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.84, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL3', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.31, 'L']), f([0.3, 1.89, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.67, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL4', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 1.77, 'L']), f([0.3, 2.35, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.78, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL5', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.23, 'L']), f([0.3, 2.81, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.77, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL6', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 2.69, 'L']), f([0.3, 3.27, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.68, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'kiltL7', mode: 'strap', stack: false, part: 'torso', path: f([f([0.3, 3.15, 'L']), f([0.3, 3.73, 'L'])]), width: 0.02, thick: 0.004, mugen: 0.001, rad: 0.04, group: 'Kilt',
            signature: f({ kind: 'tabard', len: 0.81, thick: 0.005, tilt: 0.12, stand: 0.015, taper: 0.75, group: 'Kilt' }) }),
          f({ id: 'torso-kiltbelt', mode: 'strap', part: 'torso', path: f([f([0.32, 3.9, 'L']), f([0.32, 2, 'L']), f([0.32, 0, 'R']), f([0.32, 2, 'R']), f([0.32, 3.9, 'R'])]), width: 0.06, thick: 0.01, mugen: 0.002, rad: 0.05, group: 'Leather',
            signature: f({ kind: 'studs', count: 7, r: 0.012, h: 0.008, m: 6, group: 'Trim' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'volgoth-hide', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 1 }), language: f({ top: false, bottom: false, focal: 'collar' }),
        pieces: f([
          f({ kind: 'cloak', hem: 'hip', wrap: 0.35, material: 'fur', colour: '#3e3a2a', torn: 0.3, tongues: 9, hood: f({ worn: 'up', point: 'long', depth: 'deep' }) }),
        ]),
        tones: f({ OutfitSecond: '#121012', OutfitAccent: '#3a3428', OutfitTrim: '#9c6f35' }) }) }),
      palette: f({ Skin: '#a3b09c', Top: '#a3b09c', Bottom: '#a3b09c', Shoes: '#1a1614', Kilt: '#0c0a0a', Hide: '#3e3a2a', Plate: '#a3b09c', Iron: '#3e463c', Trim: '#9c6f35', Rivet: '#c9a64a', Accent: '#9c6f35', Leather: '#141012', Glow: '#f0b030' }),
      gear: f({ right: f({ item: 'staff', style: 'grave', parts: f({ hilt: 'pole', end: 'blade', blade: 'leaf', endLength: 42, shaft: f(['matte', '#b4bca6']) }) }), left: f({ item: 'shield', style: 'grave', parts: f({ outline: 'round', device: 'vine', board: f(['matte', '#7a5a30']) }) }) }) }) }),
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
