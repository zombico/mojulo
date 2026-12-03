import { describe, it, expect } from 'vitest';
import { screensScript, SCREENS_MAX } from './screens.js';
import { emitThreeWorld } from '../scene-three.js';

// SCREENS (channels/screens.js): a stage's consoles stream their text, figures and schematics on canvases laid on their
// glass, on the page's clock; a page with none carries not a byte of it
describe('a stage\'s screens streaming', () => {
  const cfg = { screens: [{ at: [0, 0, 1.4], n: [0, 1, 0], r: [-1, 0, 0], w: 0.7, h: 0.64, show: 'text', seed: 7 }, { at: [1, 0, 1.4], n: [0, 1, 0], r: [-1, 0, 0], w: 0.7, h: 0.64, show: 'diagram', seed: 8 }] };
  it('draws each show from its own dice and the clock, a capture\'s pinned clock read first, and never stood on', () => {
    const js = screensScript(cfg);
    expect(() => new Function('THREE', 'scene', js)).not.toThrow();
    for (const w of ['function text', 'function numbers', 'function diagram', 'window.__mojClock', 'm.raycast = function () {}', `slice(0, ${SCREENS_MAX})`]) expect(js).toContain(w);
  });
  it('rides the page only where a stage lists screens', () => {
    const base = { faces: [], inline: true, hud: false, walk: false };
    expect(emitThreeWorld(base)).not.toContain('--- screens:');
    expect(emitThreeWorld({ ...base, screens: cfg })).toContain('--- screens:');
  });
});
