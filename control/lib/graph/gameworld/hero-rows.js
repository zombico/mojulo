/**
 * PROTAGONISTS BY GENRE — a hero DESIGNED AT THE EYES GATE, kept as a row, so a game of that genre laid from a sentence
 * opens on a protagonist somebody chose and not on a roll. hero-design.js rolls a person of the world and dresses them
 * by principle; that is the floor. Where a genre has a row here, the row is the hero: its looks pages whole (the body,
 * the head, the hair, the colour, the underlayer: characters.js       body: {"cast": "female", "tune": {"waist": 1.02, "hips": 1.2, "neck": 1.06, "shoulders": 1.1, "depth": 1.15, "head": 1.16, "legs": 0.95,
        "thigh": 1.38, "calf": 1.25, "upperArm": 1.2, "forearm": 1.15}},
      head: {"sculpt": {"browAngle": 3}, "expression": {"blink": 0.1, "smile": 0.3, "open": 0, "brow": 0},
        "face": {"jaw": 0.94, "chin": 0.9, "eyeWidth": 1.03, "eyeHeight": 1.06}},
      hair: {"hair": {"style": "bob", "volume": 1.05, "length": 1, "taper": 0.6, "clump": 1.05, "backNotch": 1,
        "locks": {"back-1": {"tx": 0.262, "tz": 0.067, "ty": 0.24, "cx": 0.203, "cz": 0.052}, "back-2": {"tx": 0.235,
        "tz": 0.133, "ty": 0.24, "cx": 0.183, "cz": 0.103}, "back-3": {"tx": 0.192, "tz": 0.19, "ty": 0.24,
        "cx": 0.149, "cz": 0.148}, "back-4": {"tx": 0.136, "tz": 0.233, "ty": 0.24, "cx": 0.106, "cz": 0.181},
        "back-5": {"tx": 0.07, "tz": 0.261, "ty": 0.24, "cx": 0.055, "cz": 0.203}, "back-6": {"tx": 0, "tz": 0.27,
        "ty": 0.24, "cx": 0, "cz": 0.21}, "back-7": {"tx": -0.07, "tz": 0.261, "ty": 0.24, "cx": -0.055, "cz": 0.203},
        "back-8": {"tx": -0.136, "tz": 0.233, "ty": 0.24, "cx": -0.106, "cz": 0.181}, "back-9": {"tx": -0.192,
        "tz": 0.19, "ty": 0.24, "cx": -0.149, "cz": 0.148}, "back-10": {"tx": -0.235, "tz": 0.133, "ty": 0.24,
        "cx": -0.183, "cz": 0.103}, "back-11": {"tx": -0.262, "tz": 0.067, "ty": 0.24, "cx": -0.203, "cz": 0.052},
        "left-temple-0": {"tx": -0.202, "ty": 0.13999999999999999, "cx": -0.21}, "left-temple-1": {"tx": -0.235,
        "ty": 0.24, "cx": -0.21}, "left-temple-2": {"tx": -0.267, "ty": 0.24, "cx": -0.21},
        "right-temple-0": {"tx": 0.203, "ty": 0.13999999999999999, "cx": 0.21}, "right-temple-1": {"tx": 0.235,
        "ty": 0.24, "cx": 0.21}, "right-temple-2": {"tx": 0.267, "ty": 0.24, "cx": 0.21}, "fringe-1": {"ty": 0.16,
        "cz": -0.07, "cy": -0.042}, "fringe-2": {"ty": 0.13, "cz": -0.07, "cy": -0.042}, "fringe-3": {"ty": 0.08,
        "cz": -0.07, "cy": -0.042}, "fringe-4": {"ty": 0.02, "cz": -0.07, "cy": -0.042}, "fringe-5": {"ty": 0.08,
        "cz": -0.07, "cy": -0.042}, "fringe-6": {"ty": 0.13, "cz": -0.07, "cy": -0.042}, "fringe-7": {"ty": 0.16,
        "cz": -0.07, "cy": -0.042}}, "fringe": 0.8, "fringeGroups": [[1, 2], [2, 3], [3, 4, 5], [5, 6], [6, 7]],
        "fringeNotch": 0.5, "flute": 0.9, "ridge": 0.5}},
      colour: {"palette": {"Skin": "#f7ead0", "Hair": "#e8c768", "Top": "#c83a38", "Bottom": "#7a2c28"}},
      underlayer: {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.35, "fit": 0.55, "coverage": 1,
        "ornament": 2}, "language": {"top": {"family": "woven", "sleeve": "long", "hem": "hip", "fit": "skin"},
        "bottom": {"family": "knit", "leg": "long", "fit": "skin"}, "outer": {"family": "woven", "sleeve": "none",
        "hem": "waist", "open": false, "cut": "aline", "fit": "fitted"}, "feet": "boots", "tuck": true,
        "focal": "collar", "panels": [{"at": "front", "length": "mini", "width": 0.42, "hem": "petal"}, {"at": "back",
        "length": "mini", "width": 0.42, "hem": "petal"}, {"at": "sides", "length": "mini", "width": 0.42,
        "hem": "petal"}]}, "tones": {"Top": "#c83a38", "Bottom": "#7a2c28", "Outer": "#c83a38", "Trim": "#c9a24a",
        "Button": "#c9a24a", "Buckle": "#c9a24a", "Leather": "#5e4d3e", "Shoes": "#2b1a3c", "Panel": "#c83a38"}},
        "pieces": [{"kind": "cloak", "colour": "secondary", "hem": {"part": "thigh", "run": 0.15}, "lining": "#e39fb4",
        "ease": 0.025, "arms": false}, {"kind": "bands", "at": 0.5, "gap": 0.13, "arc": 1.02}, {"kind": "midriff", "group": "Bottom",
        "u": [0, 2.6]}, {"kind": "pauldron", "colour": "trim", "plain": true, "pair": true, "standoff": 0.034,
        "size": 0.7, "crown": 0.04, "hover": false}, {"kind": "bracers"}, {"kind": "crest", "at": "waist",
        "lift": -0.03, "proud": -0.01}, {"kind": "anklets", "id": "bootRim", "window": [0.4, 0.5]},
        {"kind": "anklets"}, {"kind": "pouches", "at": "waist", "on": "torso", "count": 1, "front": true,
        "buckle": false, "drop": 0.35}], "intent": {"palette": {"base": "#c83a38", "secondary": "#46225c",
        "trim": "#c9a24a", "accent": "#78b0ec", "leather": "#5e4d3e", "metal": "#5d6168"}, "symmetry": "asymmetric",
        "side": "R"}},_ELEMENTS), in the words the hero door reads.
 *
 *   GENRE_HERO      { <genre>: { id, says, garment, reads: [..], looks, carry?, run?, foes?, hud?, items?, juice?, screen?, land? } }
 *   rowFoe(G, e)          → a game's foe entity under its genre row's `foes` (how hard its foes are)
 *   rowGaits(G, gaits)    → a hero's own gaits its level plays on, less the jog where its row runs another run (`run`)
 *   rowRun(G)             → 'sprint' where the row runs its hero on the door's sprint, 'held' on the held run (the
 *                           library's sprint at the run's pace, in a fight too), else null
 *   carriedBlade(G, gear) → a hero's gear with its row's blade (`carry.blade`: build words over the blade in the hand)
 *   genreHero(G)    → the row of a read world's genre (its intent's), or null
 *
 * THE ACTION RPG's: a young swordswoman read at a glance against a green land. A red tunic to the waist over a wine
 * midriff and wine tights (one hue, two values: the figure is one mass), a skirt of four petals hung from the belt, a
 * short plum cape lined in rose under small gold shoulder caps, two bands of braid above the breast, a leather belt
 * clasped on a gemmed crest with one pouch beside it, indigo boots ringed in gold; a blonde bell bob, its fringe split
 * into strands, a level brow and a slight smile. The red is the meadow card's accent (color-theorist/directions.js
 * kit-card), the plum the red ramp's own darkest stop, the gem the card's sky: every colour on her is the world's.
 * Her sword is an arming sword cut short (`carry.blade`), worn at the left hip out of combat (`carry.sheath`: the hero
 * door's `hip` slot, levels.js sheathedSpec), where the cape and the sword hand both clear it.
 *
 * HER BUILD is a heroine's, not the anime frame's fashion figure: that frame alone stood her 8.7 heads tall on thighs
 * narrower than her calves, a stick figure at the play camera's distance. Her tune stands her about 7.4 heads: a larger
 * head, thighs and calves that taper, fuller arms, hips and shoulders a little wider, legs a little shorter.
 *
 * A row is recipe data: the creator rewrites any page (design_game { patch } at /characters/hero/looks/<page>) and the
 * row is no longer read (hero-design.js: pages written are theirs). Pure data.
 */
