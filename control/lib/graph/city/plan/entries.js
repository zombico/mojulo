// the city plan's card, generated from the reader's own tables (card.js, grammar.js, laws.js, read.js), so the manual
// and the rails cannot drift apart. Served by get_view_vocab({ id: 'city-plan' }) beside the base's 'city' card.
import { DISTRICT_USES, SITE_USES, LOT_USES, BOARD, FIDELITIES } from './card.js';
import { CITY_GRAMMARS, PLAY_SCALES, TRANSIT_MODES } from './grammar.js';
import { GRAMMAR_SCHEMA, WORLD_GRAMMARS } from './grammars.js';
import { FACADE_FIELDS, MASS_SHAPES } from './facades.js';
import { SIXTH_GEN_LOOK_IDS } from '../../era/sixth-gen.js';
import { GEOCUBE_PRESETS } from '../../era/geocube.js';
import { CITY_LAWS } from './laws.js';
import { CITY_OUTCOMES } from './read.js';
import { LANDMARK_IDS, SACRED } from './landmarks.js';
import { GREEN_KINDS, GREEN_IDS } from './green.js';
import { SEASONS, DECIDUOUS } from './foliage.js';
import { CAR_DEFAULTS } from './traffic.js';
import { SPECIES } from '../../vegetation/species.js';

