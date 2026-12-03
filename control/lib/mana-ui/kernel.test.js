import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { manaUi, manaUiSource, withIdioms, IDIOMS, manaUiPage, manaUiBoard, SAMPLE_STATE, coverageOverlap, manaCss, lensCss } from './index.js';

// The runtime's concepts, each on the smallest spec that exercises it: reading that teaches, props down (literals and
// bindings), three owners of state, function as effects, focus in one and two directions, seats, the in-game layer,
// and the kernel self-contained. Every idiom on the sample state is the deep sweep's (idioms.deep.test.js).

const setPath = (o, path, v) => { const k = path.split('.'), last = k.pop(); for (const x of k) o = o[x] = o[x] || {}; o[last] = v; };
const host = (state, log = []) => ({ read: (p) => manaUi.readPath(state, p), act: (e, from) => { log.push({ e, from }); if (typeof e.set === 'string') setPath(state, e.set, e.to); } });
const screen = (children, props = {}) => ({ use: 'screen', props, children });
const run = (s, state = {}, log = []) => manaUi.runtime({ start: 'a', screens: { a: s } }, host(state, log));
const press = (rt, ...as) => as.forEach((a) => rt.press(a));
const txt = (value) => ({ use: 'text', props: { value } });
// (a paged keyboard's key under its grid: down from the first row onto the keys, then along them)
const toKey = (rt, kind) => { for (let i = 0; i < 12 && rt.state().kind !== kind; i++) rt.press(i < 3 ? 'down' : 'right'); expect(rt.state().kind).toBe(kind); };

