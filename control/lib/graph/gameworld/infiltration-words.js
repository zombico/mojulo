/**
 * THE INFILTRATION LEVEL'S WORDS — read (infiltration-level.js lays them; its header says each word). Its own module, with
 * no imports, so the world's reader (world.js) reads a level's `infiltration` without the operative's modules.
 *
 *   INFILTRATION                 the numbers: the floor's half, a guard's sight, a patrol's pace, a reach's radius
 *   readInfiltration(v, at?)     → the level's words read (throws, teaching)
 *
 * Pure.
 */
export const INFILTRATION = Object.freeze({ half: 20, cone: 0.6, range: 14, speed: 1.6, reach: 2.5, eye: 0.2 });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const ID = /^[a-z][a-z0-9-]{0,40}$/;
const r2 = (v) => Math.round(v * 100) / 100;
const KEYS = ['ground', 'start', 'heading', 'exit', 'cover', 'guards', 'lying', 'things', 'machines', 'alarm', 'backup', 'tasks', 'sea', 'scenery', 'marks', 'night', 'kit'];
// (how far from the floor's middle a thing seen, not walked, may stand: an island across the water, a mark a scene frames)
const FAR = 3000;
const ALARM_KEYS = ['confirm', 'radio', 'found', 'detected', 'vigilant', 'sweep', 'every'];

/** The level's words (see the header): read, every place inside its floor; throws, teaching. */
// A SHIP MOORED on a level's ground (a site's, a building's): { vehicle, at, heading?, gangway? }, its deck at the floor
// (ship-deck.js), the boat water under it on a calm swell; `from` where its place is said from
function mooredWords(W, at, from, fail) {
  if (W && W.walked !== undefined && W.walked !== false) fail(`${at}.walked is false: a ship seen, never walked (its figure alone, no deck laid on the stage: a scene may take it away whole)`);
  if (!(isObj(W) && Object.keys(W).every((k) => ['vehicle', 'at', 'heading', 'gangway', 'cargo', 'wear', 'walked'].includes(k)) && typeof W.vehicle === 'string'
    && Array.isArray(W.at) && W.at.length === 2 && W.at.every(Number.isFinite) && (W.heading === undefined || Number.isFinite(W.heading)))) fail(`${at} is { vehicle, at: [x, y] ${from}, heading? (radians in its frame, along its y by default), gangway? }: a ship moored with its deck at the floor`);
  // (its CARGO: what it carries on its deck, as a deck level's cover is said, in the ship's own frame (its middle the
  // origin, its bow along +y): { id, at, size: [w, d, h], z?, colour?, piece? }, the same load wherever it lies)
  if (W.cargo !== undefined && !(Array.isArray(W.cargo) && W.cargo.every((c) => isObj(c) && typeof c.id === 'string' && Array.isArray(c.at) && c.at.length === 2 && c.at.every(Number.isFinite)
    && Array.isArray(c.size) && c.size.length === 3 && c.size.every((v) => Number.isFinite(v) && v > 0) && Object.keys(c).every((k) => ['id', 'at', 'size', 'z', 'colour', 'piece'].includes(k)))))
    fail(`${at}.cargo is a list of { id, at: [x, y] on its deck from its middle, size: [w, d, h], z?, colour?, piece? }: what it carries`);
  // (its wear: its paint worked as the shelf's vehicles' is, car-designer/mil-wear.js)
  // (the levels and soils are the wear's own to check, read where the figure is drawn)
  if (W.wear !== undefined && !((typeof W.wear === 'string' && W.wear) || (isObj(W.wear) && typeof W.wear.level === 'string'))) fail(`${at}.wear is a wear level ('pristine' | 'used' | 'battered') or { level, soil? }`);
  // (its gangway: over its port or starboard side, its middle `at` metres along it from its middle, `reach` metres out;
  // or two, one over each side, so the quays either side of it are both reached from its deck)
  const Gw = W.gangway, one = (g) => isObj(g) && Object.keys(g).every((k) => ['side', 'at', 'reach'].includes(k)) && ['port', 'starboard'].includes(g.side) && Number.isFinite(g.at) && Number.isFinite(g.reach) && g.reach > 0.5 && g.reach <= 12;
  if (Gw !== undefined && !(one(Gw) || (Array.isArray(Gw) && Gw.length >= 1 && Gw.length <= 2 && Gw.every(one) && new Set(Gw.map((g) => g.side)).size === Gw.length)))
    fail(`${at}.gangway is { side: 'port' | 'starboard', at (metres along the ship from its middle, + to its bow), reach (metres out from its hull to the quay, 0.5 to 12) }, or a list of two, one over each side`);
}

