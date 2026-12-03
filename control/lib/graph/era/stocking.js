/**
 * STOCKING — what a military base's rooms hold, as a supply chain stocks them (a base's buildings: programs.js
 * BASE_USES), and a hospital's (HOSPITAL_USES, its own table: HOSPITAL_STOCK). A composed base building's rooms are laid from these tables (compose-dress.js layProps) in place of the
 * register's generic clusters: a bunk room its bunks, footlockers and lockers; an armoury's cage its weapon racks; a
 * magazine its ammunition; a plant's pump room its pumps and fuel. Every other stage is dressed as it was.
 *
 *   STOCK       { <room role>: [[piece, [least, most], where]] }   a room's role is its id without its number
 *               (`bunks-103` → `bunks`); `where` is `wall` (abreast along its walls, backs to them), `centre` (in rows
 *               in its middle) or `rim` (along the edge of an opening in its floor, a walkway kept at the edge and a lane
 *               between each: a sea pen's basin) or `beside` (along the wall the row before it was laid on, past it: a
 *               drawing floor's boards beside its console); how many of each by the room's dice, inside the range, as many
 *               as the room holds clear. A room laid in a figure (room-layouts.js) keeps its `wall` and `beside` rows
 *   GREAT       { <use>: piece }   the great object a use stands at its landmark's focus, in place of its register's
 *   FUEL, AMMO, WEAPONS, EXTINGUISHER   the pieces the laws read
 *   roleOf(id)  → the room's role
 *   stockLaws(plan, items, openings) → [{ id, ok, says }]   the supply chain's laws, advising:
 *     weapons-in-armoury   a weapon rack stands only in an armoury
 *     fuel-apart           no fuel drum within FUEL_GAP metres of ammunition, in any room
 *     extinguisher-by-exit every doorway of a stocked room has an extinguisher within EXIT_REACH metres of it
 *     stocked              every room the tables stock holds something of its stock
 *
 * Pure data and pure reads; no dice here (compose-dress.js rolls a room's counts).
 */