describe('mana-ui: reading teaches', () => {
  const read = (n, defs) => () => manaUi.readNode(n, defs);
  it('a node has no look of its own: a style prop points at the theme', () => {
    expect(read({ use: 'text', props: { value: 'x', color: '#f00' } })).toThrow(/no look of its own; the theme dresses it/);
    expect(read({ use: 'window', style: 'border:0' })).toThrow(/theme dresses/);
  });
  it('names what exists when a component, a prop, a verb or a child is wrong', () => {
    expect(read({ use: 'menuu' })).toThrow(/is a component \(screen, window/);
    expect(read({ use: 'text', props: { value: 'x', size: 3 } })).toThrow(/text takes value, role/);
    expect(read({ use: 'text', props: {} })).toThrow(/value is needed/);
    expect(read({ use: 'awareness', props: { state: 'angry' } })).toThrow(/one of: unaware, suspicious/);
    expect(read({ use: 'button', props: { label: 'x' }, on: { change: {} } })).toThrow(/button answers accept/);
    expect(read({ use: 'text', props: { value: 'x' }, children: [txt('y')] })).toThrow(/holds no children/);
    expect(read({ use: 'tabs', children: [txt('y')] })).toThrow(/is a tab/);
    expect(read({ use: 'hud', children: [txt('y')] })).toThrow(/is a region/);
    expect(read({ use: 'list', props: { rows: [], row: { use: 'nope' } } })).toThrow(/props\.row\.use 'nope'/);
  });
  it('a def is a composition: params replaced, a prop it does not take refused', () => {
    const defs = { chip: { params: ['what'], node: { use: 'text', props: { value: { param: 'what' }, role: 'label' } } } };
    expect(manaUi.readNode({ use: 'chip', props: { what: 'Lv 3' } }, defs)).toMatchObject({ use: 'text', props: { value: 'Lv 3', role: 'label' } });
    expect(read({ use: 'chip', props: { who: 1 } }, defs)).toThrow(/chip takes what/);
    expect(() => manaUi.readSpec({ screens: { a: screen([]) }, defs: { list: { node: {} } } })).toThrow(/component's name/);
    expect(() => manaUi.readSpec({ screens: { a: { use: 'window' } } })).toThrow(/is a screen/);
  });
});

describe('mana-ui: props down and state in three places', () => {
  it('a detail reads the row its list has picked, on the binding the game gave', () => {
    const rt = manaUi.runtime(withIdioms({ start: 'p', screens: { p: { use: 'party-screen', props: { title: 'Party', party: { bind: 'party' } } } } }), host({ party: SAMPLE_STATE.party }));
    const first = SAMPLE_STATE.party[0], second = SAMPLE_STATE.party[1];
    expect(rt.view()).toContain(first.cls);
    rt.press('down');
    expect(rt.view()).toContain(second.cls);
    expect(rt.view()).not.toContain(`>${first.cls}<`);
  });
  it('a bound input asks the host to set the game\'s value and shows what the host holds; a binding\'s path may be a row\'s', () => {
    const S = { cfg: { sound: 1 } }, log = [];
    const rt = run(screen([{ use: 'each', props: { rows: [{ label: 'Sound', var: 'cfg.sound' }], row: { use: 'field', props: { kind: 'toggle', label: { item: 'label' }, value: { bind: { item: 'var' } } } } } }]), S, log);
    rt.press('accept');
    expect(log.map((x) => x.e)).toEqual([{ set: 'cfg.sound', to: 0 }]);
    expect(rt.view()).toContain('data-on="no"');
    const lit = run(screen([{ use: 'toggle', props: { label: 'Grid', value: false } }]));
    lit.press('accept');
    expect(lit.view()).toContain('data-on="yes"');
  });
  it('a draft is the screen\'s until confirmed: an allocation never passes its points or a row\'s max', () => {
    const log = [], rt = run(screen([{ use: 'allocator', props: { points: 2, rows: [{ id: 'atk', label: 'Attack', value: 5 }, { id: 'mag', label: 'Magic', value: 4, max: 5 }] }, on: { confirm: { emit: 'level-up', allocate: { input: true } } } }]), {}, log);
    press(rt, 'right', 'right', 'right');               // two points, the third refused
    press(rt, 'down', 'right');                          // none left for magic
    press(rt, 'up', 'left', 'down', 'right', 'right');   // one back from attack; magic stops at its max
    press(rt, 'down', 'accept');
    expect(log.map((x) => x.e)).toEqual([{ emit: 'level-up', allocate: { atk: 1, mag: 1 } }]);
  });
  it('a name is typed from a grid: the draft is the screen\'s, done sets the game\'s', () => {
    const S = { name: '' }, log = [], rt = run(screen([{ use: 'textentry', props: { value: { bind: 'name' }, max: 3 } }]), S, log);
    press(rt, 'accept', 'right', 'accept', 'accept', 'accept');   // A, B, B, and a fourth refused by max
    expect(rt.view()).toContain('ABB');
    while (rt.state().kind !== 'char-done') rt.press('down');
    rt.press('accept');
    expect(S.name).toBe('ABB');
  });
  it('a name is typed straight in from a keyboard: its charset and max kept, erased, done as Done does', () => {
    const S = { name: '' }, rt = run(screen([{ use: 'textentry', props: { value: { bind: 'name' }, max: 4 } }, { use: 'button', props: { label: 'x' } }]), S);
    expect(rt.typing()).toBe(true);
    expect(rt.type('ab1 c!d')).toBe(true);   // lower case read as capitals; the digit and the mark not in the letters
    expect(rt.view()).toContain('AB C');
    expect(rt.type('e')).toBe(false);         // past the max
    expect(rt.erase()).toBe(true);
    expect(rt.submit()).toBe(true);
    expect(S.name).toBe('AB');
    while (rt.state().kind !== 'button') rt.press('down');
    expect([rt.typing(), rt.type('a'), rt.erase(), rt.submit()]).toEqual([false, false, false, false]);   // nothing in focus to type into
  });
  it('a name\'s keyboard: pages of capitals, small letters and marks, a pad\'s shoulders turn them and its back erases', () => {
    const S = { name: 'Ash' }, log = [], rt = run(screen([{ use: 'textentry', props: { value: { bind: 'name' }, max: 6, min: 1, charset: 'name' }, on: { done: { emit: 'named', to: { input: true } }, cancel: { emit: 'kept' } } }], { layer: 'modal' }), S, log);
    rt.input('pad', 'xbox');
    press(rt, 'accept');                                  // the draft is the name held: Ash, and A after it
    expect(rt.view()).toContain('AshA');
    press(rt, 'tabNext', 'accept');                       // the small letters' page: the cursor stays on its key
    expect(rt.view()).toContain('AshAa');
    press(rt, 'back');                                    // a pad's back erases what this visit typed
    expect(rt.view()).toContain('AshA<');
    press(rt, 'tabPrev', 'tabPrev', 'accept');            // round to the marks: 0
    expect(rt.view()).toContain('AshA0');
    toKey(rt, 'char-done');
    rt.press('accept');
    expect([S.name, log.map((x) => x.e.emit)]).toEqual(['AshA0', [undefined, 'named']]);
  });
  it('a name\'s keyboard typed straight in keeps its case and marks; min holds done back; cancel leaves the name', () => {
    const S = { name: '' }, log = [], rt = run(screen([{ use: 'textentry', props: { value: { bind: 'name' }, max: 8, min: 2, charset: 'name' }, on: { cancel: { emit: 'kept' } } }]), S, log);
    expect(rt.type('R')).toBe(true);
    expect(rt.submit()).toBe(true);                       // one letter: done refuses (a deny), the draft kept
    expect(S.name).toBe('');
    expect(rt.type("ex O'Hara")).toBe(true);
    expect(rt.view()).toContain('Rex O&#39;Ha');              // its case kept, a mark kept, the max kept
    toKey(rt, 'char-cancel');
    rt.press('accept');
    expect([S.name, log.map((x) => x.e.emit)]).toEqual(['', ['kept']]);
    expect(rt.view()).not.toContain('Rex');               // the draft let go
    expect(rt.submit()).toBe(true);
  });
  it('when and unless draw a node only while their value says so', () => {
    const rt = run(screen([{ use: 'text', props: { value: 'ready' }, when: { bind: 'ok' } }, { use: 'text', props: { value: 'wait' }, unless: { bind: 'ok' } }]), { ok: false });
    expect(rt.view()).toContain('wait');
    expect(rt.view()).not.toContain('ready');
  });
});

describe('mana-ui: function as effects', () => {
  it('a row does its own effect; open, close and back are the runtime\'s, every other effect the host\'s', () => {
    const log = [], items = [{ label: 'Go', then: { open: 'b' } }, { label: 'Quit', then: [{ emit: 'quit' }, { close: true }] }];
    const rt = manaUi.runtime({ start: 'a', screens: { a: screen([{ use: 'list', props: { rows: items }, on: { accept: { item: 'then' } } }]), b: screen([{ use: 'button', props: { label: 'Up' }, on: { accept: { back: true } } }]) } }, host({}, log));
    rt.press('accept');
    expect(rt.state().stack).toEqual(['a', 'b']);
    rt.press('accept');
    expect(rt.state().stack).toEqual(['a']);
    press(rt, 'down', 'accept');
    expect(log.map((x) => x.e)).toEqual([{ emit: 'quit' }, { emit: 'mana:closed' }]);
    expect(log[0].from).toMatchObject({ screen: 'a', verb: 'accept', seat: 0 });
    expect(rt.state().screen).toBe(null);
  });
  it('a disabled row does nothing; a bound carousel sets the next item\'s id; a slider stops at its max', () => {
    const S = { arena: 'b', vol: 9 }, log = [];
    const rt = run(screen([
      { use: 'list', props: { rows: [{ label: 'x', disabled: true, then: { emit: 'x' } }] }, on: { accept: { item: 'then' } } },
      { use: 'carousel', props: { items: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], value: { bind: 'arena' } } },
      { use: 'slider', props: { label: 'Volume', value: { bind: 'vol' }, max: 10 } },
    ]), S, log);
    rt.press('accept');
    press(rt, 'down', 'right', 'down', 'right', 'right');
    expect(log.map((x) => x.e)).toEqual([{ set: 'arena', to: 'c' }, { set: 'vol', to: 10 }, { set: 'vol', to: 10 }]);
  });
});

describe('mana-ui: focus', () => {
  it('a grid moves in two directions and leaves by its edge', () => {
    const rt = run(screen([{ use: 'grid', props: { cells: ['a', 'b', 'c', 'd', 'e'], columns: 3 } }, { use: 'button', props: { label: 'After' } }]));
    press(rt, 'right', 'down');
    expect(rt.view()).toMatch(/data-st="focus"[^>]*>e<|>e<\/span><\/div>/);
    rt.press('down');
    expect(rt.state().kind).toBe('button');
  });
  it('tabs turn on [ and ]; the state says which is open', () => {
    const rt = run(screen([{ use: 'tabs', children: ['A', 'B', 'C'].map((label) => ({ use: 'tab', props: { label }, children: [txt(label)] })) }]));
    expect(rt.state().tabs).toEqual([0]);
    press(rt, 'tabNext', 'tabNext');
    expect(rt.state().tabs).toEqual([2]);
    rt.press('tabNext');
    expect(rt.state().tabs).toEqual([0]);
  });
  it('a long list scrolls with the focus, saying how much is above and below', () => {
    const rt = run(screen([{ use: 'list', props: { rows: ['a', 'b', 'c', 'd', 'e', 'f'], visible: 3 } }]));
    expect(rt.view()).toContain('▼ 3 more');
    press(rt, 'down', 'down', 'down', 'down');
    expect(rt.view()).toContain('▲ 2 more');
    expect((rt.view().match(/class="mana-row"/g) || []).length).toBe(3);
  });
  it('a tree lays nodes in tiers by what they require; a locked node is read, not taken', () => {
    const log = [], nodes = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', requires: ['a'] }, { id: 'c', name: 'C', requires: ['b'], state: 'locked' }];
    const rt = run(screen([{ use: 'tree', props: { nodes }, on: { accept: { emit: 'learn', skill: { item: 'id' } } } }]), {}, log);
    expect((rt.view().match(/class="mana-tier"/g) || []).length).toBe(3);
    press(rt, 'right', 'accept', 'right', 'accept');
    expect(log.map((x) => x.e)).toEqual([{ emit: 'learn', skill: 'b' }]);
  });
  it('a seat\'s own pick reads the row that seat is on, the path built from data', () => {
    const rows = [{ name: 'Ayla' }, { name: 'Rook' }];
    const rt = run(screen([
      { use: 'grid', id: 'roster', props: { cells: rows, columns: 2 } },
      { use: 'each', props: { rows: [{ seat: 1 }, { seat: 2 }], row: { use: 'text', props: { value: { pick: { format: 'roster@{seat}.name' } } } } } },
    ], { seats: 2 }));
    rt.press('right', 1);
    expect(rt.view()).toMatch(/Ayla<\/span><span[^>]*>Rook/);
  });
  it('left and right cross the panes of a split, landing on the active row', () => {
    const rt = run(screen([{ use: 'split', children: [
      { use: 'list', id: 'l', props: { rows: ['a', 'b', 'c'] } },
      { use: 'button', props: { label: 'Detail' } },
    ] }]));
    press(rt, 'down', 'right');
    expect(rt.state().kind).toBe('button');
    rt.press('left');
    expect(rt.state()).toMatchObject({ kind: 'row', focus: 1 });
  });
  it('a list id is its screen\'s: two screens with one id each read their own', () => {
    const scr = (rows) => screen([{ use: 'list', id: 'l', props: { rows } }, { use: 'text', props: { value: { pick: 'l' } } }]);
    const rt = manaUi.runtime({ start: 'a', screens: { a: scr(['one']), b: scr(['two']) } }, host({}));
    rt.open('b'); rt.press('back');
    expect(rt.view()).toMatch(/one<\/span>(?![\s\S]*two)/);
  });
  it('each seat has its own cursor, and its picks say whose', () => {
    const log = [], rt = run(screen([{ use: 'grid', props: { cells: [{ id: 'x' }, { id: 'y' }], columns: 2 }, on: { accept: { emit: 'pick', seat: { seat: true }, id: { item: 'id' } } } }], { seats: 2 }), {}, log);
    rt.press('right', 1);
    rt.press('accept', 0); rt.press('accept', 1);
    expect(rt.state().seats).toEqual({ 0: 0, 1: 1 });
    expect(log.map((x) => x.e)).toEqual([{ emit: 'pick', seat: 0, id: 'x' }, { emit: 'pick', seat: 1, id: 'y' }]);
    expect(rt.press('accept', 2)).toBe(false);
    expect(rt.view()).toContain('data-seats="2"');
  });
});

describe('mana-ui: in game', () => {
  it('the HUD is drawn under the stack, takes no focus, and places what is over the world by its screen x and y', () => {
    const S = { foes: [{ name: 'A', state: 'alert', x: 0.25, y: 0.5 }, { name: 'B', state: 'unaware', x: 1.4, y: 0.5 }] };
    const spec = { hud: { use: 'hud', children: [
      { use: 'region', props: { at: 'top-left' }, children: [{ use: 'bar', props: { value: 3, max: 4, variant: 'hp' } }] },
      { use: 'anchors', props: { rows: { bind: 'foes' }, row: { use: 'awareness', props: { state: { item: 'state' } } } } },
    ] }, screens: { pause: screen([{ use: 'button', props: { label: 'Resume' } }]) } };
    const rt = manaUi.runtime(spec, host(S)), v = rt.view();
    expect(rt.state().focusables).toBe(0);
    expect(v).toContain('left:25%;top:50%');
    expect(v).toContain('data-state="alert"');
    expect(v).not.toContain('data-state="unaware"');   // off screen: not drawn
    rt.open('pause');
    expect(rt.view().indexOf('mana-hud')).toBeLessThan(rt.view().indexOf('mana-screen'));
    expect(rt.state().focusables).toBe(1);
  });
  it('a passing anchor rises once from where it lands: a row\'s id is its element, so a number that lands again is new', () => {
    const S = { pops: [{ id: 1, x: 0.5, y: 0.5, value: 4 }] }, el = new JSDOM('<div></div>').window.document.querySelector('div');
    const rt = manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'anchors', props: { rows: { bind: 'pops' }, pass: true, row: txt({ item: 'value' }) } }] }, screens: {} }, host(S));
    const m = manaUi.mount(el, rt), first = el.querySelector('.mana-anchor');
    expect(el.querySelector('.mana-anchors').getAttribute('data-pass')).toBe('yes');
    expect(first.getAttribute('data-key')).toBe('a1');
    S.pops = [{ id: 2, x: 0.5, y: 0.5, value: 4 }]; rt.tick(); m.paint();
    expect(el.querySelector('.mana-anchor')).not.toBe(first);   // the same place, the same words: a new number all the same
  });
  it('the lens is a part apart: drawn beside the root, never in it; its effects only; a strike a region round each foe, a new hit a new element', () => {
    const S = { lens: { hits: [{ id: 'f', n: 1, x: 0.6, y: 0.5, r: 0.08, power: 0.7 }] } };
    const rt = manaUi.runtime({ hud: { use: 'hud', children: [] }, lens: { use: 'lens', children: [{ use: 'strike', props: { rows: { bind: 'lens.hits' }, kind: 'ring' } }] }, screens: {} }, host(S));
    expect(rt.view()).not.toContain('mana-lens');
    expect(rt.lensView()).toContain('class="mana-lens"');
    expect(rt.lensView()).toContain('data-key="sf:1"');
    expect(rt.lensView()).toMatch(/left:60%;top:50%;--r:0\.08;--p:0\.7/);
    // (its effects only: a HUD part is not the lens's)
    expect(() => manaUi.readSpec({ lens: { use: 'lens', children: [{ use: 'gauge', props: { value: 1, max: 2 } }] }, screens: {} })).toThrow(/one of the lens's effects \(strike\)/);
    // (mounted apart, it plays again on a new hit: a new element)
    const el = new JSDOM('<div></div>').window.document.querySelector('div'), m = manaUi.mount(el, rt, { part: 'lens', tick: true });
    const first = el.querySelector('.mana-struck');
    expect(first.getAttribute('data-key')).toBe('sf:1');
    S.lens.hits = [{ ...S.lens.hits[0], x: 0.61 }]; m.paint();
    expect(el.querySelector('.mana-struck')).toBe(first);   // the same hit followed: the same element, moved
    S.lens.hits = [{ ...S.lens.hits[0], n: 2 }]; m.paint();
    expect(el.querySelector('.mana-struck')).not.toBe(first);
    // (at most `most` at once, the latest kept; none without a lens)
    const many = manaUi.runtime({ lens: { use: 'lens', children: [{ use: 'strike', props: { rows: Array.from({ length: 9 }, (_, i) => ({ id: i, n: 1, x: 0.5, y: 0.5, r: 0.05 })), most: 3 } }] }, screens: {} }, host({}));
    expect(many.lensView().match(/mana-struck/g)).toHaveLength(3);
    expect(many.lensView()).toContain('data-key="s8:1"');
    expect(manaUi.runtime({ screens: {} }, host({})).lensView()).toBe('');
  });
  it('the lens\'s sheet never isolates its root, opens a hole for the body, and moves by opacity and scale alone', () => {
    const css = lensCss('.L'), root = css.match(/^\.L\{([^}]*)\}/m)[1];
    for (const w of ['z-index', 'contain', 'container', 'opacity', 'transform', 'filter', 'isolation', 'mix-blend']) expect(root).not.toContain(w);
    // (the band's element is 2.4 bodies across each way: its mask's hole must reach the body's edge)
    const hole = Number(css.match(/radial-gradient\(closest-side,transparent 0 (\d+)%/)[1]) / 100;
    expect(hole * 2.4).toBeGreaterThanOrEqual(0.95);
    for (const f of css.match(/@keyframes mana-lens-[a-z]+\{.*\}\}/g)) for (const [, prop] of f.matchAll(/[{;]([a-z-]+):/g)) expect(['opacity', 'scale']).toContain(prop);
    expect(css).toMatch(/\.L\[data-flash=reduced\] \.mana-struck\[data-kind=ink\]/);
    expect(css).toMatch(/\.L\[data-clock=held\] \.mana-struck\{animation-play-state:paused\}/);
  });
  it('a screen effect plays once a trigger: idle without one, a new element a new trigger, the same moment the same pieces', () => {
    const S = { fx: { win: 0 } }, el = new JSDOM('<div></div>').window.document.querySelector('div');
    const rt = manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'effect', props: { kind: 'confetti', on: { bind: 'fx.win' }, count: 12, tones: ['accent', '#ff00aa'] } }] }, screens: {} }, host(S));
    const m = manaUi.mount(el, rt), fx = () => el.querySelector('.mana-effect');
    expect(fx().getAttribute('data-idle')).toBe('yes');
    expect(fx().querySelectorAll('i')).toHaveLength(0);
    S.fx.win = 1; rt.tick(); m.paint();
    const first = fx();
    expect(first.getAttribute('data-key')).toBe('fx1');
    expect(first.getAttribute('aria-hidden')).toBe('true');
    expect(first.querySelectorAll('i')).toHaveLength(12);
    expect(first.querySelector('i').getAttribute('style')).toMatch(/--c:var\(--mana-accent\)/);
    expect(first.querySelectorAll('i')[1].getAttribute('style')).toMatch(/--c:#ff00aa/);
    S.fx.win = 2; rt.tick(); m.paint();
    expect(fx()).not.toBe(first);   // a new trigger: a new element, so its animation plays again
    // (its own dice: the same trigger throws the same pieces, another another)
    const draw = (on, seed = 1) => manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'effect', props: { on, seed, count: 8 } }] }, screens: {} }, host({})).view();
    expect(draw('a')).toBe(draw('a'));
    expect(draw('a')).not.toBe(draw('b'));
    expect(draw('a', 2)).not.toBe(draw('a'));
  });
  it('a screen effect is kept within bounds: its pieces at most EFFECT_MAX, a flash one piece, a loop with no trigger', () => {
    const one = (props) => { const el = new JSDOM('<div></div>').window.document.querySelector('div'); manaUi.mount(el, manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'effect', props }] }, screens: {} }, host({}))); return el.querySelector('.mana-effect'); };
    expect(one({ on: 1, count: 10000 }).querySelectorAll('i')).toHaveLength(160);
    expect(one({ kind: 'flash', on: 1 }).querySelectorAll('i')).toHaveLength(1);
    expect(one({ kind: 'petals', loop: true }).getAttribute('data-loop')).toBe('yes');
    expect(Object.keys(manaUi.EFFECTS)).toEqual(expect.arrayContaining(['confetti', 'streamers', 'sparkles', 'burst', 'petals', 'flash']));
  });
  it('a screen effect never touches play: it catches no pointer, is laid out alone, moves by transform and opacity, and stays home under less motion', () => {
    const css = manaCss('.r');
    expect(css).toMatch(/\.r \.mana-effect\{position:absolute;inset:0;pointer-events:none;overflow:hidden;contain:strict;/);
    // (its motions change transform and opacity alone: the compositor's, no layout and no paint a frame)
    const frames = css.match(/@keyframes mana-fx-[a-z]+\{.*?\}\}/g);
    expect(frames.length).toBeGreaterThanOrEqual(8);
    for (const f of frames) for (const [, prop] of f.matchAll(/[{;]([a-z-]+):/g)) expect(['transform', 'opacity']).toContain(prop);
    expect(css).toMatch(/\.r\[data-motion=reduced\] \.mana-effect:not\(\[data-kind=flash\]\) i\{display:none\}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\.r \.mana-effect:not\(\[data-kind=flash\]\) i\{display:none\}\}/);
  });

  it('the HUD reads a screen\'s pick in the frame the screen picks it (the target in focus, marked over its head)', () => {
    const S = { foes: [{ id: 'a', x: 0.3, y: 0.5, aim: { a: true } }, { id: 'b', x: 0.7, y: 0.5, aim: { b: true } }] };
    const spec = { hud: { use: 'hud', children: [{ use: 'anchors', props: { rows: { bind: 'foes' }, row: { use: 'stack', children: [{ use: 'badge', props: { value: '▼' }, when: { pick: { format: 'targets.aim.{id}' } } }] } } }] },
      screens: { aim: screen([{ use: 'list', id: 'targets', props: { rows: { bind: 'foes' } } }]) } };
    const rt = manaUi.runtime(spec, host(S));
    rt.open('aim');
    const marked = () => [...rt.view().matchAll(/data-key="a(\w)"[^>]*><div[^>]*>(<span class="mana-badge")?/g)].filter((m) => m[2]).map((m) => m[1]);
    expect(marked()).toEqual(['a']);
    rt.press('down');
    expect(marked()).toEqual(['b']);
  });
  it('a bar without its numbers is read by its length alone (a foe\'s health)', () => {
    const view = (numbers) => manaUi.runtime({ start: 'a', screens: { a: screen([{ use: 'bar', props: { value: 3, max: 4, variant: 'hp', numbers } }]) } }, host({})).view();
    expect(view(true)).toContain('3/4');
    expect(view(false)).not.toContain('3/4');
    expect(view(false)).toContain('width:75%');
    // (its figures whole: a value a blow took a fraction off rounded up, never a float's tail)
    const frac = manaUi.runtime({ start: 'a', screens: { a: screen([{ use: 'bar', props: { value: 66.69999999999999, max: 75, variant: 'boss', numbers: true } }]) } }, host({})).view();
    expect(frac).toContain('67/75'); expect(frac).not.toContain('66.69');
  });
  it('an anchor\'s row may say its point in the game\'s world, for a surface that is the world (a headset)', () => {
    const rt = manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'anchors', props: { rows: [{ id: 'a', x: 0.5, y: 0.5, world: [1.23456, -2, 3] }, { id: 'b', x: 0.2, y: 0.5 }], row: txt('x') } }] }, screens: {} }, host({}));
    expect(rt.view()).toContain('data-key="aa" data-world="1.235,-2,3"');
    expect(rt.view()).toMatch(/data-key="ab" style=/);
  });
  it('a HUD region\'s place may be bound: the part moves to the corner the game names', () => {
    const S = { at: 'bottom-right' }, spec = { hud: { use: 'hud', children: [{ use: 'region', props: { at: { bind: 'at' } }, children: [txt('Foes')] }] }, screens: {} };
    const rt = manaUi.runtime(spec, host(S));
    expect(rt.view()).toMatch(/class="mana-place" data-at="bottom-right"/);
    S.at = 'top-left'; rt.tick();
    expect(rt.view()).toMatch(/class="mana-place" data-at="top-left"/);
  });
  it('a frame re-renders only when a value it read has changed', () => {
    const S = { hp: 10 }, rt = manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'region', props: { at: 'top' }, children: [{ use: 'bar', props: { value: { bind: 'hp' }, max: 40, variant: 'hp' } }] }] }, screens: {} }, host(S));
    expect(rt.tick()).toBe(false);
    S.hp = 2;
    expect(rt.tick()).toBe(true);
    expect(rt.view()).toContain('data-low="yes"');
  });
});

