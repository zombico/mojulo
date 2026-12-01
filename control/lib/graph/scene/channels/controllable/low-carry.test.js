// THE LOW CARRY ON A PAGE (`combat.carry: 'low'`, channels/controllable/index.js): a hero that runs its fights with the
// blade out carries its weapon arm (held on the torso, the gait's legs and free arm kept); a page whose hero asks for no
// carry carries none of it.
import { describe, it, expect } from 'vitest';
import { controllableChannelScript } from './index.js';

const hero = (combat) => [{ id: 'hero', pilotable: true, rule: { type: 'platform', speed: 5.2, ...(combat ? { combat } : {}) }, transform: { pos: [0, 0, 0] }, body: { type: 'box', size: [0.6, 0.6, 1.8] } }];
const COMBAT = { near: 10, far: 15, linger: 3, speed: 2.4, stride: 1.6, run: true, drawn: 'hero', sheathed: 'hero-sheathed' };

describe('the low carry on a page', () => {
  it('is drawn only for a hero whose combat carries its weapon', () => {
    const carried = controllableChannelScript(hero({ ...COMBAT, carry: 'low' }), null, {}, {});
    const plain = controllableChannelScript(hero(COMBAT), null, {}, {});
    expect(carried).toContain('function __carryLayer(e, fig, mix, dt)');
    expect(carried).toContain('const CY = __carryLayer(e, fig, mix, dt);');
    // (the arm's bones as the page will match them: the template kept the regex's digit class)
    expect(carried).toMatch(/thumb\\d\|index\\d/);
    for (const no of ['__carryLayer', '__CARRY', '__cyQ']) expect(plain).not.toContain(no);
    expect(() => new Function(carried)).not.toThrow();
  });
});
