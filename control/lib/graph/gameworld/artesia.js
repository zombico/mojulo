/**
 * CERES — the world of Fable of Artesia, the rail's game (rails.js `fable-of-artesia`, pitch-start.js): an action RPG in the
 * Link to the Past and Link's Awakening mould, its heroine silent. Artesia, chief of the royal guard and second in line
 * to the throne of Ceres, is cast out by a facsimile of her brother, the prince, whom the wizard Olric holds in a crystal
 * prison. Olric rules the dragons of Ceres through the Royal Amber. She crosses the land region by region, freeing each
 * dragon from his control, and from the freed dragons' shards reforms the Amber to break him.
 *
 * It NAMES; the tables behind it MEASURE. Each region is a world map (world-map.js worldMapLevel: its blocks walked and
 * zoned, its storybook town, its own names, its climax its dragon), lit at its own hour, on its own cube (the world's,
 * its land and its palette moved); its dragon fought in its lair (lair.js, the boss shelf's dragons) and cast
 * by the casting call (foe-casting.js: a beat naming `dragon-<id>`); the regions a megaworld CHAIN (megaworld.js), each
 * way in shut until the shard freed in the region before is held. A region is a row.
 *
 *   CERES                 the land's words: its heroine, its foe, its relic, its capital, the premise
 *   REGIONS               the chain, in order: { id, name, says, hour, shift?, blocks, dragon?, shard?, boss? }
 *   regionCube(geocube, R) → the region's cube: the world's, with its land (biocube, snow) and its palette moved
 *   regionLevel(R, i, { geocube? }) → the region's gameworld level (its world map, its names, its climax, its hour, its cube)
 *   APPROACH              the game's first page, before the first region: one block, the coast road (world-map.js
 *                           approachLevel), a lesson a step: ashore in the cove (the controls taught), up the cut to the
 *                           crest, down to the goblins' camp (the first fight taught), and on to Lagoona
 *   CERES_OPENING         the opening in two slides: Artesia returns from exile; her first order, to free Ramba
 *   CERES_ENDING          the demo's close in two slides: the storm drake freed; the road on, the end of the demo
 *   RHAYU, CASVAL, OLRIC, RAMBA, AMARA   the merchant (parked: in no cast for now), the prince, the court mage and the
 *                           two fairies, cast members in words (the hero door's pages)
 *   CERES_STORY, CERES_QUESTS   the opening, the cloak cast off at the camp, and the quest from the start: free Ramba
 *   CERES_FOLK            the townsfolk every region's village and town are peopled with, and a sidequest a town
 *   ceresApproach(geocube?) → the approach's gameworld level, in Lagoona's light and on its cube
 *   ceresWorld(world)     → the world laid as Ceres: the approach then its regions for its levels, the chain for its
 *                           links, its cast and its story, under every key the creator wrote but its levels and
 *                           links (pitch-start.js, the rail's starter)
 *
 * Pure: the same world, the same Ceres.
 */
import { worldMapLevel, approachLevel, APPROACH as APPROACH_BEATS } from './world-map.js';
import { DRAGONS } from '../boss/dragons.js';
import { stampMegaworld } from './megaworld.js';

const f = Object.freeze;
export const CERES = f({
  land: 'Ceres', heroine: 'Artesia', foe: 'Olric', relic: 'the Royal Amber', capital: 'Imperial City', silent: true,
  // (her horse, ridden across the plains and called to her there: the world's `mounts`, worlds/mount-units.js)
  steed: f({ name: 'Seimos', coat: 'grey' }),
  premise: 'Artesia, chief of the royal guard and second in line to the throne of Ceres, is cast out of the kingdom by a facsimile of her brother, the prince, whom the wizard Olric holds in a crystal prison. Olric dominates the dragons of Ceres through the Royal Amber. She journeys region by region to free them, break his power, and reform the Amber from the freed dragons.',
});

// (a region's LIGHT: its hour on the geocube's dial, era/geocube-hours.js; its shift the world's palette moved,
// color-theorist/solve.js: `light` toward night or day, `warm`, `chroma`, `turn`. Its LAND: what grows on it, a biocube
// of era/biocube.js, and its snow, era/snow.js. Each laid on the region's own cube: the level's land is read whole from
// its cube, so a block's own shift never reaches the ground)
export const REGIONS = f([
  f({ id: 'lagoona', name: 'Lagoona', says: 'a lagoon coast at noon: white sand, turquoise shallows, a harbour town; where Artesia comes ashore, cast out', hour: 'noon', biocube: 'coast',
    shift: f({ chroma: 1.2, turn: 22 }), blocks: f(['the harbour village', 'the shore road', 'the drowned ruins', 'the dune plains', 'the reed flats', 'the lagoon town', 'the storm reef']), dragon: 'storm', shard: 'storm-shard' }),
  f({ id: 'athlan', name: 'Athlan', says: 'green highland terraces in a warm afternoon, old ruins on them, fens below', hour: 'afternoon', biocube: 'upland',
    shift: f({ warm: 0.3, chroma: 1.1 }), blocks: f(['the terrace village', 'the highland road', 'the old ruins', 'the high meadows', 'the fen fields', 'Athlan town', 'the fen heights']), dragon: 'venom', shard: 'venom-shard' }),
  f({ id: 'letzo', name: 'Letzo', says: 'cold peaks and pines in a pale morning, a frozen pass', hour: 'morning', biocube: 'alpine', snow: 'cover',
    shift: f({ warm: -0.6, chroma: 0.65, light: 0.2 }), blocks: f(['the pine hamlet', 'the frozen road', 'the ice ruins', 'the white plains', 'the frost fields', 'Letzo town', 'the high pass']), dragon: 'rime', shard: 'rime-shard' }),
  f({ id: 'khabar', name: 'Khabar', says: 'desert and volcanic badlands under a golden hour', hour: 'golden', biocube: 'desert',
    shift: f({ warm: 0.6, chroma: 1.2, turn: -18 }), blocks: f(['the oasis', 'the dune road', 'the sunken ruins', 'the salt flats', 'the red steppe', 'the Khabar bazaar', 'the ember crater']), dragon: 'ember', shard: 'ember-shard' }),
  // (the capital at night under Olric's veil: the false prince on the throne; the Amber reformed opens it, Olric's last
  // beast at its height, the family's boss: the hydra)
  f({ id: 'imperial-city', name: 'Imperial City', says: 'the capital of Ceres at night under Olric\'s veil, the false prince on its throne', hour: 'night', biocube: 'bare',
    shift: f({ chroma: 0.75, warm: -0.3 }), blocks: f(['the outer gate', 'the city road', 'the old quarter', 'the crown fields', 'the king\'s road', 'the imperial square', 'Olric\'s spire']), boss: 'hydra' }),
]);
export const REGION_IDS = f(REGIONS.map((R) => R.id));
/** The open country between each region's first zone and its town (world-map.js PLAINS): ridden across on Seimos. */
export const REGION_PLAINS = 2;
/** A region's dragon as the bestiary names it (foe-casting.js: a beat naming `dragon-<id>` is cast as that dragon). */
export const dragonKind = (id) => `dragon-${id}`;

/** A region's own cube: the world's (a preset's id, or { from, …changes }) with the region's land and its palette moved;
 * null where the world names none. */
export function regionCube(geocube, R) {
  if (geocube === undefined || geocube === null) return null;
  const G = typeof geocube === 'string' ? { from: geocube } : geocube;
  return { ...G, ...(R.biocube ? { biocube: R.biocube } : {}), ...(R.snow ? { snow: R.snow } : {}), ...(R.shift && G.palette && typeof G.palette === 'object' ? { palette: { ...G.palette, shift: { ...R.shift } } } : {}) };
}

/** A region as a gameworld level: its world map (its blocks named, its storybook town, its dragon its climax, come into
 * with nothing taught: the approach teaches), lit at its hour, on its own cube (regionCube: the world's `geocube` given). */
export function regionLevel(R, i = 0, { geocube } = {}) {
  if (R.dragon !== undefined && !DRAGONS[R.dragon]) throw new Error(`ceres: ${R.id}'s dragon is one of ${Object.keys(DRAGONS).join(', ')}`);
  // (the controls are the approach's to teach: every region is come into, nothing taught)
  const { level } = worldMapLevel({ n: 3, plains: REGION_PLAINS, town: 'storybook', names: R.blocks, opening: false, ...(R.dragon ? { climax: { [dragonKind(R.dragon)]: 1 } } : {}) });
  const cube = regionCube(geocube, R);
  return { ...level, name: R.name, style: { hour: R.hour, ...(cube ? { geocube: cube } : {}) } };
}

