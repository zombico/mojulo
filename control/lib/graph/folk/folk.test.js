import { describe, it, expect } from 'vitest';
import { folkOfTown, readFolk, readRecurring, lotKey, placeholderLine, FOLK_CAP, dressAt } from './folk.js';
import { ROLES, ROOTS, RELATIONS } from './roles.js';
import { SERVICES } from './services.js';
import { MENU_KINDS } from '../playscape/ui/menus.js';
import { CAST_THEN } from '../playscape/ui/cast.js';
import { MOTIVATIONS } from '../mind/vocab.js';
import { PROGRAMS } from '../era/programs.js';
import { TOWN_TRADES } from '../era/town-trades.js';
import { structureStyle } from '../era/out-structures.js';
import { designTown } from '../era/out-town.js';
import { AGES } from '../egocube/facets.js';
import { SHAPES } from './domicile.js';

// the smallest town that roots every procedure: a lot per use, along one lane
const lot = (use, s, band = [2, 3]) => ({ use, route: 'lane', side: 'left', s, band });
const LOTS = [lot('dwelling', 1), lot('shop', 8), lot('workshop', 15), lot('barn', 22), lot('hall', 30), lot('tower', 40)];
const town = (lots = LOTS) => ({ seed: 8, heartbeat: 'market', lots });
const firstOf = (F, use) => F.people.find((p) => p.use === use && !p.parent);
const firstOfPath = (F, path) => F.people.find((p) => p.path === path);
const BANDS = Object.keys(AGES);

describe('folk: the words', () => {
  it('reads true or absent as every default, and refuses an unknown word naming the known ones', () => {
    expect(readFolk()).toEqual({ cap: FOLK_CAP.default, pool: 3 });
    expect(readFolk(true)).toEqual({ cap: FOLK_CAP.default, pool: 3 });
    expect(() => readFolk({ crowd: 3 })).toThrow(/'crowd' is not a folk word \(seed, cap, domicile, domiciles, pool, say, sidequests, recurring, day, life, named, dress, vary\)/);
    expect(() => readFolk({ domicile: 'D + Q' })).toThrow(/a domicile is/);
    expect(() => readFolk({ cap: 0 })).toThrow(/cap is a whole number/);
  });
});

describe('folk: a town grown from its lots', () => {
  const F = folkOfTown(town());

  it('roots each lot in the role its use is for, and grows its people under that first person', () => {
    for (const l of LOTS) expect(firstOf(F, l.use).role).toBe(ROOTS[l.use]);
    const grown = F.people.filter((p) => p.parent);
    expect(grown.length).toBeGreaterThan(0);
    for (const p of grown) expect(p.path === `${p.parent}/partner` || p.path.startsWith(`${p.parent}/${p.as}-`)).toBe(true);
    expect(new Set(F.people.map((p) => p.path)).size).toBe(F.people.length);
  });

  it('asks each role its combat role and leaves the rest to the seed', () => {
    const watch = F.people.filter((p) => p.service === 'watch');
    expect(watch.length).toBeGreaterThan(1);
    for (const p of watch) expect(p.sheet.facets.role).toBe('frontline');
    for (const p of F.people.filter((x) => x.service !== 'watch')) expect(p.sheet.facets.role).toBe('non-combatant');
    for (const p of F.people) expect([...p.sheet.given].sort()).toEqual(Object.keys({ ...ROLES[p.role].facets, ...(p.as && RELATIONS[p.as].born ? { ancestry: 1 } : {}) }).sort());
  });

  it('gives children their dweller\'s ancestry, the born channel', () => {
    const fam = folkOfTown(town(), { folk: { domicile: 'D of F (P + C2)' } });
    const kids = fam.people.filter((p) => p.as === 'child');
    expect(kids.length).toBeGreaterThan(0);
    for (const k of kids) expect(k.sheet.facets.ancestry).toBe(fam.people.find((p) => p.path === k.parent).sheet.facets.ancestry);
  });

  it('stands a service where its lot\'s inside has the room for it', () => {
    for (const p of F.people.filter((x) => x.room)) expect(PROGRAMS[p.use].rooms.map((r) => r.role)).toContain(p.room);
  });

  it('roots a lot kept for a trade in the trade\'s keeper, standing in the trade\'s inside: an inn\'s innkeeper in its taproom', () => {
    const T = folkOfTown(town([{ ...lot('shop', 8), trade: 'inn' }, { ...lot('hall', 30), trade: 'temple' }, lot('dwelling', 1)]));
    const inn = T.people.find((p) => p.trade === 'inn' && !p.parent), temple = T.people.find((p) => p.trade === 'temple' && !p.parent);
    expect(inn).toMatchObject({ role: 'innkeeper', service: 'innkeep', room: 'taproom', use: 'shop' });
    expect(temple).toMatchObject({ role: 'priest', service: 'shrine', room: 'sanctuary' });
    for (const p of T.people.filter((x) => x.trade && x.room)) expect(PROGRAMS[TOWN_TRADES[p.trade].inside].rooms.map((r) => r.role)).toContain(p.room);
    // (the priest's rite is built: the temple's shop raises the fallen, services.js)
    expect(T.gaps.find((g) => g.service === 'shrine')).toBeUndefined();
  });

  it('dresses a service\'s people as one when the service is a uniform', () => {
    const G = folkOfTown(town(), { folk: { domicile: 'D + P' } });
    const shop = firstOf(G, 'shop'), kin = G.people.find((p) => p.parent === shop.path);
    expect(shop.uniform).toBe('merchant');
    expect(kin.uniform).toBeNull();   // the household over the counter wears its own
  });

  it('is the same sheet for the same town and seed, byte for byte', () => {
    expect(JSON.stringify(folkOfTown(town()))).toBe(JSON.stringify(F));
  });
});

