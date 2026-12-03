// Parked vehicles: registry words read and refused with what they need; laid side by side in a room, noses to its +x,
// as many as it holds; lowered by the world into static loft figures and boxes over their footprints added to the
// level's colliders; a base building's `parked` laid in its hangar, painted as its foes' faction dresses or its
// setting's camo; absent, nothing. A craft parked: a helicopter on its gear, a helipad under it when asked, its box its
// body's and not its rotor's disc, folded in a hangar. One case per procedure, the vehicles chosen in code from the
// registry.
import { describe, it, expect } from 'vitest';
import { readParked, parkIn, withParked, paintOfDress, readBuildingParked, parkable, BASE_PARKED, PARKED_MAX, CRAWL_LEAST } from './parked.js';
import { composeLive } from '../worlds/controllable/compose.js';
import { VEHICLES, rowOfHandle } from './roster.js';
import { VEHICLES as PHYSICS, wheelLayout } from '../roads/vehicles.js';
import { MILITARY_CLASSES } from '../car-designer/road-military.js';
import { UNBUILT } from '../car-designer/sheet.js';
import { CAMO } from '../car-designer/livery-cut.js';
import { GRUNT_STYLES } from '../cosmos/packs/comic-hero/grunts.js';
import { readGameworld, MEADOWMARK } from '../gameworld/index.js';
import { gameStages, stageLevelOrder } from '../gameworld/levels.js';
import { resolveWorldScene } from '../worlds/world-scene.js';
import { FOE_CLASSES } from '../foes/index.js';
import { MOVES } from '../foes/vocab.js';
import { CRAFT_ARCHETYPES, CRAFT_ODM, craftFootprint } from '../craft-shelf/index.js';
import { HELI_LOOKS } from '../craft-shelf/heli-looks.js';
import { CYCLE_ARCHETYPES } from '../cycle-shelf/cycle-archetypes.js';
import { CYCLE_ODM } from '../cycle-shelf/cycle-odm.js';
import { LOOK_IDS } from '../cycle-shelf/cycle-looks.js';
import { CON_ARCHETYPES } from '../construction-shelf/con-archetypes.js';
import { conFootprint } from '../construction-shelf/con-figure.js';
import { MECHA_PALETTES } from '../mecha-shelf/index.js';
import { mechaFootprint } from '../mecha-shelf/mecha-figure.js';

// (the field's bodies the sheet builds: one still waiting for its parts cannot park)
const FIELD = Object.keys(MILITARY_CLASSES).filter((k) => !UNBUILT[k]).map((k) => rowOfHandle('physics', k));
const ROAD = rowOfHandle('physics', 'pickup');
const room = { x: 10, y: 0, w: 24, d: 30, z: 0 };

