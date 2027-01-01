/**
 * Motion — three.js World frame capture (the WebGL frame source for forge_motion's
 * world subject family). A traversable World (scene-three.js `emitThreeWorld`,
 * emitted with `capture:true`) is loaded ONCE in a resolved Chromium + SwiftShader,
 * then driven a frame at a time via the page's `window.__mojCapture.frame(spec)`
 * hook: the driver sets the camera (pos/target/vfov) + sim-time and renders, then
 * screenshots the `#wrap` canvas. One WebGL context + one geometry upload serves the
 * whole clip, so capture cost is per-frame screenshot, not per-frame WebGL init.
 *
 * Sibling to scene-png.renderWorldToPng (which bakes a single still); this is the
 * looped, camera-driven form. Returns uniform PNG buffers the gif/mp4 encoders consume.
 */

import { loadPuppeteer } from '@/lib/graph/scene/puppeteer-lazy';
import { resolveChromium, launchChromium, CHROMIUM_WEBGL_ARGS } from '@/lib/graph/scene/chromium';
import {
  CAPTURE_GLOBAL, CAPTURE_READY, CAPTURE_FRAME, CAPTURE_STEP, CAPTURE_PROBE,
  CAPTURE_COMPILE_WALK_TO, WORLD_ROOT_SELECTOR, WORLD_HIDE_SELECTORS,
} from '@/lib/graph/scene/capture-contract';

// the bridge names ride into every page.evaluate as an argument — browser closures
// can't capture node-scope imports, so the contract crosses the seam explicitly.
const BRIDGE = { g: CAPTURE_GLOBAL, ready: CAPTURE_READY, frame: CAPTURE_FRAME, step: CAPTURE_STEP, probe: CAPTURE_PROBE, compile: CAPTURE_COMPILE_WALK_TO };

/**
 * Capture an ordered list of camera frames from a capture-mode World HTML.
 *
 * @param {string} html        a self-contained World document — emitThreeWorld({ inline:true, capture:true })
 * @param {Array<{pos:number[],target:number[],vfov:number,t?:number}>} specs  per-frame camera + sim-time
 * @param {object} [opts]
 * @param {number} [opts.width=720]   capture viewport width
 * @param {number} [opts.height=540]  capture viewport height
 * @param {number} [opts.deviceScaleFactor=1]
 * @param {number} [opts.settleMs=2000]  wait after parse so WebGL init + first paint settle
 * @param {number} [opts.timeoutMs=120000]
 * @param {string} [opts.file]  write the page here and load it from the file: a page too large to hand the browser as
 *   one message (a film's cast on its set, tens of megabytes) is read by it from disk instead
 * @param {(png: Buffer, i: number) => (void|Promise<void>)} [opts.sink]  each frame handed over as it is shot and not
 *   kept (a long take written to disk as it goes): `pngs` then comes back empty, `frames` says how many were shot
 * @param {number} [opts.budgetMs]  how long frames are shot for once the page is up; no further frame is started after
 *   it (a long take shot within a budget; one frame is always shot). `frames` then falls short of the specs given
 * @returns {Promise<{ pngs: Buffer[], frames: number, width: number, height: number }>}
 */
