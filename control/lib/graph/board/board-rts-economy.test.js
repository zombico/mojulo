import { describe, it, expect } from 'vitest';
import { readBoardRts, rtsStart, rtsTick, rtsMind, rtsAct, rtsBuild, rtsTrain, rtsView, rtsSetup, RTS_COMMANDERS, RTS_STOCK, RTS_POWER_KINDS, RTS_ECON } from './board-rts.js';
import { boardOf, boardParse } from './board-kernel.js';

// THE SKIRMISH'S ECONOMY (rts.economy, rts.commander): one mined resource under its word, battery depots that hold the
// cap and fill the charge, a commander's powers bought with it, exchanges no one strikes. One case per procedure.
const flat = (cols, rows) => boardOf(Array.from({ length: rows }, () => Array(cols).fill(0)));
const at = (B, n) => boardParse(B, n);
function run(B, cfg, R, secs) {
  const ev = [];
  for (let k = 0; k * 0.1 < secs - 1e-9 && !R.over; k++) { const o = rtsTick(B, cfg, R, 0.1); R = o.R; ev.push(...o.events); }
  return { R, ev };
}
// a quiet field: no workers, no nodes, the enemy's mind with nothing to do; the player keeps a soldier so the field is
// never the draw of nobody standing
const quiet = { workers: 0, nodes: 0, army: 1, enemy: { army: 0 }, ai: { workers: 0, wave: 30 } };
const mine = (R, side = 'player') => R.units.filter((u) => u.side === side);
// a commander's first power of a kind, chosen from the table (never a hand list)
const powerOfKind = (kind, who) => {
  for (const [cid, C] of Object.entries(RTS_COMMANDERS)) for (const [id, P] of Object.entries(C.powers)) if (P.kind === kind && (!who || P.who === who)) return { cid, id, P };
  return null;
};

describe('the economy read from a board', () => {
  it('is absent unless asked: a skirmish without it starts and reads as before', () => {
    const B = flat(9, 12), cfg = readBoardRts(B, {}), R = rtsStart(B, cfg);
    expect([cfg.economy, cfg.exchanges, cfg.commanders, R.charge, R.pc, R.ex]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined]);
    expect(Object.keys(R.buildings[0])).not.toContain('charge');
  });

  it('names its one resource ore unless said, lays its exchanges as far from one base as the other, and says what it refuses', () => {
    const B = flat(9, 14), cfg = readBoardRts(B, { economy: { exchanges: 2 } });
    expect(cfg.economy.word).toBe('ore');
    expect(cfg.exchanges).toHaveLength(2);
    const mid = (i) => [(i % B.cols) + 0.5, Math.floor(i / B.cols) + 0.5], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (const x of cfg.exchanges) expect(Math.abs(d(mid(x), mid(cfg.bases.player)) - d(mid(x), mid(cfg.bases.enemy)))).toBeLessThan(1.01);
    expect(() => readBoardRts(B, { economy: { gas: 1 } })).toThrow(/economy.gas is not part of it/);
    expect(() => readBoardRts(B, { commander: { player: 'earth' } })).toThrow(/needs economy/);
    expect(() => readBoardRts(B, { economy: true, commander: { player: 'pluto' } })).toThrow(/'pluto' is not a commander/);
    expect(cfg.bases.player).toBe(at(B, 'E2'));
    expect(() => readBoardRts(B, { economy: { exchanges: ['E2'] } })).toThrow(/a base, a node or a field's/);
  });
});

