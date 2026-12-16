import { describe, expect, it } from 'vitest';
import { emitThreeWorld } from './scene-three.js';

const walker = { figure: 'dummy', path: [[0, 0, 0], [4, 0, 0], [4, 4, 0]], follow: true };
const figures = { dummy: { rig: true, clips: {}, parts: [], bones: [] } };
describe('walker follow and authored camera ownership', () => {
  it('keeps initial follow, but releases it on an explicit preset click', () => {
    const html = emitThreeWorld({ walkers: [walker], figures });
    expect(html).toContain('let __wFOn = true, __wFSeat = true;');
    expect(html).toContain('applyCam(0);');
    expect(html).toContain('function applyCam(i, pin = false)');
    expect(html).toContain('if (pin) __releaseWalkerFollow();');
    expect(html).toContain('b.onclick = () => applyCam(i, true)');
    expect(html).toContain('__releaseWalkerFollow = () => __wSetFollow(false);');
    expect(html).toContain('__wFBtn.onclick = () => __wSetFollow(!__wFOn);');
  });
  it('emits no extra control for an ordinary walker or a capture', () => {
    expect(emitThreeWorld({ walkers: [{ ...walker, follow: false }], figures })).not.toContain('__releaseWalkerFollow');
    expect(emitThreeWorld({ walkers: [walker], figures, capture: true })).not.toContain('__releaseWalkerFollow');
  });
});
