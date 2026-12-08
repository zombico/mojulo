// The match-3 board on the World page (an e2e suite: a real browser, skipped when none is installed): every stone drawn,
// the board as drawn always the referee's grid at rest, a move played through its beats (the swap, the pop, the fall),
// a stone still unless it moves, the move heard, and a saga level played to its end. MOJULO_SHOTS=<dir> keeps a frame at rest, mid-pop, mid-fall and at the end.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { join } from 'node:path';
import { match3Data } from './match3-stage.js';
import { emitThreeWorld } from '../scene/scene-three.js';
import { resolveChromium, launchChromium, CHROMIUM_WEBGL_ARGS } from '../scene/chromium.js';

const FLOOR = { corners: [[-6, 0, 0], [6, 0, 0], [6, 12, 0], [-6, 12, 0]], fill: '#2a2622' };
const SHOTS = process.env.MOJULO_SHOTS || null;
let browser = null;
beforeAll(async () => {
  let exe;
  try { exe = await resolveChromium({ allowFetch: false }); } catch { return; }
  browser = await launchChromium({ executablePath: exe, headless: true, args: CHROMIUM_WEBGL_ARGS });
}, 60000);
afterAll(async () => { if (browser) await browser.close().catch(() => {}); });

async function open(spec, name, init = null) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1100, height: 620 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const html = emitThreeWorld({ faces: [FLOOR], match3: match3Data(spec), inline: true, hud: false, viewBox: { width: 1280, height: 720 } });
  await page.setContent(init ? html.replace('<head>', `<head><script>(${init})();</script>`) : html, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction((menu) => window.__mojMatch3 && (menu ? window.__mojMatch3.phase === 'menu' : window.__mojMatch3.ready), { timeout: 30000 }, !!spec.menu);
  await new Promise((r) => setTimeout(r, 600));
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `match3-${name}-rest.png`) });
  return { page, errors };
}
const probe = (page) => page.evaluate(() => ({ stones: window.__mojMatch3.stones(), grid: window.__mojMatch3.grid(), drawn: window.__mojMatch3.drawn(), ready: window.__mojMatch3.ready }));