// THE APPROACH: the game begins with Artesia's return, ashore in a cove and up the coast road to Lagoona's harbour village
export const APPROACH = f({ id: 'coast-road', name: 'the coast road', says: 'the coast road into Lagoona: Artesia walks home, her sword her only company, and finds goblins on the road', region: 'lagoona' });
// (the merchant, in words: a stout man in a merchant's russet; the hero's tradition makes him. Parked for now: in no cast,
// no moment of his, the opening simplified to its lessons)
// (stout and cropped, in the anime head's own words: a stout build, the short family; `tune: 'stout'` and `crew` were
// the realistic body's and refused on Ceres's anime head, so he was never made)
export const RHAYU = f({ name: 'Rhayu', looks: f({ body: f({ cast: f({ pole: 'male', build: 'stout' }) }), hair: f({ hair: f({ style: 'short' }) }), colour: f({ palette: f({ Top: '#9a5b2e' }) }) }) });
// CASVAL, her elder brother (some three years older), the crown prince: suspended in crystal with the King and Queen, he
// is seen only as a dragon is freed and in the ending. His sister's family in him (her skin, her gold hair, her face's
// family, the house's gold belt and boot rims), a lean, long-legged statesman, never a soldier: a 70s-80s anime mop,
// its tips flipped up; an ivory dress coat over royal blue, a blue stand collar, two blue braids each with a large gold
// fleur a half and a blue placket through them, gold epaulettes, ivory coattails. In words, the hero door's pages
export const CASVAL = f({ name: 'Casval', motion: f({ vibe: f(['calm']) }), looks: {body: {cast: 'male', tune: {legs: 1.08, shoulders: 0.94, waist: 0.94, head: 1.04, neck: 0.97, depth: 0.92, upperArm: 0.88, forearm: 0.92}}, head: {sculpt: {browAngle: 0}, expression: {blink: 0.18, smile: 0.15, open: 0, brow: 0}, face: {jaw: 1.06, chin: 1.02, eyeWidth: 0.98, eyeHeight: 0.9}}, hair: {hair: {style: 'long', length: 0.95, volume: 1.15, fringe: 1.05, part: 0.06, sweep: 0.08, clump: 1, thickness: 1.45, taper: 1.15, fringeGroups: [[1, 2], [3, 4, 5], [6, 7]], fringeNotch: 1, backNotch: 1, ridge: 0.6, flute: 0.45, lift: {crown: 0.18, temple: 0.1, fringe: 0.08, nape: 0.08}, flip: {amount: 1, out: 0.45, rise: 0.95, hold: 0.6}}}, colour: {palette: {Skin: '#f7ead0', Hair: '#dcb85e', Top: '#24325c', Bottom: '#24325c'}}, underlayer: {type: 'outfit', style: {id: 'designed', dials: {stylize: 0.35, fit: 0.6, coverage: 1, ornament: 2}, language: {top: {family: 'woven', sleeve: 'long', hem: 'waist', fit: 'fitted', collar: 'turtle'}, bottom: {family: 'woven', leg: 'long', cut: 'straight', into: 'boots', fit: 'fitted'}, outer: {family: 'woven', sleeve: 'long', hem: 'tunic', open: false, collar: true, shoulder: 'natural', waist: 'suppressed', fit: 'fitted'}, feet: 'boots', tuck: true, focal: 'collar', panels: [{at: 'back', length: 'knee', width: 0.4, split: 2}]}, tones: {Top: '#24325c', Bottom: '#24325c', Outer: '#f1eadb', Trim: '#c9a24a', Button: '#c9a24a', Buckle: '#c9a24a', Leather: '#5e4d3e', Shoes: '#1d2238', Panel: '#f1eadb'}}, pieces: [{kind: 'bands', count: 2, at: 0.4, gap: 0.44, width: 0.2, arc: 0.8, standoff: 0.002, thick: 0.003, colour: 'secondary', motif: 'fleur', motifColour: 'trim', motifMode: 'emblem', motifSize: 0.085}, {kind: 'placket', width: 0.07, buttons: 0, to: 1.3}, {kind: 'pauldron', plain: true, colour: 'trim', size: 0.5, pair: true}, {kind: 'belt', at: 'waist', width: 2.2, drop: 0.4, tall: false, buckle: false, motif: 'diamond', clasp: {r: 0.04}}, {kind: 'anklets', id: 'bootRim', window: [0.4, 0.5]}], intent: {palette: {base: '#f1eadb', secondary: '#24325c', trim: '#c9a24a', accent: '#c83a38', leather: '#5e4d3e', metal: '#5d6168'}, symmetry: 'symmetric'}}} });
// OLRIC, the court's high official and its mage, a handsome man in his thirties: an angular face (narrow eyes, a sharp jaw
// and chin), light lavender hair swept back off the brow and gathered in a bun at the back of the head, tied in a gold ring. Regal and fully covered: a
// plum-black robe to the floor under violet drape panels piped in white down every seam, a short violet mantle open at
// the chest on two violet braids with gold fleurs (the house's, as on Casval), a fleur-worked belt, violet gloves, a
// stand collar. His gold staff, a crescent ring cradling a stone, is gear, a page the cast does not take yet. In words,
// the hero door's pages
export const OLRIC = f({ name: 'Olric', motion: f({ vibe: f(['calm']) }), looks: {body: {cast: 'male', tune: {legs: 1.1, shoulders: 0.98, waist: 0.96, head: 1, neck: 1.02, depth: 0.94, upperArm: 0.9, forearm: 0.92}}, head: {sculpt: {browAngle: -0.15}, expression: {blink: 0.3, smile: 0.12, open: 0, brow: -0.1}, face: {cheekVolume: 0.9, lowerCheekVolume: 0.86, chin: 0.86, chinProjection: 1.08, jawDepth: 0.95, lower: 1.08, eyeHeight: 0.8, eyeWidth: 1.02, iris: 0.92, nose: 1.1}}, hair: {hair: ['swept-back', {shapes: {replace: [], carrots: [{at: [180, 45], dir: [0, 0.35, 1], length: 0.8, base: 0.42, sink: 0.2, curve: 0}, {at: [180, 45], dir: [0, 0.35, 1], length: 0.4, base: 0.6, sink: 0.12, curve: 0, coat: {color: '#c9a24a'}}], bananas: [{at: [180, 45], dir: [0.55, 0.35, 1], length: 0.72, width: 0.24, flat: 0.7, bend: 0.5}, {at: [180, 45], dir: [0.275, 0.826, 1], length: 0.72, width: 0.24, flat: 0.7, bend: 0.5}, {at: [180, 45], dir: [-0.275, 0.826, 1], length: 0.72, width: 0.24, flat: 0.7, bend: 0.5}, {at: [180, 45], dir: [-0.55, 0.35, 1], length: 0.72, width: 0.24, flat: 0.7, bend: 0.5}, {at: [180, 45], dir: [-0.275, -0.126, 1], length: 0.72, width: 0.24, flat: 0.7, bend: 0.5}, {at: [180, 45], dir: [0.275, -0.126, 1], length: 0.72, width: 0.24, flat: 0.7, bend: 0.5}]}}]}, colour: {palette: {Skin: '#efdcc4', Hair: '#c8b4e4', Top: '#4a2a78', Bottom: '#4a2a78'}}, underlayer: {type: 'outfit', style: {id: 'designed', dials: {stylize: 0.35, fit: 0.4, coverage: 1, ornament: 2}, language: {top: {family: 'woven', sleeve: 'long', hem: 'hip', fit: 'fitted', collar: 'turtle'}, bottom: {kind: 'skirt', family: 'woven', leg: 'maxi', cut: 'aline'}, outer: {family: 'woven', sleeve: 'long', hem: 'maxi', open: false, front: 'double', lapel: 'shawl', shoulder: 'natural', waist: 'straight', fit: 'eased', hands: 'suitGloves'}, feet: 'shoes', tuck: false, focal: 'collar', panels: [{at: 'front', length: 'maxi', width: 0.22}, {at: 'sides', length: 'maxi', width: 0.3}]}, tones: {Top: '#4a2a78', Bottom: '#4a2a78', Outer: '#1b1622', Trim: '#c9a24a', Button: '#c9a24a', Buckle: '#c9a24a', Leather: '#4a3a2e', Shoes: '#141018', Panel: '#4a2a78', Gloves: '#4a2a78', Piping: '#efe9dc'}}, pieces: [{kind: 'mantle', colour: 'secondary', drop: 0.11, open: 24}, {kind: 'bands', count: 2, at: 0.34, gap: 0.36, width: 0.18, arc: 0.8, standoff: 0.002, thick: 0.003, colour: 'secondary', motif: 'fleur', motifColour: 'trim', motifMode: 'emblem', motifSize: 0.08}, {kind: 'belt', at: 'waist', width: 2.6, drop: 0.2, tall: false, buckle: false, motif: 'fleur', clasp: {r: 0.04}}, {kind: 'gloves', colour: 'secondary'}], intent: {palette: {base: '#1b1622', secondary: '#4a2a78', trim: '#c9a24a', accent: '#d8b24a', leather: '#4a3a2e', metal: '#c9a24a'}, symmetry: 'symmetric'}, detail: [{prim: 'binding', role: 'panelEdge', group: 'Piping'}]}} });
// RAMBA, Casval's own fairy, sent to guard Artesia the night the crystal closed: a soldier's fairy, blunt and protective,
// who calls her "Commander" and dies taking Olric's strike for her in Athlan. On the field he is a cool blue-white light at
// her shoulder (his `glow`; he joins her once freed from the goblin chief's lantern in the drowned ruins, `freed-ramba`, her first order of business, and gives her back her guard, the ward; his light goes out on `ramba-falls`); this is the figure a close-up shows: the fairy folk are chibi, at a fairy's size (his pieces and his
// stride with him), on the light register. A stout old soldier: a big head on a short round body, an ice-white crop and a curled handlebar moustache, a steel-
// blue tunic over ice-white sleeves, silver pauldrons and bracers, a belt painted at the hips, pale ice-blue
// wings. In words, the hero door's pages
export const RAMBA = f({ name: 'Ramba', glow: f({ colour: '#8cc8ff', size: 0.08 }), joins: 'freed-ramba', leaves: 'ramba-falls', motion: f({ vibe: f(['alert']) }), looks: {body: {cast: {pole: 'male', build: 'chibi'}, register: 'lowpoly', tune: {stature: 0.4, waist: 1.2, depth: 1.2, legs: 1.15}}, head: {sculpt: {browAngle: 0.2}, expression: {blink: 0.1, smile: 0, open: 0, brow: -0.25}, face: {chin: 1.05, chinProjection: 1.06, eyeHeight: 0.86, jawAngle: 0.92}}, hair: {hair: ['short', {spikes: 1, volume: 1.06, moustache: {length: 0.55, width: 0.21, droop: 0.22, curl: 0.6, lift: 0.04}}]}, colour: {palette: {Skin: '#f3e6d6', Hair: '#e4f0ff', Top: '#e8f1fa', Bottom: '#3d5a80'}}, underlayer: {type: 'outfit', style: {id: 'designed', dials: {stylize: 0.4, fit: 0.6, coverage: 1, ornament: 2}, language: {top: {family: 'knit', sleeve: 'long', hem: 'hip', fit: 'fitted'}, bottom: {family: 'woven', leg: 'long', cut: 'tapered', into: 'boots', fit: 'fitted'}, outer: {family: 'woven', sleeve: 'none', hem: 'tunic', open: false, collar: true, shoulder: 'natural', waist: 'suppressed', fit: 'fitted'}, feet: 'boots', tuck: true, focal: 'belt'}, tones: {Top: '#e8f1fa', Bottom: '#3d5a80', Outer: '#3d5a80', Trim: '#c5ccd6', Button: '#c5ccd6', Buckle: '#c5ccd6', Leather: '#2b3a52', Shoes: '#2b3a52'}}, pieces: [{kind: 'pauldron', plain: true, colour: 'trim', size: 0.55, pair: true}, {kind: 'bracers', colour: 'trim'}, {kind: 'belt', painted: true, window: [1.3, 2]}, {kind: 'wings', colour: 'accent', spar: 'trim', span: 0.55, rise: 0.45, sweep: 0.2}], intent: {palette: {base: '#3d5a80', secondary: '#e8f1fa', trim: '#c5ccd6', accent: '#cfe6ff', leather: '#2b3a52', metal: '#c5ccd6'}, symmetry: 'symmetric'}}} });
// AMARA, Artesia's own fairy, bonded to her since childhood: quick and warm, she teases her, and she fights. Sealed in
// Letzo's ice by Olric when Artesia was cast out; freed, she brings back Artesia's magic. On the field she is an amber-gold
// light at her shoulder (her `glow`, joining on `freed-amara`); this is the figure a close-up shows, a chibi of the fairy folk on the light register (a little
// larger than Ramba: the girl's chibi legs are shorter, and this is the least her walk reaches). Rose-pink hair in a side
// tail, big eyes and a smile, a cream top over an amber skirt and tights, gold bracers and sash, pale gold wings. In words,
// the hero door's pages
export const AMARA = f({ name: 'Amara', glow: f({ colour: '#ffb43c', size: 0.08 }), joins: 'freed-amara', motion: f({ vibe: f(['light']) }), looks: {body: {cast: {pole: 'female', build: 'chibi'}, register: 'lowpoly', tune: {stature: 0.45}}, head: {expression: {blink: 0.08, smile: 0.55, open: 0.1, brow: -0.15}, face: {eyeWidth: 1.05, eyeHeight: 1.08, iris: 1.04}}, hair: {hair: ['side-tail']}, colour: {palette: {Skin: '#f6e2cc', Hair: '#e98aa3', Top: '#fff3dc', Bottom: '#e3972f'}}, underlayer: {type: 'outfit', style: {id: 'designed', dials: {stylize: 0.45, fit: 0.6, coverage: 0.9, ornament: 2}, language: {top: {family: 'knit', sleeve: 'short', hem: 'hip', fit: 'fitted'}, bottom: {kind: 'skirt', family: 'woven', leg: 'mini', cut: 'aline'}, feet: 'boots', tuck: true, focal: 'belt'}, tones: {Top: '#fff3dc', Bottom: '#e3972f', Trim: '#d9a441', Button: '#d9a441', Buckle: '#d9a441', Leather: '#8a5a2b', Shoes: '#8a5a2b'}}, pieces: [{kind: 'sash', colour: 'trim'}, {kind: 'bracers', colour: 'trim'}, {kind: 'wings', colour: 'accent', spar: 'trim', span: 0.55, rise: 0.45, sweep: 0.2}], intent: {palette: {base: '#fff3dc', secondary: '#e3972f', trim: '#d9a441', accent: '#f8e6b0', leather: '#8a5a2b', metal: '#d9a441'}, symmetry: 'symmetric'}}} });
const HARBOUR = REGIONS[0].blocks[0], RUINS = REGIONS[0].blocks[2];
// (the drowned ruins' captain: the fight that holds Lagoona's first zone's way out on the island's map, world-map.js
// worldMapLevel's gate fight, its foe the region's elite)
const RUINS_CAPTAIN = 'gate-fight';
// (THE OPENING: the story's one beat, a slideshow played over the game before the coast road, game/flow.js `slides`:
// Artesia returns from exile, and her first order of business is to free Ramba. Each slide's picture painted from words,
// matte-paint/story-plate.js: the citadel on its mountain, the world's centre, in both; the shore at dawn, then the road
// home. Artesia in her own outfit, as she plays, cut out of the figure the run makes of her, story-plate-cast.js; where
// she cannot be cut out, the guard's silhouette, a swordswoman in a short cape, never the exile's hooded cloak)
// (the premise told whole, the kingdom, the Amber, Olric and the crystal, is parked with the story's staging for now)
const CITADEL = (at, size) => f({ kind: 'citadel', at, size });
export const CERES_OPENING = f([
  f({ say: 'Cast out of Ceres by a false prince, Artesia returns from exile.', plate: f({ hour: 'dawn', far: CITADEL(0.5, 0.22), ranks: 2, sea: true, ground: 'sand', stage: 'shore', figure: f({ kind: 'guard', at: -0.45, size: 0.44, who: 'hero' }) }) }),
  f({ say: 'Her first order of business: free Ramba, the old soldier of her guard, taken by the goblins of the coast.', plate: f({ hour: 'dawn', far: CITADEL(0.1, 0.4), ranks: 2, road: true, wood: true, stage: 'road', figure: f({ kind: 'guard', at: -0.15, size: 0.26, who: 'hero', view: 'back-three-quarter' }) }) }),
]);
// (THE ENDING: the demo's close, a slideshow played after the storm drake's lair is cleared and before the end card,
// game/flow.js: the drake loosed into the storm over the sea, Artesia watching from the shore; then the road on to the
// citadel, the rest of the journey still to come)
export const CERES_ENDING = f([
  f({ say: 'The chains break. The storm drake, first of the bound dragons of Ceres, climbs free into the storm.', plate: f({ hour: 'storm', far: CITADEL(0.35, 0.18), ranks: 2, sea: true, ground: 'rock', stage: 'shore', dragons: 1, figure: f({ kind: 'guard', at: -0.4, size: 0.4, who: 'hero', view: 'back-three-quarter' }) }) }),
  f({ say: 'The road to the citadel goes on. This is the end of the demo: thank you for playing.', plate: f({ hour: 'dusk', far: CITADEL(0.1, 0.4), ranks: 2, road: true, wood: true, stage: 'road', figure: f({ kind: 'guard', at: -0.15, size: 0.26, who: 'hero', view: 'back-three-quarter' }) }) }),
]);
export const CERES_STORY = f([
  f({ id: 'ceres-opening', when: f({ slot: 'opening' }), slides: CERES_OPENING }),
  f({ id: 'ceres-ending', when: f({ slot: 'ending' }), slides: CERES_ENDING }),
  // (she starts in her own outfit: no cloak worn home and cast off, 12-05; the exile's outfit is one she earns, below)
  // (RAMBA FREED, her first order done: the goblin captain who holds the drowned ruins (Lagoona's first zone's gate
  // fight, the elite with his spiked staff) has kept the old soldier shut in a lantern; the captain down, the lantern
  // breaks, and his blue light, waiting where the captain stood, knows her. He joins her (`freed-ramba`, his `joins`)
  // and gives back her guard, the ward held on the same flag)
  f({ id: 'ramba-freed', who: ['ramba'], where: f({ level: REGIONS[0].id, place: RUINS_CAPTAIN }), stand: f({ ramba: RUINS_CAPTAIN }), when: f({ won: RUINS_CAPTAIN }), sets: f([RAMBA.joins]), beats: f([
    f({ shot: f({ frame: 'close', on: f(['hero']) }), for: 1.2 }),
    f({ line: f({ who: 'ramba', say: 'Commander? Commander Artesia! They told me you were dead.' }) }),
    f({ line: f({ who: 'ramba', say: 'That brute kept me in his lantern since the dragons turned. I am yours again, as I ever was.' }) }),
    f({ line: f({ who: 'ramba', say: 'And your guard with me. Raise it, Commander: the ward is back.' }) }),
  ]) }),
]);
// (her first order of business, from the start: Ramba freed from the goblins in the drowned ruins, Lagoona's first zone)
export const CERES_QUESTS = f([
  f({ id: 'free-ramba', name: 'Free Ramba', steps: f([f({ log: `Free Ramba from the goblins in ${RUINS}`, done: RAMBA.joins, moments: f(['ramba-freed']) })]) }),
]);
// THE TOWNSFOLK (characters.folk, gameworld/folk-cast.js): every region's village and town peopled by their trades (an
// inn, a temple, a smithy, a shop: world-map.js), each keeper at their door; and a sidequest a town, its giver and its
// helpers named by their trade (folk/sidequests.js), each placed in the first town that holds them
// (a region's village is its first block, its town its sixth: world-map.js lays their trades)
const VILLAGE_OF = (id) => REGIONS.find((R) => R.id === id).blocks[0], TOWN_OF = (id) => REGIONS.find((R) => R.id === id).blocks[5];
const LAGOON_TOWN = TOWN_OF('lagoona');
const q = (o) => f({ ...o, steps: f(o.steps.map((x) => f(x))) });
// THE NAMED FOLK (folk `named`): each region's village (its stage A) and its town (its stage F) peopled by name, the
// names drifting west to east as the road does: Lagoona's a western coast's (Celtic, Breton), Athlan's a southern
// shrine's (Latin, Italianate), Letzo's the turn east (Balkan, Byzantine, Armenian), Khabar's the desert's (the Middle
// East's sound), the capital's a court of every region's. Each says one thing before the region's dragon is freed and
// another once its shard is held (`has`); the capital's, under the veil, as they are. Every town's priest is the Amber's
// keeper, one face in every town, a brother or a sister as the game's dice have them.
const told = (shard, before, after) => (shard ? f([f({ if: f({ has: shard }), say: after }), f({ say: before })]) : before);
const who = (name, shard, before, after) => f({ ...(Array.isArray(name) ? { he: name[0], she: name[1] } : { name }), say: told(shard, before, after) });
const SH = Object.fromEntries(REGIONS.filter((R) => R.shard).map((R) => [R.id, R.shard]));
const CERES_NAMED = f({
  // LAGOONA: the harbour village and the lagoon town, the storm drake's coast
  'lagoona/A': f({
    elder: who(['Old Gwil', 'Old Gwenna'], SH.lagoona, 'The storm has kept the boats in for a season. My grandmother never saw the like.', 'Clear skies over the point. I had forgotten the sea could be that blue.'),
    innkeeper: who(['Tobin', 'Tamsin'], SH.lagoona, 'The Salt Gull has rooms to spare while the boats are idle. Cheap, too.', 'Full house tonight! Every boat came in heavy. Mind the fish smell.'),
    // (the harbour village's word of the drowned ruins' captain and the blue light in his lantern, Ramba's; once he is
    // freed, the light gone out of them)
    townie: f({ he: 'Corlan', she: 'Carys', say: f([f({ if: f({ has: SH.lagoona }), say: 'Out at first light tomorrow. First time since the drake turned.' }),
      f({ if: f({ flag: RAMBA.joins }), say: 'The blue light has gone out of the ruins. Whatever burned in that lantern, I hope it is free.' }),
      f({ say: 'Goblins in the drowned ruins, and their captain carries a lantern that burns blue. No oil I know burns that colour.' })]) }),
  }),
  'lagoona/F': f({
    innkeeper: who(['Merrick', 'Meri'], SH.lagoona, 'The Tidewater, at your service. Nothing comes up the road from inland any more.', 'Wagons from inland again! I nearly wept at the sight of fresh bread.'),
    keeper: who(['Nevin', 'Nessa'], SH.lagoona, 'Net and tackle, rope and lamp oil. Anything from inland, I am out of.', 'Stock coming in by the cartload. Ask me for anything; I may even have it.'),
    master: who(['Corwen', 'Morwen'], SH.lagoona, 'I mend hulls that have nowhere to sail. Still, a hull is a hull.', 'Three boats on the slip and more waiting. Good to be busy.'),
    apprentice: who(['Davyth', 'Delyth'], SH.lagoona, 'The shipwright says a blade and a keel want the same patience.', 'We are building a new boat! Well, he is. I am holding things.'),
    townie: who(['Kerran', 'Kerra'], SH.lagoona, 'My boy wants to see the storm drake. I tell him he must not.', 'He saw it go, did you know? Out over the reef, and the clouds went with it.'),
  }),
  // ATHLAN: the terrace village and Athlan town, the venom drake's fens
  'athlan/A': f({
    elder: who(['Father Orso', 'Mother Orsola'], SH.athlan, 'The fens were sweet when I was a girl. Now the frogs will not sing.', 'The frogs are back. Noisy little things. I have never been so glad.'),
    innkeeper: who(['Brother Aldo', 'Sister Alda'], SH.athlan, 'Welcome, pilgrim! The Pilgrim\'s Rest has a bed and a bowl, if not much water.', 'Water from the well, clean and cold! Drink, pilgrim, drink.'),
    townie: who(['Pietro', 'Pia'], SH.athlan, 'My sheep will not drink from the fen. Clever beasts, cleverer than me.', 'The flock is fat again. I may sell one. I will not.'),
  }),
  'athlan/F': f({
    innkeeper: who(['Sabino', 'Sabina'], SH.athlan, 'Pilgrims and fever, that is all the road brings now. Rest while you can.', 'The road is full of pilgrims again, and none of them coughing.'),
    keeper: who(['Mirel', 'Mirela'], SH.athlan, 'Herbs, salves, antidotes. You will want the antidotes, if you go near the fens.', 'I have more fen-mint than I can sell. The fens are giving again.'),
    master: who(['Ottavio', 'Ottavia'], SH.athlan, 'Lamps, not swords. The ruins are dark, and the pilgrims will go anyway.', 'Lamps for the festival now, not for the dark. A better use of brass.'),
    apprentice: who(['Livio', 'Livia'], SH.athlan, 'I am learning to draw a wick so it burns a whole night. It is harder than it looks.', 'The lampwright let me make a lamp all on my own. It only smoked a little.'),
    townie: who(['Tammaso', 'Tamsa'], SH.athlan, 'I dig in the old ruins for maps. Half of them are wrong. The other half, I have not tried.', 'Something woke in the ruins when the drake fell. I heard it. Want a map?'),
  }),
  // LETZO: the pine hamlet and Letzo town, the rime drake's pass
  'letzo/A': f({
    elder: who(['Elder Vahram', 'Elder Varduhi'], SH.letzo, 'The bell has not rung since the cold came. We count the days by the frost now.', 'You hear it? The bell. My old heart nearly stopped.'),
    innkeeper: who(['Vesnik', 'Vesna'], SH.letzo, 'Broth, hot, and a place by the fire. Eat; the cold takes what you do not.', 'The snow is soft for the first time in a year. The children are out in it.'),
    townie: who(['Dragan', 'Dragana'], SH.letzo, 'I cut wood until my arms give out. The fires eat it faster.', 'Less wood to cut, now the cold is breaking. I may take up a hobby.'),
  }),
  'letzo/F': f({
    innkeeper: who(['Zoran', 'Zorana'], SH.letzo, 'The Ember Hearth. Mind the ice on the step; it does not melt any more.', 'The ice on the step melted! I fell over in the puddle, I was so surprised.'),
    keeper: who(['Ostrav', 'Ostrava'], SH.letzo, 'Furs, spikes for your boots, firewood. And ice-fishing gear, which no one buys.', 'Someone bought the ice-fishing gear! The lake is opening.'),
    master: who(['Arshak', 'Anahit'], SH.letzo, 'I could cast a new bell, if anyone could climb the pass to hang it.', 'The bell rings true. I will cast another, for the town square.'),
    apprentice: who(['Milan', 'Mila'], SH.letzo, 'The girl next door says the ice sings. She is strange. I listen anyway.', 'The ice stopped singing. The girl next door cried. I think it was happy crying.'),
    townie: who(['Sevan', 'Seda'], SH.letzo, 'Hunting is poor. Even the wolves have gone south.', 'Tracks in the snow again: deer, and wolves behind them. Life comes back hungry.'),
  }),
  // KHABAR: the oasis and the Khabar bazaar, the ember drake's desert
  'khabar/A': f({
    elder: who(['Elder Yazid', 'Elder Zubeida'], SH.khabar, 'The outer wells are dry, and the caravans turn back at the salt flats.', 'The outer wells are filling. Slowly. In the desert, slowly is a gift.'),
    innkeeper: who(['Hamid', 'Hamida'], SH.khabar, 'Welcome to the Last Well. I ration the water, friend. Forgive me.', 'Drink as you like tonight. The Last Well is not the last any more.'),
    townie: who(['Nadir', 'Nadira'], SH.khabar, 'I carry water from the deep cistern twice a day. My shoulders remember it.', 'Once a day now! I have nothing to do with the afternoon.'),
  }),
  'khabar/F': f({
    innkeeper: who(['Rashid', 'Rashida'], SH.khabar, 'The caravanserai is half empty. The road is too hot even for camels.', 'Caravans on every road! I have had to hire my cousins.'),
    keeper: who(['Zahir', 'Zarah'], SH.khabar, 'Waterskins, spices, brass charms for luck. The charms are lucky. Mostly.', 'Spices from the coast again, and silk from the east. Haggle with me; I like it.'),
    master: who(['Faruj', 'Farida'], SH.khabar, 'Copper and brass. I can temper a blade against fire, if you can stand my forge.', 'A coppersmith\'s forge in a cool season. I could weep. I will work instead.'),
    apprentice: who(['Qasim', 'Qamar'], SH.khabar, 'The coppersmith says fire is a guest: welcome it, never trust it.', 'I sold my first kettle today. My master says it was a bad kettle. It sold.'),
    townie: who(['Idris', 'Ilham'], SH.khabar, 'I trade camels. Make me an offer. Make me two.', 'Prices are up now the roads are open. For you, prices are down. Do not tell anyone.'),
  }),
  // IMPERIAL CITY: the outer gate and the imperial square, under Olric's veil (a court of every region's names)
  'imperial-city/A': f({
    elder: who(['Warden Albrecht', 'Warden Adelheid'], null, 'The gate is watched day and night now. By order of the Prince, they say. Which prince, I do not ask.'),
    innkeeper: who(['Master Vell', 'Mistress Vell'], null, 'The Crown and Candle hears everything. Tonight, it heard your name.'),
    townie: who(['Pip', 'Pippa'], null, 'Lose something? I may have found it. Catch me and it is yours.'),
  }),
  'imperial-city/F': f({
    innkeeper: who(['Cassian', 'Cassia'], null, 'Rooms for loyal subjects of the Prince. You are loyal, yes? Good. Do not tell me otherwise.'),
    keeper: who(['Master Fenwick', 'Mistress Fenwick'], null, 'Fenwick and Sons, purveyors to the crown. The new seal on the sign? A requirement, madam.'),
    master: who(['Armourer Brandt', 'Armourer Ilse'], null, 'The Royal Armoury is shut by order of the Prince. I shut it. I did not want to.'),
    apprentice: who(['Teodor', 'Teodora'], null, 'The Armourer says the Prince ordered a thousand swords, and no one to carry them.'),
    townie: who(['Yusuf', 'Yasmin'], null, 'My little one asks why the Prince never smiles now. I tell her princes are tired.'),
  }),
});
// (each region dresses its own way, the harbour's to the capital's, folk/garb.js WARDROBES; and no two stand alike: each
// one's figure their build's and their own, `vary`)
export const CERES_FOLK = f({ named: CERES_NAMED, dress: f({ lagoona: 'coastal', athlan: 'pilgrim', letzo: 'northern', khabar: 'desert', 'imperial-city': 'courtly' }), vary: true, recurring: f({ 'amber-keeper': f({ role: 'priest', he: 'Brother Amberin', she: 'Sister Amberine' }) }), sidequests: f([
  // LAGOONA: the storm drake's coast
  q({ id: 'harbour-beacon', where: 'lagoona', giver: 'elder', name: 'The harbour beacon',
    ask: 'The beacon on the point has been dark since the storm drake turned. The inn keeps the lamp oil. Would you fetch a cask?',
    steps: [{ talk: 'innkeeper', say: 'Oil for the beacon? Take this cask, and mind the reef road.', log: 'Fetch lamp oil from the inn' }],
    thanks: 'The beacon burns again. The boats will find the harbour tonight.' }),
  q({ id: 'blade-for-the-temple', where: 'lagoona', giver: 'master', name: 'A blade for the temple',
    ask: `The priest ordered a blade blessed against the storm, and I have no salt-iron left. The trader in ${LAGOON_TOWN} sells it.`,
    steps: [
      { talk: 'keeper', say: 'Salt-iron? The last of it. Tell the smith it is on credit.', log: 'Buy salt-iron from the trader' },
      { talk: 'priest', say: 'Bring me the blade when it is done. I will bless it myself.', log: 'Tell the priest the blade is coming' },
    ],
    thanks: 'Salt-iron, and the priest waiting. The forge will be hot tonight.' }),
  // ATHLAN: the venom drake's fens under the terraces
  q({ id: 'bitter-well', where: 'athlan', giver: 'elder', name: 'The bitter well',
    ask: `The well in ${VILLAGE_OF('athlan')} has run bitter since the venom drake fouled the fens. The inn boils its water with fen-mint. Ask them for a bundle.`,
    steps: [{ talk: 'innkeeper', say: 'Fen-mint, the last bundle I have. Boil it twice, and the water will keep.', log: 'Ask the inn for fen-mint' }],
    thanks: 'Sweet water again, for a while. The terraces will not forget it.' }),
  q({ id: 'lamps-for-the-ruins', where: 'athlan', giver: 'priest', name: 'Lamps for the old ruins',
    ask: 'Pilgrims still climb to the old ruins to pray, and the road there is dark. I need lamps: wicks from the trader, hooks from the smith.',
    steps: [
      { talk: 'keeper', say: 'Wicks, a full box. The fen damp has been bad for trade; I am glad of the custom.', log: 'Buy wicks from the trader' },
      { talk: 'master', say: 'Lamp hooks? I have a dozen cooling. Take them to the priest.', log: 'Fetch lamp hooks from the smith' },
    ],
    thanks: 'Light on the pilgrims\' road. Let them see the way, and see the drake coming.' }),
  // LETZO: the rime drake's frozen pass
  q({ id: 'pass-bell', where: 'letzo', giver: 'elder', name: 'The pass bell',
    ask: 'The bell on the frozen road rang when the pass was safe. Its rope froze and snapped in the rime drake\'s first storm. The inn dries a new one by its fire.',
    steps: [{ talk: 'innkeeper', say: 'The bell-rope, dry at last. Mind your fingers on the frozen road.', log: 'Fetch the bell-rope from the inn' }],
    thanks: 'The bell will ring again. Travellers will know when to climb.' }),
  q({ id: 'crampons', where: 'letzo', giver: 'master', name: 'Crampons for the high pass',
    ask: 'No one crosses the high pass without iron underfoot. I have the iron; I need leather for the straps, and the priest\'s word that the road is open.',
    steps: [
      { talk: 'keeper', say: 'Straps of good hide, waxed against the snow. Tell the smith they are paid.', log: 'Get straps from the trader' },
      { talk: 'priest', say: 'The pass is open while the bell rings. Go with care.', log: 'Ask the priest about the pass' },
    ],
    thanks: 'Iron and leather, and the road open. Climb safe.' }),
  // KHABAR: the ember drake's desert
  q({ id: 'water-skins', where: 'khabar', giver: 'elder', name: 'Water for the caravan',
    ask: `A caravan is due at ${VILLAGE_OF('khabar')}, and the ember drake has dried the outer wells. The inn keeps spare water-skins. Would you bring them?`,
    steps: [{ talk: 'innkeeper', say: 'Six skins, filled from the deep cistern. Do not let them sit in the sun.', log: 'Fetch water-skins from the inn' }],
    thanks: 'The caravan will drink. In the desert that is everything.' }),
  q({ id: 'lost-ledger', where: 'khabar', giver: 'keeper', name: 'The lost ledger',
    ask: `My ledger went missing in ${TOWN_OF('khabar')}, and every debt in it with it. Someone at the inn saw it last, and the priest keeps what is found.`,
    steps: [
      { talk: 'innkeeper', say: 'A ledger? Left on my counter. I gave it to the priest for safe keeping.', log: 'Ask at the inn' },
      { talk: 'priest', say: 'Here it is, every page. Tell the trader the temple asks no fee.', log: 'Collect the ledger from the priest' },
    ],
    thanks: 'Every page, every debt. You have saved my trade.' }),
  // IMPERIAL CITY: under Olric's veil, the false prince on the throne
  q({ id: 'word-at-the-gate', where: 'imperial-city', giver: 'elder', name: 'Word at the gate',
    ask: 'The guards at the gate serve the false prince. Those of us who remember the true one meet at the inn. Tell the innkeeper the guard has returned.',
    steps: [{ talk: 'innkeeper', say: 'Back, are you? Then it begins. The faithful will be ready.', log: 'Bring word to the inn' }],
    thanks: 'The city remembers its true prince. Go carefully under the veil.' }),
  q({ id: 'princes-seal', where: 'imperial-city', giver: 'priest', name: 'The prince\'s seal',
    ask: 'Olric\'s orders go out under a forged seal. The true seal\'s mould is hidden in the city. The trader knows where, and the smith can cast it.',
    steps: [
      { talk: 'keeper', say: 'The mould, wrapped in sackcloth under my counter. Take it, and do not be seen with it.', log: 'Get the seal\'s mould from the trader' },
      { talk: 'master', say: 'The true seal, cast in one pour. His orders will not pass for the prince\'s now.', log: 'Have the smith cast the seal' },
    ],
    thanks: 'With this, the false prince\'s word can be proved false.' }),
]) });

