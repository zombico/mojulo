import { describe, expect, it } from 'vitest';
import { createWorld, stepWorld } from '@/lib/graph/worlds/controllable-world';

// THE CUT (combat-melee.js): a hero that steers its own facing picks its cut by the stick held as it strikes (W a thrust,
// S the great cleave, A and D the side cuts, nothing the overhead). A hero moved by the camera (an action game's) has ONE
// attack button: its presses run the cut string in turn (the forehand, the backhand, the overhead), whatever the stick
// holds, a press inside the window after a cut taking the next, a press made while a cut swings kept for its end.
const DT = 1 / 60, FLAT = { ground: () => 0 };
const mk = (move, extra = {}) => createWorld({ entities: [
  { id: 'h', pilotable: true, rule: { type: 'platform', eye: 0, speed: 5, strike: 'melee', strikeDur: 0.4, combo: 1, ...(move ? { move } : {}), ...extra }, transform: { pos: [0, 0, 0], heading: move ? 2 : 0 } },
], camera: { rule: 'follow', target: 'h', dist: 6, height: 3 } });
const settle = (w) => { for (let k = 0; k < 5; k++) stepWorld(w, {}, DT, FLAT); };
const press = (w, held = {}) => { stepWorld(w, { ...held, fire: 1 }, DT, FLAT); return w.byId.h.lastSwingDir; };
const run = (w, s, held = {}) => { for (let k = 0; k < Math.round(s / DT); k++) stepWorld(w, held, DT, FLAT); };

describe('the cut a strike takes', () => {
  it('a hero that steers its own facing: by the stick', () => {
    const cut = (held) => { const w = mk(null); settle(w); return press(w, held); };
    expect([cut({}), cut({ forward: 1 }), cut({ forward: -1 }), cut({ strafe: 1 }), cut({ strafe: -1 })]).toEqual(['neutral', 'forward', 'back', 'right', 'left']);
  });
  it('a hero moved by the camera: one button, its cuts in a string whatever the stick holds', () => {
    const w = mk('camera'); settle(w);
    // (each press after the last cut ends, inside the window: the next cut; the stick held any way)
    const cuts = [press(w, { strafe: -1 })]; run(w, 0.45);
    cuts.push(press(w, { forward: 1 })); run(w, 0.45);
    cuts.push(press(w, { forward: -1 }));
    expect(cuts).toEqual(['right', 'left', 'neutral']);
    // (paused past the window and the cooldown: the first again)
    run(w, 4); expect(press(w)).toBe('right');
  });
  it('a press made while a cut swings is kept: a mashed button strings its cuts', () => {
    const w = mk('camera'); settle(w);
    const seen = [press(w)];
    for (let k = 0; k < 120; k++) { stepWorld(w, { fire: k % 6 < 3 ? 1 : 0 }, DT, FLAT); const d = w.byId.h.lastSwingDir; if (d !== seen.at(-1) || w.byId.h.swingCount > seen.length) seen.push(d); }
    expect(seen.slice(0, 3)).toEqual(['right', 'left', 'neutral']);
  });
  it('a rule may name its own string, or none (`cutString: false`: the one cut camera movement struck before)', () => {
    const w = mk('camera', { cutString: ['back', 'forward'] }); settle(w);
    const a = press(w); run(w, 0.45); expect([a, press(w)]).toEqual(['back', 'forward']);
    const v = mk('camera', { cutString: false }); settle(v); expect(press(v, { strafe: 1 })).toBe('neutral');
  });
});
