import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';

// two standing bodies (`body.collide.ground`): a hero (a platform body, it gives way) and a foe (an ai body, it holds),
// their eggs' centres at different heights, as a hero's and a goblin's are
const E = composeLive();
const pair = (ground, dx = 0.4) => ({ entities: [
  { id: 'h', rule: { type: 'platform' }, transform: { pos: [0, 0, 0] }, vel: [0, 0, 0], collideVol: { a: 0.35, c: 0.9, cz: 0.9, ...(ground ? { ground: true } : {}) } },
  { id: 'f', rule: { type: 'ai' }, transform: { pos: [dx, 0, 0] }, collideVol: { a: 0.3, c: 0.55, cz: 0.55, ...(ground ? { ground: true } : {}) } },
] });

describe('standing bodies meet as upright columns (core.js groundContact)', () => {
  it('pushed apart on the ground plane only, to their two widths: the taller never rides up the shorter', () => {
    const S = pair(true); E.stepBodyCollisions(S);
    const [h, f] = S.entities;
    expect(h.transform.pos[2]).toBe(0); expect(f.transform.pos).toEqual([0.4, 0, 0]);
    expect(f.transform.pos[0] - h.transform.pos[0]).toBeCloseTo(0.65, 9);
  });
  it('an egg that does not stand is pushed along its centres as it was (up, here)', () => {
    const S = pair(false); E.stepBodyCollisions(S);
    expect(S.entities[0].transform.pos[2]).toBeGreaterThan(0);
  });
  it('a felled body no longer stands in the way', () => {
    const S = pair(true); S.entities[1].downed = true; E.stepBodyCollisions(S);
    expect(S.entities[0].transform.pos).toEqual([0, 0, 0]);
  });
  it("apart, or one above the other's height, nothing moves", () => {
    const far = pair(true, 2); E.stepBodyCollisions(far); expect(far.entities[0].transform.pos).toEqual([0, 0, 0]);
    const over = pair(true); over.entities[0].transform.pos[2] = 1.2; E.stepBodyCollisions(over); expect(over.entities[0].transform.pos).toEqual([0, 0, 1.2]);
  });
});