/**
 * THE COVE (the coast road written, world-map.js approachLevel `layout`): she comes ashore on a beach in a small cove,
 * cliffs all round and the horizon hidden; a cut climbs its north side a step a tile, a low rock across it for the jump,
 * to the crest 9 m over the beach, from which the smoke of the goblins' campfire (`camp`) shows below on the road; down to it, and the way on
 * east. Rows north first; the west column a bay (a map's edge has no open sea).
 */
export const COAST_COVE = f({
  rows: f(['~ # # # .', '~ # . # .', '# # . # #', '~ . . . .', '~ . . . .']),
  height: f(['0 2 3 2 2', '0 1 3 2 2', '0 0 2 2 2', '0 0 2 2 2', '0 0 2 2 2']),
  crest: f([0, 2]), say: 'The crest over the coast road', ledge: f([2, 1]), camp: true,
});
/** The approach as a gameworld level: the cove, the crest, the ambush walked into out of sight of the beach, and the
 * road on; Lagoona's light and cube, its trees the realistic crown. */
export function ceresApproach({ geocube } = {}) {
  const R = REGIONS.find((x) => x.id === APPROACH.region), { level } = approachLevel({ name: APPROACH.name, ridden: false, waves: CERES_BAND.ambush, on: `On to ${HARBOUR}`, layout: COAST_COVE });
  const cube = regionCube(geocube, R), L = spotted(level, CERES_SPOTS[APPROACH.id]);
  // (its trees grown full, the realistic crown, not the airy young one: fewer and broader, so the crest sees the smoke)
  return { ...L, glyphs: { ...L.glyphs, crowns: 'realistic' }, style: { hour: R.hour, ...(cube ? { geocube: cube } : {}) } };
}

