// armor/styles — the seeded armour cards. PURE DATA: every card is plain JSON (the test round-trips each one), so an
// agent can read one, copy it, and author its own inline as `adorn.style`. A style is only a SAMPLE, a preset over the
// dials (principles.js): a new direction is a new card, not code.
//
// A card:
//   family    'plate' | 'lamellar' | 'hardsuit' | 'toy' | 'leather' | 'mail' — the construction (law 12), which picks the grammar and its coverage
//             order
//   dials     { stylize, mass, coverage, ornament } — the defaults a build's own `dials` override
//   language  plate: { pauldron: 'spaulder' | 'bell', focalSide: 'R' | 'L', fnSide: 'R' | 'L' } — the focal shoulder and
//             the arm that carries function (a bow arm takes the first bracer)
//             lamellar: { crest: 'crescent' | 'kuwagata' | 'sun' }
//             toy: { pauldron: 'ball' | 'none', chest: 'barrel' | 'none', arms: 'football' | 'none', legs: 'cone' | 'none',
//             knees: 'cap' | 'none', collar: 'band' | 'none', brief: 'brief' | 'none' } (toy.js TOY_WORDS)
//             leather: { cut: 'jerkin' | 'cuirass', studs: 0–3 } (leather.js); mail: { coif: boolean, surcoat: 'none' |
//             'tabard' } (mail.js)
//             hardsuit: { helm: 'power' | 'trooper' | 'faceplate' | 'none' (bareheaded: an anime head wears none yet), pauldron: 'dome' | 'cap' | 'segmented' |
//             'lames' | 'none', chest: 'plain' | 'reactor' | 'plates' | 'box' | 'bands' | 'none', pack: 'power' | 'jet' | 'none', segments: 1–3 (the
//             panel lines), and the archetype words (hardsuit.js HARD_WORDS: arms, legs, skirt, glow, collar, pauldronSide), focal: 'helm' | 'pauldron' |
//             'reactor', focalSide }
//   tones     group → '#hex': the piece groups (plate: Plate, Trim, Rivet, Accent, Leather; lamellar: Lacquer, Odoshi,
//             Kanamono, Crest; hardsuit: Plate, Helm, Visor, Lens, Face, Trim, Emblem, Reactor, Suit) and the layer
//             beneath (Top, Bottom, Shoes) — law 10: one clear value step between them. Suggested beneath the
//             operator's own palette.
//   emissive  groups that render full-bright (lenses, a visor slit, a reactor) — law 5: the glow spends on the focal
//   byLaws    (optional) { "<armour laws>": { dials?, language?, tones?, emissive? } }: the card as recomposed from that
//             law on (each entry over the card, in order), so a row minted under an earlier law keeps the card it was minted
//             with (principles.js ARMOR_LAWS_VERSION); a hard-suit's `language.helmet` is its `shell` helm's words (the
//             `cowl` signature, station-loft-adorn.js: window, blank, facets, eyes, decals, panels, fittings)
//   materials (optional) group → a material (a shelf name, a metal surface { metal, finish? }, or false: paint): what
//             this card's pieces are made of where it differs from its family's (materials/dress-materials.js), worn
//             only where a level names `materials` (a geocube's), under that level's own overrides and age

import { validateMaterialRef } from '../polygonizer/materials.js';
import { TOY_WORDS, TOY_GEAR } from './toy.js';

export const ARMOR_FAMILIES = Object.freeze(['plate', 'lamellar', 'hardsuit', 'toy', 'leather', 'mail']);
export const PAULDRONS = Object.freeze(['spaulder', 'bell']);
export const SIDES = Object.freeze(['R', 'L']);
const HARD = { helm: ['power', 'trooper', 'faceplate', 'shell', 'none'], pauldron: ['dome', 'cap', 'segmented', 'lames', 'none'], chest: ['plain', 'reactor', 'plates', 'box', 'bands', 'none'], pack: ['power', 'jet', 'tanks', 'none'], focal: ['helm', 'pauldron', 'reactor'],
  build: ['plates', 'cylinders'], cut: ['fitted', 'yoke'], arms: ['panels', 'manica', 'gadget', 'none'], legs: ['panels', 'greaves', 'ocrea', 'none'], skirt: ['none', 'pteruges', 'tassets'], glow: ['none', 'lines'], collar: ['band', 'high', 'none'], pauldronSide: ['both', 'R', 'L'] };