describe('ore, the smelter and the batteries', () => {
  it('prices in its word, and holds the unit cap at what its base and depots hold', () => {
    const B = flat(9, 14), cfg = readBoardRts(B, { economy: true, gold: 0, ...quiet });
    let R = rtsStart(B, cfg);
    expect(() => rtsBuild(B, cfg, R, 'player', 'battery', at(B, 'C4'))).toThrow(/100 ore for a Battery depot, 0 ore in the purse/);
    R = { ...R, gold: { player: 999, enemy: 0 } };
    // the base holds ten: five soldiers (two each, the quiet field's one among them) fill it, a sixth waits on a depot
    for (let i = 0; i < 4; i++) R = { ...R, units: R.units.concat([{ id: 'x' + i, side: 'player', kind: 'soldier', hp: 80, x: 1.5, y: 1.5, at: 0, path: [], order: { kind: 'stop' }, cd: 0, carry: 0, mine: 0, again: 0 }]) };
    const bk = (R = rtsBuild(B, cfg, R, 'player', 'barracks', at(B, 'G4'))).buildings.at(-1);
    R = { ...R, buildings: R.buildings.map((b) => (b.id === bk.id ? { ...b, raising: 0, hp: b.hpMax } : b)) };
    expect(() => rtsTrain(B, cfg, R, bk.id, 'soldier')).toThrow(/needs more supply \(10 \/ 10\): raise a Battery depot/);
  });

  it('fills the side\'s charge from each standing battery depot, a unit a second each, never past its cap', () => {
    const B = flat(9, 14), cfg = readBoardRts(B, { economy: { cap: 30 }, ...quiet });
    let R = rtsStart(B, cfg);
    R = { ...R, gold: { player: 999, enemy: 0 } };
    R = rtsBuild(B, cfg, R, 'player', 'battery', at(B, 'C4'));
    R = rtsBuild(B, cfg, R, 'player', 'battery', at(B, 'G4'));
    // a foundation fills nothing
    expect(run(B, cfg, R, 5).R.charge.player).toBe(0);
    R = { ...R, buildings: R.buildings.map((b) => (b.kind === 'battery' ? { ...b, raising: 0, hp: b.hpMax } : b)) };
    expect(run(B, cfg, R, 5).R.charge.player).toBeCloseTo(10, 6);
    expect(run(B, cfg, R, 60).R.charge.player).toBe(30);
    expect(run(B, cfg, R, 5).R.charge.enemy).toBe(0);
  });

  it('fills it from any roster\'s supply house (a faction\'s quarters are its battery depot)', () => {
    const B = flat(9, 14), { battery, ...rest } = RTS_ECON.buildings, quarters = { ...battery, name: 'Quarters' };
    delete quarters.charges;
    const side = { ...RTS_ECON, buildings: { ...rest, quarters } };
    const cfg = { ...readBoardRts(B, { economy: true, ...quiet }), sides: { player: side } };
    let R = rtsStart(B, cfg);
    R = { ...R, gold: { player: 999, enemy: 0 } };
    R = rtsBuild(B, cfg, R, 'player', 'quarters', at(B, 'C4'));
    R = { ...R, buildings: R.buildings.map((b) => (b.kind === 'quarters' ? { ...b, raising: 0, hp: b.hpMax } : b)) };
    expect(run(B, cfg, R, 5).R.charge.player).toBeCloseTo(5, 6);
  });
});

