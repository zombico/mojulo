/**
 * A STORY PLATE'S STAGE — the ground a slide's people stand on built in 3D from the storybook cube (story-cube.js) and
 * shot with them in it, so a character stands IN its picture: its feet in the grass, the way running past it, the
 * castle's hall or its dungeon round it. The character is its own figure (worlds/world-scene.js heroFigure, at its
 * idle), drawn as the game draws it.
 *
 *   OUTSIDE (meadow, road, shore): the cube's way through its land (show 'path', its stand-in walker left out), shot with
 *     the sky taken away over black and over white and matted (game/front-treatments.js), and shot once more with nobody
 *     in it: where the two differ is the character. What is kept is the NEAR ground (below the painted ground's line,
 *     feathered) and the character whole; the painted sky, its ranks, the far thing, the sea and the wood stay the
 *     plate's (story-plate.js lays the stage in the ground's place, lit by the hour).
 *   INSIDE (hall, dungeon): a room of the castle (show 'room'), the whole picture, shot once.
 *
 * The camera is SOLVED from the plate's words: its horizon on the plate's horizon (60% down), the character's feet where
 * the plate's figure stands and its height the figure's `size`; facing the camera, or turned as its `view` says, toward
 * the plate's middle.
 *
 *   stagePicture(plate, { W, H, getSketch }) → Promise<{ stage: { img, inside, dim?, cast, at } | null, says }>: the
 *     stage at the plate's size (straight-alpha sRGB RGBA), how much darker it is laid, whether a character stands in it and where (`at`: { x, y, h, side }
 *     its feet, its height in pixels, the side it faces)
 *   solveCamera({ W, H, vfov, horizon, feet, height, figH }) → { d, e, lateral, pitch }: the camera's distance from
 *     the character, its eye over the character's ground, its offset across, its pitch up (radians)
 *
 * Not pure: the browser, and the stage's cache on disk beside the start screen's cut-outs (MOJULO_FRONT_PLATE_DIR, else
 * data/front-plates under the cwd).
 */
import crypto from 'node:crypto';
import path from 'node:path';
import { promises as fs, existsSync } from 'node:fs';

import { STORY_CUBE, STORY_STAGES } from './story-cube.js';

// bumped when a stage's making changes: every cached one is made again
const STAGE_VERSION = 's6';
const HORIZON = 0.6;             // the plate's horizon, a share of its height down (story-plate.js `hy`)
const NEAR = 0.72, FEATHER = 0.05; // the near ground kept from here down (a share of the height), feathered over this
const VFOV = Object.freeze({ outside: 30, hall: 46, dungeon: 52 });
const POSE_MS = 900;
// how a figure stands to the camera: turned off facing it by its view, toward the plate's middle
const VIEW_TURN = Object.freeze({ front: 0, 'three-quarter': 35, profile: 90, 'back-three-quarter': 145 });

const cacheDir = () => process.env.MOJULO_FRONT_PLATE_DIR || path.join(process.cwd(), 'data', 'front-plates');

// whether a face lies over a point (in plan)
function over(face, [x, y]) {
  const P = face?.corners;
  if (!Array.isArray(P) || P.length < 3) return false;
  for (let n = 1; n + 1 < P.length; n++) {
    const A = P[0], B = P[n], C = P[n + 1], det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / det, v = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / det;
    if (u >= 0 && v >= 0 && u + v <= 1) return true;
  }
  return false;
}

/** The camera that stands a figure `figH` metres tall with its feet at pixel `feet` and its head `height` px above (see the header). */
export function solveCamera({ W, H, vfov, horizon = HORIZON * H, feet, height, figH }) {
  const f = H / 2 / Math.tan(((vfov / 2) * Math.PI) / 180);
  // (pitched up so a level ray lands on the horizon's row)
  const pitch = Math.atan((horizon - H / 2) / f);
  // (a ray below the axis by an angle is below the level by that angle less the pitch)
  const A = Math.atan((feet[1] - H / 2) / f) - pitch, B = Math.atan((feet[1] - height - H / 2) / f) - pitch;
  const d = figH / Math.max(1e-3, Math.tan(A) - Math.tan(B)), e = d * Math.tan(A);
  return { d, e, lateral: ((feet[0] - W / 2) * d) / f, pitch, f };
}

async function decode(png) {
  const sharp = (await import('sharp')).default;
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) };
}
async function encode(img) {
  const sharp = (await import('sharp')).default;
  return sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length), { raw: { width: img.width, height: img.height, channels: 4 } }).png().toBuffer();
}

