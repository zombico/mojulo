/**
 * Motion — the three.js WORLD subject family. A stored, world-eligible sketch
 * (fractal-city, transportation-hub, room, painted-landscape, planetary, …) is
 * put under one of the same camera motions the manji-SVG path uses (turntable /
 * orbit / push_in / dolly_zoom / flythrough) and baked to raster frames via
 * headless WebGL.
 *
 * The camera-path generators (camera-path.js) are backend-agnostic: they emit
 * per-frame { worldFraming:{ cameraPosition, lookAt, horizontalFov } }, the exact
 * shape the World's camera consumes. We reuse them verbatim, convert the
 * horizontal FOV to the World's vertical FOV at the capture aspect, attach a
 * per-frame sim-time, and drive the capture-mode World a frame at a time.
 *
 * A World has NO SVG flipbook — its only durable motion form is the raster
 * GIF / MP4 (or re-rendering headless from the recipe). So this path returns PNG
 * buffers (framePngs), not frameSvgs, and forge_motion files it accordingly.
 */

import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { emitThreeWorld, verticalFov } from '@/lib/graph/scene/scene-three';
import { payloadFrame } from '@/lib/graph/game/screen';
import { cameraPathFor, CAMERA_MOTIONS } from './camera-path.js';
import { renderWorldFrames, renderWorldTraversal, compileWorldWaypoints } from './world-frames.js';

export const WORLD_MOTION_NAMES = Object.keys(CAMERA_MOTIONS);

const DEFAULT_FRAMES = { turntable: 24, orbit: 18, push_in: 24, dolly_zoom: 24, flythrough: 36 };
const DEFAULT_W = 720;
const DEFAULT_H = 540;

/**
 * Resolve the base camera shot for a World payload. Prefers the world's first
 * authored framing bookmark (payload.cameras[0].worldFraming); falls back to a
 * 3/4 orbit of the geometry's bounding box (mirroring emitThreeWorld's own
 * camera fallback) so a world with no authored camera still animates.
 */
export function deriveBaseShot(payload) {
  const wf = payload?.cameras?.[0]?.worldFraming;
  if (wf && Array.isArray(wf.cameraPosition) && Array.isArray(wf.lookAt)) {
    return { cameraPosition: wf.cameraPosition, lookAt: wf.lookAt, horizontalFov: wf.horizontalFov ?? 50 };
  }
  // bounds fallback: scan face corners for an axis-aligned bbox → centre + radius.
  const mn = [Infinity, Infinity, Infinity];
  const mx = [-Infinity, -Infinity, -Infinity];
  for (const f of payload?.faces || []) {
    for (const c of f?.corners || []) {
      for (let k = 0; k < 3; k++) {
        const v = c[k];
        if (Number.isFinite(v)) { if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
      }
    }
  }
  if (!Number.isFinite(mn[0])) { mn[0] = mn[1] = mn[2] = 0; mx[0] = mx[1] = mx[2] = 1; }
  const center = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const r = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2], 1) * 0.6;
  return {
    cameraPosition: [center[0] + r * 1.1, center[1] - r * 1.1, center[2] + r * 0.8],
    lookAt: center,
    horizontalFov: 55,
  };
}

/**
 * The per-frame cameras of a world camera motion — the one source both the headless
 * render (renderWorldMotion) and the Blender film pack (blender-film.js) read, so a
 * DCC camera lands on exactly the frames the GIF/MP4 shows. Pure over the payload.
 *
 * @returns {{ cameras: Array<{ worldFraming, viewBox }>, width:number, height:number, frameCount:number }}
 */
export function worldMotionCameras({ payload, motion, params = {}, frames }) {
  const width = Math.round(params.width || DEFAULT_W);
  const height = Math.round(params.height || DEFAULT_H);
  const frameCount = frames || DEFAULT_FRAMES[motion] || 24;

  // Backend-agnostic camera path: feed the world's base framing in as a synthetic
  // manji-tree-shaped manifest so cameraPathFor's resolveBaseShot picks it up.
  const base = deriveBaseShot(payload);
  const manifest = { camera: { worldFraming: base, viewBox: { width, height } } };
  const { cameras } = cameraPathFor(motion, { manifest, frames: frameCount, params });
  return { cameras, width, height, frameCount };
}

/**
 * Render a camera motion over a world-eligible sketch to raster frames.
 *
 * @param {object} args
 * @param {object} args.sketch   a stored sketch row (manifest world-eligible)
 * @param {string} args.motion   one of WORLD_MOTION_NAMES
 * @param {object} [args.params] per-motion params (from/to, end_scale, keyframes, fov, width/height)
 * @param {number} [args.frames] frame count (defaults per motion)
 * @param {number} [args.fps]
 * @param {boolean}[args.loop]
 * @returns {Promise<{ framePngs: Buffer[], width:number, height:number, viewBox:number[], meta:object }>}
 */
