/**
 * The battle load lab, measured headless: serves index.html beside the vendored three.js, loads it in Chromium and
 * reads the meter for each setting. Software GL here: the draw calls, triangles and sim times are exact, the frame
 * rate is the CPU's (a real GPU is the operator's machine: open the page there).
 *
 *   node scripts/spikes/rts-perf/bench.mjs [--tier proposed] [--n 25,50,100,150] [--modes today,instanced] [--ms 3000]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { register } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url)), control = path.join(here, '..', '..', '..');
process.chdir(control);
register('./mcp-stdio-loader.mjs', new URL('../../mcp-stdio-loader.mjs', import.meta.url));
const { resolveChromium, launchChromium, CHROMIUM_WEBGL_ARGS } = await import('../../../lib/graph/scene/chromium.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const tiers = arg('tier', 'proposed').split(','), ns = arg('n', '25,50,100,150').split(',').map(Number), modes = arg('modes', 'today,instanced').split(','), ms = Number(arg('ms', 3000));
const extra = JSON.parse(arg('set', '{}'));
const FILES = { '/': [path.join(here, 'index.html'), 'text/html; charset=utf-8'], '/three.module.min.js': [path.join(control, 'public/vendor/three/three.module.min.js'), 'text/javascript'], '/three.core.min.js': [path.join(control, 'public/vendor/three/three.core.min.js'), 'text/javascript'] };
const server = http.createServer((q, r) => { const f = FILES[q.url.split('?')[0]]; if (!f) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f[1] }); r.end(fs.readFileSync(f[0])); }).listen(0);
const port = server.address().port;
const browser = await launchChromium({ executablePath: await resolveChromium({ allowFetch: false }), headless: true, args: CHROMIUM_WEBGL_ARGS });
const page = await browser.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)); });
await page.setViewport({ width: 1280, height: 800 });
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__lab, { timeout: 60000 });
const rows = [];
for (const tier of tiers) for (const mode of modes) for (const n of ns) {
  await page.evaluate((c) => window.__lab.apply(c), { tier, mode, n, cam: 'wide', ...extra });
  await new Promise((r) => setTimeout(r, 1200));
  const m = await page.evaluate((t) => window.__lab.measure(t), ms);
  if (arg('debug')) console.log(JSON.stringify(await page.evaluate(() => window.__lab.debug())));
  rows.push({ tier, mode, perSide: n, fps: +m.fps.toFixed(1), low1: +m.low.toFixed(1), cpuMs: +m.cpu.toFixed(2), simMs: +m.sim.toFixed(3), calls: m.calls, tris: Math.round(m.tris) });
  console.log(JSON.stringify(rows.at(-1)));
}
console.log(JSON.stringify(await page.evaluate(() => window.__lab.budgets())));
if (arg('strip')) {
  // a strip of frames: the parade, close, a frame every tenth of a second
  await page.evaluate((c) => window.__lab.apply(c), JSON.parse(arg('shotset', '{"scene":"parade","cam":"close"}')));
  await new Promise((r) => setTimeout(r, 3000));
  for (let i = 0; i < Number(arg('frames', 6)); i++) { await page.screenshot({ path: arg('strip').replace('.png', `-${i}.png`), clip: JSON.parse(arg('clip', '{"x":0,"y":0,"width":940,"height":800}')) }); await new Promise((r) => setTimeout(r, Number(arg('every', 120)))); }
}
if (arg('shot')) { await page.evaluate((c) => window.__lab.apply(c), JSON.parse(arg('shotset', '{}'))); await new Promise((r) => setTimeout(r, Number(arg('shotwait', 2500)))); console.log(JSON.stringify(await page.evaluate(() => window.__lab.view()))); await page.screenshot({ path: arg('shot') }); }
if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 6));
await browser.close(); server.close();