const fz = (o) => (o && typeof o === 'object' ? Object.freeze(Array.isArray(o) ? o.map(fz) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fz(v)]))) : o);

export const GENRE_HERO = fz({
  'action-rpg': {
    id: 'artesia',
    says: 'a young swordswoman in red and gold, a short plum cape hung from a draped cowl, blonde, read at a glance against a green land',
    garment: '#c83a38',
    reads: ['a red tunic to the waist, a wine midriff and wine tights under it: one hue in two values',
      'below the belt her tunic one piece each side, from a split at the clasp round to the back, its fronts curving open over the tights',
      'a short plum cape lined in rose hung behind her from a cowl, two soft rolls draped round the neck in a U at the throat',
      "a swordswoman's arms: a shoulder, a biceps and a forearm drawn on a slim frame, never sticks",
      'two bands of braid sewn flat across the breast; a tall leather belt cinched at the waist, worked with gold diamonds between gold borders, a round gold clasp at its middle',
      'indigo boots ringed in gold; a blonde bell bob, the fringe in strands, a level brow and a slight smile'],
    looks: {
      body: {"cast": "female", "tune": {"waist": 1.02, "hips": 1.2, "neck": 1.06, "shoulders": 1.1, "depth": 1.15, "head": 1.16, "legs": 0.95,
        "thigh": 1.38, "calf": 1.25, "upperArm": 1.3, "forearm": 1.2, "neckGirth": 1.4}, "muscleShirt": {"card": "arms", "definition": 0.5}},
      head: {"sculpt": {"browAngle": 3, "noseLine": 1.3, "noseWeight": 1.8}, "expression": {"blink": 0.1, "smile": 0.3, "open": 0, "brow": 0},
        "face": {"jaw": 0.94, "chin": 0.9, "eyeWidth": 1.03, "eyeHeight": 1.06}},
      hair: {"hair": {"style": "bob", "volume": 1.05, "length": 1, "taper": 0.6, "clump": 1.05, "backNotch": 1,
        "locks": {"back-1": {"tx": 0.262, "tz": 0.067, "ty": 0.24, "cx": 0.203, "cz": 0.052}, "back-2": {"tx": 0.235,
        "tz": 0.133, "ty": 0.24, "cx": 0.183, "cz": 0.103}, "back-3": {"tx": 0.192, "tz": 0.19, "ty": 0.24,
        "cx": 0.149, "cz": 0.148}, "back-4": {"tx": 0.136, "tz": 0.233, "ty": 0.24, "cx": 0.106, "cz": 0.181},
        "back-5": {"tx": 0.07, "tz": 0.261, "ty": 0.24, "cx": 0.055, "cz": 0.203}, "back-6": {"tx": 0, "tz": 0.27,
        "ty": 0.24, "cx": 0, "cz": 0.21}, "back-7": {"tx": -0.07, "tz": 0.261, "ty": 0.24, "cx": -0.055, "cz": 0.203},
        "back-8": {"tx": -0.136, "tz": 0.233, "ty": 0.24, "cx": -0.106, "cz": 0.181}, "back-9": {"tx": -0.192,
        "tz": 0.19, "ty": 0.24, "cx": -0.149, "cz": 0.148}, "back-10": {"tx": -0.235, "tz": 0.133, "ty": 0.24,
        "cx": -0.183, "cz": 0.103}, "back-11": {"tx": -0.262, "tz": 0.067, "ty": 0.24, "cx": -0.203, "cz": 0.052},
        "left-temple-0": {"tx": -0.202, "ty": 0.13999999999999999, "cx": -0.21}, "left-temple-1": {"tx": -0.235,
        "ty": 0.24, "cx": -0.21}, "left-temple-2": {"tx": -0.267, "ty": 0.24, "cx": -0.21},
        "right-temple-0": {"tx": 0.203, "ty": 0.13999999999999999, "cx": 0.21}, "right-temple-1": {"tx": 0.235,
        "ty": 0.24, "cx": 0.21}, "right-temple-2": {"tx": 0.267, "ty": 0.24, "cx": 0.21}, "fringe-1": {"ty": 0.16,
        "cz": -0.07, "cy": -0.042}, "fringe-2": {"ty": 0.13, "cz": -0.07, "cy": -0.042}, "fringe-3": {"ty": 0.08,
        "cz": -0.07, "cy": -0.042}, "fringe-4": {"ty": 0.02, "cz": -0.07, "cy": -0.042}, "fringe-5": {"ty": 0.08,
        "cz": -0.07, "cy": -0.042}, "fringe-6": {"ty": 0.13, "cz": -0.07, "cy": -0.042}, "fringe-7": {"ty": 0.16,
        "cz": -0.07, "cy": -0.042}}, "fringe": 0.8, "fringeGroups": [[1, 2], [2, 3], [3, 4, 5], [5, 6], [6, 7]],
        "fringeNotch": 0.5, "flute": 0.9, "ridge": 0.5}},
      colour: {"palette": {"Skin": "#f7ead0", "Hair": "#e8c768", "Top": "#c83a38", "Bottom": "#7a2c28"}},
      underlayer: {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.35, "fit": 0.55, "coverage": 1,
        "ornament": 2}, "language": {"top": {"family": "woven", "sleeve": "long", "hem": "waist", "fit": "skin"},
        "bottom": {"family": "knit", "leg": "long", "fit": "skin"}, "outer": {"family": "woven", "sleeve": "none",
        "hem": "waist", "open": false, "cut": "aline", "fit": "fitted"}, "feet": "boots", "tuck": true,
        "focal": "collar", "panels": [{"at": "front", "length": "mini", "width": 2, "split": 2,
        "hem": "cutaway"}]}, "tones": {"Top": "#c83a38", "Bottom": "#7a2c28", "Outer": "#c83a38", "Trim": "#c9a24a",
        "Button": "#c9a24a", "Buckle": "#c9a24a", "Leather": "#5e4d3e", "Shoes": "#2b1a3c", "Panel": "#c83a38"}},
        "pieces": [{"kind": "cloak", "colour": "secondary", "hem": {"part": "thigh", "run": 0.15}, "lining": "#e39fb4",
        "ease": 0.07, "arms": false, "wrap": 0.4}, {"kind": "cowl", "rolls": 2}, {"kind": "bands", "at": 0.34, "gap": 0.13, "arc": 1.02,
        "standoff": 0.002, "thick": 0.004}, {"kind": "midriff", "group": "Bottom",
        "u": [0, 2.6]}, {"kind": "bracers"}, {"kind": "belt", "at": "waist", "width": 2.8, "drop": 0.6, "tall": true,
        "buckle": false, "motif": "diamond", "clasp": {"r": 0.04}}, {"kind": "anklets", "id": "bootRim", "window": [0.4, 0.5]},
        {"kind": "anklets"}], "intent": {"palette": {"base": "#c83a38", "secondary": "#46225c",
        "trim": "#c9a24a", "accent": "#78b0ec", "leather": "#5e4d3e", "metal": "#5d6168"}, "symmetry": "asymmetric",
        "side": "R"}},
    },
    carry: { sheath: 'hip', blade: { parts: { endLength: 58 } } },
    // (she runs on the held run: the library's sprint at her card's run, in a fight and out of one, no guard walk in a
    // fight; her sprint held over it, on her stamina)
    run: 'held',
    // (her HUD: hearts, a compass with the goal on it, the actions on their controls: scene/channels/hud-grammar.js)
    hud: 'grammar',
    // (her levels one JOURNEY: a level left by its way on says no "level complete", the next one loads, and the game says
    // it is complete only at its end, the end card after its last level and its ending: levels.js `complete: false`)
    journey: true,
    // (her blows leave no trail: a swing's trail off, scene/juice-style.js `trail`, the rest of the juice the game's own)
    juice: { trail: 0 },
    // (her land under its kit's card's own sky and air, where the cube's solved sky is duller and its haze thicker:
    // gameworld/compose.js)
    land: { sky: 'card' },
    // (her game fills the window it is given, whatever its shape: no frame, so no bars)
    screen: 'fill',
    // (what she carries: a healing draught on the quick key, one in the bag as the game starts, more found on the
    // way: gameworld/inventory.js)
    items: { quick: 'healing draught', start: { 'healing draught': 1 }, table: { 'healing draught': { name: 'Healing draught', icon: 'potion', about: 'Restores two hearts', hearts: 2 } } },
    // (her foes: harder than the cast's as rolled. Never floored by a string's finisher (they reel and come on), a
    // temper up (relentless: they close faster and stand nearer), quicker to answer (veteran), half again the health
    // and a little faster on their feet. A boss keeps its own temper and phases)
    foes: { topple: false, aggressiveness: 'relentless', skill: 'veteran', hp: 1.5, speed: 1.15 },
  },
});