describe('a commander\'s powers', () => {
  const field = (B, power, extra = {}) => {
    const cfg = readBoardRts(B, { economy: true, commander: { player: power.cid }, ...quiet, ...extra });
    let R = rtsStart(B, cfg);
    return { cfg, R: { ...R, charge: { player: 100, enemy: 0 } } };
  };
  const foes = (R, B, spots) => ({ ...R, units: R.units.concat(spots.map((n, k) => ({ id: 'f' + k, side: 'enemy', kind: 'soldier', hp: 80, x: (at(B, n) % B.cols) + 0.5, y: Math.floor(at(B, n) / B.cols) + 0.5, at: at(B, n), path: [], order: { kind: 'hold' }, cd: 0, carry: 0, mine: 0, again: 0 }))) });

  it('every commander\'s every power is a kind the kernel lands', () => {
    for (const C of Object.values(RTS_COMMANDERS)) for (const P of Object.values(C.powers)) expect(RTS_POWER_KINDS).toContain(P.kind);
  });

  it('pays its charge now, starts its cooldown, and says why it cannot', () => {
    const B = flat(9, 16), pw = powerOfKind('strike'), { cfg, R } = field(B, pw);
    const R1 = rtsAct(B, cfg, R, { k: 'power', id: pw.id, at: at(B, 'E8') });
    expect(R1.charge.player).toBe(100 - pw.P.cost);
    expect(() => rtsAct(B, cfg, R1, { k: 'power', id: pw.id, at: at(B, 'E8') })).toThrow(/is ready in/);
    expect(() => rtsAct(B, cfg, { ...R, charge: { player: 0, enemy: 0 } }, { k: 'power', id: pw.id, at: at(B, 'E8') })).toThrow(/takes \d+ charge, 0 in the batteries/);
    expect(() => rtsAct(B, cfg, R, { k: 'power', id: 'nope', at: at(B, 'E8') })).toThrow(/has no power called nope/);
    const plain = readBoardRts(B, { economy: true, ...quiet });
    expect(() => rtsAct(B, plain, rtsStart(B, plain), { k: 'power', id: pw.id, at: 0 })).toThrow(/no commander/);
  });

  it('a strike lands after its delay on foes within its reach, and none of its own', () => {
    const B = flat(9, 16), pw = powerOfKind('strike'), { cfg } = field(B, pw);
    let { R } = field(B, pw);
    R = foes(R, B, ['E8', 'E12']);
    R = rtsAct(B, cfg, R, { k: 'power', id: pw.id, at: at(B, 'E8') });
    const before = run(B, cfg, R, Math.max(0, (pw.P.delay || 0) - 0.2)).R;
    expect(before.units.find((u) => u.id === 'f0').hp).toBe(80);
    const { R: after, ev } = run(B, cfg, R, (pw.P.delay || 0) + 0.2);
    expect(after.units.find((u) => u.id === 'f0')?.hp ?? 0).toBe(Math.max(0, 80 - pw.P.dmg));
    expect(after.units.find((u) => u.id === 'f1').hp).toBe(80);
    expect(ev.find((e) => e.kind === 'power')).toMatchObject({ side: 'player', id: pw.id, at: at(B, 'E8') });
  });

  it('a meteor leaves a crater patch to mine where it fell', () => {
    const B = flat(9, 16), pw = powerOfKind('meteor'), { cfg } = field(B, pw);
    let { R } = field(B, pw);
    const n = R.nodes.length;
    R = rtsAct(B, cfg, R, { k: 'power', id: pw.id, at: at(B, 'E8') });
    const { R: E, ev } = run(B, cfg, R, (pw.P.delay || 0) + 0.2);
    expect(E.nodes).toHaveLength(n + 1);
    expect(E.nodes.at(-1)).toEqual({ at: at(B, 'E8'), left: pw.P.ore });
    expect(ev.some((e) => e.kind === 'crater')).toBe(true);
  });

  it('a hex lands on foes in reach, a boon on its own fighters in reach', () => {
    const B = flat(9, 16);
    for (const who of ['foe', 'own']) {
      const pw = powerOfKind('status', who), { cfg } = field(B, pw);
      let { R } = field(B, pw);
      R = foes(R, B, ['E8']);
      R = { ...R, units: R.units.concat([{ id: 'o0', side: 'player', kind: 'soldier', hp: 80, x: 4.5, y: 8.5, at: at(B, 'E9'), path: [], order: { kind: 'hold' }, cd: 0, carry: 0, mine: 0, again: 0 }]) };
      const { R: E } = run(B, cfg, rtsAct(B, cfg, R, { k: 'power', id: pw.id, at: at(B, 'E8') }), 0.1);
      const on = E.units.find((u) => u.id === (who === 'foe' ? 'f0' : 'o0')), off = E.units.find((u) => u.id === (who === 'foe' ? 'o0' : 'f0'));
      expect(on.st?.[pw.P.status]).toBeGreaterThan(0);
      expect(off.st?.[pw.P.status]).toBeUndefined();
    }
  });

  it('a reveal is seen through the fog for its time; a drop sets the army down where the side sees', () => {
    const B = flat(9, 24), rv = powerOfKind('reveal'), dr = powerOfKind('drop');
    const { cfg } = field(B, rv, { fog: true });
    let { R } = field(B, rv, { fog: true });
    const far = at(B, 'E13');
    expect(rtsView(B, cfg, R, 'player').seen[far]).toBe(0);
    expect(() => rtsAct(B, cfg, R, { k: 'power', id: dr.id, at: far })).toThrow(/where you can see/);
    R = rtsAct(B, cfg, R, { k: 'power', id: rv.id, at: far });
    const { R: E } = run(B, cfg, R, 0.2);
    expect(rtsView(B, cfg, E, 'player').seen[far]).toBe(1);
    expect(rtsView(B, cfg, run(B, cfg, R, rv.P.time + 0.5).R, 'player').seen[far]).toBe(0);
    const D = rtsAct(B, cfg, E, { k: 'power', id: dr.id, at: far });
    expect(mine(run(B, cfg, D, 0.2).R).length - mine(E).length).toBe(dr.P.n);
  });
});

