// THE FOES HOLD WHILE A SCENE PLAYS, in Chrome (the e2e tier: it resolves a heroine and launches a browser, and passes
// saying nothing when none is installed). A scene holds the player's input; the foes are held with it: the world's AI
// switch is off from the scene's first frame to its last, so a hunter six metres off stands where it stood, and once
// the scene ends the switch is given back as the scene found it and the hunter comes on.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { playerWorld } from '../../playscape/player.js';
import { resolveWorldScene } from '../../worlds/world-scene.js';
import { emitThreeWorld } from '../scene-three.js';
import { resolveChromium, launchChromium, CHROMIUM_WEBGL_ARGS } from '../chromium.js';

let browser = null, html = '';
beforeAll(async () => {
  const W = playerWorld({ hero: { cast: 'female' }, id: 'hero', library: false });
  W.figures.hero = { hero: { cast: 'female' } };
  W.entities.push({ id: 'gob', team: 'goblins', rule: { type: 'ai', mind: { motivation: 'hunt', perception: 'memory' }, speed: 3, turn: 4, standoff: 1, eye: 0, collideRadius: 0.3, collideHeight: 1.4 }, body: { type: 'mesh', shape: 'box', size: [0.5, 0.5, 1.2], hittable: true, hp: 50 }, transform: { pos: [6, 0, 0], heading: Math.PI } });
  W.play = { scenes: [{ id: 'ambush', when: { start: true }, names: { gob: 'Goblin' }, beats: [{ line: { who: 'gob', say: 'Your cart, and your neck!' } }, { line: { who: 'gob', say: 'Hand them over.' } }] }] };
  const { payload } = await resolveWorldScene({ ref: 'sk_scene_hold', title: 'hold', manifest: W });
  html = emitThreeWorld({ ...payload, inline: true });
  let exe;
  try { exe = await resolveChromium({ allowFetch: false }); } catch { return; }
  browser = await launchChromium({ executablePath: exe, headless: true, args: CHROMIUM_WEBGL_ARGS });
}, 600000);
afterAll(async () => { if (browser) await browser.close().catch(() => {}); });

describe('the foes hold while a scene plays', () => {
  it('the page carries the hold with its scenes', () => {
    expect(html).toContain('__scnW.aiEnabled = false');
  });

  it('a hunter stands through the scene, and comes on once it ends', async () => {
    if (!browser) return;
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__mojCtrl && window.__mojScenes && window.__mojScenes.on(), { timeout: 120000 });
    const frames = (n) => page.evaluate((k) => new Promise((r) => { let i = k; const f = () => (--i ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }), n);
    const read = () => page.evaluate(() => { const W = window.__mojCtrl.world, g = W.byId.gob.transform.pos, h = W.byId.hero.transform.pos; return { on: window.__mojScenes.on(), ai: W.aiEnabled, d: Math.hypot(g[0] - h[0], g[1] - h[1]) }; });
    const a = await read();
    await frames(90);
    const b = await read();
    // (held: the line waits for a press, so the scene is still on; the hunter has not closed on her)
    expect(a.on && b.on).toBe(true);
    expect(a.ai).toBe(false);
    expect(b.ai).toBe(false);
    expect(Math.abs(b.d - a.d)).toBeLessThan(0.05);
    await page.evaluate(() => window.__mojScenes.skip());
    await page.waitForFunction(() => !window.__mojScenes.on(), { timeout: 30000 });
    await frames(90);
    const c = await read();
    expect(c.ai).toBe(true);
    expect(c.d).toBeLessThan(b.d - 1);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});