export async function renderWorldFrames(html, specs, {
  width = 720,
  height = 540,
  deviceScaleFactor = 1,
  settleMs = 2000,
  timeoutMs = 120000,
  file = null,
  sink = null,
  budgetMs = null,
} = {}) {
  if (!html || typeof html !== 'string') throw new Error('renderWorldFrames requires World HTML');
  if (!Array.isArray(specs) || !specs.length) throw new Error('renderWorldFrames requires ≥1 camera spec');
  await loadPuppeteer();
  const executablePath = await resolveChromium();

  let browser = null;
  try {
    browser = await launchChromium({
      executablePath,
      headless: true,
      args: CHROMIUM_WEBGL_ARGS,
      timeout: timeoutMs,
      protocolTimeout: timeoutMs,   // one page call (a leg's compile, a probe) may take as long as the run may; puppeteer's 180 s otherwise
    });
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor });
    if (file) {
      const { writeFileSync } = await import('node:fs'), { pathToFileURL } = await import('node:url');
      writeFileSync(file, html);
      await page.goto(pathToFileURL(file).href, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    } else await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: timeoutMs });

    // Best-effort font readiness, then let the WebGL context create + first paint settle
    // before we start driving frames (the capture hook is published on first render).
    await Promise.race([
      page.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {}),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
    await new Promise((r) => setTimeout(r, settleMs));

    // Wait for the capture bridge to come up (it's published once the module script runs
    // its first render). Poll briefly rather than assume it's there at domcontentloaded.
    await page.waitForFunction((b) => window[b.g] && window[b.g][b.ready] === true, { timeout: timeoutMs }, BRIDGE);

    // Hide live-only overlays so the bake is just the scene.
    await page.evaluate((hide) => {
      for (const sel of hide) for (const el of document.querySelectorAll(sel)) el.style.display = 'none';
    }, WORLD_HIDE_SELECTORS);

    // The world page pins #wrap to its authored studio pixel size; a capture owns the
    // framing, so size the wrap to the requested canvas and let the page's own resize
    // handler fix the renderer + camera aspect.
    await page.evaluate((sel, w, h) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.style.width = `${w}px`; el.style.height = `${h}px`;
      el.style.maxWidth = 'none'; el.style.aspectRatio = 'auto';
      window.dispatchEvent(new Event('resize'));
    }, WORLD_ROOT_SELECTOR, width, height);

    const pngs = [], until = Number.isFinite(budgetMs) ? Date.now() + budgetMs : null;
    let shots = 0;
    for (const spec of specs) {
      if (until !== null && shots > 0 && Date.now() > until) break;
      // eslint-disable-next-line no-await-in-loop -- frames are ordered + share one context
      await page.evaluate((s, b) => window[b.g][b.frame](s), spec, BRIDGE);
      // a rAF tick so the just-issued render is presented before the screenshot
      // eslint-disable-next-line no-await-in-loop
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
      // eslint-disable-next-line no-await-in-loop
      const target = await page.$(WORLD_ROOT_SELECTOR);
      // eslint-disable-next-line no-await-in-loop
      const shot = target
        ? await target.screenshot({ type: 'png' })
        : await page.screenshot({ type: 'png', fullPage: false });
      // eslint-disable-next-line no-await-in-loop
      if (sink) await sink(Buffer.from(shot), shots++); else { pngs.push(Buffer.from(shot)); shots++; }
    }

    return { pngs, frames: shots, width, height };
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

/**
 * Replay an input-driven TRAVERSAL through a capture-mode World (renderer-ladder P3).
 *
 * Where renderWorldFrames flies a camera over a time-parameterized world, this drives the
 * world's LIVE channels (controllable entities, physics, events) one fixed tick at a time via
 * `window.__mojCapture.step({ dt, input })` — the same runtime the interactive page runs, under
 * a recorded input script. After every tick it reads `__mojCapture.probe()` (entity transforms,
 * HUD/bus vars, physics bodies), so a traversal yields BOTH the raster frames for an MP4/GIF and
 * a per-tick probe stream to assert against ("the player reached the exit; score is 2").
 * Deterministic: the model layer is wall-clock-free, so same ticks → identical probes + frames.
 *
 * @param {string} html  a self-contained World — emitThreeWorld({ inline:true, capture:true })
 * @param {Array<object|null>} ticks  one normalized input snapshot per tick (null/{} = no input);
 *   entries may also carry an explicit per-tick camera for chase shots: { input, pos, target }.
 * @param {object} [opts]
 * @param {number} [opts.fps=24]      tick rate — dt is 1/fps, and the natural encode fps
 * @param {number} [opts.width=720]
 * @param {number} [opts.height=540]
 * @param {boolean} [opts.frames=true]   screenshot every tick (false = probes only, much faster)
 * @param {number} [opts.settleMs=2000]
 * @param {number} [opts.timeoutMs=120000]
 * @returns {Promise<{ pngs: Buffer[], probes: object[], width, height, fps }>}
 */