describe('a machine ridden astride, parked', () => {
  // (rows chosen in code: one that stands on a stand, one whose machine has none or cannot stand parked)
  // (two in line stand on a stand, three wheels or four on their own)
  const ids = Object.keys(VEHICLES), inline = (id) => wheelLayout(PHYSICS[VEHICLES[id].handles.physics]) === 'inline';
  const stands = (id) => !inline(id) || CYCLE_ARCHETYPES[VEHICLES[id].handles.cycle].layout.some((e) => CYCLE_ODM[e.sku].kind === 'cycle-stand');
  const standing = ids.find((id) => VEHICLES[id].handles.cycle && inline(id) && VEHICLES[id].uses.includes('parked') && stands(id));
  const held = ids.find((id) => VEHICLES[id].handles.cycle && !(VEHICLES[id].uses.includes('parked') && stands(id)));
  const wheeled = ids.find((id) => VEHICLES[id].handles.cycle && !inline(id) && VEHICLES[id].uses.includes('parked'));
  const look = LOOK_IDS.find((k) => k !== 'stock');
  it('stands on its stand as its cycle shelf machine, a look dressing it', () => {
    const p = readParked([{ vehicle: standing, at: [1, 2, 0], look }])[0];
    expect(p).toMatchObject({ vehicle: standing, cycle: VEHICLES[standing].handles.cycle, look });
    const { manifest, colliders } = withParked({ parked: [{ vehicle: standing, at: [1, 2, 0], look }] });
    expect(manifest.figures['parked-0']).toEqual({ cycle: { archetype: VEHICLES[standing].handles.cycle, look } });
    expect(colliders[0].max[2]).toBeCloseTo(PHYSICS[VEHICLES[standing].handles.physics].H, 6);
  });
  it('three wheels or four stand on their own, with no stand', () => {
    expect(parkable(wheeled)).toMatchObject({ vehicle: wheeled, cycle: VEHICLES[wheeled].handles.cycle });
  });
  it('refuses a machine that cannot stand parked, and a look on a car', () => {
    expect(() => parkable(held)).toThrow(/stand/);
    expect(() => readParked([{ vehicle: ROAD, at: [0, 0, 0], look }])).toThrow(/dressed by its own build/);
  });
  it('in a world: its figure compiled on its stand, a bone at each wheel', async () => {
    const floor = { corners: [[-20, -20, 0], [20, -20, 0], [20, 20, 0], [-20, 20, 0]], fill: '#777777' };
    const base = { kind: 'controllable', faces: [floor], entities: [{ id: 'cam', rule: { type: 'glide' }, body: { type: 'none' } }] };
    const { payload } = await resolveWorldScene({ ref: 'parked-cycle', title: 'p', manifest: { ...base, parked: [{ vehicle: standing, at: [0, 0, 0] }] } });
    const fig = payload.figures['parked-0'];
    expect(fig.bones.map((b) => b.id).sort()).toEqual(['root', 'wheelF', 'wheelR']);
    expect(fig.cycle.lean).toBeLessThan(0);
    expect(payload.colliders).toHaveLength(1);
  }, 60000);
});

describe('a parked vehicle read', () => {
  it('takes a registry word with a realistic body that stands parked, and refuses one without', () => {
    expect(readParked([{ vehicle: VEHICLES[FIELD[0]].aliases[0], at: [0, 0, 0] }])[0]).toMatchObject({ vehicle: FIELD[0], heading: 0, seed: 1 });
    expect(() => readParked([{ vehicle: 'a flying carpet of words', at: [0, 0, 0] }])).toThrow(/no vehicle/);
    const concept = Object.keys(VEHICLES).find((id) => VEHICLES[id].uses.includes('parked') && !VEHICLES[id].handles.physics && !VEHICLES[id].handles.craft && !VEHICLES[id].handles.car);
    expect(() => parkable(concept)).toThrow(/no realistic body/);
    expect(() => readParked([])).toThrow(new RegExp(`1 to ${PARKED_MAX}`));
    expect(() => readParked([{ vehicle: FIELD[0], at: [0, 0] }])).toThrow(/\[x, y, z\]/);
  });
  it('a livery and a wear only on a field vehicle, and only words the field reads', () => {
    expect(() => readParked([{ vehicle: ROAD, at: [0, 0, 0], livery: 'woodland' }])).toThrow(/its own build/);
    expect(() => readParked([{ vehicle: FIELD[0], at: [0, 0, 0], livery: 'paisley' }])).toThrow(/livery/);
    expect(() => readParked([{ vehicle: FIELD[0], at: [0, 0, 0], wear: 'shiny' }])).toThrow();
  });
});