export const STOCK = Object.freeze({
  // the way in of any base building: a guard post of sandbags, cover in front of the door
  lobby: [['sandbags', [1, 2], 'centre']],
  // hangar bay
  'ready-room': [['locker', [4, 8], 'wall'], ['desk', [1, 2], 'centre']],
  shop: [['bench', [1, 2], 'wall'], ['tool-chest', [2, 3], 'wall'], ['rack', [1, 1], 'wall']],
  parts: [['rack', [2, 4], 'wall'], ['crate', [2, 4], 'wall']],
  'flight-ops': [['radio-console', [1, 2], 'wall'], ['desk', [1, 2], 'centre']],
  hangar: [['container', [1, 2], 'wall'], ['barrier', [2, 4], 'centre'], ['drum', [3, 5], 'wall'], ['tool-chest', [2, 3], 'wall']],
  // sea pen: its quays' freight along its walls, barriers on the quays, its fuel; harbour ops its radios
  pen: [['container', [6, 8], 'wall'], ['container', [8, 10], 'rim'], ['crate', [8, 12], 'rim'], ['rack', [3, 5], 'wall'], ['drum', [6, 9], 'wall'], ['barrier', [6, 9], 'centre'], ['cart', [3, 5], 'centre'], ['sandbags', [2, 3], 'centre']],
  'port-ops': [['radio-console', [1, 2], 'wall'], ['desk', [1, 2], 'centre']],
  // test bay: the instruments that read the machine on its floor and the consoles that run it along its walls, the
  // benches and chests that build it, its parts crated; carts and barriers on the floor round the machine
  'test-bay': [['container', [2, 3], 'wall'], ['instrument-rack', [4, 6], 'wall'], ['radio-console', [2, 3], 'wall'], ['bench', [3, 4], 'wall'], ['tool-chest', [3, 4], 'wall'], ['crate', [6, 9], 'wall'], ['rack', [2, 3], 'wall'], ['cart', [3, 5], 'centre'], ['barrier', [4, 6], 'centre']],
  // assembly line: the tools, the parts racked and crated, the instruments along its walls (its floor the line's and its
  // benches' rows: a program's layouts)
  line: [['tool-chest', [4, 6], 'wall'], ['rack', [3, 5], 'wall'], ['instrument-rack', [3, 5], 'wall'], ['crate', [4, 6], 'wall'], ['drum', [2, 4], 'wall']],
  'line-control': [['instrument-rack', [2, 3], 'wall'], ['radio-console', [1, 2], 'wall'], ['desk', [1, 2], 'centre']],
  // drawing floor: its service lift's doors, the console beside them and the design boards beside that along one wall,
  // the drawings filed, the parts racked (its floor the drafting desks: a program's layouts)
  'drawing-floor': [['lift-door', [1, 1], 'wall'], ['test-console', [1, 1], 'beside'], ['design-board', [5, 6], 'beside'], ['filing', [3, 4], 'wall'], ['rack', [2, 3], 'wall']],
  'chief-engineer': [['desk', [1, 1], 'centre'], ['design-board', [1, 1], 'wall'], ['filing', [2, 3], 'wall']],
  'test-control': [['instrument-rack', [2, 3], 'wall'], ['radio-console', [1, 2], 'wall'], ['desk', [1, 2], 'centre']],
  // barracks
  bunks: [['bunk', [2, 4], 'wall'], ['footlocker', [2, 4], 'wall'], ['locker', [2, 4], 'wall']],
  'day-room': [['mess-table', [1, 2], 'centre'], ['locker', [1, 2], 'wall']],
  latrine: [['sink-row', [1, 1], 'wall']],
  laundry: [['washer', [2, 4], 'wall'], ['rack', [1, 1], 'wall']],
  'nco-office': [['desk', [1, 1], 'centre'], ['filing', [2, 3], 'wall']],
  // armoury: the weapons and their rounds, never the fuel
  issue: [['desk', [1, 1], 'wall'], ['weapon-rack', [1, 2], 'wall']],
  cleaning: [['bench', [1, 2], 'wall'], ['tool-chest', [1, 2], 'wall']],
  cage: [['weapon-rack', [3, 6], 'wall']],
  magazine: [['ammo-crate', [3, 6], 'wall'], ['ammo-can', [2, 4], 'wall']],
  vault: [['weapon-rack', [2, 3], 'wall'], ['ammo-crate', [2, 3], 'wall']],
  // comms
  server: [['instrument-rack', [3, 6], 'wall']],
  radio: [['radio-console', [1, 3], 'wall'], ['filing', [1, 1], 'wall']],
  'cable-vault': [['rack', [1, 2], 'wall'], ['crate', [1, 2], 'wall']],
  crypto: [['radio-console', [1, 2], 'wall'], ['filing', [1, 2], 'wall']],
  // command
  briefing: [['desk', [2, 4], 'centre']],
  staff: [['desk', [1, 2], 'centre'], ['filing', [1, 2], 'wall']],
  planning: [['desk', [1, 2], 'centre'], ['filing', [1, 2], 'wall']],
  'ops-centre': [['radio-console', [2, 4], 'wall']],
  // mess
  scullery: [['sink-row', [1, 2], 'wall'], ['rack', [1, 1], 'wall']],
  store: [['rack', [2, 3], 'wall'], ['crate', [2, 4], 'wall']],
  'cold-store': [['rack', [2, 3], 'wall'], ['crate', [1, 3], 'wall']],
  quartermaster: [['desk', [1, 1], 'centre'], ['filing', [2, 3], 'wall'], ['crate', [1, 2], 'wall']],
  dining: [['mess-table', [4, 8], 'centre']],
  // med-bay
  scrub: [['sink-row', [1, 1], 'wall']],
  triage: [['cot', [2, 3], 'wall'], ['cart', [1, 2], 'wall']],
  ward: [['cot', [2, 4], 'wall'], ['locker', [1, 2], 'wall']],
  theatre: [['cot', [1, 1], 'centre'], ['instrument-rack', [1, 2], 'wall'], ['cart', [1, 1], 'wall']],
  pharmacy: [['rack', [2, 3], 'wall'], ['filing', [1, 2], 'wall']],
  // cell-block
  guard: [['desk', [1, 1], 'centre'], ['locker', [1, 2], 'wall']],
  processing: [['desk', [1, 2], 'centre'], ['filing', [1, 1], 'wall']],
  cell: [['cot', [1, 1], 'wall']],
  interview: [['desk', [1, 1], 'centre']],
  isolation: [['cot', [1, 1], 'wall']],
  // plant: the fuel and the machines, never the ammunition
  control: [['radio-console', [1, 2], 'wall'], ['switchgear', [1, 1], 'wall']],
  switchgear: [['switchgear', [2, 3], 'wall']],
  pump: [['pump', [1, 3], 'centre'], ['drum', [2, 3], 'wall']],
  battery: [['switchgear', [2, 4], 'wall']],
  'plant-control': [['radio-console', [2, 3], 'wall'], ['switchgear', [1, 2], 'wall']],
  'generator-hall': [['drum', [3, 5], 'wall'], ['barrier', [1, 2], 'centre'], ['tool-chest', [1, 2], 'wall']],
});
/** A hospital's rooms (programs.js HOSPITAL_USES): its lobby a waiting room, its beds head to the wall, its theatres'
 *  table in the middle; the stores of its basement as a base's. */