describe('folk: the domicile, a house round its dweller', () => {
  const F = folkOfTown(town());

  it('heads a house with the lot\'s first person and keys its people under them', () => {
    const houses = F.people.filter((p) => !p.parent && ROLES[p.role].house).map((p) => p.path);
    expect(F.domiciles.map((d) => d.dweller)).toEqual(houses);
    for (const d of F.domiciles) {
      expect(d.notation).toMatch(/^D (\+ 0|\+ P|of F \(P \+ C\d\)|\+ C\d)$/);
      expect(d.partner === null).toBe(!SHAPES[d.shape].partner);
      if (d.partner) expect(d.partner).toBe(`${d.dweller}/partner`);
      d.children.forEach((c, i) => expect(c).toBe(`${d.dweller}/child-${i + 1}`));
    }
  });

  it('never has a house headed by a child, and every child is younger than its dweller', () => {
    const big = folkOfTown(town(Array.from({ length: 12 }, (_, i) => lot('dwelling', 1 + i * 7))), { folk: { cap: FOLK_CAP.max } });
    const band = (p) => BANDS.indexOf(p.sheet.facets.age), at = (path) => big.people.find((p) => p.path === path);
    for (const d of big.domiciles) {
      expect(at(d.dweller).sheet.facets.age).not.toBe('child');
      for (const c of d.children) expect(band(at(c))).toBeLessThan(band(at(d.dweller)));
    }
    expect(big.domiciles.some((d) => d.shape === 'family')).toBe(true);
  });

  it('keeps a single parent\'s house without a partner', () => {
    const one = folkOfTown(town([lot('dwelling', 1)]), { folk: { domicile: 'D + C2' } });
    expect(one.domiciles[0]).toMatchObject({ shape: 'single', notation: 'D + C2', partner: null });
    expect(one.domiciles[0].children.length).toBe(2);
  });

  it('keeps a shape the operator asked, for every house or for one', () => {
    const alone = folkOfTown(town(), { folk: { domicile: 'D + 0' } });
    expect(alone.domiciles.every((d) => d.shape === 'alone' && d.asked)).toBe(true);
    expect(alone.people.some((p) => p.as === 'partner' || p.as === 'child')).toBe(false);
    const key = lotKey(LOTS[0]), one = folkOfTown(town(), { folk: { domicile: 'D + 0', domiciles: { [key]: 'D of F (P + C3)' } } });
    expect(one.domiciles.find((d) => d.lot === key)).toMatchObject({ notation: 'D of F (P + C3)', asked: true });
    expect(one.domiciles.find((d) => d.lot === key).children.length).toBe(3);
    expect(one.domiciles.filter((d) => d.lot !== key).every((d) => d.shape === 'alone')).toBe(true);
  });

  it('rolls the dweller the same whatever shape their house is asked to be', () => {
    const a = folkOfTown(town(), { folk: { domicile: 'D + 0' } }), b = folkOfTown(town(), { folk: { domicile: 'D of F (P + C2)' } });
    expect(a.domiciles.map((d) => firstOfPath(a, d.dweller).sheet)).toEqual(b.domiciles.map((d) => firstOfPath(b, d.dweller).sheet));
  });
});