describe('parked in a room', () => {
  it('side by side across it, noses to its +x, inside it, as many as it holds', () => {
    // (a room as deep as the field's bodies side by side and the gaps between them: the field grows a class at a time; a
    // centimetre spare, so the sum's last bit of rounding does not leave the last one out)
    // (and as long as the longest of them and its gaps: a semi and its trailer outrun the room the others share)
    const deep = { ...room, w: Math.max(room.w, ...FIELD.map((id) => PHYSICS[parkable(id).class].L + 3.2 + 0.01)), d: FIELD.reduce((t, id) => t + PHYSICS[parkable(id).class].W + 1.6, 1.6) + 0.01 };
    const P = parkIn(deep, FIELD, { seed: 4, livery: 'desert' });
    expect(P).toHaveLength(FIELD.length);
    for (const p of P) {
      const v = PHYSICS[readParked([p])[0].class];
      expect(p.heading).toBe(0);
      expect(p.at[0] - v.L / 2).toBeGreaterThanOrEqual(room.x);
      expect(p.at[0] + v.L / 2).toBeLessThanOrEqual(room.x + deep.w);
      expect(p.livery).toBe('desert');
    }
    const ys = P.map((p) => p.at[1]);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(parkIn({ ...room, d: 6 }, FIELD).length).toBeLessThan(FIELD.length);
    // (a road car takes no livery: its paint is its build's)
    expect(parkIn(room, [ROAD], { livery: 'desert' })[0].livery).toBeUndefined();
  });

  it('parks a walker by its frame\'s envelope at its stance, inside the room, or leaves it out where it does not fit', () => {
    const v = mechaFootprint({ archetype: parkable('all-terrain walker').mecha });
    const [p] = parkIn({ x: 0, y: 0, w: v.L + 4, d: v.W + 4, z: 2 }, ['all-terrain walker']);
    expect(p).toMatchObject({ vehicle: 'all-terrain-walker', heading: 0 });
    expect(p.at).toEqual([(v.L + 4) / 2, 1.6 + v.W / 2, 2]);
    expect(parkIn({ x: 0, y: 0, w: v.L, d: v.W, z: 0 }, ['all-terrain walker'])).toEqual([]);
  });
});

describe('lowered by the world', () => {
  const at = [5, 2, 0];
  it('a static loft figure and a box over its footprint, turned with it', () => {
    const cls = readParked([{ vehicle: FIELD[0], at }])[0].class, v = PHYSICS[cls];
    const along = withParked({ parked: [{ vehicle: FIELD[0], at, livery: 'winter' }] }), across = withParked({ parked: [{ vehicle: FIELD[0], at, heading: Math.PI / 2 }] });
    expect(along.manifest.parked).toBeUndefined();
    expect(along.manifest.figures['parked-0'].loft).toMatchObject({ class: cls, light: 'form', livery: 'winter' });
    expect(along.manifest.entities[0]).toMatchObject({ rule: { type: 'static' }, body: { type: 'figure-rig', figure: 'parked-0' }, transform: { pos: at } });
    const span = (c, k) => c.max[k] - c.min[k];
    expect(span(along.colliders[0], 0)).toBeCloseTo(v.L, 3);
    expect(span(along.colliders[0], 1)).toBeCloseTo(v.W, 3);
    expect(span(across.colliders[0], 0)).toBeCloseTo(v.W, 3);
    expect(span(along.colliders[0], 2)).toBeCloseTo(v.H, 3);
  });
  it('in a world: its figure compiled, its box beside the level\'s own colliders; absent, nothing', async () => {
    const floor = { corners: [[-20, -20, 0], [20, -20, 0], [20, 20, 0], [-20, 20, 0]], fill: '#777777' };
    const own = [{ min: [-20, -20, 0], max: [-19, 20, 3] }];
    const base = { kind: 'controllable', faces: [floor], entities: [{ id: 'cam', rule: { type: 'glide' }, body: { type: 'none' } }], colliders: own };
    const { payload } = await resolveWorldScene({ ref: 'parked-test', title: 'p', manifest: { ...base, parked: [{ vehicle: FIELD[0], at }] } });
    expect(payload.entities.map((e) => e.id)).toContain('parked-0');
    expect(payload.figures['parked-0'].bones.some((b) => b.id.startsWith('wheel'))).toBe(true);
    expect(payload.colliders).toHaveLength(2);
    expect(payload.colliders[0]).toEqual(own[0]);
    const { payload: plain } = await resolveWorldScene({ ref: 'parked-test', title: 'p', manifest: base });
    expect(plain.figures?.['parked-0']).toBeUndefined();
    expect(plain.colliders).toEqual(own);
  }, 60000);
});

