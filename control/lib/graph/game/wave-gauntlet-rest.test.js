// THE KNIGHT'S REST (wave-gauntlet.js `rests`, `flask`; the Ebon Spirits rail): a shrine walked into fills the hp,
// refills the flasks (the `rest` op) and is the checkpoint; a death goes back to the last shrine rested at, every arena
// from its own on begun again, the arenas before it kept; a flask drunk gives back its share of the hp. Absent, a
// gauntlet lowers as it always has.
import { describe, it, expect } from 'vitest';
import { composeMechanics } from './mechanics.js';
import { arenaSealVar } from './wave-gauntlet.js';
import { buildBus } from '../worlds/event-bus.js';

const B = buildBus();
const ctx = { player: 'hero', spawn: [0, 0, 0], fall: 'none' };
const KEEP = {
  kind: 'wave-gauntlet', id: 'keep',
  arenas: [{ waves: [{ foes: ['g1'] }] }, { waves: [{ foes: ['g2'] }], enter: { at: [12, 0, 0] }, seals: [{ at: [10, 0, 0], back: [8, 0, 0] }] }, { waves: [{ foes: ['boss'] }] }],
  start: [0, 0, 0], rests: [{ at: [5, 0, 0], arena: 1 }], flask: { heal: 0.4, charges: 3 },
};
function run(mechs, script) {
  const c = composeMechanics(mechs, ctx), ev = c.events, s = B.createBusState(ev, ev.entities), ops = [], warps = [];
  let prev;
  const pump = (list) => { B.processEvents(s, list); let w = B.watchEvents(s); while (w.length) { B.processEvents(s, w); w = B.watchEvents(s); } if (s._ctrlOps) { ops.push(...s._ctrlOps); s._ctrlOps = []; } if (s._ctrlWarps) { warps.push(s._ctrlWarps.hero); s._ctrlWarps = null; } };
  pump(ev.initial ?? []);
  for (const st of script) {
    if (st.down) pump(st.down.map((id) => ({ type: 'down', entity: id })));
    if (st.hit) for (let k = 0; k < st.hit; k++) pump([{ type: 'hit:hero' }]);
    if (st.drink) pump([{ type: 'flask:drunk', entity: 'hero', heal: 0.4 }]);
    if (st.begin) for (let k = 0; k < st.begin; k++) pump([{ type: 'flask:drink', entity: 'hero' }]);
    if (st.at) for (let f = 0; f < 2; f++) { const z = B.deriveZoneEvents([{ id: 'hero', position: st.at }], prev, ev.sources); prev = z.prev; pump(z.events); }
    if (st.secs) for (let k = 0; k < Math.round(st.secs * 10); k++) { pump(B.tickTimers(s, 0.1)); pump(B.stepTime(s, 0.1)); }
  }
  return { s, log: s.log.map((r) => r.type), ops, warps, spawned: ops.filter((o) => o.op === 'spawn').map((o) => o.who), vanished: ops.filter((o) => o.op === 'vanish').map((o) => o.who) };
}
// (the first arena cleared, the shrine rested at, the second arena walked into)
const RESTED = [{ secs: 1.5 }, { down: ['g1'] }, { at: [5, 0, 0] }, { secs: 1 }, { at: [12, 0, 0] }, { secs: 1 }];