describe('mana-ui: the live game', () => {
  const hudOf = (children, S = {}) => manaUi.runtime({ hud: { use: 'hud', children }, screens: {} }, host(S));
  const at = (c) => ({ use: 'region', props: { at: 'top' }, children: [c] });
  it('a fighter\'s bar shows the chip of the last hit, and the second fighter\'s fills from the right', () => {
    const v = hudOf([at({ use: 'bar', props: { value: 6, max: 10, ghost: 8, dir: 'rtl' } })]).view();
    expect(v).toContain('data-dir="rtl"');
    expect(v).toContain('<u style="width:80%"></u>');
    // (healing leaves no chip: it sits wholly under the fill, so it drains rather than vanishing)
    expect(hudOf([at({ use: 'bar', props: { value: 6, max: 10, ghost: 4 } })]).view()).toContain('<u style="width:60%"></u>');
  });
  it('what is off screen is held at the edge with an arrow toward it; what is on screen is not', () => {
    const v = hudOf([{ use: 'edges', props: { markers: [{ x: 1.4, y: 0.5, kind: 'goal' }, { x: 0.5, y: -0.2, kind: 'foe' }, { x: 0.4, y: 0.4, kind: 'ally' }] } }]).view();
    expect(v).toContain('left:97%;top:50%');
    expect(v).toMatch(/→★/);
    expect(v).toMatch(/↑✕/);
    expect(v).not.toContain('data-kind="ally"');
  });
  it('harm\'s bearing becomes an arc of the ring, turned toward it, fading as it ages', () => {
    const v = hudOf([{ use: 'threat', props: { markers: [{ bearing: 90 }, { bearing: 180, fade: 0.4 }] } }]).view();
    expect(v).toContain('<span class="mana-arc" style="transform:rotate(90deg)"></span>');
    expect(v).toContain('transform:rotate(180deg);opacity:0.4');
  });
  it('a shooter\'s readouts: the magazine is a figure and a belt that says low, empty and reloading; the screen\'s edge is the peril', () => {
    const mag = (props) => hudOf([at({ use: 'magazine', props: { name: 'Carbine', size: 30, reserve: 90, ...props } })]).view();
    const full = mag({ rounds: 30 });
    expect(full).toMatch(/<span class="mana-num">30<\/span><span class="mana-reserve">90<\/span>/);
    expect((full.match(/<i><\/i>/g) || []).length).toBe(30);
    expect(full).not.toContain('mana-call');
    // a quarter left: low, the spent rounds hollow, and said; none: reload; reloading: said, and not low
    const low = mag({ rounds: 6 });
    expect(low).toContain('data-low="yes"');
    expect((low.match(/data-spent="yes"/g) || []).length).toBe(24);
    expect(low).toContain('>Low ammo<');
    expect(mag({ rounds: 0 })).toMatch(/data-empty="yes".*>Reload</);
    expect(mag({ rounds: 0, reloading: true })).toMatch(/data-reloading="yes".*>Reloading</);
    expect(mag({ rounds: 0, reloading: true })).not.toContain('data-empty');
    // its wireframe by its name (or the gun it names), its rounds the ones it names; a blade counts nothing
    expect(full).toContain('data-gun="carbine"');
    expect(full).toContain('<i aria-hidden="true" class="mana-sil"></i>');
    expect(mag({ rounds: 5, size: 8, gun: 'Shotgun', round: 'shell' })).toMatch(/data-gun="shotgun".*class="mana-belt" data-round="shell"/);
    const blade = hudOf([at({ use: 'magazine', props: { name: 'Knife', rounds: 0 } })]).view();
    expect(blade).toContain('data-gun="knife"');
    expect(blade).not.toMatch(/mana-rounds|mana-call|data-empty/);
    // a drum past sixty is one track, not a belt
    expect(mag({ rounds: 50, size: 100 })).toMatch(/mana-track"><i style="width:50%"/);
    const peril = (level) => hudOf([{ use: 'peril', props: { level } }]).view();
    expect(peril(0.5)).toContain('style="--mana-peril:0.5"');
    expect(peril(0.5)).not.toContain('data-high');
    expect(peril(0.9)).toContain('data-high="yes"');
    expect(peril(4)).toContain('--mana-peril:1"');
  });
  it('a charge is a ring that fills, glows ready and drains active; a wheel lays what is carried at its buttons, the one in hand named in the middle', () => {
    const ch = hudOf([at({ use: 'charge', props: { value: 0.42, state: 'ready', icon: 'clock', label: 'Dodge' } })]).view();
    expect(ch).toContain('data-state="ready" style="--r:0.42"');
    expect(ch).toContain('>Dodge<');
    const wh = hudOf([at({ use: 'wheel', props: { title: 'hold RB', rows: [{ name: 'Knife', at: 0, key: 'Y' }, { name: 'Carbine', at: 270, key: 'X', count: '24 / 90', on: true, sub: 'auto' }] } })]).view();
    // (the top slot at the ring's top, the left one at its left; the one in hand lit, its name in the hub)
    expect(wh).toMatch(/data-gun="knife" style="left:50%;top:10%"/);
    expect(wh).toMatch(/data-gun="carbine" data-on="yes" style="left:10%;top:50%"/);
    expect(wh).toMatch(/class="mana-whub"><span class="mana-caption">hold RB<\/span><span class="mana-name">Carbine<\/span><span class="mana-caption">auto<\/span>/);
  });
  it('a part whose `when` is a param left out is never drawn, and nothing it would need is asked of it', () => {
    const spec = { start: 's', defs: { 'note-card': { params: ['note'], node: { use: 'stack', children: [{ use: 'text', props: { value: 'x' } }, { use: 'text', props: { value: { param: 'note' } }, when: { param: 'note' } }] } } }, screens: { s: { use: 'screen', children: [{ use: 'note-card' }] } } };
    expect(() => manaUi.readSpec(spec)).not.toThrow();
    expect(manaUi.runtime(spec, host({})).view()).not.toContain('undefined');
  });
  it('a pick that is a gun shows its wireframe beside its name; an endless gun says ∞ and is never low', () => {
    const spec = withIdioms({ start: 's', screens: { s: { use: 'pick-screen', props: { title: 'Street', ask: 'Choose your gun', chosen: [], rows: [{ id: 'spread', name: 'Spread', gun: 'spread', then: { emit: 'x' } }, { id: 'flame', name: 'Flame', gun: 'flame', then: { emit: 'y' } }] } } } });
    const v = manaUi.runtime(spec, host({})).view();
    expect(v).toContain('data-gun="spread"');
    expect(v).toContain('data-gun="flame"');
    const side = hudOf([at({ use: 'magazine', props: { gun: 'sidearm', rounds: 0, endless: true } })]).view();
    expect(side).toContain('>∞<');
    expect(side).not.toMatch(/data-empty|data-low|mana-belt/);
  });
  it('a radar is a scope: a bezel, the wedge ahead, north on the bezel; a region may rest, or sit on a scrim', () => {
    const v = hudOf([{ use: 'region', props: { at: 'top-left', variant: 'scrim', rest: true }, children: [{ use: 'minimap', props: { shape: 'round', scope: true, north: 90, markers: [{ x: 0.5, y: 0.1, kind: 'foe' }] } }] }]).view();
    expect(v).toContain('data-rest="yes" data-variant="scrim"');
    expect(v).toContain('data-scope="yes" data-shape="round"><span class="mana-bezel"><i class="mana-cone"></i><b class="mana-north" style="transform:rotate(90deg)"><span style="transform:rotate(-90deg)">N</span>');
    expect(hudOf([{ use: 'region', props: { at: 'top-left' }, children: [{ use: 'minimap', props: {} }] }]).view()).not.toContain('mana-bezel');
    // (a map under it: the picture, its point at the middle, turned about it; none without one)
    const mapped = hudOf([{ use: 'region', props: { at: 'top-left' }, children: [{ use: 'minimap', props: { shape: 'round', scope: true, plan: { src: 'data:image/svg+xml,x', x: 0.25, y: 0.75, size: 2, turn: -90 } } }] }]).view();
    expect(mapped).toContain('mana-planclip');
    expect(mapped).toMatch(/width:200%;height:200%;left:0%;top:-100%;transform-origin:25% 75%;transform:rotate\(-90deg\)/);
    expect(hudOf([{ use: 'region', props: { at: 'top-left' }, children: [{ use: 'minimap', props: { scope: true } }] }]).view()).not.toContain('mana-planclip');
    // a marker with a fan: what it sees, drawn under it as a wedge cut to the fan, in its state; a plain marker has none
    const seen = hudOf([{ use: 'region', props: { at: 'top-left' }, children: [{ use: 'minimap', props: { shape: 'round', scope: true, markers: [{ x: 0.5, y: 0.2, kind: 'foe', state: 'search', fan: [[0.5, 0.2], [0.4, 0.4], [0.6, 0.4]] }, { x: 0.2, y: 0.2, kind: 'foe' }] } }] }]).view();
    expect(seen).toContain('mana-sight');
    expect(seen).toContain('data-state="search"');
    expect(seen).toContain('clip-path:polygon(50% 20%,40% 40%,60% 40%)');
    expect(seen.split('mana-sight').length - 1).toBe(1);
  });
  it('a table marks your row by a shape; a slot shows its key, cooldown and the one in hand; a dial turns with its value', () => {
    const t = hudOf([at({ use: 'table', props: { columns: ['name', { key: 'score', align: 'right' }], rows: [{ name: 'A', score: 3 }, { name: 'B', score: 2, self: true }] } })]).view();
    expect(t).toMatch(/<tr data-mark="yes"><td>B<\/td><td data-align="right">2<\/td>/);
    const sl = hudOf([at({ use: 'slot', props: { name: 'Fire Bolt', key: 'E', cooldown: 0.25, active: true } })]).view();
    expect(sl).toContain('data-active="yes"');
    expect(sl).toContain('height:25%');
    expect(sl).toContain('>E<');
    expect(hudOf([at({ use: 'gauge', props: { value: 120, max: 240 } })]).view()).toContain('rotate(0deg)');
  });
  it('a craft\'s shields are read off its plan, no words: each side\'s share and the hull\'s, a spent side marked, the plan its mask', () => {
    const v = hudOf([at({ use: 'shields', props: { fore: 6, aft: 0, max: 8, hull: 3, hullMax: 12, shape: 'M50 5 L90 90 L10 90 Z' } })]).view();
    expect(v).toContain('--f:0.75;--a:0;--h:0.25');
    expect(v).toContain('data-aft="down"');
    expect(v).not.toContain('data-fore=');
    expect(v).toContain('data-hull="low"');
    expect(v).toMatch(/mask-image:url\(&quot;data:image\/svg\+xml,[^"]*M50%205%20L90%2090/);
    expect((v.match(/mana-sh-arc/g) || []).length).toBe(2);
    expect(v).not.toMatch(/>[a-z]/i);                                  // no words drawn
    // a craft with no shields: the plan alone; a shape is only its path's letters (nothing else reaches the image)
    const n = hudOf([at({ use: 'shields', props: { hull: 12, hullMax: 12, shape: 'M0 0 L9 9 Z<script>' } })]).view();
    expect(n).toContain('data-shields="none"');
    expect(n).not.toContain('mana-sh-arc');
    expect(n).toContain('d%3D&#39;M0%200%20L9%209%20Zsct&#39;');   // the path's letters and figures only: no tag reaches the image
  });
  it('a generator and its feeds: the core filling to the tick and beating as each lands, a conduit each by its share, a gauge each, a full and a redirected one marked', () => {
    const feeds = [{ id: 'lasers', share: 0.75, fill: 1, got: 0 }, { id: 'shields', share: 0.5, fill: 0.4, got: 1, spill: true }, { id: 'engines', share: 0, fill: 0.5, got: 0 }];
    const v = hudOf([at({ use: 'power', props: { phase: 0.25, pulse: 3, feeds } })]).view();
    expect(v).toContain('--ph:0.25');
    expect(v).toContain('data-beat="b"');
    expect(v).toContain('--s:0.75;--f:1;--g:0');
    const feed = (id) => (v.match(new RegExp(`<span class="mana-pw-feed"[^>]*data-id="${id}"[^>]*>`)) || [''])[0];
    expect(feed('lasers')).toContain('data-full="yes"');
    expect(feed('shields')).toContain('data-spill="yes"');
    expect(feed('engines')).toContain('data-off="yes"');
    expect(feed('lasers')).not.toContain('data-spill');
    // a feed's routing as pips, where given
    const pv = hudOf([at({ use: 'power', props: { feeds: [{ id: 'lasers', share: 0.75, pips: 3, max: 4, fill: 0.5 }] } })]).view();
    expect(pv).toContain('<span class="mana-pw-pips">●●●○</span>');
    expect(v).not.toContain('mana-pw-pips');
    expect((v.match(/mana-pw-pool/g) || []).length).toBe(3);
    // the next tick swaps the beat, so its pulse starts over; before any tick, no beat
    expect(hudOf([at({ use: 'power', props: { phase: 0, pulse: 4, feeds } })]).view()).toContain('data-beat="a"');
    expect(hudOf([at({ use: 'power', props: { phase: 0.5, feeds } })]).view()).not.toContain('data-beat');
  });
  it('a hud holds regions and layers only; a screen lays its own parts out in regions over the held game', () => {
    expect(() => manaUi.readNode({ use: 'hud', children: [{ use: 'gauge', props: { value: 1, max: 2 } }] })).toThrow(/a region .* or a layer \(anchors, edges, threat, peril, letterbox, effect\)/);
    const rt = run(screen([{ use: 'region', props: { at: 'bottom-left' }, children: [{ use: 'list', props: { rows: [{ label: 'Attack', active: true }, { label: 'Guard' }] } }] }]));
    expect(rt.view()).toContain('class="mana-region" data-at="bottom-left"');
    rt.press('down');
    expect(rt.view()).toMatch(/data-st="active"[^>]*>.*Attack/);   // the data's own active row, beside the focus
  });
});

describe('mana-ui: sides, leads and the menu\'s hold', () => {
  it('a row, a table row or a badge with a side draws its chip; a row\'s lead marks its leading cell', () => {
    const v = run(screen([
      { use: 'list', props: { rows: [{ label: 'North', side: 0 }, { label: 'South', side: 1 }] } },
      { use: 'table', props: { columns: ['words', 'c0', 'c1'], rows: [{ words: 'goals', c0: '2', c1: '1', lead: 'c0', side: 1 }] } },
      { use: 'badge', props: { value: '2', side: 9 } },
    ])).view();
    expect(v).toContain('<i class="mana-chip" data-side="0"></i>');
    expect(v).toMatch(/<td><i class="mana-chip" data-side="1"><\/i>goals<\/td><td data-lead="yes">2<\/td><td>1<\/td>/);
    expect(v).toContain('data-side="7"');   // a side past the eighth is the eighth's chip
  });
  it('a covered page knows which HUD parts its coverage draws instead', () => {
    const covered = Object.keys(IDIOMS).find((k) => IDIOMS[k].coverage), plain = Object.keys(IDIOMS).find((k) => IDIOMS[k].kind === 'hud' && !IDIOMS[k].coverage);
    expect(coverageOverlap({ hud: { use: 'hud', children: [{ use: plain }, { use: covered }] } })).toEqual([covered]);
    expect(coverageOverlap({ screens: {} })).toEqual([]);
  });
  it('mount is a view: it reads no device, and holds the page while a screen is up', () => {
    const listeners = [], was = globalThis.window;
    globalThis.window = { addEventListener: (type) => listeners.push(type) };
    try {
      const rt = manaUi.runtime({ screens: { p: screen([{ use: 'button', props: { label: 'Resume' } }]) } }, host({}));
      const el = new JSDOM('<div></div>').window.document.querySelector('div'), add = el.addEventListener.bind(el);
      el.on = []; el.addEventListener = (t, f) => { el.on.push(t); add(t, f); };
      const m = manaUi.mount(el, rt);
      expect(listeners).toEqual([]);   // no key, no pad: the controls layer's
      expect(el.on.every((t) => t.startsWith('pointer'))).toBe(true);   // its own widgets under a pointer only
      rt.open('p'); m.paint();
      expect(window.__mojMenuOpen).toBe(true);
      rt.close(); m.paint();
      expect(window.__mojMenuOpen).toBe(false);
    } finally { globalThis.window = was; }
  });
});

describe('mana-ui: selection by touch and by cursor', () => {
  it('the input in use is on the root: keys and a pad move a cursor, a finger or a mouse select; a phone\'s long list scrolls whole', () => {
    const rt = run(screen([{ use: 'list', props: { rows: ['a', 'b', 'c', 'd', 'e', 'f'], visible: 3 } }]));
    expect(rt.view()).toContain('▼ 3 more');
    rt.input('touch');
    expect(rt.view()).toContain('data-input="touch"');
    expect((rt.view().match(/class="mana-row"/g) || []).length).toBe(6);
    expect(() => rt.input('voice')).toThrow(/keys, pad, xr, touch, mouse/);
  });
  it('a tap does what it lands on at once; a row with a detail beside it is selected first, done on the second tap', () => {
    const log = [], rt = run(screen([
      { use: 'split', children: [{ use: 'list', props: { rows: [{ label: 'Tonic', then: { emit: 'use' } }, { label: 'Ether', then: { emit: 'use2' } }] }, on: { accept: { item: 'then' } } }, { use: 'text', props: { value: 'detail' } }] },
      { use: 'button', props: { label: 'Close' }, on: { accept: { emit: 'close-it' } } },
    ]), {}, log);
    rt.input('touch');
    expect(rt.view()).not.toContain('data-st="focus"');   // nothing shows selected before a tap
    rt.point(1, 0.5);
    expect(rt.state().focus).toBe(1);
    expect(rt.view()).toContain('data-st="focus"');
    expect(log).toEqual([]);
    rt.point(1, 0.5);
    rt.point(2, 0.5);
    expect(log.map((x) => x.e)).toEqual([{ emit: 'use2' }, { emit: 'close-it' }]);
  });
  it('a slider takes the value under the finger; a stepper\'s ends turn it and its middle does it; a switch flips', () => {
    const S = { vol: 5, lvl: 'Normal', snd: 1 }, log = [], rt = run(screen([
      { use: 'slider', props: { label: 'Volume', value: { bind: 'vol' }, min: 0, max: 10 } },
      { use: 'cycler', props: { label: 'Level', options: ['Easy', 'Normal', 'Hard'], value: { bind: 'lvl' } } },
      { use: 'toggle', props: { label: 'Sound', value: { bind: 'snd' } } },
    ]), S, log);
    rt.point(0, 0.81); rt.point(1, 0.05); rt.point(1, 0.5); rt.point(2, 0.5);
    expect(log.map((x) => x.e)).toEqual([{ set: 'vol', to: 8 }, { set: 'lvl', to: 'Easy' }, { set: 'lvl', to: 'Normal' }, { set: 'snd', to: 0 }]);
    expect(rt.view()).toContain('class="mana-switch"');
  });
  it('a legend and a prompt print the glyph of the control in hand; a finger needs no legend', () => {
    const rt = run(screen([{ use: 'legend', props: { rows: [{ action: 'accept', label: 'pick' }, 'back'] } }, { use: 'prompt', props: { action: 'interact', label: 'Open' } }]));
    rt.glyphs({ keys: { accept: 'Enter', back: 'Esc', interact: 'E' }, pad: { xbox: { accept: 'A', back: 'B', interact: 'X' }, playstation: { accept: '✕', back: '◯', interact: '□' } } });
    expect(rt.view()).toMatch(/>Enter<.*>pick<.*>Esc<.*>back<.*>E<\/span><span>Open/);
    rt.input('pad', 'playstation');
    expect(rt.view()).toMatch(/>✕<.*>◯<.*>□</);
    rt.input('touch');
    expect(rt.view()).not.toContain('mana-legend');
  });
  it('a HUD\'s button or slot with an accept is a tap (pause, a skill), and takes no focus', () => {
    const log = [], spec = { hud: { use: 'hud', children: [{ use: 'region', props: { at: 'top-right' }, children: [{ use: 'button', props: { label: '❚❚' }, on: { accept: { open: 'pause' } } }, { use: 'slot', props: { name: 'Dash', key: 'Q' }, on: { accept: { emit: 'dash' } } }] }] }, screens: { pause: screen([{ use: 'button', props: { label: 'Resume' } }]) } };
    const rt = manaUi.runtime(spec, host({}, log));
    expect(rt.state().focusables).toBe(0);
    expect(rt.view()).toContain('data-tap="1"');
    rt.hudTap(1);
    expect(log.map((x) => x.e)).toEqual([{ emit: 'dash' }]);
    rt.hudTap(0);
    expect(rt.state().screen).toBe('pause');
  });
});

describe('mana-ui: motion that means something', () => {
  const hudOf = (...parts) => ({ use: 'hud', children: [{ use: 'region', props: { at: 'top-left' }, children: parts }] });
  const live = (hud, state, extra = {}) => manaUi.runtime({ hud, screens: {} }, { ...host(state), ...extra });
  it('a value that changed says so once, its direction and its gain; never on the first draw', () => {
    const st = { gold: 10 }, rt = live(hudOf({ use: 'counter', props: { label: 'Gold', value: { bind: 'gold' } } }), st);
    expect(rt.view()).not.toContain('data-ch');                      // what was there is not news
    st.gold = 13; rt.tick();
    expect(rt.view()).toMatch(/data-ch="up" data-key="ch1">13<s class="mana-gain">\+3</);
    st.gold = 5; rt.tick();
    expect(rt.view()).toMatch(/data-ch="down" data-key="ch2">5<s class="mana-gain">−8</);   // a new key replays it
    rt.tick();
    expect(rt.view()).toContain('data-key="ch2"');                   // nothing changed: the same mark, nothing replays
  });
  it('a word that changed is new; a screen opened again shows what is there without news', () => {
    const st = { s: 'Idle', n: 1 }, rt = manaUi.runtime({ screens: { a: screen([{ use: 'badge', props: { value: { bind: 's' } } }, { use: 'stat', props: { label: 'N', value: { bind: 'n' } } }]) } }, host(st));
    rt.open('a'); st.s = 'Ready'; rt.tick();
    expect(rt.view()).toMatch(/data-ch="new"/);
    rt.close(); st.n = 2; rt.open('a');
    expect(rt.view()).not.toContain('data-ch');
  });
  it('a row whose id is new rings once; the last move and whose turn the game says, in that side\'s colour', () => {
    const st = { rows: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B', turn: true, side: 2 }] };
    const rt = run(screen([{ use: 'list', props: { rows: { bind: 'rows' } } }]), st);
    expect(rt.view()).not.toContain('data-fresh');
    expect(rt.view()).toContain('data-turn="2"');
    st.rows = [...st.rows, { id: 'c', label: 'C', last: true }]; rt.tick();
    expect((rt.view().match(/data-fresh="yes"/g) || []).length).toBe(1);
    expect(rt.view()).toMatch(/data-fresh="yes" data-id="[^"]+" data-k="2" data-last="yes"/);
    rt.press('down'); // a move draws again: the fresh row stays fresh until the rows change
    expect(rt.view()).toContain('data-fresh="yes"');
    expect(run(screen([{ use: 'badge', props: { value: 'Ayla', turn: true } }])).view()).toContain('data-turn="yes"');
  });
  it('the game\'s clock held holds the HUD; less motion asked is on the root, the sheet keeps the fades', () => {
    const rt = live(hudOf(txt('x')), {});
    rt.hold(true); rt.reduceMotion(true);
    expect(rt.view()).toMatch(/data-clock="held".*data-motion="reduced"/);
    expect(rt.state()).toMatchObject({ held: true, reducedMotion: true });
    rt.hold(false);
    expect(rt.view()).not.toContain('data-clock');
  });
});

describe('mana-ui: one moment at a time, by weight', () => {
  const at = { t: 0 };
  const moments = (rows, extra = {}) => manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'region', props: { at: 'center' }, children: [{ use: 'moments', props: { rows: { bind: 'm' }, hold: 3, read: 1, ...extra } }] }] }, screens: {} }, { read: (p) => manaUi.readPath(rows, p), now: () => at.t });
  const up = (rt) => (rt.view().match(/data-role="display">([^<]*)</) || [])[1] || null;
  it('a weightier moment takes the screen at once; an equal one once read; a lighter one waits its turn', () => {
    at.t = 0;
    const st = { m: [{ id: 1, text: 'Goal' }] }, rt = moments(st);
    expect(up(rt)).toBe('Goal');
    at.t = 0.5; st.m = [...st.m, { id: 2, text: 'Corner', weight: 'minor' }, { id: 3, text: 'Save' }]; rt.tick();
    expect(up(rt)).toBe('Goal');                         // an equal one waits until the one up has been read
    at.t = 1.1; expect(rt.tick()).toBe(true);
    expect(up(rt)).toBe('Save');
    at.t = 1.2; st.m = [...st.m, { id: 4, text: 'Red card', weight: 'decisive' }]; rt.tick();
    expect(up(rt)).toBe('Red card');                     // a weightier one takes it at once
    at.t = 4.3; rt.tick();
    expect(up(rt)).toBe('Corner');                       // the lighter one, its turn come
    at.t = 7.4; rt.tick();
    expect(up(rt)).toBeNull();
  });
  it('a new moment is a new element (its entrance plays); with no clock, the weightiest the game still lists', () => {
    at.t = 0;
    const st = { m: [{ id: 'a', text: 'One' }] }, rt = moments(st);
    expect(rt.view()).toContain('data-key="m1"');
    const still = manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'moments', props: { rows: [{ text: 'Big', weight: 3 }, { text: 'Small', weight: 0 }], as: 'toast' } }].map((c) => ({ use: 'region', props: { at: 'top-right' }, children: [c] })) }, screens: {} }, {});
    expect(still.view()).toMatch(/class="mana-toast" data-key="#?0:Big"|class="mana-toast" data-key="0:Big"/);
  });
});