/** The stage a plate names, shot with its character in it (see the header). */
export async function stagePicture(plate, { W = 960, H = 540, getSketch }) {
  const S = STORY_STAGES[plate?.stage];
  if (!S) return { stage: null, says: [] };
  const says = [];
  // who stands in it: the one the crystal holds, else the figure
  const G = plate.crystal?.ref ? { ref: plate.crystal.ref, at: 0, size: plate.figure?.size ?? 0.5, view: 'front' } : plate.figure?.ref ? plate.figure : null;
  const sketch = G ? getSketch(G.ref) : null;
  if (G && !sketch?.manifest) says.push(`plate.stage: no sketch '${G.ref}' yet to stand in it; the stage stands empty`);
  const at = G ? G.at ?? -0.4 : 0, size = G ? G.size ?? 0.3 : 0.3;
  const feet = [W / 2 + at * W * 0.45, S.inside ? H * 0.86 : H * (NEAR + 0.12)], height = H * size;
  const key = crypto.createHash('sha1').update(JSON.stringify({ v: STAGE_VERSION, cube: STORY_CUBE, stage: plate.stage, seed: plate.seed, who: sketch?.manifest ?? null, at, size, view: G?.view ?? null, W, H })).digest('hex').slice(0, 16);
  const file = path.join(cacheDir(), `story-stage-${key}.png`), note = file.replace(/\.png$/, '.json');
  if (existsSync(file) && existsSync(note)) return { stage: { img: await decode(await fs.readFile(file)), ...JSON.parse(await fs.readFile(note, 'utf8')) }, says };

  const { resolveWorldScene, heroFigure } = await import('../worlds/world-scene.js');
  const { emitThreeWorld } = await import('../scene/scene-three.js');
  const { renderWorldFrames } = await import('../../motion/world-frames.js');
  const { matte } = await import('../game/front-treatments.js');
  const { setPlaces } = await import('../actor/set.js');
  const { floorUnder } = await import('../actor/ground.js');

  const cube = S.colour ? { ...STORY_CUBE, colour: { ...STORY_CUBE.colour, ...S.colour } } : STORY_CUBE;
  const manifest = { kind: 'geocube', cube, show: S.inside ? 'room' : 'path', domain: S.domain, ...(S.inside ? {} : { seed: plate.seed ?? 1 }) };
  const { payload } = (await resolveWorldScene({ ref: `story-stage-${plate.stage}`, title: plate.stage, manifest }, {})) ?? {};
  if (!payload) throw new Error(`the storybook's ${plate.stage} has no World`);
  const { shoot: _s, shootSet: _ss, ...world } = payload;
  if (Array.isArray(world.walkers)) world.walkers = world.walkers.filter((w) => !w?.follow);
  const units = payload.metersPerUnit || 1;

  const fig = sketch ? await heroFigure('story', { heroRef: sketch.ref }) : null;
  const figH = fig?.figH ?? 1.7;
  const vfov = VFOV[S.inside ? S.domain : 'outside'];
  const cam = solveCamera({ W, H, vfov, feet, height, figH });
  // where it stands, and which way the camera looks: inside, down the room's long axis from its near end; outside, up
  // the way from its start, on it for the road and off it in the grass for the rest, where the ground between the
  // camera and the character is evenest (a rise between them hides the character's legs in its grass)
  let stand, fwd, back = cam.d;
  if (S.inside) {
    const [sx, sy] = STORY_CUBE.inside.interiors[S.domain].size;
    fwd = [0, 1]; stand = [sx / 2, sy * 0.66];
    // (a room's camera kept inside its near wall: closer, the figure stands taller than asked)
    back = Math.min(cam.d, stand[1] - 0.5);
  } else {
    const M = setPlaces(payload).marks, a = M.start ?? M.trailhead ?? [0, 0], b = M['landmark-1'] ?? [a[0], a[1] + 10], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    fwd = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    const rt = [fwd[1], -fwd[0]];
    // (the road's standpoints are over the way's own faces, which curves off the line between its marks)
    const way = S.road ? (payload.faces ?? []).filter((x) => /:trail$/.test(x?.group ?? '')) : null;
    const offs = S.road ? Array.from({ length: 33 }, (_, k) => (k - 16) * 0.5) : [3.5, -3.5, 6, -6];
    let best = Infinity;
    for (const along of [4, 6, 8, 10, 12, 14]) for (const off of offs) {
      const p = [a[0] + fwd[0] * along + rt[0] * off, a[1] + fwd[1] * along + rt[1] * off];
      if (way && !way.some((x) => over(x, p))) continue;
      const c = [p[0] - fwd[0] * cam.d - rt[0] * cam.lateral, p[1] - fwd[1] * cam.d - rt[1] * cam.lateral];
      const zp = floorUnder(payload.faces, p), zc = zp + cam.e;
      // (the worst the ground comes up toward the sightline from the eye to the feet, over the way between)
      let worst = -Infinity;
      for (let k = 1; k < 10; k++) { const u = k / 10, q = [c[0] + (p[0] - c[0]) * u, c[1] + (p[1] - c[1]) * u]; worst = Math.max(worst, floorUnder(payload.faces, q) - (zc + (zp - zc) * u)); }
      if (worst < best - 1e-9) { best = worst; stand = p; }
    }
    stand ??= [a[0] + fwd[0] * 6, a[1] + fwd[1] * 6];
  }
  const right = [fwd[1], -fwd[0]];
  const z0 = S.inside ? 0 : floorUnder(payload.faces, stand);
  const pos = [stand[0] - fwd[0] * back - right[0] * cam.lateral, stand[1] - fwd[1] * back - right[1] * cam.lateral, z0 + cam.e];
  const target = [pos[0] + fwd[0] * 10, pos[1] + fwd[1] * 10, pos[2] + 10 * Math.tan(cam.pitch)];
  // (facing the camera, or turned by its view toward the plate's middle; 0 faces +y, turned about +z)
  const toCam = Math.atan2(-(pos[0] - stand[0]), pos[1] - stand[1]), side = at < 0 ? 1 : -1;
  const turn = toCam + side * ((VIEW_TURN[G?.view ?? (S.inside ? 'front' : 'three-quarter')] * Math.PI) / 180);
  const idle = fig ? (fig.clips?.idleRelaxed ? 'idleRelaxed' : 'idle') : null;
  const figures = fig ? { ...(world.figures ?? {}), story: { ...fig, preview: [{ clips: [idle], period: fig.clips?.[idle]?.s || 3, travel: { from: 0, fps: 1, scale: 1 / units, keys: [stand[0] / units, stand[1] / units, z0 / units, turn] } }] } } : (world.figures ?? {});
  const spec = { pos: pos.map((v) => v / units), target: target.map((v) => v / units), vfov, t: POSE_MS };
  const size2 = { width: W, height: H, timeoutMs: 600000 };
  const shot = async (page) => (await renderWorldFrames(page, [spec, spec], size2)).pngs[1];

  let img;
  if (S.inside) {
    img = await decode(await shot(emitThreeWorld({ ...world, figures, inline: true, capture: true, walk: false, hud: false })));
  } else {
    const page = (bg, w) => emitThreeWorld({ ...w, bg, sky: null, haze: null, inline: true, capture: true, walk: false, hud: false });
    img = matte(await decode(await shot(page('#000000', { ...world, figures }))), await decode(await shot(page('#ffffff', { ...world, figures }))));
    // (the character alone, the world taken away: its matte is where it stands in the picture)
    const alone = fig ? { ...world, faces: [], cutouts: [], walkers: [], liveGrass: undefined, near: undefined, motes: undefined, figures: { story: figures.story } } : null;
    const who = alone ? matte(await decode(await shot(page('#000000', alone))), await decode(await shot(page('#ffffff', alone)))) : null;
    // (the near ground kept, feathered; the character kept whole)
    const D = img.data, top = H * NEAR, fe = H * FEATHER;
    for (let y = 0; y < H; y++) {
      const g = Math.min(1, Math.max(0, (y - (top - fe)) / fe));
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        D[i + 3] = Math.round(D[i + 3] * Math.max(g, who ? who.data[i + 3] / 255 : 0));
      }
    }
  }
  const out = { inside: !!S.inside, ...(S.dim ? { dim: S.dim } : {}), cast: !!fig, at: fig ? { x: feet[0], y: feet[1], h: height, side } : null };
  try { await fs.mkdir(cacheDir(), { recursive: true }); await fs.writeFile(file, await encode(img)); await fs.writeFile(note, JSON.stringify(out)); } catch { /* made again next time */ }
  if (S.inside && back < cam.d) says.push(`plate.stage: the ${plate.stage} is too small to stand the camera ${cam.d.toFixed(1)} m back; it stands ${back.toFixed(1)} m back and the figure is taller than asked`);
  return { stage: { img, ...out }, says };
}
