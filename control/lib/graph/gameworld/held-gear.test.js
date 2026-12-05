import { describe, it, expect } from 'vitest';
import { withHeldGear } from './levels.js';
import { sceneFlags, sceneBus } from '../playscape/ui/scenes.js';
import { controllableChannelScript } from '../scene/channels/controllable/index.js';
import { ceresWorld } from './artesia.js';

// THE GEAR HELD BACK (carried.js `loadout.held`): a hero's guard waits on a story flag. The level's pilot carries the
// flag's var (`rule.guardHeld`), the play makes the var and carries the flag in, and the page hears the guard's press only
// once it is set. A world that holds nothing back, or a hero with no guard, is as it was.

const pilot = (rule = {}) => ({ id: 'hero', pilotable: true, rule: { type: 'platform', ...rule }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7] }, transform: { pos: [0, 0, 0], heading: 0 } });
const G = { loadout: { held: { guard: 'freed-amara' } } };

describe('the gear held back', () => {
  it('holds the pilot\'s guard on its flag\'s var, the flag the play\'s, carried in', () => {
    const { pilotPart, play } = withHeldGear(G, { entities: [pilot({ guard: { move: 0.5 } }), pilot()] }, null);
    expect(pilotPart.entities[0].rule.guardHeld).toBe('flag-freed-amara');
    expect(pilotPart.entities[1].rule.guardHeld).toBeUndefined();
    expect(play).toEqual({ held: ['freed-amara'], carry: 'story' });
    // (a world that holds nothing back, a hero with no guard: the same parts)
    const P = { entities: [pilot({ guard: { move: 0.5 } })] }, Q = { entities: [pilot()] };
    expect(withHeldGear({}, P, null).pilotPart).toBe(P);
    expect(withHeldGear(G, Q, null).pilotPart).toBe(Q);
  });

  it('the flag a var of the play, set when raised here or carried in', () => {
    expect(sceneFlags({ held: ['freed-amara'] })).toEqual(['freed-amara']);
    const bus = sceneBus({ held: ['freed-amara'] });
    expect(bus.vars).toEqual({ 'flag-freed-amara': 0 });
    expect(bus.reactions.map((r) => r.on)).toEqual(['flag:freed-amara', 'flag-carried:freed-amara']);
  });

  it('the page hears the guard only once the flag is set; a guard held back by nothing, as it was', () => {
    const held = controllableChannelScript([pilot({ guard: { move: 0.5 }, guardHeld: 'flag-freed-amara' })], null, {});
    const free = controllableChannelScript([pilot({ guard: { move: 0.5 } })], null, {});
    expect(held).toContain('window.__mojBus.state.vars["flag-freed-amara"] >= 1');
    expect(free).not.toContain('flag-freed-amara');
    expect(free).toContain("guard: __k('guard')");
  });

  it('the guard is given by whoever joins on its flag: the ward\'s light their glow; none, the lavender as it was', () => {
    const giving = { ...G, characters: { cast: { amara: { joins: 'freed-amara', glow: { colour: '#ffb43c' } }, mayor: { joins: 'freed-amara' } } } };
    const P = { entities: [pilot({ guard: { move: 0.5 } })] };
    expect(withHeldGear(giving, P, null).pilotPart.entities[0].rule.guardTint).toBe('#ffb43c');
    expect(withHeldGear(G, P, null).pilotPart.entities[0].rule.guardTint).toBeUndefined();
    const ward = { guard: { move: 0.5 }, moveset: { moves: {} }, weapons: [{ id: 'sword', moveset: { moves: {} }, guard: { clip: 'mv_guard_sword', pose: 'shield', prop: 'ward' } }] };
    const tinted = controllableChannelScript([pilot({ ...ward, guardHeld: 'flag-freed-amara', guardTint: '#ffb43c' })], null, {});
    const plain = controllableChannelScript([pilot({ ...ward, guardHeld: 'flag-freed-amara' })], null, {});
    expect(tinted).toContain('color: (e.rule && e.rule.guardTint) || 0xc8b2f2');
    expect(plain).toContain('color: 0xc8b2f2');
    expect(plain).not.toContain('guardTint');
  });

  it('Artesia\'s ward waits for Ramba, freed from the goblin chief\'s lantern; the creator\'s own loadout wins', () => {
    expect(ceresWorld({ seed: 2 }).loadout).toEqual({ held: { guard: 'freed-ramba' } });
    expect(ceresWorld({ seed: 2, loadout: { slots: { melee: 1 } } }).loadout).toEqual({ slots: { melee: 1 } });
  });
});