describe('mana-ui: the view patches, never replaces', () => {
  it('an element lives on while its tag and key hold; a new key is a new element', () => {
    const st = { gold: 1, show: true }, el = new JSDOM('<div></div>').window.document.querySelector('div');
    const rt = manaUi.runtime({ hud: { use: 'hud', children: [{ use: 'region', props: { at: 'top-left' }, children: [{ use: 'counter', props: { label: 'Gold', value: { bind: 'gold' } } }, { use: 'bar', props: { value: { bind: 'gold' }, max: 10 } }] }] }, screens: {} }, host(st));
    const m = manaUi.mount(el, rt), counter = el.querySelector('.mana-counter'), fill = el.querySelector('.mana-track i');
    st.gold = 4; rt.tick(); m.paint();
    expect(el.querySelector('.mana-counter')).toBe(counter);        // the same element: its transition can run
    expect(el.querySelector('.mana-track i')).toBe(fill);
    expect(fill.getAttribute('style')).toBe('width:40%');
    const num = el.querySelector('.mana-counter .mana-num');
    st.gold = 6; rt.tick(); m.paint();
    expect(el.querySelector('.mana-counter .mana-num')).not.toBe(num);   // a new change: a new element, it plays again
    const said = el.ownerDocument.createElement('div'); said.innerHTML = rt.view();
    expect(el.firstChild.isEqualNode(said.firstChild)).toBe(true);    // what is drawn is what the runtime says
  });
});