export async function renderWorldTraversal(html, ticks, {
  fps = 24,
  width = 720,
  height = 540,
  deviceScaleFactor = 1,
  frames = true,
  settleMs = 2000,
  timeoutMs = 120000,
} = {}) {
  if (!html || typeof html !== 'string') throw new Error('renderWorldTraversal requires World HTML');
  if (!Array.isArray(ticks) || !ticks.length) throw new Error('renderWorldTraversal requires ≥1 input tick');
  await loadPuppeteer();
  const executablePath = await resolveChromium();

  let browser = null;
  try {
    browser = await launchChromium({
      executablePath,
      headless: true,
      args: CHROMIUM_WEBGL_ARGS,
      timeout: timeoutMs,
      protocolTimeout: timeoutMs,   // one page call (a leg's compile, a probe) may take as long as the run may; puppeteer's 180 s otherwise
    });
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor });
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await Promise.race([
      page.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {}),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
    await new Promise((r) => setTimeout(r, settleMs));
    await page.waitForFunction((b) => window[b.g] && window[b.g][b.ready] === true, { timeout: timeoutMs }, BRIDGE);
    await page.evaluate((hide) => {
      for (const sel of hide) for (const el of document.querySelectorAll(sel)) el.style.display = 'none';
    }, WORLD_HIDE_SELECTORS);

    // Same wrap-resize as renderWorldFrames: the capture, not the authored studio
    // size, owns the canvas dimensions.
    await page.evaluate((sel, w, h) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.style.width = `${w}px`; el.style.height = `${h}px`;
      el.style.maxWidth = 'none'; el.style.aspectRatio = 'auto';
      window.dispatchEvent(new Event('resize'));
    }, WORLD_ROOT_SELECTOR, width, height);

    const dt = 1 / Math.max(1, fps);
    const pngs = [];
    const probes = [];
    for (const tick of ticks) {
      const t = tick && typeof tick === 'object' ? tick : {};
      // eslint-disable-next-line no-await-in-loop -- ticks are ordered + share one context
      const probe = await page.evaluate((s, b) => {
        window[b.g][b.step](s);
        return window[b.g][b.probe]();
      }, { dt, input: t.input || t, pos: t.pos, target: t.target, ...(frames ? {} : { draw: false }) }, BRIDGE);   // (no frame kept: none drawn)
      probes.push(probe);
      if (frames) {
        // eslint-disable-next-line no-await-in-loop
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
        // eslint-disable-next-line no-await-in-loop
        const target = await page.$(WORLD_ROOT_SELECTOR);
        // eslint-disable-next-line no-await-in-loop
        const shot = target ? await target.screenshot({ type: 'png' }) : await page.screenshot({ type: 'png', fullPage: false });
        pngs.push(Buffer.from(shot));
      }
    }

    return { pngs, probes, width, height, fps };
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

// a climb leg, run in the page (compileWorldWaypoints): face `climb.face` and walk into the surface until the climb rule
// has carried the body up and let it go on footing at `climb.top`. The turn's sign is learned from the first turn, as
// the page's own walk leg learns it (capture compileWalkTo).
function climbLeg(s, b) {
  const cap = window[b.g], world = window.__mojCtrl && window.__mojCtrl.world;
  if (!world) return { ticks: [], arrived: false, stuck: true, reason: 'no controllable world' };
  const ent = s.id ? world.entities.find((x) => x.id === s.id) : world.entities.find((x) => x.rule && (x.rule.type === 'walk' || x.rule.type === 'platform'));
  if (!ent) return { ticks: [], arrived: false, stuck: true, reason: 'no entity to climb' };
  const wrapA = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
  const C = s.climb, n = Math.ceil((Number.isFinite(C.seconds) ? C.seconds : 8) / s.dt), ticks = [];
  let held = false, sign = 1, signLocked = false;
  for (let k = 0; k < n; k++) {
    const p = ent.transform.pos;
    if (ent.climbing) held = true;
    if (held && !ent.climbing && ent.grounded !== false && p[2] >= C.top - 0.5) return { ticks, arrived: true, at: p.slice() };
    const diff = wrapA(Math.atan2(C.face[1] - p[1], C.face[0] - p[0]) - ent.transform.heading);
    const turn = ent.climbing ? 0 : Math.max(-1, Math.min(1, diff * 2 * sign));
    const input = { forward: ent.climbing || Math.abs(diff) < 0.6 ? 1 : 0.15, turn };
    const h0 = ent.transform.heading;
    cap[b.step]({ dt: s.dt, input, draw: false });   // (a leg compiled draws nothing: scene-three's step)
    ticks.push(input);
    if (!signLocked && Math.abs(turn) > 0.05) {
      const dh = wrapA(ent.transform.heading - h0);
      if (Math.abs(dh) > 1e-7) { if (dh * (diff * sign) < 0) sign = -sign; signLocked = true; }
    }
  }
  return { ticks, arrived: false, stuck: true, at: ent.transform.pos.slice(), atTick: n, reason: held ? 'took hold and never mounted the top' : 'never took hold of the surface' };
}