export function cityPlanCard() {
  const lines = [
    '# City plan: a city planned first, tuned on rails, walked as its massing', '',
    'A city as a plan before a render. The plan is laid on a BOARD of square cells seen from above (columns A… across, rows 1… down: \'C4\', a block \'C4:H9\', a stroke \'A5>P5\'), in layers that each read only the layers before them: the main streets first, then what the districts are for, the ground reserved before anything grows, the street grid cut from what they leave, the lots cut from each block\'s frontage, the transit lines, and the walk. Each layer rolls its own dice (each block its own), so tuning one never rerolls what came before it. Legacy cities (the base\'s own knobs, card city) are frozen: this is where new city work lands.', '',
    'MINT       compose_world { base: "city", seed?, title?, overrides: { plan: { grammar?, play?, board?, spine?, districts?, sites?, transit?, lots?, waive? } } }',
    '           the reply carries the census, every law (holding or its findings) and `next`; the book is /api/sketches/<ref>/bible, the massing walks at /world.',
    'CLOSE      plan.streetSigns: { mode?: generated | numeric, at: [x,y], radius, limit? } or plan.streetDetail: { at: [x,y], radius, limit?, polish? }. Board metres; opt-in; omit or false for stock. Edit the stored plan at /streetSigns or /streetDetail.', '',
    'EDIT       update_sketch on the stored recipe (it is the plan, flat: kind "city"); a lot by hand is lots: { <id>: { use?, storeys? } }, ids on the book\'s Lots sheet.', '',
    `GRAMMAR    how it is laid out and built, in metres. Of Earth, read from the legacy metro city so the two stay one source: ${Object.keys(CITY_GRAMMARS).map((g) => `${g} (${CITY_GRAMMARS[g].label})`).join(', ')}.`,
    `           Not of Earth, written as documents over them: ${Object.entries(WORLD_GRAMMARS).map(([g, x]) => `${g} (${x.label})`).join(', ')}.`,
    `           Your own: grammar: { from: <any of them>, …changes }, objects merge and lists replace; fields: ${Object.keys(GRAMMAR_SCHEMA).join(', ')}. A wrong field or value is refused by name.`,
    `           wear: a facade every lot wears over its skin; shapes: { ${MASS_SHAPES.join(', ')}: weight, minFloors }: the masses a lot may stand as; facade: the legacy flavour's affectations (roof caps, balconies, fire escapes, kit, awnings, signs, blade signs).`,
    `PLAY       ${Object.keys(PLAY_SCALES).join(' | ')}: 'game' (the default) compresses what a walker covers (block pitch ×${PLAY_SCALES.game.pitch}, right-of-way ×${PLAY_SCALES.game.row}, the walk's beat ×${PLAY_SCALES.game.beat}) and never a storey, a door, a car or a person; 'real' keeps real-world lengths for a layout plan or a matte.`,
    `BOARD      { cell (${BOARD.cell[0]}–${BOARD.cell[1]} m; game ${PLAY_SCALES.game.cell}, real ${PLAY_SCALES.real.cell}), cols (${BOARD.cols[0]}–${BOARD.cols[1]}, A–Z), rows (${BOARD.rows[0]}–${BOARD.rows[1]}) }`,
    'SPINE      [{ path: \'A5>P5\', rank?: major | minor, name? }]: the main streets, through cell centres; a straight run fixes the grid, a bend or a diagonal runs over it. Left out, two crossing at the middle.',
    'DISTRICTS  [{ at: \'C4:H9\', use, name? }], the last laid wins; left out, the height field decides (core near the crossing, residential far out):',
    ...Object.entries(DISTRICT_USES).map(([k, v]) => `  - ${k}: ${v.read}`),
    'SITES      [{ at: \'H5\' | \'G4:H5\', use, name?, height? (m, a landmark or civic massing), landmark? | building? | from? }]: reserved before the grid; the streets go round:',
    ...Object.entries(SITE_USES).map(([k, v]) => `  - ${k}: ${v.read}`),
    `LANDMARKS  what stands on a site, inside it, a forecourt round it, at its real size (scaled down to fit when it must, and the landmark-fits law says so):`,
    `  - landmark: '<id>' on a landmark site, one of the library's: ${LANDMARK_IDS.join(', ')}.`,
    `  - building: ${Object.keys(SACRED).join(' | ')} on a civic site, variant? (${Object.entries(SACRED).map(([k, v]) => `${k}: ${v.variants.join('/')}`).join('; ')}).`,
    '  - from: \'<ref>\' on a landmark or civic site: YOUR OWN landmark, an edifice made with mint_solid({ kind: "edifice", masses: [{ id, footprint: { w, d } (ft), floors, facade?, roof? }, …], concourses? }) (card edifice), stood at its true scale, read by ref (edit the edifice, the city follows).',
    `TRANSIT    [{ path: 'A3>P3', mode?, name? }]: along a street's cells; a stop every grammar's transit.stop metres. Modes: ${TRANSIT_MODES.join(', ')} (a maglev rides an elevated guideway on pylons); a grammar names the ones it runs.`,
    `LOTS       { '<lot id>': { use? (${LOT_USES.join(', ')}), storeys?, facade? } }; a facade is the building generator's descriptor: ${Object.keys(FACADE_FIELDS).join(', ')}.`,
    'SEGMENTS   true | { across?: [lo, hi] (metres a side; game [180, 360], real [300, 600]), levels? }: the city cut along its spine and avenues into the pieces it is played in, each pair of neighbours joined by a portal on the most important street crossing their edge. levels: true mints a level per segment beside the city (<ref>-<segment id>, each { kind: "city", city: <ref>, level: { segment } }, reading the city by ref: an edit to the city moves them all) and returns game.create_game: the map, its exits and a progression slice.',
    'ENTER      two ways into a building. walk: its ground storey a lobby, part of the map (a door in a glazed front, a counter, a stair rising out of sight). door: a marked door whose zone changes the scene to a level of its own, a building on the rail (an office for an office or a tower, a store or a restaurant for a shop), linked back by its out door. lots: { <id>: { enter: "walk" | "door", inside?: { kind: office | store | restaurant, card?, storeys?, seed? } } }; segments.enter: { walk, door } each segment picks (default 2 and 1 with levels).',
    'LEVEL      a segment played: its exits (one reach-exit per neighbour, named for it, at its portal), its arrivals from them, a walker at its middle crossing, walls at its edges open only at its portals; a segment with no neighbours goes to its farthest crossing.',
    `CARS       true (the default) | false | { turn?: 0…1 (default ${CAR_DEFAULTS.turn}), heads?: true | false }: the streets driven by signalled traffic. Each junction runs exclusive phases (one axis green, a clearance with every signal red, then the other axis), and its signal heads show them; a car turns at a share of the junctions it passes, only on its near side, on its own green, into room.`,
    `PEOPLE     0…1 (${'0.5'} by default when the streets are driven): people on the walks, most round their block, some round two blocks crossing the street between at its signals, waiting at the kerb until the street they cross is red and their own has green enough left to cross on. For plausibility, not a crowd model.`,
    `GREEN      0…1 | { ${GREEN_IDS.join(', ')} }: trees and shrubs grown after the city is laid, never walked into, each kind 0 (none) to 1 (every site); the grammar's green sets the defaults, the stride, the least walk a tree stands in and the species (trees, conifer, palm: ${Object.keys(SPECIES).filter((k) => ['tree', 'palm', 'conifer'].includes(SPECIES[k].kind)).join(', ')}):`,
    ...Object.entries(GREEN_KINDS).map(([k, v]) => `  - ${k}: ${v}`),
    `SEASON     ${SEASONS.join(' | ')}: spring as grown (a cherry in bloom), summer its blossom gone to leaf, autumn the deciduous crowns turned (${DECIDUOUS.join(', ')}), winter them bare; evergreens keep theirs. A paint leans every leaf toward its cube's foliage.`,
    `FIDELITY   ${FIDELITIES.join(' | ')}: the world in every lot's facade (the default), or the massing alone.`,
    `LOOK       the world-wide look ('${SIXTH_GEN_LOOK_IDS.join("' | '")}', or { id, cell? }): its air and sky, its sun lighting the city (a look with no sun, a moon). Same streets, another place and hour.`,
    `PAINT      { geocube: <${Object.keys(GEOCUBE_PRESETS).join(' | ')} | a cube | { from, … }>, amount? (0–1, 0.5) }: the cube's colours over the ground, water, parks and walks, every skin leant toward its stone, trim and accent; without a look, the cube's own look lights it.`,
    'WAIVE      [\'<law>\' | \'<law>:<subject>\']: a finding accepted; the book shows it waived.', '',
    'LAWS       advisory: a finding never refuses the plan.',
    ...CITY_LAWS.map((l) => `  - ${l.id} (${l.layer}): ${l.want}. ${l.why}.`), '',
    'OUTCOMES   what the reply\'s `next` and the book\'s Open sheet are sorted by:',
    ...CITY_OUTCOMES.map((o) => `  - ${o.name}: ${o.question}`),
  ];
  return {
    id: 'city-plan', name: 'City plan (a city on rails, planned first)', family: 'world', entry: 'compose_world', generated: true,
    summary: 'A city planned on a board of cells before anything renders: main streets, districts, reserved sites, the grid and lots cut from them, transit, and walk laws, in a grammar from Paris to Tokyo, at game or real scale.',
    when: '"plan a city", "city layout", "a city slice", "lay out the streets first", "a walkable city for a game", "GTA-like city", "a city like Paris / Tokyo / New York", "districts and a downtown", "a city plan I can edit", "place a landmark in the city", "the Eiffel Tower in my city", "a church on the square", "my own landmark building in the city", "a tram line through the city", "street trees", "a tree-lined boulevard", "trees in the park", "more greenery in the city", "a city in autumn", "bare trees in winter", "a boulevard with a planted median", "traffic lights", "cars turning at junctions", "a traffic demo", "people walking in the city", "pedestrians crossing at the lights"',
    body: lines.join('\n'),
  };
}

export const cityEntryCards = () => [cityPlanCard()];