/** The world laid as Ceres: its regions its levels, a megaworld chain their ways, each region past the first shut until
 * the shard freed in the one before it is held. Every key the creator wrote wins but the levels and the ways. */
// (one palette for the whole world, each region's moved off it: its seed the one stamped, else settled here from the
// world's own seed, so the stamp at authoring keeps it and never rolls each region a palette of its own)
const seedOf = (v) => { let h = 2166136261; for (const c of `ceres|${v}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return 1 + (h % 9999999); };
function seededCube(world) {
  const G = world.style?.geocube;
  if (!G || typeof G !== 'object' || !G.palette || typeof G.palette !== 'object' || Number.isInteger(G.palette.seed)) return G;
  return { ...G, palette: { ...G.palette, seed: seedOf(world.seed ?? 1) } };
}
/**
 * ARTESIA'S WARDROBE (hero-wardrobe.js): six outfits the player dresses her in from the pause menu, cosmetic, each over
 * her own body, face and golden bob (a hood or a fur hat over the hair where it is worn). The guard's parade dress from
 * the start; each region's own once its dragon is freed (its shard carried, the bag's); the exile's once Ramba falls
 * (the story's flag). Each outfit stamped with the outfit laws it was designed under (4), so later laws keep its bytes.
 */
const deepFreeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.values(o).forEach(deepFreeze); Object.freeze(o); } return o; };
export const ARTESIA_WARDROBE = deepFreeze({
  // (the royal guard's parade dress: a crimson hussar jacket, gold frogging, cream breeches, a short navy cape lined in gold)
  "parade": {"name": "Parade Dress", "looks": {"underlayer": {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.35, "fit": 0.6, "coverage": 1, "ornament": 2}, "language": {"top": {"family": "woven", "sleeve": "long", "hem": "waist", "fit": "fitted", "collar": "turtle"}, "bottom": {"family": "woven", "leg": "long", "cut": "straight", "into": "boots", "fit": "fitted"}, "outer": {"family": "woven", "sleeve": "long", "hem": "tunic", "open": false, "front": "double", "collar": true, "shoulder": "structured", "waist": "suppressed", "fit": "eased", "epaulettes": true}, "feet": "boots", "tuck": true, "focal": "collar"}, "tones": {"Top": "#c83a38", "Bottom": "#f1eadb", "Outer": "#c83a38", "Trim": "#c9a24a", "Button": "#c9a24a", "Buckle": "#c9a24a", "Leather": "#3a2a24", "Shoes": "#1d1820"}}, "pieces": [{"kind": "bands", "count": 3, "at": 0.35, "gap": 0.18, "width": 0.05, "arc": 0.55, "standoff": 0.002, "thick": 0.003, "colour": "trim"}, {"kind": "belt", "at": "waist", "width": 2.2, "drop": 0.3, "tall": false, "buckle": true}, {"kind": "cloak", "colour": "secondary", "hem": {"part": "thigh", "run": 0.3}, "lining": "#c9a24a", "arms": false, "wrap": 0.45}], "intent": {"palette": {"base": "#c83a38", "secondary": "#24325c", "trim": "#c9a24a", "accent": "#f1eadb", "leather": "#3a2a24", "metal": "#c9a24a"}, "symmetry": "symmetric"}, "laws": 4}, "colour": {"palette": {"Top": "#c83a38", "Bottom": "#f1eadb"}}}},
  // (Lagoona's: an open teal vest over a rolled-sleeve shirt, calf trousers, a coral sash)
  "tidewalker": {"name": "Tidewalker", "unlock": {"has": "storm-shard", "slice": "bag"}, "looks": {"underlayer": {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.4, "fit": 0.55, "coverage": 0.9, "ornament": 2}, "language": {"top": {"family": "woven", "sleeve": "elbow", "hem": "hip", "collar": "shirt", "fit": "fitted"}, "bottom": {"family": "woven", "leg": "capri", "cut": "tapered", "fit": "fitted"}, "outer": {"family": "woven", "sleeve": "none", "hem": "hip", "open": true, "fit": "eased"}, "feet": "boots", "tuck": false, "focal": "belt"}, "tones": {"Top": "#f4efe4", "Bottom": "#2f5a7a", "Outer": "#2a6f78", "Trim": "#e07a5f", "Button": "#e8d8a8", "Buckle": "#e8d8a8", "Leather": "#6a4a32", "Shoes": "#5a3e2a"}}, "pieces": [{"kind": "sash", "colour": "trim"}, {"kind": "bracers", "colour": "leather"}, {"kind": "anklets", "id": "bootRim", "window": [0.4, 0.5]}], "intent": {"palette": {"base": "#2a6f78", "secondary": "#2f5a7a", "trim": "#e07a5f", "accent": "#f4efe4", "leather": "#6a4a32", "metal": "#e8d8a8"}, "symmetry": "asymmetric", "side": "R"}, "laws": 4}, "colour": {"palette": {"Top": "#f4efe4", "Bottom": "#2f5a7a"}}}},
  // (Athlan's: a pale long tunic and tabard, a cloak with its hood down, the amber pendant)
  "pilgrim": {"name": "Pilgrim", "unlock": {"has": "venom-shard", "slice": "bag"}, "looks": {"underlayer": {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.35, "fit": 0.5, "coverage": 1, "ornament": 2}, "language": {"top": {"family": "woven", "sleeve": "long", "hem": "tunic", "fit": "eased"}, "bottom": {"family": "woven", "leg": "long", "cut": "tapered", "into": "boots", "fit": "fitted"}, "feet": "boots", "tuck": false, "focal": "belt", "panels": [{"at": "front", "length": "midi", "width": 0.4}, {"at": "back", "length": "midi", "width": 0.4}]}, "tones": {"Top": "#efe8d8", "Bottom": "#d8cdb4", "Panel": "#f6f1e6", "Trim": "#d8902a", "Button": "#d8902a", "Buckle": "#d8902a", "Leather": "#8a6a4a", "Shoes": "#8a6a4a"}}, "pieces": [{"kind": "cloak", "colour": "#e6dcc4", "hem": {"part": "thigh", "run": 0.6}, "hood": {"worn": "down"}, "wrap": 0.5, "lining": "#d8902a"}, {"kind": "medallion", "colour": "accent"}, {"kind": "sash", "colour": "trim"}], "intent": {"palette": {"base": "#efe8d8", "secondary": "#e6dcc4", "trim": "#d8902a", "accent": "#e08a2a", "leather": "#8a6a4a", "metal": "#d8902a"}, "symmetry": "symmetric"}, "laws": 4}, "colour": {"palette": {"Top": "#efe8d8", "Bottom": "#d8cdb4"}}}},
  // (Letzo's: a slate-blue wool greatcoat, double-breasted to the knee, a fur hat)
  "frostguard": {"name": "Frostguard", "unlock": {"has": "rime-shard", "slice": "bag"}, "looks": {"underlayer": {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.35, "fit": 0.6, "coverage": 1, "ornament": 2}, "language": {"top": {"family": "knit", "sleeve": "long", "hem": "hip", "fit": "fitted", "collar": "turtle"}, "bottom": {"family": "woven", "leg": "long", "cut": "straight", "into": "boots", "fit": "fitted"}, "outer": {"family": "woven", "sleeve": "long", "hem": "knee", "open": false, "front": "double", "collar": true, "shoulder": "natural", "waist": "suppressed", "fit": "eased", "cloth": "wool"}, "feet": "boots", "tuck": true, "focal": "collar"}, "tones": {"Top": "#4a5a6e", "Bottom": "#3a3440", "Outer": "#4a5a6e", "Trim": "#efe8dc", "Button": "#c9a24a", "Buckle": "#c9a24a", "Leather": "#3a2a24", "Shoes": "#2a2024"}}, "pieces": [{"kind": "belt", "at": "waist", "width": 2.4, "drop": 0.3, "tall": false, "buckle": true}], "intent": {"palette": {"base": "#4a5a6e", "secondary": "#3a3440", "trim": "#efe8dc", "accent": "#c83a38", "leather": "#3a2a24", "metal": "#c9a24a"}, "symmetry": "symmetric"}, "laws": 4}, "colour": {"palette": {"Top": "#4a5a6e", "Bottom": "#3a3440", "Helmet": "#4a3a30", "HelmetTrim": "#2e241e"}}, "headgear": "furHat"}},
  // (Khabar's: an open robe over indigo trousers, an embroidered yoke, a headscarf)
  "sandrunner": {"name": "Sandrunner", "unlock": {"has": "ember-shard", "slice": "bag"}, "looks": {"underlayer": {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.4, "fit": 0.5, "coverage": 1, "ornament": 2}, "language": {"top": {"family": "woven", "sleeve": "long", "hem": "tunic", "fit": "eased"}, "bottom": {"family": "woven", "leg": "long", "cut": "wide", "fit": "eased"}, "outer": {"family": "woven", "sleeve": "threeQuarter", "hem": "midi", "open": true, "fit": "eased"}, "feet": "shoes", "tuck": false, "focal": "belt"}, "tones": {"Top": "#d8c39a", "Bottom": "#2e4a8a", "Outer": "#efe6d2", "Trim": "#e0a83a", "Button": "#e0a83a", "Buckle": "#e0a83a", "Leather": "#6a4a32", "Shoes": "#6a4a32"}}, "pieces": [{"kind": "sash", "colour": "accent"}, {"kind": "bands", "count": 1, "at": 0.72, "width": 0.08, "arc": 0.6, "standoff": 0.012, "thick": 0.003, "colour": "trim", "motif": "diamond", "motifColour": "#efe6d2", "motifMode": "emblem", "motifSize": 0.05}, {"kind": "wraps", "colour": "secondary"}, {"kind": "cloak", "colour": "#2e4a8a", "hood": {"worn": "up", "open": 20, "depth": "shallow", "point": "none"}, "wrap": 0.4, "hem": {"part": "torso", "run": 0.55}}], "intent": {"palette": {"base": "#d8c39a", "secondary": "#2e4a8a", "trim": "#e0a83a", "accent": "#a8322e", "leather": "#6a4a32", "metal": "#e0a83a"}, "symmetry": "symmetric"}, "laws": 4}, "colour": {"palette": {"Top": "#d8c39a", "Bottom": "#2e4a8a"}}, "hair": "none"}},
  // (the cast-out's, once Ramba falls: a dark hooded cloak lined in plum, off the arms so they swing outside it, a leather
  // jacket)
  "exile": {"name": "Exile", "unlock": {"flag": "ramba-falls", "slice": "story"}, "looks": {"underlayer": {"type": "outfit", "style": {"id": "designed", "dials": {"stylize": 0.35, "fit": 0.6, "coverage": 1, "ornament": 2}, "language": {"top": {"family": "knit", "sleeve": "long", "hem": "hip", "fit": "fitted"}, "bottom": {"family": "woven", "leg": "long", "cut": "tapered", "into": "boots", "fit": "fitted"}, "outer": {"family": "woven", "sleeve": "long", "hem": "hip", "open": true, "fit": "fitted", "cloth": "leather"}, "feet": "boots", "tuck": true, "focal": "belt"}, "tones": {"Top": "#3a3440", "Bottom": "#2a2430", "Outer": "#5a4434", "Trim": "#8a7a6a", "Button": "#8a7a6a", "Buckle": "#8a7a6a", "Leather": "#3a2a24", "Shoes": "#2a2024"}}, "pieces": [{"kind": "cloak", "colour": "secondary", "hem": "calf", "hood": {"worn": "up", "point": "short", "depth": "deep"}, "wrap": 0.55, "lining": "#6a3a5a", "arms": false}, {"kind": "belt", "at": "waist", "width": 2.2, "drop": 0.4, "tall": false, "buckle": true}, {"kind": "bracers", "colour": "leather"}], "intent": {"palette": {"base": "#5a4434", "secondary": "#2e2836", "trim": "#8a7a6a", "accent": "#6a3a5a", "leather": "#3a2a24", "metal": "#8a7a6a"}, "symmetry": "asymmetric", "side": "R"}, "laws": 4}, "colour": {"palette": {"Top": "#3a3440", "Bottom": "#2a2430"}}}},
});

/**
 * CERES'S BANDS: an action game's fodder, cut through in strings. Its goblins stand at 50 health (`hp`,
 * gameworld/foes.js: three cuts of her sword, a whole string, the forehand, the backhand and the overhead), the coast
 * road's ambush stands three and four more come after them, and each of Lagoona's fights with grunts stands two more of
 * them, but a fight as written (`own`: the drowned ruins' captain and the two with him). Armed with the room's kit (ceresWorld's `arsenal`), a goblin's health is measured in the kit's strings
 * (arsenal.js armLevel, foeHealth): one whole string, the same three cuts on the kit's scale; the 50 stands where the
 * creator writes no arsenal. Its elite is pinned (CERES_ELITE): the goblins' orc captain with his spiked staff, a patrol that mauls, whatever
 * the casting call would choose; the drowned ruins' captain the same orc at a mini-boss's rank (the map's `captain`). Laid over the casting call (pitch-start.js).
 */
// (and how they fight: as a band, foes.js readBand, on every level they stand on: two press in at a time, the rest
// ringed round her and spaced, each aware of her within 20 m whichever way it faces, what one sees the fight sees; on
export const CERES_BAND = Object.freeze({ hp: 50, ambush: Object.freeze([3, 4]), more: 2, band: Object.freeze({ attackers: 2, aware: 20, ring: 6 }) });
export const CERES_ELITE = deepFreeze({ class: 'patrol', rank: 'elite', skin: { people: 'orc', gear: { right: { item: 'staff', style: 'grave', parts: { hilt: 'arm', end: 'spiked' }, laws: 2 } }, pack: { style: 'raiders', colourway: 'bone' } }, attack: 'maul', walk: 'march' });
export function ceresBand(world) {
  const cast = world.foes ? Object.fromEntries(Object.entries(world.foes).map(([id, e]) => [id, e && e.skin?.people === 'goblin' && e.hp === undefined ? { ...e, hp: CERES_BAND.hp } : e])) : world.foes;
  // (the elite pinned, and the drowned ruins' captain the same orc at a mini-boss's rank, Ramba shut in the lantern hung
  // behind his shoulder: its light Ramba's blue, broken when the captain falls)
  const foes = cast && cast.elite ? { ...cast, elite: structuredClone(CERES_ELITE), ...(cast.captain ? { captain: { ...structuredClone(CERES_ELITE), rank: 'miniboss', lantern: RAMBA.glow.colour } } : {}) } : cast;
  const R = REGIONS[0].id, L = world.levels?.[R], beats = L?.glyphs?.sketch?.scenario?.beats;
  const more = Array.isArray(beats) ? beats.map((b) => (b.foes?.grunt && b.kind !== 'climax' && !b.own ? { ...b, foes: { ...b.foes, grunt: b.foes.grunt + CERES_BAND.more } } : b)) : null;
  const levels0 = more ? { ...world.levels, [R]: { ...L, glyphs: { ...L.glyphs, sketch: { ...L.glyphs.sketch, scenario: { ...L.glyphs.sketch.scenario, beats: more } } } } } : world.levels;
  // (each level's foes a band, unless it writes its own)
  const banded = (id, LF) => (LF === undefined || (LF && typeof LF === 'object' && LF.band !== undefined) ? LF : { ...(LF === true ? {} : LF), band: { ...CERES_BAND.band } });
  const levels = levels0 ? Object.fromEntries(Object.entries(levels0).map(([id, Lv]) => [id, Lv && Lv.foes !== undefined ? { ...Lv, foes: banded(id, Lv.foes) } : Lv])) : levels0;
  return { ...world, ...(foes ? { foes } : {}), ...(levels ? { levels } : {}) };
}

/**
 * CERES AS AN ISLAND: the same kingdom, its regions round the capital rather than strung on a road. A mandala: the coast
 * road where she lands and Lagoona on the island's rim, the three inland regions in a ring round the capital, each
 * opening off Lagoona and still shut until the shard before it is held, and the Imperial City at its core: a CASTLE ON ITS MOUNTAIN (far-things.js `citadel`), the highest thing in
 * the world, painted on every region's horizon at its bearing (style.horizon, far-horizon.js), so wherever she stands
 * she sees where the story ends. Each region DENSE (world-map.js DENSE): no plains to ride across, and every block more
 * to do than walk it (an ambush at its way in, a secret off it, its folk, its inn, cover round each fight).
 *   ceresIsland(world, { slice? }) → the world laid so (ceresWorld's keys, its levels, megaworld and horizon as above);
 *                        `slice` the zones built and played (CERES_SLICE by default: the coast road and Lagoona), the
 *                        rest of the island on their horizons only (megaworld.js `slice`); null builds every zone
 *   islandFolk(folk)   → CERES_FOLK on the island's maps (a town's named people at its block there)
 */
// (a region's blocks with no plains: the village, the road, the ruins, the town, the zone past it, the goal)
const ISLAND_BLOCKS = [0, 1, 2, 5, 4, 6];
/** The island's vertical slice: where she lands and the first region, played to its dragon; Athlan, Letzo, Khabar and
 *  the citadel stand on its horizon, not yet built. */
export const CERES_SLICE = f([APPROACH.id, REGIONS[0].id]);
export const CERES_ISLAND = f({
  // (its rise the island's highest, over the coast's ridges: read from a keep's alone it stood lower than the hills
  // between, hidden from the coast road and Lagoona, where the walk begins)
  far: f({ [REGIONS.at(-1).id]: f({ landmark: 'citadel', rise: 160, why: 'the capital on its mountain, the castle at the island\'s centre and its highest ground, seen over the coast\'s ridges from where she lands: where the story ends' }) }),
});
/**
 * THE DROWNED RUINS (Lagoona's third block, the demo's end, world-map.js worldMapLevel `written`): the way in from the
 * shore road on the west to the old temple floor at the block's heart, where the goblins' captain stands with two of
 * his band (the captain carries Ramba in a lantern, the rescue's place); from the floor a stair of ways climbs a step a
 * tile north-east to the ruins' top, 9 m over the floor, the lagoon town and the storm reef on its horizon; the way on
 * leaves south. Rows north first.
 */
export const LAGOONA_RUINS = f({
  rows: f(['. . . # .', '. . . # .', '# # # # .', '. . # . .', '. . # . .']),
  height: f(['0 0 1 3 2', '0 0 1 2 2', '0 0 0 1 1', '0 0 0 0 0', '0 0 0 0 0']),
  top: f([0, 3]), say: 'The top of the drowned ruins',
});
/**
 * SEEN, PINNED, GONE TO (a beat's `spot`, level/map-sketch.js): the places Ceres names under the reticle when she looks at
 * them from afar, so each goal is seen before it is reached and pinned to be walked to: the goblins' camp below the
 * coast road's crest (its smoke), the captain on the drowned ruins' temple floor (his lantern's blue), the ruins' top.
 *   spotted(level, { [beat]: name }) → the level, its beats' `spot` written (a beat it does not hold refused)
 */
export const CERES_SPOTS = f({
  [APPROACH.id]: f({ [APPROACH_BEATS.ambush]: "The goblins' camp" }),
  [REGIONS[0].id]: f({ [RUINS_CAPTAIN]: 'The captain of the ruins', 'c-top': 'The top of the ruins' }),
});
export function spotted(level, spots) {
  if (!spots) return level;
  const sketch = level.glyphs.sketch, beats = sketch.scenario.beats;
  for (const id of Object.keys(spots)) if (!beats.some((b) => b.id === id)) throw new Error(`ceres: no beat '${id}' to spot on ${level.name}`);
  return { ...level, glyphs: { ...level.glyphs, sketch: { ...sketch, scenario: { ...sketch.scenario, beats: beats.map((b) => (spots[b.id] ? { ...b, spot: spots[b.id] } : b)) } } } };
}
/** the blocks a region writes on the island's map, by their letter there, and the band that stands with its captain */
const ISLAND_WRITTEN = f({ [REGIONS[0].id]: f({ C: LAGOONA_RUINS }) });
const ISLAND_CAPTAIN = f({ [REGIONS[0].id]: f({ grunt: 2 }) });
/**
 * THE DEMO'S ROUTE (a region the slice plays, `demo`): from the drowned ruins straight on to the storm reef and its dragon,
 * the lagoon town and the reed flats left on the horizon. Its blocks the region's by their place in `R.blocks`: the
 * harbour village, the shore road, the ruins, the reef (the goal, its dragon the climax, fought in its lair).
 */
export const ISLAND_DEMO = f({ [REGIONS[0].id]: f([0, 1, 2, 6]) });
/** THE STORM REEF'S CAVE (a glyph level's `lair`, gameworld/lair.js): the storm drake's lair reached through a short cave
 * under the reef, three goblins in its hall and a healing draught in the niche off it. */
export const ISLAND_LAIR = f({ [REGIONS[0].id]: f({ run: f({ grunt: 3 }), find: 'healing draught' }) });
export function islandRegionLevel(R, { geocube, demo = false } = {}) {
  if (R.dragon !== undefined && !DRAGONS[R.dragon]) throw new Error(`ceres: ${R.id}'s dragon is one of ${Object.keys(DRAGONS).join(', ')}`);
  const route = demo && ISLAND_DEMO[R.id] ? ISLAND_DEMO[R.id] : ISLAND_BLOCKS;
  const { level } = worldMapLevel({ n: route.length - 2, plains: 0, dense: true, town: 'storybook', names: route.map((j) => R.blocks[j]), opening: false, ...(R.dragon ? { climax: { [dragonKind(R.dragon)]: 1 } } : {}),
    ...(ISLAND_WRITTEN[R.id] ? { written: ISLAND_WRITTEN[R.id] } : {}), ...(ISLAND_CAPTAIN[R.id] ? { captain: ISLAND_CAPTAIN[R.id] } : {}) });
  const cube = regionCube(geocube, R);
  const L = spotted(level, CERES_SPOTS[R.id]);
  return { ...L, ...(ISLAND_LAIR[R.id] ? { glyphs: { ...L.glyphs, lair: structuredClone(ISLAND_LAIR[R.id]) } } : {}), name: R.name, style: { hour: R.hour, ...(cube ? { geocube: cube } : {}) } };
}
/** The folk on the island's maps: each region's town's named people at its block there (D), its village's as they were;
 * a region on the demo's route (`demo`, its ids) has no town, so its town's folk and the errands they give or take are
 * not there. */
export const islandFolk = (folk, demo = []) => {
  const gone = (k) => demo.some((id) => k === `${id}/F`);
  const named = Object.fromEntries(Object.entries(folk.named).filter(([k]) => !gone(k)).map(([k, v]) => [k.replace(/\/F$/, '/D'), v]));
  // (an errand on such a region stands only if everyone it names is in its village)
  const here = (q) => !demo.includes(q.where) || [q.giver, ...(q.steps ?? []).map((x) => x.talk)].every((w) => !w || named[`${q.where}/A`]?.[w]);
  return { ...folk, named, ...(Array.isArray(folk.sidequests) && demo.length ? { sidequests: folk.sidequests.filter(here) } : {}) };
};
export function ceresIsland(world = {}, { slice = CERES_SLICE } = {}) {
  const W = ceresWorld(world), geocube = W.style?.geocube;
  // (the named folk of each region's town, at its block on the island's maps: the town comes before the zone past it,
  // no plains between, so a chain's F is the island's D)
  // (the slice's regions on the demo's route, ISLAND_DEMO)
  const demo = slice ? REGIONS.filter((R) => slice.includes(R.id) && ISLAND_DEMO[R.id]).map((R) => R.id) : [];
  const folk = W.characters?.folk?.named ? islandFolk(W.characters.folk, demo) : null;
  const levels = { ...W.levels, ...Object.fromEntries(REGIONS.map((R) => [R.id, islandRegionLevel(R, { geocube, demo: demo.includes(R.id) })])) };
  const gates = W.megaworld.gates;
  const { links: _k, start: _s, topology: _t, ...kept } = W;
  return stampMegaworld({
    ...kept, levels,
    ...(folk ? { characters: { ...W.characters, folk } } : {}),
    style: { ...(W.style ?? {}), horizon: W.style?.horizon ?? true },
    megaworld: { shape: 'mandala', rings: [[APPROACH.id], [REGIONS[0].id], REGIONS.slice(1, -1).map((R) => R.id), [REGIONS.at(-1).id]], gates, far: { ...CERES_ISLAND.far }, ...(slice ? { slice: [...slice] } : {}) },
    ...(W.brief?.worldMap ? { brief: { ...W.brief, worldMap: { ...W.brief.worldMap, blocks: levels[REGIONS[0].id].glyphs.plan.route.length } } } : {}),
  });
}

// CERES'S LOOK: its land drawn in the seventh generation (era/eras.js gen-7, the form render: its rock, its grass, its
// sky and water as material under the cube's light), its people as the sixth draws them, anime, their light baked into
// them (characters.js `direction.light: 'baked'`), with no ink round them: unlined, the baked anime bodies on the form's
// land read as one soft pastel look; the creator's own era and direction win (`outline: true` inks them)
export const CERES_ERA = 'gen-7';
// CERES'S START SCREEN (game/play-front.js, the light shell's front): an attract screen first, any key or button; then
// the title, Artesia posed large on the hero-pose card (game/front-stage.js: a picture baked at export, so the screen is
// up before any level loads) with the game's name set huge behind her, its tagline, and its menu; New Game plays the
// opening. The creator's own front wins
export const CERES_FRONT = Object.freeze({
  press: 'Press any key',
  tagline: 'Free the bound dragons of Ceres',
  menu: Object.freeze(['continue', 'play', 'levels', 'options', 'credits']),
  credits: Object.freeze({}),
  end: Object.freeze({ text: 'The storm drake is free' }),
  stage: Object.freeze({ composition: 'hero-pose', subjects: Object.freeze(['hero']) }),
});
const eraCube = (G) => (G === undefined || G === null ? G : typeof G === 'string' ? { from: G, era: CERES_ERA } : G.era === undefined ? { ...G, era: CERES_ERA } : G);
export function ceresWorld(world = {}) {
  const geocube = eraCube(seededCube(world));
  const levels = { [APPROACH.id]: ceresApproach({ geocube }), ...Object.fromEntries(REGIONS.map((R, i) => [R.id, regionLevel(R, i, { geocube })])) };
  const gates = Object.fromEntries(REGIONS.slice(1).map((R, i) => { const prev = REGIONS[i]; return [R.id, prev.shard ? { key: prev.shard, keyAt: prev.id } : {}]; }).filter(([, g]) => g.key));
  const { levels: _l, links: _k, start: _s, megaworld: _m, ...kept } = world;
  return stampMegaworld({
    ...kept, ...(geocube !== world.style?.geocube ? { style: { ...world.style, geocube } } : {}), levels,
    // (her arsenal the practice room's: the feel's kit (combos.js ARTESIA_ARSENAL: the sword's cuts and its held spin,
    // the ward, the bow), so every level plays what the room plays; the creator's own arsenal wins)
    arsenal: world.arsenal ?? 'auto',
    // (her ward held back for Ramba: no guard until the old soldier is freed from the goblin chief's lantern and gives it
    // back, `freed-ramba`, so the coast road and the way to the drowned ruins are fought with the sword alone; Amara,
    // freed later in Letzo's ice, brings back her magic; the creator's own loadout wins)
    loadout: world.loadout ?? { held: { guard: RAMBA.joins } },
    // (the cast, the story and its quest, where the world has its people (Rhayu parked, in none): the creator's own win;
    // and the heroine's wardrobe on a hero the run makes, ARTESIA_WARDROBE, never on an adopted row)
    ...(world.characters ? { characters: { ...world.characters, ...(world.characters.hero && world.characters.hero.wardrobe === undefined && !world.characters.hero.ref ? { hero: { ...world.characters.hero, wardrobe: ARTESIA_WARDROBE } } : {}), ...(world.characters.direction ? { direction: { light: 'baked', ...world.characters.direction } } : {}), cast: { casval: CASVAL, olric: OLRIC, ramba: RAMBA, amara: AMARA, ...(world.characters.cast ?? {}) }, folk: world.characters.folk ?? CERES_FOLK }, story: world.story ?? CERES_STORY, quests: world.quests ?? CERES_QUESTS } : {}),
    // (the interface in the world's own look, with no vignette over play: the storybook preset darkens the screen's
    // edges whenever the HUD is up, and in an action game it is always up)
    ui: { ...(world.ui ?? {}), theme: world.ui?.theme ?? { from: 'world', overlay: 'none' } },
    front: world.front ?? structuredClone(CERES_FRONT),
    // (Seimos, on every ridden page: a region's plains)
    mounts: world.mounts ?? [{ coat: CERES.steed.coat, name: CERES.steed.name, call: true }],
    // (the approach first, its way on open: the road into Lagoona)
    megaworld: { shape: 'chain', rings: [[APPROACH.id], ...REGIONS.map((R) => [R.id])], gates },
    // (the world map the readout walks is the first region's: its opening block, its first zone)
    brief: { ...(world.brief ?? {}), ...(world.brief?.worldMap ? { worldMap: { level: REGIONS[0].id, blocks: levels[REGIONS[0].id].glyphs.plan.route.length, opening: levels[REGIONS[0].id].glyphs.plan.route.slice(0, 1), firstZone: levels[REGIONS[0].id].glyphs.zoned[0] } } : {}), ceres: { premise: CERES.premise, regions: [{ id: APPROACH.id, name: 'The coast road', says: APPROACH.says }, ...REGIONS.map((R) => ({ id: R.id, name: R.name, hour: R.hour, says: R.says, ...(R.dragon ? { dragon: R.dragon } : { boss: R.boss }) }))] } },
  });
}