export function readInfiltration(v, at = 'infiltration') {
  const fail = (m) => { throw new Error(`${at}${m}`); };
  if (!isObj(v)) fail(` is { ${KEYS.join(', ')} }: a stealth level's ground, its operative's start, its way on, its cover, its guards and its tasks`);
  for (const k of Object.keys(v)) if (!KEYS.includes(k)) fail(`.${k} is not part of an infiltration level (${KEYS.join(', ')})`);
  // THE GROUND: a walled square floor (`half`), or a ship's DECK (`deck: { length, beam, rail? }`: its length along y,
  // the bow at +y, its beam across x, a rail round it `rail` metres high)
  if (v.ground !== undefined && !(isObj(v.ground) && Object.keys(v.ground).every((k) => ['half', 'deck', 'ship', 'speed', 'pen', 'yard', 'site', 'building'].includes(k)) && ['half', 'deck', 'ship', 'pen', 'yard', 'site', 'building'].filter((k) => v.ground[k] !== undefined).length <= 1)) fail('.ground is { site: { cube?, hour?, buildings, parked?, tallGrass? } } (a site the geocube builds, infiltration-site.js), { yard: true } (a fenced clifftop compound), { half } (a walled square floor), { deck: { length, beam, rail? } } (a deck of boxes) or { ship, speed? } (a ship of the craft shelf by its word, held still as it makes speed knots) or { pen: { ship? } } (a covered sea pen, a ship moored in it)');
  // (a SHIP by its word, gameworld/ship-deck.js: its deck and its outline read when the level is laid; its places checked
  // there, against its hull)
  let ship = null;
  if (v.ground?.ship !== undefined) {
    if (typeof v.ground.ship !== 'string' || !v.ground.ship) fail('.ground.ship is a vehicle word for a boat of the craft shelf (\'supply ship\')');
    if (v.ground.speed !== undefined && !(Number.isFinite(v.ground.speed) && v.ground.speed >= 0 && v.ground.speed <= 40)) fail('.ground.speed is knots, 0 to 40');
    ship = { word: v.ground.ship, speed: v.ground.speed ?? 10 };
  } else if (v.ground?.speed !== undefined) fail('.ground.speed is a ship\'s: give ground.ship with it');
  // (a SEA PEN, gameworld/sea-pen.js: its quays and its places read when the level is laid)
  let pen = null;
  if (v.ground?.pen !== undefined) {
    const Pn = v.ground.pen === true ? {} : v.ground.pen;
    if (!isObj(Pn) || Object.keys(Pn).some((k) => k !== 'ship') || (Pn.ship !== undefined && (typeof Pn.ship !== 'string' || !Pn.ship))) fail('.ground.pen is true or { ship?: a boat\'s word }: a covered sea pen, the ship moored in it');
    pen = { ship: Pn.ship ?? 'supply ship' };
  }
  // (a CLIFF YARD, gameworld/cliff-yard.js: a fenced compound on a clifftop; its places read when the level is laid)
  let yard = null;
  if (v.ground?.yard !== undefined) {
    if (v.ground.yard !== true && !(isObj(v.ground.yard) && !Object.keys(v.ground.yard).length)) fail('.ground.yard is true: a fenced compound on a clifftop');
    yard = {};
  }
  // (a SITE the geocube builds, gameworld/infiltration-site.js: its words the geocube's own, read by its builder when the
  // level is laid; here only their shape. Its places said from the main building's door, its cover the yard's pieces)
  let site = null;
  if (v.ground?.site !== undefined) {
    const S = v.ground.site, SITE_KEYS = ['cube', 'hour', 'light', 'weather', 'clouds', 'wet', 'ground', 'rocks', 'run', 'at', 'buildings', 'parked', 'tallGrass', 'ship'];
    if (!isObj(S) || Object.keys(S).some((k) => !SITE_KEYS.includes(k))) fail(`.ground.site is { ${SITE_KEYS.join(', ')} }: a site the geocube builds`);
    if (!Array.isArray(S.buildings) || !S.buildings.length || !S.buildings.every((b) => isObj(b) && typeof b.use === 'string')) fail('.ground.site.buildings is a list of { use, … } (a building from its program), the first the main one, its yard the site\'s');
    S.buildings.slice(1).forEach((b, i) => { if (b.at !== undefined && !(Array.isArray(b.at) && b.at.length === 2 && b.at.every(Number.isFinite))) fail(`.ground.site.buildings[${i + 1}].at is [x, y] from the main building's door, or left out (the builder seats it beside the trail)`); });
    for (const k of ['parked', 'tallGrass']) if (S[k] !== undefined && !(Array.isArray(S[k]) && S[k].every((p) => isObj(p) && Array.isArray(p.at)))) fail(`.ground.site.${k} is a list of { at: [x, y], … } from the main building's door`);
    // (a ship moored on it, its deck at the apron's floor: ship-deck.js, the boat water under it on a calm swell)
    if (S.ship !== undefined) mooredWords(S.ship, '.ground.site.ship', 'from the main building\'s door', fail);
    if (Array.isArray(v.cover) && v.cover.length) fail('.cover is a box of our own; on a site the cover is its yard\'s (ground.site.buildings[0].yard: stacks, barriers, towers) and its parked vehicles');
    site = JSON.parse(JSON.stringify(S));
  }
  // (a BUILDING its program builds, gameworld/infiltration-building.js: a use with a hall of its own, its basement, a ship
  // moored in it; its places said from the middle of its hall on its floor, its cover its rooms' stock)
  let building = null;
  if (v.ground?.building !== undefined) {
    const B = v.ground.building, BK = ['shade', 'use', 'seed', 'look', 'scale', 'basement', 'in', 'fight', 'layouts', 'clear', 'shut', 'ship', 'harbor', 'cargoBay', 'parked', 'cage', 'line'];
    if (!isObj(B) || Object.keys(B).some((k) => !BK.includes(k)) || typeof B.use !== 'string') fail(`.ground.building is { ${BK.join(', ')} }: a building its program builds, played in its hall`);
    if (B.shade !== undefined && !(Number.isFinite(B.shade) && B.shade >= 0.02 && B.shade <= 0.6)) fail('.ground.building.shade is 0.02 to 0.6');
    if (B.harbor !== undefined && !(B.harbor === true && B.use === 'sea-pen' && B.ship)) fail('.ground.building.harbor needs a sea-pen with a ship');
    if (B.cargoBay !== undefined && !(B.harbor && typeof B.cargoBay === 'string' && Array.isArray(v.machines) &&
        v.machines.some(m => m?.id === B.cargoBay && m.craft === 'attackSub'))) fail('.ground.building.cargoBay needs a harbor and a submarine machine id');
    if (B.in !== undefined && !['hall', 'building'].includes(B.in)) fail(`.ground.building.in is 'hall' (played in its hall, places from its middle) or 'building' (the whole of it, places from its way in)`);
    if (B.scale !== undefined && !(Number.isFinite(B.scale) && B.scale >= 1 && B.scale <= 2)) fail('.ground.building.scale is 1 to 2 (laid larger for a third-person camera)');
    if (B.line !== undefined && !(B.line === true && B.parked !== undefined && B.cage === undefined)) fail('.ground.building.line is true: its parked vehicles a line down its hall\'s middle, each in its station, the line\'s console at its far end (it needs `parked`, and is not caged)');
    if (B.layouts !== undefined && !isObj(B.layouts)) fail('.ground.building.layouts is the program\'s room layouts (era/room-layouts.js): { <room or role>: <layout> | { layout, …dials } }');
    if (B.cage !== undefined && !(B.cage === true && B.parked !== undefined)) fail('.ground.building.cage is true: its parked vehicles behind a locked mesh cage, a console of screens before it (it needs `parked`)');
    if (B.clear !== undefined && B.clear !== true) fail('.ground.building.clear is true: its hall bare of its stock (a sea pen\'s quays without their freight), its walls, doors and lamps kept');
    if (B.shut !== undefined && !(B.shut === true && B.in !== 'building')) fail('.ground.building.shut is true: its hall walled off from the building, no doorway into its corridor (a level played in its hall alone)');
    if (B.fight !== undefined && !(B.fight === true || isObj(B.fight))) fail('.ground.building.fight is the program\'s fighting-map dials (era/programs.js FIGHT): true, or { cover?, rings?, … }: its halls broken by their own stock');
    if (B.ship !== undefined) mooredWords(B.ship, '.ground.building.ship', 'from the middle of its hall', fail);
    if (Array.isArray(v.cover) && v.cover.length) fail('.cover is a box of our own; in a building the cover is its rooms\' stock (era/stocking.js)');
    building = JSON.parse(JSON.stringify(B));
  }
  let deck = null, hx, hy;
  if (v.ground?.deck !== undefined) {
    const D = v.ground.deck;
    if (!isObj(D) || Object.keys(D).some((k) => !['length', 'beam', 'rail'].includes(k))) fail('.ground.deck is { length, beam, rail? }');
    if (!(Number.isFinite(D.length) && D.length >= 12 && D.length <= 240)) fail('.ground.deck.length is 12 to 240 m');
    if (!(Number.isFinite(D.beam) && D.beam >= 6 && D.beam <= 60)) fail('.ground.deck.beam is 6 to 60 m');
    if (D.rail !== undefined && !(Number.isFinite(D.rail) && D.rail >= 0.4 && D.rail <= 2)) fail('.ground.deck.rail is 0.4 to 2 m');
    deck = { length: r2(D.length), beam: r2(D.beam), rail: D.rail ?? 1.1 };
    hx = deck.beam / 2; hy = deck.length / 2;
  }
  const half = v.ground?.half ?? INFILTRATION.half;
  if (!deck && !ship && !pen && !yard && !site && !building && !(Number.isFinite(half) && half >= 6 && half <= 60)) fail('.ground.half is 6 to 60 m');
  // (a ship's reach is its own, checked when it is laid: here only that a place is within a ship's size)
  if (ship || pen || yard || site || building) { hx = building?.in === 'building' ? 140 : 60; hy = 200; } else if (!deck) { hx = half; hy = half; }
  const place = (p, w) => {
    if (!(Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) fail(`${w} is [x, y] in metres from the floor's middle`);
    if (Math.abs(p[0]) > hx || Math.abs(p[1]) > hy) fail(`${w} is off the ${deck ? 'deck' : 'floor'} (it reaches ${hx} m across and ${hy} m along)`);
    return [r2(p[0]), r2(p[1])];
  };
  // (a place seen, not walked: anywhere within FAR, its height given or the floor's)
  const seen = (p, w) => {
    if (!(Array.isArray(p) && (p.length === 2 || p.length === 3) && p.every(Number.isFinite))) fail(`${w} is [x, y] or [x, y, z] in metres from the floor's middle`);
    if (Math.abs(p[0]) > FAR || Math.abs(p[1]) > FAR || Math.abs(p[2] ?? 0) > FAR) fail(`${w} is within ${FAR} m`);
    return [r2(p[0]), r2(p[1]), r2(p[2] ?? 0)];
  };
  const HEX = /^#[0-9a-fA-F]{6}$/;
  const start = place(v.start, '.start');
  if (v.heading !== undefined && !Number.isFinite(v.heading)) fail('.heading is degrees, 90 up the floor');
  // (no exit: the level is won as its last task is met, a scene's end or a call's: its tasks must say what that is)
  const X = Array.isArray(v.exit) ? { at: v.exit } : v.exit;
  if (X !== undefined && !isObj(X)) fail('.exit is [x, y] or { at, radius?, text?, where? }: the way on');
  // (a task's words are a place's name, said as a location toast, and `where` the line under it: game/objectives.js)
  const whereOf = (t, w) => { if (t.where === undefined) return {}; if (!(typeof t.where === 'string' && t.where.length > 0 && t.where.length <= 60)) fail(`${w}.where is the line under the place's name, up to 60 letters`); return { where: t.where }; };
  if (X === undefined && !(Array.isArray(v.tasks) && v.tasks.length)) fail(' has an exit (the way on) or tasks (the level won as the last is met)');
  const exit = X === undefined ? null : { at: place(X.at, '.exit.at'), radius: X.radius ?? INFILTRATION.reach, text: X.text ?? 'The way on', ...whereOf(X, '.exit') };
  const ids = new Set();
  const named = (id, w) => { if (typeof id !== 'string' || !ID.test(id) || ids.has(id)) fail(`${w}.id is its own short name, lower-case`); ids.add(id); return id; };
  const cover = (v.cover ?? []).map((c, i) => {
    const w = `.cover[${i}]`;
    if (!isObj(c)) fail(`${w} is { id, at, size: [w, d, h], z?, colour?, piece? }`);
    if (!(Array.isArray(c.size) && c.size.length === 3 && c.size.every((s) => Number.isFinite(s) && s > 0 && s <= 30))) fail(`${w}.size is [w, d, h] in metres`);
    // (raised off the floor, `z`: a pipe run a body crawls under, a gantry walked beneath)
    if (c.z !== undefined && !(Number.isFinite(c.z) && c.z >= 0 && c.z <= 10)) fail(`${w}.z is how high its underside stands, 0 to 10 m`);
    if (c.colour !== undefined && !HEX.test(c.colour)) fail(`${w}.colour is #rrggbb`);
    // (what the box stands as: a facility piece, laid in it, stealth-dress.js COVER_PIECES; read where the level is laid)
    if (c.piece !== undefined && (typeof c.piece !== 'string' || !ID.test(c.piece))) fail(`${w}.piece is a piece's name ('container', 'crate', 'drum')`);
    return { id: named(c.id, w), at: place(c.at, `${w}.at`), size: c.size.map(r2), ...(c.z ? { z: r2(c.z) } : {}), ...(c.colour ? { colour: c.colour } : {}), ...(c.piece ? { piece: c.piece } : {}) };
  });
  if (!Array.isArray(v.cover ?? [])) fail('.cover is a list of boxes');
  if (!Array.isArray(v.guards ?? [])) fail('.guards is a list of guards');
  const guards = (v.guards ?? []).map((g, i) => {
    const w = `.guards[${i}]`;
    if (!isObj(g) || !['patrol', 'post'].includes(g.kind)) fail(`${w} is { id, kind: 'patrol', at, to } or { id, kind: 'post', at, facing }`);
    const out = { id: named(g.id, w), kind: g.kind, at: place(g.at, `${w}.at`) };
    if (g.kind === 'patrol') out.to = place(g.to, `${w}.to`); else out.facing = place(g.facing, `${w}.facing`);
    for (const [k, lo, hi] of [['speed', 0.3, 4], ['cone', 0.1, 1.6], ['range', 2, 60], ['z', 0, 30]]) {
      if (g[k] === undefined) continue;
      if (!(Number.isFinite(g[k]) && g[k] >= lo && g[k] <= hi)) fail(`${w}.${k} is ${lo} to ${hi}`);
      out[k] = g[k];
    }
    if (g.look !== undefined) { if (!(isObj(g.look) && Number.isFinite(g.look.secs) && g.look.secs > 0)) fail(`${w}.look is { secs }: a look all the way round at each end`); out.look = { secs: g.look.secs }; }
    // (who of the garrison stands here: a name the level's maker gives a made guard by, its figure the one made under it)
    if (g.wears !== undefined) { if (typeof g.wears !== 'string' || !ID.test(g.wears)) fail(`${w}.wears is a lowercase name of the garrison ('rifleman'): the made guard who stands here`); out.wears = g.wears; }
    return out;
  });
  let alarm = null;
  if (v.alarm !== undefined) {
    // (`reflex`: true or { near?, hold? }, alarm.js: a watcher that sees the intruder up close gives it seconds in slow time
    // to put it down before the alarm; the rest are the garrison's numbers)
    const { reflex, ...nums } = isObj(v.alarm) ? v.alarm : {};
    if (!isObj(v.alarm) || Object.keys(nums).some((k) => !ALARM_KEYS.includes(k) || !Number.isFinite(nums[k]) || nums[k] < 0)) fail(`.alarm is { ${ALARM_KEYS.join(', ')}, reflex? }: the garrison's numbers (seconds, a gain, metres)`);
    if (reflex !== undefined && reflex !== true && !(isObj(reflex) && Object.keys(reflex).every((k) => ['near', 'hold'].includes(k) && Number.isFinite(reflex[k]) && reflex[k] > 0 && reflex[k] <= (k === 'hold' ? 10 : 20)))) fail('.alarm.reflex is true or { near?: metres (to 20), hold?: seconds (to 10) }: a guard that sees the hero this close gives it the seconds, in slow time, to put it down before the alarm');
    alarm = { ...nums, ...(reflex ? { reflex: reflex === true ? {} : { ...reflex } } : {}) };
  }
  let backup = null;
  if (v.backup !== undefined) {
    if (!isObj(v.backup) || !(Number.isInteger(v.backup.count) && v.backup.count >= 1 && v.backup.count <= 6)) fail('.backup is { count: 1 to 6, from: [x, y], wears? }');
    if (v.backup.wears !== undefined && (typeof v.backup.wears !== 'string' || !ID.test(v.backup.wears))) fail('.backup.wears is a lowercase name of the garrison: the made guard the backup are');
    backup = { count: v.backup.count, from: place(v.backup.from, '.backup.from'), ...(v.backup.wears ? { wears: v.backup.wears } : {}) };
  }
  // LYING: bodies down from the start (a room's downed soldiers): each its id, the figure it wears, where it lies and the way
  // its head points (degrees); inert, never found, got up only by a scene (`rise`)
  if (!Array.isArray(v.lying ?? [])) fail('.lying is a list of bodies down from the start: { id, wears?, at, heading? }');
  const lying = (v.lying ?? []).map((b, i) => {
    const w = `.lying[${i}]`;
    if (!isObj(b) || Object.keys(b).some((k) => !['id', 'wears', 'at', 'heading'].includes(k))) fail(`${w} is { id, wears?, at, heading? }: a body down from the start`);
    if (b.heading !== undefined && !Number.isFinite(b.heading)) fail(`${w}.heading is degrees`);
    if (b.wears !== undefined && typeof b.wears !== 'string') fail(`${w}.wears is a made guard's name (the garrison's)`);
    return { id: named(b.id, w), ...(b.wears ? { wears: b.wears } : {}), at: place(b.at, `${w}.at`), heading: r2(b.heading ?? 0) };
  });
  // THINGS: small objects a scene shows and moves (a keycard slid across a floor): a box of a size and a colour, standing
  // `z` over the floor, `hidden` until a scene spawns it
  if (!Array.isArray(v.things ?? [])) fail('.things is a list of small objects a scene moves: { id, at, size, colour, z?, hidden? }');
  const things = (v.things ?? []).map((b, i) => {
    const w = `.things[${i}]`;
    if (!isObj(b) || Object.keys(b).some((k) => !['id', 'at', 'size', 'colour', 'z', 'hidden', 'detail'].includes(k))) fail(`${w} is { id, at, size, colour, z?, hidden? }`);
    if (!(Array.isArray(b.size) && b.size.length === 3 && b.size.every((s) => Number.isFinite(s) && s > 0 && s <= 20))) fail(`${w}.size is [w, d, h] metres, each above 0 and at most 20 (a card, a door's leaf, a lift's platform)`);
    if (!HEX.test(b.colour ?? '')) fail(`${w}.colour is #rrggbb`);
    if (b.z !== undefined && !(Number.isFinite(b.z) && b.z >= -40 && b.z <= 40)) fail(`${w}.z is metres over the floor (under it: below), -40 to 40`);
    if (b.detail !== undefined && !['helmet','keycard','access-pass','sidearm'].includes(b.detail)) fail(w + '.detail is helmet, keycard, access-pass or sidearm');
    return { id: named(b.id, w), at: place(b.at, `${w}.at`), size: b.size.slice(), colour: b.colour, ...(b.detail ? { detail: b.detail } : {}), z: r2(b.z ?? 0), ...(b.hidden ? { hidden: true } : {}) };
  });
  // MACHINES: a shelf's figure, still, a scene moves (a walker raised on its platform, a submarine dived): a mecha frame
  // (`mecha`, an archetype, and its `pose`: a stance's name) or a craft (`craft`, an archetype), standing `z` over the
  // floor (below it: in the basement), its heading in degrees, `hidden` until a scene spawns it; a mecha's `palette` (the
  // shelf's paint, by its id), and `rig: true` its frame rigged as the range rigs it (combat/frames.js: each body on its
  // bone, its walk keyed by its own gait, its tank form and the fold between): a glide that walks it plays its steps, a
  // scene's `form` folds it
  if (!Array.isArray(v.machines ?? [])) fail('.machines is a list of shelf figures a scene moves: { id, mecha | craft, pose?, palette?, rig?, at, z?, heading?, hidden? }');
  const machines = (v.machines ?? []).map((b, i) => {
    const w = `.machines[${i}]`;
    if (!isObj(b) || Object.keys(b).some((k) => !['id', 'mecha', 'craft', 'pose', 'palette', 'rig', 'at', 'z', 'heading', 'hidden'].includes(k))) fail(`${w} is { id, mecha | craft, pose?, palette?, rig?, at, z?, heading?, hidden? }`);
    if ((typeof b.mecha === 'string') === (typeof b.craft === 'string')) fail(`${w} names one shelf figure: mecha (a frame's archetype) or craft (a craft's)`);
    if (b.pose !== undefined && !(typeof b.pose === 'string' && b.mecha)) fail(`${w}.pose is a mecha frame's stance (a name)`);
    if (b.z !== undefined && !(Number.isFinite(b.z) && b.z >= -40 && b.z <= 40)) fail(`${w}.z is metres over the floor (under it: below), -40 to 40`);
    if (b.heading !== undefined && !Number.isFinite(b.heading)) fail(`${w}.heading is degrees`);
    if (b.palette !== undefined && !(typeof b.palette === 'string' && b.palette && b.mecha)) fail(`${w}.palette is a mecha frame's paint (the shelf's palette id)`);
    if (b.rig !== undefined && !(b.rig === true && b.mecha)) fail(`${w}.rig is true: a mecha frame rigged on its bones, its walk and its fold played (a frame of the vehicle library)`);
    return { id: named(b.id, w), ...(b.mecha ? { mecha: b.mecha } : { craft: b.craft }), ...(b.pose ? { pose: b.pose } : {}), ...(b.palette ? { palette: b.palette } : {}), ...(b.rig ? { rig: true } : {}), at: place(b.at, `${w}.at`), z: r2(b.z ?? 0), heading: r2(b.heading ?? 0), ...(b.hidden ? { hidden: true } : {}) };
  });
  if (!Array.isArray(v.tasks ?? [])) fail('.tasks is a list');
  const tasks = (v.tasks ?? []).map((t, i) => {
    const w = `.tasks[${i}]`;
    if (!isObj(t)) fail(`${w} is { reach: [x, y] } | { take: [x, y] } | { act: '<bus event>' }, with text?`);
    const k = ['reach', 'take', 'act'].find((x) => t[x] !== undefined);
    if (!k) fail(`${w} names what is done: reach, take or act`);
    if (t.text !== undefined && !(typeof t.text === 'string' && t.text.length > 0 && t.text.length <= 80)) fail(`${w}.text is words, up to 80 letters`);
    if (k === 'act') { if (typeof t.act !== 'string' || !t.act) fail(`${w}.act is the bus event that meets it (a scene's end: scene-end:<id>)`); return { kind: 'act', on: t.act, text: t.text ?? 'Do what is asked', ...whereOf(t, w) }; }
    return { kind: k, at: place(t[k], `${w}.${k}`), radius: t.radius ?? INFILTRATION.reach, text: t.text ?? (k === 'take' ? 'Take it' : 'Reach it'), ...whereOf(t, w) };
  });
  // THE SEA round a deck (`sea: true | { colour? }`): water to the horizon, its surface under the deck's edge
  let sea = null;
  if (v.sea !== undefined && v.sea !== false) {
    if (!(v.sea === true || (isObj(v.sea) && Object.keys(v.sea).every((k) => k === 'colour') && (v.sea.colour === undefined || HEX.test(v.sea.colour))))) fail('.sea is true or { colour?: #rrggbb }');
    sea = { colour: v.sea.colour ?? '#0b1a24' };
  }
  // SCENERY: things seen and never walked (an island's cliff, a fortress on it, a mast): boxes, each its colour
  if (!Array.isArray(v.scenery ?? [])) fail('.scenery is a list of boxes seen, not walked');
  const scenery = (v.scenery ?? []).map((b, i) => {
    const w = `.scenery[${i}]`;
    if (!isObj(b) || !(Array.isArray(b.size) && b.size.length === 3 && b.size.every((x) => Number.isFinite(x) && x > 0 && x <= 2000))) fail(`${w} is { id, at: [x, y, z?], size: [w, d, h], colour? }`);
    if (b.colour !== undefined && !HEX.test(b.colour)) fail(`${w}.colour is #rrggbb`);
    if (b.lit !== undefined && !HEX.test(b.lit)) fail(`${w}.lit is #rrggbb: a light that shows at night (a window, a lamp)`);
    return { id: named(b.id, w), at: seen(b.at, `${w}.at`), size: b.size.map(r2), colour: b.colour ?? '#2a2e33', ...(b.lit ? { lit: b.lit } : {}) };
  });
  // MARKS: named places a scene frames (playscape/ui/scenes.js shot `on`), on the floor or seen across the water
  if (v.marks !== undefined && !isObj(v.marks)) fail('.marks is { <name>: [x, y] | [x, y, z] }');
  const marks = Object.entries(v.marks ?? {}).map(([id, p]) => { if (!ID.test(id) || ['start', 'exit'].includes(id)) fail(`.marks: '${id}' is a short lower-case name (start and exit are the level's own)`); return { id, at: seen(p, `.marks.${id}`) }; });
  if (v.night !== undefined && typeof v.night !== 'boolean') fail('.night is true: the level played at night');
  // THE KIT the operative carries on this level (arms-kit.js words: a prologue's sleep dart alone, a chapter's pistol), in
  // place of the world's own; none said, the world's
  if (v.kit !== undefined && !(Array.isArray(v.kit) && v.kit.length >= 1 && v.kit.length <= 6 && v.kit.every((k) => typeof k === 'string' && /^[a-z][a-z0-9-]{0,30}$/.test(k)))) fail('.kit is 1 to 6 arms words (the sleep dart: dart; a pistol: handgun)');
  const heading = ((v.heading ?? 90) * Math.PI) / 180;
  return { half, ...(deck ? { deck } : {}), ...(ship ? { ship } : {}), ...(pen ? { pen } : {}), ...(yard ? { yard } : {}), ...(site ? { site } : {}), ...(building ? { building } : {}), start, heading: r2(heading), exit, cover, guards, ...(lying.length ? { lying } : {}), ...(things.length ? { things } : {}), ...(machines.length ? { machines } : {}), alarm, backup, tasks, ...(sea ? { sea } : {}), ...(scenery.length ? { scenery } : {}), ...(marks.length ? { marks } : {}), ...(v.night ? { night: true } : {}), ...(v.kit ? { kit: v.kit.slice() } : {}) };
}