describe('the knight\'s rest', () => {
  it('a shrine walked into fills the hp, refills the flasks and is the checkpoint', () => {
    const r = run([KEEP], [{ secs: 1.5 }, { hit: 2 }, { down: ['g1'] }, { at: [5, 0, 0] }]);
    expect(r.log).toContain('gauntlet:rest');
    expect(r.s.vars.hp).toBe(100);
    expect(r.ops).toContainEqual(expect.objectContaining({ op: 'rest', who: 'hero' }));
    expect(r.s.vars.__wg_keep_rest).toBe(0);
  });
  it('a death goes back to the shrine: its arena begun again, the arena before it kept, the flasks refilled', () => {
    const r = run([KEEP], [...RESTED, { hit: 5 }, { secs: 2.5 }]);
    expect(r.spawned).toEqual(['g1', 'g2']);   // (the arena waits to be walked into again)
    expect(r.vanished).toEqual(['g2']);   // (g1, before the shrine, stays down)
    expect(r.warps).toEqual([[5, 0, 0]]);
    expect(r.ops.filter((o) => o.op === 'rest')).toHaveLength(2);   // (the rest, then the death's)
    expect(r.s.vars.hp).toBe(100);
    // (its seals down with it, so the way back in is open; walked into, it begins again)
    expect(r.s.vars.__wg_keep_s1).toBe(0);
    const again = run([KEEP], [...RESTED, { hit: 5 }, { secs: 2.5 }, { at: [5, 0, 0] }, { at: [12, 0, 0] }, { secs: 1 }]);
    expect(again.spawned).toEqual(['g1', 'g2', 'g2']);
    expect(again.s.vars.__wg_keep_s1).toBe(1);
  });
  it('before any rest, a death begins its own arena again, as a gauntlet always has', () => {
    const r = run([KEEP], [{ secs: 1.5 }, { hit: 5 }, { secs: 2.5 }]);
    expect(r.spawned).toEqual(['g1', 'g1']);
    expect(r.warps).toEqual([[0, 0, 0]]);
  });
  it('the flasks left are counted on the HUD: down at a drink begun, full again at a rest', () => {
    const r = run([KEEP], [{ secs: 1.5 }, { begin: 2 }]);
    expect(r.s.vars.__wg_keep_flasks).toBe(1);
    const rested = run([KEEP], [{ secs: 1.5 }, { begin: 2 }, { down: ['g1'] }, { at: [5, 0, 0] }]);
    expect(rested.s.vars.__wg_keep_flasks).toBe(3);
    expect(composeMechanics([KEEP], ctx).events.hud).toContainEqual({ var: '__wg_keep_flasks', label: 'Flasks', as: 'counter', icon: 'potion' });
  });
  it('a death in an arena before the shrine last rested at goes back to its own arena, never left fallen', () => {
    const r = run([KEEP], [{ secs: 1.5 }, { at: [5, 0, 0] }, { hit: 5 }, { secs: 2.5 }]);
    expect(r.s.vars.__wg_keep_rest).toBe(0);
    expect(r.s.vars.hp).toBe(100);
    expect(r.warps).toEqual([[0, 0, 0]]);
    expect(r.spawned).toEqual(['g1', 'g1']);
  });
  it('an arena\'s kin (a summoner\'s summons) are put away with it at a death, never woken or counted by it', () => {
    const K = { ...KEEP, arenas: KEEP.arenas.map((A, a) => (a === 1 ? { ...A, kin: ['g2-s1', 'g2-s2'] } : A)) };
    const r = run([K], [...RESTED, { hit: 5 }, { secs: 2.5 }]);
    expect(r.vanished).toEqual(['g2', 'g2-s1', 'g2-s2']);
    expect(r.spawned).not.toContain('g2-s1');
    expect(() => composeMechanics([{ ...KEEP, arenas: [{ ...KEEP.arenas[0], kin: [3] }] }], ctx)).toThrow(/kin is/);
  });
  it('an arena\'s gate colours its seals (the fog gate); unsaid, the seal keeps its red; the sealed arena\'s var is named', () => {
    const K = { ...KEEP, arenas: KEEP.arenas.map((A, a) => (a === 1 ? { ...A, gate: { color: '#5d8f52', h: 4 } } : A)) };
    const seal = composeMechanics([K], ctx).events.entities.find((e) => e.type === 'seal');
    expect(seal).toMatchObject({ color: '#5d8f52', h: 4 });
    expect(composeMechanics([KEEP], ctx).events.entities.find((e) => e.type === 'seal').color).toBe('#7a1f1a');
    expect(() => composeMechanics([{ ...KEEP, arenas: [{ ...KEEP.arenas[0], gate: { color: 'green' } }] }], ctx)).toThrow(/gate is/);
    const r = run([KEEP], [{ secs: 1.5 }, { down: ['g1'] }, { at: [12, 0, 0] }, { secs: 1 }]);
    expect(r.s.vars[arenaSealVar('keep', 1)]).toBe(1);
  });
  it('a flask drunk gives back its share of the hp, the hp its cap', () => {
    const r = run([KEEP], [{ secs: 1.5 }, { hit: 3 }, { drink: 1 }]);
    expect(r.s.vars.hp).toBe(80);
    const full = run([KEEP], [{ secs: 1.5 }, { hit: 1 }, { drink: 1 }]);
    expect(full.s.vars.hp).toBe(100);
  });
  it('a shortcut is shut from this side and opened for good from the far side', () => {
    const SC = { ...KEEP, shortcuts: [{ at: [20, 0, 0], open: [24, 0, 0], back: [18, 0, 0] }] };
    const shut = run([SC], [{ secs: 1.5 }, { at: [20, 0, 0] }]);
    expect(shut.log).toContain('gauntlet:shut:keep');
    expect(shut.warps).toEqual([[18, 0, 0]]);
    const opened = run([SC], [{ secs: 1.5 }, { at: [24, 0, 0] }, { at: [20, 0, 0] }]);
    expect(opened.log).toContain('gauntlet:shortcut');
    expect(opened.log).not.toContain('gauntlet:shut:keep');
    expect(opened.warps).toEqual([]);
  });
  it('without them, nothing of it is laid; a malformed one says so', () => {
    const { rests: _r, flask: _f, ...plain } = KEEP;
    const ev = composeMechanics([plain], ctx).events;
    expect(JSON.stringify(ev)).not.toMatch(/rest|flask|short/);
    expect(() => composeMechanics([{ ...KEEP, rests: [{ at: [0, 0, 0], arena: 9 }] }], ctx)).toThrow(/rests is/);
    expect(() => composeMechanics([{ ...KEEP, flask: { heal: 2 } }], ctx)).toThrow(/flask is/);
    expect(() => composeMechanics([{ ...KEEP, shortcuts: [{ at: [0, 0, 0] }] }], ctx)).toThrow(/shortcuts is/);
  });
  it('a blow the player takes shakes the camera where the gauntlet says so (struck); without it, no shake', () => {
    const ev = composeMechanics([{ ...KEEP, struck: { shake: 0.45 } }], ctx).events;
    expect(ev.reactions).toContainEqual(expect.objectContaining({ do: 'ctrl', op: 'shake', k: 0.45 }));
    expect(composeMechanics([KEEP], ctx).events.reactions.some((r) => r.op === 'shake')).toBe(false);
    expect(() => composeMechanics([{ ...KEEP, struck: { shake: 2 } }], ctx)).toThrow(/struck is/);
  });
});