export async function renderWorldMotion({ sketch, motion, params = {}, frames, fps = 12, loop = true }) {
  if (!WORLD_MOTION_NAMES.includes(motion)) {
    throw new Error(`unknown world camera motion '${motion}'. Supported: ${WORLD_MOTION_NAMES.join(', ')}.`);
  }
  const { payload } = await resolveWorldScene(sketch, { view: params.view });
  if (!payload) {
    throw new Error(
      `sketch '${sketch.ref}' (kind '${sketch.manifest?.kind}') has no traversable three.js World form. `
      + 'World motions animate world-eligible kinds (fractal-city, transportation-hub, subway-station, '
      + 'painted-landscape, planetary, floorplan, workbench, room). Other kinds animate as a manji-tree (sketch_ref) or deck.',
    );
  }

  const { cameras, width, height, frameCount } = worldMotionCameras({ payload, motion, params, frames });
  const aspect = width / height;

  // Each path camera → a capture spec: world pos/target, vertical FOV at the capture
  // aspect, and a per-frame sim-time so any animated world channels play in real time.
  const specs = cameras.map((cam, i) => {
    const w = cam.worldFraming;
    return {
      pos: w.cameraPosition,
      target: w.lookAt,
      vfov: verticalFov(w.horizontalFov, aspect),
      t: (i * 1000) / Math.max(1, fps),
    };
  });

  const html = emitThreeWorld({
    ...payload,
    inline: true,
    capture: true,
    walk: false,            // capture drives the camera explicitly; no FPV traverse
    wireframe: !!params.wireframe,
    decollide: params.decollide !== false,
  });

  const { pngs } = await renderWorldFrames(html, specs, { width, height });

  return {
    framePngs: pngs,
    width,
    height,
    viewBox: [0, 0, width, height],
    // the exact per-frame cameras the frames were captured from (z-up world units) —
    // the Blender film pack ships these, so a DCC camera lands on the same frames.
    cameras: cameras.map((c) => c.worldFraming),
    meta: { motion, frames: frameCount, fps, loop, backend: 'three' },
  };
}

/**
 * Render a world's SHOOT PLAN (lib/graph/shoot/, `manifest.shoot`): the program sampled at its frame rate, each frame
 * captured from that frame's camera with the world stepped to the frame's own clock (`world_t`), so a cut between two
 * shots of one span replays the action and a camera following a car finds it where the plan sampled it. `params.shot`
 * (a name or an index) renders one shot alone. The capture page carries the plan's set pieces and transitions
 * (posed for the frame's shot) and its roll, never its gizmos.
 *
 * @returns {Promise<{ framePngs: Buffer[], width:number, height:number, viewBox:number[], cameras:object[], meta:object }>}
 */
export async function renderWorldPlan({ sketch, params = {}, fps }) {
  const { payload, plan, shots, frames, rate, width, height } = await planFrames({ sketch, params, fps });
  const aspect = width / height;
  const specs = frames.map((f) => ({
    pos: f.worldFraming.cameraPosition,
    target: f.worldFraming.lookAt,
    vfov: verticalFov(f.worldFraming.horizontalFov, aspect),
    t: f.world_t * 1000,
    shot: plan.shots.findIndex((s) => s.name === f.shot),   // the set pieces that show (indices into the whole cut)
    roll: f.roll,
  }));
  const html = emitThreeWorld({ ...payload, inline: true, capture: true, walk: false, wireframe: !!params.wireframe, decollide: params.decollide !== false });
  const { pngs } = await renderWorldFrames(html, specs, { width, height });
  if (plan.cinema) await (await import('./cinema-pass.js')).finishCinema(pngs, frames, plan.cinema);
  return {
    framePngs: pngs,
    width,
    height,
    viewBox: [0, 0, width, height],
    cameras: frames.map((f) => f.worldFraming),
    shots: shots.map((s) => s.name),
    meta: { motion: 'plan', frames: frames.length, fps: rate, loop: params.loop ?? false, backend: 'three', shots: shots.map((s) => s.name) },
  };
}

/**
 * A world's shoot plan as a CONTACT SHEET (shoot/contact.js, motion/contact-sheet.js): each shot of the running order
 * rendered at its start, middle and end (`params.per`: 1 the middle, 2 start and end, 3 all three) on the same page the
 * film is captured from, laid a row a shot with the rule of thirds over each frame and the frame read's words under it.
 * A handful of frames, not a film: what to look at before rendering one. → { png, rows, notes, width, height, cut? }
 */