describe('a base parks its vehicles', () => {
  const colourways = Object.entries(GRUNT_STYLES).flatMap(([faction, S]) => Object.keys(S.colourways ?? {}).map((colourway) => ({ faction, colourway })));
  it('a faction paints them: a camo it names, else its own colour flat; nothing without one', () => {
    const camo = colourways.find((d) => CAMO[d.colourway]), flat = colourways.find((d) => !CAMO[d.colourway] && GRUNT_STYLES[d.faction].colourways[d.colourway].palette?.Top);
    expect(paintOfDress(camo)).toBe(camo.colourway);
    expect(paintOfDress(flat)).toEqual({ pattern: 'mono', colours: [GRUNT_STYLES[flat.faction].colourways[flat.colourway].palette.Top.toLowerCase()] });
    expect(paintOfDress(null)).toBeNull();
  });
  it('its word: true a truck and a carrier, a list, or its words; refused when it names what cannot park', () => {
    expect(readBuildingParked(true).vehicles).toEqual([...BASE_PARKED]);
    expect(readBuildingParked({ vehicles: [FIELD[0]], wear: 'battered' })).toMatchObject({ vehicles: [FIELD[0]], wear: 'battered' });
    expect(() => readBuildingParked('yes')).toThrow(/true/);
    expect(() => readBuildingParked({ cars: [] })).toThrow(/not one of its words/);
  });
  const hangar = (parked, more = {}) => ({ ...MEADOWMARK, ...more, levels: { ...MEADOWMARK.levels, base: { name: 'The hangar', building: { use: 'hangar-bay', seed: 2, ...(parked !== undefined ? { parked } : {}) } } } });
  const order = (W) => stageLevelOrder(readGameworld(W), gameStages(W).find((s) => s.level === 'base'), { ref: 'lv_base' }).args.manifest;
  it('in its hangar, in its setting\'s camo; refused by the world when a word cannot park; absent, the level as it was', () => {
    const M = order(hangar(true));
    expect(M.parked.map((p) => p.vehicle)).toEqual([...BASE_PARKED]);
    expect(M.parked.every((p) => typeof p.livery === 'string' && CAMO[p.livery])).toBe(true);
    expect(order(hangar(undefined)).parked).toBeUndefined();
    expect(() => readGameworld(hangar(['a flying carpet of words']))).toThrow(/no vehicle/);
  });
  it('painted as its foes\' faction dresses, over its setting', () => {
    const SOLO = Object.values(FOE_CLASSES).find((c) => !MOVES[c.move].group);
    const dress = colourways.find((d) => CAMO[d.colourway] && d.colourway !== order(hangar(true)).parked[0].livery);
    const M = order(hangar(true, { foes: { a: { class: SOLO.id, skin: { people: 'human', dress } } } }));
    expect(M.parked.every((p) => p.livery === dress.colourway)).toBe(true);
  });
  it('parks the tracked too: a tank and a carrier named in its list, beside the wheeled', () => {
    const tracked = Object.keys(MILITARY_CLASSES).filter((k) => PHYSICS[k].running === 'track' && !UNBUILT[k]).map((k) => rowOfHandle('physics', k));
    expect(tracked.length).toBeGreaterThan(0);
    const M = order(hangar([...tracked, FIELD[0]]));
    expect(M.parked.map((p) => p.vehicle)).toEqual([...tracked, FIELD[0]]);
    const lowered = withParked({ parked: M.parked });
    expect(Object.values(lowered.manifest.figures).map((f) => f.loft.class)).toEqual(expect.arrayContaining(tracked.map((id) => readParked([{ vehicle: id, at: [0, 0, 0] }])[0].class)));
  });
});