describe('folk: the fractal', () => {
  it('only grows: a lot added moves no one already there', () => {
    const before = folkOfTown(town(LOTS.slice(0, 3))), after = folkOfTown(town([...LOTS.slice(0, 3), lot('dwelling', 50)]));
    expect(JSON.stringify(after.people.slice(0, before.people.length))).toBe(JSON.stringify(before.people));
    expect(after.people.length).toBeGreaterThan(before.people.length);
  });

  it('caps households before it leaves a lot empty, each person kept as they were, and counts who it left out', () => {
    const all = folkOfTown(town()), firsts = all.people.filter((p) => !p.parent);
    const tight = folkOfTown(town(), { folk: { cap: LOTS.length } });
    expect(JSON.stringify(tight.people)).toBe(JSON.stringify(firsts));
    expect(tight.capped).toBe(all.people.length - LOTS.length);
    const three = folkOfTown(town(), { folk: { cap: 3 } });
    expect(JSON.stringify(three.people)).toBe(JSON.stringify(firsts.slice(0, 3)));
    expect(three.capped).toBe(all.people.length - 3);
  });

  it('keys a person by their lot, not by the lot\'s place in the list', () => {
    const a = folkOfTown(town([LOTS[1], LOTS[0]]));
    expect(firstOf(a, 'dwelling').sheet).toEqual(firstOf(folkOfTown(town()), 'dwelling').sheet);
    expect(lotKey(LOTS[0])).toBe('lane:left:1');
    expect(lotKey({ route: 'farm', side: 'farm', front: [3, -40] })).toBe('farm:farm:3,-40');
  });
});

describe('folk: what the town is missing', () => {
  it('says the open need a lone counter has, and meets it when someone grows what it sells', () => {
    const lone = folkOfTown(town([lot('shop', 1)]));
    const supplier = lone.needs.find((n) => n.role === 'keeper' && n.need === 'supplier');
    expect(supplier.met).toBe(false);
    expect(supplier.who).toEqual([firstOf(lone, 'shop').path]);
    expect(folkOfTown(town([lot('shop', 1), lot('barn', 9)])).needs.find((n) => n.need === 'supplier').met).toBe(true);
  });

  it('lists a service whose work nothing runs yet, with who stands in for it', () => {
    const F = folkOfTown(town([lot('workshop', 1)]));
    const smith = F.gaps.find((g) => g.service === 'smith');
    expect(smith.missing).toMatch(/no menu/);
    expect(smith.who).toEqual(F.people.filter((p) => p.service === 'smith').map((p) => p.path));
  });

  it('roots no one on a lot whose use has no role, and says so', () => {
    const F = folkOfTown(town([{ use: 'keep', route: 'castle', side: 'in', s: 2 }]));
    expect(F.people).toEqual([]);
    expect(F.unrooted).toEqual([{ lot: 'castle:in:2', use: 'keep' }]);
  });
});

describe('folk: lines are slots, never words', () => {
  it('names a line by its speaker\'s title and slot, a service adding its own', () => {
    const keeper = firstOf(folkOfTown(town([lot('shop', 1)])), 'shop');
    expect(keeper.slots).toEqual([...ROLES.keeper.slots, ...SERVICES.merchant.slots]);
    expect(keeper.slots.map((s) => placeholderLine(keeper, s))).toEqual(['[Keeper: greeting]', '[Keeper: farewell]', '[Keeper: the shop]']);
  });
});

describe('folk: services lower onto what the game runs', () => {
  it('names a built menu, effect or mind, or is a gap that says what is missing', () => {
    for (const [id, s] of Object.entries(SERVICES)) {
      if (s.status === 'gap') { expect(s.lowers, id).toBeNull(); expect(s.missing, id).toBeTruthy(); continue; }
      expect(s.status, id).toBe('built');
      if (s.lowers.menu) expect(MENU_KINDS[s.lowers.menu], id).toBeTruthy();
      if (s.lowers.then) expect(CAST_THEN[s.lowers.then], id).toBeTruthy();
      if (s.lowers.mind) expect(MOTIVATIONS[s.lowers.mind], id).toBeTruthy();
    }
  });
});