export const HOSPITAL_STOCK = Object.freeze({
  lobby: [['chair-row', [2, 4], 'wall'], ['desk', [1, 1], 'centre']],
  // emergency
  triage: [['bed', [1, 2], 'wall'], ['cart', [1, 2], 'wall'], ['desk', [1, 1], 'centre']],
  resus: [['bed', [1, 2], 'wall'], ['instrument-rack', [2, 3], 'wall'], ['cart', [1, 2], 'wall']],
  cubicle: [['bed', [1, 2], 'wall'], ['cart', [1, 1], 'wall']],
  imaging: [['instrument-rack', [1, 2], 'wall'], ['desk', [1, 1], 'wall']],
  observation: [['bed', [3, 5], 'wall'], ['locker', [1, 2], 'wall']],
  'ambulance-bay': [['cart', [2, 3], 'wall'], ['rack', [1, 1], 'wall']],
  // ward block
  sluice: [['sink-row', [1, 1], 'wall'], ['cart', [1, 1], 'wall']],
  'nurses-station': [['desk', [1, 2], 'centre'], ['filing', [1, 2], 'wall'], ['cart', [1, 1], 'wall']],
  ward: [['bed', [2, 4], 'wall'], ['locker', [1, 2], 'wall']],
  dayroom: [['chair-row', [2, 3], 'wall'], ['mess-table', [1, 1], 'centre']],
  'ward-office': [['desk', [1, 1], 'centre'], ['filing', [2, 3], 'wall']],
  // theatres
  scrub: [['sink-row', [1, 2], 'wall']],
  anaesthetic: [['bed', [1, 1], 'wall'], ['instrument-rack', [1, 2], 'wall'], ['cart', [1, 1], 'wall']],
  theatre: [['bed', [1, 1], 'centre'], ['instrument-rack', [2, 3], 'wall'], ['cart', [1, 2], 'wall']],
  recovery: [['bed', [2, 4], 'wall'], ['instrument-rack', [1, 2], 'wall']],
  sterile: [['rack', [2, 3], 'wall'], ['sink-row', [1, 1], 'wall'], ['cart', [1, 2], 'wall']],
  // the basement's stores
  store: STOCK.store,
});
/**
 * A HALL'S COVER (a building designed as a fighting map, programs.js FIGHT `cover`; laid by compose-dress.js layCover):
 * what a tall hall's middle is broken by, from the hall's own stock: `[piece, the STOCK row it is taken from]`, the
 * first its BLOCK (a mass a body stands behind: the piece, in rows back to back where it is thin), the rest its LINES
 * (low cover a body crouches behind, laid end to end). A hall with no row here is left as it is stocked. A new hall is
 * a row; a piece is never one its own rows do not name.
 */
export const HALL_COVER = Object.freeze({
  // a warehouse's shed: its racking and its crates (a store's)
  shed: [['rack', 'store'], ['crate', 'store']],
  // a hangar: its containers, its barriers
  hangar: [['container', 'hangar'], ['barrier', 'hangar']],
  // a sea pen: its quays' containers and barriers
  pen: [['container', 'pen'], ['barrier', 'pen']],
  // a test bay: its parts' containers (walls a body is hidden behind, two cells long, turned by the dice), its barriers
  'test-bay': [['container', 'test-bay'], ['barrier', 'test-bay']],
  // a generator hall: the plant's switchgear, its own barriers
  'generator-hall': [['switchgear', 'switchgear'], ['barrier', 'generator-hall']],
  // a lab's instrument bay: its racks (a server room's)
  instrument: [['instrument-rack', 'server']],
});

/** The great object a base use stands at its landmark's focus, in place of its register's (a hospital's emergency
 *  department its scanner). */
export const GREAT = Object.freeze({ command: 'ops-table', plant: 'generator', emergency: 'scanner' });
export const FUEL = Object.freeze(['drum']);
export const AMMO = Object.freeze(['ammo-crate', 'ammo-can']);
export const WEAPONS = Object.freeze(['weapon-rack']);
export const EXTINGUISHER = 'extinguisher';
const FUEL_GAP = 3, EXIT_REACH = 2.5;