describe('the exchanges', () => {
  it('stands on its spot where nothing is built or walked, is never struck, and sells only to a side standing at it', () => {
    const B = flat(9, 14), cfg = readBoardRts(B, { economy: { exchanges: 1 }, ...quiet });
    const ex = cfg.exchanges[0];
    let R = rtsStart(B, cfg);
    R = { ...R, gold: { player: 999, enemy: 0 }, charge: { player: 0, enemy: 0 } };
    expect(() => rtsBuild(B, cfg, R, 'player', 'battery', ex)).toThrow();
    expect(R.buildings.some((b) => b.at === ex)).toBe(false);
    expect(() => rtsAct(B, cfg, R, { k: 'buy', at: ex, item: 'cells' })).toThrow(/a unit of yours must stand at the exchange/);
    const p = [(ex % B.cols) + 0.5, Math.floor(ex / B.cols) + 1.5];
    R = { ...R, units: R.units.concat([{ id: 't0', side: 'player', kind: 'soldier', hp: 80, x: p[0], y: p[1], at: ex + B.cols, path: [], order: { kind: 'stop' }, cd: 0, carry: 0, mine: 0, again: 0 }]) };
    const R1 = rtsAct(B, cfg, R, { k: 'buy', at: ex, item: 'cells' });
    expect([R1.gold.player, R1.charge.player]).toEqual([999 - RTS_STOCK.cells.cost, RTS_STOCK.cells.gives.charge]);
    expect(() => rtsAct(B, cfg, R1, { k: 'buy', at: ex, item: 'cells' })).toThrow(/back in stock in/);
    const R2 = rtsAct(B, cfg, R, { k: 'buy', at: ex, item: 'mercs' });
    expect(mine(R2).length - mine(R).length).toBe(RTS_STOCK.mercs.gives.drop);
  });
});

describe('two minds playing the whole economy', () => {
  it('raise battery depots, spend charge on their commanders\' powers, and finish the match the same way twice', () => {
    const B = flat(11, 16), ids = Object.keys(RTS_COMMANDERS);
    const cfg = readBoardRts(B, { economy: { exchanges: 1 }, commander: { player: ids[0], enemy: ids[ids.length - 1] }, nodes: 3 });
    const play = () => {
      let R = rtsStart(B, cfg);
      const ev = [];
      let depots = 0;
      for (let k = 0; k < 9000 && !R.over; k++) { if (k % 10 === 0) R = rtsMind(B, cfg, R, 'player'); const o = rtsTick(B, cfg, R, 0.1); R = o.R; ev.push(...o.events); depots = Math.max(depots, R.buildings.filter((b) => b.kind === 'battery' && b.raising <= 0).length); }
      return { R, ev, depots };
    };
    const a = play(), b = play();
    expect(a.R.over).toBeTruthy();
    expect(JSON.stringify(a.R)).toBe(JSON.stringify(b.R));
    expect(a.ev.some((e) => e.kind === 'power')).toBe(true);
    expect(a.depots).toBeGreaterThan(0);
  });

  it('a match set up from its lobby keeps the economy and its commanders', () => {
    const B = flat(11, 16), cfg = readBoardRts(B, { match: true, economy: { exchanges: 1 }, commander: { player: 'earth', enemy: 'mars' } });
    const c = rtsSetup(B, cfg, {});
    expect([c.economy.word, c.commanders.player.id, c.commanders.enemy.id, c.exchanges]).toEqual(['ore', 'earth', 'mars', cfg.exchanges]);
    const d = rtsSetup(B, cfg, { commander: 'venus', theirs: 'earth' });
    expect([d.commanders.player.id, d.commanders.enemy.id]).toEqual(['venus', 'earth']);
    expect(() => rtsSetup(B, cfg, { commander: 'pluto' })).toThrow(/commander is one of/);
  });
});