describe('a craft parked: a helicopter on its gear', () => {
  // (the registry's helicopters: rows whose craft carries a main rotor and stands parked)
  const HELI = Object.keys(VEHICLES).filter((id) => VEHICLES[id].uses.includes('parked') && [].concat(VEHICLES[id].handles.craft ?? []).some((k) => CRAFT_ARCHETYPES[k]?.layout.some((e) => CRAFT_ODM[e.sku]?.kind === 'heli-rotor')));
  const ONE = HELI.find((id) => VEHICLES[id].label === 'helicopter') ?? HELI[0];
  const at = [3, 4, 0];
  it('the word helicopter is a live craft that stands parked; a helicopter takes its look, the air\'s livery, a fold and a pad', () => {
    expect(HELI.length).toBeGreaterThan(1);
    const [p] = readParked([{ vehicle: 'helicopter', at, look: Object.keys(HELI_LOOKS)[0], livery: 'wraparound', wear: 'used', fold: 1, pad: true }]);
    expect(p).toMatchObject({ vehicle: ONE, craft: [].concat(VEHICLES[ONE].handles.craft)[0], fold: 1, pad: true });
    expect(() => readParked([{ vehicle: ONE, at, look: 'consumer' }])).toThrow(/helicopter look/);
    expect(() => readParked([{ vehicle: ONE, at, fold: 2 }])).toThrow(/fold/);
    expect(() => readParked([{ vehicle: ONE, at, pad: { size: 99 } }])).toThrow(/pad/);
    expect(() => readParked([{ vehicle: FIELD[0], at, pad: true }])).toThrow(/no craft/);
  });
  it('its figure a craft\'s; its box its body\'s, under its rotor\'s disc, turned with its heading', () => {
    const along = withParked({ parked: [{ vehicle: ONE, at }] }), across = withParked({ parked: [{ vehicle: ONE, at, heading: Math.PI / 2 }] });
    const k = [].concat(VEHICLES[ONE].handles.craft)[0], body = craftFootprint(k, { rotors: false }), all = craftFootprint(k);
    expect(along.manifest.figures['parked-0'].craft).toMatchObject({ archetype: k });
    const span = (c, i) => c.max[i] - c.min[i];
    // (nose along +x: its length along x, its width along y)
    expect(span(along.colliders[0], 0)).toBeCloseTo(body.max[1] - body.min[1], 2);
    expect(span(along.colliders[0], 1)).toBeCloseTo(body.max[0] - body.min[0], 2);
    expect(span(across.colliders[0], 1)).toBeCloseTo(body.max[1] - body.min[1], 2);
    expect(body.max[0] - body.min[0]).toBeLessThan((all.max[0] - all.min[0]) * 0.5);
  });
  it('in a world: its figure compiled with its helipad, its box beside the level\'s colliders', async () => {
    const floor = { corners: [[-30, -30, 0], [30, -30, 0], [30, 30, 0], [-30, 30, 0]], fill: '#777777' };
    const base = { kind: 'controllable', faces: [floor], entities: [{ id: 'cam', rule: { type: 'glide' }, body: { type: 'none' } }], colliders: [] };
    const { payload } = await resolveWorldScene({ ref: 'parked-heli', title: 'h', manifest: { ...base, parked: [{ vehicle: ONE, at, pad: true }] } });
    const F = payload.figures['parked-0'];
    expect(F.bones.map((b) => b.id)).toEqual(expect.arrayContaining(['hull', 'pad']));
    expect(F.pad).toBe(true);
    expect(payload.colliders).toHaveLength(1);
  }, 120000);
  it('a base parks helicopters in its hangar, their blades folded, in the air\'s nearest camo; as many as it holds', () => {
    const big = { x: 0, y: 0, w: 30, d: 30, z: 0 };
    const out = parkIn(big, [ONE, FIELD[0]], { livery: 'woodland', wear: 'used' });
    expect(out[0]).toMatchObject({ vehicle: ONE, fold: 1, heading: 0, wear: 'used' });
    expect(out[0].livery).not.toBe('woodland');
    expect(out[1].livery).toBe('woodland');
    const F = craftFootprint([].concat(VEHICLES[ONE].handles.craft)[0], { fold: 1 });
    expect(parkIn({ x: 0, y: 0, w: F.max[1] - F.min[1], d: 30, z: 0 }, [ONE])).toEqual([]);
  });
});