/** A room's role: its id without its number (`bunks-103` → `bunks`, `corridor-1a` → `corridor`). */
export const roleOf = (id) => id.replace(/-\d+[a-z]?$/, '');

/** The supply chain's laws on a base building's laid things. `openings(room)` its doorways' middles ([x, y]). */
export function stockLaws(plan, items, openings) {
  const out = [], by = new Map();
  for (const it of items) { if (!by.has(it.room)) by.set(it.room, []); by.get(it.room).push(it); }
  const dist = (a, b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);
  // weapons only in an armoury
  const racks = plan.use === 'armoury' ? [] : items.filter((it) => WEAPONS.includes(it.kind)).map((it) => it.id);
  out.push({ id: 'weapons-in-armoury', ok: !racks.length, says: racks.length ? `${racks.slice(0, 4).join(', ')}: weapons stand only in an armoury` : 'weapons stand only in an armoury' });
  // fuel apart from ammunition
  const near = [];
  for (const list of by.values()) for (const f of list.filter((it) => FUEL.includes(it.kind))) for (const a of list.filter((it) => AMMO.includes(it.kind))) if (dist(f, a) < FUEL_GAP) near.push(`${f.id} by ${a.id}`);
  out.push({ id: 'fuel-apart', ok: !near.length, says: near.length ? `${near.slice(0, 4).join('; ')}: fuel within ${FUEL_GAP} m of ammunition` : `no fuel within ${FUEL_GAP} m of ammunition` });
  // an extinguisher by every exit of a stocked room (a home keeps none)
  const bare = [];
  for (const [room, list] of plan.stock === 'home' ? [] : by) {
    // (a room is stocked by its stock: a set piece at its focus, a find or a prize, is not stock)
    if (!list.some((it) => !it.set && it.kind !== EXTINGUISHER)) continue;
    const ext = list.filter((it) => it.kind === EXTINGUISHER);
    for (const [k, m] of openings(room).entries()) if (!ext.some((e) => Math.hypot(e.at[0] - m[0], e.at[1] - m[1]) <= EXIT_REACH)) bare.push(`${room} door ${k + 1}`);
  }
  out.push({ id: 'extinguisher-by-exit', ok: !bare.length, says: bare.length ? `${bare.slice(0, 4).join(', ')}${bare.length > 4 ? ` and ${bare.length - 4} more` : ''}: no extinguisher within ${EXIT_REACH} m` : `an extinguisher within ${EXIT_REACH} m of every exit of a stocked room` });
  // every stocked role holds some of its stock
  const T = plan.stock === 'hospital' ? HOSPITAL_STOCK : plan.stock === 'home' ? HOME_STOCK : STOCK;
  const ground = plan.rooms.find((r) => roleOf(r.id) === 'lobby')?.z0 ?? 0, role = (r) => (plan.stock === 'home' ? homeRole(r, ground) : roleOf(r.id));
  const empty = plan.rooms.filter((r) => T[role(r)] && !(plan.bare && plan.bare.includes(roleOf(r.id))) && !(by.get(r.id) ?? []).some((it) => T[role(r)].some(([k]) => k === it.kind))).map((r) => r.id);
  out.push({ id: 'stocked', ok: !empty.length, says: empty.length ? `${empty.slice(0, 6).join(', ')}${empty.length > 6 ? ` and ${empty.length - 6} more` : ''}: none of its stock fits` : 'every room holds its stock' });
  return out;
}

/**
 * A HOME'S STOCK (programs.js `house`, a mover's: every piece of it a thing to carry out, worlds/controllable/heave.js), by
 * the room's part in a home, `homeRole`: the ground storey's rooms as they are named (its kitchen, its dining room, its
 * living room), every room upstairs a bedroom (the main bedroom its own), the basement's its storage, the stair hall a few
 * boxes left by it. The hall at the door holds nothing: it is where what is carried out is loaded.
 */