/**
 * Compile a waypoint route into a traversal tick script (renderer-convergence step 3).
 *
 * Loads the capture-mode World ONCE and drives `__mojCapture.compileWalkTo` leg by leg —
 * closed-loop steering against the live walk/platform rule, in-page, so the compiler can
 * never disagree with the rule it steers. The returned `ticks` are a plain Phase-3 input
 * script: replay them (renderWorldTraversal, on a FRESH load — compiling stepped this one)
 * and every determinism/probe guarantee holds by construction.
 *
 * No pathfinding in v1: each leg is greedy seek + the rule's own wall slide. A blocked leg
 * reports `{ stuck: true, atTick }` and compilation stops there — recorded, never an
 * infinite loop.
 *
 * A CLIMB leg (`{ climb: { face: [x,y], top, seconds } }`: a ladder, rungs, a rope) faces the
 * surface (toward `face`, a point past it) and keeps walking into it: the climb rule takes hold
 * and carries the body up, its x,y nearly still (so the greedy leg's stuck check, which reads
 * x,y progress, cannot drive it), and mounts the lip. It has arrived once the body has let go
 * on footing at `top` (within half a metre), and is stuck after `seconds` otherwise, saying
 * whether it ever took hold. Steered in-page against the live rule, as a walk leg is.
 *
 * @param {string} html  emitThreeWorld({ inline:true, capture:true }) document
 * @param {Array<[x,y] | {target:[x,y], id?, arrive?, maxTicks?} | {climb:{face:[x,y], top, seconds}}>} waypoints
 * @returns {Promise<{ ticks: object[], legs: object[], arrived: boolean }>}
 */
export async function compileWorldWaypoints(html, waypoints, {
  fps = 24,
  id = null,
  settleMs = 2000,
  timeoutMs = 240000,
} = {}) {
  if (!html || typeof html !== 'string') throw new Error('compileWorldWaypoints requires World HTML');
  if (!Array.isArray(waypoints) || !waypoints.length) throw new Error('compileWorldWaypoints requires ≥1 waypoint');
  return withTraversalPage(html, async (page) => {
    const dt = 1 / Math.max(1, fps);
    const ticks = [];
    const legs = [];
    for (const wp of waypoints) {
      const spec = Array.isArray(wp) ? { target: wp } : { ...wp };
      // eslint-disable-next-line no-await-in-loop -- legs are ordered and share the live world
      const leg = spec.climb ? await page.evaluate(climbLeg, { dt, id, ...spec }, BRIDGE) : await page.evaluate((s, b) => window[b.g][b.compile](s), { dt, id, ...spec }, BRIDGE);
      legs.push({ target: spec.target ?? spec.climb?.face ?? null, ...(spec.climb ? { climb: true } : {}), arrived: !!leg.arrived, at: leg.at || null, ticksUsed: (leg.ticks || []).length, ...(leg.stuck ? { stuck: true, atTick: leg.atTick } : {}), ...(leg.reason ? { reason: leg.reason } : {}) });
      ticks.push(...(leg.ticks || []));
      if (!leg.arrived) break;                              // a blocked leg ends the route — recorded above
    }
    return { ticks, legs, arrived: legs.length === waypoints.length && legs.every((l) => l.arrived) };
  }, { settleMs, timeoutMs });
}

// One browser and one loaded world per check. The caller can observe a whole retry sequence.
export async function withTraversalPage(html, visit, { settleMs = 2000, timeoutMs = 120000 } = {}) {
  await loadPuppeteer();
  const executablePath = await resolveChromium();
  let browser = null;
  try {
    browser = await launchChromium({ executablePath, headless: true, args: CHROMIUM_WEBGL_ARGS, timeout: timeoutMs, protocolTimeout: timeoutMs });
    const page = await browser.newPage();
    await page.setViewport({ width: 320, height: 240 });   // compile pass renders tiny — probes, not pictures
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await new Promise((r) => setTimeout(r, settleMs));
    await page.waitForFunction((b) => window[b.g] && window[b.g][b.ready] === true, { timeout: timeoutMs }, BRIDGE);
    return await visit(page, BRIDGE);
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}