describe('the match-3 board on the World page', () => {
  it('draws a stone in every niche, the board as drawn the referee\'s grid', async () => {
    if (!browser) return;
    const { page, errors } = await open({}, 'saga');
    const P = await probe(page);
    expect(errors).toEqual([]);
    expect(P.stones).toBe(64);
    expect(P.drawn).toBe(P.grid);
    await page.close();
  }, 60000);

  it('plays a move through its beats (swap, pop, fall) and comes to rest on the referee\'s grid', async () => {
    if (!browser) return;
    const { page, errors } = await open({ mode: 'free', seed: 7 }, 'free');
    // silent until the first press (off the board here, so it picks nothing); at rest, no stone turns
    expect(await page.evaluate(() => window.__mojMatch3.sound)).toBe('none');
    const rest = await page.evaluate(() => window.__mojMatch3.pose());
    await new Promise((r) => setTimeout(r, 400));
    expect(await page.evaluate(() => window.__mojMatch3.pose())).toBe(rest);
    await page.mouse.click(4, 600);
    expect(await page.evaluate(() => window.__mojMatch3.sound)).not.toBe('none');
    const hint = await page.evaluate(() => window.__mojMatch3.hint());
    expect(hint).not.toBeNull();
    expect(await page.evaluate((h) => window.__mojMatch3.swap(h.a.x, h.a.y, h.b.x, h.b.y), hint)).toBe(true);
    const shot = new Set();
    for (let i = 0; i < 120; i++) {
      const b = await page.evaluate(() => window.__mojMatch3.beat);
      if (SHOTS && (b === 'pop' || b === 'fall') && !shot.has(b)) { shot.add(b); await page.screenshot({ path: join(SHOTS, `match3-free-${b}.png`) }); }
      if (i > 2 && await page.evaluate(() => window.__mojMatch3.ready)) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    const seen = await page.evaluate(() => window.__mojMatch3.seen);
    expect(seen.filter((k) => k !== 'hold').slice(0, 3)).toEqual(['swap', 'pop', 'fall']);   // the cabinet's beat after a swap aside
    const P = await probe(page);
    expect(P.ready).toBe(true);
    expect(P.drawn).toBe(P.grid);
    expect(await page.evaluate(() => window.__mojMatch3.state.moves)).toBe(1);
    // the move was heard (the cabinet's foley off the board's beats), and the board is still again once it settles
    expect((await page.evaluate(() => window.__mojMatch3.heard)).slice(0, 2)).toEqual(['swap', 'match']);
    const settled = await page.evaluate(() => window.__mojMatch3.pose());
    await new Promise((r) => setTimeout(r, 300));
    expect(await page.evaluate(() => window.__mojMatch3.pose())).toBe(settled);
    expect(errors).toEqual([]);
    await page.close();
  }, 60000);

  it('a saga level played to its end posts its result on the board', async () => {
    if (!browser) return;
    const { page, errors } = await open({ level: 1 }, 'end');
    const S = await page.evaluate(() => { const s = window.__mojMatch3.run(40); return { over: s.over, result: s.result }; });
    expect(S.over).toBe(true);
    await new Promise((r) => setTimeout(r, 300));
    const end = await page.evaluate(() => ({ phase: window.__mojMatch3.phase, ended: window.__mojMatch3.ended }));
    expect(end.phase).toBe('over');
    expect(end.ended.won).toBe(S.result === 'won');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'match3-end.png') });
    expect(errors).toEqual([]);
    await page.close();
  }, 60000);

  it('with its menu, offers the three modes and plays the one picked, the trial against the clock as the cabinet\'s', async () => {
    if (!browser) return;
    const { page, errors } = await open({ menu: true }, 'menu');
    expect(await page.evaluate(() => window.__mojMatch3.stones())).toBe(64);   // the board at rest behind the title
    // the trial picked with the arrows and Enter (a tap on its row picks it as well)
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__mojMatch3.ready, { timeout: 30000 });
    const T = await page.evaluate(() => ({ mode: window.__mojMatch3.mode, core: window.__mojMatch3.state.mode, left: window.__mojMatch3.state.timeLeft }));
    expect(T).toMatchObject({ mode: 'trial', core: 'timed' });
    // the fire is unlit until the player's first touch (the cabinet's clock starts at its splash tap), and held while
    // the board plays a chain
    await new Promise((r) => setTimeout(r, 1500));
    expect(await page.evaluate(() => window.__mojMatch3.state.timeLeft)).toBe(T.left);
    await page.evaluate(() => window.__mojMatch3.select(0, 0));
    await page.waitForFunction((left) => window.__mojMatch3.state.timeLeft < left, { timeout: 15000 }, T.left);
    await page.evaluate(() => window.__mojMatch3.select(0, 0));   // the pick let go
    // a move's runs feed the fire (a run a second, more down a chain), never past the level's cap
    await page.waitForFunction(() => window.__mojMatch3.state.timeLeft < window.__mojMatch3.state.timeCap - 1500, { timeout: 30000 });
    const before = await page.evaluate(() => window.__mojMatch3.state.timeLeft);
    await page.evaluate(() => { const h = window.__mojMatch3.hint(); window.__mojMatch3.swap(h.a.x, h.a.y, h.b.x, h.b.y); });
    await page.waitForFunction(() => window.__mojMatch3.ready, { timeout: 30000 });
    const fed = await page.evaluate(() => window.__mojMatch3.state);
    expect(fed.timeLeft).toBeGreaterThan(before);
    expect(fed.timeLeft).toBeLessThanOrEqual(fed.timeCap);
    // Esc back to the menu, and free play from it: every reagent of the six drawn
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => window.__mojMatch3.phase)).toBe('menu');
    expect(await page.evaluate(() => window.__mojMatch3.start('free'))).toBe(true);
    const P = await probe(page);
    expect(P.drawn).toBe(P.grid);
    expect(new Set(P.grid.split(/\s+/)).size).toBe(6);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'match3-free-from-menu.png') });
    expect(errors).toEqual([]);
    await page.close();
  }, 60000);
  it('burns the trial\'s fire on the frame clock in real seconds, whatever the frame rate', async () => {
    if (!browser) return;
    // every animation frame stamped 1/60 s after the last, however long the software renderer takes to draw it: the
    // fire must burn a sixtieth of a second a frame (the page's clock is in milliseconds, not seconds)
    const sixty = () => {
      const raf = window.requestAnimationFrame.bind(window); let real = null, n = 0;
      window.__frames = () => n;
      window.requestAnimationFrame = (cb) => raf((t) => { if (t !== real) { real = t; n++; } cb((n * 1000) / 60); });
    };
    const { page, errors } = await open({ menu: true }, 'clock', sixty);
    expect(await page.evaluate(() => window.__mojMatch3.start('trial'))).toBe(true);
    await page.waitForFunction(() => window.__mojMatch3.ready, { timeout: 30000 });
    await page.evaluate(() => window.__mojMatch3.select(0, 0));   // the first touch lights it
    const a = await page.evaluate(() => ({ f: window.__frames(), left: window.__mojMatch3.state.timeLeft }));
    await page.waitForFunction((f) => window.__frames() >= f + 30, { timeout: 30000 }, a.f);
    const b = await page.evaluate(() => ({ f: window.__frames(), left: window.__mojMatch3.state.timeLeft }));
    const burnt = a.left - b.left, real = ((b.f - a.f) * 1000) / 60;
    expect(burnt).toBeGreaterThan(real * 0.8);
    expect(burnt).toBeLessThan(real * 1.2 + 40);
    expect(errors).toEqual([]);
    await page.close();
  }, 90000);
});
