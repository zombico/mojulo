import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { resolveStoredGame } from './stored-game.js';
import { emitShellFor } from './shell-for.js';
import { buildGameStoreKernel } from './store-kernel.js';
import { receiptStart } from '../../world/game-tag.mjs';

const manifest = {
  kind: 'game', title: 'Home',
  store: { slices: [{ name: 'bag', kind: 'inventory' }] },
  levels: [{ ref: 'trail' }],
};
const channel = { levelRef: 'trail', produces: { events: [{ type: 'grant', slice: 'bag' }] } };
const level = { kind: 'controllable', game: channel, entities: [{ id: 'door', x: 1 }] };

for (const shell of ['arena', 'play']) describe(shell + ' revision', () => {
  const game = shell === 'arena' ? manifest : { ...manifest, shell, slots: 2 };
  const live = (row = level, ref = 'sk_1') => resolveStoredGame(ref, game,
    () => ({ manifest: row }), r => '/api/sketches/' + r + '/world');
  it('publishes the same identity across entrances and retains the resolved source', () => {
    const first = live();
    const read = first.getSketch('trail');
    expect(first.getSketch('trail')).toBe(read);
    const offline = resolveStoredGame('sk_1', game,
      () => ({ manifest: { game: channel, entities: level.entities, kind: level.kind } }), r => r + '.html');
    expect(first.levels[0].src).not.toBe(offline.levels[0].src);
    expect(first.receipt).toEqual(offline.receipt);
    for (const route of [first, offline]) {
      const html = emitShellFor(route);
      expect(JSON.parse(html.split(receiptStart)[1].split('</script>')[0])).toEqual(first.receipt);
      expect(html).toContain('moj-revision:');
      expect(html).toContain(')("' + route.receipt.revision + '")');
    }
  });

  it('boots the selected slot under the receipt and leaves old keys alone', () => {
    const resolved = live();
    const root = 'moj-revision:' + resolved.receipt.revision;
    const reads = [];
    const page = new JSDOM(emitShellFor(resolved), {
      runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://studio.example/',
      beforeParse(win) {
        win.localStorage.setItem(root + ':slot', '2');
        const get = win.Storage.prototype.getItem;
        win.Storage.prototype.getItem = function (key) {
          reads.push(key);
          return get.call(this, key);
        };
      },
    });
    try {
      expect(reads).toContain(shell === 'play' ? root + ':slot2' : root);
      if (shell === 'play') expect(reads).toContain(root + ':slot2:seen');
      expect(reads).not.toContain('moj-game:Home');
      expect(reads).not.toContain('moj-play:Home');
    } finally {
      page.window.close();
    }
  });

  it('tracks a shared map edit even when the channel stays unchanged', () => {
    const withMap = x => resolveStoredGame('sk_1', game, key => ({ manifest: key === 'trail'
      ? { ...level, mapRef: 'map' } : { kind: 'map', x } }), r => r);
    expect(withMap(1).maps.get('map')).toEqual({ kind: 'map', x: 1 });
    expect(withMap(1).receipt.revision).not.toBe(withMap(2).receipt.revision);
  });

  it('isolates same titles, changed levels, foreign imports and unbound legacy saves', () => {
    const old = live().receipt.revision;
    const kernel = buildGameStoreKernel(old);
    const state = kernel.createStore(game.store);
    const raw = kernel.makeSave(state, []);
    expect(kernel.parseSave(buildGameStoreKernel().makeSave(state, [])).ok).toBe(false);
    for (const other of [live(level, 'sk_2'), live({ ...level, entities: [{ id: 'door', x: 2 }] })]) {
      expect(other.receipt.revision).not.toBe(old);
      expect(buildGameStoreKernel(other.receipt.revision).parseSave(raw).ok).toBe(false);
    }
    expect(buildGameStoreKernel(live().receipt.revision).parseSave(raw).save.storeState).toEqual(state);
  });
});
