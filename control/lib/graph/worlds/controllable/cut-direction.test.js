import { describe, expect, it } from 'vitest';
import { createWorld, stepWorld } from '@/lib/graph/worlds/controllable-world';

// THE CUT BY THE STICK (combat-melee.js swingDir; rules-platform.js `cutIn`): the stick held as a strike is pressed picks
// the cut (W a thrust, S the great cleave, A and D the side cuts, nothing the overhead). Under camera movement the stick is
// read as pressed, on the screen, so every direction keeps its own cut there too, however the hero is turned.
const DT = 1 / 60, FLAT = { ground: () => 0 };
const mk = (move) => createWorld({ entities: [
  { id: 'h', pilotable: true, rule: { type: 'platform', eye: 0, speed: 5, strike: 'melee', strikeDur: 0.4, ...(move ? { move } : {}) }, transform: { pos: [0, 0, 0], heading: move ? 2 : 0 } },
], camera: { rule: 'follow', target: 'h', dist: 6, height: 3 } });
const cut = (move, held) => {
  const w = mk(move);
  for (let k = 0; k < 5; k++) stepWorld(w, {}, DT, FLAT);
  stepWorld(w, { ...held, fire: 1 }, DT, FLAT);
  return w.byId.h.lastSwingDir;
};

describe('the cut a strike takes', () => {
  it('by the stick, under the hero\'s own movement and under the camera\'s alike', () => {
    for (const move of [null, 'camera']) {
      expect(cut(move, {}), `${move} none`).toBe('neutral');
      expect(cut(move, { forward: 1 }), `${move} W`).toBe('forward');
      expect(cut(move, { forward: -1 }), `${move} S`).toBe('back');
      expect(cut(move, { strafe: 1 }), `${move} D`).toBe('right');
      expect(cut(move, { strafe: -1 }), `${move} A`).toBe('left');
    }
  });
});