export async function renderWorldContact({ sketch, params = {} }) {
  const { normalizeShoot } = await import('@/lib/graph/shoot/plan');
  const { contactFrames } = await import('@/lib/graph/shoot/contact');
  const { shootSubjects, worldIsLive } = await import('@/lib/graph/shoot/subjects');
  const { composeContactSheet } = await import('./contact-sheet.js');
  const { payload } = (await resolveWorldScene(sketch, { view: params.view })) || {};
  if (!payload) throw new Error(`sketch '${sketch?.ref}' (kind '${sketch?.manifest?.kind}') has no three.js World form to shoot.`);
  const shoot = sketch.manifest.shoot ?? payload.defaultShoot;
  if (!shoot) throw new Error(`'${sketch?.ref}' has no shoot plan — forge_motion's shoot: { plan } puts cameras in it first (get_motion_vocab({ id: 'shoot' })).`);
  const subjects = shootSubjects(payload), mpu = payload.metersPerUnit ?? 1;
  const { plan, warnings } = normalizeShoot(shoot, { subjects, metersPerUnit: mpu });
  if (!plan) throw new Error(`the shoot plan on '${sketch.ref}' does not read: ${warnings.join('; ')}`);
  const width = Math.round(params.width || DEFAULT_W), height = Math.round(params.height || DEFAULT_H), aspect = width / height;
  const sheet = contactFrames(plan, { subjects, per: params.per ?? 3, metersPerUnit: mpu, aspect });
  const specs = sheet.rows.flatMap((r) => r.frames.map((f) => ({
    pos: f.framing.cameraPosition, target: f.framing.lookAt, vfov: verticalFov(f.framing.horizontalFov, aspect),
    t: f.world_t * 1000, shot: plan.shots.findIndex((s) => s.name === r.shot), roll: f.roll,
  })));
  const html = emitThreeWorld({ ...payload, inline: true, capture: true, walk: false, decollide: params.decollide !== false });
  const { pngs } = await renderWorldFrames(html, specs, { width, height });
  if (plan.cinema) await (await import('./cinema-pass.js')).finishCinema(pngs, sheet.rows.flatMap(r => r.frames), plan.cinema);
  const png = await composeContactSheet(sheet.rows, pngs, { width, height, cell: params.cell ?? 320, thirds: params.thirds !== false });
  return { png, rows: sheet.rows, notes: sheet.notes, width, height, ...(sheet.cut ? { cut: sheet.cut } : {}), ...(worldIsLive(payload) ? { live: true } : {}) };
}

// a world's shoot plan read and sampled: the payload, the plan, the shots asked for (one by `params.shot`, else the
// running order) and their frames at the rate — the one reading the render and the Blender film share
async function planFrames({ sketch, params = {}, fps }) {
  const { normalizeShoot } = await import('@/lib/graph/shoot/plan');
  const { sampleProgram } = await import('@/lib/graph/shoot/sample');
  const { shootSubjects, worldIsLive } = await import('@/lib/graph/shoot/subjects');
  const { payload } = (await resolveWorldScene(sketch, { view: params.view })) || {};
  if (!payload) throw new Error(`sketch '${sketch?.ref}' (kind '${sketch?.manifest?.kind}') has no three.js World form to shoot.`);
  // the recipe's own plan, else the film the world kind proposes for itself (a science world's run, replay and end card)
  const shoot = sketch.manifest.shoot ?? payload.defaultShoot;
  if (!shoot) {
    throw new Error(`'${sketch?.ref}' has no shoot plan — forge_motion's shoot: { plan } puts cameras in it first (get_motion_vocab({ id: 'shoot' })).`);
  }
  if (worldIsLive(payload)) {
    throw new Error(`'${sketch.ref}' plays live (entities / physics / events), so its shoot plan cannot be rendered frame by frame from a rewound clock yet — record it with a 'traversal' (shot.ticks), or watch it on the World page.`);
  }
  const subjects = shootSubjects(payload);
  const { plan, warnings } = normalizeShoot(shoot, { subjects });
  if (!plan) throw new Error(`the shoot plan on '${sketch.ref}' does not read: ${warnings.join('; ')}`);
  let shots = plan.shots.filter((s) => !s.cue);
  if (params.shot !== undefined && params.shot !== null) {
    const i = typeof params.shot === 'number' ? params.shot : plan.shots.findIndex((s) => s.name === params.shot);
    if (!(i >= 0 && i < plan.shots.length)) throw new Error(`no shot '${params.shot}' in the plan (shots: ${plan.shots.map((s) => s.name).join(', ')})`);
    shots = [{ ...plan.shots[i], cue: undefined }];
  }
  const rate = Math.max(1, Math.min(60, Math.round(fps || plan.fps)));
  const frames = sampleProgram({ ...plan, shots }, { fps: rate, subjects });
  return { payload, plan, shots, frames, rate, width: Math.round(params.width || DEFAULT_W), height: Math.round(params.height || DEFAULT_H) };
}