export const HOME_STOCK = Object.freeze({
  // (the kitchen and the dining room one kitchen-diner: which of the two bays a house's seed names, it keeps its fridge)
  kitchen: [['fridge', [1, 1], 'wall'], ['dining-table', [1, 1], 'centre'], ['moving-box', [1, 3], 'wall']],
  dining: [['fridge', [1, 1], 'wall'], ['dining-table', [1, 1], 'centre'], ['bookcase', [0, 1], 'wall'], ['moving-box', [1, 2], 'wall']],
  living: [['sofa', [1, 1], 'wall'], ['armchair', [1, 2], 'wall'], ['coffee-table', [1, 1], 'centre'], ['bookcase', [1, 1], 'wall'], ['media-console', [0, 1], 'wall']],
  bedroom: [['bed', [1, 1], 'wall'], ['wardrobe', [1, 1], 'wall'], ['nightstand', [1, 2], 'wall'], ['dresser', [0, 1], 'wall']],
  master: [['bed', [1, 1], 'wall'], ['wardrobe', [1, 1], 'wall'], ['dresser', [1, 1], 'wall'], ['nightstand', [2, 2], 'wall']],
  bathroom: [['moving-box', [1, 2], 'wall']],
  store: [['moving-box', [3, 6], 'wall'], ['bookcase', [0, 1], 'wall'], ['crate', [1, 2], 'wall']],
  core: [['moving-box', [0, 2], 'wall']],
});
/** A home's room's part (HOME_STOCK's key): `ground` the floor height (m) of the storey its way in is on. */
export function homeRole(room, ground) {
  const role = roleOf(room.id);
  if (role === 'lobby' || role.startsWith('corridor')) return null;
  if (role === 'core' || role === 'concourse' || role === 'master') return role === 'concourse' ? 'core' : role;
  const z = room.z0 ?? ground;
  if (z < ground - 1) return 'store';
  if (z > ground + 1) return 'bedroom';
  return role;
}

/**
 * A TOWN'S BUILDINGS' STOCK (the vernacular register, gameworld town interiors): what a pre-modern shop, hall, tavern,
 * house and workshop hold, by its room's role (programs.js: a shop's shopfloor, backroom, store and office; a hall's
 * porch, hall, dais and vestry; a tavern's taproom, kitchen, snug, cellar and store; a house's hall, kitchen, hearth,
 * chamber and pantry; a workshop's workfloor, bench and store), laid as a base building's is (compose-dress.js layProps);
 * TOWN_GREAT the great object a use stands at its landmark's focus.
 */
export const TOWN_STOCK = Object.freeze({
  shopfloor: [['counter', [1, 1], 'centre'], ['shelves', [2, 3], 'wall'], ['barrel', [1, 2], 'wall'], ['sack', [1, 3], 'wall']],
  backroom: [['shelves', [1, 2], 'wall'], ['crate', [2, 3], 'wall'], ['barrel', [1, 2], 'wall']],
  store: [['shelves', [1, 2], 'wall'], ['sack', [2, 4], 'wall'], ['barrel', [2, 3], 'wall'], ['crate', [1, 2], 'wall']],
  office: [['table', [1, 1], 'centre'], ['chest', [1, 1], 'wall'], ['shelves', [1, 1], 'wall']],
  porch: [['settle', [1, 2], 'wall']],
  hall: [['long-table', [1, 2], 'centre'], ['settle', [1, 2], 'wall'], ['hearth', [0, 1], 'wall']],
  dais: [['high-seat', [1, 1], 'centre'], ['chest', [0, 1], 'wall']],
  vestry: [['chest', [1, 2], 'wall'], ['shelves', [1, 1], 'wall']],
  taproom: [['counter', [1, 1], 'wall'], ['table', [2, 3], 'centre'], ['barrel', [2, 3], 'wall'], ['settle', [1, 2], 'wall']],
  snug: [['table', [1, 1], 'centre'], ['settle', [1, 2], 'wall']],
  kitchen: [['hearth', [1, 1], 'wall'], ['table', [1, 1], 'centre'], ['barrel', [1, 2], 'wall'], ['shelves', [0, 1], 'wall']],
  cellar: [['barrel', [3, 5], 'wall'], ['crate', [1, 2], 'wall']],
  pantry: [['shelves', [1, 2], 'wall'], ['sack', [1, 2], 'wall'], ['barrel', [1, 1], 'wall']],
  hearth: [['hearth', [1, 1], 'wall'], ['table', [1, 1], 'centre'], ['settle', [1, 1], 'wall']],
  chamber: [['bed', [1, 2], 'wall'], ['chest', [1, 1], 'wall']],
  workfloor: [['workbench', [1, 2], 'wall'], ['barrel', [1, 2], 'wall'], ['crate', [1, 2], 'wall']],
  bench: [['workbench', [1, 1], 'wall'], ['shelves', [0, 1], 'wall']],
});
export const TOWN_GREAT = Object.freeze({ hall: 'long-table', tavern: 'hearth', dwelling: 'hearth' });

