// a level's HUD rows on mana-ui (hud-mana.js): each row lowered to the part that means it, read by the runtime's own
// reader; the page's host (scene/channels/mana-hud.js) carries them and parses
import { describe, it, expect } from 'vitest';
import { hudToMana, levelHud, readRadarLook } from './hud-mana.js';
import { normalizeHud } from './hud-widgets.js';
import { manaUi } from '../../mana-ui/index.js';
import { manaHudScript } from '../scene/channels/mana-hud.js';

const ROWS = [
  { var: 'score', label: 'score' },
  { var: 'coins', label: 'coins', as: 'counter', slot: 'top-right' },
  { var: 'hp', as: 'bar', max: 'hpMax', slot: 'bottom-left', id: 'hp' },
  { var: 'time', as: 'clock', slot: 'top', when: [1] },
  { on: 'goal.*', text: 'GOAL {score}' },
  { on: 'hit', as: 'toast', text: '-{event.damage}' },
  { var: 'score', as: 'toast' },
  { text: 'WASD to move', ttl: 5 },
];
const uses = (n, out = []) => { out.push(n.use); (n.children ?? []).forEach((c) => uses(c, out)); return out; };
const find = (n, use) => (n.use === use ? n : (n.children ?? []).map((c) => find(c, use)).find(Boolean));

describe('a level\'s rows on mana-ui', () => {
  const L = hudToMana(ROWS);
  it('is a spec the runtime reads', () => { expect(() => manaUi.readSpec(L.spec)).not.toThrow(); });
  it('lowers each row to the part that means it', () => {
    const u = uses(L.spec.hud);
    for (const part of ['stat', 'counter', 'bar', 'timer', 'moments', 'feed', 'text']) expect(u).toContain(part);
    expect(find(L.spec.hud, 'counter').props.icon).toBe('coin');
    const region = L.spec.hud.children.find((r) => r.props.at === 'bottom-left');
    expect(find(region, 'bar').props.variant).toBe('hp');
  });
  it('a count as stars (the wanted level\'s) is pips in the star shape, drawn as stars', () => {
    const S = hudToMana([{ var: 'wanted', label: 'wanted', as: 'stars', max: 5, slot: 'top-right' }]);
    expect(() => manaUi.readSpec(S.spec)).not.toThrow();
    expect(find(S.spec.hud, 'pips').props).toMatchObject({ max: 5, shape: 'star', label: 'wanted' });
    expect(manaUi.PIP_SHAPES.star).toEqual(['★', '☆']);
    expect(normalizeHud([{ var: 'wanted', as: 'stars' }]).errors.join(' ')).toMatch(/as:'stars' needs max/);
  });
  it('binds vars by key, a bar\'s max a var too', () => {
    expect(Object.values(L.feed.rows.vars).sort()).toEqual(['coins', 'hp', 'hpMax', 'score', 'time']);
  });
  it('gates a part by its id, its phases and its ttl', () => {
    expect(L.feed.rows.gates).toEqual([{ k: 'r2', id: 'hp' }, { k: 'r3', when: [1] }, { k: 'r7', ttl: 5 }]);
  });
  it('a banner is a moment, a toast a line of its slot', () => {
    expect(L.feed.rows.banners).toEqual([{ on: 'goal.*', text: 'GOAL {score}' }]);
    // (a banner's second line, `sub`, carried where it is written: a round's pay under 'Round complete')
    expect(hudToMana([{ on: 'shift:paid:*', as: 'banner', text: 'Round complete', sub: 'Paid 40 coin' }]).feed.rows.banners).toEqual([{ on: 'shift:paid:*', text: 'Round complete', sub: 'Paid 40 coin' }]);
    expect(levelHud('console', { count: true }).count).toBe(true);
    expect(levelHud('console').count).toBeUndefined();
    expect(L.feed.rows.toasts.map((t) => t.on ?? `var:${t.var}`)).toEqual(['hit', 'var:score']);
    expect(L.feed.rows.lines).toHaveLength(1);
  });
  it('the pilot\'s gauges lead, its health once only', () => {
    const own = (l) => JSON.stringify(l.spec).split('hero.hp"').length - 1;
    expect(own(L)).toBe(0);                                   // a row is already the health
    expect(own(hudToMana([{ var: 'score' }]))).toBe(1);
    expect(JSON.stringify(hudToMana(ROWS, { hero: false }))).not.toContain('hero.');
  });
  it('no rows: the pilot\'s parts alone, each standing only where the page has the thing', () => {
    const E = hudToMana([]);
    expect(() => manaUi.readSpec(E.spec)).not.toThrow();
    const C = E.spec.hud.children;
    // (the screen's edge and the damage ring under the places; the pilot's strip, its gun, the radar, the wheel)
    expect(C.map((c) => c.use)).toEqual(['peril', 'threat', 'region', 'region', 'region', 'region']);
    expect(C.slice(3).map((c) => c.when && c.when.bind)).toEqual(['gun.on', 'radar.on', 'wheel.open']);
    expect(C[2].props).toMatchObject({ at: 'bottom-left', variant: 'scrim', rest: { bind: 'hero.rest' } });
    expect(hudToMana([], { hero: false }).spec.hud.children).toEqual([]);
    // (heroBar false: the pilot kept, its gun, radar and wheel, but no health strip in the corner: a frame's own HUD has it)
    const F = hudToMana([], { heroBar: false });
    expect(F.feed.hero).toBe(true);
    expect(F.spec.hud.children.some((c) => c.props && c.props.at === 'bottom-left')).toBe(false);
    expect(F.spec.hud.children.length).toBe(C.length - 1);
  });
  it('draws as a game: the health a strip in cells with no label, the corners on a scrim, the rest bare', () => {
    const E = hudToMana([{ var: 'hp', label: 'HP' }, { var: 'down', label: 'Down', as: 'counter', slot: 'top-left' }, { text: 'W walk', slot: 'bottom', ttl: 9 }]), J = JSON.stringify(E.spec);
    // (the level's health row is the strip: its var, the highest it has stood as its max)
    expect(J).not.toContain('"label":"HP"');
    expect(J).toContain('"segments":4,"size":"large","figures":false');
    expect(E.feed.hpVar).toBe('v0');
    const at = (slot) => E.spec.hud.children.filter((c) => c.props && c.props.at === slot).map((c) => c.props.variant);
    expect(at('top-left')).toEqual(['scrim']);
    expect(at('bottom')).toEqual(['bare']);
  });
});