/** The row of a read world's genre, or null. */
export const genreHero = (G) => GENRE_HERO[G?.intent?.from] ?? null;

/** A hero's own door gaits as its levels take them (playscape/player.js playerStates: its own jog wins over a library's
 * bouncing run), less the jog where its genre row runs another run (`run`: 'library', the library's; 'sprint', the door's
 * sprint). */
export const rowGaits = (G, gaits) => (Array.isArray(gaits) && ['library', 'sprint', 'held'].includes(genreHero(G)?.run) ? gaits.filter((g) => g !== 'jog') : gaits);

/** The run a genre row asks its hero's levels to play (`run: 'sprint'`: the hero door's sprint, its own gait, as the run;
 * `run: 'held'`: the held run, the library's sprint at the run's pace, in a fight too, the sprint held over it;
 * playscape/player.js `run`), or null for the run as it was. */
export const rowRun = (G) => (['sprint', 'held'].includes(genreHero(G)?.run) ? genreHero(G).run : null);

/** A game's foe as its genre row makes it (`foes`: { topple?, aggressiveness?, skill?, hp?, speed? }): never floored,
 * its temper and its skill the row's (a boss keeps its own mind), its health and its speed scaled. Any other world's
 * foe, as it is. */
export function rowFoe(G, e) {
  const F = genreHero(G)?.foes;
  if (!F || !e?.rule) return e;
  const boss = e.rule.mind?.rank === 'boss', r1 = (x) => Math.round(x * 10) / 10;
  const mind = e.rule.mind && !boss ? { ...e.rule.mind, ...(F.aggressiveness ? { aggressiveness: F.aggressiveness } : {}), ...(F.skill ? { skill: F.skill } : {}) } : e.rule.mind;
  return { ...e,
    rule: { ...e.rule, ...(F.topple === false ? { topple: false } : {}), ...(mind ? { mind } : {}), ...(F.speed && Number.isFinite(e.rule.speed) ? { speed: r1(e.rule.speed * F.speed) } : {}) },
    ...(e.body && F.hp && Number.isFinite(e.body.hp) ? { body: { ...e.body, hp: Math.round(e.body.hp * F.hp) } } : {}) };
}

const BLADES = ['dagger', 'sword', 'greatsword'];
/** A hero's gear with its genre row's blade: the row's build words over the blade in the right hand (a blade the
 * creator gave words of its own keeps them); any other gear, or a world with no row, as it is. */
export function carriedBlade(G, gear) {
  const B = genreHero(G)?.carry?.blade, R = gear?.right;
  if (!B || !R || !BLADES.includes(R.item) || R.parts || R.style) return gear;
  return { ...gear, right: { ...R, ...structuredClone(B) } };
}