describe('a site machine, parked', () => {
  // (rows chosen in code: a machine with a pose that sets its feet down wider, a crane's outriggers out; one built in
  // sections, a tower crane, which has no class to drive)
  const ids = Object.keys(VEHICLES), site = (id) => VEHICLES[id].handles.construction;
  const rigged = ids.find((id) => site(id) && Object.values(CON_ARCHETYPES[site(id)].joints).some((j) => j.axis?.[0] === 1 && j.kind === 'slide'));
  const pose = Object.keys(CON_ARCHETYPES[site(rigged)].poses).find((p) => Object.values(CON_ARCHETYPES[site(rigged)].poses[p]).includes('ground'));
  const tower = ids.find((id) => site(id) && CON_ARCHETYPES[site(id)].sections);
  it('stands as its construction shelf machine, posed by its word, its box over what it stands on', () => {
    expect(readParked([{ vehicle: rigged, at: [0, 0, 0], pose }])[0]).toMatchObject({ vehicle: rigged, construction: site(rigged), pose });
    const { manifest, colliders } = withParked({ parked: [{ vehicle: rigged, at: [0, 0, 0] }, { vehicle: rigged, at: [30, 0, 0], pose }] });
    expect(manifest.figures['parked-1']).toEqual({ construction: { archetype: site(rigged), pose } });
    // (its outriggers out: wider on the ground than stowed)
    const width = (c) => c.max[1] - c.min[1];
    expect(width(colliders[1])).toBeGreaterThan(width(colliders[0]) + 2);
    expect(width(colliders[1])).toBeCloseTo(conFootprint({ archetype: site(rigged), pose }).W, 3);
  });
  it('stands a tower crane on its base at the height it is built to, and refuses a site\'s words on a car', () => {
    const p = readParked([{ vehicle: tower, at: [0, 0, 0], height: 25 }])[0];
    expect(p).toMatchObject({ construction: site(tower), height: 25, class: null });
    const { colliders } = withParked({ parked: [{ vehicle: tower, at: [0, 0, 0], height: 25 }] });
    expect(colliders[0].max[2]).toBeLessThan(conFootprint({ archetype: site(tower) }).H);
    expect(() => readParked([{ vehicle: ROAD, at: [0, 0, 0], pose: 'rigged' }])).toThrow(/a pose is a site machine's/);
    expect(() => readParked([{ vehicle: rigged, at: [0, 0, 0], pose: 'cartwheel' }])).toThrow(/is one of/);
  });
  it('in a world: its figure compiled at its pose, solid where it stands', async () => {
    const floor = { corners: [[-30, -30, 0], [30, -30, 0], [30, 30, 0], [-30, 30, 0]], fill: '#777777' };
    const base = { kind: 'controllable', faces: [floor], entities: [{ id: 'cam', rule: { type: 'glide' }, body: { type: 'none' } }] };
    const { payload } = await resolveWorldScene({ ref: 'parked-site', title: 'p', manifest: { ...base, parked: [{ vehicle: rigged, at: [0, 0, 0], pose }] } });
    expect(payload.figures['parked-0'].construction).toMatchObject({ archetype: site(rigged), pose });
    expect(payload.colliders).toHaveLength(1);
  }, 60000);
});

// A WALKER (a mecha shelf frame, mecha-shelf/): a registry row with a `mecha` handle that can stand parked stands as its
// frame at its stance, fitted for a role when it names one, solid over what it takes up
describe('a walker stands parked', () => {
  // (one frame, chosen from the roster: the first row with a mecha handle that parks)
  const walker = Object.keys(VEHICLES).find((id) => VEHICLES[id].handles?.mecha && VEHICLES[id].uses.includes('parked'));
  it('reads as its frame, with its role; a craft\'s or a site machine\'s words are refused', () => {
    const frame = VEHICLES[walker].handles.mecha;
    expect(parkable(walker)).toEqual({ vehicle: walker, mecha: frame });
    expect(readParked([{ vehicle: walker, at: [0, 0, 0] }])[0]).toMatchObject({ vehicle: walker, mecha: frame, heading: 0 });
    expect(() => readParked([{ vehicle: walker, at: [0, 0, 0], fold: 1 }])).toThrow(/is a walker/);
    expect(() => readParked([{ vehicle: walker, at: [0, 0, 0], role: 'ballet' }])).toThrow();
  });
  it('lowers to a figure of its frame, a static body and a box as wide and tall as the frame', () => {
    const { manifest, colliders } = withParked({ parked: [{ vehicle: walker, at: [5, 5, 0] }] });
    expect(manifest.figures['parked-0'].mecha.archetype).toBe(VEHICLES[walker].handles.mecha);
    expect(manifest.entities[0]).toMatchObject({ rule: { type: 'static' }, body: { type: 'figure-rig', figure: 'parked-0' } });
    const [c] = colliders;
    expect(c.max[2] - c.min[2]).toBeGreaterThan(1.5);
    expect(c.min[0]).toBeLessThan(5); expect(c.max[0]).toBeGreaterThan(5);
  });
  it('two of the same walker are one figure stood twice; another dress is its own', () => {
    const same = withParked({ parked: [{ vehicle: walker, at: [0, 0, 0] }, { vehicle: walker, at: [20, 0, 0], heading: 1 }] });
    expect(Object.keys(same.manifest.figures)).toEqual(['parked-0']);
    expect(same.manifest.entities.map((e) => e.body.figure)).toEqual(['parked-0', 'parked-0']);
    expect(same.colliders).toHaveLength(2);
    const roles = withParked({ parked: [{ vehicle: walker, at: [0, 0, 0] }, { vehicle: walker, at: [20, 0, 0], palette: Object.keys(MECHA_PALETTES)[0] }] });
    expect(Object.keys(roles.manifest.figures)).toHaveLength(2);
  });
});

describe('a crawl space', () => {
  // (one road vehicle that rides high enough, one that does not, picked from the registry by their wheels)
  const parkedRoad = Object.keys(VEHICLES).filter((id) => { try { const p = parkable(id); return p.class && !p.cycle && !p.construction && PHYSICS[p.class]; } catch { return false; } });
  const high = parkedRoad.find((id) => PHYSICS[parkable(id).class].wheelRadius >= CRAWL_LEAST), low = parkedRoad.find((id) => PHYSICS[parkable(id).class].wheelRadius < 0.4);
  it('a truck that says crawl stands on its wheels and its body from its chassis up; the space under it is said', () => {
    const v = PHYSICS[parkable(high).class], { colliders, unders } = withParked({ parked: [{ vehicle: high, at: [0, 0, 0], crawl: true }] });
    expect(colliders).toHaveLength(5);                                         // (the body and four wheels)
    expect(colliders[0].min[2]).toBeCloseTo(v.wheelRadius, 3); expect(colliders[0].max[2]).toBeCloseTo(v.H, 3);
    for (const w of colliders.slice(1)) { expect(w.min[2]).toBe(0); expect(w.max[2]).toBeCloseTo(v.wheelRadius, 3); }
    expect(unders).toEqual([{ under: true, min: [-v.L / 2, -v.W / 2, 0].map((x) => +x.toFixed(3)), max: [v.L / 2, v.W / 2, v.wheelRadius].map((x) => +x.toFixed(3)) }]);
    // (without the word, or a car too low to go under: one box, nothing under)
    expect(withParked({ parked: [{ vehicle: high, at: [0, 0, 0] }] }).colliders).toHaveLength(1);
    const car = withParked({ parked: [{ vehicle: low, at: [0, 0, 0], crawl: true }] });
    expect(car.colliders).toHaveLength(1); expect(car.unders).toBeUndefined();
    expect(() => readParked([{ vehicle: high, at: [0, 0, 0], crawl: 'yes' }])).toThrow(/crawl is true or false/);
  });
  it('a body lying flat crawls under it between its wheels; one standing, or crouched, is stopped at its side', () => {
    const E = composeLive(), { colliders } = withParked({ parked: [{ vehicle: high, at: [0, 0, 0], heading: Math.PI / 2, crawl: true }] });
    const world = (h) => E.createWorld({ colliders, camera: { rule: 'follow', target: 'p' },
      entities: [{ id: 'p', pilotable: true, rule: { type: 'platform', speed: 1, eye: 0, collideRadius: 0.3, collideHeight: h, heading: 0 }, body: { type: 'mesh', hittable: true, hp: 100 }, transform: { pos: [-4, 0, 0], heading: 0 } }] });
    const go = (h) => { const w = world(h); for (let k = 0; k < 60 * 8; k++) E.stepWorld(w, { forward: 1 }, 1 / 60, { ground: () => 0 }); return w.byId.p.transform.pos[0]; };
    expect(go(0.45)).toBeGreaterThan(2.5);                                     // (through, out the other side)
    expect(go(1.1)).toBeLessThan(-1);                                          // (stopped at its side)
  });
});