describe('a level\'s HUD as a game draws it', () => {
  it('money is a coin and a figure, never the word; no box over the world: a corner on a scrim, the rest bare', () => {
    const E = hudToMana([{ var: 'coins', label: 'coin', as: 'counter', slot: 'top-right' }, { var: 'keys', label: 'keys', as: 'counter', slot: 'top-left' }]), J = JSON.stringify(E.spec);
    expect(J).toContain('{"use":"counter","props":{"label":"","value":{"bind":"v.v0"},"icon":"coin"}}');
    expect(J).toContain('"label":"keys"');
    // (the level's own places: a corner on a scrim, else bare; the radar's scope stands bare, an instrument)
    const own = E.spec.hud.children.filter((c) => c.use === 'region' && !c.when);
    expect(own.length).toBeGreaterThan(0);
    expect(own.every((c) => c.props.variant === (c.props.at.includes('-') ? 'scrim' : 'bare'))).toBe(true);
    expect(E.spec.hud.children.find((c) => c.use === 'region' && c.when?.bind === 'radar.on').props.variant).toBe('bare');
  });
});

describe('a place said quietly: a location toast', () => {
  it('is a toast that knows it is a place; mana-ui draws it at the side, its name and its line, and only where there is one', () => {
    const { widgets, errors } = normalizeHud([{ on: 'objective:begin', text: '{say}', sub: '{where}', as: 'place' }]);
    expect(errors).toEqual([]);
    expect(widgets[0]).toMatchObject({ kind: 'toast', place: true, sub: '{where}', slot: 'top-left' });
    expect(normalizeHud([{ on: 'x', text: 'a', sub: 3, as: 'place' }]).errors.join()).toMatch(/sub is the place's quiet line/);
    const M = hudToMana([{ on: 'objective:begin', text: '{say}', sub: '{where}', as: 'place' }], { hero: false });
    expect(M.feed.rows.places).toEqual([{ on: 'objective:begin', text: '{say}', sub: '{where}', ttl: 4 }]);
    expect(M.spec.hud.children.find((c) => c.props?.at === 'left').children[0]).toMatchObject({ use: 'moments', props: { rows: { bind: 'places' }, as: 'toast' } });
    // (no banner: nothing across the middle of the screen)
    expect(JSON.stringify(M.spec)).not.toContain('"as":"banner"');
    expect(hudToMana(ROWS).feed.rows.places).toBeUndefined();
    const js = manaHudScript(levelHud('console'), { game: true, rows: [{ on: 'objective:begin', text: '{say}', sub: '{where}', as: 'place' }] });
    expect(js).toContain('st.places = st.places.slice(-3)');
    expect(() => new Function(js)).not.toThrow();
    expect(manaHudScript(levelHud('console'), { game: true, rows: ROWS })).not.toContain('st.places');
  });
});

describe('the host carries a level\'s rows', () => {
  it('lowers `rows: events` at emit and parses', () => {
    const js = manaHudScript(levelHud('console'), { game: true, rows: ROWS });
    expect(js).toContain('GOAL {score}');
    expect(js).toContain('.moj-c-hp');
    expect(() => new Function(js)).not.toThrow();
  });
  it('a card\'s name is the theme it is; a phone is held in the hand', () => {
    expect(typeof levelHud('toybox').theme).toBe('object');
    expect(levelHud('console', { screen: 'phone' }).theme).toEqual({ from: 'console', distance: 'hand' });
  });
  it('draws the pilot\'s parts in place of the page\'s own: the radar, the wheel, the damage ring and the weapon panel put away', () => {
    const js = manaHudScript(levelHud('console'), { game: true, rows: ROWS });
    expect(js).toContain('#__radar,#__wc,#__damageRing,div:has(>#__wepIcon)');
    for (const fn of ['__hRadar = ', '__hThings = ', '__hBearing = ']) expect(js).toContain(fn);
    expect(js).toContain('function pilot(W, me, V)');
    // (a level of a course, its own HUD and no pilot's parts, carries none of it)
    const course = manaHudScript({ spec: { hud: { use: 'hud', children: [] } }, theme: 'console', feed: {} });
    expect(course).not.toContain('function pilot(');
    expect(course).not.toContain('#__radar');
  });
  it('none ⇒ not a byte', () => { expect(manaHudScript(null, { rows: ROWS })).toBe(''); });
  it('says the hero\'s name over its health where the game calls it something, and nothing where it does not', () => {
    const named = hudToMana(ROWS, { heroName: 'Warrior' }), plain = hudToMana(ROWS);
    const region = (L) => L.spec.hud.children.find((r) => r.props.at === 'bottom-left' && find(r, 'bar')?.props.variant === 'hp');
    expect(find(region(named), 'text').props.value).toBe('Warrior');
    expect(JSON.stringify(region(plain))).not.toContain('Warrior');
    expect(levelHud('console', { heroName: 'Warrior' }).heroName).toBe('Warrior');
    expect(levelHud('console')).not.toHaveProperty('heroName');
    expect(manaHudScript(levelHud('console', { heroName: 'Warrior' }), { game: true, rows: ROWS })).toContain('"value":"Warrior"');
  });
  it('keeps the fields its rows say of an event ({event.damage}): the bus logs a type alone, so each is set as a var', () => {
    const js = manaHudScript(levelHud('console'), { game: true, rows: ROWS });
    expect(js).toContain('"on":"hit","f":"damage","v":"__mh:hit:damage"');
    expect(js).toContain("B.reactions.push({ on: h.on, do: 'set', var: h.v, to: 'event.' + h.f })");
    expect(js).toContain('evOf(bus, ev)');
    // (rows whose words read no event's fields carry none of it)
    const plain = manaHudScript(levelHud('console'), { game: true, rows: ROWS.filter((r) => !/\{event\./.test(r.text ?? '')) });
    expect(plain).not.toContain('evHook');
    expect(() => new Function(js)).not.toThrow();
  });
  it('a level steered by a virtual pad: its legend says the thumbs while the pad is up, the keys otherwise', () => {
    const rows = [{ kind: 'legend', slot: 'bottom', text: 'W A S D move' }];
    const plain = JSON.stringify(hudToMana(rows).spec), touch = JSON.stringify(hudToMana(rows, { touch: true }).spec);
    expect(plain).not.toContain('touch.');
    expect(touch).toContain('"unless":{"bind":"touch.on"}');
    expect(touch).toContain('"value":{"bind":"touch.hint"}');
    expect(touch).toContain('W A S D move');
  });
  it('a button row is a button in its slot whose press is its event', () => {
    const { spec } = hudToMana([{ press: 'whistle', label: 'whistle' }, { press: 'map', label: 'map', slot: 'top-right', id: 'map' }]);
    const at = (slot) => JSON.stringify(spec.hud.children.find((r) => r.props.at === slot));
    expect(at('bottom-right')).toContain('{"use":"button","props":{"label":"whistle"},"on":{"accept":{"emit":"whistle"}}}');
    expect(at('top-right')).toMatch(/"on":\{"accept":\{"emit":"map"\}\},"when":\{"bind":"on\.r1"\}/);
  });
  it('a level that carries a style meter: its tier and its combo at the right, fed off the page; none ⇒ not a byte', () => {
    const rows = [{ var: 'score', label: 'Score' }];
    const plain = hudToMana(rows), styled = hudToMana(rows, { style: true });
    expect(JSON.stringify(plain)).not.toContain('style');
    const at = JSON.stringify(styled.spec.hud.children.find((r) => r.props.at === 'right'));
    for (const b of ['style.on', 'style.name', 'style.combo']) expect(at).toContain(`"bind":"${b}"`);
    expect(styled.feed.style).toBe(true);
    expect(levelHud('console').style).toBeUndefined();
    const js = manaHudScript(levelHud('console', { style: true }), { rows }), bare = manaHudScript(levelHud('console'), { rows });
    expect(js).toContain('window.__mojStyle');
    expect(bare).not.toContain('__mojStyle');
    // (its motion is the host's, on the letters: there only with the meter)
    expect(js).toContain('moj-style-up');
    expect(js).toContain('--moj-style-fill');
    expect(bare).not.toContain('moj-style');
    expect(bare).not.toContain('style: {');
    expect(() => new Function(js)).not.toThrow();
  });
  it('the immersive HUD (a stylish action game\'s): no box is drawn, and nothing is explained in words', () => {
    const rows = [{ var: 'score', label: 'Score' }, { kind: 'legend', slot: 'bottom', text: 'W A S D move' }, { var: 'hp', as: 'bar', max: 100, slot: 'top' }];
    const { spec } = hudToMana(rows, { style: true });
    expect(spec.hud.children.length).toBeGreaterThan(2);
    // (every region bare; the screen's edge layers, the peril and the damage ring, are no box)
    expect(spec.hud.children.filter((r) => r.use === 'region').every((r) => r.props.variant === 'bare')).toBe(true);
    expect(JSON.stringify(spec)).not.toContain('W A S D');
    // (nor passing words: a banner and a toast are not drawn)
    const passing = hudToMana([{ on: 'wave', text: 'Wave {event.n}' }, { on: 'gauntlet:arena', text: 'cleared', as: 'toast', ttl: 2 }], { style: true });
    expect(JSON.stringify(passing.spec)).not.toMatch(/moments|feed/);
    expect(passing.feed.rows.banners.concat(passing.feed.rows.toasts)).toEqual([]);
    // (the meter is letters and figures alone: no bar, no caption)
    const meter = JSON.stringify(spec.hud.children.find((r) => r.props.at === 'right'));
    expect(meter).not.toMatch(/"use":"(bar|window|badge)"/);
    expect(meter).not.toContain('"word"');
    // (said not: a meter on a HUD that keeps its plates and its words)
    const kept = hudToMana(rows, { style: true, immersive: false }).spec;
    expect(kept.hud.children.some((r) => r.props.variant !== 'bare')).toBe(true);
    expect(JSON.stringify(kept)).toContain('W A S D');
  });
  it('the way on: an arrow and no words, toward the place a bus var names; none ⇒ not a byte', () => {
    const rows = [{ var: 'score', label: 'Score' }], ways = { var: '__wg_tasks_arm', at: [[4, 9, 0], null, [20, 30, 2]] };
    const js = manaHudScript(levelHud('console', { ways }), { rows }), bare = manaHudScript(levelHud('console'), { rows });
    expect(js).toContain('"ways":{"var":"__wg_tasks_arm"');
    expect(js).toContain('moj-way');
    expect(js).toContain('.project(camera)');
    expect(bare).not.toContain('moj-way');
    expect(bare).not.toContain('"ways"');
    expect(() => new Function('THREE', 'camera', js)).not.toThrow();
  });
  it('the vitals: the health and the Halo Meter as one figure, the sprint over them, in its look; none ⇒ the gauges as they were', () => {
    const rows = [{ var: 'score', label: 'Score' }], vitals = { look: 'echo', full: { hp: 200, halo: 10 } };
    const L = hudToMana(rows, { style: true, vitals }), plain = hudToMana(rows, { style: true });
    const tl = (x) => x.spec.hud.children.find((r) => r.props.at === 'top-left');
    const fig = JSON.stringify(tl(L));
    for (const b of ['vit.hp', 'vit.ghost', 'halo.fill', 'halo.stocks', 'hero.stamina']) expect(fig).toContain(`"bind":"${b}"`);
    expect(L.feed.vitals).toEqual({ ...vitals, hp: { value: 'hero.hp', max: 'hero.hpMax', has: 'hero.hasHp' } });
    // (a level whose health is its own row: the row is drawn in the figure, not in its slot)
    const own = hudToMana([{ var: 'hp', as: 'bar', max: 100, slot: 'top' }], { style: true, vitals });
    expect(own.feed.vitals.hp).toEqual({ value: 'v.v0', max: 100 });
    expect(own.spec.hud.children.find((r) => r.props.at === 'top')).toBeUndefined();
    expect(JSON.stringify(plain)).not.toMatch(/halo|vit\.|vitals/);
    const js = manaHudScript(levelHud('console', { style: true, vitals }), { rows }), bare = manaHudScript(levelHud('console', { style: true }), { rows });
    expect(js).toContain('--moj-hp-span');
    expect(js).toContain('data-variant=mp');
    // (the ready moment, once: a ring off the crest the instant the gauge comes full)
    expect(js).toContain('data-halo-cue');
    expect(bare).not.toMatch(/moj-hp-span|vitals/);
    expect(() => new Function(js)).not.toThrow();
    // (each look draws: an unknown one draws nothing of its own)
    for (const look of ['overlap', 'contrast', 'echo']) expect(manaHudScript(levelHud('console', { style: true, vitals: { look, full: { halo: 10 } } }), { rows })).toContain('moj-vit-low');
  });
});

describe('a level\'s radar look', () => {
  const mini = (spec) => JSON.stringify(spec).match(/"use":"minimap","props":\{"shape":"(\w+)"/)[1];
  it('square, large and of the pilot\'s floor when the level asks; the round scope as it was when it does not', () => {
    expect(mini(hudToMana([], {}).spec)).toBe('round');
    expect(mini(hudToMana([], { radar: { shape: 'square' } }).spec)).toBe('square');
    expect(levelHud('console', { radar: { shape: 'square', size: 'large', floor: true } }).radar).toEqual({ shape: 'square', size: 'large', floor: true });
    expect(levelHud('console')).not.toHaveProperty('radar');
    expect(() => readRadarLook({ shape: 'hex' })).toThrow(/shape is one of/);
    expect(() => readRadarLook({ zoom: 2 })).toThrow(/not one of/);
  });
  it('the page draws one floor and sizes the scope only when asked; a level that asks nothing keeps every byte', () => {
    const plain = manaHudScript(levelHud('console'), { rows: [] }), asked = manaHudScript(levelHud('console', { radar: { shape: 'square', size: 'large', floor: true } }), { rows: [] });
    expect(plain).not.toContain('__hFloorSvg');
    expect(plain).not.toContain('260 * var(--mana-du)');
    expect(asked).toContain('__hFloorSvg');
    expect(asked).toContain('260 * var(--mana-du)');
    expect(asked).toContain('[data-shape=square][data-scope=yes]');
  });
});

describe('field HUD', () => {
  const theme = { from: 'modern', hud: 'field' };
  const mission = { name: 'Bay', mechanics: [{ kind: 'objectives', id: 'route', say: 'place',
    tasks: [{ text: 'Console', where: 'At the cage' }, { text: 'Exit' }] }] };
  it('reads the active destination from the authored task index and keeps its place hint', () => {
    const js = manaHudScript(levelHud(theme), { rows: [], mission });
    expect(() => new Function(js)).not.toThrow();
    expect(js).toContain('"key":"__route"');
    expect(js).toContain('"label":"Bay   ·   01 / 02"');
    expect(js).toContain('"where":"At the cage"');
    expect(js).toContain('"title":"Exit","where":""');
  });
  it('keeps the reminder off ordinary HUDs and missions without location objectives', () => {
    expect(manaHudScript(levelHud('modern'), { rows: [], mission })).not.toContain('task.title');
    expect(manaHudScript(levelHud(theme), { rows: [] })).not.toContain('task.title');
  });
});
