import { describe, it, expect } from 'vitest';
import { warlordsOperationsStart, OPERATIONS } from './warlords-of-mars.js';
import { readOperation } from './frame-goal.js';
import { runSteps } from './runner.js';
import { gameStore } from './levels.js';
import { validateAirspace } from '../skyscape/airspace.js';
import { PARTS_SLICE, WALLET_SLICE, MONEY, partPrice } from '../assault-frame/hangar.js';
import { PARTS } from '../assault-frame/parts.js';
import { frameGarageScript } from '../scene/channels/controllable/frame-garage.js';

// THE PAY AND THE SHOP (frame-goal.js `pay`, airspace.frame.shop, assault-frame/hangar.js WALLET_SLICE, parts.js `price`,
// frame-garage.js): an operation pays dollars into the save's wallet as it is won; a garage with a yard's shop sells
// parts at their prices from it. One case per concept, on the Warlords operations' first level.
const first = OPERATIONS[0].id;
const W = (level = {}, op = {}) => {
  const w = warlordsOperationsStart({}).world, L = w.levels[first];
  return { id: 'wom', name: 'Warlords of Mars', ...w, start: first, levels: { [first]: { ...L, ...level, goal: { operation: { ...L.goal.operation, ...op } } } } };
};
const mint = (w) => runSteps(w, { ref: 'wom' }).find((s) => s.key.startsWith('level-')).order.manifest;

describe('the pay and the shop', () => {
  it('a part has its price in dollars; a name no table has is said', () => {
    const id = Object.keys(PARTS.armWeapon)[0];
    expect(partPrice(id)).toBe(PARTS.armWeapon[id].price);
    expect(Number.isInteger(partPrice(id)) && partPrice(id) > 0).toBe(true);
    expect(() => partPrice('no-such-part')).toThrow(/no part/);
  });

  it('an operation\'s pay is whole dollars into the wallet as it is won; any other is said', () => {
    const base = { groups: OPERATIONS[0].groups, tasks: OPERATIONS[0].tasks };
    expect(readOperation({ ...base, pay: 40000 }).pay).toBe(40000);
    expect(readOperation(base).pay).toBeUndefined();
    for (const pay of [-1, 1.5, '40000']) expect(() => readOperation({ ...base, pay })).toThrow(/pay/);
  });

  it('a paying level grants its pay into the wallet on a win, the store keeps a wallet; one that does not pay, none', () => {
    const m = mint(W({}, { pay: 40000 }));
    expect(m.game.wins).toEqual(expect.arrayContaining([{ type: 'grant', slice: WALLET_SLICE, item: MONEY, count: 40000 }]));
    expect(m.game.produces.events).toEqual(expect.arrayContaining([{ type: 'grant', slice: WALLET_SLICE }]));
    expect(gameStore(W({}, { pay: 40000 }), null).slices).toEqual(expect.arrayContaining([{ name: WALLET_SLICE, kind: 'inventory' }]));
    expect(gameStore(W(), null).slices.some((s) => s.name === WALLET_SLICE)).toBe(false);
  });

  it('a garage with a shop sells its parts at their prices from the wallet: the level reads the wallet, spends it and grants the part', () => {
    const shop = [Object.keys(PARTS.backWeapon)[1]], w = W({ airspace: { ...W().levels[first].airspace, frame: { ...W().levels[first].airspace.frame, garage: true, shop } } });
    const m = mint(w), P = m.entities.find((e) => e.pilotable);
    expect(P.rule.garage.shop).toEqual({ [shop[0]]: partPrice(shop[0]) });
    expect(m.game.consumes).toEqual(expect.arrayContaining([{ slice: WALLET_SLICE }, { slice: PARTS_SLICE }]));
    expect(m.game.produces.events).toEqual(expect.arrayContaining([{ type: 'consume', slice: WALLET_SLICE }, { type: 'grant', slice: PARTS_SLICE }]));
    expect(gameStore(w, null).slices).toEqual(expect.arrayContaining([{ name: WALLET_SLICE, kind: 'inventory' }]));
  });

  it('a shop is a list of parts, and only in a garage', () => {
    const { garage, ...bare } = W().levels[first].airspace.frame;
    const A = (frame) => validateAirspace({ ...W().levels[first].airspace, frame: { ...bare, ...frame } });
    expect(A({ garage: true, shop: ['lr-lance'] }).filter((e) => /shop/.test(e))).toEqual([]);
    expect(A({ shop: ['lr-lance'] }).some((e) => /sells in a garage/.test(e))).toBe(true);
    expect(A({ garage: true, shop: ['no-such-part'] }).some((e) => /a list of the parts/.test(e))).toBe(true);
  });

  it('the hangar\'s page buys from the wallet and says a part it cannot pay for; with no shop, none of it shows', () => {
    const src = frameGarageScript({ owned: ['cr-vanguard'], shop: { 'lr-lance': 58000 } });
    expect(() => new Function(src)).not.toThrow();
    for (const k of ["emit: sale ? 'garage:buy' : 'garage:fit'", `slice: ${JSON.stringify(WALLET_SLICE)}, item: ${JSON.stringify(MONEY)}, count: price`, 'Not enough funds', "what: 'Funds'"]) expect(src).toContain(k);
    expect(frameGarageScript({ owned: ['cr-vanguard'] })).toContain('__grShop = {}');
  });
});