describe('mana-ui: form and the kernel', () => {
  it('the form is data, drawn the same every time and escaped', () => {
    const s = screen([txt('<b>&')], { title: 'T' });
    expect(run(s).view()).toBe(run(s).view());
    expect(run(s).view()).toContain('&lt;b&gt;&amp;');
  });
  it('the kernel is self-contained: its source, run alone, draws what the module draws', () => {
    const k = new Function(`return ${manaUiSource()}`)(), id = 'party-screen';
    const spec = withIdioms({ start: 's', screens: { s: { use: id, props: IDIOMS[id].example } } });
    const read = (p) => manaUi.readPath(SAMPLE_STATE, p);
    expect(k.runtime(spec, { read }).view()).toBe(manaUi.runtime(spec, { read }).view());
  });
  it('a page and the board load nothing from anywhere', () => {
    const page = manaUiPage({ start: 'a', screens: { a: screen([txt('hi')]) } });
    expect(page).not.toMatch(/\b(src|href)=["']?https?:/);
    expect(page).toContain('window.__manaUi');
    expect(() => manaUiPage({ screens: { a: { use: 'nope' } } })).toThrow(/is a component/);
    expect(manaUiBoard()).not.toMatch(/\b(src|href)=["']?https?:/);
  });
  it('a `when` on a param a def was not given is not met; an `unless` on one is', () => {
    const def = { params: ['error'], node: { use: 'screen', children: [{ use: 'text', props: { value: 'failed' }, when: { param: 'error' } }, { use: 'text', props: { value: 'fine' }, unless: { param: 'error' } }] } };
    const html = (props) => { const rt = manaUi.runtime({ screens: { s: { use: 'load', props } }, defs: { load: def }, start: 's' }, { read: () => undefined, act: () => {} }); return JSON.stringify(rt.view()); };
    expect(html({})).toContain('fine');
    expect(html({})).not.toContain('failed');
    expect(html({ error: 'no route' })).toContain('failed');
    expect(html({ error: 'no route' })).not.toContain('fine');
  });
  it('the touch pad draws what its driver knows: a lane, a stick under a thumb where it rose, a pad pressed', () => {
    const st = { touch: { held: null, down: [] } };
    const rt = manaUi.runtime({ screens: {}, hud: { use: 'hud', children: [{ use: 'region', props: { at: 'bottom' }, children: [{ use: 'touchpad', props: { lane: true, held: { bind: 'touch.held' }, down: { bind: 'touch.down' }, buttons: [{ label: 'jump', control: 'south' }, { label: 'fire', control: 'rt' }] } }] }] } }, host(st));
    const html = () => rt.view();
    expect(html()).toContain('data-lane="yes"');
    expect(html()).not.toContain('data-held="yes"');
    expect(html()).not.toContain('data-on="yes"');
    st.touch = { held: { ox: 40.4, oy: -12, dx: 30, dy: 0 }, down: ['rt'] };
    rt.tick();
    expect(html()).toContain('data-held="yes"');
    expect(html()).toContain('transform:translate(40px,-12px)');
    expect(html()).toContain('transform:translate(30px,0px)');
    expect(html()).toMatch(/data-control="rt"[^>]*data-on="yes"/);
    // (a pad named for what it does carries its pictogram's name: the theme draws it where it draws icons)
    expect(html()).toMatch(/data-control="south"><b data-icon="jump">jump<\/b>/);
  });
});