/**
 * A world's shoot plan as Blender film shots: each shot of the running order (or `params.shot` alone) its own run of
 * per-frame cameras, sampled exactly as `renderWorldPlan` renders them, so film_shots.py lays one Blender camera per
 * plan shot and binds a marker at each cut. The world is frozen in Blender (traffic stands at its export pose), and
 * roll is not carried (the film's cameras track a target, upright).
 */
export async function planFilmShots({ sketch, params = {}, fps }) {
  const { shots, frames, rate, width, height } = await planFrames({ sketch, params, fps });
  return {
    fps: rate, width, height,
    shots: shots.map((s) => ({ name: s.name, cameras: frames.filter((f) => f.shot === s.name).map((f) => f.worldFraming) })).filter((s) => s.cameras.length),
  };
}

/**
 * Replay a TRAVERSAL over a stored world sketch (renderer-ladder P3): an input script — one
 * normalized input snapshot per tick at a fixed rate — drives the world's live channels
 * (controllable entities, physics, events) and is baked to raster frames plus a per-tick probe
 * stream. The ticks ARE the recipe: the model layer is wall-clock-free, so the same stored
 * { world_ref, ticks, fps } reproduces the identical run, frames, and probes.
 *
 * Camera: a camera ENTITY in the world's manifest (follow / FPV) owns the view; `params.camera`
 * may inject one (the same { rule, target, ... } sugar the controllable channel takes) for
 * worlds that ship without; otherwise the world's authored framing holds a static wide shot.
 *
 * @param {object} args
 * @param {object} args.sketch   stored-sketch-like { manifest, title, ref }
 * @param {Array<object|null>} args.ticks  input snapshots ({ forward, strafe, turn, jump, lookDX, ... })
 * @param {number} [args.fps=24]
 * @param {object} [args.params]  { width, height, camera, view, frames:false → probes only }
 * @returns {Promise<{ framePngs, probes, width, height, viewBox, meta }>}
 */
export async function renderWorldTraversalMotion({ sketch, ticks, waypoints, fps = 24, params = {} }) {
  if ((!Array.isArray(ticks) || !ticks.length) && (!Array.isArray(waypoints) || !waypoints.length)) {
    throw new Error("a traversal needs a non-empty 'ticks' input script (one snapshot per tick — {} for idle ticks) or a 'waypoints' route to compile into one.");
  }
  const { payload } = await resolveWorldScene(sketch, { view: params.view });
  if (!payload) {
    throw new Error(`sketch '${sketch.ref}' (kind '${sketch.manifest?.kind}') has no traversable three.js World form.`);
  }
  if (params.camera && params.camera.rule) payload.camera = params.camera;   // inject a follow/FPV camera entity

  // a game made for a screen (game/screen.js) is walked in its own frame, its long side the default's
  const framed = payload.screen && !params.width && !params.height ? payloadFrame(payload.screen, Math.max(DEFAULT_W, DEFAULT_H)) : null;
  const width = Math.round(params.width || framed?.width || DEFAULT_W);
  const height = Math.round(params.height || framed?.height || DEFAULT_H);

  const html = emitThreeWorld({
    ...payload,
    inline: true,
    capture: true,
    walk: false,            // the input script drives entities; no interactive FPV layer
    decollide: params.decollide !== false,
  });

  // WAYPOINT route (renderer-convergence step 3): compile "walk to X" into ticks against the
  // live rule (one page load), then REPLAY those ticks on a fresh load below — the stored
  // recipe stays a plain tick script, so every Phase-3 determinism guarantee holds unchanged.
  // A blocked leg surfaces in `legs` (the compiled prefix still renders, so the failure is
  // watchable, and the final probe shows where the run died).
  let legs = null;
  if (!Array.isArray(ticks) || !ticks.length) {
    const compiled = await compileWorldWaypoints(html, waypoints, { fps, id: params.entity || null });
    if (!compiled.ticks.length) {
      throw new Error(`waypoint compile produced no ticks (first leg: ${JSON.stringify(compiled.legs[0] || null)})`);
    }
    ticks = compiled.ticks;
    legs = compiled.legs;
  }

  const { pngs, probes } = await renderWorldTraversal(html, ticks, {
    fps, width, height, frames: params.frames !== false,
  });

  return {
    framePngs: pngs,
    probes,
    ticks,                   // the (possibly compiled) script — callers persist THIS as the recipe
    ...(legs ? { legs } : {}),
    width,
    height,
    viewBox: [0, 0, width, height],
    meta: { motion: 'traversal', frames: ticks.length, fps, loop: false, backend: 'three' },
  };
}
