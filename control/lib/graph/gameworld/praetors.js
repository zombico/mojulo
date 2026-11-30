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
  // THE SECOND: Volgoth, lither than the First but as imposing, a serpent cult's knight (Thulsa Doom's, Serpentor's): a
  // bear's head worn for a hood over a face of shadow and amber eyes, dark arms under silver plate, a chest banded in
  // bronze like a snake's belly, a black kilt of strips; a long spear in his right hand and a tall shield on his left arm. His spear outreaches the knight's sword and
  // his shield takes the blows at his front: he teaches the approach (Geirdriful's): never stand at the spear's length,
  // roll IN through the thrust and strike while it is drawn back, or come round the shield
  volgoth: f({ order: 2, name: 'Volgoth', title: 'the Second Praetor', arena: 'barrow', class: 'stalker', tier: 1.2,
    reads: 'a tall lean knight of a serpent cult: a bear\'s head for a hood, amber eyes in its maw, dark arms under silver plate, a chest banded in bronze, a black kilt of strips, a long spear and a tall shield',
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
    // (the character door's words, read off the drawing and the operator's notes: a lean frame drawn tall and upright, a
    // V of broad silver pauldrons; a bear's head worn over his own (its skull, snout, ears and the upper jaw's fangs over
    // his brow, laid as kit on the head: hand-placed, re-placed if the head's tune changes), the hood its pelt down the
    // back, his black face with amber eyes looking out of the maw; dark arms under silver plate; the chest banded in
    // bronze; a black kilt of strips; the spear in his right hand, a tall rectangular shield (a scutum) on his left arm)
    figure: f({ name: 'Volgoth', cast: f({ pole: 'male', build: 'lithe' }), head: 'landmark',
      tune: f({ stature: 1.1, legs: 1.1, armLength: 1.08, shoulders: 1.18, waist: 0.88, depth: 0.95, upperArm: 1.1, forearm: 1.05, neck: 1.05 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0, arch: 0.12 }), hinge: 0, stance: 1.6 })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'R' }), without: f(['cuirass', 'gauntlet', 'gorget', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.45, mass: 1.25, ornament: 0 }),
        theme: f({ dials: f({ stylize: 0.45, mass: 1.1, ornament: 1 }),
          secondary: f({ motif: 'ribs', group: 'Trim', count: 6 }),
          tones: f({ Plate: '#c4c9d0', Iron: '#3a3d42', Trim: '#9c6f35', Rivet: '#c9a64a', Leather: '#141012', Socket: '#050404', Glow: '#f0b030', Kilt: '#0c0a0a', Hide: '#2c1d12', Crease: '#0e0906', Ember: '#5a1408', Fang: '#ddd2b4' }),
          emissive: f(['Glow']) }),
        with: f([
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Socket', rigid: true, stack: false,
            signature: f({ kind: 'helm', n: 2.8, pad: 0.011, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', group: 'Socket' }) }),
          f({ id: 'cranium-beastSkull', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0, -0.12, 2.1], [0, -0.04, 2.135], [0, 0.06, 2.14], [0, 0.15, 2.115], [0, 0.2, 2.1]]), r: f([0.065, 0.088, 0.082, 0.065]), sides: 5, group: 'Hide' }) }),
          f({ id: 'cranium-beastSnout', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0, 0.14, 2.095], [0, 0.23, 2.075], [0, 0.31, 2.055], [0, 0.365, 2.042], [0, 0.385, 2.038]]), r: f([0.056, 0.047, 0.038, 0.03]), sides: 5, group: 'Hide' }) }),
          f({ id: 'cranium-beastNose', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Socket', ghost: true, stack: false,
            signature: f({ kind: 'disc', c: f([0, 0.372, 2.058]), n: f([0, 1, 0.5]), r: 0.02, h: 0.012, m: 6, rim: 0.5, group: 'Socket' }) }),
          f({ id: 'cranium-snarl0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.04, 0.214, 2.102], [0, 0.224, 2.118], [0.04, 0.214, 2.102]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-snarl1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.036, 0.249, 2.092], [0, 0.259, 2.108], [0.036, 0.249, 2.092]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-snarl2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.032, 0.284, 2.082], [0, 0.294, 2.098], [0.032, 0.284, 2.082]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-snarl3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.027, 0.314, 2.072], [0, 0.324, 2.088], [0.027, 0.314, 2.072]]), r: f([0.0085, 0.0085]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-beastLip', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.155, 0.04, 1.87], [0.153, 0.12, 1.93], [0.125, 0.2, 1.985], [0.075, 0.29, 2.02], [0, 0.345, 2.03], [-0.075, 0.29, 2.02], [-0.125, 0.2, 1.985], [-0.153, 0.12, 1.93], [-0.155, 0.04, 1.87]]), r: f([0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014]), sides: 5, group: 'Crease' }) }),
          f({ id: 'cranium-fangCanineR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.098, 0.255, 2.012], [0.0952, 0.2606, 1.9603], [0.09, 0.271, 1.897]]), r: f([0.016, 0.0115]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncR0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.018, 0.338, 2.022], [0.018, 0.3415, 2.0085], [0.018, 0.348, 1.992]]), r: f([0.0065, 0.0047]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncR1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.042, 0.322, 2.02], [0.042, 0.3255, 2.0047], [0.042, 0.332, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncR2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.064, 0.302, 2.016], [0.064, 0.3055, 2.0025], [0.064, 0.312, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideR0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.122, 0.205, 1.985], [0.122, 0.2071, 1.9647], [0.122, 0.211, 1.94]]), r: f([0.009, 0.0065]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideR1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.14, 0.16, 1.955], [0.14, 0.1621, 1.937], [0.14, 0.166, 1.915]]), r: f([0.008, 0.0058]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideR2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.152, 0.115, 1.925], [0.152, 0.1164, 1.9106], [0.152, 0.119, 1.893]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-beastEarR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.06, 0, 2.2], [0.075, -0.045, 2.205], [0.085, -0.1, 2.195]]), r: f([0.022, 0.014]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-beastCheekR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.05, -0.03, 2.115], [0.07, 0.06, 2.11], [0.06, 0.15, 2.095], [0.035, 0.2, 2.085]]), r: f([0.055, 0.052, 0.04]), sides: 4, group: 'Hide' }) }),
          f({ id: 'cranium-beastBrowR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.1, 0.09, 2.2], [0.07, 0.14, 2.178], [0.03, 0.19, 2.145]]), r: f([0.024, 0.02]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-beastEyeR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Ember', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.088, 0.12, 2.17], [0.068, 0.15, 2.158], [0.046, 0.172, 2.143]]), r: f([0.0055, 0.0045]), sides: 4, group: 'Ember' }) }),
          f({ id: 'cranium-tuftCheekR0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.095, 0.06, 2.07], [0.125, 0.025, 2.04], [0.14, -0.01, 2.005]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-tuftCheekR1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[0.095, -0.01, 2.08], [0.125, -0.045, 2.05], [0.14, -0.08, 2.015]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-fangCanineL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.098, 0.255, 2.012], [-0.0952, 0.2606, 1.9603], [-0.09, 0.271, 1.897]]), r: f([0.016, 0.0115]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncL0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.018, 0.338, 2.022], [-0.018, 0.3415, 2.0085], [-0.018, 0.348, 1.992]]), r: f([0.0065, 0.0047]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncL1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.042, 0.322, 2.02], [-0.042, 0.3255, 2.0047], [-0.042, 0.332, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangIncL2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.064, 0.302, 2.016], [-0.064, 0.3055, 2.0025], [-0.064, 0.312, 1.986]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideL0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.122, 0.205, 1.985], [-0.122, 0.2071, 1.9647], [-0.122, 0.211, 1.94]]), r: f([0.009, 0.0065]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideL1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.14, 0.16, 1.955], [-0.14, 0.1621, 1.937], [-0.14, 0.166, 1.915]]), r: f([0.008, 0.0058]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-fangSideL2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Fang', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.152, 0.115, 1.925], [-0.152, 0.1164, 1.9106], [-0.152, 0.119, 1.893]]), r: f([0.007, 0.005]), sides: 6, group: 'Fang' }) }),
          f({ id: 'cranium-beastEarL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.06, 0, 2.2], [-0.075, -0.045, 2.205], [-0.085, -0.1, 2.195]]), r: f([0.022, 0.014]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-beastCheekL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.05, -0.03, 2.115], [-0.07, 0.06, 2.11], [-0.06, 0.15, 2.095], [-0.035, 0.2, 2.085]]), r: f([0.055, 0.052, 0.04]), sides: 4, group: 'Hide' }) }),
          f({ id: 'cranium-beastBrowL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Crease', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.1, 0.09, 2.2], [-0.07, 0.14, 2.178], [-0.03, 0.19, 2.145]]), r: f([0.024, 0.02]), sides: 4, group: 'Crease' }) }),
          f({ id: 'cranium-beastEyeL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Ember', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.088, 0.12, 2.17], [-0.068, 0.15, 2.158], [-0.046, 0.172, 2.143]]), r: f([0.0055, 0.0045]), sides: 4, group: 'Ember' }) }),
          f({ id: 'cranium-tuftCheekL0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.095, 0.06, 2.07], [-0.125, 0.025, 2.04], [-0.14, -0.01, 2.005]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-tuftCheekL1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, group: 'Hide', ghost: true, stack: false,
            signature: f({ kind: 'polyline', pts: f([[-0.095, -0.01, 2.08], [-0.125, -0.045, 2.05], [-0.14, -0.08, 2.015]]), r: f([0.014, 0.008]), sides: 3, group: 'Hide' }) }),
          f({ id: 'cranium-mane', mode: 'strap', part: 'cranium', path: f([f([5.6, 0, 'R']), f([6.0, 0, 'R']), f([6.4, 0, 'R']), f([6.8, 0, 'R'])]), width: 0.02, thick: 0.004, mugen: 0.03, rad: 0.02, group: 'Hide',
            signature: f({ kind: 'spikes', count: 7, len: 0.06, r: 0.016, rise: 0.1, profile: 'fan', group: 'Hide' }) }),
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
          f({ id: 'torso-band4R', mode: 'strap', part: 'torso', path: f([f([2.25, 0.07, 'R']), f([2.25, 0.5, 'R']), f([2.25, 0.95, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band4L', mode: 'strap', part: 'torso', path: f([f([2.25, 0.07, 'L']), f([2.25, 0.5, 'L']), f([2.25, 0.95, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band5R', mode: 'strap', part: 'torso', path: f([f([2.7, 0.07, 'R']), f([2.7, 0.5, 'R']), f([2.7, 0.95, 'R'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
            signature: f({ kind: 'studs', count: 1, r: 0.006, h: 0.004, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-band5L', mode: 'strap', part: 'torso', path: f([f([2.7, 0.07, 'L']), f([2.7, 0.5, 'L']), f([2.7, 0.95, 'L'])]), width: 0.05, thick: 0.008, mugen: 0.001, rad: 0.03, group: 'Trim',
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
          f({ kind: 'cloak', hem: 'hip', wrap: 0.35, material: 'fur', colour: '#2c1d12', torn: 0.3, tongues: 9, hood: f({ worn: 'up', point: 'short', depth: 'deep' }) }),
        ]),
        tones: f({ OutfitSecond: '#121012', OutfitAccent: '#3a3428', OutfitTrim: '#9c6f35' }) }) }),
      palette: f({ Skin: '#1c1a1c', Top: '#1c1a1c', Bottom: '#1c1a1c', Shoes: '#141012', Kilt: '#0c0a0a', Hide: '#2c1d12', Crease: '#0e0906', Ember: '#5a1408', Fang: '#ddd2b4', Plate: '#c4c9d0', Iron: '#3a3d42', Trim: '#9c6f35', Rivet: '#c9a64a', Accent: '#c4c9d0', Leather: '#141012', Glow: '#f0b030' }),
      gear: f({ right: f({ item: 'staff', style: 'grave', parts: f({ hilt: 'pole', end: 'blade', blade: 'leaf', endLength: 42, shaft: f(['matte', '#b4bca6']) }) }), left: f({ item: 'shield', style: 'grave', parts: f({ outline: 'scutum', device: 'vine', board: f(['matte', '#7a5a30']) }) }) }) }) }),
  // THE THIRD: Caillus, the last of the three that teach, a knight in full plate and no cloak: a helm crowned with a spike
  // and a white mane streaming from it, a grilled faceplate with amber eyes behind it, great pale pauldrons, his arms
  // and breast in a violet-black plate; a greatsword with a toothed edge held across him in both hands. Heavy, and his
  // swings will not be hurried: some of them hang a breath longer than the eye expects. He teaches PATIENCE (Eir's, who
  // punishes the one who cannot wait): hold the roll until the blade falls, or take it on the guard
  caillus: f({ order: 3, name: 'Caillus', title: 'the Third Praetor', arena: 'deep-hall', class: 'brute', tier: 1.3,
    reads: 'a knight in full plate and no cloak: a spiked helm streaming a white mane, a grilled faceplate and amber eyes, great pale pauldrons, violet-black plate, a toothed greatsword in both hands',
    habit: 'patience: hold the roll until the blade falls; his held swing punishes the early one',
    look: f({ tell: '#e0d6c0', hazard: '#b04a3a' }),
    moves: f({
      hew: f({ pattern: 'cleave', says: 'lifts the greatsword over his helm in both hands', tune: f({ reach: 3.2 }) }),
      // (the same wind-up held: its blow lands six tenths of a second after the eye expects it, and its opening with it)
      'held-hew': f({ pattern: 'cleave', says: 'lifts the greatsword over his helm, and holds it there', tune: f({ reach: 3.2, at: 0.6 }) }),
      'reaping-arc': f({ pattern: 'sweep', says: 'draws the blade back low behind his hip; the arc it will reap is marked', tune: f({ reach: 6 }) }),
      'run-through': f({ pattern: 'lunge', says: 'sets the point at your chest and drops his weight back' }),
      'ground-splitter': f({ pattern: 'ring', says: 'reverses the greatsword and raises it point down over the floor' }),
    }),
    phases: f([
      f({ moves: f({ hew: 3, 'held-hew': 1, 'reaping-arc': 2 }), tempo: 2.4 }),
      f({ below: 0.66, moves: f({ hew: 2, 'held-hew': 2, 'reaping-arc': 2, 'run-through': 2 }), tempo: 2 }),
      f({ below: 0.4, moves: f({ hew: 2, 'held-hew': 3, 'reaping-arc': 2, 'run-through': 2, 'ground-splitter': 2 }), tempo: 1.7, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Caillus, the Third Praetor', phases: f(['The blade will not be hurried', 'The hall splits']) }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Caillus', cast: f({ pole: 'male', build: 'heroic' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.08, shoulders: 1.18, waist: 1.06, depth: 1.12, upperArm: 1.12, forearm: 1.1, thigh: 1.1, calf: 1.05, neck: 1.1 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0 }), hinge: 0, stance: 1.9, shR: f({ yaw: 0, pitch: 20, roll: -55 }), elbowR: 115, shL: f({ yaw: 0, pitch: 20, roll: 55 }), elbowL: 115 })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'R' }), without: f(['pauldron', 'couter']), dials: f({ stylize: 0.45, mass: 1.2, ornament: 1 }),
        theme: f({ tones: f({ Plate: '#30283a', Iron: '#3a3240', Trim: '#bdbbc0', Rivet: '#d8d6d2', Accent: '#bdbbc0', Leather: '#1a1418', Pale: '#c9c8c6', Mane: '#efebe2', Socket: '#0c0a10', Glow: '#f0b030' }), emissive: f(['Glow']) }),
        with: f([
          f({ id: 'cranium-face', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Socket', rigid: true, stack: false, signature: f({ kind: 'helm', n: 2.8, pad: 0.011, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', lens: 0.014, group: 'Socket' }) }),
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, group: 'Pale', rigid: true, stack: false, signature: f({ kind: 'helm', n: 2.4, pad: 0.026, crown: 0.85, flare: 0.5, group: 'Pale', window: f({ w: 0.85, brow: 0.1, bottom: 0.12, thick: 0.006, nape: 0.2, jaw: f({ drop: 0.25, curl: 0.25, wrap: 0.5 }), back: f({ tuck: 0.2 }), rim: f({ group: 'Iron', w: 0.013, t: 0.004 }) }), brow: f({ group: 'Pale', t: 0.012 }), coronet: f({ count: 1, len: 0.22, r: 0.022, u: 0.96, arc: 0.01, lean: 0, profile: 'even', group: 'Pale' }), ponytail: f({ u: 0.86, len: 0.6, r: 0.028, n: 17, spread: 0.5, back: 0.85, wild: 0.9, flick: 0.3, group: 'Mane', tie: f({ group: 'Pale', r: 0.03 }) }) }) }),
          f({ id: 'cranium-crest', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Mane', signature: f({ kind: 'polyline', pts: f([f([0, 0.095, 1.967]), f([0, 0.06, 1.997]), f([0, 0, 2.012]), f([0, -0.06, 2.002]), f([0, -0.1, 1.972]), f([0, -0.122, 1.932])]), r: f([0.024, 0.03, 0.03, 0.028, 0.022]), sides: 4, group: 'Mane' }) }),
          f({ id: 'upperArmL-skirt', mode: 'shell', part: 'upperArmL', side: 'L', s: f([0.02, 0.9646]), t: f([0.24, 2.76]), nt: 5, ns: 2, mugen: 0.009, thick: 0.0097, rad: 0.0324, support: 0.02, ramp: 1.316, group: 'Pale', rigid: true, pin: f([3.5, 2, 'L', 'torso']), signature: f({ kind: 'studs', j: -1, count: 3, r: 0.0066, h: 0.0044, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-pauldronL', mode: 'shell', part: 'torso', over: f(['upperArmL']), side: 'L', s: f([2.6717, 3.45]), t: f([0.8624, 3.1376]), nt: 5, ns: 3, mugen: 0.0108, thick: 0.0097, rad: 0.054, support: 3.45, ramp: 0.929, group: 'Pale', rigid: true, signature: f({ kind: 'studs', j: 0, count: 2, r: 0.0066, h: 0.0044, m: 4, group: 'Rivet' }) }),
          f({ id: 'upperArmR-skirt', mode: 'shell', part: 'upperArmR', side: 'R', s: f([0.02, 1.0148]), t: f([0.24, 2.76]), nt: 5, ns: 2, mugen: 0.0129, thick: 0.0097, rad: 0.0324, support: 0.02, ramp: 1.88, group: 'Pale', rigid: true, pin: f([3.5, 2, 'R', 'torso']), signature: f({ kind: 'studs', j: -1, count: 3, r: 0.0066, h: 0.0044, m: 4, group: 'Rivet' }) }),
          f({ id: 'torso-pauldronR', mode: 'shell', part: 'torso', over: f(['upperArmR']), side: 'R', s: f([2.619, 3.45]), t: f([0.7706, 3.2294]), nt: 6, ns: 3, mugen: 0.0155, thick: 0.0097, rad: 0.054, support: 3.45, ramp: 1.07, group: 'Pale', rigid: true, signature: f({ kind: 'facing', dir: f([0.8, 0.5, 0.25]), r: 0.0499, h: 0.0234, m: 7, rim: 0.5, group: 'Pale' }) }),
          f({ id: 'torso-pauldronR-trim', mode: 'strap', part: 'torso', path: f([f([2.639, 0.8444, 'R']), f([2.639, 1.2296, 'R']), f([2.639, 1.6148, 'R']), f([2.639, 2, 'R']), f([2.639, 2.3852, 'R']), f([2.639, 2.7704, 'R']), f([2.639, 3.1556, 'R'])]), width: 0.0235, thick: 0.0214, mugen: 0.0005, rad: 0.0097, group: 'Trim', signature: f({ kind: 'studs', count: 1, r: 0.0049, h: 0.0029, m: 4, group: 'Trim' }), over: f([]) }),
        ]) }),
      palette: f({ Skin: '#1a1618', Plate: '#30283a', Iron: '#3a3240', Trim: '#bdbbc0', Rivet: '#d8d6d2', Accent: '#bdbbc0', Leather: '#1a1418', Pale: '#c9c8c6', Mane: '#efebe2', Socket: '#0c0a10', Glow: '#f0b030' }),
      gear: f({ right: f({ item: 'greatsword', style: f({ id: 'caillus', dials: f({ stylize: 0.5, mass: 1.35, focus: 'blade', ornament: 0 }), lean: f({ W: 1.2, L: 0.92, span: 0.9 }), language: f({ blade: 'cleaver', guard: 'spiked', pommel: 'spike', grip: 'cord' }), edge: f({ fuller: 0, bevel: 0.8, barbs: 6 }), roles: f({ blade: f(['matte', '#d2d1cc']), fittings: f(['matte', '#30283a']), accent: f(['matte', '#c9c8c6']), wrap: f(['matte', '#1a1418']) }) }) }) }) }) }),
  // THE FOURTH (the first of the five fought in any order): Horthval, a warlord of the north on the watchtower's lookout:
  // a horned helm, its horns bronze, a dark mask with amber eyes; heavy pale plate under broad pauldrons, a fur skirt, a
  // black belt and its gold buckle; a great warhammer over his shoulder. His hammer breaks the floor: fronts rolling out
  // from its blows, stones brought down round the knight. He teaches THE GROUND (Gondul's, the arena's hazards): read
  // the floor, keep moving, never trade blows standing in one place
  horthval: f({ order: 4, name: 'Horthval', title: 'the Fourth Praetor', arena: 'watchtower', class: 'brute', tier: 1.4,
    reads: 'a horned warlord of the north: bronze horns, a dark mask and amber eyes, heavy pale plate and broad pauldrons, a fur skirt, a great warhammer over his shoulder',
    habit: 'the ground: read the floor, keep moving, never stand and trade',
    look: f({ tell: '#d9a84a', hazard: '#c8643a' }),
    moves: f({
      'thunder-blow': f({ pattern: 'quake', says: 'heaves the hammer off his shoulder and high over his horns; the floor shudders under him' }),
      'skull-splitter': f({ pattern: 'cleave', says: 'draws the hammer back over his shoulder in both hands', tune: f({ reach: 3.4, harm: 0.22 }) }),
      'broad-swing': f({ pattern: 'sweep', says: 'lets the hammer hang low and swings it round flat; the arc is marked', tune: f({ reach: 7 }) }),
      'mountain-fall': f({ pattern: 'rain', says: 'strikes the stone over him; the ceiling cracks, and where it falls is marked' }),
      'earth-breaker': f({ pattern: 'toll', says: 'raises the hammer in both hands and brings it down on the floor itself; the room rings before it breaks' }),
    }),
    phases: f([
      f({ moves: f({ 'thunder-blow': 2, 'skull-splitter': 3, 'broad-swing': 2 }), tempo: 2.4 }),
      f({ below: 0.6, moves: f({ 'thunder-blow': 2, 'skull-splitter': 2, 'broad-swing': 2, 'mountain-fall': 2 }), tempo: 2.1 }),
      f({ below: 0.3, moves: f({ 'thunder-blow': 2, 'skull-splitter': 2, 'mountain-fall': 2, 'earth-breaker': 2 }), tempo: 1.8, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Horthval, the Fourth Praetor', phases: f(['The stone answers the hammer', 'The tower breaks']) }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Horthval', cast: f({ pole: 'male', build: 'brute' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.08, shoulders: 1.2, depth: 1.12, waist: 1.12, upperArm: 1.3, forearm: 1.25, thigh: 1.2, calf: 1.15, neck: 1 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0 }), hinge: 0, stance: 1.7, shR: f({ yaw: 0, pitch: 20, roll: 40 }), elbowR: 100, wristR: f({ flex: -70, deviation: -20 }) })]),
      adorn: f({ type: 'armor', style: 'knight', language: f({ pauldron: 'bell', focalSide: 'R' }), without: f(['tasset', 'cuisse']), dials: f({ stylize: 0.45, mass: 1.15, ornament: 1 }),
        theme: f({ tones: f({ Plate: '#a9b5a4', Iron: '#3e443c', Trim: '#b07a3a', Rivet: '#c9a64a', Accent: '#b07a3a', Leather: '#141012', Socket: '#060505', Glow: '#f0b030', Fur: '#6e6658' }), emissive: f(['Glow']) }),
        with: f([
          f({ id: 'cranium-face', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, rigid: true, stack: false, group: 'Socket', signature: f({ kind: 'helm', n: 2.8, pad: 0.011, crown: 0.75, visor: 'lenses', visorGroup: 'Glow', lens: 0.015, group: 'Socket' }) }),
          f({ id: 'cranium-helm', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0.002, thick: 0.003, rad: 0.01, rigid: true, stack: false, group: 'Plate', signature: f({ kind: 'helm', n: 2.4, pad: 0.028, scale: 1.08, crown: 0.9, flare: 0.2, group: 'Plate', window: f({ w: 0.8, brow: 0.13, bottom: 0.12, thick: 0.006, nape: 0.12, jaw: f({ drop: 0.2, curl: 0.25, wrap: 0.45 }), back: f({ tuck: 0.2 }), rim: f({ group: 'Iron', w: 0.013, t: 0.004 }) }), horns: f({ u: 0.66, a: 1.5, len: 0.32, r: 0.045, out: 1.6, up: 0.25, back: 0.1, bend: 1, squash: f([1, 0.8]), group: 'Trim' }) }) }),
          f({ id: 'torso-belt', mode: 'strap', part: 'torso', path: f([f([0.95, 1.4, 'L']), f([0.95, 0.7, 'L']), f([0.95, 0, 'R']), f([0.95, 0.7, 'R']), f([0.95, 1.4, 'R'])]), width: 0.075, thick: 0.012, mugen: 0.002, rad: 0.05, group: 'Leather', signature: f({ kind: 'buckle', w: 0.045, h: 0.04, bar: 0.01, standoff: 0.012, group: 'Trim' }) }),
          f({ id: 'thighR-fur', mode: 'strap', part: 'thighR', path: f([f([3.1, 0, 'R']), f([3.1, 1, 'R']), f([3.1, 2, 'R']), f([3.1, 3, 'R']), f([3.1, 4, 'R']), f([3.1, 3, 'L']), f([3.1, 2, 'L']), f([3.1, 1, 'L']), f([3.1, 0, 'L'])]), width: 0.03, thick: 0.006, mugen: 0.05, rad: 0.04, group: 'Fur', signature: f({ kind: 'fur', r: 0.03, tufts: 16, group: 'Fur' }) }),
          f({ id: 'thighL-fur', mode: 'strap', part: 'thighL', path: f([f([3.1, 0, 'R']), f([3.1, 1, 'R']), f([3.1, 2, 'R']), f([3.1, 3, 'R']), f([3.1, 4, 'R']), f([3.1, 3, 'L']), f([3.1, 2, 'L']), f([3.1, 1, 'L']), f([3.1, 0, 'L'])]), width: 0.03, thick: 0.006, mugen: 0.05, rad: 0.04, group: 'Fur', signature: f({ kind: 'fur', r: 0.03, tufts: 16, group: 'Fur' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'horthval-fur', dials: f({ stylize: 0.45, fit: 0.85, coverage: 1, ornament: 1 }), language: f({ top: false, bottom: false, focal: 'collar' }), pieces: f([f({ kind: 'tunic', material: 'fur', sleeve: 'none', hem: 'knee', colour: '#5e564a' }), f({ kind: 'cloak', hem: 'calf', wrap: 0.45, material: 'wool', colour: '#141214', torn: 0.25, tongues: 7 })]), tones: f({ OutfitSecond: '#141214', OutfitAccent: '#6a5e4e', OutfitTrim: '#b07a3a' }) }) }),
      palette: f({ Skin: '#1a1618', Top: '#1a1618', Bottom: '#1a1618', Shoes: '#141012', Plate: '#a9b5a4', Iron: '#3e443c', Trim: '#b07a3a', Rivet: '#c9a64a', Accent: '#b07a3a', Leather: '#141012', Socket: '#060505', Glow: '#f0b030', Fur: '#6e6658' }),
      gear: f({ right: f({ item: 'staff', style: f({ id: 'horthval', dials: f({ stylize: 0.15, mass: 1.5, focus: 'head', ornament: 0 }), lean: f({ W: 0.95 }), language: f({ blade: 'broad', guard: 'bar', pommel: 'cap', grip: 'cord', staff: f({ head: 'plain', focus: 'head', shaft: f(['matte', '#c4c8bc']) }) }), edge: f({ fuller: 0.2, bevel: 0.6, barbs: 3 }), roles: f({ blade: f({ metal: 'steel', finish: 'mill' }), fittings: f(['matte', '#8f9a8a']), accent: f(['matte', '#b07a3a']), wrap: f(['matte', '#2a2420']) }) }), parts: f({ hilt: 'long', end: 'maul', shaft: f(['matte', '#c4c8bc']) }) }) }) }) }),
  // THE FIFTH: Hokkori, the mage among the knights, wiry and pale: a tall domed helm of metal drawn down over his eyes
  // so his face is a mouth, a grin of gold teeth; a black hood and robe rising high round his throat. He keeps his
  // distance and his spells land where the knight stands: a lock that follows and holds before it fires, a fan of gold
  // bolts, a checker of burning sigils; close in and a nova bursts from him. He teaches THE CHASE (Rota's, who will not
  // be pinned): close the gap under fire, roll his bolts, strike before he casts again, and never simply hug him
  hokkori: f({ order: 5, name: 'Hokkori', title: 'the Fifth Praetor', arena: 'elven-ruin', class: 'hunter', tier: 1.2,
    reads: 'a wiry pale mage: a tall domed helm of metal drawn down over his eyes, a grin of gold teeth, a black hood and robe high round his throat',
    habit: 'the chase: close the gap under fire, roll the bolts, strike before he casts again',
    look: f({ tell: '#e8c24a', hazard: '#9a7ae0' }),
    moves: f({
      'gilded-bolts': f({ pattern: 'fan', says: 'spreads his fingers; gold light gathers between his teeth, and the fan of bolts is drawn' }),
      'hex-lance': f({ pattern: 'lock', says: 'points one long finger; the hex follows you, holds, and fires' }),
      'sigil-field': f({ pattern: 'grid', says: 'murmurs through his teeth; the sigils on the floor round you hum and light' }),
      'grinning-nova': f({ pattern: 'ring', says: 'throws his head back, the gold teeth bared; the air round him crackles' }),
      'falling-stars': f({ pattern: 'rain', says: 'raises both hands to the dark; where the stars fall is marked' }),
    }),
    phases: f([
      f({ moves: f({ 'gilded-bolts': 3, 'hex-lance': 2, 'grinning-nova': 1 }), tempo: 2.3 }),
      f({ below: 0.6, moves: f({ 'gilded-bolts': 2, 'hex-lance': 2, 'sigil-field': 2, 'grinning-nova': 1 }), tempo: 2 }),
      f({ below: 0.3, moves: f({ 'gilded-bolts': 2, 'hex-lance': 2, 'sigil-field': 2, 'falling-stars': 2, 'grinning-nova': 1 }), tempo: 1.7, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Hokkori, the Fifth Praetor', phases: f(['The sigils wake', 'The stars come down']) }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Hokkori', cast: f({ pole: 'male', build: 'lithe' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.12, neck: 1.3, shoulders: 1, waist: 0.84, depth: 0.9, upperArm: 0.82, forearm: 0.82, thigh: 0.88, calf: 0.85, neckGirth: 0.85 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0 }), hinge: 0 })]),
      adorn: f({ type: 'armor', style: 'knight', without: f(['pauldron', 'cuirass', 'vambrace', 'gorget', 'rerebrace', 'couter', 'gauntlet', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.3, mass: 0.9, ornament: 0 }),
        theme: f({ tones: f({ Steel: '#b4bfb8', Band: '#18161a', Gold: '#d4a93a', Socket: '#0a0808', Crease: '#a8a398' }) }),
        with: f([
          f({ id: 'cranium-dome', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Steel', signature: f({ kind: 'polyline', pts: f([f([0, 0.016, 1.914]), f([0, 0.016, 1.969]), f([0, 0.016, 2.029]), f([0, 0.016, 2.089]), f([0, 0.016, 2.139]), f([0, 0.016, 2.174]), f([0, 0.016, 2.194]), f([0, 0.016, 2.202])]), r: f([0.128, 0.13, 0.127, 0.115, 0.092, 0.062, 0.03]), sides: 16, group: 'Steel' }) }),
          f({ id: 'cranium-band', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Band', signature: f({ kind: 'polyline', pts: f([f([0, 0.147, 2.024]), f([0.0339, 0.1425, 2.024]), f([0.0655, 0.1294, 2.024]), f([0.0926, 0.1086, 2.024]), f([0.1134, 0.0815, 2.024]), f([0.1265, 0.0499, 2.024]), f([0.131, 0.016, 2.024]), f([0.1265, -0.0179, 2.024]), f([0.1134, -0.0495, 2.024]), f([0.0926, -0.0766, 2.024]), f([0.0655, -0.0974, 2.024]), f([0.0339, -0.1105, 2.024]), f([0, -0.115, 2.024]), f([-0.0339, -0.1105, 2.024]), f([-0.0655, -0.0974, 2.024]), f([-0.0926, -0.0766, 2.024]), f([-0.1134, -0.0495, 2.024]), f([-0.1265, -0.0179, 2.024]), f([-0.131, 0.016, 2.024]), f([-0.1265, 0.0499, 2.024]), f([-0.1134, 0.0815, 2.024]), f([-0.0926, 0.1086, 2.024]), f([-0.0655, 0.1294, 2.024]), f([-0.0339, 0.1425, 2.024]), f([-0, 0.147, 2.024]), f([0.0339, 0.1425, 2.024])]), r: f([0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012]), sides: 4, group: 'Band' }) }),
          f({ id: 'cranium-mouth', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Socket', signature: f({ kind: 'polyline', pts: f([f([-0.052, 0.0716, 1.848]), f([-0.0416, 0.0832, 1.848]), f([-0.0312, 0.0923, 1.848]), f([-0.0208, 0.0988, 1.848]), f([-0.0104, 0.1027, 1.848]), f([0, 0.104, 1.848]), f([0.0104, 0.1027, 1.848]), f([0.0208, 0.0988, 1.848]), f([0.0312, 0.0923, 1.848]), f([0.0416, 0.0832, 1.848]), f([0.052, 0.0716, 1.848])]), r: f([0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013]), sides: 4, group: 'Socket' }) }),
          f({ id: 'cranium-toothU0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0419, 0.1, 1.863]), f([-0.0419, 0.1, 1.8515]), f([-0.0419, 0.1, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0299, 0.1103, 1.863]), f([-0.0299, 0.1103, 1.8515]), f([-0.0299, 0.1103, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0179, 0.1171, 1.863]), f([-0.0179, 0.1171, 1.8515]), f([-0.0179, 0.1171, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.006, 0.1206, 1.863]), f([-0.006, 0.1206, 1.8515]), f([-0.006, 0.1206, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.006, 0.1206, 1.863]), f([0.006, 0.1206, 1.8515]), f([0.006, 0.1206, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0179, 0.1171, 1.863]), f([0.0179, 0.1171, 1.8515]), f([0.0179, 0.1171, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0299, 0.1103, 1.863]), f([0.0299, 0.1103, 1.8515]), f([0.0299, 0.1103, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothU7', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0419, 0.1, 1.863]), f([0.0419, 0.1, 1.8515]), f([0.0419, 0.1, 1.8495])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0419, 0.1, 1.833]), f([-0.0419, 0.1, 1.8445]), f([-0.0419, 0.1, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0299, 0.1103, 1.833]), f([-0.0299, 0.1103, 1.8445]), f([-0.0299, 0.1103, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.0179, 0.1171, 1.833]), f([-0.0179, 0.1171, 1.8445]), f([-0.0179, 0.1171, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.006, 0.1206, 1.833]), f([-0.006, 0.1206, 1.8445]), f([-0.006, 0.1206, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.006, 0.1206, 1.833]), f([0.006, 0.1206, 1.8445]), f([0.006, 0.1206, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0179, 0.1171, 1.833]), f([0.0179, 0.1171, 1.8445]), f([0.0179, 0.1171, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0299, 0.1103, 1.833]), f([0.0299, 0.1103, 1.8445]), f([0.0299, 0.1103, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'cranium-toothD7', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([0.0419, 0.1, 1.833]), f([0.0419, 0.1, 1.8445]), f([0.0419, 0.1, 1.8465])]), r: f([0.0068, 0.0068]), sides: 4, group: 'Gold' }) }),
          f({ id: 'neck-cordR0', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([0.048, 0.012, 1.789]), f([0.031, 0.03, 1.724]), f([0.014, 0.036, 1.659])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
          f({ id: 'neck-cordR1', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([0.022, 0.03, 1.789]), f([0.013, 0.042, 1.739]), f([0.004, 0.042, 1.689])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
          f({ id: 'neck-cordL0', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([-0.048, 0.012, 1.789]), f([-0.031, 0.03, 1.724]), f([-0.014, 0.036, 1.659])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
          f({ id: 'neck-cordL1', mode: 'shell', part: 'neck', s: f([0, 0.6]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Crease', signature: f({ kind: 'polyline', pts: f([f([-0.022, 0.03, 1.789]), f([-0.013, 0.042, 1.739]), f([-0.004, 0.042, 1.689])]), r: f([0.0045, 0.004]), sides: 4, group: 'Crease' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'hokkori-robe', dials: f({ stylize: 0.45, fit: 0.4, coverage: 1, ornament: 1 }), language: f({ top: f({ family: 'woven', sleeve: 'long', hem: 'hip' }), bottom: f({ family: 'woven', leg: 'long', cut: 'straight' }), feet: 'shoes', tuck: true, focal: 'belt' }), pieces: f([f({ kind: 'wizardRobe', material: 'silk', hood: f({ worn: 'up', point: 'short', depth: 'shallow' }), trim: f({ hem: 'embroidery', cuffs: 'binding', chest: 'emblem', motif: 'star' }) }), f({ kind: 'belt', id: 'girdle', at: 'waist' })]), tones: f({ Top: '#141216', Bottom: '#141216', Shoes: '#100e10', OutfitBase: '#121012', OutfitSecond: '#1c1a1e', OutfitTrim: '#b8963e', OutfitAccent: '#2a2032', Leather: '#1a1418', Buckle: '#b8963e' }) }) }),
      palette: f({ Skin: '#d8d6cc', Steel: '#b4bfb8', Band: '#18161a', Gold: '#d4a93a', Socket: '#0a0808', Crease: '#a8a398' }),
      gear: f({ right: f({ item: 'staff', style: f({ id: 'hokkori', dials: f({ stylize: 0.15, mass: 1, focus: 'head', ornament: 0 }), lean: f({ W: 0.95 }), language: f({ blade: 'broad', guard: 'bar', pommel: 'cap', grip: 'cord', staff: f({ head: 'ringed', focus: 'head', shaft: f(['matte', '#1e1a20']) }) }), edge: f({ fuller: 0.2, bevel: 0.6, barbs: 3 }), roles: f({ blade: f({ metal: 'steel', finish: 'mill' }), fittings: f(['matte', '#b8963e']), accent: f(['matte', '#d4a93a']), wrap: f(['matte', '#1a1418']) }) }), parts: f({ head: 'ringed', shaft: f(['matte', '#1e1a20']) }) }) }) }) }),
  // THE SIXTH: Nekros, the shadow mage, Hokkori's dark: a skull for a face under a black cowl with points rising off it,
  // a mass of shadow below the jaw, robes torn into black blades round him, gold smoke coiling up his side, a taloned
  // hand. Where Hokkori's spells come at the knight, Nekros's come from where the knight is not looking: he melts into
  // smoke and falls from above, and the dark rises out of the floor under the knight. He teaches SIGHT (Olrun's, the camera
  // and the quick turn): read where his shadow gathers, roll as the floor darkens, find him where he rises
  nekros: f({ order: 6, name: 'Nekros', title: 'the Sixth Praetor', arena: 'dead-temple', class: 'stalker', tier: 1.25,
    reads: 'a shadow mage: a skull for a face under a pointed black cowl, a mass of shadow under the jaw, robes torn into black blades, gold smoke coiling up his side, a taloned hand',
    habit: 'sight: read where his shadow gathers, roll as the floor darkens, find him where he rises',
    look: f({ tell: '#c9a64a', hazard: '#3a2a5a' }),
    moves: f({
      'shadow-fall': f({ pattern: 'dive', says: 'dissolves into black smoke and gathers over you; his shadow darkens the floor under you' }),
      'grasping-dark': f({ pattern: 'lances', says: 'sinks his taloned hand into the floor; the dark spreads from where you stand' }),
      'night-tide': f({ pattern: 'ring', says: 'spreads his torn robes wide; the dark round him draws in' }),
      'soul-tether': f({ pattern: 'lock', says: 'the gold smoke coils off him toward you, follows, holds, and strikes' }),
      'umbral-rain': f({ pattern: 'rain', says: 'raises the taloned hand; the dark overhead breaks where it is marked' }),
    }),
    phases: f([
      f({ moves: f({ 'shadow-fall': 2, 'grasping-dark': 2, 'night-tide': 1 }), tempo: 2.3 }),
      f({ below: 0.6, moves: f({ 'shadow-fall': 2, 'grasping-dark': 2, 'soul-tether': 2, 'night-tide': 1 }), tempo: 2 }),
      f({ below: 0.3, moves: f({ 'shadow-fall': 3, 'grasping-dark': 2, 'soul-tether': 2, 'umbral-rain': 2, 'night-tide': 1 }), tempo: 1.7, temper: 'relentless' }),
    ]),
    lines: f({ enter: 'Nekros, the Sixth Praetor', phases: f(['The dark is his', 'There is no light left']) }),
    // (the character door's words, read off the drawing; to be read closer by its figure's rounds)
    figure: f({ name: 'Nekros', cast: f({ pole: 'male', build: 'lithe' }), head: 'landmark', hair: 'none',
      tune: f({ stature: 1.1, neck: 1.05, shoulders: 1.05, waist: 0.85, depth: 0.9, upperArm: 0.85, forearm: 0.85, thigh: 0.9, calf: 0.85 }),
      gesture: f(['relaxed', f({ spine: f({ curl: 0.05 }), hinge: 0, shL: f({ yaw: 0, pitch: 60, roll: 0 }), elbowL: 100 })]),
      adorn: f({ type: 'armor', style: 'knight', without: f(['pauldron', 'cuirass', 'vambrace', 'gorget', 'rerebrace', 'couter', 'gauntlet', 'fauld', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton']), dials: f({ stylize: 0.3, mass: 0.9, ornament: 0 }),
        theme: f({ tones: f({ Bone: '#d8d2c0', Socket: '#050406', Shadow: '#0a080c', Gold: '#d9a83a' }), emissive: f(['Gold']) }),
        with: f([
          f({ id: 'cranium-skull', mode: 'shell', part: 'cranium', s: f([3.5, 5.5]), t: 'wrap', nt: 8, ns: 2, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'skull', dir: f([0, 1, 0]), group: 'Bone', socketGroup: 'Socket', r: 0.095, proud: 0, horns: 0, m: 10 }) }),
          f({ id: 'cranium-browR', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Socket', signature: f({ kind: 'polyline', pts: f([f([0.028, 0.214, 1.904]), f([0.055, 0.21, 1.914]), f([0.082, 0.198, 1.928])]), r: f([0.009, 0.007]), sides: 4, group: 'Socket' }) }),
          f({ id: 'cranium-browL', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Socket', signature: f({ kind: 'polyline', pts: f([f([0.012, 0.214, 1.904]), f([-0.015, 0.21, 1.914]), f([-0.042, 0.198, 1.928])]), r: f([0.009, 0.007]), sides: 4, group: 'Socket' }) }),
          f({ id: 'cranium-tooth0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.013, 0.2007, 1.826]), f([-0.013, 0.2007, 1.81]), f([-0.013, 0.2007, 1.804])]), r: f([0.0055, 0.0055]), sides: 4, group: 'Bone' }) }),
          f({ id: 'cranium-tooth1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([-0.002, 0.2025, 1.826]), f([-0.002, 0.2025, 1.81]), f([-0.002, 0.2025, 1.804])]), r: f([0.0055, 0.0055]), sides: 4, group: 'Bone' }) }),
          f({ id: 'cranium-tooth2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.009, 0.2036, 1.826]), f([0.009, 0.2036, 1.81]), f([0.009, 0.2036, 1.804])]), r: f([0.0055, 0.0055]), sides: 4, group: 'Bone' }) }),
          f({ id: 'cranium-tooth3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.02, 0.204, 1.826]), f([0.02, 0.204, 1.81]), f([0.02, 0.204, 1.804])]), r: f([0.0055, 0.0055]), sides: 4, group: 'Bone' }) }),
          f({ id: 'cranium-tooth4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.031, 0.2036, 1.826]), f([0.031, 0.2036, 1.81]), f([0.031, 0.2036, 1.804])]), r: f([0.0055, 0.0055]), sides: 4, group: 'Bone' }) }),
          f({ id: 'cranium-tooth5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.042, 0.2025, 1.826]), f([0.042, 0.2025, 1.81]), f([0.042, 0.2025, 1.804])]), r: f([0.0055, 0.0055]), sides: 4, group: 'Bone' }) }),
          f({ id: 'cranium-tooth6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Bone', signature: f({ kind: 'polyline', pts: f([f([0.053, 0.2007, 1.826]), f([0.053, 0.2007, 1.81]), f([0.053, 0.2007, 1.804])]), r: f([0.0055, 0.0055]), sides: 4, group: 'Bone' }) }),
          f({ id: 'cranium-beard0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.02, 0.178, 1.808]), f([-0.035, 0.173, 1.708]), f([-0.05, 0.148, 1.608])]), r: f([0.022, 0.014]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0, 0.178, 1.808]), f([-0.005, 0.173, 1.678]), f([-0.01, 0.148, 1.548])]), r: f([0.022, 0.014]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.02, 0.178, 1.808]), f([0.02, 0.173, 1.658]), f([0.02, 0.148, 1.508])]), r: f([0.022, 0.014]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard3', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.04, 0.178, 1.808]), f([0.045, 0.173, 1.678]), f([0.05, 0.148, 1.548])]), r: f([0.022, 0.014]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard4', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.06, 0.178, 1.808]), f([0.075, 0.173, 1.708]), f([0.09, 0.148, 1.608])]), r: f([0.022, 0.014]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard5', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.035, 0.178, 1.808]), f([-0.06, 0.173, 1.733]), f([-0.085, 0.148, 1.658])]), r: f([0.022, 0.014]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-beard6', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.075, 0.178, 1.808]), f([0.1, 0.173, 1.733]), f([0.125, 0.148, 1.658])]), r: f([0.022, 0.014]), sides: 4, group: 'Shadow' }) }),
          f({ id: 'cranium-point0', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.065, 0, 1.938]), f([0.1025, -0.025, 2.038]), f([0.14, -0.05, 2.138])]), r: f([0.045, 0.0248]), sides: 5, group: 'Shadow' }) }),
          f({ id: 'cranium-point1', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.065, 0, 1.938]), f([-0.1025, -0.025, 2.038]), f([-0.14, -0.05, 2.138])]), r: f([0.045, 0.0248]), sides: 5, group: 'Shadow' }) }),
          f({ id: 'cranium-point2', mode: 'shell', part: 'cranium', s: f([6.6, 8]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0, -0.06, 1.958]), f([0, -0.105, 2.058]), f([0, -0.15, 2.158])]), r: f([0.045, 0.0248]), sides: 5, group: 'Shadow' }) }),
          f({ id: 'handL-talon0', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, -0.03, 0.815]), f([-0.4, -0.022, 0.783]), f([-0.406, -0.008, 0.757])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'handL-talon1', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, -0.004, 0.815]), f([-0.4, 0.004, 0.783]), f([-0.406, 0.018, 0.757])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'handL-talon2', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, 0.02, 0.815]), f([-0.4, 0.028, 0.783]), f([-0.406, 0.042, 0.757])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'handL-talon3', mode: 'shell', part: 'handL', s: f([0.3, 1.3]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.396, 0.044, 0.815]), f([-0.4, 0.052, 0.783]), f([-0.406, 0.066, 0.757])]), r: f([0.0055, 0.004]), sides: 4, group: 'Gold' }) }),
          f({ id: 'torso-blade0', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.1559, 0.11, 1.438]), f([0.3008, 0.1937, 1.5213]), f([0.5906, 0.361, 1.688])]), r: f([0.049, 0.0294]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade1', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.1559, 0.11, 1.438]), f([-0.2944, 0.19, 1.528]), f([-0.5716, 0.35, 1.708])]), r: f([0.049, 0.0294]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade2', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.197, -0.0147, 1.288]), f([0.3841, -0.0477, 1.338]), f([0.7583, -0.1137, 1.438])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade3', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.197, -0.0147, 1.288]), f([-0.3769, -0.0464, 1.3547]), f([-0.7366, -0.1099, 1.488])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade4', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.1157, -0.1179, 1.188]), f([0.2185, -0.2405, 1.238]), f([0.4242, -0.4856, 1.338])]), r: f([0.049, 0.0294]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade5', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.1157, -0.1179, 1.188]), f([-0.2233, -0.2461, 1.2213]), f([-0.4384, -0.5024, 1.288])]), r: f([0.049, 0.0294]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade6', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0, -0.14, 1.088]), f([0, -0.2883, 1.1213]), f([0, -0.585, 1.188])]), r: f([0.049, 0.0294]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade7', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.1879, 0.0884, 0.988]), f([0.3389, 0.1434, 0.888]), f([0.6409, 0.2533, 0.688])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade8', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.1879, 0.0884, 0.988]), f([-0.332, 0.1408, 0.8813]), f([-0.6202, 0.2457, 0.668])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade9', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.2067, -0.0552, 0.888]), f([0.379, -0.1179, 0.738]), f([0.7236, -0.2434, 0.438])]), r: f([0.063, 0.0378]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade10', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.2067, -0.0552, 0.888]), f([-0.3721, -0.1154, 0.7547]), f([-0.7029, -0.2358, 0.488])]), r: f([0.063, 0.0378]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade11', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.11, -0.1705, 0.788]), f([0.1833, -0.2975, 0.638]), f([0.33, -0.5516, 0.338])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade12', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.11, -0.1705, 0.788]), f([-0.187, -0.3039, 0.6213]), f([-0.341, -0.5706, 0.288])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade13', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([0.1414, 0.1885, 0.688]), f([0.2121, 0.2728, 0.5213]), f([0.3535, 0.4413, 0.188])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-blade14', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Shadow', signature: f({ kind: 'polyline', pts: f([f([-0.1414, 0.1885, 0.688]), f([-0.2121, 0.2728, 0.528]), f([-0.3535, 0.4413, 0.208])]), r: f([0.056, 0.0336]), sides: 3, group: 'Shadow' }) }),
          f({ id: 'torso-smoke0', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.22, 0.08, 0.388]), f([-0.2264, 0.124, 0.4052]), f([-0.2422, 0.1652, 0.4224]), f([-0.2667, 0.2015, 0.4397]), f([-0.2983, 0.2314, 0.4569]), f([-0.3355, 0.2533, 0.4741]), f([-0.3763, 0.2663, 0.4913]), f([-0.4187, 0.2699, 0.5086]), f([-0.4605, 0.264, 0.5258]), f([-0.4996, 0.2492, 0.543]), f([-0.5342, 0.2262, 0.5602]), f([-0.5627, 0.1964, 0.5774]), f([-0.5836, 0.1612, 0.5947]), f([-0.5961, 0.1226, 0.6119]), f([-0.5998, 0.0825, 0.6291]), f([-0.5944, 0.0429, 0.6463]), f([-0.5806, 0.0058, 0.6636]), f([-0.559, -0.027, 0.6808]), f([-0.5309, -0.0541, 0.698]), f([-0.4978, -0.074, 0.7152]), f([-0.4614, -0.086, 0.7324]), f([-0.4236, -0.0896, 0.7497]), f([-0.3862, -0.0848, 0.7669]), f([-0.3511, -0.0719, 0.7841]), f([-0.32, -0.0517, 0.8013]), f([-0.2945, -0.0253, 0.8186]), f([-0.2755, 0.0057, 0.8358]), f([-0.2641, 0.04, 0.853]), f([-0.2605, 0.0755, 0.8702]), f([-0.2649, 0.1107, 0.8874]), f([-0.2769, 0.1437, 0.9047]), f([-0.2957, 0.173, 0.9219]), f([-0.3203, 0.1971, 0.9391]), f([-0.3494, 0.215, 0.9563]), f([-0.3815, 0.2259, 0.9736]), f([-0.4148, 0.2294, 0.9908]), f([-0.4477, 0.2254, 1.008]), f([-0.4787, 0.2143, 1.0252]), f([-0.5061, 0.1968, 1.0424]), f([-0.5288, 0.1739, 1.0597]), f([-0.5456, 0.1468, 1.0769]), f([-0.5559, 0.1169, 1.0941]), f([-0.5592, 0.0858, 1.1113]), f([-0.5556, 0.0551, 1.1286]), f([-0.5454, 0.0262, 1.1458]), f([-0.5292, 0.0006, 1.163]), f([-0.508, -0.0205, 1.1802]), f([-0.4828, -0.0362, 1.1974]), f([-0.4551, -0.0459, 1.2147]), f([-0.4263, -0.0491, 1.2319]), f([-0.3978, -0.0458, 1.2491]), f([-0.371, -0.0365, 1.2663]), f([-0.3473, -0.0215, 1.2836]), f([-0.3277, -0.002, 1.3008]), f([-0.3131, 0.0212, 1.318]), f([-0.3041, 0.0468, 1.3352]), f([-0.3011, 0.0734, 1.3524]), f([-0.304, 0.0996, 1.3697]), f([-0.3125, 0.1243, 1.3869]), f([-0.3262, 0.1462, 1.4041]), f([-0.3442, 0.1642, 1.4213]), f([-0.3654, 0.1777, 1.4386]), f([-0.3888, 0.186, 1.4558]), f([-0.4132, 0.1888, 1.473]), f([-0.4372, 0.1862, 1.4902]), f([-0.4597, 0.1784, 1.5074]), f([-0.4797, 0.1659, 1.5247]), f([-0.4962, 0.1496, 1.5419]), f([-0.5085, 0.1303, 1.5591]), f([-0.5161, 0.109, 1.5763]), f([-0.5186, 0.0869, 1.5936]), f([-0.5163, 0.0651, 1.6108]), f([-0.5093, 0.0447, 1.628]), f([-0.498, 0.0266, 1.6452]), f([-0.4833, 0.0117, 1.6624]), f([-0.4658, 0.0006, 1.6797]), f([-0.4467, -0.0062, 1.6969]), f([-0.4268, -0.0085, 1.7141]), f([-0.4072, -0.0064, 1.7313]), f([-0.3889, -0.0001, 1.7486]), f([-0.3728, 0.01, 1.7658]), f([-0.3595, 0.0232, 1.783]), f([-0.3497, 0.0387, 1.8002]), f([-0.3436, 0.0558, 1.8174]), f([-0.3416, 0.0734, 1.8347]), f([-0.3435, 0.0907, 1.8519]), f([-0.3492, 0.1069, 1.8691]), f([-0.3581, 0.1211, 1.8863]), f([-0.3697, 0.1328, 1.9036]), f([-0.3834, 0.1414, 1.9208]), f([-0.3984, 0.1466, 1.938])]), r: f([0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008]), sides: 5, group: 'Gold' }) }),
          f({ id: 'torso-smoke1', mode: 'shell', part: 'torso', s: f([1.5, 2.5]), t: 'wrap', nt: 8, ns: 1, mugen: 0, thick: 0.001, ghost: true, stack: false, group: 'Gold', signature: f({ kind: 'polyline', pts: f([f([-0.4761, 0.1918, 0.788]), f([-0.4899, 0.1652, 0.8038]), f([-0.4965, 0.1363, 0.8197]), f([-0.4958, 0.1069, 0.8355]), f([-0.4878, 0.079, 0.8513]), f([-0.4732, 0.0541, 0.8672]), f([-0.4532, 0.0339, 0.883]), f([-0.429, 0.0195, 0.8988]), f([-0.4022, 0.0116, 0.9147]), f([-0.3746, 0.0106, 0.9305]), f([-0.3479, 0.0165, 0.9463]), f([-0.3238, 0.0288, 0.9622]), f([-0.3037, 0.0464, 0.978]), f([-0.2888, 0.0683, 0.9938]), f([-0.2799, 0.0929, 1.0097]), f([-0.2775, 0.1186, 1.0255]), f([-0.2815, 0.1439, 1.0413]), f([-0.2916, 0.1671, 1.0572]), f([-0.3069, 0.1868, 1.073]), f([-0.3265, 0.2019, 1.0888]), f([-0.3489, 0.2115, 1.1047]), f([-0.3727, 0.2152, 1.1205]), f([-0.3964, 0.2129, 1.1363]), f([-0.4185, 0.2048, 1.1522]), f([-0.4377, 0.1917, 1.168]), f([-0.4528, 0.1744, 1.1838]), f([-0.4629, 0.1541, 1.1997]), f([-0.4676, 0.1323, 1.2155]), f([-0.4668, 0.1102, 1.2313]), f([-0.4605, 0.0893, 1.2472]), f([-0.4494, 0.071, 1.263]), f([-0.4343, 0.0561, 1.2788]), f([-0.4162, 0.0457, 1.2947]), f([-0.3963, 0.0402, 1.3105]), f([-0.376, 0.0398, 1.3263]), f([-0.3565, 0.0444, 1.3422]), f([-0.3391, 0.0536, 1.358]), f([-0.3247, 0.0667, 1.3738]), f([-0.3142, 0.0827, 1.3897]), f([-0.3081, 0.1005, 1.4055]), f([-0.3067, 0.119, 1.4213]), f([-0.3099, 0.137, 1.4372]), f([-0.3173, 0.1534, 1.453]), f([-0.3285, 0.1671, 1.4688]), f([-0.3424, 0.1775, 1.4847]), f([-0.3583, 0.1839, 1.5005]), f([-0.375, 0.1861, 1.5163]), f([-0.3914, 0.1842, 1.5322]), f([-0.4065, 0.1783, 1.548]), f([-0.4194, 0.1689, 1.5638]), f([-0.4294, 0.1569, 1.5797]), f([-0.436, 0.143, 1.5955]), f([-0.4388, 0.1282, 1.6113]), f([-0.4378, 0.1135, 1.6272]), f([-0.4333, 0.0997, 1.643]), f([-0.4256, 0.0878, 1.6588]), f([-0.4154, 0.0783, 1.6747]), f([-0.4034, 0.0719, 1.6905]), f([-0.3905, 0.0687, 1.7063]), f([-0.3775, 0.0689, 1.7222]), f([-0.3652, 0.0722, 1.738])]), r: f([0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006]), sides: 5, group: 'Gold' }) }),
        ]) }),
      outfit: f({ type: 'outfit', style: f({ id: 'nekros-shadow', dials: f({ stylize: 0.6, fit: 0.4, coverage: 1, ornament: 1 }), language: f({ top: f({ family: 'woven', sleeve: 'long', hem: 'hip' }), bottom: f({ family: 'woven', leg: 'long', cut: 'straight' }), feet: 'shoes', tuck: true, focal: 'belt' }), pieces: f([f({ kind: 'wizardRobe', material: 'silk', hood: f({ worn: 'up', point: 'long', depth: 'deep' }) }), f({ kind: 'cloak', hem: 'ankle', wrap: 0.6, material: 'wool', torn: 0.5, tongues: 11 }), f({ kind: 'rags', count: 12, len: 0.7 })]), tones: f({ Top: '#0c0a0e', Bottom: '#0c0a0e', Shoes: '#0a080a', OutfitBase: '#0e0c10', OutfitSecond: '#121014', OutfitTrim: '#1c1820', OutfitAccent: '#1a161e', Leather: '#0e0c10', Buckle: '#c9a64a' }) }) }),
      palette: f({ Skin: '#121014', Bone: '#d8d2c0', Socket: '#050406', Shadow: '#0a080c', Gold: '#d9a83a' }) }) }),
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
