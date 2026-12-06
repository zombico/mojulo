// FEET ON THE GROUND, in Chrome (the e2e tier: it resolves the heroine and launches a browser, and passes saying nothing
// when none is installed). She stands on a ramp of 20°, across it and up it: the rule sets her on the ground under her
// middle, so on her clip's own legs one foot hangs and the other sinks; asked (`body.plant`, a fitted hero's), each
// foot stands on the ground under it, its ankle as high off it as on level ground.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { playerWorld } from '../../../playscape/player.js';
import { resolveWorldScene } from '../../../worlds/world-scene.js';
import { emitThreeWorld } from '../../scene-three.js';
import { resolveChromium, launchChromium, CHROMIUM_WEBGL_ARGS } from '../../chromium.js';

const cast = JSON.parse(readFileSync(new URL('../../../../../../docs/examples/humanoid/cast/heroine.json', import.meta.url), 'utf8'));
const HEROINE = { ...cast.hero, palette: { ...cast.hero.palette, ...cast.palette } };

let browser = null;
beforeAll(async () => {
  let exe;
  try { exe = await resolveChromium({ allowFetch: false }); } catch { return; }
  browser = await launchChromium({ executablePath: exe, headless: true, args: CHROMIUM_WEBGL_ARGS });
}, 60000);
afterAll(async () => { if (browser) await browser.close().catch(() => {}); });

// her ankles' and toes' heights over the ground of a 12 m ramp rising `deg` along `axis` (0: across her, 1: up it),
// stood on it three seconds
async function stand(plant, deg, axis) {
  const k = Math.tan((deg * Math.PI) / 180), z = (p) => k * (p[axis] + 6);
  const c = [[-6, -6], [6, -6], [6, 6], [-6, 6]].map(([x, y]) => [x, y, z([x, y])]);
  const W = playerWorld({ hero: HEROINE, id: 'h', fit: plant, level: { faces: [{ corners: c, fill: '#7a9a6a', doubleSided: true }], colliders: [] } });
  W.entities[0].transform.pos = [0, 0, z([0, 0]) + 0.3];
  const { payload } = await resolveWorldScene({ ref: 'sk_plant', title: 'plant', manifest: W });
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewport({ width: 320, height: 240 });
  await page.setContent(emitThreeWorld({ ...payload, viewBox: { width: 320, height: 240 }, inline: true, hud: false, capture: {} }), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__mojCtrl && window.__mojCtrl.bodies, { timeout: 120000 });
  const at = await page.evaluate(() => {
    for (let i = 0; i < 180; i++) window.__mojCtrl.step(1 / 60, {});
    const b = window.__mojCtrl.bodies.h, rig = b.userData.rigFig, fig = rig.fig;
    b.updateMatrixWorld(true);
    const head = (id) => { const i = fig.bones.findIndex((x) => x.id === id), e = rig.boneMeshes[i].matrixWorld.elements, h = fig.bones[i].head; return [0, 1, 2].map((r) => e[r] * h[0] + e[4 + r] * h[1] + e[8 + r] * h[2] + e[12 + r]); };
    return ['footL', 'footR', 'toesL', 'toesR'].map(head);
  });
  await page.close();
  return { errors, gap: at.map((p) => p[2] - z(p)) };
}

describe('feet on the ground', () => {
  it('on a 20° ramp, across it and up it, each planted foot stands on the ground under it; unasked, one hangs and one sinks', async () => {
    if (!browser) return;
    const level = await stand(true, 0, 0);
    expect(level.errors).toEqual([]);
    for (const axis of [0, 1]) {
      const on = await stand(true, 20, axis), off = await stand(false, 20, axis);
      expect(on.errors).toEqual([]);
      // (her ankles as high off the ground as on level ground, within a centimetre and a half; no toe in it or over it)
      for (const f of [0, 1]) expect(Math.abs(on.gap[f] - level.gap[f]), `axis ${axis} ankle ${f}`).toBeLessThan(0.015);
      for (const t of [2, 3]) expect(Math.abs(on.gap[t]), `axis ${axis} toes ${t}`).toBeLessThan(0.03);
      // (the clip's own legs, unplanted: a foot more than five centimetres off its ground, up or down)
      expect(Math.max(...off.gap.slice(0, 2).map((g, f) => Math.abs(g - level.gap[f])))).toBeGreaterThan(0.05);
    }
  }, 300000);
});