describe('folk: on a designed town', () => {
  it('accounts for every lot: its people, or unrooted', () => {
    const T = designTown(structureStyle('isekai-meadow', 8), 8, {});
    const F = folkOfTown(T, { folk: { cap: FOLK_CAP.max } });
    const rooted = new Set(F.people.filter((p) => !p.parent).map((p) => p.lot));
    for (const l of T.lots) expect(rooted.has(lotKey(l)) || F.unrooted.some((u) => u.lot === lotKey(l))).toBe(true);
    expect(new Set(T.lots.map(lotKey)).size).toBe(T.lots.length);
    expect(F.heartbeat).toBe(T.heartbeat);
  });
});

describe('folk: recurring, the ones met in every town', () => {
  const JOY = { joy: { role: 'keeper', name: 'Nurse Joy' } };
  const here = folkOfTown({ seed: 8, lots: [lot('shop', 1), lot('shop', 9), lot('dwelling', 17)] }, { gameSeed: 3, folk: { recurring: JOY } });
  const there = folkOfTown({ seed: 21, lots: [lot('dwelling', 2), lot('shop', 30)] }, { gameSeed: 3, folk: { recurring: JOY } });
  const joyOf = (F) => F.people.find((p) => p.recurring === 'joy');

  it('reads who they are and refuses a role no lot is for, teaching', () => {
    expect(readRecurring(JOY)).toEqual(JOY);
    expect(() => readRecurring({ joy: { role: 'apprentice' } })).toThrow(/a role a town's lot is for \(townie, keeper/);
    expect(() => readRecurring({ Joy: { role: 'keeper' } })).toThrow(/lowercase id/);
    expect(() => readRecurring({ joy: { role: 'keeper', hat: 1 } })).toThrow(/'hat'|hat is not a recurring word/);
  });

  it('is the first of their role in every town that has it: one face, one name, on the game\'s seed', () => {
    const a = joyOf(here), b = joyOf(there);
    expect(a.sheet).toEqual(b.sheet);
    expect(a.name).toBe('Nurse Joy');
    expect(a.path).not.toBe(b.path);
    expect(here.people.filter((p) => p.role === 'keeper')[0]).toBe(a);
    expect(here.people.filter((p) => p.role === 'keeper')[1].recurring).toBeUndefined();
    // the rest of each town is its own
    expect(here.people.find((p) => p.role === 'townie' && !p.parent).sheet).not.toEqual(there.people.find((p) => p.role === 'townie' && !p.parent).sheet);
    // another game, another face
    expect(joyOf(folkOfTown({ seed: 8, lots: [lot('shop', 1)] }, { gameSeed: 4, folk: { recurring: JOY } })).sheet).not.toEqual(a.sheet);
  });

  it('keeps a house of the town\'s own, their children born of them', () => {
    const fam = folkOfTown({ seed: 8, lots: [lot('shop', 1)] }, { gameSeed: 3, folk: { recurring: JOY, domicile: 'D of F (P + C2)' } });
    const kids = fam.people.filter((p) => p.as === 'child');
    expect(kids.length).toBe(2);
    for (const k of kids) expect(k.sheet.facets.ancestry).toBe(joyOf(fam).sheet.facets.ancestry);
  });

  it('is nowhere in a town without their role, and a second of one role is its second', () => {
    expect(joyOf(folkOfTown({ seed: 8, lots: [lot('dwelling', 1)] }, { gameSeed: 3, folk: { recurring: JOY } }))).toBeUndefined();
    const two = folkOfTown({ seed: 8, lots: [lot('shop', 1), lot('shop', 9)] }, { gameSeed: 3, folk: { recurring: { ...JOY, jenny: { role: 'keeper' } } } });
    expect(two.people.filter((p) => p.role === 'keeper').map((p) => p.recurring)).toEqual(['joy', 'jenny']);
  });
});


import { readNamed, nameFolk } from './folk.js';
describe('named: the people of a place by name', () => {
  const two = folkOfTown({ seed: 8, lots: [lot('shop', 1), lot('shop', 9), lot('dwelling', 17)] }, { gameSeed: 3 });
  it('a place\'s table names the first of a role, a list the first and the second; the stage\'s over the level\'s; words keyed by the path', () => {
    const N = readNamed({ harbour: { keeper: ['Nessa', { name: 'Tobin', say: 'Tackle!' }] }, 'harbour/F': { keeper: 'Meri' } });
    const { folk, say } = nameFolk(two, N, { level: 'harbour' });
    const keepers = folk.people.filter((p) => p.role === 'keeper');
    expect(keepers.map((p) => p.name)).toEqual(['Nessa', 'Tobin']);
    expect(say).toEqual({ [keepers[1].path]: 'Tackle!' });
    expect(nameFolk(two, N, { level: 'harbour', node: 'F' }).folk.people.find((p) => p.role === 'keeper').name).toBe('Meri');
    // (no table for the place: as it was)
    expect(nameFolk(two, N, { level: 'elsewhere' })).toEqual({ folk: two, say: null });
  });
  it('a pair names a person by the pole they were rolled: he or she', () => {
    const { folk } = nameFolk(two, readNamed({ harbour: { keeper: [{ he: 'Nevin', she: 'Nessa' }, { he: 'Tobin', she: 'Tamsin' }] } }), { level: 'harbour' });
    for (const p of folk.people.filter((x) => x.role === 'keeper')) expect([p.sheet.facets.pole === 'female' ? 'Nessa' : 'Nevin', p.sheet.facets.pole === 'female' ? 'Tamsin' : 'Tobin']).toContain(p.name);
    expect(() => readNamed({ harbour: { keeper: { he: 'Nevin' } } })).toThrow(/he \+ she/);
    expect(() => readNamed({ harbour: { keeper: { name: 'x', he: 'y', she: 'z' } } })).toThrow(/he \+ she/);
  });
  it('a recurring person named by pole: he or she, as the game\'s dice roll them', () => {
    const R = folkOfTown({ seed: 8, lots: [lot('shop', 1)] }, { gameSeed: 3, folk: { recurring: { joy: { role: 'keeper', he: 'Joel', she: 'Joy' } } } });
    const j = R.people.find((p) => p.recurring === 'joy');
    expect(j.name).toBe(j.sheet.facets.pole === 'female' ? 'Joy' : 'Joel');
    expect(() => readRecurring({ joy: { role: 'keeper', name: 'Joy', he: 'Joel', she: 'Joy' } })).toThrow(/by name, or by he \+ she/);
  });
  it('a recurring person keeps their own name; the named count the others', () => {
    const R = folkOfTown({ seed: 8, lots: [lot('shop', 1), lot('shop', 9)] }, { gameSeed: 3, folk: { recurring: { joy: { role: 'keeper', name: 'Joy' } } } });
    const { folk } = nameFolk(R, readNamed({ town: { keeper: 'Nessa' } }), { level: 'town' });
    expect(folk.people.filter((p) => p.role === 'keeper').map((p) => p.name)).toEqual(['Joy', 'Nessa']);
  });
  it('teaches a bad table, and is a folk word', () => {
    expect(() => readNamed({ Harbour: { keeper: 'x' } })).toThrow(/a level's id/);
    expect(() => readNamed({ harbour: { baker: 'x' } })).toThrow(/'baker' is not a role/);
    expect(() => readNamed({ harbour: { keeper: { name: 'x', hat: 1 } } })).toThrow(/hat is not part of a named person/);
    expect(readFolk({ named: { harbour: { keeper: 'Nessa' } } }).named).toEqual({ harbour: { keeper: [{ name: 'Nessa' }] } });
  });
});

describe('folk: dress, a place\'s wardrobe', () => {
  it('is one wardrobe for every town, or one by place: a node\'s over its level\'s; an unknown one is named', () => {
    expect(readFolk({ dress: 'desert' }).dress).toBe('desert');
    const D = readFolk({ dress: { khabar: 'desert', 'khabar/A': 'pilgrim' } }).dress;
    expect([dressAt(D, { level: 'khabar', node: 'A' }), dressAt(D, { level: 'khabar', node: 'F' }), dressAt(D, { level: 'letzo' }), dressAt(undefined, { level: 'khabar' })]).toEqual(['pilgrim', 'desert', null, null]);
    expect(() => readFolk({ dress: 'tuxedo' })).toThrow(/not a wardrobe \(coastal/);
    expect(() => readFolk({ vary: 'yes' })).toThrow(/vary is true/);
  });
});