export const SEEDED_ARMOR = Object.freeze({
  knight: {
    "id": "knight",
    "family": "plate",
    "dials": { "stylize": 0.35, "mass": 1, "coverage": 1, "ornament": 1 },
    "language": { "pauldron": "spaulder", "focalSide": "R", "fnSide": "L" },
    "tones": { "Plate": "#aeb4bb", "Trim": "#c9a55a", "Rivet": "#d7d2c4", "Accent": "#b98a44", "Top": "#3b3833", "Bottom": "#2e2b27", "Shoes": "#2a211a" }
  },
  "kuro-kon": {
    "id": "kuro-kon",
    "family": "lamellar",
    "dials": { "stylize": 0.2, "mass": 1, "coverage": 1, "ornament": 1 },
    "language": { "crest": "crescent" },
    "tones": { "Lacquer": "#1d1b1e", "Odoshi": "#2c4a9a", "Kanamono": "#caa24a", "Crest": "#d8b04c", "Top": "#6e5638", "Bottom": "#3a3430", "Shoes": "#2a2420" }
  },
  aka: {
    "id": "aka",
    "family": "lamellar",
    "dials": { "stylize": 0.2, "mass": 1, "coverage": 1, "ornament": 1 },
    "language": { "crest": "kuwagata" },
    "tones": { "Lacquer": "#9e2621", "Odoshi": "#c23a2c", "Kanamono": "#d4ab4a", "Crest": "#e0b84e", "Top": "#2e2a2a", "Bottom": "#262224", "Shoes": "#1e1a1a" }
  },
  shiro: {
    "id": "shiro",
    "family": "lamellar",
    "dials": { "stylize": 0.2, "mass": 1, "coverage": 1, "ornament": 1 },
    "language": { "crest": "sun" },
    "tones": { "Lacquer": "#1b1b1d", "Odoshi": "#e8e4da", "Kanamono": "#c9a048", "Crest": "#d9b24a", "Top": "#4a3f5e", "Bottom": "#2c2836", "Shoes": "#1e1a1a" }
  },
  // massive power armour: domed pauldrons (the focal one carries an emblem), a bulky moulded cuirass, a power pack,
  // a helm with glowing lenses and a grille. Field colours (tan plate, dark iron trim, amber lenses), so the sample reads
  // as the genre, not as any one franchise's livery
  "grim-scifi": {
    "id": "grim-scifi",
    "family": "hardsuit",
    "dials": { "stylize": 0.7, "mass": 1.35, "coverage": 1, "ornament": 2 },
    "language": { "helm": "power", "pauldron": "dome", "chest": "plain", "pack": "power", "segments": 1, "focal": "pauldron", "focalSide": "L" },
    "tones": { "Plate": "#8c7a5b", "Helm": "#8c7a5b", "Trim": "#3d3a36", "Emblem": "#2f2c28", "Lens": "#ffb238", "Suit": "#1b1c1f", "Top": "#1b1c1f", "Bottom": "#1b1c1f", "Shoes": "#161616" },
    "emissive": ["Lens"],
    "materials": { "Trim": { "metal": "steel", "finish": "blasted" } },
    // laws 2: recomposed as the HEAVY suit: the limbs in cylinders (one to a limb's part, cuffed), a back unit of tanks with
    // two exhaust stacks, a high gorget, plates over the hips, its ornament spent on the focal pauldron alone, and a
    // SHELL helm, a dome over the whole head with two round amber lenses and a breathing canister at the mouth
    "byLaws": { "2": {
      "dials": { "ornament": 1 },
      "language": { "build": "cylinders", "segments": 1, "pack": "tanks", "helm": "shell", "collar": "high", "skirt": "tassets",
        "helmet": { "pad": 0.03, "blank": { "out": 0.01 }, "eyes": { "treat": "paint", "shape": "round", "size": [0.4, 0.36], "tilt": 0, "group": "Lens" },
          "rim": { "w": 0.07, "h": 0.002, "group": "Trim" }, "fittings": [{ "kind": "filter", "at": [0, "mouth"], "r": 0.02, "h": 0.016, "group": "Trim", "capGroup": "Helm" }] } } } }
  },
  // minimal trooper plates over a dark bodysuit, a smooth helmet with a T-visor (the helm is the focal)
  "fantasy-space": {
    "id": "fantasy-space",
    "family": "hardsuit",
    "dials": { "stylize": 0.3, "mass": 0.9, "coverage": 0.6, "ornament": 0 },
    "language": { "helm": "trooper", "pauldron": "cap", "chest": "plain", "pack": "none", "segments": 1, "focal": "helm" },
    "tones": { "Plate": "#e8eaed", "Helm": "#eceef0", "Visor": "#15161a", "Trim": "#7d848c", "Suit": "#16171a", "Top": "#16171a", "Bottom": "#16171a", "Shoes": "#121214" },
    "emissive": [],
    // laws 2: the trooper's few plates where they protect (the chest's plates, small caps, the shins), no collar, and
    // a SHELL helm: a white dome, dark angled eye lenses, a trapezoid grille at the mouth, a line down each cheek
    "byLaws": { "2": {
      "dials": { "coverage": 0.7 },
      "language": { "helm": "shell", "chest": "plates", "legs": "greaves", "collar": "none",
        "helmet": { "pad": 0.018, "blank": true, "eyes": { "treat": "paint", "shape": "angular", "size": [0.66, 0.36], "tilt": 0.3, "group": "Visor" },
          "decals": [{ "shape": "poly", "at": [0, "mouth+0.1"], "points": [[-0.5, 0.2], [0.5, 0.2], [0.3, -0.35], [-0.3, -0.35]], "group": "Visor", "mirror": false }],
          "panels": [[[0.55, -0.4], [0.8, "mouth+0.3"], [0.6, "chin+0.4"]], [[-0.55, -0.4], [-0.8, "mouth+0.3"], [-0.6, "chin+0.4"]]], "seamGroup": "Trim",
          "rim": { "w": 0.06, "h": 0.0015, "group": "Trim" } } } } }
  },
  // a modular powered suit: full segmented coverage, a faceplate helm with glowing eye slits, a glowing chest reactor.
  // Industrial colours (slate plate, steel faceplate, safety-orange trim), so the sample reads as the genre, not as any
  // one franchise's hero
  "armored-hero": {
    "id": "armored-hero",
    "family": "hardsuit",
    "dials": { "stylize": 0.55, "mass": 1.05, "coverage": 1, "ornament": 1 },
    "language": { "helm": "faceplate", "pauldron": "segmented", "chest": "reactor", "pack": "none", "segments": 2, "focal": "reactor" },
    "tones": { "Plate": "#6b7580", "Helm": "#6b7580", "Face": "#c9ced3", "Trim": "#d9772b", "Lens": "#eef6ff", "Reactor": "#bfe8ff", "Suit": "#2a2a2e", "Top": "#2a2a2e", "Bottom": "#2a2a2e", "Shoes": "#222226" },
    "emissive": ["Lens", "Reactor"],
    "materials": { "Face": { "metal": "stainless", "finish": "brushed" } }
  },
  // the toy hero robot's suit (toy.js): moulded volumes in its blues, its cuffs light, the gem red (the helm is the
  // headgear card heroBotHelm, worn as the build's `with`)
  herobot: {
    "id": "herobot",
    "family": "toy",
    "dials": { "stylize": 0.5, "mass": 1, "coverage": 1, "ornament": 2 },
    "language": {},
    "tones": { "Armor": "#1f5fc8", "Cuff": "#7fd4ff", "Chest": "#1f5fc8", "Pec": "#3f8ef2", "Plaque": "#8fd6ff", "Gem": "#c4122f", "Top": "#4aa8ff", "Bottom": "#4aa8ff", "Shoes": "#1f5fc8" }
  },
  // soft leather: a jerkin laced up the front, welted in a darker hide, rounded caps on the shoulders, laced bracers
  jerkin: {
    "id": "jerkin",
    "family": "leather",
    "dials": { "stylize": 0.3, "mass": 1, "coverage": 0.6, "ornament": 1 },
    "language": { "cut": "jerkin", "studs": 0 },
    "tones": { "Leather": "#7a4f2c", "Welt": "#4a2f1a", "Lace": "#2e1d10", "Rivet": "#b3a88f", "Buckle": "#9a8456", "Top": "#6e6a5c", "Bottom": "#3d3a33", "Shoes": "#3a2616" }
  },
  // boiled leather: one moulded cuirass buckled at the sides, its field studded in rows; the brigand's and the ranger's
  "studded": {
    "id": "studded",
    "family": "leather",
    "dials": { "stylize": 0.3, "mass": 1.05, "coverage": 0.8, "ornament": 1 },
    "language": { "cut": "cuirass", "studs": 2 },
    "tones": { "Leather": "#5a3a22", "Welt": "#33210f", "Lace": "#20150b", "Rivet": "#c9c2b0", "Buckle": "#a0884f", "Top": "#4b4a44", "Bottom": "#2f2c28", "Shoes": "#2a1c10" }
  },
  // a hauberk of linked rings past the hips, its sleeves and coif, a belt over it
  hauberk: {
    "id": "hauberk",
    "family": "mail",
    "dials": { "stylize": 0.3, "mass": 1, "coverage": 0.65, "ornament": 1 },
    "language": { "coif": true, "surcoat": "none" },
    "tones": { "Mail": "#8a8d91", "Belt": "#4a3020", "Buckle": "#a08a55", "Tabard": "#7a1f1f", "Trim": "#c9a55a", "Top": "#4a4238", "Bottom": "#35302a", "Shoes": "#2e2218" }
  },
  // the hauberk under a surcoat: the crusading knight's
  surcoat: {
    "id": "surcoat",
    "family": "mail",
    "dials": { "stylize": 0.3, "mass": 1, "coverage": 0.8, "ornament": 1 },
    "language": { "coif": true, "surcoat": "tabard" },
    "tones": { "Mail": "#8a8d91", "Belt": "#4a3020", "Buckle": "#a08a55", "Tabard": "#e8e2d2", "Trim": "#9e2621", "Top": "#4a4238", "Bottom": "#35302a", "Shoes": "#2e2218" }
  }
});

const isHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

/** A card as it reads under armour laws `laws`: its `byLaws` entries up to that law laid over it, in order. */
export function cardAtLaws(card, laws) {
  if (!card || typeof card !== 'object' || !card.byLaws) return card;
  const { byLaws, ...base } = card;
  return Object.keys(byLaws).map(Number).filter((v) => v <= laws).sort((a, b) => a - b).reduce((C, v) => { const E = byLaws[v];
    return { ...C, dials: { ...(C.dials || {}), ...(E.dials || {}) }, language: { ...(C.language || {}), ...(E.language || {}) }, tones: { ...(C.tones || {}), ...(E.tones || {}) }, ...(E.emissive ? { emissive: E.emissive } : {}) }; }, base);
}

/** Error strings for an inline card (form only). */
export function validateArmorCard(card, at = 'style') {
  const errs = [];
  if (!card || typeof card !== 'object' || Array.isArray(card)) return [`${at}: a sample name (${Object.keys(SEEDED_ARMOR).join(', ')}) or a card { family, dials?, language?, tones?, emissive? }`];
  if (!ARMOR_FAMILIES.includes(card.family)) errs.push(`${at}.family: one of ${ARMOR_FAMILIES.join(', ')}`);
  const d = card.dials || {};
  for (const k of ['stylize', 'coverage']) if (d[k] !== undefined && !(Number.isFinite(d[k]) && d[k] >= 0 && d[k] <= 1)) errs.push(`${at}.dials.${k}: a number 0–1`);
  if (d.mass !== undefined && !(Number.isFinite(d.mass) && d.mass >= 0.5 && d.mass <= 2)) errs.push(`${at}.dials.mass: a number 0.5–2`);
  if (d.ornament !== undefined && !(Number.isInteger(d.ornament) && d.ornament >= 0 && d.ornament <= 3)) errs.push(`${at}.dials.ornament: an integer 0–3`);
  const L = card.language || {};
  if (card.family === 'plate') {
    if (L.pauldron !== undefined && !PAULDRONS.includes(L.pauldron)) errs.push(`${at}.language.pauldron: one of ${PAULDRONS.join(', ')}`);
    for (const k of ['focalSide', 'fnSide']) if (L[k] !== undefined && !SIDES.includes(L[k])) errs.push(`${at}.language.${k}: 'R' | 'L'`);
  }
  if (card.family === 'lamellar' && L.crest !== undefined && !['crescent', 'kuwagata', 'sun'].includes(L.crest)) errs.push(`${at}.language.crest: one of crescent, kuwagata, sun`);
  if (card.family === 'toy') for (const [k, vs] of Object.entries(TOY_WORDS)) if (L[k] !== undefined && !vs.includes(L[k])) errs.push(`${at}.language.${k}: one of ${vs.join(', ')}`);
  if (card.family === 'toy' && L.gear !== undefined && !(Array.isArray(L.gear) && L.gear.every((g) => TOY_GEAR.includes(g)))) errs.push(`${at}.language.gear: a list of ${TOY_GEAR.join(', ')} (the pieces drawn in the Galaxy group)`);
  if (card.family === 'leather') {
    if (L.cut !== undefined && !['jerkin', 'cuirass'].includes(L.cut)) errs.push(`${at}.language.cut: one of jerkin, cuirass`);
    if (L.studs !== undefined && !(Number.isInteger(L.studs) && L.studs >= 0 && L.studs <= 3)) errs.push(`${at}.language.studs: an integer 0–3 (rows of rivets across the field)`);
  }
  if (card.family === 'mail') {
    if (L.coif !== undefined && typeof L.coif !== 'boolean') errs.push(`${at}.language.coif: true | false (the hood)`);
    if (L.surcoat !== undefined && !['none', 'tabard'].includes(L.surcoat)) errs.push(`${at}.language.surcoat: one of none, tabard`);
  }
  if (card.family === 'hardsuit') {
    for (const [k, vs] of Object.entries(HARD)) if (L[k] !== undefined && !vs.includes(L[k])) errs.push(`${at}.language.${k}: one of ${vs.join(', ')}`);
    if (L.segments !== undefined && !(Number.isInteger(L.segments) && L.segments >= 1 && L.segments <= 3)) errs.push(`${at}.language.segments: an integer 1–3 (the panel lines)`);
    for (const k of ['focalSide', 'fnSide', 'leadSide']) if (L[k] !== undefined && !SIDES.includes(L[k])) errs.push(`${at}.language.${k}: 'R' | 'L'`);
  }
  for (const [g, v] of Object.entries(card.tones || {})) if (!isHex(v)) errs.push(`${at}.tones.${g}: a "#rrggbb" colour`);
  if (card.emissive !== undefined && !(Array.isArray(card.emissive) && card.emissive.every((g) => typeof g === 'string'))) errs.push(`${at}.emissive: a list of group names`);
  if (L.helmet !== undefined && !(L.helmet && typeof L.helmet === 'object' && !Array.isArray(L.helmet))) errs.push(`${at}.language.helmet: the shell helm's words { window?, blank?, facets?, eyes?, decals?, panels?, fittings?, … } (the cowl signature)`);
  if (card.byLaws !== undefined) {
    if (!card.byLaws || typeof card.byLaws !== 'object' || Array.isArray(card.byLaws) || !Object.keys(card.byLaws).every((v) => /^[1-9]\d*$/.test(v))) errs.push(`${at}.byLaws: { "<armour laws>": { dials?, language?, tones?, emissive? } }`);
    else for (const v of Object.keys(card.byLaws)) errs.push(...validateArmorCard(cardAtLaws(card, +v), `${at}.byLaws.${v}`).filter((e) => !e.includes('.byLaws.')));
  }
  if (card.materials !== undefined) {
    if (!card.materials || typeof card.materials !== 'object' || Array.isArray(card.materials)) errs.push(`${at}.materials: { <group>: <material> } (a shelf name, { metal, finish? }, or false)`);
    else for (const [g, m] of Object.entries(card.materials)) {
      if (!/^[A-Z][A-Za-z]*$/.test(g)) errs.push(`${at}.materials.${g}: a piece group name (Plate, Trim, Face …)`);
      const e = m === false ? null : validateMaterialRef(m);
      if (e) errs.push(`${at}.materials.${g}: ${e}`);
    }
  }
  return errs;
}
